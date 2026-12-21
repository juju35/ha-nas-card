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
