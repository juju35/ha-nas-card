// A community feed supplies candidates only. The NAS, package and installed version
// always come from Home Assistant's Synology DSM integration.
import { NO_VALUE } from "./entity-discovery.js";

const packageText = (value) => typeof value === "string" && !NO_VALUE.has(value.trim()) && value.trim() !== "none" ? value.trim() : "";
const packageVersion = /^\d+(?:[.-]\d+){1,6}$/;
const dsmVersion = /^\d+(?:\.\d+){1,3}$/;

// Compare decimal components, including the build after a dash. Do not rank
// pre-releases, arbitrary text, or versions with a different build convention.
export const comparePackage = (a, b) => {
  const x = a.split(/[.-]/);
  const y = b.split(/[.-]/);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? "0").localeCompare(y[i] ?? "0", "en", { numeric: true });
    if (diff) return diff;
  }
  return 0;
};

export const packageCatalog = (feed, os, now) => {
  const offers = new Map();
  if (!feed || NO_VALUE.has(feed.state)) return offers;
  const { checked_at, packages } = feed.attributes ?? {};
  if (typeof checked_at !== "string") return offers;
  const age = now - Date.parse(checked_at);
  if (!Array.isArray(packages) || !(age >= 0 && age < 3 * 3600000)) return offers;
  const dsm = packageText(os?.attributes?.installed_version).match(/^(?:DSM\s+)?(\d+\.\d+(?:\.\d+)?)(?:-|$|\s)/i)?.[1];
  if (!dsm || os.state === "unavailable") return offers;
  for (const row of packages) {
    const id = packageText(row?.entity_id);
    const version = packageText(row?.version);
    const min = packageText(row?.minimum);
    const max = row?.maximum ?? "";
    if (!id.startsWith("update.") || !packageVersion.test(version) || !dsmVersion.test(min)) continue;
    if (comparePackage(dsm, min) < 0 || (max !== "" && (typeof max !== "string" || !dsmVersion.test(max) || comparePackage(dsm, max) > 0))) continue;
    // A feed can contain multiple architectures. Do not guess which one to use.
    offers.set(id, offers.has(id) ? null : version);
  }
  return offers;
};

// A container is named after its image without its registry nor its tag ("ghcr.io/home/app:2.1" → "app").
const containerName = (title) => title.split("@")[0].split("/").pop().split(":")[0];

// `kinds`: update entity → "plugin" or "container" (Unraid); any other is a Synology package, the only ones the
// community feed completes. A container has no version to show: a tag that does not move, or an image digest.
export const packageRows = (nas, states, feed, now = Date.now(), kinds = {}) => {
  const offers = nas.brand === "synology" ? packageCatalog(feed, states[nas.scalars.update], now) : new Map();
  const rows = [];
  for (const id of nas.packages ?? []) {
    const s = states[id];
    if (!s || s.state === "unavailable") continue;
    const a = s.attributes ?? {};
    const kind = kinds[id] ?? "package";
    const title = packageText(a.title);
    const full = packageText(a.friendly_name) || id;
    const name = (kind === "container" ? containerName(title) : title) || full;
    const installed = packageText(a.installed_version);
    const native = packageText(a.latest_version);
    const candidate = offers.get(id);
    const busy = a.in_progress === true || typeof a.in_progress === "number";
    const community = !!candidate && !native && s.state !== "on" && !busy && packageVersion.test(installed)
      && candidate.includes("-") === installed.includes("-");
    const latest = community ? candidate : native;
    let status = "unknown";
    if (busy) status = "package_progress";
    else if (latest && latest !== installed && latest === a.skipped_version) status = "package_skipped";
    else if (s.state === "on") status = "update_available";
    else if (community && comparePackage(latest, installed) > 0) status = "package_candidate";
    else if (installed && installed === latest) status = "up_to_date";
    rows.push({ id, name, full, kind, installed, latest, community, status });
  }
  // Two containers of the same image are told apart by the names of their entities.
  const count = new Map();
  for (const r of rows) count.set(r.name, (count.get(r.name) ?? 0) + 1);
  for (const r of rows) if (r.kind === "container" && count.get(r.name) > 1) r.name = r.full;
  return rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
};
