// ---------------------------------------------------------------------------
// Full card
// ---------------------------------------------------------------------------
import { packageRows } from "./packages.js";
import { TRUENAS_BRAND, truenasFacts } from "./truenas.js";
import { arcRows } from "./arc.js";
import { ICONS } from "./core.js";
import { attrBytes, bootAge, deviceUrl, diskHealth, diskChecks, dotClass, durationSeconds, esc, fmtBytes, fmtRate, fmtUptime, num, lookOf, osVersion, raidEntity, ramPair, ramUsedBytes, svgIcon, temperature, toBps, toBytes, urlHost, webUrl } from "./helpers.js";
import { NO_VALUE } from "./entity-discovery.js";
import { upsOf, upsReadings } from "./ups.js";
import { PACKAGE_KINDS } from "./entity-discovery-2.js";
import { DEVICE_ID_RE, UNRAID_SIZE_ATTRS, discover, discoverFor, nasValue, volumeUsage } from "./entity-discovery-2.js";
import { BANNER_STYLE, BASE_STYLE, HIST_REFRESH, HIST_WAIT, HIST_WINDOW, NasBase, histPoints, inDialog, spark, watchOutside } from "./shared-styles.js";
import { NET_STYLE } from "./mini-card.js";

export const ring = (pct, cls) => {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return `<svg class="ring ${cls}" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="${r}" class="track"/>
    <circle cx="32" cy="32" r="${r}" class="value" stroke-dasharray="${((p / 100) * c).toFixed(1)} ${c.toFixed(1)}"/>
  </svg>`;
};

