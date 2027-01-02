// ---------------------------------------------------------------------------
// Entity discovery — registry integrations (Synology DSM, QNAP)
// ---------------------------------------------------------------------------
//
// These integrations tag no attribute on their states: their entities are found through the entity
// registry (platform), typed by their language-independent translation_key, and grouped per NAS
// through the device registry. Synology attaches volumes and disks to child devices of the NAS;
// QNAP keeps everything on one device and tells volumes and drives apart in the entity names.
import { attrBytes, num, toBytes } from "./helpers.js";
import { discoverUgreen } from "./entity-discovery.js";
import { mapGlances } from "./glances.js";
import { mapSnmp, SNMP_BRAND, snmpRoots } from "./snmp.js";
import { mapTruenas, TRUENAS_BRAND, truenasFacts } from "./truenas.js";

// Glances and SNMP Device come last: they read any machine, so a NAS with an integration of its own is the default before
// them.
export const REGISTRY_PLATFORMS = { synology: "synology_dsm", qnap: "qnap", asustor: "asustor", unraid: "unraid", unraid_agent: "unraid_management_agent", omv: "omv", truenas: "truenas_link", glances: "glances", snmp: "snmp_device" };
// Unraid through its two integrations: "Unraid" (GraphQL API, domain unraid) and "Unraid Management Agent" (the
// agent plugin, domain unraid_management_agent). Both keep the server on one device and tell the disks and network
// interfaces apart in the entity names (the agent also in a disk_name attribute).
export const UNRAID_BRANDS = new Set(["unraid", "unraid_agent"]);
// Brands whose volumes, disks and network interfaces are child devices of the NAS device.
export const CHILD_DEVICE_BRANDS = new Set(["synology", "asustor"]);

// NAS-level translation_key → scalar slot.
export const SYNO_SCALARS = {
  cpu_total_load: "cpu_usage",
  memory_real_usage: "ram_usage",
  memory_total_real: "ram_total",
  memory_available_real: "ram_available",
  temperature: "sys_temp",
  network_up: "lan_up",
  network_down: "lan_down",
};
export const QNAP_SCALARS = {
  cpu_usage: "cpu_usage",
  cpu_temp: "cpu_temp",
  system_temp: "sys_temp",
  memory_percent_used: "ram_usage",
  memory_used: "ram_used",
  memory_size: "ram_total",
  status: "server_status",
  uptime: "boot",
};
// ASUSTOR (ha-asustor, SNMP): fan_speed / fan_speed_n and cpu_temperature(_n) / system_temperature(_n) are handled by
// their prefix (the "_n" variants exist when the NAS has several fans or sensors); the update entity is its "adm" one.
export const ASUSTOR_SCALARS = {
  cpu_usage: "cpu_usage",
  memory_usage: "ram_usage",
  memory_total: "ram_total",
  memory_available: "ram_available",
  uptime: "runtime",
  cpu_model: "cpu_model",
};
export const ASUSTOR_TEMPS = { cpu_temperature: "cpu_temp", system_temperature: "sys_temp" };
// Unraid (both integrations): server translation_key → scalar slot. The array state (GraphQL) or the agent's system
// status is the server status; the agent's buttons and Unraid OS update are the power buttons and the update.
export const UNRAID_SCALARS = {
  cpu_usage: "cpu_usage",
  cpu_temperature: "cpu_temp",
  ram_usage: "ram_usage",
  ram_used: "ram_used",
  temperature_motherboard: "sys_temp",
  motherboard_temperature: "sys_temp",
  array_state: "server_status",
  system_status: "server_status",
  uptime: "boot",
  system_reboot: "reboot",
  system_shutdown: "shutdown",
  unraid_os: "update",
};
// What an update entity beside the system's is about, by translation_key: the plugins (agent) and the Docker containers
// (both integrations, on a device of their own with the agent's option) of Unraid.
export const PACKAGE_KINDS = { plugin: "plugin", docker_container_update: "container", container_image: "container", container_device_image: "container" };
// Unraid disks and network interfaces: the entities of one disk or interface are joined on its name.
export const UNRAID_DISK_KEYS = { disk_usage: "usage", disk_temperature: "temperature", disk_health: "smart" };
export const UNRAID_RATES = { network_interface_rx: "lan_down", network_interface_tx: "lan_up", network_rx: "lan_down", network_tx: "lan_up" };
// Size attributes of the Unraid array and disk sensors ("3.6 TB", binary units), by integration.
export const UNRAID_SIZE_ATTRS = {
  total: ["total", "total_capacity", "total_size"],
  used: ["used", "used_space", "used_size"],
  free: ["free", "free_space", "free_size"],
};

