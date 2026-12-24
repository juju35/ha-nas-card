import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const { discover, discoverFor, glancesMounts, listNas, nasSvg, volumeUsage, BRAND_LOGOS, BRAND_NAMES, NasCardEditor, NasMiniCard } = load("nas-card.js", [
  "discover", "discoverFor", "glancesMounts", "listNas", "nasSvg", "volumeUsage", "BRAND_LOGOS", "BRAND_NAMES", "NasCardEditor", "NasMiniCard",
]);
const plain = (x) => JSON.parse(JSON.stringify(x));

// The entities of the core integration: names from its strings.json, one device per server, no model.
const server = (rows, device = "zima") => {
  const hass = { states: {}, entities: {}, devices: { [device]: { id: device, name: "192.168.1.20", manufacturer: "Glances" } } };
  rows.forEach(([tk, name, state, unit], i) => {
    const id = `sensor.${device}_${String(i).padStart(2, "0")}`;
    hass.entities[id] = { entity_id: id, platform: "glances", device_id: device, translation_key: tk, name };
    hass.states[id] = { entity_id: id, state: String(state), attributes: { unit_of_measurement: unit, friendly_name: `192.168.1.20 ${name}` } };
  });
  return hass;
};
const fs = (mount, used, size) => [
  ["disk_usage", `${mount} disk usage`, Math.round((100 * used) / size), "%"],
  ["disk_used", `${mount} disk used`, used, "GiB"],
  ["disk_size", `${mount} disk size`, size, "GiB"],
  ["disk_free", `${mount} disk free`, size - used, "GiB"],
];
const nameOf = (hass, id) => hass.entities[id]?.name;

