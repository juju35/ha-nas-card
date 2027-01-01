import assert from "node:assert/strict";
import { test } from "node:test";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { upsOf, upsState, NasCard, NasMiniCard, NasCardEditor } = load("nas-card.js", ["upsOf", "upsState", "NasCard", "NasMiniCard", "NasCardEditor"]);
const plain = (v) => JSON.parse(JSON.stringify(v));
const home = (changes = {}) => {
  const h = structuredClone(mocks.synologyUps);
  h.language = "en";
  for (const [id, state] of Object.entries(changes)) h.states[`sensor.ups_${id}`].state = state;
  return h;
};
const html = (Card, hass, config = {}) => {
  const el = new Card();
  el._config = config;
  el._hass = hass;
  return el._render();
};

test("the UPS is found from its device, one of its entities, or given role by role (#140)", () => {
  const h = home();
  const all = { status: "sensor.ups_ups_status", charge: "sensor.ups_battery_charge", load: "sensor.ups_ups_load", runtime: "sensor.ups_battery_runtime", power: "sensor.ups_ups_realpower" };
  assert.deepEqual(plain(upsOf(h, { ups: "ups" })), all);
  assert.deepEqual(plain(upsOf(h, { ups: "sensor.ups_ups_load" })), all);
  assert.deepEqual(plain(upsOf(h, { ups: { charge: "sensor.other", load: 3, name: "x" } })), { charge: "sensor.other" });
  for (const ups of [undefined, "", "gone", "sensor.gone", {}, "syno_nas"]) assert.equal(upsOf(h, { ups }), null, JSON.stringify(ups));
});

test("NUT's words, the most serious first", () => {
  const of = (state) => plain(upsState({ state }));
  assert.deepEqual(of("OL"), ["ups_online", "ok"]);
  assert.deepEqual(of("OL CHRG"), ["ups_charging", "ok"]);
  assert.deepEqual(of("OB DISCHRG"), ["ups_on_battery", "crit"]);
  assert.deepEqual(of("OB DISCHRG LB"), ["ups_low", "crit"]);
  assert.deepEqual(of("OL RB"), ["ups_replace", "warn"]);
  assert.deepEqual(of("OL OVER RB"), ["ups_overload", "warn"]);
  assert.deepEqual(of("OFF"), ["ups_off", "warn"]);
  for (const s of ["unavailable", "unknown", "", "online"]) assert.equal(of(s), null, s);
  assert.equal(upsState(undefined), null);
});

test("the card: nothing without the option; state, battery, load, runtime with it", () => {
  assert.doesNotMatch(html(NasCard, home()), /data-key="ups"/);
  const out = html(NasCard, home(), { ups: "ups" });
  assert.match(out, /data-key="ups"[\s\S]*chip crit[\s\S]*On battery · 3 min/);
  for (const text of ["86%", "23%", "124 W", "35 min"]) assert.ok(out.includes(text), text);
  const fine = html(NasCard, home({ ups_status: "OL" }), { ups: "ups" });
  assert.match(fine, /chip ok[\s\S]*>Online</);
  const away = html(NasCard, home({ ups_status: "unavailable", battery_charge: "unavailable", ups_load: "unknown", battery_runtime: "unavailable", ups_realpower: "unavailable" }), { ups: "ups" });
  assert.match(away, /data-key="ups"[\s\S]*Unavailable/);
  assert.doesNotMatch(away, /class="upst"/, "no figure is made up");
  // Without the load, its power; a status of another integration, as it says it, escaped
  const h = home({ ups_status: "<b>fine" });
  delete h.entities["sensor.ups_ups_load"];
  const other = html(NasCard, h, { ups: "ups" });
  assert.match(other, /chip na[\s\S]*&lt;b&gt;fine/);
  assert.match(other, /Load<\/span><span class="v">124 W</);
});

test("the mini card names the UPS only when something is wrong", () => {
  assert.match(html(NasMiniCard, home(), { ups: "ups" }), /data-key="ups"[^>]*>.*UPS · On battery · 3 min/);
  assert.doesNotMatch(html(NasMiniCard, home({ ups_status: "OL CHRG" }), { ups: "ups" }), /data-key="ups"/);
  assert.doesNotMatch(html(NasMiniCard, home()), /data-key="ups"/);
});

test("the card follows the UPS, and the time on its battery", () => {
  const el = new NasCard();
  el._config = { ups: "ups" };
  el._hass = home();
  const sig = el._signature();
  for (const id of ["ups_status", "battery_charge"]) assert.ok(sig.includes(el._hass.states[`sensor.ups_${id}`]), id);
  el._hass.states["sensor.ups_ups_status"].state = "OL";
  assert.equal(el._signature().length, sig.length - 1, "no minute to follow once the power is back");
});

test("the editor picks the device, and leaves what is written by hand", () => {
  const names = (ups) => {
    const ed = new NasCardEditor();
    ed._hass = home();
    ed._config = { type: "custom:nas-card", ...(ups ? { ups } : {}) };
    return ed._schema().map((f) => f.name);
  };
  assert.ok(names().includes("ups") && names("ups").includes("ups"));
  assert.ok(!names("sensor.ups_ups_load").includes("ups") && !names({ charge: "sensor.x" }).includes("ups"));
});

test("the registry is read once for a device, and again when Home Assistant gives another one", () => {
  const h = home();
  let reads = 0;
  const counted = (e) => new Proxy(e, { ownKeys: (o) => (reads++, Reflect.ownKeys(o)) });
  h.entities = counted(h.entities);
  const first = upsOf(h, { ups: "ups" });
  assert.equal(upsOf({ ...h }, { ups: "ups" }), first);
  assert.equal(reads, 1);
  assert.equal(upsOf({ ...h, entities: {} }, { ups: "ups" }), null);
});

test("a low battery has no duration: the time the power went is not known any more", () => {
  const out = html(NasCard, home({ ups_status: "OB DISCHRG LB" }), { ups: "ups" });
  assert.match(out, /data-key="ups"[\s\S]*chip crit[^>]*title="[^"·]*"/);
});