// Volume and disk translation_key → per-device slot (Synology prefixes volume_/disk_, QNAP volume_/drive_).
export const VOLUME_KEYS = {
  volume_percentage_used: "used_pct",
  volume_size_used: "used_size",
  volume_size_total: "total_size",
  volume_size_free: "available_size",
  volume_status: "status",
  // ASUSTOR
  volume_usage: "used_pct",
  volume_used: "used_size",
  volume_total: "total_size",
  volume_free: "available_size",
  volume_raid_level: "level",
  volume_filesystem: "filesystem",
};
export const DISK_KEYS = {
  disk_temp: "temperature",
  disk_status: "status",
  disk_smart_status: "smart",
  disk_exceed_bad_sector_thr: "bad_sectors",
  disk_below_remain_life_thr: "low_life",
  drive_temp: "temperature",
  drive_smart_status: "status",
  // ASUSTOR
  disk_temperature: "temperature",
  disk_health: "smart",
  disk_size: "size",
};
// ASUSTOR: translation_key of the rates of a network interface (a child device) → network tile.
export const ASUSTOR_RATES = { if_receive_rate: "lan_down", if_transmit_rate: "lan_up" };
// Default object id of Synology's translation-key-less temperature sensors ("…_temperature", or
// "…_temp" in older installs), de-duplicated or not.
export const TEMP_ID_RE = /_temp(?:erature)?(?:_\d+)?$/;

// Registry lookups are cached on the registry objects, which Home Assistant replaces whenever an
// entity or a device changes (the states are read again on every discovery through the mapped ids).
export let _registries = { entities: null, devices: null, cache: new Map() };
export const registryCache = (hass) => {
  if (_registries.entities !== hass.entities || _registries.devices !== hass.devices)
    _registries = { entities: hass.entities, devices: hass.devices, cache: new Map() };
  return _registries.cache;
};

// Devices hosting entities of one platform (cached with the registries).
export const platformDevices = (hass, platform) => {
  const cache = registryCache(hass);
  const key = `devices\n${platform}`;
  if (!cache.has(key)) {
    const ids = new Set();
    for (const e of Object.values(hass.entities || {})) if (e?.platform === platform && e.device_id) ids.add(e.device_id);
    cache.set(key, ids);
  }
  return cache.get(key);
};

// Root device of the NAS: up the via_device chain while the parent belongs to the same integration.
// Other integrations link devices too (#74: FRITZ!Box Tools puts network clients, the NAS merged in
// by its MAC address, behind the mesh repeater they go through; the merged NAS device then carries
// the FRITZ!Box config entry as well). A parent hosting no entity of the platform is another
// integration's device and ends the chain.
export const rootDevice = (hass, id, platform) => {
  let d = hass.devices?.[id];
  // A child device (an Unraid container) names its parent, not a device it goes through.
  for (let i = 0; (d?.parent_device_id || d?.via_device_id) && i < 4; i++) {
    const p = hass.devices[d.parent_device_id || d.via_device_id];
    if (!p || (platform && !platformDevices(hass, platform).has(p.id))) break;
    d = p;
  }
  return d;
};

// Home Assistant device id (registry key), never shown as a label.
export const DEVICE_ID_RE = /^[0-9a-f]{32}$/;

export const naturalOrder = (a, b) => a.localeCompare(b, "en", { numeric: true });

// `nas` option of a Synology DSM or QNAP NAS: the name of its device (as shown in Home Assistant,
// renamed or not), readable in the YAML; the device id only when another NAS has the same name.
// Device ids written by earlier versions are still read.
export const deviceName = (d) => String(d?.name_by_user || d?.name || "").trim();
export const sameName = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
export const allRegistryRoots = (hass) => Object.keys(REGISTRY_PLATFORMS).flatMap((b) => [...registryRoots(hass, b).keys()]);
export const registryNasValue = (hass, rootId) => {
  const name = deviceName(hass.devices[rootId]);
  if (!name) return rootId;
  const twins = allRegistryRoots(hass).filter((id) => sameName(deviceName(hass.devices[id]), name));
  return twins.length === 1 ? name : rootId;
};
// `nas` value of a discovered NAS (UGREEN: its UGNAS_device_id).
export const nasValue = (hass, nas) => (nas.brand === "manual" ? "" : nas.nasId && nas.brand !== "ugreen" ? registryNasValue(hass, nas.nasId) : nas.nasId);
export const resolveRoot = (hass, byRoot, nas) => {
  if (byRoot.has(nas)) return nas;
  const want = String(nas).trim();
  const named = [...byRoot.keys()].filter((id) => sameName(deviceName(hass.devices[id]), want));
  return named.length === 1 ? named[0] : null;
};

