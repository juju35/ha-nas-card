import test from "node:test";
import assert from "node:assert/strict";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { NasCard, NasMiniCard, discoverFor } = load("nas-card.js", ["NasCard", "NasMiniCard", "discoverFor"]);
const control = "binary_sensor.renamed";
const wake = "button.demo_wake";

function card(Card, state = "off", offline = false) {
  const h = structuredClone(mocks.synology);
  h.language = "en";
  if (offline) for (const s of Object.values(h.states)) s.state = "unavailable";
  h.entities[control] = { entity_id: control, platform: "tailscale", translation_key: "connected_to_control" };
  h.states[control] = { entity_id: control, state, attributes: { device_class: "connectivity" } };
  h.states[wake] = { entity_id: wake, state: "unknown", attributes: {} };
  const calls = [];
  h.callService = (...args) => calls.push(args);
  const el = new Card();
  el._config = { online_entity: control, wake_entity: wake };
  el._hass = h;
  el._zoomed = true;
  el.shadowRoot.querySelector = () => null;
  el._update = () => { el.html = el._render(); };
  el._update();
  return { el, h, calls, nas: discoverFor(h, el._config) };
}

for (const Card of [NasCard, NasMiniCard]) {
  test(Card.name + ": disconnected Tailscale control does not hide restart or shutdown", async () => {
    const { el, calls, nas } = card(Card);
    assert.equal(el._powerState(nas), "online");
    assert.match(el.html, /data-action="reboot" title="Restart the NAS"/);
    assert.match(el.html, /data-action="shutdown" title="Shut down the NAS"/);
    assert.doesNotMatch(el.html, /data-action="(?:reboot|shutdown)"[^>]*disabled>/);
    for (const kind of ["reboot", "shutdown"]) {
      const before = calls.length;
      el._confirmPower(kind);
      assert.equal(calls.length, before);
      el._dialog.onOk();
      await Promise.resolve();
      assert.equal(calls.length, before + 1);
      assert.deepEqual(calls.at(-1).slice(0, 2), ["button", "press"]);
      assert.equal(calls.at(-1)[2].entity_id, nas.scalars[kind]);
    }
  });

  test(Card.name + ": Tailscale on cannot keep an unavailable NAS online", async () => {
    const { el, calls, nas } = card(Card, "on", true);
    assert.equal(el._powerState(nas), "offline");
    assert.match(el.html, /data-action="reboot" title="Wake the NAS"/);
    assert.match(el.html, /data-action="shutdown"[^>]*disabled>/);
    el._confirmReboot();
    assert.equal(calls.length, 0);
    el._dialog.onOk();
    await Promise.resolve();
    assert.equal(calls.length, 1);
    assert.equal(calls[0][2].entity_id, wake);
  });
}

test("A matching LAN Ping takes precedence over telemetry after excluding Tailscale", () => {
  const { el, h, nas } = card(NasCard, "on");
  delete h.entities[control].translation_key;
  const ping = "binary_sensor.diskstation_ping";
  h.entities = { ...h.entities, [ping]: { platform: "ping" } };
  h.states = { ...h.states, [ping]: { entity_id: ping, state: "off", attributes: {} } };
  assert.equal(el._pingEntity(nas), ping);
  assert.equal(el._powerState(nas), "offline");
  el._confirmPower("shutdown");
  assert.ok(!el._dialog);
  const sig = el._signature();
  h.states = { ...h.states, [ping]: { ...h.states[ping], state: "on" } };
  assert.notDeepEqual(el._signature(), sig);
  assert.equal(el._powerState(nas), "online");
});

test("A change of LAN state while confirming cancels the original action", async () => {
  for (const [kind, state] of [["shutdown", "on"], ["reboot", "on"], ["reboot", "off"]]) {
    const { el, h, calls } = card(NasCard, state);
    h.entities[control] = { platform: "ping" };
    el._confirmPower(kind);
    h.states[control] = { ...h.states[control], state: state === "on" ? "off" : "on" };
    el._dialog.onOk();
    await Promise.resolve();
    assert.equal(calls.length, 0);
  }
});

test("Keep explicit overrides even when the name resembles a Tailscale sensor", () => {
  const { el, h, nas } = card(NasCard);
  const id = "binary_sensor.example_connected_to_control";
  el._config.online_entity = id;
  h.states[id] = { ...h.states[control], entity_id: id };
  for (const platform of ["ping", "template", undefined]) {
    h.entities[id] = platform ? { platform } : undefined;
    assert.equal(el._powerState(nas), "offline");
  }
});
