// Arc is a bootloader. Arc Control is a DSM package with its own releases.
// User-selected per NAS, never inferred from a Synology model or package name.
import { comparePackage } from "./packages.js";

const arcVersion = (v) => typeof v === "string" && /^v?\d{1,8}\.\d{1,8}\.\d{1,8}(?:-\d{1,8})?$/.test(v) ? v.replace(/^v/, "") : "";

export const arcRows = (nas, states, config, now = Date.now()) => {
  if (nas.brand !== "synology" || typeof config?.entity !== "string" || !/^sensor\.\w+$/.test(config.entity)) return [];
  const sample = states[config.entity];
  const a = sample?.attributes ?? {};
  const stamp = typeof a.observed_at === "string" ? Date.parse(a.observed_at) : NaN;
  const age = now - stamp;
  const fresh = sample?.state !== "unavailable" && age >= 0 && age < 3 * 3600000;
  // Only accept a native package entity belonging to this NAS.
  const native = nas.packages?.includes(config.control) && states[config.control];
  const pkg = native && native.state !== "unavailable" ? native : null;
  const attrs = pkg?.attributes ?? {};
  const row = (name, repo, local, remote, control) => {
    const installed = arcVersion(local);
    const latest = arcVersion(remote);
    let status = "unknown";
    if (control && (attrs.in_progress === true || typeof attrs.in_progress === "number")) status = "package_progress";
    else if (control && latest && latest !== installed && latest === arcVersion(attrs.skipped_version)) status = "package_skipped";
    else if (control && pkg?.state === "on") status = "update_available";
    else if (installed && installed === latest) status = "up_to_date";
    else if (installed && latest && installed.includes("-") === latest.includes("-")
      && (control || (!installed.includes("-") && parseInt(installed, 10) < 20 && parseInt(latest, 10) < 20))
      && comparePackage(latest, installed) > 0) status = "package_candidate";
    return { name, repo, installed, latest, status };
  };
  return [
    row("Arc Loader", "arc", fresh && sample.state, fresh && a.latest_version, false),
    row("Arc Control", "arc-control", (fresh && a.package_installed) || attrs.installed_version,
      attrs.latest_version || (fresh && a.package_latest), true),
  ];
};
