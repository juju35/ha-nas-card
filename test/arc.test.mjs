import { execFileSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";
import { mocks } from "../scripts/mock-states.mjs";

const { NasCard, NasMiniCard, arcRows, discoverFor } = load("nas-card.js", ["NasCard", "NasMiniCard", "arcRows", "discoverFor"]);
const config = { entity: "sensor.demo_arc", control: "update.demo_control" };
const nas = { brand: "synology", packages: [config.control] };
const now = Date.now();
const sample = (attrs = {}, state = "v4.1.9") => ({
  state, attributes: { observed_at: new Date(now).toISOString(), latest_version: "4.1.10",
    package_installed: "5.1.2-9", package_latest: "5.1.2-10", ...attrs },
});
const rows = (sensor, pkg) => arcRows(nas, { [config.entity]: sensor, [config.control]: pkg }, config, now);

test("Arc versions are independent and published builds are candidates only", () => {
  const [loader, control] = rows(sample());
  assert.equal(loader.installed, "4.1.9");
  assert.equal(loader.status, "package_candidate");
  assert.equal(control.latest, "5.1.2-10");
  assert.equal(control.status, "package_candidate");
  assert.equal(rows(sample({ latest_version: "4.1.9" }))[0].status, "up_to_date");
  for (const latest_version of ["4.1.1", "4.1.12-beta", "2026.1.1", "4.1.10-0", null]) {
    assert.equal(rows(sample({ latest_version }))[0].status, "unknown");
  }
  assert.equal(rows(sample({}, "unknown"))[1].status, "package_candidate");
});

test("Stale, future, unavailable and missing samples cannot report current releases", () => {
  for (const sensor of [undefined, sample({}, "unavailable"), ...[now + 1, now - 10800000, NaN].map(t =>
    sample({ observed_at: t ? new Date(t).toISOString() : "invalid" }))]) {
    for (const row of rows(sensor)) {
      assert.equal(row.status, "unknown");
      assert.equal(row.installed, "");
    }
  }
});

test("Native package state takes precedence only for this NAS", () => {
  const pkg = { state: "off", attributes: { installed_version: "5.1.2-9", latest_version: "5.1.2-9" } };
  assert.equal(rows(sample(), pkg)[1].status, "up_to_date");
  assert.equal(rows(undefined, pkg)[1].status, "up_to_date");
  assert.equal(arcRows({ ...nas, packages: [] }, { [config.control]: pkg }, config, now)[1].status, "unknown");
  pkg.state = "on";
  pkg.attributes.latest_version = "5.1.3-0";
  assert.equal(rows(sample(), pkg)[1].status, "update_available");
  pkg.attributes.skipped_version = "5.1.3-0";
  assert.equal(rows(sample(), pkg)[1].status, "package_skipped");
  pkg.attributes.in_progress = 0;
  assert.equal(rows(sample(), pkg)[1].status, "package_progress");
});

for (const Card of [NasCard, NasMiniCard]) {
  test(Card.name + ": opt-in Arc links follow the selected sample in Information", () => {
    const el = new Card();
    const h = structuredClone(mocks.synology);
    el._hass = h;
    el._zoomed = true;
    el._infoOpen = true;
    el._config = { url: "https://nas.example.org/" };
    const device = discoverFor(h, el._config);
    assert.doesNotMatch(el._render(), /Arc Loader/);
    el._config.arc = config;
    assert.equal(el._arc({ brand: "qnap" }), "");
    const before = el._signature();
    h.states[config.entity] = sample();
    assert.notDeepEqual(before, el._signature());
    const html = el._render();
    assert.match(html, /Arc Loader/);
    assert.match(html, /4\.1\.9 → 4\.1\.10/);
    assert.match(html, /5\.1\.2-9 → 5\.1\.2-10/);
    assert.match(html, /AuxXxilium\/arc\/releases\/latest/);
    assert.match(html, /AuxXxilium\/arc-control\/releases\/latest/);
    assert.match(el._arc(device, el._infoAddress(device).href), /nas\.example\.org\/" target="_blank" rel="noopener noreferrer"[^>]*>Check in DSM/);
    // Up to date: one version, nothing to open
    h.states[config.entity] = sample({ latest_version: "4.1.9", package_latest: "5.1.2-9" });
    assert.doesNotMatch(el._arc(device, "https://nas.example.org/"), /→|nas\.example\.org/);
    h.states[config.entity] = sample({ package_latest: "<svg onload=bad>" });
    assert.doesNotMatch(el._arc(device), /onload/);
    el._infoOpen = false;
    assert.doesNotMatch(el._render(), /Arc Loader/);
  });
}

test("The DSM script reads the versions, and only valid ones", () => {
  assert.match(execFileSync("sh", ["examples/arc/test-collector.sh"], { encoding: "utf8" }), /passed/);
});
