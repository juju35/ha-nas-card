// ---------------------------------------------------------------------------
// Entity discovery: Glances (built in, any machine running the Glances server: ZimaOS, CasaOS, a Debian box…)
// ---------------------------------------------------------------------------
//
// One device per server, without a model. Entities are typed by their translation_key; the file system, sensor or
// network interface they are about is only told by their name, where the integration inserts it ("/DATA disk used"),
// before or after the translated words.
import { naturalOrder, set } from "./entity-discovery-2.js";

const GLANCES_SCALARS = { cpu_usage: "cpu_usage", memory_usage: "ram_usage", memory_use: "ram_used", uptime: "boot" };
const GLANCES_VOLUME_KEYS = { disk_usage: "used_pct", disk_used: "used_size", disk_size: "total_size", disk_free: "available_size" };
// Mounts of the system itself, or of files bound into the Glances container (/etc/hosts…): no storage of the NAS. Drives
// mounted under /run/media or /var/mnt, as some distributions do, are.
const GLANCES_SYSTEM_MOUNT = /^(?:\/rootfs)?\/(?:boot|dev|etc|nix|overlay|proc|run(?!\/media\/)|snap|sys|tmp|usr|var(?!\/(?:home|media|mnt|srv)(?:\/|$))|mnt\/(?:boot|overlay))(?:\/|$)/;
const GLANCES_GPU = /\(GPU [^)]*\)/;
const GLANCES_DISK = /(?:^|[\s/])(sd[a-z]+|hd[a-z]+|nvme\d+\w*|(?:drivetemp|composite)(?: \d+)?)(?=\s|$)/i;
// CPU temperatures, the whole package before a single core; then the board's.
const GLANCES_CPU_TEMPS = [/\bpackage\b/i, /\b(?:tctl|tdie)\b/i, /(?:^|[\s_])(?:cpu|soc|coretemp|k10temp|x86_pkg)/i, /\bcore\b/i];
const GLANCES_BOARD_TEMP = /\b(?:acpitz|systin|motherboard|mainboard|board|pch\w*)\b/i;
const GLANCES_PHYSICAL_NET = /(?:^|\s)(?:eth\d+|en[opsx]\w+|bond\d+|br\d+|wl\w+)(?=\s|$)/i;
const GLANCES_VIRTUAL_NET = /(?:^|\s)(?:lo|hassio|(?:docker|veth|br-|virbr|vnet|zt|tailscale|wg|tun|tap)\S*)(?=\s|$)/i;

/** The mount point in each name: from its slash (or drive letter) up to the words every name ends with. */
export const glancesMounts = (names, known = []) => {
  const words = names.map((n) => {
    const m = /(?:^|\s)(?=\/|[A-Z]:(?:[\\/]|\s|$))/.exec(n);
    return m ? n.slice(m.index).trim().split(/\s+/) : null;
  });
  // A mount already told apart among more names comes first: fewer names (disabled sensors) say less.
  const seen = (w) => known.filter((k) => `${w.join(" ")} `.startsWith(`${k} `)).sort((a, b) => b.length - a.length)[0];
  const found = words.filter(Boolean);
  if (found.length === 1) {
    // Nothing to compare a lone name with: the integration's own English words are known, else the first word.
    const text = found[0].join(" ");
    const mount = text.replace(/ disk (?:usage|used|size|free)$/i, "");
    return words.map((w) => w && (seen(w) ?? (mount === text ? w[0] : mount)));
  }
  let end = 0;
  while (found.length && found.every((w) => w.length - 1 > end && w.at(-1 - end) === found[0].at(-1 - end))) end++;
  return words.map((w) => w && (seen(w) ?? w.slice(0, w.length - end).join(" ")));
};

/** Whether a volume is one already counted, seen by Glances under another path (a bind mount, a subvolume): same size, same
 * used space. Under 1 GiB used, two new drives of one model look the same: both count. `seen` is filled as it goes. */
export const glancesTwin = (nas, u, seen) => {
  if (nas.brand !== "glances" || !(u.used >= 1024 ** 3)) return false;
  const key = `${u.used}/${u.total}`;
  return seen.has(key) || !seen.add(key);
};

/** Fill `nas` from the entities (sorted ids) of one Glances device. */
export const mapGlances = (hass, nas, ids) => {
  const pool = nas.pools[1];
  const groups = {};
  const nameOf = (id) => String(hass.entities[id].name || hass.states[id]?.attributes?.friendly_name || id.split(".")[1]);
  for (const id of ids) {
    const tk = hass.entities[id].translation_key;
    if (Object.hasOwn(GLANCES_SCALARS, tk)) set(nas.scalars, GLANCES_SCALARS[tk], id);
    else (groups[tk] ??= []).push(id);
  }

  const volumes = {};
  const bySize = Object.entries(GLANCES_VOLUME_KEYS).sort(([a], [b]) => (groups[b]?.length ?? 0) - (groups[a]?.length ?? 0));
  for (const [tk, slot] of bySize) {
    const list = groups[tk] || [];
    const mounts = glancesMounts(list.map(nameOf), Object.keys(volumes));
    list.forEach((id, i) => {
      if (mounts[i]) set((volumes[mounts[i]] ??= { labelText: mounts[i] }), slot, id);
    });
  }
  const mounts = Object.keys(volumes).sort(naturalOrder);
  const storage = mounts.filter((m) => !GLANCES_SYSTEM_MOUNT.test(m));
  // Glances in a container without the host's mounts only sees bound files: one of them still tells the host's disk.
  for (const m of storage.length ? storage : mounts.slice(0, 1)) pool.volumes[m] = volumes[m];

  const temps = (groups.temperature || []).map((id) => ({ id, name: nameOf(id) })).filter((x) => !GLANCES_GPU.test(x.name));
  const rest = [];
  for (const x of temps) {
    const disk = GLANCES_DISK.exec(x.name)?.[1];
    // "Composite" is the name the Linux driver gives the temperature of an NVMe drive.
    if (disk) set((pool.disks[disk] ??= { labelText: disk.replace(/^composite/i, "NVMe") }), "temperature", x.id);
    else rest.push(x);
  }
  for (const re of GLANCES_CPU_TEMPS) {
    const hit = rest.find((x) => re.test(x.name));
    if (hit) set(nas.scalars, "cpu_temp", hit.id);
  }
  const board = rest.find((x) => GLANCES_BOARD_TEMP.test(x.name));
  if (board) set(nas.scalars, "sys_temp", board.id);

  (groups.fan_speed || []).filter((id) => !GLANCES_GPU.test(nameOf(id))).forEach((id, i) => { nas.fans[i + 1] = id; });

  // Network: the first physical interface, else the first that is not a container's, a bridge's or a VPN's.
  for (const [tk, slot] of [["network_rx", "lan_down"], ["network_tx", "lan_up"]]) {
    const list = groups[tk] || [];
    const id = list.find((x) => GLANCES_PHYSICAL_NET.test(nameOf(x))) ?? list.find((x) => !GLANCES_VIRTUAL_NET.test(nameOf(x)));
    if (id) set(nas.scalars, slot, id);
  }
};
