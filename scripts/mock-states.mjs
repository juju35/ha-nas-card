// Mock Home Assistant states shaped like the UGREEN NAS integration, used to render screenshots.
const A = (cat, unit, extra = {}) => ({
  UGNAS_global_id: "UGREEN NAS",
  UGNAS_device_id: "ugreen_nas",
  UGNAS_part_category: cat,
  ...(unit ? { unit_of_measurement: unit } : {}),
  ...extra,
});

const raw = {
  nas_name: ["ugreen-nas", A("Device")],
  nas_model: ["DXP480T Plus", A("Device")],
  nas_ugos_version: ["1.20.0.0142", A("Device")],
  server_status: ["Normal", A("Status")],
  system_message: ["The system is running normally.", A("Status")],
  cpu_model: ["12th Gen Intel(R) Core(TM) i5-1235U", A("Hardware")],
  cpu_usage: ["23.4", A("Status", "%")],
  cpu_temperature: ["51", A("Status", "°C", { device_class: "temperature" })],
  ram_usage: ["40.5", A("Status", "%")],
  ram_usage_used_gb: ["25.34", A("Status", "GB")],
  ram_total_size: ["64", A("Hardware", "GB")],
  total_runtime: ["882011", A("Status", "s")],
  overall_lan_upload_raw: ["2348000", A("Status", "B/s")],
  overall_lan_download_raw: ["48475000", A("Status", "B/s")],
  cpu_fan: ["1374", A("Status", "rpm")],
  update_available: ["False", A("Device", null, { installed_version: "1.20.0.0142", available_version: "1.20.0.0142" })],
  device_fan_1: ["1748", A("Status", "rpm")],
  device_fan_2: ["1781", A("Status", "rpm")],
};

const pools = [
  { n: 1, used: 1013243199488, disks: [[1, "M.2 Hard Drive 1", 51, 9569], [2, "M.2 Hard Drive 2", 49, 9567]] },
  { n: 2, used: 1356206473216, disks: [[1, "M.2 Hard Drive 3", 47, 9347], [2, "M.2 Hard Drive 4", 62, 9346]] },
];
const total = 1983876431872;
for (const p of pools) {
  raw[`pool_${p.n}_label`] = [`Storage Pool ${p.n}`, A("Pools")];
  raw[`pool_${p.n}_level`] = ["raid1", A("Pools")];
  raw[`pool_${p.n}_status`] = ["Normal", A("Pools")];
  raw[`pool_${p.n}_volume_1_label`] = [`Volume ${p.n}`, A("Volumes")];
  raw[`pool_${p.n}_volume_1_status`] = ["Normal", A("Volumes")];
  raw[`pool_${p.n}_volume_1_filesystem`] = ["btrfs", A("Volumes")];
  raw[`pool_${p.n}_volume_1_total_size_raw`] = [String(total), A("Volumes", "B")];
  raw[`pool_${p.n}_volume_1_used_size_raw`] = [String(p.used), A("Volumes", "B")];
  raw[`pool_${p.n}_volume_1_available_size_raw`] = [String(total - p.used), A("Volumes", "B")];
  for (const [d, label, temp, hours] of p.disks) {
    const k = `pool_${p.n}_disk_${d}`;
    raw[`${k}_label`] = [label, A("Disks")];
    raw[`${k}_model`] = ["Samsung SSD 990 EVO Plus 2TB", A("Disks")];
    raw[`${k}_status`] = ["Normal", A("Disks")];
    raw[`${k}_size`] = ["1.82", A("Disks", "TB")];
    raw[`${k}_temperature`] = [String(temp), A("Status", "°C")];
    raw[`${k}_power_on_hours`] = [String(hours), A("Disks", "h")];
  }
}

export const states = {};
for (const [key, [state, attributes]] of Object.entries(raw)) {
  // Some installs carry a de-duplication suffix (_2): mix both forms to exercise discovery.
  const id = `sensor.ugreen_nas_${key}${key.startsWith("pool_2") ? "_2" : ""}`;
  states[id] = { entity_id: id, state, attributes };
}
// "Power Action: Reboot" button: like every button of the integration, it carries no UGNAS_device_id.
states["button.ugreen_nas_power_action_reboot"] = {
  entity_id: "button.ugreen_nas_power_action_reboot",
  state: "unknown",
  attributes: { friendly_name: "UGREEN NAS Power Action: Reboot", icon: "mdi:restart" },
};

// ---------------------------------------------------------------------------
// Synology DSM and QNAP mocks: entities typed by translation_key in the entity registry and
// grouped through the device registry, the way the core integrations register them.
// ---------------------------------------------------------------------------

// A boot time at a fixed age keeps the uptime text of the screenshots stable across runs.
const BOOT = new Date(Date.now() - (12 * 86400 + 7 * 3600 + 300) * 1000).toISOString();

