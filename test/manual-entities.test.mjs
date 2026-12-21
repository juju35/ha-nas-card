import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const { NasCard, NasMiniCard, NasCardEditor, NasMiniCardEditor, STRINGS, MANUAL_SCALARS, MANUAL_VOLUME_KEYS, MANUAL_DISK_KEYS, discover, discoverFor, nasValue, pruneEntities, raidState, document } = load("nas-card.js", [
  "NasCard", "NasMiniCard", "NasCardEditor", "NasMiniCardEditor", "STRINGS", "MANUAL_SCALARS", "MANUAL_VOLUME_KEYS", "MANUAL_DISK_KEYS", "discover", "discoverFor", "nasValue", "pruneEntities", "raidState", "document",
]);

const st = (state, attributes = {}) => ({ state, attributes });
const states = (pool = "ONLINE", task = "off") => ({
  "sensor.server_cpu_usage": st("12", { unit_of_measurement: "%" }),
  "sensor.server_ram_usage": st("40", { unit_of_measurement: "%" }),
  "sensor.server_cpu_temp": st("55", { unit_of_measurement: "°C" }),
  "sensor.server_fan_1": st("1200", { unit_of_measurement: "RPM" }),
  "sensor.tank_pool_state": st(pool),
  "sensor.tank_pool_used_percent": st("79", { unit_of_measurement: "%" }),
  "sensor.tank_pool_free": st("469.8", { unit_of_measurement: "GiB" }),
  "sensor.tank_pool_total": st("2000", { unit_of_measurement: "GiB" }),
  "binary_sensor.tank_pool_scrub": st(task),
  "sensor.disk_a_temp": st("38", { unit_of_measurement: "°C" }),
});
const entities = () => ({
  cpu: "sensor.server_cpu_usage",
  ram: "sensor.server_ram_usage",
  cpu_temp: "sensor.server_cpu_temp",
  fans: ["sensor.server_fan_1"],
  volumes: [
    {
      name: "Tank",
      state: "sensor.tank_pool_state",
      task: "binary_sensor.tank_pool_scrub",
      used_percent: "sensor.tank_pool_used_percent",
      free: "sensor.tank_pool_free",
      total: "sensor.tank_pool_total",
    },
  ],
  disks: [{ name: "Disk A", temperature: "sensor.disk_a_temp" }],
});
const hassOf = (s) => ({ states: s, entities: {}, devices: {}, language: "en" });
const full = (hass, config) => Object.assign(new NasCard(), { _config: config, _hass: hass });

test("entities alone render a ZFS pool with no discovered NAS", () => {
  const hass = hassOf(states());
  const config = { entities: entities(), show_history: false };
  assert.equal(discover(hass, "").nasId, null);
  const nas = discoverFor(hass, config);
  assert.equal(nas.brand, "manual");
  assert.equal(nasValue(hass, nas), "");
  assert.equal(nas.scalars.cpu_usage, "sensor.server_cpu_usage");
  assert.equal(nas.pools[1].volumes[1].labelText, "Tank");
  assert.equal(discoverFor(hass, config), nas, "same object while nothing changes (render signature)");
  const html = full(hass, config)._render();
  assert.doesNotMatch(html, /class="warning"/);
  assert.match(html, />Tank</);
  assert.match(html, /chip raid clickable ok/);
  assert.match(html, /Disk A/);
  assert.doesNotMatch(html, /class="badge"/);
});

test("ZFS states map to the RAID chip colours", () => {
  const cls = (pool, task) => {
    const hass = hassOf(states(pool, task));
    return full(hass, { entities: entities(), show_history: false })._render().match(/chip raid clickable (\w+)/)?.[1];
  };
  assert.equal(cls("ONLINE"), "ok");
  assert.equal(cls("DEGRADED"), "crit");
  assert.equal(cls("FAULTED"), "crit");
  assert.equal(cls("UNAVAIL"), "crit");
  assert.equal(cls("ONLINE", "on"), "warn", "scrub or resilver in progress");
  assert.equal(raidState({ state: "ONLINE" }).cls, "ok");
  assert.equal(raidState({ state: "DEGRADED" }).cls, "crit");
  assert.equal(raidState({ state: "unavailable" }).cls, "na");
});

test("a manual role wins over the discovered one, the other roles stay discovered", () => {
  const host = { platform: "omv", device_id: "sys", config_entry_id: "e" };
  const hass = {
    ...hassOf({ ...states(), "sensor.host_cpu_load": st("90"), "sensor.host_memory_usage": st("10") }),
    devices: { sys: { id: "sys", name: "Host" } },
    entities: { "sensor.host_cpu_load": { ...host, translation_key: "cpu_load" }, "sensor.host_memory_usage": { ...host, translation_key: "memory_usage" } },
  };
  assert.equal(discover(hass, "").scalars.cpu_usage, "sensor.host_cpu_load");
  const nas = discoverFor(hass, { entities: { cpu: "sensor.server_cpu_usage" } });
  assert.equal(nas.brand, "omv");
  assert.equal(nas.scalars.cpu_usage, "sensor.server_cpu_usage");
  assert.equal(nas.scalars.ram_usage, "sensor.host_memory_usage");
  assert.equal(discoverFor(hass, {}).scalars.cpu_usage, "sensor.host_cpu_load");
});