/** The NAS of one registry integration: root device id → sorted entity ids (NAS and child devices). */
const OMV_SCALARS = {
  cpu_utilization: "cpu_usage", cpu_load: "cpu_usage", memory_usage: "ram_usage", memory: "ram_usage",
  memory_used: "ram_used", memory_total: "ram_total", reachable: "server_status", rx: "lan_down", tx: "lan_up",
};
const OMV_SIZES = { disk_used_percent: "used_pct", disk_used_size: "used_size", disk_total_size: "total_size", disk_free_size: "available_size" };
const omvKey = (id, e) => {
  if (e.translation_key) return e.translation_key;
  const suffix = id.match(/_(cpu_utilization|cpu_load|memory_usage|memory_used|memory_total|memory|reachable|uptime|rx|tx|used_size|free_size|total_size|used|reboot|shutdown)$/)?.[1];
  if (suffix === "used") return "disk_used_percent";
  return suffix?.endsWith("_size") ? `disk_${suffix}` : suffix;
};

// The one update flag of the openmediavault integration ("Update available", on while the server has packages to
// update): neither a list nor a version.
const isOmvUpdate = (hass, id, e) =>
  e.platform === "openmediavault" &&
  id.startsWith("binary_sensor.") &&
  (hass.states[id]?.attributes?.device_class === "update" || id.endsWith("_update_available"));

// OMV disk devices can be siblings of the server. Only join them through an unambiguous entry.
const omvRoots = (hass, byRoot) => {
  const servers = new Map();
  const disks = new Set();
  const parts = [];
  for (const [id, e] of Object.entries(hass.entities)) {
    if (e?.platform !== "omv" && e?.platform !== "openmediavault") continue;
    const dev = hass.devices[e.device_id];
    if (!dev) continue;
    const entry = e.config_entry_id || (dev.config_entries?.length === 1 && dev.config_entries[0]);
    const key = omvKey(id, e);
    if (key?.startsWith("disk_")) disks.add(dev.id);
    parts.push({ id, entry, dev, key, platform: e.platform });
  }
  // Inspect every entity before choosing roots. A renamed disk sensor may look like a CPU or RAM sensor.
  for (const { id, entry, dev, key, platform } of parts) {
    if (disks.has(dev.id) || (platform === "openmediavault" && dev.via_device_id)) continue;
    if (!Object.hasOwn(OMV_SCALARS, key) && key !== "uptime" && !id.startsWith("update.")) continue;
    if (!byRoot.has(dev.id)) byRoot.set(dev.id, []);
    if (entry) servers.set(entry, servers.has(entry) && servers.get(entry) !== dev.id ? null : dev.id);
  }
  for (const { id, entry, dev } of parts) {
    const root = byRoot.has(dev.id) ? dev.id : servers.get(entry) || dev.via_device_id;
    byRoot.get(root)?.push(id);
  }
};

export const registryRoots = (hass, brand) => {
  const cache = registryCache(hass);
  const key = `roots\n${brand}`;
  if (cache.has(key)) return cache.get(key);
  const byRoot = new Map();
  if (hass.entities && hass.devices) {
    if (brand === "omv") omvRoots(hass, byRoot);
    else if (brand === SNMP_BRAND) snmpRoots(hass, byRoot);
    else for (const [id, e] of Object.entries(hass.entities)) {
      if (e?.platform !== REGISTRY_PLATFORMS[brand] || !e.device_id) continue;
      const root = rootDevice(hass, e.device_id, REGISTRY_PLATFORMS[brand]);
      if (!root) continue;
      if (!byRoot.has(root.id)) byRoot.set(root.id, []);
      byRoot.get(root.id).push(id);
    }
    // Numeric order: bay 10 after bay 9 ("drive_10_…" sorts before "drive_1_…" as plain strings),
    // eth10 after eth2. Synology and QNAP slots are created, and then shown, in this order.
    for (const ids of byRoot.values()) ids.sort(naturalOrder);
  }
  cache.set(key, byRoot);
  return byRoot;
};