const registryMock = (platform, device, deviceName, entries) => {
  const mock = { states: {}, entities: {}, devices: {} };
  mock.devices[device.id] = device;
  for (const [id, tk, state, attributes, deviceId] of entries) {
    const { name, ...attrs } = attributes;
    mock.states[id] = {
      entity_id: id,
      state: String(state),
      attributes: { friendly_name: `${deviceName} ${name}`, ...attrs },
    };
    mock.entities[id] = { entity_id: id, platform, device_id: deviceId || device.id, ...(tk ? { translation_key: tk } : {}) };
  }
  return mock;
};

const synoDevices = {
  syno_nas: {
    id: "syno_nas",
    name: "diskstation",
    manufacturer: "Synology",
    model: "DS923+",
    sw_version: "DSM 7.2.2-72806 Update 3",
    configuration_url: "https://192.168.1.20:5001",
    via_device_id: null,
  },
  syno_vol1: { id: "syno_vol1", name: "diskstation (Volume 1)", manufacturer: "Synology", model: "DS923+", via_device_id: "syno_nas" },
  syno_d1: { id: "syno_d1", name: "diskstation (Drive 1)", manufacturer: "WDC", model: "WD40EFPX-68C6CN0", via_device_id: "syno_nas" },
  syno_d2: { id: "syno_d2", name: "diskstation (Drive 2)", manufacturer: "WDC", model: "WD40EFPX-68C6CN0", via_device_id: "syno_nas" },
  syno_d3: { id: "syno_d3", name: "diskstation (Drive 3)", manufacturer: "WDC", model: "WD40EFPX-68C6CN0", via_device_id: "syno_nas" },
  syno_d4: { id: "syno_d4", name: "diskstation (Drive 4)", manufacturer: "WDC", model: "WD40EFPX-68C6CN0", via_device_id: "syno_nas" },
};
export const synology = registryMock("synology_dsm", synoDevices.syno_nas, "diskstation", [
  ["sensor.diskstation_cpu_utilization_total", "cpu_total_load", "14.8", { name: "CPU utilization (total)", unit_of_measurement: "%" }],
  ["sensor.diskstation_memory_usage_real", "memory_real_usage", "47.3", { name: "Memory usage (real)", unit_of_measurement: "%" }],
  ["sensor.diskstation_memory_total_real", "memory_total_real", "16384.0", { name: "Memory total (real)", unit_of_measurement: "MB" }],
  ["sensor.diskstation_memory_available_real", "memory_available_real", "8634.2", { name: "Memory available (real)", unit_of_measurement: "MB" }],
  ["sensor.diskstation_temperature", null, "43", { name: "Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.diskstation_upload_throughput", "network_up", "812.4", { name: "Upload throughput", unit_of_measurement: "kB/s" }],
  ["sensor.diskstation_download_throughput", "network_down", "24518.7", { name: "Download throughput", unit_of_measurement: "kB/s" }],
  ["sensor.diskstation_last_boot", null, BOOT, { name: "Last boot", device_class: "timestamp" }],
  ["binary_sensor.diskstation_security_status", "status", "off", { name: "Security status", device_class: "safety" }],
  ["update.diskstation_dsm_update", "update", "on", { name: "DSM update", installed_version: "DSM 7.2.2-72806 Update 3", latest_version: "DSM 7.2.2-72806 Update 4" }],
  ["button.diskstation_reboot", null, "unknown", { name: "Reboot", device_class: "restart" }],
  ["button.diskstation_shutdown", null, "unknown", { name: "Shutdown" }],
  ["sensor.diskstation_volume_1_status", "volume_status", "normal", { name: "(Volume 1) Status" }, "syno_vol1"],
  ["sensor.diskstation_volume_1_volume_used", "volume_percentage_used", "63.1", { name: "(Volume 1) Volume used", unit_of_measurement: "%" }, "syno_vol1"],
  ["sensor.diskstation_volume_1_used_space", "volume_size_used", "6.62", { name: "(Volume 1) Used space", unit_of_measurement: "TB" }, "syno_vol1"],
  ["sensor.diskstation_drive_1_status", "disk_status", "normal", { name: "(Drive 1) Status" }, "syno_d1"],
  ["sensor.diskstation_drive_1_temperature", null, "38", { name: "(Drive 1) Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "syno_d1"],
  ["sensor.diskstation_drive_1_status_smart", "disk_smart_status", "normal", { name: "(Drive 1) Status (smart)" }, "syno_d1"],
  ["binary_sensor.diskstation_drive_1_exceeded_max_bad_sectors", "disk_exceed_bad_sector_thr", "off", { name: "(Drive 1) Exceeded max bad sectors", device_class: "problem" }, "syno_d1"],
  ["binary_sensor.diskstation_drive_1_below_min_remaining_life", "disk_below_remain_life_thr", "off", { name: "(Drive 1) Below min remaining life", device_class: "problem" }, "syno_d1"],
  ["sensor.diskstation_drive_2_status", "disk_status", "normal", { name: "(Drive 2) Status" }, "syno_d2"],
  ["sensor.diskstation_drive_2_temperature", null, "39", { name: "(Drive 2) Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "syno_d2"],
  ["sensor.diskstation_drive_2_status_smart", "disk_smart_status", "normal", { name: "(Drive 2) Status (smart)" }, "syno_d2"],
  ["binary_sensor.diskstation_drive_2_exceeded_max_bad_sectors", "disk_exceed_bad_sector_thr", "off", { name: "(Drive 2) Exceeded max bad sectors", device_class: "problem" }, "syno_d2"],
  ["binary_sensor.diskstation_drive_2_below_min_remaining_life", "disk_below_remain_life_thr", "off", { name: "(Drive 2) Below min remaining life", device_class: "problem" }, "syno_d2"],
  ["sensor.diskstation_drive_3_status", "disk_status", "normal", { name: "(Drive 3) Status" }, "syno_d3"],
  ["sensor.diskstation_drive_3_temperature", null, "41", { name: "(Drive 3) Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "syno_d3"],
  ["sensor.diskstation_drive_3_status_smart", "disk_smart_status", "normal", { name: "(Drive 3) Status (smart)" }, "syno_d3"],
  ["binary_sensor.diskstation_drive_3_exceeded_max_bad_sectors", "disk_exceed_bad_sector_thr", "off", { name: "(Drive 3) Exceeded max bad sectors", device_class: "problem" }, "syno_d3"],
  ["binary_sensor.diskstation_drive_3_below_min_remaining_life", "disk_below_remain_life_thr", "off", { name: "(Drive 3) Below min remaining life", device_class: "problem" }, "syno_d3"],
  ["sensor.diskstation_drive_4_status", "disk_status", "normal", { name: "(Drive 4) Status" }, "syno_d4"],
  ["sensor.diskstation_drive_4_temperature", null, "37", { name: "(Drive 4) Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "syno_d4"],
  ["sensor.diskstation_drive_4_status_smart", "disk_smart_status", "normal", { name: "(Drive 4) Status (smart)" }, "syno_d4"],
  ["binary_sensor.diskstation_drive_4_exceeded_max_bad_sectors", "disk_exceed_bad_sector_thr", "off", { name: "(Drive 4) Exceeded max bad sectors", device_class: "problem" }, "syno_d4"],
  ["binary_sensor.diskstation_drive_4_below_min_remaining_life", "disk_below_remain_life_thr", "off", { name: "(Drive 4) Below min remaining life", device_class: "problem" }, "syno_d4"],
]);
for (const d of Object.values(synoDevices)) synology.devices[d.id] = d;

// The same NAS with the update entities of its packages, and a community catalog for the one Synology does not know.
// The same NAS behind a UPS of the NUT integration, on its battery.
export const synologyUps = structuredClone(synology);
synologyUps.devices.ups = { id: "ups", name: "UPS", manufacturer: "APC", model: "Back-UPS 850" };
for (const [key, state, unit] of [["ups_status", "OB DISCHRG"], ["battery_charge", "86", "%"], ["ups_load", "23", "%"], ["battery_runtime", "2100", "s"], ["ups_realpower", "124", "W"]]) {
  const id = `sensor.ups_${key}`;
  synologyUps.entities[id] = { entity_id: id, platform: "nut", device_id: "ups", translation_key: key };
  synologyUps.states[id] = { entity_id: id, state, last_changed: new Date(Date.now() - 200000).toISOString(), attributes: { friendly_name: `UPS ${key}`, ...(unit ? { unit_of_measurement: unit } : {}) } };
}

export const synologyArc = structuredClone(synology);
synologyArc.states["sensor.diskstation_arc"] = {
  entity_id: "sensor.diskstation_arc",
  state: "5.0.22",
  attributes: { latest_version: "5.0.23", package_installed: "5.1.71-0", package_latest: "5.1.71-0", observed_at: new Date().toISOString() },
};

export const synologyPackages = structuredClone(synology);
for (const [key, title, installed, latest, state, skipped] of [
  ["active_backup", "Active Backup for Business", "3.1.0-24948", "3.1.0-24969", "on"],
  ["container_manager", "Container Manager", "24.0.2-1535", "24.0.2-1535", "off"],
  ["hyper_backup", "Hyper Backup", "4.1.2-4036", "4.1.2-4036", "off"],
  ["media_player", "Media Player", "5.2.6-27", null, "unknown"],
  ["python", "Python 3.11", "3.11.9-14", null, "unknown"],
  ["surveillance", "Surveillance Station", "9.2.2-11575", "9.2.3-11755", "off", "9.2.3-11755"],
]) {
  const id = `update.diskstation_${key}_update`;
  synologyPackages.entities[id] = { entity_id: id, platform: "synology_dsm", device_id: "syno_nas", translation_key: "package_update" };
  synologyPackages.states[id] = {
    entity_id: id,
    state,
    attributes: { title, installed_version: installed, latest_version: latest, skipped_version: skipped ?? null, in_progress: false },
  };
}
synologyPackages.states["sensor.nas_community_catalog"] = {
  entity_id: "sensor.nas_community_catalog",
  state: "1",
  attributes: {
    checked_at: new Date().toISOString(),
    packages: [{ entity_id: "update.diskstation_media_player_update", version: "5.14.0-28", minimum: "7.1" }],
  },
};

const qnapDevice = {
  id: "qnap_nas",
  name: "qnap-nas",
  manufacturer: "QNAP",
  model: "TS-464",
  sw_version: "5.2.3.3006",
  via_device_id: null,
};
export const qnap = registryMock("qnap", qnapDevice, "qnap-nas", [
  ["sensor.qnap_nas_status", "status", "good", { name: "Status" }],
  ["sensor.qnap_nas_system_temperature", "system_temp", "39", { name: "System temperature", unit_of_measurement: "°C" }],
  ["sensor.qnap_nas_cpu_temperature", "cpu_temp", "52", { name: "CPU temperature", unit_of_measurement: "°C" }],
  ["sensor.qnap_nas_cpu_usage", "cpu_usage", "18.7", { name: "CPU usage", unit_of_measurement: "%" }],
  ["sensor.qnap_nas_memory_usage", "memory_percent_used", "36.4", { name: "Memory usage", unit_of_measurement: "%" }],
  ["sensor.qnap_nas_memory_used", "memory_used", "5.8", { name: "Memory used", unit_of_measurement: "GiB" }],
  ["sensor.qnap_nas_memory_size", "memory_size", "16.0", { name: "Memory size", unit_of_measurement: "GiB" }],
  ["sensor.qnap_nas_uptime", "uptime", BOOT, { name: "Uptime", device_class: "timestamp" }],
  ["sensor.qnap_nas_eth0_download", "network_rx", "186.2", { name: "eth0 download", unit_of_measurement: "Mbit/s" }],
  ["sensor.qnap_nas_eth0_upload", "network_tx", "18.4", { name: "eth0 upload", unit_of_measurement: "Mbit/s" }],
  ["sensor.qnap_nas_volume_used_datavol1", "volume_percentage_used", "71.2", { name: "Volume used (DataVol1)", unit_of_measurement: "%" }],
  ["sensor.qnap_nas_used_space_datavol1", "volume_size_used", "7372.8", { name: "Used space (DataVol1)", unit_of_measurement: "GiB" }],
  ["sensor.qnap_nas_free_space_datavol1", "volume_size_free", "2981.5", { name: "Free space (DataVol1)", unit_of_measurement: "GiB" }],
  ["sensor.qnap_nas_drive_0_1_temperature", "drive_temp", "34", { name: "Drive 0:1 temperature", unit_of_measurement: "°C" }],
  ["sensor.qnap_nas_drive_0_1_status", "drive_smart_status", "GOOD", { name: "Drive 0:1 status" }],
  ["sensor.qnap_nas_drive_0_2_temperature", "drive_temp", "36", { name: "Drive 0:2 temperature", unit_of_measurement: "°C" }],
  ["sensor.qnap_nas_drive_0_2_status", "drive_smart_status", "GOOD", { name: "Drive 0:2 status" }],
]);

// ASUSTOR (ha-asustor, SNMP): the NAS device with fans, temperatures and the ADM update; volumes, disks and network
// interfaces are child devices of it. The uptime is in days, the display unit Home Assistant suggests.
const asusDevices = {
  asus_nas: { id: "asus_nas", name: "asustor-nas", manufacturer: "ASUSTOR", model: "AS5304T", sw_version: "5.1.0.RN42", via_device_id: null },
  asus_vol1: { id: "asus_vol1", name: "asustor-nas Volume 1", manufacturer: "ASUSTOR", model: "RAID5 btrfs", via_device_id: "asus_nas" },
  asus_d1: { id: "asus_d1", name: "asustor-nas Disk 1", model: "ST8000VN004", via_device_id: "asus_nas" },
  asus_d2: { id: "asus_d2", name: "asustor-nas Disk 2", model: "ST8000VN004", via_device_id: "asus_nas" },
  asus_if1: { id: "asus_if1", name: "asustor-nas eth0", manufacturer: "ASUSTOR", model: "Network interface", via_device_id: "asus_nas" },
  asus_if2: { id: "asus_if2", name: "asustor-nas eth1", manufacturer: "ASUSTOR", model: "Network interface", via_device_id: "asus_nas" },
};
export const asustor = registryMock("asustor", asusDevices.asus_nas, "asustor-nas", [
  ["sensor.asustor_nas_cpu_usage", "cpu_usage", "12.5", { name: "CPU usage", unit_of_measurement: "%" }],
  ["sensor.asustor_nas_memory_usage", "memory_usage", "41.2", { name: "Memory usage", unit_of_measurement: "%" }],
  ["sensor.asustor_nas_memory_total", "memory_total", "8.0", { name: "Memory total", unit_of_measurement: "GiB" }],
  ["sensor.asustor_nas_memory_available", "memory_available", "4.7", { name: "Memory available", unit_of_measurement: "GiB" }],
  ["sensor.asustor_nas_uptime", "uptime", "12.3", { name: "Uptime", unit_of_measurement: "d", device_class: "duration" }],
  ["sensor.asustor_nas_cpu_model", "cpu_model", "Intel(R) Celeron(R) J4125", { name: "CPU model" }],
  ["sensor.asustor_nas_cpu_temperature", "cpu_temperature", "48", { name: "CPU temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.asustor_nas_system_temperature", "system_temperature", "41", { name: "System temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.asustor_nas_fan_speed_1", "fan_speed_n", "1120", { name: "Fan 1 speed", unit_of_measurement: "rpm" }],
  ["sensor.asustor_nas_fan_speed_2", "fan_speed_n", "1090", { name: "Fan 2 speed", unit_of_measurement: "rpm" }],
  ["update.asustor_nas_adm", "adm", "on", { name: "ADM", installed_version: "5.1.0.RN42", latest_version: "newer version" }],
  ["sensor.asustor_nas_volume_1_usage", "volume_usage", "62.5", { name: "Volume 1 Usage", unit_of_measurement: "%" }, "asus_vol1"],
  ["sensor.asustor_nas_volume_1_free", "volume_free", "6.0", { name: "Volume 1 Free", unit_of_measurement: "TB" }, "asus_vol1"],
  ["sensor.asustor_nas_volume_1_status", "volume_status", "Normal", { name: "Volume 1 Status" }, "asus_vol1"],
  ["sensor.asustor_nas_volume_1_raid_level", "volume_raid_level", "RAID5", { name: "Volume 1 RAID level" }, "asus_vol1"],
  ["sensor.asustor_nas_volume_1_filesystem", "volume_filesystem", "btrfs", { name: "Volume 1 Filesystem" }, "asus_vol1"],
  ["sensor.asustor_nas_disk_1_temperature", "disk_temperature", "36", { name: "Disk 1 Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "asus_d1"],
  ["sensor.asustor_nas_disk_1_health", "disk_health", "Healthy", { name: "Disk 1 Health" }, "asus_d1"],
  ["sensor.asustor_nas_disk_1_status", "disk_status", "Idle", { name: "Disk 1 Status" }, "asus_d1"],
  ["sensor.asustor_nas_disk_2_temperature", "disk_temperature", "38", { name: "Disk 2 Temperature", unit_of_measurement: "°C", device_class: "temperature" }, "asus_d2"],
  ["sensor.asustor_nas_disk_2_health", "disk_health", "Healthy", { name: "Disk 2 Health" }, "asus_d2"],
  ["sensor.asustor_nas_disk_2_status", "disk_status", "Normal", { name: "Disk 2 Status" }, "asus_d2"],
  ["sensor.asustor_nas_eth0_receive_rate", "if_receive_rate", "152.4", { name: "eth0 Receive rate", unit_of_measurement: "Mbit/s" }, "asus_if1"],
  ["sensor.asustor_nas_eth0_transmit_rate", "if_transmit_rate", "12.8", { name: "eth0 Transmit rate", unit_of_measurement: "Mbit/s" }, "asus_if1"],
  ["sensor.asustor_nas_eth1_receive_rate", "if_receive_rate", "0.0", { name: "eth1 Receive rate", unit_of_measurement: "Mbit/s" }, "asus_if2"],
  ["sensor.asustor_nas_eth1_transmit_rate", "if_transmit_rate", "0.0", { name: "eth1 Transmit rate", unit_of_measurement: "Mbit/s" }, "asus_if2"],
]);
for (const d of Object.values(asusDevices)) asustor.devices[d.id] = d;

// SNMP Device (juju35/ha-snmp-device): a Synology read over SNMP, without its volumes.
export const snmp = registryMock("snmp_device", { id: "snmp_nas", name: "rack-nas", manufacturer: "Synology", model: "DS923+", sw_version: "DSM 7.2-72806" }, "rack-nas", [
  ["binary_sensor.rack_nas_online", "online", "on", { name: "Online", device_class: "connectivity" }],
  ["sensor.rack_nas_last_restart", "last_restart", BOOT, { name: "Last restart", device_class: "timestamp" }],
  ["sensor.rack_nas_cpu_usage", "cpu", "9", { name: "CPU usage", unit_of_measurement: "%" }],
  ["sensor.rack_nas_memory_usage", "memory", "37.5", { name: "Memory usage", unit_of_measurement: "%" }],
  ["sensor.rack_nas_temperature", null, "40", { name: "Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.rack_nas_hottest_disk", null, "38", { name: "Hottest disk", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.rack_nas_system_status", null, "normal", { name: "System status" }],
  ["sensor.rack_nas_dsm_update", null, "available", { name: "DSM update" }],
  ["sensor.rack_nas_eth0_receive_rate", "received_rate", "18400", { name: "eth0 receive rate", unit_of_measurement: "kB/s", device_class: "data_rate" }],
  ["sensor.rack_nas_eth0_send_rate", "sent_rate", "2150", { name: "eth0 send rate", unit_of_measurement: "kB/s", device_class: "data_rate" }],
]);
for (const [id, e] of Object.entries(snmp.entities)) e.name = snmp.states[id].attributes.friendly_name.replace("rack-nas ", "");

// TrueNAS Link (anto294/homeassistant-truenas): the "System" device holds the readings and the pools; the disks and the
// apps are on devices behind it. Sizes are attributes, in bytes.
const truenasSystem = { id: "tn_sys", name: "System", name_by_user: "truenas", manufacturer: "Supermicro", model: "X11SCL-F", sw_version: "25.10.1", configuration_url: "https://192.168.1.30", via_device_id: null };
const tnPool = (total, available, more = {}) => ({ Path: "/mnt", Status: "ONLINE", Healthy: true, Available: available, Total: total, ...more });
const tnDisk = (name, model, size) => ({ name, unit_of_measurement: "°C", device_class: "temperature", Name: name, Model: model, Size: size });
const tnApp = (title, installed, latest) => ({ name: title, title, installed_version: installed, latest_version: latest, in_progress: false });
export const truenas = registryMock("truenas_link", truenasSystem, "truenas", [
  ["sensor.truenas_system_uptime", "system_uptime", BOOT, { name: "Uptime", device_class: "timestamp" }],
  ["sensor.truenas_system_cpu_usage", "system_cpu_usage", "14", { name: "CPU usage", unit_of_measurement: "%" }],
  ["sensor.truenas_system_temperature", "system_cpu_temperature", "47", { name: "Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.truenas_system_memory_usage", "system_memory_usage", "71", { name: "Memory usage", unit_of_measurement: "%" }],
  ["binary_sensor.truenas_system_critical_alerts", "system_alerts_critical", "off", { name: "Critical alerts", device_class: "problem" }],
  ["update.truenas_system", null, "on", { name: "TrueNAS", device_class: "firmware", title: "TrueNAS", installed_version: "25.10.1", latest_version: "25.10.2" }],
  ["binary_sensor.truenas_system_boot_pool_healthy", "pool_healthy", "on", { name: "boot-pool healthy", ...tnPool(249e9, 231e9) }],
  ["binary_sensor.truenas_system_fast_healthy", "pool_healthy", "on", { name: "fast healthy", ...tnPool(1.92e12, 1.137e12) }],
  ["binary_sensor.truenas_system_tank_healthy", "pool_healthy", "on", { name: "tank healthy", ...tnPool(23.84e12, 9.212e12) }],
  ["sensor.truenas_system_boot_pool_free", "pool_free", "231", { name: "boot-pool free", unit_of_measurement: "GB", device_class: "data_size" }],
  ["sensor.truenas_system_fast_free", "pool_free", "1137", { name: "fast free", unit_of_measurement: "GB", device_class: "data_size" }],
  ["sensor.truenas_system_tank_free", "pool_free", "9212", { name: "tank free", unit_of_measurement: "GB", device_class: "data_size" }],
  ["sensor.truenas_system_boot_pool_scan", "pool_scan", "idle", { name: "boot-pool scan", device_class: "enum" }],
  ["sensor.truenas_system_fast_scan", "pool_scan", "idle", { name: "fast scan", device_class: "enum" }],
  ["sensor.truenas_system_tank_scan", "pool_scan", "scrubbing", { name: "tank scan", device_class: "enum" }],
  ["sensor.truenas_system_br0_rx", "traffic_rx", "0.4", { name: "br0 RX", unit_of_measurement: "MB/s", device_class: "data_rate" }],
  ["sensor.truenas_system_br0_tx", "traffic_tx", "0.1", { name: "br0 TX", unit_of_measurement: "MB/s", device_class: "data_rate" }],
  ["sensor.truenas_system_enp3s0_rx", "traffic_rx", "24.6", { name: "enp3s0 RX", unit_of_measurement: "MB/s", device_class: "data_rate" }],
  ["sensor.truenas_system_enp3s0_tx", "traffic_tx", "3.1", { name: "enp3s0 TX", unit_of_measurement: "MB/s", device_class: "data_rate" }],
  ["sensor.truenas_disks_sda", "disk", "36", tnDisk("sda", "WDC WD120EFBX", 12e12), "tn_disks"],
  ["sensor.truenas_disks_sdb", "disk", "37", tnDisk("sdb", "WDC WD120EFBX", 12e12), "tn_disks"],
  ["sensor.truenas_disks_sdc", "disk", "38", tnDisk("sdc", "WDC WD120EFBX", 12e12), "tn_disks"],
  ["sensor.truenas_disks_nvme0n1", "disk", "44", tnDisk("nvme0n1", "Samsung SSD 990 PRO 2TB", 2e12), "tn_disks"],
  ["sensor.truenas_datasets_tank_media", "dataset", "8120", { name: "tank/media", unit_of_measurement: "GB", device_class: "data_size" }, "tn_datasets"],
  ["binary_sensor.truenas_apps_immich", "app", "on", { name: "immich", device_class: "running" }, "tn_apps"],
  ["update.truenas_apps_immich", null, "on", tnApp("immich", "1.9.4", "1.9.6"), "tn_apps"],
  ["update.truenas_apps_jellyfin", null, "off", tnApp("jellyfin", "1.2.18", "1.2.18"), "tn_apps"],
]);
for (const [id, name] of [["tn_disks", "Disks"], ["tn_apps", "Apps"], ["tn_datasets", "Datasets"]])
  truenas.devices[id] = { id, name, manufacturer: "Supermicro", model: "X11SCL-F", via_device_id: "tn_sys" };
for (const [id, e] of Object.entries(truenas.entities)) e.name = truenas.states[id].attributes.friendly_name.replace("truenas ", "");

// Unraid (GraphQL API integration, domain unraid): everything on the server device; the disks and network interfaces
// are told apart in the entity names, the array and disk sizes are attributes of their usage sensors.
const unraidServer = { id: "unraid_srv", name: "tower", manufacturer: "Lime Technology", model: "Unraid Server", sw_version: "7.2.0", via_device_id: null };
const sizes = (total, used, free) => ({ total, used, free });
export const unraid = registryMock("unraid", unraidServer, "tower", [
  ["sensor.tower_cpu_usage", "cpu_usage", "18.4", { name: "CPU usage", unit_of_measurement: "%" }],
  ["sensor.tower_cpu_temperature", "cpu_temperature", "51", { name: "CPU temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_ram_usage", "ram_usage", "46.3", { name: "RAM usage", unit_of_measurement: "%" }],
  ["sensor.tower_ram_used", "ram_used", "14.8", { name: "RAM used", unit_of_measurement: "GiB" }],
  ["sensor.tower_temperature_motherboard", "temperature_motherboard", "39", { name: "Temperature Motherboard", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_up_since", "uptime", BOOT, { name: "Up since", device_class: "timestamp" }],
  ["sensor.tower_array_state", "array_state", "started", { name: "Array state" }],
  ["sensor.tower_array_usage", "array_usage", "58.2", { name: "Array usage", unit_of_measurement: "%", ...sizes("21.8 TB", "12.7 TB", "9.1 TB") }],
  ["sensor.tower_disk_parity_usage", "disk_usage", "0.0", { name: "Disk parity usage", unit_of_measurement: "%", ...sizes("7.3 TB", "0 B", "7.3 TB") }],
  ["sensor.tower_disk_disk1_usage", "disk_usage", "71.4", { name: "Disk disk1 usage", unit_of_measurement: "%", ...sizes("7.3 TB", "5.2 TB", "2.1 TB") }],
  ["sensor.tower_disk_disk2_usage", "disk_usage", "64.9", { name: "Disk disk2 usage", unit_of_measurement: "%", ...sizes("7.3 TB", "4.7 TB", "2.6 TB") }],
  ["sensor.tower_disk_cache_usage", "disk_usage", "38.0", { name: "Disk cache usage", unit_of_measurement: "%", ...sizes("931.5 GB", "354.0 GB", "577.5 GB") }],
  ["sensor.tower_disk_parity_temperature", "disk_temperature", "34", { name: "Disk parity temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_disk_disk1_temperature", "disk_temperature", "36", { name: "Disk disk1 temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_disk_disk2_temperature", "disk_temperature", "37", { name: "Disk disk2 temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_disk_cache_temperature", "disk_temperature", "42", { name: "Disk cache temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["binary_sensor.tower_disk_parity_health", "disk_health", "off", { name: "Disk parity health", device_class: "problem" }],
  ["binary_sensor.tower_disk_disk1_health", "disk_health", "off", { name: "Disk disk1 health", device_class: "problem" }],
  ["binary_sensor.tower_disk_disk2_health", "disk_health", "off", { name: "Disk disk2 health", device_class: "problem" }],
  ["binary_sensor.tower_disk_cache_health", "disk_health", "off", { name: "Disk cache health", device_class: "problem" }],
  ["sensor.tower_network_eth0_inbound", "network_interface_rx", "11.6", { name: "Network eth0 inbound", unit_of_measurement: "MB/s", device_class: "data_rate" }],
  ["sensor.tower_network_eth0_outbound", "network_interface_tx", "2.3", { name: "Network eth0 outbound", unit_of_measurement: "MB/s", device_class: "data_rate" }],
]);

// Unraid Management Agent (domain unraid_management_agent): the same server through the agent plugin — the disks
// carry their name in a disk_name attribute, the system status, reboot / shutdown buttons and the Unraid OS update.
const agentServer = { id: "uma_srv", name: "tower", manufacturer: "Lime Technology", model: "Unraid 7.2.0", sw_version: "7.2.0", via_device_id: null };
const agentDocker = { id: "uma_docker", name: "tower Docker", manufacturer: "Lime Technology", model: "Docker", via_device_id: "uma_srv" };
const disk = (name, extra = {}) => ({ disk_name: name, ...extra });
export const unraid_agent = registryMock("unraid_management_agent", agentServer, "tower", [
  ["sensor.tower_cpu_usage", "cpu_usage", "18.4", { name: "CPU Usage", unit_of_measurement: "%" }],
  ["sensor.tower_cpu_temperature", "cpu_temperature", "51", { name: "CPU Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_motherboard_temperature", "motherboard_temperature", "39", { name: "Motherboard Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_ram_usage", "ram_usage", "46.3", { name: "RAM Usage", unit_of_measurement: "%" }],
  ["sensor.tower_uptime", "uptime", BOOT, { name: "Uptime", device_class: "timestamp" }],
  ["sensor.tower_system_status", "system_status", "online", { name: "System Status" }],
  ["sensor.tower_array_usage", "array_usage", "58.2", { name: "Array Usage", unit_of_measurement: "%", total_capacity: "21.8 TB", used_space: "12.7 TB", free_space: "9.1 TB" }],
  ["sensor.tower_disk_disk1_usage", "disk_usage", "71.4", { name: "Disk disk1 Usage", unit_of_measurement: "%", ...disk("disk1", { total_size: "7.3 TB" }) }],
  ["sensor.tower_disk_disk1_health", "disk_health", "PASSED", { name: "Disk disk1 Health", ...disk("disk1") }],
  ["sensor.tower_disk_disk1_temperature", "disk_temperature", "36", { name: "Disk disk1 Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_disk_disk2_usage", "disk_usage", "64.9", { name: "Disk disk2 Usage", unit_of_measurement: "%", ...disk("disk2", { total_size: "7.3 TB" }) }],
  ["sensor.tower_disk_disk2_health", "disk_health", "PASSED", { name: "Disk disk2 Health", ...disk("disk2") }],
  ["sensor.tower_disk_disk2_temperature", "disk_temperature", "37", { name: "Disk disk2 Temperature", unit_of_measurement: "°C", device_class: "temperature" }],
  ["sensor.tower_fan_1", "fan", "1180", { name: "Fan 1", unit_of_measurement: "rpm" }],
  ["sensor.tower_network_eth0_rx", "network_rx", "92800", { name: "Network ETH0 RX", unit_of_measurement: "kbit/s", device_class: "data_rate" }],
  ["sensor.tower_network_eth0_tx", "network_tx", "18400", { name: "Network ETH0 TX", unit_of_measurement: "kbit/s", device_class: "data_rate" }],
  ["button.tower_reboot_system", "system_reboot", "unknown", { name: "Reboot System" }],
  ["button.tower_shutdown_system", "system_shutdown", "unknown", { name: "Shutdown System" }],
  ["update.tower_unraid_os", "unraid_os", "off", { name: "Unraid OS", installed_version: "7.2.0", latest_version: "7.2.0" }],
  ["sensor.tower_docker_cpu_usage", "docker_cpu_usage", "3.1", { name: "Docker CPU Usage", unit_of_measurement: "%" }, "uma_docker"],
]);
unraid_agent.devices.uma_docker = agentDocker;

// The same server with the update entities of its plugins and Docker containers (made-up digests).
export const unraidUpdates = structuredClone(unraid_agent);
for (const [key, tk, title, installed, latest] of [
  ["plugin_community_applications", "plugin", "community.applications", "2026.11.02", "2026.12.14"],
  ["plugin_unassigned_devices", "plugin", "unassigned.devices", "2026.12.01", "2026.12.01"],
  ["plugin_user_scripts", "plugin", "user.scripts", "2026.10.20", "2026.10.20"],
  ["container_database_image", "container_image", "docker.io/library/postgres:17", "1f0c2ab7d9e4", "1f0c2ab7d9e4"],
  ["container_dashboard_image", "container_image", "ghcr.io/example/dashboard:latest", "88b1e60c5a72", "c40d97ef1b36"],
  ["container_proxy_image", "container_image", "docker.io/library/nginx:latest", "5d3e8f0a91bc", null],
]) {
  const id = `update.tower_${key}`;
  unraidUpdates.entities[id] = { entity_id: id, platform: "unraid_management_agent", device_id: "uma_srv", translation_key: tk };
  unraidUpdates.states[id] = {
    entity_id: id,
    state: !latest ? "unknown" : latest === installed ? "off" : "on",
    attributes: { title, installed_version: installed, latest_version: latest, in_progress: false },
  };
}

// One mock Home Assistant per brand, the shape scripts/screenshots.mjs mounts the cards with.
export const mocks = {
  ugreen: { states },
  synology,
  synologyArc,
  synologyPackages,
  synologyUps,
  qnap,
  asustor,
  snmp,
  truenas,
  unraid,
  unraid_agent,
  unraidUpdates,
};
