// ---------------------------------------------------------------------------
// Entity discovery: TrueNAS Link (anto294/homeassistant-truenas)
// ---------------------------------------------------------------------------
//
// The server is the "System" device; its disks, apps, datasets, services… are on devices of their own, behind it.
// Entities are typed by their translation_key. The pool, disk or interface they are about is only told by their name
// ("tank free", "sda", "enp3s0 RX"), and the sizes by attributes, in bytes.
import { monitorOf, set } from "./entity-discovery-2.js";
import { NO_VALUE } from "./entity-discovery.js";
import { num } from "./helpers.js";

export const TRUENAS_BRAND = "truenas";
const TRUENAS_SCALARS = {
  system_uptime: "boot",
  system_cpu_usage: "cpu_usage",
  system_cpu_temperature: "cpu_temp",
  system_memory_usage: "ram_usage",
  system_alerts_critical: "server_status",
};
const TRUENAS_POOL_KEYS = { pool_healthy: "state", pool_free: "available_size", pool_scan: "scan" };
const TRUENAS_RATES = { traffic_rx: "lan_down", traffic_tx: "lan_up" };
// The pool TrueNAS itself starts from holds no data: its failure is one of the critical alerts.
const TRUENAS_BOOT_POOL = /^(?:boot-pool|freenas-boot)$/i;
const TRUENAS_PHYSICAL_NET = /^(?:bond\d+|eth\d+|en[opsx]\w+|wl\w+)\b/i;
const TRUENAS_VIRTUAL_NET = /^(?:lo|docker|veth|br-|virbr|vnet|macvtap|tap|tun|wg|zt|tailscale|incusbr)/i;

/** Fill `nas` from the entities (sorted ids) of one TrueNAS server. */
export const mapTruenas = (hass, nas, ids) => {
  const pool = (nas.pools[1] = { volumes: {}, disks: {} });
  // Every server's device is called "System": that name tells nothing.
  nas.info.name = hass.devices[nas.nasId].name_by_user || "TrueNAS";
  const groups = {};
  const nameOf = (id) => String(hass.entities[id].name || hass.states[id]?.attributes?.friendly_name || id.split(".")[1]).trim();
  for (const id of ids) {
    const e = hass.entities[id];
    const tk = e.translation_key;
    if (id.startsWith("update.")) {
      if (e.device_id === nas.nasId) set(nas.scalars, "update", id);
      else (nas.packages ??= []).push(id);
    } else if (Object.hasOwn(TRUENAS_SCALARS, tk ?? "")) set(nas.scalars, TRUENAS_SCALARS[tk], id);
    else if (tk === "disk") pool.disks[nameOf(id)] = { labelText: nameOf(id), temperature: id, facts: id };
    else (groups[tk] ??= []).push(id);
  }
  for (const [tk, slot] of Object.entries(TRUENAS_POOL_KEYS)) {
    const names = (groups[tk] || []).map(nameOf);
    (groups[tk] || []).forEach((id, i) => {
      // What the entities of the other pools do not share; a lone pool: all but the last word ("tank free").
      const name = monitorOf(names, i) || names[i].replace(/\s+\S+$/, "");
      if (!TRUENAS_BOOT_POOL.test(name)) set((pool.volumes[name] ??= { labelText: name }), slot, id);
    });
  }
  for (const [tk, slot] of Object.entries(TRUENAS_RATES)) {
    const list = groups[tk] || [];
    const id = list.find((x) => TRUENAS_PHYSICAL_NET.test(nameOf(x))) ?? list.find((x) => !TRUENAS_VIRTUAL_NET.test(nameOf(x)));
    if (id) set(nas.scalars, slot, id);
  }
};

const truenasSize = (v) => (Number.isFinite(v) && v > 0 ? v : null);

/** What a TrueNAS entity says of itself beside its state: the total size of a pool, the size and the model of a disk. */
export const truenasFacts = (s) => ({ total: truenasSize(s?.attributes?.Total), free: num({ state: s?.attributes?.Available }), size: truenasSize(s?.attributes?.Size), model: String(s?.attributes?.Model ?? "").trim() });

/** State of a pool as one word: its ZFS status when it is not online, a scrub or a resilver, else healthy. */
export const truenasPoolState = (healthy, scan) => {
  if (!healthy || NO_VALUE.has(healthy.state)) return healthy;
  const status = String(healthy.attributes?.Status ?? "").toLowerCase();
  const failed = status && !/^(online|unknown)$/.test(status) ? status : healthy.state === "off" ? "warning" : "";
  // A degraded pool being rebuilt says so: the rebuilding is what there is to follow.
  const task = scan && /^(scrubbing|resilvering)$/.test(scan.state) ? scan.state : "";
  return { ...healthy, state: task === "resilvering" ? task : failed || task || "healthy" };
};
