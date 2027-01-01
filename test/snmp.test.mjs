// SNMP Device (juju35/ha-snmp-device): a NAS or a Linux server read over SNMP.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mocks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { discover, listNas, nasSvg, NasCard, NasMiniCard } = load("nas-card.js", ["discover", "listNas", "nasSvg", "NasCard", "NasMiniCard"]);
const plain = (x) => JSON.parse(JSON.stringify(x));
const device = (info, rows, id = "dev") => {
  const hass = { states: {}, entities: {}, devices: { [id]: { id, name: "box", ...info } } };
  for (const [object, translation_key, name, state, attributes = {}] of rows) {
    const entity_id = object.includes(".") ? object : `sensor.box_${object}`;
    hass.entities[entity_id] = { entity_id, platform: "snmp_device", device_id: id, name, ...(translation_key ? { translation_key } : {}) };
    hass.states[entity_id] = { entity_id, state: String(state), attributes };
  }
  return hass;
};
const render = (cls, hass, config = {}) => {
  const el = new cls();
  el._config = config;
  el._hass = hass;
  return el._render();
};
const LOADS = [["cpu", "cpu", "CPU usage", 7, { unit_of_measurement: "%" }], ["mem", "memory", "Memory usage", 52, { unit_of_measurement: "%" }]];

test("SNMP Device: a Synology has its look, its readings and its hottest disk", () => {
  const hass = structuredClone(mocks.snmp);
  const nas = discover(hass);
  assert.equal(nas.brand, "snmp");
  assert.equal(nas.maker, "synology");
  assert.deepEqual(plain(nas.scalars), {
    online: "binary_sensor.rack_nas_online",
    boot: "sensor.rack_nas_last_restart",
    cpu_usage: "sensor.rack_nas_cpu_usage",
    ram_usage: "sensor.rack_nas_memory_usage",
    sys_temp: "sensor.rack_nas_temperature",
    update: "sensor.rack_nas_dsm_update",
    server_status: "sensor.rack_nas_system_status",
    lan_down: "sensor.rack_nas_eth0_receive_rate",
    lan_up: "sensor.rack_nas_eth0_send_rate",
  });
  const html = render(NasCard, hass);
  assert.match(html, /DS923\+/);
  assert.match(html, /DSM 7\.2/);
  assert.match(html, /Update available/);
  assert.match(html, />Hottest disk</);
  assert.doesNotMatch(html, /Disks \(1\)/, "one reading is not one disk");
  assert.match(html, /https:\/\/www\.synology\.com/);
  assert.doesNotMatch(render(NasMiniCard, hass), /Storage/, "SNMP gives no volume");
  hass.states["sensor.rack_nas_system_status"].state = "failed";
  assert.match(render(NasCard, hass), /chip clickable warn/);
});

test("SNMP Device: a Linux server, its kernel, its first physical interface, whether it answers", () => {
  const hass = device({ model: "Linux box 6.1.0-18-amd64 #1 SMP Debian x86_64" }, [
    ["binary_sensor.box_online", "online", "Online", "on"],
    ...LOADS,
    ...["docker0", "enp3s0", "lo"].flatMap((n) => [[`${n}_rx`, "received_rate", `${n} receive rate`, 1], [`${n}_tx`, "sent_rate", `${n} send rate`, 1]]),
  ]);
  const nas = discover(hass);
  assert.equal(nas.info.model, "Linux 6.1.0-18-amd64");
  assert.equal(nas.scalars.lan_down, "sensor.box_enp3s0_rx");
  assert.equal(nas.scalars.lan_up, "sensor.box_enp3s0_tx");
  assert.match(render(NasCard, hass), /class="chip clickable ok"[^>]*aria-label="Normal"/);
  hass.states["binary_sensor.box_online"].state = "off";
  assert.match(render(NasCard, hass), /class="chip clickable na"[^>]*aria-label="Unavailable"/);
  const el = new NasCard();
  el._config = {};
  el._hass = hass;
  assert.equal(el._powerState(nas), "offline");
  assert.match(nasSvg("", "snmp"), /#6e8bff/);
});

test("SNMP Device: a switch, an access point and a UPS are no NAS; another integration comes first", () => {
  const port = (n) => [`binary_sensor.p${n}`, "link", `Port ${n}`, "on"];
  assert.equal(listNas(device({ manufacturer: "Netgear", model: "GS308T" }, [...LOADS, port(1)])).length, 0);
  assert.equal(listNas(device({ model: "Linux sw 4.4" }, [...LOADS, ...[1, 2, 3, 4, 5].map(port)])).length, 0);
  assert.equal(listNas(device({ model: "Linux ups 5.1" }, [...LOADS, ["bat", null, "Battery charge", 100]])).length, 0);
  const hass = device({ manufacturer: "QNAP", model: "TS-464" }, [...LOADS, ["fan", null, "Fan", 900], ["cput", null, "CPU temperature", 50]], "aaa");
  assert.deepEqual(Object.values(discover(hass).fans), ["sensor.box_fan"]);
  assert.equal(discover(hass).scalars.cpu_temp, "sensor.box_cput");
  for (const k of ["states", "entities", "devices"]) hass[k] = { ...hass[k], ...mocks.synology[k] };
  assert.equal(discover(hass).brand, "synology");
  assert.equal(discover(hass, "box").brand, "snmp");
});

test("a reading that changes nothing shown does not measure the header again", () => {
  const el = new NasCard();
  el._config = {};
  let fits = 0;
  let html = "a";
  Object.assign(el, { _hass: {}, _signature: () => [], _render: () => html, _fitPill: () => fits++, _html: "a", shadowRoot: {} });
  el._update();
  assert.equal(fits, 0);
  html = "b";
  try {
    el._update();
  } catch {
    // No DOM here: the card was about to write
  }
  assert.equal(el._html, "b");
});