test("Glances: readings, file systems, drives, fans and network of a server", () => {
  const hass = server([
    ["container_cpu_usage", "Containers CPU usage", 3, "%"],
    ["cpu_usage", "CPU usage", 12, "%"],
    ["memory_usage", "Memory usage", 41, "%"],
    ["memory_use", "Memory use", 3300, "MiB"],
    ["uptime", "Uptime", "2026-12-20T08:00:00+00:00"],
    ...fs("/etc/hosts", 10, 100),
    ...fs("/media/My Disk", 500, 1000),
    ...fs("/DATA", 10, 100),
    ["temperature", "Composite temperature", 38, "°C"],
    ["temperature", "Core 0 temperature", 50, "°C"],
    ["temperature", "NVIDIA T400 (GPU 0) temperature", 60, "°C"],
    ["temperature", "Package id 0 temperature", 52, "°C"],
    ["temperature", "acpitz 0 temperature", 30, "°C"],
    ["temperature", "sda temperature", 34, "°C"],
    ["fan_speed", "NVIDIA T400 (GPU 0) fan speed", 30, "%"],
    ["fan_speed", "fan1 fan speed", 900, "rpm"],
    ...["docker0", "eth0", "lo", "veth12ab"].flatMap((n) => [["network_rx", `${n} RX`, 1, "Mbit/s"], ["network_tx", `${n} TX`, 1, "Mbit/s"]]),
  ]);
  const nas = discover(hass);
  assert.equal(nas.brand, "glances");
  const names = Object.fromEntries(Object.entries(nas.scalars).map(([k, id]) => [k, nameOf(hass, id)]));
  assert.deepEqual(names, {
    cpu_usage: "CPU usage",
    ram_usage: "Memory usage",
    ram_used: "Memory use",
    boot: "Uptime",
    cpu_temp: "Package id 0 temperature",
    sys_temp: "acpitz 0 temperature",
    lan_down: "eth0 RX",
    lan_up: "eth0 TX",
  });
  const { volumes, disks } = nas.pools[1];
  assert.deepEqual(Object.keys(volumes), ["/DATA", "/media/My Disk"]);
  assert.deepEqual(plain(volumeUsage(hass, volumes["/media/My Disk"])), { total: 1000 * 1024 ** 3, used: 500 * 1024 ** 3, pct: 50 });
  assert.deepEqual(Object.values(disks).map((d) => d.labelText).sort(), ["NVMe", "sda"]);
  assert.deepEqual(Object.values(nas.fans).map((id) => nameOf(hass, id)), ["fan1 fan speed"]);
  assert.deepEqual(plain(listNas(hass)), [{ value: "192.168.1.20", label: "192.168.1.20" }]);
  assert.match(BRAND_LOGOS.glances, /^data:image\/svg/);
  assert.equal(BRAND_NAMES.glances, "Glances");
  assert.match(nasSvg("", "glances"), /#57cb6a/);
});

test("Glances: mount points read from names in any language, alone or not", () => {
  assert.deepEqual(plain(glancesMounts(["/ disk used", "/DATA disk used"])), ["/", "/DATA"]);
  assert.deepEqual(plain(glancesMounts(["Espace utilisé de /", "Espace utilisé de /media/My A"])), ["/", "/media/My A"]);
  assert.deepEqual(plain(glancesMounts(["/media/My Disk disk used"])), ["/media/My Disk"]);
  assert.deepEqual(plain(glancesMounts(["/DATA belegter Speicher"])), ["/DATA"]);
  assert.deepEqual(plain(glancesMounts(["C:\\ disk used", "D:\\ disk used", "Renamed"])), ["C:\\", "D:\\", null]);
  assert.deepEqual(plain(glancesMounts([])), []);
});

test("Glances in a container with only bound files: one of them stands for the host's disk", () => {
  const hass = server([...fs("/etc/hostname", 10, 100), ...fs("/etc/hosts", 10, 100)]);
  assert.deepEqual(Object.keys(discover(hass).pools[1].volumes), ["/etc/hostname"]);
});

test("Glances never takes the place of a NAS with its own integration, nor of a server mapped by hand", () => {
  const hass = server([["cpu_usage", "CPU usage", 12, "%"], ["uptime", "Uptime", "2026-12-20T08:00:00+00:00"]]);
  const entities = { ram: "sensor.other_ram" };
  const manual = discoverFor(hass, { entities });
  assert.equal(manual.brand, "manual");
  assert.deepEqual(plain(manual.scalars), { ram_usage: "sensor.other_ram" });
  assert.equal(discoverFor(hass, { entities }), manual);
  // Chosen by name, the roles set by hand go over it; without any role, the server is shown
  assert.deepEqual(Object.keys(discoverFor(hass, { nas: "192.168.1.20", entities: { ...entities } }).scalars), ["cpu_usage", "boot", "ram_usage"]);
  assert.equal(discoverFor(hass, { entities: {} }).brand, "glances");
  hass.devices = { ...hass.devices, zz: { id: "zz", name: "DS923+" } };
  hass.entities = { ...hass.entities, "sensor.ds_cpu": { platform: "synology_dsm", device_id: "zz", translation_key: "cpu_total_load" } };
  assert.equal(discover(hass).brand, "synology");
  assert.equal(discover(hass, "192.168.1.20").brand, "glances");
});

test("Glances: drives mounted under /run/media or /var/mnt are volumes, the system's mounts are not", () => {
  const hass = server(["/run/lock", "/run/media/me/USB", "/var/lib/docker", "/var/mnt/data"].map((m) => ["disk_usage", `${m} disk usage`, 5, "%"]));
  assert.deepEqual(Object.keys(discover(hass).pools[1].volumes), ["/run/media/me/USB", "/var/mnt/data"]);
});

test("Glances: the editor of a card mapped by hand does not write a Glances server into it", () => {
  const hass = server([["cpu_usage", "CPU usage", 12, "%"]]);
  const nasIn = (config) => {
    const editor = new NasCardEditor();
    editor.appendChild = () => {};
    editor.setConfig(config);
    editor.hass = hass;
    return editor._form.data.nas;
  };
  assert.equal(nasIn({ entities: { ram: "sensor.other_ram" } }), undefined);
  assert.equal(nasIn({}), "192.168.1.20");
  assert.equal(nasIn({ nas: "192.168.1.20", entities: { ram: "sensor.other_ram" } }), "192.168.1.20");
});

test("Glances: a mount with spaces stays one volume when some of its sensors are disabled, in any language", () => {
  const hass = server([
    ["disk_usage", "/DATA utilisation du disque", 5, "%"],
    ["disk_usage", "/media/My Disk utilisation du disque", 5, "%"],
    ["disk_used", "/media/My Disk disque utilisé", 5, "GiB"],
  ]);
  const { volumes } = discover(hass).pools[1];
  assert.deepEqual(Object.keys(volumes), ["/DATA", "/media/My Disk"]);
  assert.deepEqual(Object.keys(volumes["/media/My Disk"]).sort(), ["labelText", "used_pct", "used_size"]);
});

test("Glances: the mini card counts once a file system seen under two paths, and two new drives twice", () => {
  const storage = (rows) => {
    const card = Object.assign(new NasMiniCard(), { _config: { show_history: false }, _hass: { ...server(rows), language: "en" } });
    return card._render().replace(/<[^>]+>/g, " ").match(/Storage\s+(\d+)%/)?.[1];
  };
  assert.equal(storage([...fs("/DATA", 90, 100), ...fs("/media/data", 90, 100), ...fs("/media/HDD", 10, 100)]), "50");
  assert.equal(storage([...fs("/media/a", 0.5, 100), ...fs("/media/b", 0.5, 100), ...fs("/media/c", 100, 100)]), "34");
});
