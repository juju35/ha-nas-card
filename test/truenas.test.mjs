// TrueNAS Link (anto294/homeassistant-truenas): the server, its pools, its disks and its apps (#150).
import assert from "node:assert/strict";
import { test } from "node:test";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { discover, listNas, nasValue, nasSvg, volumeUsage, NasCard, NasMiniCard } = load("nas-card.js", ["discover", "listNas", "nasValue", "nasSvg", "volumeUsage", "NasCard", "NasMiniCard"]);
const plain = (x) => JSON.parse(JSON.stringify(x));
const mock = (change = () => {}) => {
  const hass = structuredClone(mocks.truenas);
  change(hass.states, hass);
  return hass;
};
const render = (cls, hass, over = {}) => {
  const el = new cls();
  el._config = {};
  el._hass = hass;
  return Object.assign(el, over)._render();
};

test("TrueNAS: the server, its first physical interface, its update and its critical alerts", () => {
  const nas = discover(mock());
  assert.equal(nas.brand, "truenas");
  assert.deepEqual(plain(nas.scalars), {
    server_status: "binary_sensor.truenas_system_critical_alerts",
    cpu_usage: "sensor.truenas_system_cpu_usage",
    ram_usage: "sensor.truenas_system_memory_usage",
    cpu_temp: "sensor.truenas_system_temperature",
    boot: "sensor.truenas_system_uptime",
    update: "update.truenas_system",
    lan_down: "sensor.truenas_system_enp3s0_rx",
    lan_up: "sensor.truenas_system_enp3s0_tx",
  });
  assert.match(nasSvg("", "truenas"), /#0095d5/);
});

test("TrueNAS: a pool gathers its free space, its health and its scan; the boot pool is left out", () => {
  const hass = mock();
  const { volumes } = discover(hass).pools[1];
  assert.deepEqual(Object.keys(volumes).sort(), ["fast", "tank"]);
  assert.deepEqual(plain(volumes.tank), {
    labelText: "tank",
    state: "binary_sensor.truenas_system_tank_healthy",
    available_size: "sensor.truenas_system_tank_free",
    scan: "sensor.truenas_system_tank_scan",
  });
  const u = volumeUsage(hass, volumes.tank);
  assert.equal(u.total, 23.84e12);
  assert.equal(u.used, 23.84e12 - 9.212e12);
  // The free space sensor disabled: the attribute, rounded, stands in
  const without = volumeUsage(hass, { state: volumes.tank.state });
  assert.equal(Math.round(without.pct), Math.round(u.pct));
  // No size given: nothing is made up
  assert.equal(volumeUsage(mock((s) => { s[volumes.tank.state].attributes = {}; }), { state: volumes.tank.state }).pct, null);
});

test("TrueNAS: a lone pool keeps its name", () => {
  const hass = mock((states, h) => {
    for (const id of Object.keys(h.entities)) if (/_(boot_pool|fast)_/.test(id)) delete h.entities[id];
  });
  assert.deepEqual(Object.keys(discover(hass).pools[1].volumes), ["tank"]);
});

test("TrueNAS: the state of a pool in words", () => {
  const chip = (attributes, state = "on", scan = "idle") => {
    const el = new NasCard();
    el._config = {};
    el._hass = mock((s) => {
      Object.assign(s["binary_sensor.truenas_system_tank_healthy"], { state });
      Object.assign(s["binary_sensor.truenas_system_tank_healthy"].attributes, attributes);
      s["sensor.truenas_system_tank_scan"].state = scan;
    });
    const nas = discover(el._hass);
    return plain(el._raidOf(nas, nas.pools[1], nas.pools[1].volumes.tank).rs);
  };
  assert.deepEqual(chip({}), { cls: "ok", key: "status_ok" });
  assert.deepEqual(chip({}, "on", "scrubbing"), { cls: "warn", key: "raid_checking" });
  assert.deepEqual(chip({ Status: "DEGRADED" }, "off"), { cls: "crit", key: "raid_degraded" });
  assert.deepEqual(chip({ Status: "DEGRADED" }, "off", "scrubbing"), { cls: "crit", key: "raid_degraded" });
  assert.deepEqual(chip({ Status: "DEGRADED" }, "off", "resilvering"), { cls: "warn", key: "raid_rebuilding" });
  assert.deepEqual(chip({ Status: "FAULTED" }, "off"), { cls: "crit", key: "raid_crashed" });
  assert.deepEqual(chip({}, "off"), { cls: "warn", key: "status_problem" });
  assert.deepEqual(chip({}, "unavailable"), { cls: "na", key: "unavailable" });
});

test("TrueNAS: the cards show the disks, the alerts, the version and the app updates", () => {
  const html = render(NasCard, mock(), { _infoOpen: true, _packagesOpen: true });
  assert.match(html, /TrueNAS 25\.10\.1/);
  assert.match(html, /Samsung SSD 990 PRO 2TB/);
  assert.match(html, /10\.9 TiB/);
  assert.match(html, /Update available/);
  assert.match(html, /Apps \(2\)/);
  assert.match(html, /immich<small>Apps · 1\.9\.4 → 1\.9\.6/);
  assert.match(html, /https:\/\/www\.truenas\.com/);
  const alert = render(NasCard, mock((s) => { s["binary_sensor.truenas_system_critical_alerts"].state = "on"; }));
  assert.match(alert, /class="chip clickable warn"/);
  assert.doesNotMatch(html, /class="chip clickable warn"[^>]*critical_alerts/);
  assert.match(render(NasMiniCard, mock()), /TrueNAS|truenas/);
});

test("TrueNAS: a server whose device was not renamed is not called System; `nas` finds it", () => {
  const hass = mock((s, h) => { delete h.devices.tn_sys.name_by_user; });
  const nas = discover(hass);
  assert.equal(nas.info.name, "TrueNAS");
  assert.deepEqual(plain(listNas(hass)), [{ value: "System", label: "TrueNAS · 192.168.1.30" }]);
  assert.equal(discover(hass, nasValue(hass, nas)).nasId, "tn_sys");
});

test("TrueNAS: the names it gives are escaped", () => {
  const bad = "<img src=x>";
  const html = render(NasCard, mock((s, h) => {
    s["sensor.truenas_disks_sda"].attributes.Model = bad;
    h.entities["sensor.truenas_disks_sda"].name = bad;
    s["update.truenas_apps_immich"].attributes.title = bad;
  }), { _packagesOpen: true, _infoOpen: true });
  assert.ok(!html.includes(bad));
});