export const FULL_STYLE = `
  .nas { height: 48px; width: auto; flex: none; max-width: 40%; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,.25)); }
  .nas-link { max-width: 40%; }
  /* Phone-wide card (a zoomed mini card, a full card on a phone): a smaller picture leaves the title and the
     status pill their room. */
  @container (max-width: 420px) { .nas, .nas-link { max-width: 28%; } }
  .content { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 12px; }
  .section-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; text-transform: uppercase;
                   letter-spacing: .04em; color: var(--secondary-text-color); margin-bottom: 6px; }
  .section-title .icon { width: 16px; height: 16px; }
  .gauges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .gauge { display: flex; flex-direction: column; align-items: center; position: relative; isolation: isolate; border-radius: 10px; overflow: hidden; }
  /* 24 h curve of the CPU and RAM gauges in its own 24 px band under the ring and the label, never behind the text. */
  .gauge:has(> .spark) { padding-bottom: 28px; }
  .gauge .spark { position: absolute; inset: auto 0 0; width: 100%; height: 24px; z-index: -1; pointer-events: none; }
  .ring { width: 60px; height: 60px; transform: rotate(-90deg); }
  .ring circle { fill: none; stroke-width: 6; }
  .ring .track { stroke: var(--divider-color, rgba(127,127,127,.25)); }
  .ring .value { stroke: var(--c, var(--nas-accent)); stroke-linecap: round; transition: stroke-dasharray .6s ease; }
  .gauge .val { position: absolute; top: 0; height: 60px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .gauge .val b { font-size: 14px; font-weight: 500; }
  .gauge .val .icon { width: 12px; height: 12px; color: var(--secondary-text-color); }
  .gauge .lbl { font-size: 12px; color: var(--secondary-text-color); margin-top: 0; text-align: center; }
  .facts { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; margin-top: 6px; }
  .facts > span { display: inline-flex; align-items: center; gap: 4px; }
  .facts .icon { width: 14px; height: 14px; color: var(--secondary-text-color); }
  .facts > .power { margin-left: auto; gap: 4px; }
  .facts > .power > .action { display: grid; margin: -4px 0; }
  .vol { margin-bottom: 8px; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 8px; align-items: center; }
  .vol .row { grid-column: 1; grid-row: 1; }
  .vol:last-child { margin-bottom: 0; }
  .row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
  .row .grow { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row .tag { font-size: 11px; padding: 1px 6px; border-radius: 6px; background: var(--secondary-background-color, rgba(127,127,127,.12));
              color: var(--secondary-text-color); text-transform: uppercase; flex: 0 1 auto; min-width: 0; overflow: hidden;
              text-overflow: ellipsis; white-space: nowrap; }
  .row .chip.raid { flex: 0 1 auto; min-width: 0; text-transform: none; }
  /* On a narrow card the volume name keeps a readable width: the tags and the RAID chip give way first (the chip
     down to its dot, its whole state in its title). */
  .vol .row .grow { min-width: min(64px, 30%); }
  .vol .bar { margin: 4px 0 0; grid-column: 1 / -1; grid-row: 2; }
  .vol .detail { font-size: 11px; color: var(--secondary-text-color); display: flex; justify-content: flex-end; grid-column: 2; grid-row: 1; gap: 8px; }
  /* The UPS: its state at the end of the title, its battery, load and runtime under it. */
  .section-title .chip { margin-left: auto; text-transform: none; letter-spacing: 0; font-size: 12px; min-width: 0; }
  .upst { display: grid; grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 6px; }
  .upst > span { display: flex; flex-direction: column; padding: 6px 8px; border-radius: 10px; min-width: 0; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
  .upst .k { font-size: 11px; color: var(--secondary-text-color); } .upst .v { font-size: 14px; font-weight: 500; } .upst .p { font-size: 11px; color: var(--secondary-text-color); }
  .disks { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
  /* The title of the disks folds them: the look of the other titles, with the drives counted and a chevron at the end. */
  .disk-toggle { width: 100%; min-height: 24px; padding: 0; border: 0; background: none; font-family: inherit; text-align: start; cursor: pointer; }
  @media (pointer: coarse) { .disk-toggle { min-height: 44px; } }
  .disk-toggle:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; border-radius: 6px; }
  .disk-toggle .icon:last-child { margin-left: auto; }
  .section-title .chip + .icon { margin-left: 6px; }
  .disks[hidden] { display: none; }
  .disk { padding: 6px 8px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); min-width: 0; }
  .disk .top { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; }
  .disk .top span:nth-child(2) { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .disk .model { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0 0 2px; }
  .disk .meta { display: flex; justify-content: space-between; font-size: 11px; }
  .disk .temp { color: color-mix(in srgb, var(--c, currentColor) 40%, var(--primary-text-color, #212121)); font-weight: 500; }
  /* Information (#122): a toggle on the power buttons' line, folded by default, opening four tiles. */
  .facts > .info-toggle { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; height: 24px;
                          margin: -2px 0; padding: 0 8px 0 4px; border-radius: 12px; font-weight: 500; color: var(--primary-text-color); }
  .facts > .info-toggle:hover { background: color-mix(in srgb, var(--nas-accent) 8%, transparent); }
  .facts > .info-toggle:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  .facts > .info-toggle .icon.lead { color: var(--nas-accent); }
  .info { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .info .itile { display: flex; flex-direction: column; gap: 2px; padding: 6px 10px; border-radius: 10px; min-width: 0;
                 background: var(--secondary-background-color, rgba(127,127,127,.08)); }
  .info .ihead { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; margin-bottom: 2px; }
  .info .ihead .icon { width: 16px; height: 16px; color: var(--nas-accent); }
  .info .ihead.crit .icon { color: var(--c); }
  .info .kv { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 12px; min-width: 0; }
  .info .kv > span { color: var(--secondary-text-color); flex: none; }
  .info .kv > b { font-weight: 500; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
  .info .kv > b.ok, .info .kv > b.warn, .info .kv > b.crit { color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
  .pkg-toggle, .pkg-row { font: inherit; color: inherit; cursor: pointer; border: 0; text-align: start; }
  .pkg-toggle { align-items: stretch; grid-column: 1 / -1; }
  .pkg-toggle .ihead { flex-wrap: wrap; overflow-wrap: anywhere; }
  .pkg-toggle .icon:last-child { margin-inline-start: auto; }
  .pkg-toggle .kv { flex-wrap: wrap; gap: 2px 6px; }
  .info .pkg-toggle .kv > span { flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; }
  .pkg-count { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 12px; margin-inline-start: auto; }
  .pkg-count b { font-weight: 500; color: color-mix(in srgb, var(--c, var(--nas-na)) 40%, var(--primary-text-color, #212121)); }
  .pkg-toggle:hover { box-shadow: inset 0 0 0 1px var(--nas-accent); }
  .pkg-toggle:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: -2px; }
  .pkg { grid-column: 1 / -1; font-size: 13px; overflow-wrap: anywhere; }
  .pkg button { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; width: 100%; padding: 6px 0;
                font: inherit; color: inherit; background: none; border: 0; cursor: pointer; text-align: start; }
  .pkg button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: -2px; }
  .pkg button:hover { background: var(--secondary-background-color); }
  .pkg-row > span:first-child { flex: 1 1 8em; min-width: 0; }
  .pkg .chip { max-width: 100%; box-sizing: border-box; white-space: normal; }
  .pkg small { display: block; color: var(--secondary-text-color); }
  .pkg .pkg-row + .pkg-row { border-top: 1px solid var(--divider-color, rgba(127,127,127,.25)); }
  .info .big { font-size: 16px; font-weight: 500; }
  .info a { color: inherit; text-decoration: none; }
  .info a:hover { text-decoration: underline; }
  .info .arc { grid-column: 1 / -1; }
  .info .arc .kv { flex-wrap: wrap; }
  .info .arc .kv b { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 8px; margin-left: auto; white-space: normal; }
  .info .arc .st { color: var(--secondary-text-color); }
  .info .arc .st.ok, .info .arc .st.warn { color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
  .info .arc a { text-decoration: underline; text-underline-offset: 2px; }
  @container (max-width: 260px) { .info { grid-template-columns: minmax(0, 1fr); } }
  /* Drive health chips (#122): grey while fine, coloured on a problem. */
  .disk .checks { display: flex; flex-wrap: wrap; gap: 4px; margin: 2px 0 3px; }
  .disk .checks .chip { font-size: 10px; padding: 0 6px; line-height: 16px; text-transform: none; }
  .disk .checks .chip.fine { --c: var(--nas-na); color: var(--secondary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 10%, transparent); }
  .fans { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 6px; }
  .spin { animation: spin 1.6s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } .ring .value { transition: none; } }
  /* Narrow card (6 columns of a sections view): no picture, so the title keeps its room, and each volume puts its
     detail under the bar, so its name keeps the row. */
  @container (max-width: 340px) {
    .nas-link { display: none; }
    .header > .nas { display: none; }
    .vol { grid-template-columns: minmax(0, 1fr); }
    .vol .detail { grid-column: 1 / -1; grid-row: 3; justify-content: space-between; margin-top: 2px; }
  }
`;