// The specific volume or drive of a QNAP entity only shows in its name, where the integration
// inserts it ({monitor_device}): the words an entity does not share with the others of its
// translation_key group are that insert, whatever the language.
export const monitorOf = (names, i) => {
  if (names.length < 2) return "";
  const words = names.map((n) => String(n || "").split(/\s+/));
  const w = words[i];
  let a = 0;
  while (a < w.length && words.every((o) => o[a] === w[a])) a++;
  let b = 0;
  while (b < w.length - a && words.every((o) => o[o.length - 1 - b] === w[w.length - 1 - b])) b++;
  return w.slice(a, w.length - b).join(" ");
};
// Trailing parenthesized insert of an entity name (QNAP volume names), doubling as the label.
export const parenOf = (name) => (String(name || "").match(/\(([^()]*)\)[^()]*$/) || [])[1] ?? null;
// Trailing parenthesized part of a device name ("hostname (Volume 1)" → "Volume 1").
// Without that part, the device name itself, never the device id (#74).
export const deviceLabel = (name) => (String(name || "").match(/\(([^()]*)\)\s*$/) || [])[1] ?? (String(name || "").trim() || undefined);

export const set = (obj, k, id) => {
  if (!(k in obj)) obj[k] = id;
};

/** Map the entities of one Synology DSM or QNAP NAS to the structure the cards render. */
export const discoverRegistry = (hass, brand, nasId) => {
  const cache = registryCache(hass);
  const key = `${brand}\n${nasId || ""}`;
  // These units can arrive after the registry. Keep the same NAS object for ordinary state updates
  // (the render signature uses its identity), but rebuild when the interpretation changes.
  const unitsKey = `${key}\nunits`;
  const unitOf = (id) => hass.states[id]?.attributes?.unit_of_measurement;
  if (cache.has(key)) {
    const units = cache.get(unitsKey);
    if (!units || units.every(([id, unit]) => unitOf(id) === unit)) return cache.get(key);
  }

  const byRoot = registryRoots(hass, brand);
  const rootId = nasId ? resolveRoot(hass, byRoot, nasId) : ([...byRoot.keys()].sort()[0] ?? null);
  const nas = { brand, nasId: rootId, scalars: {}, fans: {}, pools: {}, info: null };
  if (!rootId) {
    cache.set(key, nas);
    return nas;
  }
  const dev = hass.devices[rootId];
  nas.info = { name: dev.name_by_user || dev.name, model: dev.model, version: dev.sw_version, url: dev.configuration_url };
  const units = [];
  if (brand === "omv") cache.set(unitsKey, units);
  if (brand === "glances") {
    nas.pools[1] = { volumes: {}, disks: {} };
    mapGlances(hass, nas, byRoot.get(rootId));
    cache.set(key, nas);
    return nas;
  }
  if (brand === SNMP_BRAND) {
    mapSnmp(hass, nas, byRoot.get(rootId));
    cache.set(key, nas);
    return nas;
  }
  if (brand === TRUENAS_BRAND) {
    mapTruenas(hass, nas, byRoot.get(rootId));
    cache.set(key, nas);
    return nas;
  }
  const SCALARS_BY_KEY = { synology: SYNO_SCALARS, qnap: QNAP_SCALARS, asustor: ASUSTOR_SCALARS, unraid: UNRAID_SCALARS, unraid_agent: UNRAID_SCALARS }[brand];
  const unraid = UNRAID_BRANDS.has(brand);
  const pool = (nas.pools[1] = { volumes: {}, disks: {} });
  const groups = {};
  // Label of a child device (a volume or a disk). ha-asustor names them "<NAS name> <part>" ("NAS Disk 1"): the NAS
  // name is left out, so that a narrow disk tile keeps "Disk 1" instead of cutting "NAS Disk…".
  const childLabel = (d) => {
    const name = String(d?.name_by_user || d?.name || "");
    const root = deviceName(dev);
    return deviceLabel(brand === "asustor" && root && name.toLowerCase().startsWith(`${root.toLowerCase()} `) ? name.slice(root.length + 1) : name);
  };

  for (const id of byRoot.get(rootId)) {
    const e = hass.entities[id];
    const tk = brand === "omv" ? omvKey(id, e) : e.translation_key;
    if (brand === "omv") {
      if (e.device_id !== rootId) {
        if (e.platform === "openmediavault" && id.startsWith("sensor.")) {
          // The Filesystem device groups several volumes, each with a percentage sensor.
          const unit = unitOf(id);
          units.push([id, unit]);
          if (unit === "%") pool.volumes[id] = { labelText: e.name || e.original_name || hass.states[id].attributes.friendly_name || id, used_pct: id };
        } else if (Object.hasOwn(OMV_SIZES, tk)) {
          const volume = pool.volumes[e.device_id] ??= { labelText: childLabel(hass.devices[e.device_id]) };
          set(volume, OMV_SIZES[tk], id);
        }
        continue;
      }
      // Never let generic button heuristics override the registry action.
      if (id.startsWith("button.")) {
        if (tk === "shutdown" || tk === "reboot") set(nas.scalars, tk, id);
      } else if (id.startsWith("update.") || isOmvUpdate(hass, id, e)) {
        set(nas.scalars, "update", id);
      } else if (tk === "uptime") {
        const unit = unitOf(id);
        units.push([id, unit]);
        set(nas.scalars, unit ? "runtime" : "boot", id);
      } else if (Object.hasOwn(OMV_SCALARS, tk)) {
        set(nas.scalars, OMV_SCALARS[tk], id);
      }
      continue;
    }
    // Synology's NAS and disk temperature sensors carry no translation_key (their name comes from
    // the temperature device class): they are told by that class, or by their id when the state
    // is not loaded yet.
    const isTemp = brand === "synology" && !tk && id.startsWith("sensor.") && (hass.states[id]?.attributes?.device_class === "temperature" || TEMP_ID_RE.test(id));
    // The container and plugin updates of Unraid (a container's own device included).
    if (unraid && tk in PACKAGE_KINDS && id.startsWith("update.")) {
      (nas.packages ??= []).push(id);
      continue;
    }
    if (unraid) {
      // Unraid: only the server device (the agent's Docker, VMs and controller devices hang under it).
      if (e.device_id !== rootId) continue;
      if (tk === "array_usage") set((pool.volumes.array ??= { labelText: "Array" }), "used_pct", id);
      else if (tk in UNRAID_DISK_KEYS || tk in UNRAID_RATES) (groups[tk] ??= []).push(id);
      else if (tk === "fan" && id.startsWith("sensor.")) nas.fans[Object.keys(nas.fans).length + 1] = id;
      else if (tk in SCALARS_BY_KEY) set(nas.scalars, SCALARS_BY_KEY[tk], id);
      continue;
    }
    if (CHILD_DEVICE_BRANDS.has(brand) && e.device_id !== rootId) {
      // Child device of the NAS: a volume or a disk, labelled and (for disks) modelled by its device.
      const d = hass.devices[e.device_id];
      if (brand === "asustor" && tk in ASUSTOR_RATES) set(nas.scalars, ASUSTOR_RATES[tk], id); // First interface feeds the tiles.
      else if (tk in VOLUME_KEYS) set((pool.volumes[e.device_id] ??= { labelText: childLabel(d) }), VOLUME_KEYS[tk], id);
      else if (tk in DISK_KEYS || isTemp)
        set((pool.disks[e.device_id] ??= { labelText: childLabel(d), modelText: d?.model }), isTemp ? "temperature" : DISK_KEYS[tk], id);
    } else if (isTemp) {
      set(nas.scalars, "sys_temp", id);
    } else if (brand === "synology" && tk === "status" && id.startsWith("binary_sensor.")) {
      set(nas.scalars, "server_status", id); // Security status: a safety binary sensor, on = issue found.
    } else if (brand === "asustor" && /^fan_speed(_n)?$/.test(tk)) {
      nas.fans[Object.keys(nas.fans).length + 1] = id; // Entities are sorted: fans stay in order.
    } else if (brand === "asustor" && /^(cpu|system)_temperature(_n)?$/.test(tk)) {
      set(nas.scalars, ASUSTOR_TEMPS[tk.replace(/_n$/, "")], id);
    } else if (tk in SCALARS_BY_KEY) {
      set(nas.scalars, SCALARS_BY_KEY[tk], id);
    } else if (e.device_id === rootId && id.startsWith("update.")) {
      // Package entities share the DSM device and may sort before the OS.
      if (brand === "synology" && tk === "package_update") (nas.packages ??= []).push(id);
      else if (brand === "synology" && tk === "update") nas.scalars.update = id;
      else set(nas.scalars, "update", id);
    } else if (
      e.device_id === rootId &&
      id.startsWith("button.") &&
      (tk === "reboot" || hass.states[id]?.attributes?.device_class === "restart")
    ) {
      set(nas.scalars, "reboot", id); // Synology "Reboot" (restart device class; "Shutdown" has none).
    } else if (
      e.device_id === rootId &&
      id.startsWith("button.") &&
      (tk === "shutdown" || (!tk && (/_shutdown$/.test(id) || hass.states[id]?.attributes?.icon === "mdi:power")))
    ) {
      set(nas.scalars, "shutdown", id); // Synology "Shutdown": no translation key nor device class, mdi:power.
    } else if (brand === "qnap" && (tk in VOLUME_KEYS || tk in DISK_KEYS || tk === "network_rx" || tk === "network_tx")) {
      (groups[tk] ??= []).push(id);
    } else if (!tk && id.startsWith("sensor.") && hass.states[id]?.attributes?.device_class === "timestamp") {
      set(nas.scalars, "boot", id); // Synology "Last boot" carries no translation_key.
    }
  }

  if (unraid) {
    // Network: the first interface (sorted entity ids) feeds the two tiles.
    for (const [tk, slot] of Object.entries(UNRAID_RATES)) if (groups[tk]) set(nas.scalars, slot, groups[tk][0]);
    // Disks: the agent names each disk in a disk_name attribute; otherwise the words of the entity name that the
    // other disks' entities do not share ("Disk disk1 usage" → disk1). The disk's health is a problem binary sensor
    // (GraphQL, on = problem) or a SMART word (agent).
    const nameOf = (id) => hass.states[id]?.attributes?.friendly_name || id.split(".")[1];
    for (const tk of Object.keys(UNRAID_DISK_KEYS)) {
      const ids = groups[tk] || [];
      const names = ids.map(nameOf);
      ids.forEach((id, i) => {
        const label = String(hass.states[id]?.attributes?.disk_name ?? "").trim() || monitorOf(names, i) || "1";
        const slot = (pool.disks[label] ??= { labelText: label === "1" ? undefined : label });
        set(slot, tk === "disk_health" && id.startsWith("binary_sensor.") ? "problem" : UNRAID_DISK_KEYS[tk], id);
      });
    }
    // In Unraid's order: parity disks, the array's data disks, then the pools (cache…).
    const rank = (k) => (/^parity/i.test(k) ? 0 : /^disk\d/i.test(k) ? 1 : 2);
    pool.disks = Object.fromEntries(Object.entries(pool.disks).sort(([a], [b]) => rank(a) - rank(b) || naturalOrder(a, b)));
  }

  if (brand === "qnap") {
    // Network: the first interface (sorted entity ids) feeds the two tiles.
    if (groups.network_rx) set(nas.scalars, "lan_down", groups.network_rx[0]);
    if (groups.network_tx) set(nas.scalars, "lan_up", groups.network_tx[0]);
    // Volumes and drives: the entities of one volume or drive are joined on the monitor insert of
    // their names; the insert in parentheses (volumes) doubles as the label.
    const nameOf = (id) => hass.states[id]?.attributes?.friendly_name || id.split(".")[1];
    const join = (tks, into) => {
      for (const tk of tks) {
        const ids = groups[tk] || [];
        const names = ids.map(nameOf);
        ids.forEach((id, i) => {
          const label = parenOf(names[i]);
          const mon = label ?? monitorOf(names, i);
          const slot = (into[mon || "1"] ??= {});
          if (label && !slot.labelText) slot.labelText = label;
          set(slot, (tk in VOLUME_KEYS ? VOLUME_KEYS : DISK_KEYS)[tk], id);
        });
      }
    };
    join(["volume_percentage_used", "volume_size_used", "volume_size_free"], pool.volumes);
    join(["drive_temp", "drive_smart_status"], pool.disks);
    // "Volume size" carries no insert in its name: it is only safe with a single volume.
    const volumes = Object.values(pool.volumes);
    if (groups.volume_size_total?.length === 1 && volumes.length === 1) set(volumes[0], "total_size", groups.volume_size_total[0]);
  }
  cache.set(key, nas);
  return nas;
};

