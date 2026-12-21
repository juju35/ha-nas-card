import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const { discover, listNas, BRAND_LOGOS } = load("nas-card.js", ["discover", "listNas", "BRAND_LOGOS"]);

test("OMV groups sibling disks by entry, including renamed entities, without creating extra servers", () => {
  const hass = { states: {}, entities: {}, devices: {} };
  for (const id of ["a", "b"]) {
    const disk = "disk_" + id;
    hass.devices[id] = { id, name: "Server " + id, config_entries: [id] };
    hass.devices[disk] = { id: disk, name: "Data" };
    const part = { platform: "omv", device_id: disk, config_entry_id: id };
    hass.entities["sensor.custom_" + id] = { ...part, translation_key: "disk_used_percent" };
    hass.entities["sensor." + disk + "_free"] = part;
    hass.entities["sensor." + disk + "_total_size"] = part;
    const host = { platform: "omv", device_id: id };
    hass.entities["sensor.omv_" + id + "_cpu_utilization"] = host;
    hass.entities["binary_sensor.omv_" + id + "_reachable"] = host;
    hass.entities["button.omv_" + id + "_reboot"] = host;
  }
  hass.entities["sensor.orphan_used"] = { platform: "omv", device_id: "orphan" };
  hass.devices.orphan = { id: "orphan" };
  assert.deepEqual(Array.from(listNas(hass), x => x.label), ["Server a", "Server b"]);
  const nas = discover(hass, "Server b");
  assert.equal(nas.brand, "omv");
  assert.match(BRAND_LOGOS.omv, /^data:image\/svg/);
  assert.equal(nas.scalars.cpu_usage, "sensor.omv_b_cpu_utilization");
  assert.equal(nas.scalars.server_status, "binary_sensor.omv_b_reachable");
  assert.equal(nas.scalars.reboot, "button.omv_b_reboot");
  const volumes = nas.pools[1].volumes;
  assert.deepEqual(Object.keys(volumes), ["disk_b"]);
  assert.equal(volumes.disk_b.used_pct, "sensor.custom_b");
  assert.equal(volumes.disk_b.total_size, "sensor.disk_b_total_size");
});

test("openmediavault groups filesystem sensors under the System device", () => {
  const hass = {
    devices: { sys: { id: "sys" }, fs: { id: "fs", via_device_id: "sys" } },
    entities: {
      "sensor.system_cpu_load": { platform: "openmediavault", device_id: "sys" },
      "sensor.fs_data": { platform: "openmediavault", device_id: "fs" },
    },
    states: { "sensor.fs_data": { state: "12", attributes: { unit_of_measurement: "%" } } },
  };
  assert.equal(listNas(hass).length, 1);
  assert.equal(discover(hass).pools[1].volumes["sensor.fs_data"].used_pct, "sensor.fs_data");
});

test("OMV power buttons respect registry keys even when names and device classes disagree", () => {
  const host = { platform: "omv", device_id: "sys" };
  const hass = {
    devices: { sys: { id: "sys" } },
    entities: {
      "sensor.host_cpu_load": host,
      "button.host_reboot": { ...host, translation_key: "shutdown" },
      "button.host_shutdown": { ...host, translation_key: "standby" },
      "button.apply": { ...host, translation_key: "apply_configuration" },
    },
    states: { "button.host_reboot": { attributes: { device_class: "restart" } } },
  };
  const nas = discover(hass);
  assert.equal(nas.scalars.shutdown, "button.host_reboot");
  assert.equal(nas.scalars.reboot, undefined);
});

test("OMV disk keys exclude the entire device from server detection, independent of registry order", () => {
  const host = { platform: "omv", device_id: "sys", config_entry_id: "entry" };
  const disk = { ...host, device_id: "disk" };
  const hass = {
    devices: { sys: { id: "sys" }, disk: { id: "disk" } },
    entities: {
      "sensor.disk_memory": disk,
      "sensor.disk_cpu_load": { ...disk, translation_key: "disk_free_percent" },
      "sensor.disk_used": { ...disk, translation_key: "disk_used_percent" },
      "sensor.host_memory_usage": host,
    },
    states: {},
  };
  assert.deepEqual(Array.from(listNas(hass), x => x.value), ["sys"]);
  const nas = discover(hass);
  assert.equal(nas.scalars.cpu_usage, undefined);
  assert.equal(nas.scalars.ram_usage, "sensor.host_memory_usage");
  assert.equal(nas.pools[1].volumes.disk.used_pct, "sensor.disk_used");
});

test("OMV resolves late filesystem and uptime states without a registry reload", () => {
  const host = { platform: "openmediavault", device_id: "sys" };
  const hass = {
    devices: { sys: { id: "sys" }, fs: { id: "fs", via_device_id: "sys" } },
    entities: {
      "sensor.host_uptime": host,
      "sensor.fs_data": { ...host, device_id: "fs" },
    },
    states: {},
  };
  assert.equal(Object.keys(discover(hass).pools[1].volumes).length, 0);
  hass.states["sensor.fs_data"] = { state: "12", attributes: { unit_of_measurement: "%" } };
  hass.states["sensor.host_uptime"] = { state: "3600", attributes: { unit_of_measurement: "s" } };
  const loaded = discover(hass);
  assert.equal(loaded.pools[1].volumes["sensor.fs_data"].used_pct, "sensor.fs_data");
  assert.equal(loaded.scalars.runtime, "sensor.host_uptime");
  assert.equal(loaded.scalars.boot, undefined);
  assert.equal(discover(hass), loaded);
  hass.states["sensor.host_uptime"] = { state: "2026-01-01T00:00:00Z", attributes: { device_class: "timestamp" } };
  assert.equal(discover(hass).scalars.boot, "sensor.host_uptime");
  assert.equal(discover(hass).scalars.runtime, undefined);
});