// An IPv4 or IPv6 address, or a dotted host name ("nas.home.lan"): what a Ping sensor's device or attribute is
// recognised as an address by. A plain name ("My NAS") is not one.
export const HOST_RE = /^(?:\d{1,3}(?:\.\d{1,3}){3}|[\da-f]*:[\da-f:]+|(?=[a-z\d-]*[a-z])[a-z\d-]+(?:\.[a-z\d-]+)+)$/i;

// RAID states (not crit) that still mean the volume lost its redundancy or is abnormal: the health shield turns red.
const RAID_ALERT_KEYS = new Set(["raid_rebuilding", "raid_repairing", "status_problem"]);

export class NasCard extends NasBase {
  constructor() {
    super();
    // Information section (#122): folded by default, unfolded by its toggle, folded again by a click outside the card
    // (not in a dialog opened from it) and whenever the card leaves the page.
    this._packagesOpen = false;
    this.shadowRoot.addEventListener("click", (ev) => {
      if (this._dialog || !ev.composedPath().some((n) => n.dataset?.action === "packages")) return;
      this._packagesOpen = !this._packagesOpen;
      this._update(this._sig);
      if (ev.detail === 0) this.shadowRoot.querySelector(".pkg-toggle")?.focus({ preventScroll: true });
    });
    this._infoOpen = false;
    this.shadowRoot.addEventListener("click", (ev) => {
      if (this._dialog || !ev.composedPath().some((n) => n.dataset?.action === "info")) return;
      this._setInfo(!this._infoOpen);
      if (ev.detail === 0) this.shadowRoot.querySelector(".info-toggle")?.focus({ preventScroll: true });
    });
    this.shadowRoot.addEventListener("click", (ev) => {
      if (this._dialog || this._dialogClosedBy === ev || !ev.composedPath().some((n) => n.dataset?.action === "toggle-disks")) return;
      this._disksOpen = !this._disksExpanded;
      this._update(this._sig);
      if (ev.detail === 0) this.shadowRoot.querySelector(".disk-toggle")?.focus({ preventScroll: true });
    });
    this._onInfoOutside = (ev) => {
      if (this._dialogClosedBy === ev) return;
      if (this._infoOpen && !ev.composedPath().includes(this) && !inDialog(ev)) this._setInfo(false);
    };
  }

  connectedCallback() {
    super.connectedCallback();
    (this._infoWatch ??= watchOutside(this, (ev) => this._onInfoOutside(ev))).on();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._infoWatch?.off();
    this._disksOpen = undefined;
    this._packagesOpen = false;
    this._infoOpen = false;
  }

  setConfig(config) {
    this._disksOpen = undefined;
    super.setConfig(config);
  }

  // A local override survives hass updates. Existing dashboards start expanded.
  get _disksExpanded() {
    return this._disksOpen ?? (this._config.collapse_disks !== true);
  }

  _setInfo(open) {
    if (this._infoOpen === open) return;
    this._infoOpen = open;
    if (!open) this._packagesOpen = false;
    this._update(this._sig);
  }

  static getConfigElement() {
    return document.createElement("nas-card-editor");
  }

  static getStubConfig(hass) {
    // The NAS this card shows without nas (the first of the editor's list).
    const nas = hass ? nasValue(hass, discover(hass, "")) : null;
    return nas ? { nas } : {};
  }

  getCardSize() {
    return 8;
  }

  // 9 columns: 234 px on a phone (narrower, the gauges and the tiles no longer fit).
  getGridOptions() {
    return { columns: 12, min_columns: 9 };
  }

  _render() {
    const nas = discoverFor(this._hass, this._config);
    if (!nas.nasId) return this._noNas();
    const c = this._config;
    const parts = [];
    const sys = c.show_system !== false;
    const net = c.show_network !== false;
    const hist = this._histFor(nas.scalars, sys, net);
    if (sys) parts.push(this._system(nas, hist));
    else if (c.show_info !== false) parts.push(this._infoAlone(nas));
    if (net) parts.push(this._network(nas, hist));
    parts.push(this._ups());
    if (c.show_volumes !== false) parts.push(this._volumes(nas));
    if (c.show_disks !== false) parts.push(this._disks(nas));
    if (c.show_fans !== false) parts.push(this._fans(nas));
    return `<style>${BASE_STYLE}${FULL_STYLE}${NET_STYLE}${this._config.illustration === false ? "" : BANNER_STYLE}</style>
      <ha-card>
        ${this._header(nas)}
        <div class="content">${parts.filter(Boolean).join("")}</div>
      </ha-card>`;
  }

