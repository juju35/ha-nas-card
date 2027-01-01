// ---------------------------------------------------------------------------
// UPS (`ups`): the one that powers the NAS, read from the Network UPS Tools (NUT) integration (#140). Read only.
// ---------------------------------------------------------------------------
import { num } from "./helpers.js";

// The roles by the translation keys of the integration; the battery's charge has the shortest entity id of its kind.
export const UPS_ROLES = { ups_status: "status", battery_charge: "charge", ups_load: "load", battery_runtime: "runtime", ups_realpower: "power" };
export const UPS_KEYS = Object.values(UPS_ROLES);

// What was found for a device, kept while Home Assistant gives the same registry: it is read at each change of state.
let _upsFound = { entities: null, device: null, ids: null };

/** The entities of the UPS: `ups` is its device, one of its entities, or a mapping of the roles by hand. Null without
 *  the option or when nothing is found. */
export const upsOf = (hass, config) => {
  const ups = config?.ups;
  if (!ups) return null;
  if (typeof ups === "object") {
    const ids = Object.fromEntries(UPS_KEYS.filter((k) => typeof ups[k] === "string" && ups[k].includes(".")).map((k) => [k, ups[k]]));
    return Object.keys(ids).length ? ids : null;
  }
  const id = String(ups);
  const device = id.includes(".") ? hass.entities?.[id]?.device_id : id;
  if (!device) return null;
  if (_upsFound.entities === hass.entities && _upsFound.device === device) return _upsFound.ids;
  const ids = {};
  for (const [entity, e] of Object.entries(hass.entities || {})) {
    const role = e?.device_id === device && e.platform === "nut" ? UPS_ROLES[e.translation_key] : null;
    if (role && !ids[role]) ids[role] = entity;
  }
  _upsFound = { entities: hass.entities, device, ids: Object.keys(ids).length ? ids : null };
  return _upsFound.ids;
};

/** What the status says, the most serious first: [text key, colour]. The sensor gives NUT's words ("OL CHRG",
 *  "OB DISCHRG LB"); null when it is missing, away or not NUT's. */
export const upsState = (st) => {
  const words = new Set(String(st?.state ?? "").toUpperCase().split(/\s+/));
  const has = (...list) => list.some((w) => words.has(w));
  if (has("LB", "FSD")) return ["ups_low", "crit"];
  if (has("OB")) return ["ups_on_battery", "crit"];
  if (has("OVER")) return ["ups_overload", "warn"];
  if (has("RB")) return ["ups_replace", "warn"];
  if (has("OFF")) return ["ups_off", "warn"];
  if (has("OL")) return has("CHRG") ? ["ups_charging", "ok"] : ["ups_online", "ok"];
  return null;
};

/** The readings of the UPS: its state, and since when it runs on its battery (seconds). A low battery has no duration:
 *  its state changed when it got low, not when the power went. */
export const upsReadings = (hass, ids, seconds, now = Date.now()) => {
  const s = (role) => (ids[role] ? hass.states[ids[role]] : undefined);
  const st = s("status");
  const state = upsState(st);
  const changed = Date.parse(st?.last_changed || "");
  return {
    ids,
    state,
    since: state?.[0] === "ups_on_battery" && Number.isFinite(changed) ? Math.max(0, (now - changed) / 1000) : null,
    charge: num(s("charge")),
    load: num(s("load")),
    runtime: seconds(s("runtime")),
    power: num(s("power")),
  };
};
