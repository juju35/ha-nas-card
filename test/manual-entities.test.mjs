import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const { NasCard, NasMiniCard, NasCardEditor, discover, discoverFor, nasValue, raidState, document } = load("nas-card.js", [
  "NasCard", "NasMiniCard", "NasCardEditor", "discover", "discoverFor", "nasValue", "raidState", "document",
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