/** Map the entities of one NAS, whatever its integration: the UGREEN integration first (its
 * entities carry the attribute), then the registry integrations; a configured nas picks
 * whichever integration knows it. */
export const discover = (hass, nasId) => {
  const ugreen = discoverUgreen(hass, nasId);
  if (ugreen.nasId) return ugreen;
  for (const brand of Object.keys(REGISTRY_PLATFORMS)) {
    const nas = discoverRegistry(hass, brand, nasId);
    if (nas.nasId) return nas;
  }
  return ugreen;
};

// ---------------------------------------------------------------------------
// Manual mapping: the `entities` option
// ---------------------------------------------------------------------------
// A role set by hand feeds the same structure as the discovery (scalars, fans, pools), over what was discovered. A server
// whose integration is not discovered (a Proxmox host with a ZFS pool through MQTT...) is shown from `entities` alone,
// under the brand "manual".
export const MANUAL_BRAND = "manual";
const ENTITY_ID_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
// role → scalar slot of the model.
export const MANUAL_SCALARS = {
  cpu: "cpu_usage",
  ram: "ram_usage",
  ram_used: "ram_used",
  ram_total: "ram_total",
  cpu_temp: "cpu_temp",
  system_temp: "sys_temp",
  status: "server_status",
  lan_down: "lan_down",
  lan_up: "lan_up",
  reboot: "reboot",
  shutdown: "shutdown",
};
// role → slot of a volume / of a disk.
export const MANUAL_VOLUME_KEYS = { state: "state", task: "task", used_percent: "used_pct", used: "used_size", total: "total_size", free: "available_size" };
export const MANUAL_DISK_KEYS = { temperature: "temperature", status: "status", power_on_hours: "power_on_hours", size: "size", problem: "problem" };