  // Group by the source of the version check, never infer a publisher from a missing version.
  _packages(nas) {
    // A separate Ping sensor can be off even when DSM is returning live data.
    // Rely on each package entity's availability and leave power controls alone.
    if (!nas.packages?.length || this._config.show_packages === false) return "";
    const kinds = Object.fromEntries(nas.packages.map((id) => [id, nas.brand === TRUENAS_BRAND ? "app" : PACKAGE_KINDS[this._hass.entities?.[id]?.translation_key]]));
    const rows = packageRows(nas, this._hass.states, this._s(this._config.community_packages_entity), Date.now(), kinds);
    if (!rows.length) return "";
    const label = (key) => esc(this._t(key));
    const order = ["update_available", "package_candidate", "package_progress", "package_skipped", "unknown", "up_to_date"];
    const summary = [];
    const tone = (status) => order.indexOf(status) < 2 ? "warn" : status === "up_to_date" ? "ok" : "na";
    let details = "";
    const source = (r) => (r.community ? label("package_community") : r.kind === "plugin" ? label("package_plugins") : r.kind === "container" ? "Docker" : r.kind === "app" ? "Apps" : "DSM");
    const sources = [label("package_plugins"), "Docker", "Apps", "DSM", label("package_community")].filter((x) => rows.some((r) => source(r) === x));
    for (const title of sources) {
      const group = rows.filter((r) => source(r) === title);
      const counts = order.map((status) => {
        const count = group.filter((r) => r.status === status).length;
        if (!count || (status === "up_to_date" && count !== group.length)) return "";
        const cls = tone(status);
        return `<b class="${cls}">${count === group.length ? "" : count + " · "}${label(status)}</b>`;
      }).join("");
      summary.push(`<span class="kv"><span>${title} (${group.length})</span><span class="pkg-count">${counts}</span></span>`);
    }
    if (this._packagesOpen) {
      rows.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
      for (const r of rows) {
        const next = r.latest && r.latest !== r.installed && r.status !== "unknown" ? " → " + r.latest : "";
        const cls = tone(r.status);
        details += `<button type="button" class="pkg-row" data-key="${esc(r.id)}" data-entity="${esc(r.id)}">
          <span>${esc(r.name)}<small>${source(r)}${r.kind === "container" ? "" : ` · ${esc((r.installed || "—") + next)}`}</small></span><span class="chip ${cls}">${label(r.status)}</span>
        </button>`;
      }
    }
    const arrow = this._packagesOpen ? ICONS.chevronDown : ICONS.chevronRight;
    return `<button type="button" class="itile pkg-toggle" data-action="packages" aria-expanded="${this._packagesOpen}">
      <span class="ihead">${svgIcon(ICONS.packages)}${nas.brand === "synology" ? label("packages") : sources.join(" · ")} (${rows.length})${svgIcon(arrow)}</span>${summary.join("")}
    </button>${details ? `<div class="itile pkg">${details}</div>` : ""}`;
  }

  _gauge(id, label, icon, value, display, cls, hist = null) {
    // Without an entity there is no more-info to open: no button role, no tab stop.
    const act = id ? ` role="button" tabindex="0" data-entity="${id}"` : "";
    // The CPU and RAM gauges draw their last 24 hours behind them, on a 0–100 % scale.
    return `<div class="gauge ${id ? "clickable " : ""}${cls}"${act}>${id ? spark(hist?.[id], Date.now(), 100) : ""}
      ${ring(value, cls)}
      <div class="val">${svgIcon(icon)}<b>${display}</b></div>
      <div class="lbl">${label}</div>
    </div>`;
  }

  _system(nas, hist = null) {
    const sc = nas.scalars;
    const { cpu, ram, tempId, temp, tempText } = this._vitals(sc);
    const ramTotal = toBytes(this._s(sc.ram_total));
    const ramAvail = toBytes(this._s(sc.ram_available));
    const ramUsed = ramUsedBytes(toBytes(this._s(sc.ram_used)), ramTotal, ramAvail, ram);
    const ramLabel = ramUsed !== null && ramTotal !== null ? `${this._t("ram")} · ${ramPair(ramUsed, ramTotal, this._loc())}` : this._t("ram");
    const runtime = durationSeconds(this._s(sc.runtime)) ?? bootAge(this._s(sc.boot));
    const info = this._config.show_info === false ? null : this._infoTiles(nas, runtime);
    const facts = [];
    if (info) facts.push(this._infoToggle());
    else if (runtime !== null)
      facts.push(
        `<span class="clickable" role="button" tabindex="0" data-entity="${sc.runtime || sc.boot}">${svgIcon(ICONS.timer)}${this._t("uptime")} ${fmtUptime(
          runtime,
          this._hass,
          this._config
        )}</span>`
      );
    const cpuModel = this._text(sc.cpu_model);
    if (cpuModel) facts.push(`<span>${svgIcon(ICONS.cpu)}${esc(cpuModel.replace(/\(R\)|\(TM\)/g, ""))}</span>`);
    const upd = this._updateInfo(nas);
    if (upd)
      facts.push(
        // With the Information section, the version is in its OS tile: the chip keeps the alert alone.
        `<span class="chip upd clickable" role="button" tabindex="0" data-entity="${upd.id}">${svgIcon(ICONS.update)}${esc(upd.text)}${
          upd.version && !info ? ` · ${esc(upd.version)}` : ""
        }</span>`
      );
    // The power buttons stay together at the end of the line (and wrap together).
    const power = this._rebootBtn(nas) + this._shutdownBtn(nas);
    if (power) facts.push(`<span class="power">${power}</span>`);
    return `<div>
      <div class="gauges">
        ${this._gauge(sc.cpu_usage, this._t("cpu"), ICONS.cpu, cpu, cpu === null ? "—" : `${Math.round(cpu)}%`, this._level("cpu", cpu), hist)}
        ${this._gauge(sc.ram_usage, ramLabel, ICONS.ram, ram, ram === null ? "—" : `${Math.round(ram)}%`, this._level("ram", ram), hist)}
        ${this._gauge(
          tempId,
          sc.cpu_temp ? `${this._t("temperature")} ${this._t("cpu")}` : this._t("temperature"),
          ICONS.temp,
          temp,
          tempText,
          this._level("temperature", temp)
        )}
      </div>
      ${facts.length ? `<div class="facts">${facts.join("")}</div>` : ""}
      ${info && this._infoOpen ? `<div class="info">${info}</div>` : ""}
    </div>`;
  }

