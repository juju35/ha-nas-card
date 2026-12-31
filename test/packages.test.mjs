import assert from "node:assert/strict";
import { test } from "node:test";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { discover, listNas, packageRows, NasCard, NasMiniCard, NasCardEditor } = load("nas-card.js", [
  "discover", "listNas", "packageRows", "NasCard", "NasMiniCard", "NasCardEditor",
]);
const id = "update.aaa";
const os = "update.diskstation_dsm_update";
const now = Date.now();
const offer = { entity_id: id, version: "1.10-2", minimum: "7.1", maximum: "7.2.2" };
const feed = (packages = [offer], time = now) => ({
  state: "1", attributes: { checked_at: new Date(time).toISOString(), packages },
});
const fixture = () => {
  const h = structuredClone(mocks.synology);
  h.language = "en";
  h.entities[id] = { entity_id: id, platform: "synology_dsm", device_id: "syno_nas", translation_key: "package_update" };
  h.states[id] = { entity_id: id, state: "unknown", attributes: { title: "<Example>", installed_version: "1.9-10" } };
  h.states["sensor.catalog"] = feed();
  return h;
};
const rows = (h, catalog) => packageRows(discover(h, "syno_nas"), h.states, catalog, now);

test("package discovery is independent of order and never borrows another NAS's package or substitutes for DSM", () => {
  const h = fixture();
  h.devices.other = { ...h.devices.syno_nas, id: "other", name: "Other" };
  h.entities["update.other"] = { ...h.entities[id], entity_id: "update.other", device_id: "other" };
  h.states["update.other"] = { ...h.states[id], entity_id: "update.other", state: "on" };
  assert.equal(discover(h, "syno_nas").scalars.update, os);
  assert.deepEqual(Array.from(rows(h), (r) => r.id), [id]);
  assert.equal(rows(h, feed([{ ...offer, entity_id: "update.other" }]))[0].status, "unknown");
  const noOS = fixture();
  delete noOS.entities[os];
  assert.equal(discover(noOS, "syno_nas").scalars.update, undefined);
  assert.equal(rows(noOS, feed())[0].status, "unknown");
});

test("native updates, skips, progress, unknown and unavailable stay distinct", () => {
  const h = fixture();
  const s = h.states[id];
  assert.equal(rows(h)[0].status, "unknown");
  s.attributes.latest_version = "1.9-10";
  assert.equal(rows(h, feed())[0].status, "up_to_date");
  s.state = "on";
  s.attributes.latest_version = "2.0-1";
  assert.equal(rows(h, feed())[0].latest, "2.0-1");
  assert.equal(rows(h)[0].status, "update_available");
  s.state = "off";
  s.attributes.skipped_version = "2.0-1";
  assert.equal(rows(h)[0].status, "package_skipped");
  s.attributes.in_progress = 0;
  assert.equal(rows(h)[0].status, "package_progress");
  s.state = "unavailable";
  assert.equal(rows(h, feed()).length, 0);
});

test("numeric versions, exact entity mapping and inclusive DSM bounds only yield a candidate", () => {
  const h = fixture();
  assert.equal(rows(h, feed())[0].status, "package_candidate");
  for (const bad of [
    feed([offer, offer]), feed(null), feed([null]), { ...feed(), state: "unavailable" },
    feed([offer], now - 10800000), feed([offer], now + 1),
    ...[{ version: "1.8-11" }, { version: "2.0-beta" }, { minimum: "7.3" }, { maximum: "7.2.1" },
      { maximum: false }, { entity_id: "update.other" }].map((x) => feed([{ ...offer, ...x }])),
  ]) assert.equal(rows(h, bad)[0].status, "unknown");
  h.states[os].state = "unavailable";
  assert.equal(rows(h, feed())[0].status, "unknown");
});

test("full and expanded mini views show the summary, escape text, refresh and honor the switch", () => {
  for (const Card of [NasCard, NasMiniCard]) {
    const h = fixture();
    const card = new Card();
    card._config = { community_packages_entity: "sensor.catalog", online_entity: "binary_sensor.ping" };
    h.states["binary_sensor.ping"] = { state: "off", attributes: {} };
    card._hass = h;
    card._zoomed = true;
    card._infoOpen = true;
    assert.match(card._render(), /Check in DSM/);
    assert.doesNotMatch(card._render(), /&lt;Example&gt;/);
    card._packagesOpen = true;
    const html = card._render();
    assert.match(html, /&lt;Example&gt;/);
    assert.match(html, /1.9-10 → 1.10-2/);
    const before = card._signature();
    h.states["sensor.catalog"] = { state: "unavailable" };
    assert.notDeepEqual(card._signature(), before);
    assert.doesNotMatch(card._render(), /Check in DSM/);
    h.states[id] = { ...h.states[id], state: "unavailable" };
    assert.doesNotMatch(card._render(), /data-action="packages"/);
    card._hass = fixture();
    card._config.show_packages = false;
    assert.doesNotMatch(card._render(), /data-action="packages"/);
  }
});