test("unknown keys, bad values and unavailable entities are handled", () => {
  const hass = hassOf({ ...states(), "sensor.server_cpu_usage": st("unavailable") });
  const spec = {
    cpu: "sensor.server_cpu_usage", bogus: "sensor.server_ram_usage", ram: 42, cpu_temp: "not an entity",
    fans: "sensor.server_fan_1", volumes: ["x", null, { name: "Empty", extra: "sensor.tank_pool_state" }, { state: "sensor.tank_pool_state", name: 3, bogus: "sensor.a" }],
    disks: {},
  };
  const nas = discoverFor(hass, { entities: spec, show_history: false });
  assert.deepEqual(JSON.parse(JSON.stringify(nas.scalars)), { cpu_usage: "sensor.server_cpu_usage" });
  assert.deepEqual(JSON.parse(JSON.stringify(nas.fans)), {});
  assert.deepEqual(Object.keys(nas.pools[1].volumes), ["4"]);
  assert.equal(nas.pools[1].volumes[4].labelText, undefined);
  assert.doesNotThrow(() => full(hass, { entities: spec, show_history: false })._render());
  assert.equal(discoverFor(hass, { entities: { bogus: "sensor.a", cpu: 1 } }).nasId, null);
  assert.equal(discoverFor(hass, { entities: [] }).nasId, null);
  assert.match(full(hass, { entities: { bogus: 1 } })._render(), /class="warning"/);
});

test("the mini card shows the manual volume and its RAID state", () => {
  const hass = hassOf(states("DEGRADED"));
  const mini = Object.assign(new NasMiniCard(), { _config: { entities: entities(), show_history: false }, _hass: hass });
  const html = mini._render();
  assert.doesNotMatch(html, /class="warning"/);
  assert.match(html, /Storage/);
  assert.match(html, /class="clickable raid crit"[^>]*data-entity="sensor\.tank_pool_state"/);
  assert.match(html, /data-entity="sensor\.server_cpu_usage"/);
});

test("the editor keeps the entities key when another option changes", () => {
  let handler;
  document.createElement = () => ({ addEventListener: (type, fn) => type === "value-changed" && (handler = fn) });
  const editor = new NasCardEditor();
  editor.appendChild = () => {};
  editor.dispatchEvent = () => {};
  editor.setConfig({ entities: entities() });
  editor.hass = hassOf({});
  handler({ stopPropagation() {}, detail: { value: { title: "Server" } } });
  assert.deepEqual(editor._config.entities, entities());
  assert.equal(editor._config.title, "Server");
});

// The editor as Home Assistant drives it: the form is given its data, and sends back what it holds (the data, with the edits).
const openEditor = (config, Editor = NasCardEditor) => {
  const form = { addEventListener: (type, fn) => type === "value-changed" && (form.handler = fn) };
  document.createElement = () => form;
  const editor = new Editor();
  const saved = [];
  editor.appendChild = () => {};
  editor.dispatchEvent = () => saved.push(editor._config); // the config-changed event carries it
  editor.setConfig(config);
  editor.hass = hassOf({});
  const edit = (change) => {
    const value = JSON.parse(JSON.stringify(form.data));
    change(value);
    form.handler({ stopPropagation() {}, detail: { value } });
    return saved.at(-1);
  };
  return { editor, form, edit };
};
const proxmox = () => ({
  type: "custom:nas-card",
  title: "Serveur Proxmox",
  entities: {
    cpu: "sensor.1_node_pve_utilisation_cpu",
    ram: "sensor.1_node_pve_utilisation_memoire",
    cpu_temp: "sensor.serveur_proxmox_materiel_temperature_processeur",
    system_temp: "sensor.serveur_proxmox_materiel_temperature_carte_mere",
    fans: ["sensor.serveur_proxmox_materiel_ventilateur_processeur", "sensor.serveur_proxmox_materiel_ventilateur_systeme"],
    volumes: [
      {
        name: "bank",
        state: "sensor.pool_zfs_bank_etat",
        task: "binary_sensor.pool_zfs_bank_scrub_en_cours",
        used_percent: "sensor.pool_zfs_bank_remplissage",
        free: "sensor.pool_zfs_bank_espace_libre",
      },
    ],
  },
  grid_options: { columns: "full" },
});
const json = (v) => JSON.parse(JSON.stringify(v));

test("editor: the entities of a manual card go through the form and come back unchanged", () => {
  for (const Editor of [NasCardEditor, NasMiniCardEditor]) {
    const { form, edit } = openEditor(proxmox(), Editor);
    assert.deepEqual(json(form.data.entities), proxmox().entities);
    const section = form.schema.find((s) => s.name === "entities");
    assert.equal(section.type, "expandable");
    assert.equal(form.schema.find((s) => s.name === "nas").required, undefined, "no device is required");
    const saved = edit(() => {});
    assert.deepEqual(json(saved.entities), proxmox().entities);
    assert.equal(saved.title, "Serveur Proxmox");
    assert.deepEqual(json(saved.grid_options), { columns: "full" });
    assert.equal(saved.nas, undefined);
  }
});