  _infoToggle() {
    const label = esc(this._t("information"));
    return `<button type="button" class="info-toggle" data-action="info" aria-expanded="${this._infoOpen}">${svgIcon(
      this._infoOpen ? ICONS.chevronDown : ICONS.chevronRight
    )}${svgIcon(ICONS.info, "lead")}${label}</button>`;
  }

  // The Information section without the system section (show_system: false): its toggle on a line of its own.
  _infoAlone(nas) {
    const sc = nas.scalars;
    const info = this._infoTiles(nas, durationSeconds(this._s(sc.runtime)) ?? bootAge(this._s(sc.boot)));
    if (!info) return "";
    return `<div><div class="facts">${this._infoToggle()}</div>${this._infoOpen ? `<div class="info">${info}</div>` : ""}</div>`;
  }

  // The tiles of the Information section (#122): network address, health, uptime and OS. Only the tiles with something
  // to show; an empty string when none has (then no toggle at all).
  _infoTiles(nas, runtime) {
    const sc = nas.scalars;
    const tile = (icon, title, body, cls = "") => `<div class="itile"><div class="ihead${cls ? ` ${cls}` : ""}">${svgIcon(icon)}<span>${esc(title)}</span></div>${body}</div>`;
    const kv = (k, v, cls = "", id = "") =>
      `<div class="kv${id ? " clickable" : ""}"${id ? ` role="button" tabindex="0" data-entity="${id}"` : ""}><span>${esc(k)}</span><b class="${cls}" title="${esc(v)}">${esc(v)}</b></div>`;
    const tiles = [];
    // Network: the local address, a link to the NAS interface when there is one.
    const addr = this._infoAddress(nas);
    if (addr)
      tiles.push(
        tile(
          ICONS.lan,
          this._t("network"),
          `<div class="kv"><span>${esc(this._t("local_address"))}</span><b title="${esc(addr.host)}">${
            addr.href
              ? `<a href="${esc(addr.href)}" target="_blank" rel="noopener noreferrer" title="${esc(this._t("open_nas"))}">${esc(addr.host)}</a>`
              : esc(addr.host)
          }</b></div>`
        )
      );
    // Health: the server status (the security status on Synology) and the worst RAID of the volumes.
    const rows = [];
    const levels = [];
    const status = this._s(sc.server_status);
    if (status) {
      // A security or server status problem is an alert here: red like the shield it turns (amber elsewhere on the card).
      const cls = this._statusClass(nas, status) === "warn" ? "crit" : this._statusClass(nas, status);
      levels.push(cls);
      rows.push(kv(this._t(nas.brand === "synology" ? "security" : "status"), this._statusText(status, nas.brand), cls, status.entity_id));
    }
    const raids = [];
    for (const pool of Object.values(nas.pools || {}))
      for (const vol of Object.values(pool.volumes)) {
        const r = this._raidOf(nas, pool, vol);
        if (r && !raids.some((x) => x.id === r.id)) raids.push(r);
      }
    if (raids.length) {
      const worst = this._worstRaid(nas);
      const known = raids.map((r) => r.rs).filter((r) => r && r.cls !== "na");
      if (worst) {
        // A routine task (data scrubbing, consistency check, sync, another task in progress) is no health problem:
        // its row stays amber, the shield does not turn. Degraded, crashed, rebuilding, repairing or abnormal does.
        levels.push(worst.rs.cls === "crit" || RAID_ALERT_KEYS.has(worst.rs.key) ? "crit" : "ok");
        rows.push(kv(this._t("volumes"), this._raidText(worst.rs), worst.rs.cls, worst.id));
      }
      else if (known.length) rows.push(kv(this._t("volumes"), this._t("status_ok"), "ok", raids[0].id));
    }
    // Health not good (a row on warn or crit): the shield turns into the red alert shield (#122).
    const bad = levels.some((l) => l === "warn" || l === "crit") ? "crit" : "";
    if (rows.length) tiles.push(tile(bad ? ICONS.shieldAlert : ICONS.shield, this._t("health"), rows.join(""), bad));
    if (runtime !== null)
      tiles.push(
        tile(
          ICONS.timer,
          this._t("uptime").replace(/\s*[:：]\s*$/, ""),
          `<div class="big clickable" role="button" tabindex="0" data-entity="${sc.runtime || sc.boot}">${fmtUptime(runtime, this._hass, this._config)}</div>`
        )
      );
    // OS: its name as the title (DSM, UGOS, QTS…), the version and whether it is up to date.
    const version = this._text(sc.version);
    const os = version ? `UGOS ${version}` : osVersion(nas.info?.version, lookOf(nas));
    const m = os?.match(/^(.*?)\s+(\d.*)$/);
    const osRows = [];
    if (os) osRows.push(kv(this._t("version"), m ? m[2] : os));
    const u = this._s(sc.update);
    if (u && !NO_VALUE.has(u.state)) {
      const upd = this._updateInfo(nas);
      // The new version without the OS name the title already gives ("DSM 7.2.2-72806 Update 4" → "7.2.2-72806 Update 4").
      const next = upd?.version.replace(/^\D*?\s+(?=\d)/, "");
      osRows.push(upd ? kv(this._t("update"), next || upd.text, "warn", upd.id) : kv(this._t("update"), this._t("up_to_date"), "ok", u.entity_id));
    }
    if (osRows.length) tiles.push(tile(ICONS.monitor, m ? m[1] : this._t("system"), osRows.join("")));
    if (this._infoOpen || !tiles.length) {
      tiles.push(this._arc(nas, addr?.href));
      tiles.push(this._packages(nas));
    }
    return tiles.join("");
  }