const manualEntityId = (v) => (typeof v === "string" && ENTITY_ID_RE.test(v.trim()) ? v.trim() : null);
const manualIsObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const manualText = (v) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
// The volumes or disks of the option: entries that are not objects are skipped, so are the unknown keys and the
// values that are not entity ids; an entry left with no entity is dropped.
const manualSlots = (list, keys, labels) => {
  const out = {};
  if (!Array.isArray(list)) return out;
  list.forEach((item, i) => {
    if (!manualIsObject(item)) return;
    const slot = {};
    for (const [role, k] of Object.entries(keys)) {
      const id = manualEntityId(item[role]);
      if (id) slot[k] = id;
    }
    if (!Object.keys(slot).length) return;
    for (const [role, k] of Object.entries(labels)) if (manualText(item[role])) slot[k] = manualText(item[role]);
    out[String(i + 1)] = slot;
  });
  return out;
};

// Result by `entities` object (the card keeps the same one), then by what was discovered: the render signature relies on
// the identity of the returned object.
const _manualCache = new WeakMap();
const applyManualEntities = (base, spec) => {
  const scalars = {};
  for (const [role, slot] of Object.entries(MANUAL_SCALARS)) {
    const id = manualEntityId(spec[role]);
    if (id) scalars[slot] = id;
  }
  // Uptime: a duration sensor or a boot timestamp, told apart by the state when rendering.
  const uptime = manualEntityId(spec.uptime);
  if (uptime) scalars.runtime = scalars.boot = uptime;
  const fans = (Array.isArray(spec.fans) ? spec.fans : []).map(manualEntityId).filter(Boolean);
  const volumes = manualSlots(spec.volumes, MANUAL_VOLUME_KEYS, { name: "labelText" });
  const disks = manualSlots(spec.disks, MANUAL_DISK_KEYS, { name: "labelText", model: "modelText" });
  const hasVolumes = Object.keys(volumes).length > 0;
  const hasDisks = Object.keys(disks).length > 0;
  if (!base.nasId && !Object.keys(scalars).length && !fans.length && !hasVolumes && !hasDisks) return null;

  let pools = base.pools;
  if (hasVolumes || hasDisks) {
    // The manual volumes (or disks) replace the discovered ones, and with them the RAID state of their pool.
    pools = {};
    for (const [k, p] of Object.entries(base.pools)) pools[k] = { ...(hasVolumes ? {} : p), volumes: hasVolumes ? {} : p.volumes, disks: hasDisks ? {} : p.disks };
    pools[1] ??= { volumes: {}, disks: {} };
    if (hasVolumes) pools[1].volumes = volumes;
    if (hasDisks) pools[1].disks = disks;
  }
  return {
    ...base,
    brand: base.nasId ? base.brand : MANUAL_BRAND,
    nasId: base.nasId || MANUAL_BRAND,
    scalars: { ...base.scalars, ...scalars },
    fans: fans.length ? Object.fromEntries(fans.map((id, i) => [i + 1, id])) : base.fans,
    pools,
  };
};