test("editor: the form has a field for every role the manual mapping accepts", () => {
  const { form } = openEditor({});
  const fields = Object.fromEntries(form.schema.find((s) => s.name === "entities").schema.map((f) => [f.name, f]));
  for (const role of [...Object.keys(MANUAL_SCALARS), "uptime"]) assert.ok(fields[role].selector.entity, role);
  assert.equal(fields.fans.selector.entity.multiple, true);
  assert.equal(fields.reboot.selector.entity.filter.domain, "button");
  for (const [name, keys, texts] of [["volumes", MANUAL_VOLUME_KEYS, ["name"]], ["disks", MANUAL_DISK_KEYS, ["name", "model"]]]) {
    const object = fields[name].selector.object;
    assert.equal(object.multiple, true);
    assert.deepEqual(Object.keys(object.fields).sort(), [...Object.keys(keys), ...texts].sort());
    for (const k of texts) assert.ok(object.fields[k].selector.text);
    for (const k of Object.keys(keys)) assert.ok(object.fields[k].selector.entity);
  }
  assert.equal(Object.keys(fields).length, Object.keys(MANUAL_SCALARS).length + 4);
});

test("editor: every label of the section is translated in every language", () => {
  const { form } = openEditor({});
  const labels = new Set(["manual_entities"]);
  for (const f of form.schema.find((s) => s.name === "entities").schema) {
    labels.add(`me_${f.name}`);
    for (const sub of Object.keys(f.selector?.object?.fields || {})) labels.add(`me_${sub}`);
  }
  assert.equal(Object.keys(STRINGS).length, 22);
  for (const [lang, table] of Object.entries(STRINGS)) {
    for (const k of labels) assert.ok(typeof table[k] === "string" && table[k].trim(), `${lang}.${k}`);
  }
  assert.equal(STRINGS.fr.manual_entities, "Entités manuelles (n’importe quel serveur)");
  assert.equal(STRINGS.fr.me_system_temp, "Température de la carte mère");
});

test("editor: clearing a field removes its key, clearing everything removes entities", () => {
  const { editor, edit } = openEditor(proxmox());
  let saved = edit((v) => { v.entities.cpu = undefined; v.entities.ram = ""; });
  assert.deepEqual(Object.keys(saved.entities).sort(), ["cpu_temp", "fans", "system_temp", "volumes"]);
  assert.equal(JSON.stringify(saved).includes("null"), false);
  saved = edit((v) => { v.entities.fans = []; });
  assert.equal("fans" in saved.entities, false);
  saved = edit((v) => { v.entities.volumes[0].task = undefined; v.entities.volumes[0].free = ""; });
  assert.deepEqual(json(saved.entities.volumes), [{ name: "bank", state: "sensor.pool_zfs_bank_etat", used_percent: "sensor.pool_zfs_bank_remplissage" }]);
  saved = edit((v) => { v.entities.volumes = []; });
  assert.equal("volumes" in saved.entities, false);
  saved = edit((v) => { for (const k of Object.keys(v.entities)) v.entities[k] = undefined; });
  assert.equal("entities" in saved, false);
  assert.equal("entities" in editor._config, false);
  assert.equal(saved.title, "Serveur Proxmox");
  // And back: a first field of an empty section creates it.
  saved = edit((v) => { v.entities = { cpu: "sensor.a_cpu" }; });
  assert.deepEqual(json(saved.entities), { cpu: "sensor.a_cpu" });
});

test("editor: a volume or a disk with no field left is dropped, other keys are kept as written", () => {
  assert.equal(pruneEntities(undefined), undefined);
  assert.equal(pruneEntities({}), undefined);
  assert.equal(pruneEntities({ cpu: "", fans: [], volumes: [{ name: "" }, {}], disks: [{ name: "" }] }), undefined);
  assert.deepEqual(
    json(pruneEntities({ cpu: "sensor.a", future_role: "sensor.b", fans: ["sensor.f", ""], volumes: [{ name: "Tank", state: "" }, { name: "", state: "" }], uptime: null })),
    { cpu: "sensor.a", future_role: "sensor.b", fans: ["sensor.f"], volumes: [{ name: "Tank" }] }
  );
});

test("editor: an entities value that is not a mapping stays as written and has no form", () => {
  const { form, edit } = openEditor({ entities: "sensor.x" });
  assert.equal(form.schema.some((s) => s.name === "entities"), false);
  assert.equal(edit((v) => { v.title = "T"; }).entities, "sensor.x");
});

test("editor: a device card is unchanged (an empty section, no entities written)", () => {
  const { form, edit } = openEditor({ nas: "My NAS", title: "T" });
  assert.deepEqual(json(form.data.entities), {});
  assert.equal("entities" in edit(() => {}), false);
  assert.equal(edit((v) => { v.entities = { cpu: "sensor.a" }; }).nas, "My NAS");
});