test("only Synology gets the package controls", () => {
  const editor = new NasCardEditor();
  editor._config = {};
  editor._hass = fixture();
  const enabled = () => editor._schema().some((f) => f.name === "community_packages_entity");
  assert.ok(enabled());
  editor._hass = mocks.qnap;
  assert.equal(enabled(), false);
});

test("a package row is matched by its entity, and only the unfolded section follows the packages", () => {
  const h = fixture();
  const card = new NasCard();
  card._config = { community_packages_entity: "sensor.catalog" };
  card._hass = h;
  const change = () => {
    h.states[id] = { ...h.states[id] };
    h.states["sensor.catalog"] = { ...h.states["sensor.catalog"] };
  };
  const folded = card._signature();
  change();
  assert.deepEqual([...card._signature()], [...folded]);
  card._infoOpen = card._packagesOpen = true;
  const open = card._signature();
  change();
  assert.ok(card._signature().some((v, i) => v !== open[i]));
  assert.match(card._render(), new RegExp(`class="pkg-row" data-key="${id}" data-entity="${id}"`));
});

const unraidCard = (h) => {
  const card = new NasCard();
  card._config = {};
  card._hass = { ...h, language: "en" };
  card._infoOpen = card._packagesOpen = true;
  return card;
};

test("Unraid Management Agent: plugins and containers are listed by source, a container without its digest", () => {
  const h = structuredClone(mocks.unraidUpdates);
  assert.equal(discover(h).scalars.update, "update.tower_unraid_os");
  const html = unraidCard(h)._render();
  assert.match(html, /Plugins · Docker \(6\)/);
  assert.match(html, /community\.applications<small>Plugins · 2026\.11\.02 → 2026\.12\.14/);
  assert.match(html, />dashboard<small>Docker<\/small>/);
  assert.doesNotMatch(html, /c40d97ef1b36|DSM/);
  // The plain agent, without them, has no such tile.
  assert.doesNotMatch(unraidCard(structuredClone(mocks.unraid_agent))._render(), /data-action="packages"/);
});

test("a container on a device of its own stays with its server", () => {
  const h = structuredClone(mocks.unraidUpdates);
  const own = "update.dashboard_image";
  h.devices.box = { id: "box", name: "dashboard", parent_device_id: "uma_docker" };
  h.entities[own] = { entity_id: own, platform: "unraid_management_agent", device_id: "box", translation_key: "container_device_image" };
  h.states[own] = { entity_id: own, state: "on", attributes: { title: "ghcr.io/example/dashboard:beta", friendly_name: "Beta", installed_version: "a", latest_version: "b" } };
  assert.equal(listNas(h).length, 1);
  assert.ok(discover(h).packages.includes(own));
  assert.match(unraidCard(h)._render(), />Beta<small>Docker/, "same image twice: the entity's name");
});

test("Unraid over GraphQL: the containers alone, their marker not shown as a version", () => {
  const h = structuredClone(mocks.unraid);
  const own = "update.tower_container_app_update";
  h.entities[own] = { entity_id: own, platform: "unraid", device_id: "unraid_srv", translation_key: "docker_container_update" };
  h.states[own] = { entity_id: own, state: "on", attributes: { title: "app", installed_version: "latest", latest_version: "Update available" } };
  const html = unraidCard(h)._render();
  assert.match(html, /<\/svg>Docker \(1\)/);
  assert.doesNotMatch(html, /latest|→/);
  const editor = new NasCardEditor();
  editor._config = {};
  editor._hass = h;
  const names = editor._schema().map((f) => f.name);
  assert.ok(names.includes("show_packages") && !names.includes("community_packages_entity"));
});

test("openmediavault: its update flag is the update of the server", () => {
  const flag = "binary_sensor.omv_system_update_available";
  const host = { platform: "openmediavault", device_id: "sys" };
  const h = {
    language: "en",
    devices: { sys: { id: "sys", name: "OMV System" } },
    entities: { "sensor.omv_system_cpu_load": host, [flag]: host, "binary_sensor.omv_system_reboot_pending": host },
    states: { [flag]: { entity_id: flag, state: "on", attributes: { device_class: "update" } } },
  };
  assert.equal(discover(h).scalars.update, flag);
  assert.match(unraidCard(h)._render(), /chip upd clickable[^>]*data-entity="binary_sensor\.omv_system_update_available"/);
  h.states[flag] = { ...h.states[flag], state: "off" };
  assert.doesNotMatch(unraidCard(h)._render(), /chip upd/);
});