/** The NAS a card shows: what is discovered (the `nas` option), with the roles of its `entities` option over it; without
 * any NAS discovered, the `entities` alone make one. */
export const discoverFor = (hass, config) => {
  const found = discover(hass, config?.nas);
  const spec = config?.entities;
  if (!manualIsObject(spec)) return found;
  // A server mapped by hand does not borrow the readings of a machine watched by Glances or SNMP Device that the card did not ask for.
  const base = (found.brand === "glances" || found.brand === SNMP_BRAND) && !config.nas ? discoverUgreen(hass) : found;
  const key = base.nasId ? base : null;
  const hit = _manualCache.get(spec);
  if (hit && hit.key === key) return hit.nas ?? found;
  const nas = applyManualEntities(base, spec);
  _manualCache.set(spec, { key, nas });
  return nas ?? found;
};

/** Compute used/total bytes of a volume from the raw sensors (fallback to the human ones). */
export const volumeUsage = (hass, vol) => {
  const st = (k) => vol[k] && hass.states[vol[k]];
  let total = toBytes(st("total_size_raw")) ?? toBytes(st("total_size"));
  let used = toBytes(st("used_size_raw")) ?? toBytes(st("used_size"));
  const avail = toBytes(st("available_size_raw")) ?? toBytes(st("available_size"));
  // Unraid: the sizes are attributes of the usage sensor ("3.6 TB").
  const pctState = st("used_pct");
  if (total === null) total = attrBytes(pctState, UNRAID_SIZE_ATTRS.total);
  if (used === null) used = attrBytes(pctState, UNRAID_SIZE_ATTRS.used);
  // TrueNAS: the total size of a pool is an attribute, in bytes, of its health.
  const facts = truenasFacts(st("state"));
  if (total === null) total = facts.total;
  const free = avail ?? attrBytes(pctState, UNRAID_SIZE_ATTRS.free) ?? facts.free;
  if (used === null && total !== null && free !== null) used = total - free;
  if (total === null && used !== null && free !== null) total = used + free;
  // Unknown used space: no percentage (shown as "—"), rather than an empty bar at 0 %.
  let pct = total && used !== null ? Math.min(100, Math.max(0, (used / total) * 100)) : null;
  // Synology, QNAP and ASUSTOR report the percentage directly: it completes whichever size is missing.
  const direct = num(st("used_pct"));
  if (pct === null && direct !== null) {
    pct = Math.min(100, Math.max(0, direct));
    if (used === null && total !== null) used = (total * pct) / 100;
    else if (total === null && used !== null && pct > 0) total = (used * 100) / pct;
    // Only the free space and the percentage (ASUSTOR: used and total are disabled by default).
    else if (total === null && used === null && free !== null && pct < 100) {
      total = (free * 100) / (100 - pct);
      used = total - free;
    }
  }
  return { total, used, pct };
};

