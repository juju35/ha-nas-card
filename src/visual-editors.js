// ---------------------------------------------------------------------------
// Visual editors (ha-form)
// ---------------------------------------------------------------------------
import { THRESHOLDS, lang, modelOptions, t, thresholds } from "./helpers.js";
import { listNas } from "./entity-discovery.js";
import { MANUAL_DISK_KEYS, MANUAL_SCALARS, MANUAL_VOLUME_KEYS, discoverFor, nasValue } from "./entity-discovery-2.js";
import { wakeEnabled } from "./shared-styles.js";
import { STRINGS } from "./i18n/strings.js";

// The thresholds the YAML needs: values left empty or at their default are dropped (undefined when none is left).
export const pruneThresholds = (set) => {
  const out = {};
  for (const [m, [w, c]] of Object.entries(THRESHOLDS)) {
    const [warning, critical] = thresholds({ thresholds: set }, m);
    const kept = { ...(warning !== w && { warning }), ...(critical !== c && { critical }) };
    if (Object.keys(kept).length) out[m] = kept;
  }
  return Object.keys(out).length ? out : undefined;
};

const isPlain = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isBlank = (v) => v === "" || v === undefined || v === null || (Array.isArray(v) && v.length === 0);

// The `entities` the YAML needs: empty values (a cleared field), empty lists and volumes or disks left with no
// field are dropped, everything else stays as written (undefined when nothing is left).
export const pruneEntities = (spec) => {
  if (!isPlain(spec)) return undefined;
  const out = {};
  for (const [k, v] of Object.entries(spec)) {
    if (!Array.isArray(v)) {
      if (!isBlank(v)) out[k] = v;
      continue;
    }
    const list = v
      .map((item) => (isPlain(item) ? Object.fromEntries(Object.entries(item).filter(([, f]) => !isBlank(f))) : item))
      .filter((item) => !isBlank(item) && !(isPlain(item) && !Object.keys(item).length));
    if (list.length) out[k] = list;
  }
  return Object.keys(out).length ? out : undefined;
};

