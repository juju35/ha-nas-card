import assert from "node:assert/strict";
import { test } from "node:test";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { NasCard, NasMiniCard, NasCardEditor, NasMiniCardEditor } = load("nas-card.js", [
  "NasCard", "NasMiniCard", "NasCardEditor", "NasMiniCardEditor",
]);
const card = (config = {}, Card = NasCard) => {
  const el = new Card();
  el._hass = { ...structuredClone(mocks.synology), language: "en" };
  el._update = () => { el.html = el._render(); };
  el.setConfig({ show_history: false, ...config });
  return el;
};
const click = (el, detail = 1) => {
  const ev = { detail, composedPath: () => [{}, { dataset: { action: "toggle-disks" } }, el] };
  for (const fn of el.shadowRoot.listeners.click) fn(ev);
};

test("Disks start expanded unless requested, with no control for absent or hidden disks", () => {
  const el = card();
  assert.match(el.html, /aria-controls="disk-details-\d+" aria-expanded="true"/);
  assert.ok(el.html.includes(`aria-controls="disk-details-${el._uid}"`));
  assert.ok(el.html.includes(`id="disk-details-${el._uid}"`));
  assert.match(el.html, /class="disk clickable"/);
  assert.equal(el._disks({ pools: {} }), "");
  assert.doesNotMatch(card({ show_disks: false }).html, /data-action="toggle-disks"|class="disk clickable"/);
});

test("Disks are independent of volumes, Information, other cards and hass refreshes", () => {
  const a = card({ collapse_disks: true });
  const b = card({ collapse_disks: true });
  assert.match(a.html, /Volume 1/);
  assert.match(a.html, /id="disk-details-\d+" hidden/);
  assert.doesNotMatch(a.html, /class="disk clickable"/);
  a._setInfo(true);
  let focused = false;
  a.shadowRoot.querySelector = (s) => ({ focus() { focused = s === ".disk-toggle"; } });
  click(a, 0);
  assert.ok(focused);
  a._update();
  assert.match(a.html, /class="disk clickable"/);
  assert.ok(a._infoOpen);
  assert.match(b.html, /id="disk-details-\d+" hidden/);
  a._dialog = {};
  click(a);
  assert.ok(a._disksExpanded);
  a._dialog = null;
  click(a);
  assert.match(a.html, /id="disk-details-\d+" hidden/);
  assert.match(a.html, /Volume 1/);
  a.setConfig({});
  assert.ok(a._disksExpanded);
});

test("Count drives across pools, flag a drive once and retain the highest severity while folded", () => {
  const el = card({ collapse_disks: true });
  const drives = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { status: "sensor.drive_" + i }]));
  const nas = { pools: { a: { disks: drives }, b: { disks: { nvme: { labelText: "M.2", temperature: "sensor.temp", smart: "sensor.smart" } } } } };
  const states = el._hass.states;
  states["sensor.temp"] = { state: "unavailable", attributes: { unit_of_measurement: "°C" } };
  assert.match(el._disks(nas), /Disks \(9\)/);
  assert.doesNotMatch(el._disks(nas), /class="chip/);
  states["sensor.temp"].state = "65";
  assert.match(el._disks(nas), /chip warn">Warning \(1\)/);
  states["sensor.smart"] = { state: "critical" };
  assert.match(el._disks(nas), /chip crit">Warning \(1\)/);
  states["sensor.drive_1"] = { state: "critical" };
  assert.match(el._disks(nas), /chip crit">Warning \(2\)/);
  click(el);
  assert.equal(el._disks(nas).split('class="disk clickable"').length - 1, 9);
  assert.match(el._disks(nas), /M\.2/);
});

test("The zoomed mini card restores the configured starting state on the next zoom", () => {
  const el = card({ collapse_disks: true }, NasMiniCard);
  assert.doesNotMatch(el.html, /data-action="toggle-disks"/);
  el._setZoom(true);
  click(el);
  assert.match(el.html, /class="disk clickable"/);
  el._setZoom(false);
  el._setZoom(true);
  assert.match(el.html, /id="disk-details-\d+" hidden/);
});

test("Both visual editors expose collapse_disks separately from default-on visibility", () => {
  for (const Editor of [NasCardEditor, NasMiniCardEditor]) {
    const editor = new Editor();
    editor._config = {};
    editor._hass = mocks.synology;
    assert.match(JSON.stringify(editor._schema()), /"name":"collapse_disks","selector":\{"boolean":/);
    assert.ok(!editor._toggles().includes("collapse_disks"));
  }
});