// Same values, compared by identity: used to skip a render when nothing the card shows has changed.
export const sameSig = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);

// Patch the shadow DOM in place from the new HTML: nodes whose tag is unchanged are kept, so keyboard
// focus, hover, embedded pictures and CSS transitions survive an update, and only the changed text and
// attributes are written. Rows of a list carry a data-key (their entity or row id) and are matched by it,
// wherever they moved, so a focused row keeps its own data when the list is reordered (a node matched by
// position would be rewritten with the row taking its place, and Enter would act on that row). Nodes
// without a data-key are matched by position.
export const patchAttrs = (cur, next) => {
  for (const { name } of [...cur.attributes]) if (!next.hasAttribute(name)) cur.removeAttribute(name);
  for (const { name, value } of next.attributes) if (cur.getAttribute(name) !== value) cur.setAttribute(name, value);
};
export const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute("data-key") : null);
export const sameNode = (a, b) => !!a && a.nodeType === b.nodeType && a.nodeName === b.nodeName;
// Moves a kept node. moveBefore (where supported) keeps its focus; insertBefore drops it, which is safe:
// Enter then does nothing rather than act on another row.
export const place = (parent, node, ref) => {
  if (node === ref) return;
  try {
    if (parent.moveBefore && node.parentNode === parent) return parent.moveBefore(node, ref);
  } catch (_e) {
    /* fall back to insertBefore */
  }
  parent.insertBefore(node, ref);
};
export const patchChildren = (cur, next) => {
  const old = [...cur.childNodes];
  const fresh = [...next.childNodes];
  const byKey = new Map();
  for (const o of old) {
    const k = keyOf(o);
    if (k !== null && !byKey.has(k)) byKey.set(k, o);
  }
  const used = new Set();
  fresh.forEach((n, i) => {
    const k = keyOf(n);
    let o = k !== null ? byKey.get(k) : old[i];
    if (!sameNode(o, n) || used.has(o) || (k === null && keyOf(o) !== null)) o = null;
    const ref = cur.childNodes[i] ?? null;
    if (!o) {
      cur.insertBefore(n, ref);
      return;
    }
    used.add(o);
    place(cur, o, ref);
    if (n.nodeType === 1) {
      patchAttrs(o, n);
      patchChildren(o, n);
    } else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
  while (cur.childNodes.length > fresh.length) cur.removeChild(cur.lastChild);
};
// The whole width of an element's text, in fractional pixels, even when it is cut with an ellipsis.
export const textWidth = (el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  // The text's whole width, cut or not (a range); the whole-pixel scrollWidth only when the text overflows its box,
  // else a text that fits would read up to a pixel too wide.
  return Math.max(range.getBoundingClientRect().width, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
export const morph = (root, html) => {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  patchChildren(root, tpl.content);
};

export const fireMoreInfo = (node, entityId) => {
  if (!entityId) return;
  node.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
};