  // Arc Loader and Arc Control (option `arc`): the installed version, the published one when it differs. A newer one is
  // only to be checked in DSM: its status leads there when the address is known.
  _arc(nas, href) {
    const rows = arcRows(nas, this._hass.states, this._config.arc);
    if (!rows.length) return "";
    const link = (url, text, title = "") => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${title ? ` title="${esc(title)}"` : ""}>${text}</a>`;
    const lines = rows.map(({ name, repo, installed, latest, status }) => {
      const tone = status === "up_to_date" ? "ok" : ["package_candidate", "update_available"].includes(status) ? "warn" : "";
      const versions = latest && latest !== installed ? `${installed || "—"} → ${latest}` : installed || "—";
      const text = esc(this._t(status));
      return `<div class="kv"><span>${link(`https://github.com/AuxXxilium/${repo}/releases/latest`, esc(name))}</span><b>${esc(versions)}<span class="st ${tone}">${
        tone === "warn" && href ? link(href, text, this._t("open_nas")) : text
      }</span></b></div>`;
    });
    return `<div class="itile arc"><div class="ihead">${svgIcon(ICONS.cpu)}<span>Arc</span></div>${lines.join("")}</div>`;
  }

  // Local address of the NAS: the host of its interface (the card's url, else the device's configuration_url: UGREEN,
  // Synology), else the host its Ping sensor watches (online_entity or the one found by name), as an address or a
  // name, from the sensor's attributes or its device (the Ping integration names the device after the host). QNAP's
  // and ASUSTOR's integrations expose no address of their own.
  _infoAddress(nas) {
    const href = webUrl(this._config.url) || deviceUrl(this._hass, nas);
    const host = urlHost(href);
    if (host) return { host, href };
    const ping = this._pingEntity(nas);
    const st = this._s(ping);
    if (!st) return null;
    const dev = this._hass.devices?.[this._hass.entities?.[ping]?.device_id];
    const found = [st.attributes?.ip_address, st.attributes?.host, dev?.name].map((v) => String(v || "").trim()).find((v) => HOST_RE.test(v));
    return found ? { host: found, href: null } : null;
  }

  _network(nas, hist = null) {
    const sc = nas.scalars;
    if (!sc.lan_down && !sc.lan_up) return "";
    // A tile without its sensor (e.g. QNAP without upload rate) opens no more-info: not focusable.
    return `<div>
      <div class="section-title">${svgIcon(ICONS.network)}${this._t("network")}</div>
      ${this._netTiles(sc, hist)}
    </div>`;
  }

  // The download and upload tiles, each with its last 24 hours behind the rate (`hist`, from `_histFor`).
  _netTiles(sc, hist) {
    const tile = (id, cls, icon, k) =>
      `<div class="tile ${id ? `clickable ${cls}" role="button" tabindex="0" data-entity="${id}"` : `${cls}"`}>${spark(hist?.[id])}${svgIcon(icon)}<div><div class="k">${k}</div><div class="v">${fmtRate(
        toBps(this._s(id)),
        this._loc()
      )}</div></div></div>`;
    return `<div class="net">
        ${tile(sc.lan_down, "down", ICONS.down, this._t("download"))}
        ${tile(sc.lan_up, "up", ICONS.up, this._t("upload"))}
      </div>`;
  }

  // The 24 h history of what the card draws, in one statistics query: the CPU and RAM percentages (`system`) and the
  // download / upload rates (`rates`). Null with show_history: false or when nothing is drawn.
  _histFor(sc, system, rates) {
    if (this._config.show_history === false) return null;
    const ids = [...(system ? [sc.cpu_usage, sc.ram_usage] : []), ...(rates ? [sc.lan_down, sc.lan_up] : [])].filter(Boolean);
    return ids.length ? this._history(ids) : null;
  }

  // 24 h of 5-minute means from the recorder's statistics, fetched again every 5 minutes. Returns what is
  // already there (nothing at first): the card renders again when the answer comes.
  _history(ids) {
    const key = ids.join(",");
    if (key && this._hass.callWS && (this._histKey !== key || Date.now() - this._histAt > HIST_REFRESH)) {
      // Other series: until their first answer (or failure), the curves already known stay and the new ones keep
      // their box (HIST_WAIT).
      if (this._histKey !== key) this._histWait = true;
      this._histKey = key;
      this._histAt = Date.now();
      this._hass
        .callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(Date.now() - HIST_WINDOW).toISOString(),
          statistic_ids: ids,
          period: "5minute",
          types: ["mean"],
        })
        .then((r) => {
          if (this._histKey !== key) return;
          this._histWait = false;
          this._hist = Object.fromEntries(ids.map((id) => [id, histPoints(r?.[id])]));
          this._update();
        })
        // No statistics (sensor without state_class, recorder off): try again in a minute, no sparkline meanwhile.
        .catch(() => {
          this._histAt = Date.now() - HIST_REFRESH + 60000;
          if (this._histKey !== key || !this._histWait) return;
          this._histWait = false;
          this._update();
        });
    }
    if (this._histKey !== key) return null;
    if (!this._histWait) return this._hist;
    return Object.fromEntries(ids.map((id) => [id, this._hist?.[id] ?? HIST_WAIT]));
  }

  _raidText(rs) {
    return rs.raw ?? this._t(rs.key);
  }

  // RAID state chip of a volume: dot and word in the state colour, opening the state's entity.
  _raidChip(id, rs, level) {
    const text = esc(this._raidText(rs));
    const title = esc(level ? `${level} · ${this._raidText(rs)}` : this._raidText(rs));
    return `<span class="chip raid clickable ${rs.cls}" role="button" tabindex="0" data-entity="${id}" title="${title}" aria-label="${title}"><span class="dot"></span><span class="txt">${text}</span></span>`;
  }

  // The UPS's state as a chip, opening it: "On battery · 3 min". Null without an UPS.
  _upsChip() {
    const ids = upsOf(this._hass, this._config);
    if (!ids) return null;
    const r = upsReadings(this._hass, ids, durationSeconds);
    const st = this._s(ids.status);
    const told = r.state ? this._t(r.state[0]) : !st || NO_VALUE.has(st.state) ? this._t("unavailable") : st.state;
    const text = esc(r.since === null || r.since < 60 ? told : `${told} · ${fmtUptime(r.since, this._hass, this._config)}`);
    return { ...r, text, cls: r.state?.[1] ?? "na" };
  }

  _ups() {
    const r = this._upsChip();
    if (!r) return "";
    const { ids } = r;
    const loc = this._loc();
    const tile = (key, id, value, more = "") =>
      value === null ? "" : `<span class="clickable" role="button" tabindex="0" data-entity="${esc(id)}"><span class="k">${esc(this._t(key))}</span><span class="v">${esc(value)}</span>${more ? `<span class="p">${esc(more)}</span>` : ""}</span>`;
    const pct = (v) => (v === null ? null : `${v.toLocaleString(loc, { maximumFractionDigits: 0 })}%`);
    const watts = r.power === null ? "" : `${Math.round(r.power).toLocaleString(loc)} W`;
    const tiles = [
      tile("ups_battery", ids.charge, pct(r.charge)),
      tile("ups_load", r.load === null ? ids.power : ids.load, pct(r.load) ?? (watts || null), r.load === null ? "" : watts),
      tile("ups_runtime", ids.runtime, r.runtime === null ? null : fmtUptime(r.runtime, this._hass, this._config)),
    ].join("");
    const chip = `<span class="chip ${r.cls}${ids.status ? " clickable" : ""}"${ids.status ? ` role="button" tabindex="0" data-entity="${esc(ids.status)}"` : ""} title="${r.text}"><span class="dot"></span><span class="txt">${r.text}</span></span>`;
    return `<div data-key="ups"><div class="section-title">${svgIcon(ICONS.ups)}${esc(this._t("ups"))}${ids.status ? chip : ""}</div>${tiles ? `<div class="upst">${tiles}</div>` : ""}</div>`;
  }

  _volumes(nas) {
    const rows = [];
    // Volume numbers start again in each pool: with several pools, the fallback name carries the pool number.
    const multi = Object.keys(nas.pools).length > 1;
    for (const [pn, pool] of Object.entries(nas.pools)) {
      Object.entries(pool.volumes).forEach(([vn, vol], vi) => {
        const raid = this._text(pool.level) || this._text(vol.level); // ASUSTOR: the RAID level is a volume sensor.
        const raidUp = raid?.toUpperCase();
        // Synology keys volumes by device id: the fallback name numbers them in order instead.
        const vno = DEVICE_ID_RE.test(vn) ? String(vi + 1) : vn;
        const u = volumeUsage(this._hass, vol);
        const raidId = raidEntity(nas, pool, vol);
        const raidInfo = this._raidOf(nas, pool, vol);
        const rs = raidInfo?.rs ?? null;
        // A Synology volume's status is its RAID state: shown once, as the RAID chip.
        const status = raidId && raidId === vol.status ? this._s(vol.health) : this._s(vol.status) || this._s(vol.health);
        const label = this._text(vol.label) || vol.labelText || this._t("volume_n").replace("{n}", multi ? `${pn}-${vno}` : vno);
        const fs = this._text(vol.filesystem);
        const cls = this._level("volume", u.pct);
        rows.push(`<div class="vol clickable ${cls}" role="button" tabindex="0" data-key="${esc(`${pn}-${vn}`)}" data-entity="${vol.used_size_raw || vol.used_size || vol.used_pct || vol.state || ""}">
          <div class="row">
            ${status ? `<span class="dot ${dotClass(status)}" title="${esc(this._dotTitle(status))}"></span>` : ""}
            <span class="grow">${esc(label)}</span>
            ${raid ? `<span class="tag">${esc(raid)}</span>` : ""}
            ${rs ? this._raidChip(raidInfo.id, rs, raidUp) : ""}
            ${fs ? `<span class="tag">${esc(fs)}</span>` : ""}
          </div>
          <div class="bar"><div style="width:${u.pct ?? 0}%"></div></div>
          <div class="detail">
            <span>${fmtBytes(u.used, this._loc())} ${this._t("used")} ${this._t("of")} ${fmtBytes(u.total, this._loc())}</span>
            <span>${u.pct === null ? "" : `${u.pct.toFixed(0)}%`}</span>
          </div>
        </div>`);
      });
    }
    if (!rows.length) return "";
    return `<div><div class="section-title">${svgIcon(ICONS.database)}${this._t("volumes")}</div>${rows.join("")}</div>`;
  }

  _disks(nas) {
    const open = this._disksExpanded;
    let alerts = 0, critical = false;
    const items = [];
    const disks = Object.entries(nas.pools).flatMap(([pn, pool]) => Object.entries(pool.disks).map(([dn, d], di) => ({ pn, dn, d, di })));
    // UGREEN (the only one with a label entity) numbers the disks of a pool in the order they joined it: shown by bay, the
    // number of their label. Disks set by hand keep their order.
    const bay = ({ d, dn }) => this._text(d.label) || this._t("disk_n").replace("{n}", dn);
    if (disks.some(({ d }) => d.label)) disks.sort((a, b) => naturalOrder(bay(a), bay(b)));
    for (const { pn, dn, d, di } of disks) {
      const dno = DEVICE_ID_RE.test(dn) ? String(di + 1) : dn; // Synology keys disks by device id (QNAP by bay, « 0:1 »).
      const health = diskHealth(this._hass, d);
      const temp = temperature(this._s(d.temperature), this._hass);
      const level = this._level("disk_temperature", temp.c);
      if (health?.cls === "crit" || level === "crit" || level === "warn") alerts++;
      if (health?.cls === "crit" || level === "crit") critical = true;
      if (!open) continue;
      const facts = truenasFacts(this._s(d.facts));
      const hours = num(this._s(d.power_on_hours));
      const size = toBytes(this._s(d.size)) ?? attrBytes(this._s(d.usage), UNRAID_SIZE_ATTRS.total) ?? facts.size; // Unraid, TrueNAS: an attribute
      items.push(`<div class="disk clickable" role="button" tabindex="0" data-key="${esc(`${pn}-${dn}`)}" data-entity="${d.temperature || d.status || ""}">
        <div class="top">${svgIcon(ICONS.disk)}<span>${esc(this._text(d.label) || d.labelText || this._t("disk_n").replace("{n}", dno))}</span>
          ${health ? `<span class="dot ${health.cls}" title="${esc(health.title ?? this._dotTitle(health.state))}"></span>` : ""}</div>
        <div class="model">${esc(this._text(d.model) || d.modelText || facts.model)}</div>
        ${this._diskChecks(d)}
        <div class="meta">
          <span class="temp ${level}">${temp.text}</span>
          <span class="muted">${size !== null ? fmtBytes(size, this._loc()) : ""}${
            hours !== null ? ` · ${Math.round(hours).toLocaleString(this._loc())} ${this._t("hours")}` : ""
          }</span>
        </div>
      </div>`);
    }
    if (!disks.length) return "";
    const alert = alerts ? `<span class="chip ${critical ? "crit" : "warn"}">${esc(this._t("status_problem"))} (${alerts})</span>` : "";
    const id = `disk-details-${this._uid}`;
    return `<div data-key="disks"><button type="button" class="section-title disk-toggle" data-action="toggle-disks" aria-controls="${id}" aria-expanded="${open}">${svgIcon(
      ICONS.disk
    )}${esc(this._t("disks"))}${disks.some(({ d }) => d.hottest) ? "" : ` (${disks.length})`}${alert}${svgIcon(open ? ICONS.chevronDown : ICONS.chevronRight)}</button><div class="disks" id="${id}"${open ? "" : " hidden"}>${items.join("")}</div></div>`;
  }

  // Health chips of a drive (#122): what the integration checks (status, bad sectors, remaining life), grey while fine.
  _diskChecks(d) {
    const checks = diskChecks(this._hass, d);
    // A single status word says no more than the dot: chips only when there is more than the status, or a problem.
    if (!checks.length || (checks.length === 1 && checks[0].cls === "fine")) return "";
    const text = (c) => (c.key === "status" ? (c.cls === "fine" ? this._t("status_ok") : c.word) : this._t(c.key));
    return `<div class="checks">${checks
      .map((c) => `<span class="chip ${c.cls}" title="${esc(this._s(c.id)?.attributes?.friendly_name || text(c))}">${esc(text(c))}</span>`)
      .join("")}</div>`;
  }

  _fans(nas) {
    const sc = nas.scalars;
    const fans = [];
    if (sc.cpu_fan) fans.push([sc.cpu_fan, this._t("cpu_fan")]);
    // A lone fan needs no number.
    const cased = Object.entries(nas.fans);
    for (const [n, id] of cased) fans.push([id, cased.length > 1 ? `${this._t("device_fan")} ${n}` : this._t("device_fan")]);
    if (!fans.length) return "";
    const tiles = fans.map(([id, label]) => {
      const rpm = num(this._s(id));
      return `<div class="tile clickable" role="button" tabindex="0" data-key="${id}" data-entity="${id}">${svgIcon(ICONS.fan, rpm ? "spin" : "")}<div><div class="k">${esc(
        label
      )}</div><div class="v">${rpm === null ? "—" : `${Math.round(rpm).toLocaleString(this._loc())} ${this._t("rpm")}`}</div></div></div>`;
    });
    return `<div><div class="section-title">${svgIcon(ICONS.fan)}${this._t("fans")}</div><div class="fans">${tiles.join(
      ""
    )}</div></div>`;
  }
}
