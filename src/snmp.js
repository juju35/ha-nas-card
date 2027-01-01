// ---------------------------------------------------------------------------
// Entity discovery: SNMP Device (juju35/ha-snmp-device), a NAS or a Linux server read over SNMP
// ---------------------------------------------------------------------------
//
// One device per machine, which can also be a switch or a UPS: only those that are a NAS or a server count. The sensors
// every device has are typed by their translation_key; those of the maker's profile have none, their name is the same
// in every language. SNMP gives neither the volumes nor each drive, only the temperature of the hottest one.
import { naturalOrder, set } from "./entity-discovery-2.js";
import { brandOfModel } from "./helpers.js";

export const SNMP_BRAND = "snmp";
const SNMP_SCALARS = { cpu: "cpu_usage", memory: "ram_usage", last_restart: "boot", uptime: "runtime", online: "online" };
const SNMP_NAMES = { "cpu usage": "cpu_usage", "memory usage": "ram_usage", temperature: "sys_temp", "cpu temperature": "cpu_temp", "dsm update": "update" };
const SNMP_MAKERS = { synology: "synology", qnap: "qnap", ugreen: "ugreen", asustor: "asustor" };
const SNMP_PHYSICAL_NET = /^(?:bond\d+|(?:ovs_)?eth\d+|en[opsx]\w+|br\d+|port \d+|wl\w+)$/i;
const SNMP_VIRTUAL_NET = /^(?:lo$|docker|veth|br-|virbr|vnet|vmbr|tap|tun|wg|zt|tailscale|sit|ip6)/i;
// A machine named by its system: "Linux nas 6.1.0-18-amd64 #1 SMP…"
const SNMP_LINUX = /^Linux\b(?:\s+\S+\s+(\d[^\s#]*))?/;

const snmpName = (id, e) => String(e.name || id.split(".")[1].replace(/_/g, " ")).trim();

/** The brand of a NAS from what the device says of itself; null for another machine. */
export const snmpMaker = (dev) => {
  const maker = String(dev?.manufacturer || "").toLowerCase();
  return Object.entries(SNMP_MAKERS).find(([name]) => maker.includes(name))?.[1] ?? brandOfModel(String(dev?.model || "").toUpperCase().replace(/\s+/g, ""));
};

/** Whether a device is a NAS, or a Linux server: not a switch, an access point, a UPS… */
const isSnmpNas = (dev, entries) => {
  const names = entries.map(([id, e]) => snmpName(id, e).toLowerCase());
  if (names.some((n) => /^(?:battery|poe|printed) /.test(n)) || entries.filter(([, e]) => e.translation_key === "link" && /^port \d+$/i.test(e.name || "")).length > 4) return false;
  if (snmpMaker(dev) || names.includes("hottest disk")) return true;
  return SNMP_LINUX.test(dev?.model || "") && entries.some(([, e]) => e.translation_key === "cpu" || e.translation_key === "memory");
};

/** The NAS of the integration: device id → entity ids. */
export const snmpRoots = (hass, byRoot) => {
  const devices = new Map();
  for (const [id, e] of Object.entries(hass.entities)) {
    if (e?.platform !== "snmp_device" || !hass.devices[e.device_id]) continue;
    if (!devices.has(e.device_id)) devices.set(e.device_id, []);
    devices.get(e.device_id).push([id, e]);
  }
  for (const [deviceId, entries] of devices) if (isSnmpNas(hass.devices[deviceId], entries)) byRoot.set(deviceId, entries.map(([id]) => id));
};

/** Fill `nas` from the entities (sorted ids) of one device. */
export const mapSnmp = (hass, nas, ids) => {
  const dev = hass.devices[nas.nasId];
  nas.maker = snmpMaker(dev);
  const linux = SNMP_LINUX.exec(dev.model || "");
  if (linux) nas.info.model = ["Linux", linux[1]].filter(Boolean).join(" ");
  const pool = (nas.pools[1] = { volumes: {}, disks: {} });
  const rates = {};
  let health = null;
  for (const id of ids) {
    const e = hass.entities[id];
    const name = snmpName(id, e);
    const key = name.toLowerCase();
    if (Object.hasOwn(SNMP_SCALARS, e.translation_key)) set(nas.scalars, SNMP_SCALARS[e.translation_key], id);
    else if (e.translation_key === "received_rate" || e.translation_key === "sent_rate") {
      const net = name.replace(/ (?:receive|send) rate$/i, "");
      (rates[net] ??= {})[e.translation_key === "sent_rate" ? "lan_up" : "lan_down"] = id;
    } else if (e.translation_key) continue;
    else if (Object.hasOwn(SNMP_NAMES, key)) set(nas.scalars, SNMP_NAMES[key], id);
    else if (key === "system status") health = id;
    else if (key === "hottest disk") pool.disks.hottest = { labelText: name, temperature: id, hottest: true };
    else if (/^fan(?: \d+)?$/.test(key)) nas.fans[Object.keys(nas.fans).length + 1] = id;
  }
  // What a Synology says of itself, else whether the machine answers.
  const status = health ?? nas.scalars.online;
  if (status) nas.scalars.server_status = status;
  const nets = Object.keys(rates).sort(naturalOrder);
  const net = nets.find((n) => SNMP_PHYSICAL_NET.test(n)) ?? nets.find((n) => !SNMP_VIRTUAL_NET.test(n));
  if (net) Object.assign(nas.scalars, rates[net]);
};