export class NasEditorBase extends HTMLElement {
  static get toggles() {
    return [];
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  // Boolean options, all on by default.
  _toggles() {
    return ["illustration", "animations", "show_title", "show_subtitle", "show_image", "show_packages", ...this.constructor.toggles];
  }

  _wakeTargetOptions() {
    const options = [{ value: "", label: t(this._hass, this._config, "wake_target_auto") }];
    const states = this._hass?.states || {};
    for (const [id, entity] of Object.entries(this._hass?.entities || {})) {
      if (!this._usableEditorWakeTarget(id, entity, states)) continue;
      options.push({ value: id, label: states[id]?.attributes?.friendly_name || id });
    }
    return [options[0], ...options.slice(1).sort((a, b) => a.label.localeCompare(b.label))];
  }

  _usableEditorWakeTarget(id, entity, states) {
    if (!/^(button|switch)\./.test(id) || !states[id] || states[id].state === "unavailable") return false;
    if (entity?.platform === "wake_on_lan") return true;
    if (id.startsWith("button.") && entity?.platform === "fritz")
      return /(?:^|_)wake_on_lan$/.test(entity.translation_key || id.slice(7));
    if (id.startsWith("button.") && entity?.platform === "ugreen")
      return /(?:^|_)power_action_wake_up(?:_\d+)?$/.test(id.slice(7));
    return false;
  }

  _schema() {
    const shown = this._hass ? discoverFor(this._hass, this._config) : {};
    const synology = shown.brand === "synology";
    const nasOptions = this._hass ? listNas(this._hass) : [];
    const tr = (k) => t(this._hass, this._config, k);
    return [
      {
        name: "nas",
        selector: { select: { mode: "dropdown", custom_value: true, options: nasOptions } },
      },
      { name: "title", selector: { text: {} } },
      {
        name: "image",
        selector: {
          select: {
            mode: "dropdown",
            custom_value: true,
            options: [
              { value: "", label: tr("image_auto") },
              ...modelOptions(),
            ],
          },
        },
      },
      { name: "url", selector: { text: { type: "url" } } },
      { name: "brand_url", selector: { text: { type: "url" } } },
      { name: "show_wake", selector: { boolean: {} } },
      ...(wakeEnabled(this._config) ? [
        { name: "wake_entity", selector: { select: { mode: "dropdown", custom_value: true, options: this._wakeTargetOptions() } } },
        { name: "wake_mac", selector: { text: {} } },
        { name: "wake_broadcast", selector: { text: {} } },
      ] : []),
      ...(synology || shown.packages?.length ? [{ name: "show_packages", selector: { boolean: {} } }] : []),
      ...(synology ? [
        { name: "community_packages_entity", selector: { entity: { filter: { domain: "sensor" } } } },
      ] : []),
      // The UPS by its device; one written by an entity or role by role stays in the YAML.
      ...(!this._config?.ups || (typeof this._config.ups === "string" && !this._config.ups.includes(".")) ? [{ name: "ups", selector: { device: { filter: { integration: "nut" } } } }] : []),
      { name: "online_entity", selector: { entity: { filter: { domain: "binary_sensor" } } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "illustration", selector: { boolean: {} } },
          { name: "animations", selector: { boolean: {} } },
          { name: "show_title", selector: { boolean: {} } },
          { name: "show_subtitle", selector: { boolean: {} } },
          { name: "show_image", selector: { boolean: {} } },
          ...this.constructor.toggles.flatMap((name) =>
            (name === "show_disks" ? [name, "collapse_disks"] : [name]).map((key) => ({ name: key, selector: { boolean: {} } }))
          ),
        ],
      },
      ...(this._config?.illustration === false
        ? []
        : [
            {
              name: "illustration_theme",
              selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((v) => ({ value: v, label: tr(`theme_${v}`) })) } },
            },
          ]),
      ...(this._entitiesEditable() ? [this._entitiesSchema()] : []),
      this._thresholdsSchema(),
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "", label: tr("lang_auto") },
              { value: "en", label: "English" },
              { value: "fr", label: "Français" },
              { value: "de", label: "Deutsch" },
              { value: "es", label: "Español" },
              { value: "sr", label: "Српски" },
              { value: "sr-Latn", label: "Srpski (latinica)" },
              { value: "it", label: "Italiano" },
              { value: "nl", label: "Nederlands" },
              { value: "pt", label: "Português (Portugal)" },
              { value: "pl", label: "Polski" },
              { value: "ro", label: "Română" },
              { value: "da", label: "Dansk" },
              { value: "sv", label: "Svenska" },
              { value: "bg", label: "Български" },
              { value: "ru", label: "Русский" },
              { value: "uk", label: "Українська" },
              { value: "hu", label: "Magyar" },
              { value: "sk", label: "Slovenčina" },
              { value: "cs", label: "Čeština" },
              { value: "sl", label: "Slovenščina" },
              { value: "lv", label: "Latviešu" },
              { value: "el", label: "Ελληνικά" },
              { value: "ja", label: "日本語" },
            ],
          },
        },
      },
    ];
  }

  // An `entities` that is not a mapping (hand-written YAML) has no form: it stays as written.
  _entitiesEditable() {
    return this._config?.entities === undefined || isPlain(this._config.entities);
  }

  // Manual mapping (`entities`), folded: one entity per role, a list for the fans, and the volumes and disks as lists of
  // objects (HA's object selector with `fields` and `multiple`: Home Assistant 2025.7 and later; before it shows a YAML box).
  _entitiesSchema() {
    const tr = (k) => t(this._hass, this._config, k);
    const entity = (name, selector = {}) => ({ name, label: tr(`me_${name}`), selector: { entity: selector } });
    const items = (name, keys, texts) => ({
      name,
      label: tr(`me_${name}`),
      selector: {
        object: {
          multiple: true,
          label_field: "name",
          fields: Object.fromEntries([
            ...texts.map((k) => [k, { label: tr(`me_${k}`), selector: { text: {} } }]),
            ...Object.keys(keys).map((k) => [k, { label: tr(`me_${k}`), selector: { entity: {} } }]),
          ]),
        },
      },
    });
    return {
      type: "expandable",
      name: "entities",
      title: tr("manual_entities"),
      schema: [
        ...Object.keys(MANUAL_SCALARS).map((role) => entity(role, /^(reboot|shutdown)$/.test(role) ? { filter: { domain: "button" } } : {})),
        entity("uptime"),
        entity("fans", { multiple: true }),
        items("volumes", MANUAL_VOLUME_KEYS, ["name"]),
        items("disks", MANUAL_DISK_KEYS, ["name", "model"]),
      ],
    };
  }

  // Alert thresholds, folded: an orange and a red value per reading (% or °C), prefilled with the defaults.
  _thresholdsSchema() {
    const tr = (k) => t(this._hass, this._config, k);
    const names = {
      cpu: tr("cpu"),
      ram: tr("ram"),
      temperature: tr("temperature"),
      disk_temperature: `${tr("disks")} · ${tr("temperature")}`,
      volume: tr("volumes"),
    };
    return {
      type: "expandable",
      name: "thresholds",
      title: tr("thresholds"),
      schema: Object.keys(THRESHOLDS).map((m) => {
        const unit = m.includes("temperature") ? "°C" : "%";
        const field = (name) => ({
          name,
          label: `${names[m]} · ${tr(`threshold_${name}`)}`,
          selector: { number: { min: 0, max: unit === "%" ? 100 : 150, step: 1, mode: "box", unit_of_measurement: unit } },
        });
        return { type: "grid", name: m, schema: [field("warning"), field("critical")] };
      }),
    };
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => s.label ?? t(this._hass, this._config, s.name);
      this._form.computeHelper = (s) => STRINGS[lang(this._hass, this._config)][`${s.name}_helper`] ?? STRINGS.en[`${s.name}_helper`];
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...ev.detail.value };
        if (config.collapse_disks === false) delete config.collapse_disks;
        // The per-NAS Arc mapping is edited in YAML only.
        if (this._config.arc !== undefined) config.arc = this._config.arc;
        const sentEntities = "entities" in config;
        for (const [k, v] of Object.entries(config)) {
          // Keep the YAML minimal: drop empty values and toggles left at their default (true).
          if (v === "" || v === undefined || v === null || (this._toggles().includes(k) && v === true)) delete config[k];
          else if (k === "illustration_theme" && v === "auto") delete config[k];
        }
        const th = pruneThresholds(config.thresholds);
        if (th) config.thresholds = th;
        else delete config.thresholds;
        // `entities`: what the form sends, without the cleared fields; as written when it is not a mapping or the form
        // did not send it.
        if (!this._entitiesEditable() || !sentEntities) {
          if (this._config.entities !== undefined) config.entities = this._config.entities;
        } else {
          const entities = pruneEntities(config.entities);
          if (entities) config.entities = entities;
          else delete config.entities;
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    const data = { collapse_disks: false, ...this._config };
    if (data.show_wake === undefined) data.show_wake = Boolean(data.wake_mac || data.wake_entity);
    for (const name of this._toggles()) if (data[name] === undefined) data[name] = true;
    if (this._entitiesEditable()) data.entities = this._config.entities || {};
    if (!data.illustration_theme) data.illustration_theme = "auto";
    data.thresholds = Object.fromEntries(
      Object.keys(THRESHOLDS).map((m) => {
        const [warning, critical] = thresholds(this._config, m);
        return [m, { warning, critical }];
      })
    );
    // Without nas (hand-written YAML), show the NAS the card shows: saving the form then keeps it.
    // Registry NAS by their name in the form (a device id from earlier versions becomes the name on save).
    if (this._hass) data.nas = nasValue(this._hass, discoverFor(this._hass, this._config)) || data.nas || undefined;
    this._form.hass = this._hass;
    this._form.data = data;
    this._form.schema = this._schema();
  }
}

export class NasCardEditor extends NasEditorBase {
  static get toggles() {
    return ["show_system", "show_network", "show_history", "show_volumes", "show_disks", "show_fans", "show_info", "show_shutdown"];
  }
}

export class NasMiniCardEditor extends NasEditorBase {
  static get toggles() {
    // The compact view's own toggles, then the full card's sections, shown by the zoomed view.
    return ["show_storage", "show_system", "show_network", "show_history", "show_volumes", "show_disks", "show_fans", "show_info", "show_shutdown", "zoom"];
  }
}
