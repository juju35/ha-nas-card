# ha-nas-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-nas-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-nas-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-nas-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-nas-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-nas-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-nas-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-nas-card)](https://github.com/juju35/ha-nas-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-nas-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/icon.svg" alt="NAS Card (UGREEN, Synology, QNAP)" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-nas-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/ugreen.svg" alt="UGREEN" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/synology.png" alt="Synology" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/qnap.png" alt="QNAP" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/asustor.svg" alt="ASUSTOR" width="64">&nbsp;&nbsp;
  <a href="https://www.openmediavault.org"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/openmediavault.svg" alt="OpenMediaVault" width="64"></a>&nbsp;&nbsp;
  <a href="https://www.truenas.com"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/truenas.svg" alt="TrueNAS" width="64"></a>&nbsp;&nbsp;
  <a href="https://github.com/juju35/ha-snmp-device"><img src="https://raw.githubusercontent.com/juju35/ha-snmp-device/main/custom_components/snmp_device/brand/icon.png" alt="SNMP Device" width="64"></a>&nbsp;&nbsp;
  <a href="https://nicolargo.github.io/glances/"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/glances.svg" alt="Glances" width="64"></a>&nbsp;&nbsp;
  <a href="https://unraid.net"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/unraid.svg" alt="Unraid" width="64"></a>&nbsp;&nbsp;
  <a href="https://networkupstools.org"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/nut.svg" alt="Network UPS Tools (NUT)" width="64"></a>&nbsp;&nbsp;
  <a href="https://github.com/AuxXxilium/arc"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/arc.png" alt="Arc" width="64"></a>
</p>

Lovelace cards for Home Assistant to monitor NAS devices — [UGREEN](https://nas.ugreen.com), [Synology](https://www.synology.com), [QNAP](https://www.qnap.com), [ASUSTOR](https://www.asustor.com), [OpenMediaVault](https://www.openmediavault.org), [TrueNAS](https://www.truenas.com) and [Unraid](https://unraid.net) servers, and any server watched by [Glances](https://nicolargo.github.io/glances/) (ZimaOS, CasaOS…): CPU, RAM, temperatures, disks, RAID volumes and network at a glance.

The cards are built on top of the [UGREEN NAS integration](https://github.com/Tom-Bom-badil/home-assistant_ugreen-nas), and of the [Synology DSM](https://www.home-assistant.io/integrations/synology_dsm/), [QNAP](https://www.home-assistant.io/integrations/qnap/) and [Glances](https://www.home-assistant.io/integrations/glances/) integrations included in Home Assistant, of the [OpenMediaVault integration](https://github.com/tomaae/homeassistant-openmediavault), of the [ASUSTOR integration](https://github.com/aubierr/ha-asustor), of [TrueNAS Link](https://github.com/anto294/homeassistant-truenas), and of the [Unraid](https://github.com/ruaan-deysel/ha-unraid) and [Unraid Management Agent](https://github.com/ruaan-deysel/ha-unraid-management-agent) integrations: entities are **discovered automatically**, you don't have to pick them one by one, and it works whatever your Home Assistant language.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-nas-card&category=plugin)

| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/ugreen.svg" alt="" width="20"> UGREEN | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/synology.png" alt="" width="20"> Synology |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card.png" alt="ugreen card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology.png" alt="synology card" width="400"></picture> |
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card.png" alt="ugreen mini card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-synology-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-synology.png" alt="synology mini card" width="400"></picture> |

| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/qnap.png" alt="" width="20"> QNAP | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/asustor.svg" alt="" width="20"> ASUSTOR |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-qnap-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-qnap.png" alt="qnap card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-asustor-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-asustor.png" alt="asustor card" width="400"></picture> |
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-qnap-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-qnap.png" alt="qnap mini card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-asustor-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-asustor.png" alt="asustor mini card" width="400"></picture> |

| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/unraid.svg" alt="" width="20"> Unraid |
|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid.png" alt="unraid card" width="400"></picture> |
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-unraid-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-unraid.png" alt="unraid mini card" width="400"></picture> |

## Features

- Two cards: a full **NAS Card** and a compact **NAS Mini Card**, of type `custom:nas-card` and `custom:nas-mini-card` (the former types `custom:ugreen-nas-card` and `custom:ugreen-nas-mini-card` keep working)
- Six integrations: **UGREEN NAS**, **Synology DSM**, **QNAP**, **ASUSTOR** ([ha-asustor](https://github.com/aubierr/ha-asustor), SNMP), **Unraid** and **Unraid Management Agent** — automatic discovery, several NAS supported, brands can be mixed
- CPU, RAM and temperature gauges, uptime and CPU model; the CPU and RAM gauges (and the mini card's CPU and RAM bars) draw their last 24 hours behind them, on a 0–100 % scale (recorder statistics)
- Network download / upload rates, with their last 24 hours drawn behind each tile, on the full card and the mini card (recorder statistics)
- Volumes with RAID level, filesystem, status and used space
- RAID state of each volume as a coloured chip: healthy (green), a background task such as syncing, rebuilding, repairing or checking (orange), degraded or crashed (red); the mini card shows the worst unhealthy one in its footer. From the storage pool status on UGREEN and the volume status on Synology DSM and ASUSTOR (QNAP's integration reports none)
- Disks with model, status, temperature, size and power-on hours; the status dot turns red on any disk problem (on Synology also the SMART status and the bad sector / remaining life thresholds); a volume or disk without status entity has no dot
- UGREEN and Synology: an « Update available » chip when UGOS or DSM has an update (click for its more-info dialog), and reboot and shutdown buttons at the end of the system facts, each with a confirmation popup at the top of the card
- **Information** section, folded by default behind a toggle on the line of the reboot and shutdown buttons: the NAS local address (a link to its web interface), its health (server or security status and the worst RAID state; a red alert shield when it is not good, not for a routine data scrubbing or sync), its uptime and its OS (version and whether it is up to date); a click outside the card folds it again. On the mini card, in its zoomed view
- Drive health chips on Synology DSM (and Unraid): status, bad sectors and remaining life, grey while fine, red on a problem
- Fans speed (CPU fan and case fans, UGREEN)
- Status pill: the server status (UGREEN, QNAP), the security status (Synology), the array state (Unraid) or the system status (Unraid Management Agent); the ASUSTOR integration reports none
- Colors turn orange / red when a threshold is crossed (CPU, RAM, temperatures, volume usage)
- Detail button on the mini card (top right): it switches the mini card to the full card's content and back; a click anywhere outside the card brings the compact view back
- Click any value to open its Home Assistant history (more-info dialog)
- Illustrated header (both cards, 90 px): the NAS drawing of its model, drawn big on a server-room wall with a concrete strip at the bottom; the network cable flows and the drive LEDs blink in the status colour (green, orange on a warning or a RAID task, red on a degraded RAID, grey and dimmed when the NAS is offline), with an alert mark on a problem. Night version with a dark Home Assistant theme, forced with `illustration_theme`; `illustration: false` brings back the classic header. Animations stop with the system's reduced-motion setting
- Round NAS icon next to the NAS name, in the status color (green when the NAS is normal, orange on a warning, red on a degraded RAID, grey when the NAS is offline or the status is unavailable), with the brand logo (UGREEN, Synology, QNAP, ASUSTOR or Unraid) as a badge: a click opens the brand's website
- Click the NAS picture to open the NAS web interface (UGOS, DSM, QTS), found automatically from Home Assistant for UGREEN and Synology; both addresses can be changed in the visual editor
- Drawn NAS picture that follows the model: 43 models drawn across the three brands — towers by bay count, all-flash DXP480T, rackmounts (see [Screenshots](#screenshots)) — or your own picture
- Visual editor in the dashboard UI for both cards (no YAML needed), with the pictures listed by brand
- Light and dark mode, English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian, Greek and Japanese
- Single file, no external dependency: the NAS pictures are embedded

> **Moved**: this repository was `juju35/ha-ugreen-nas-card`. GitHub redirects the old address, but if you added it to the Marketplace from a link, remove it and add `https://github.com/juju35/ha-nas-card` instead.

## Supported integrations

| Integration | NAS | What the cards show |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/ugreen.svg" alt="" width="16"> [UGREEN NAS](https://github.com/Tom-Bom-badil/home-assistant_ugreen-nas) (Marketplace) | UGREEN DXP and DH | Everything: CPU, RAM, temperatures, network, volumes, disks, **fans**, server status, UGOS version and update, reboot, link to UGOS |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/synology.png" alt="" width="16"> [Synology DSM](https://www.home-assistant.io/integrations/synology_dsm/) (built in) | Synology | CPU, RAM, temperature, network, volumes, disks (status, SMART, bad sectors, remaining life), security status, DSM version and update, package updates, reboot, link to DSM; no fans |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/qnap.png" alt="" width="16"> [QNAP](https://www.home-assistant.io/integrations/qnap/) (built in) | QNAP | CPU, RAM, temperature, network, volumes, drives, server status, QTS / QuTS hero firmware; no fans |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/asustor.svg" alt="" width="16"> [ASUSTOR](https://github.com/aubierr/ha-asustor) (SNMP, custom) | ASUSTOR | CPU, RAM, temperatures, fans, network, volumes (RAID level and status), disks (SMART), ADM version and update; no server status, no reboot |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/openmediavault.svg" alt="" width="16"> [OpenMediaVault](https://github.com/tomaae/homeassistant-openmediavault) (custom) | OpenMediaVault servers | CPU, memory, uptime, network, filesystem usage and whether updates are available |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/glances.svg" alt="" width="16"> [Glances](https://www.home-assistant.io/integrations/glances/) (built in) | Any server running Glances: ZimaOS, CasaOS, a Linux box… | CPU, RAM, temperatures, fans, uptime, network, file systems (as volumes), drive temperatures; no model, no server status, no RAID state, no reboot |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/truenas.svg" alt="" width="16"> [TrueNAS Link](https://github.com/anto294/homeassistant-truenas) (custom) | TrueNAS Community Edition (SCALE) 25.04 or later | CPU, RAM, CPU temperature, uptime, network, pools (used space, state, scrub and resilver), disks (temperature, model, size), critical alerts, TrueNAS and app updates; no SMART status, no fans, no reboot |
| <img src="https://raw.githubusercontent.com/juju35/ha-snmp-device/main/custom_components/snmp_device/brand/icon.png" alt="" width="16"> [SNMP Device](https://github.com/juju35/ha-snmp-device) (custom) | Any NAS or Linux server that answers SNMP: Synology, QNAP, UGREEN, a Debian box… | CPU, RAM, temperatures, uptime, network, whether it answers; on Synology the system status, the DSM version and whether an update is available; on Synology and QNAP the temperature of the hottest disk; on QNAP a fan; no volumes, no RAID state, no reboot |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/unraid.svg" alt="" width="16"> [Unraid](https://github.com/ruaan-deysel/ha-unraid) (GraphQL API, custom) | Unraid servers | CPU, RAM, temperatures, network, the array (used space), disks (temperature, health, size), array state, Unraid version, Docker container updates; no fans, no reboot |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/unraid.svg" alt="" width="16"> [Unraid Management Agent](https://github.com/ruaan-deysel/ha-unraid-management-agent) (agent plugin, custom) | Unraid servers | CPU, RAM, temperatures, fans, network, the array (used space), disks (temperature, SMART health, size), system status, Unraid OS, plugin and Docker container updates, reboot and shutdown |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/nut.svg" alt="" width="16"> [Network UPS Tools (NUT)](https://www.home-assistant.io/integrations/nut/) (built in) | The UPS that powers the NAS | Its state, battery, load and runtime, with the [`ups` option](#ups-ups) |

Any other server can be mapped by hand with the [`entities` option](#manual-entities-entities). Several NAS are supported, and brands can be mixed. Some sensors of the Synology DSM, QNAP and ASUSTOR integrations are disabled by default, see [How it works](#how-it-works).

## Prerequisites

Home Assistant 2024.8 or later, and at least one of:

- the [UGREEN NAS integration](https://github.com/Tom-Bom-badil/home-assistant_ugreen-nas) (available in the Marketplace)
- the [Synology DSM integration](https://www.home-assistant.io/integrations/synology_dsm/) (included in Home Assistant)
- the [QNAP integration](https://www.home-assistant.io/integrations/qnap/) (included in Home Assistant)
- the [ASUSTOR integration](https://github.com/aubierr/ha-asustor) (custom integration, reads the NAS over SNMP: enable SNMP in ADM under **Services → SNMP** first)
- the [OpenMediaVault](https://github.com/tomaae/homeassistant-openmediavault) integration
- the [TrueNAS Link integration](https://github.com/anto294/homeassistant-truenas) (custom integration, TrueNAS 25.04 or later)
- the [SNMP Device integration](https://github.com/juju35/ha-snmp-device) (custom integration: enable SNMP on the NAS first), or
- the [Glances integration](https://www.home-assistant.io/integrations/glances/) (included in Home Assistant, with Glances running in web server mode on the server), or
- the [Unraid integration](https://github.com/ruaan-deysel/ha-unraid) (custom integration, Unraid 7.2+ API key) or the [Unraid Management Agent integration](https://github.com/ruaan-deysel/ha-unraid-management-agent) (custom integration, with the Unraid Management Agent plugin on the server)

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-nas-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to. The resource is `/local/community/ha-nas-card/nas-card.js`.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-nas-card` — Type: **Dashboard**
3. Open **NAS Card** and click **Install**
4. Clear your browser cache and refresh

### Manual

1. Download `nas-card.js` and the `nas-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-nas-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/nas-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **NAS Card** or **NAS Mini Card**. The first NAS found is preselected; pick another one in the list if you have several (UGREEN, Synology, QNAP, ASUSTOR, OpenMediaVault, TrueNAS, Glances and Unraid servers are listed together), set an optional title, choose the picture (listed by brand: « QNAP TS-464 », « Synology DS923+ », « UGREEN DXP4800 Plus »…), the sections to display and the language. The preview updates live, and options left at their default are kept out of the generated YAML.

### Minimal

```yaml
type: custom:nas-card
```

```yaml
type: custom:nas-mini-card
```

### Full options

```yaml
type: custom:nas-card
nas: ugreen_nas
title: My NAS
illustration: true
illustration_theme: auto
show_image: true
image: DXP4800 Plus
url: http://192.168.1.10:9999
brand_url: https://nas.ugreen.com
show_system: true
show_network: true
show_volumes: true
show_disks: true
show_fans: true
show_info: true
thresholds:
  cpu:
    warning: 60
    critical: 85
  volume:
    critical: 95
language: fr
```

```yaml
type: custom:nas-mini-card
nas: ugreen_nas
title: My NAS
illustration: true
show_image: true
image: DS923+
show_storage: true
show_network: true
zoom: true
language: fr
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `nas` | both | First NAS found | NAS to display (only needed with several NAS): the `UGNAS_device_id` attribute for UGREEN, the NAS device name for Synology DSM, QNAP, ASUSTOR, OpenMediaVault, TrueNAS, Glances and Unraid (its device id when two NAS share a name; device ids from earlier versions are still read) — pick it in the visual editor |
| `title` | both | NAS name | Card title |
| `show_title` | both | `true` | Show the title in the header (e.g. `false` under a section heading of your own) |
| `show_subtitle` | both | `true` | Show the subtitle under the title |
| `illustration` | both | `true` | Illustrated header: the NAS drawing on a server-room scene, animated with the status. `false` keeps the classic header (icon, title, picture) |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | Illustration theme: `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `show_image` | both | `true` | Show the NAS picture |
| `image` | both | NAS model | Picture to show: a model name (`DXP4800 Plus`, `DXP480T Plus`, `DH4300 Plus`, `DS923+`, `DS1821+`, `RS822+`, `TS-464`, `TVS-h674`, `TS-873AeU`… — see the [drawn models](#screenshots)) or an image URL (e.g. `/local/my-nas.png`). By default the picture follows the model reported by the integration; an unknown model of a known family is drawn from its bay count |
| `url` | both | Device configuration URL | Web interface of the NAS, opened by a click on the NAS picture. By default the configuration URL of the NAS device in Home Assistant (the « Visit » link of the device page), set by the UGREEN NAS, Synology DSM and TrueNAS Link integrations; the QNAP, ASUSTOR and Glances integrations have none, so set it for these NAS (e.g. `http://192.168.1.10:8080`) |
| `brand_url` | both | Brand website | Website opened by a click on the header icon: [nas.ugreen.com](https://nas.ugreen.com), [synology.com](https://www.synology.com), [qnap.com](https://www.qnap.com) [asustor.com](https://www.asustor.com), [openmediavault.org](https://www.openmediavault.org), [truenas.com](https://www.truenas.com), [Glances](https://nicolargo.github.io/glances/) or [unraid.net](https://unraid.net) by default |
| `show_system` | both | `true` | CPU, RAM and temperature gauges, uptime, CPU model |
| `show_network` | both | `true` | Network download / upload |
| `show_history` | both | `true` | 24 h curves behind the download / upload tiles (on the mini card, the rates then show as tiles above the footer instead of in it) and behind the CPU and RAM gauges and mini card bars (0–100 % scale), from the recorder's 5-minute statistics, fetched in one query (needs sensors with a `state_class`; a sensor without one simply gets no curve). Sections hidden with `show_system` / `show_network` are not fetched. Points sit at their time over the last 24 hours, and the curve breaks where data is missing |
| `show_shutdown` | both | `true` | The shutdown button beside the reboot button (UGREEN NAS **Power Action: Shutdown**, Synology DSM **Shutdown**), with its own confirmation popup; on the mini card, in its zoomed view |
| `show_wake` | both | `false` | Enable Wake-on-LAN control in the card editor (optional; old configs with `wake_mac` or `wake_entity` are enabled unless explicitly set to `false`) |
| `wake_mac` | both | Empty | Optional MAC address for matching an existing WOL/FRITZ!Box target or calling an already available `wake_on_lan.send_magic_packet` action; not required with an explicit target |
| `wake_broadcast` | both | Empty | Optional broadcast address for Wake-on-LAN (otherwise 255.255.255.255) |
| `wake_entity` | both | Automatic | Optional selected WOL target from the visual editor: a `button.*` (HA Wake on LAN, FRITZ!Box Tools, UGREEN) or legacy `switch.*` (Wake on LAN switch). Only invoked when the NAS is offline |
| `show_packages` | both | `true` | Show the Synology packages, or the Unraid plugins and Docker containers, under Information (expanded view on mini) |
| `community_packages_entity` | both | — | Optional community catalog sensor for Synology packages |
| `arc` | both | — | For a DSM started by Arc: the versions of [Arc Loader and Arc Control](#arc-loader-and-arc-control) under Information (expanded view on mini). YAML only |
| `online_entity` | both | Auto | Optional explicit Ping binary sensor; otherwise discovers a Ping sensor by NAS name or host/IP; falls back to NAS telemetry if none is available |
| `show_volumes` | both | `true` | Volumes and used space |
| `ups` | both | None | The [UPS](#ups-ups) that powers the NAS: its device or one of its entities in the [NUT](https://www.home-assistant.io/integrations/nut/) integration |
| `show_disks` | both | `true` | The disks, which fold under their title |
| `collapse_disks` | both | `false` | Start with the disks folded. The title keeps the number of drives and tells those too warm or in poor health. In the mini card, its expanded view |
| `show_fans` | both | `true` | Fans speed |
| `show_info` | both | `true` | The **Information** toggle and its tiles (local address, health, uptime, OS), on the system line (on a line of its own with `show_system: false`); `false` puts the uptime back on that line. The address comes from `url`, else from Home Assistant (UGREEN, Synology), else from the NAS's Ping sensor (`online_entity` or the one found automatically: QNAP, ASUSTOR) |
| `show_storage` | mini | `true` | Overall storage usage bar |
| `zoom` | mini | `true` | Detail button at the top right: switches to the full card and back (`false` removes it). The full card's options (`show_system`, `show_volumes`, `show_disks`, `show_fans`, thresholds…) apply to the zoomed view and are also set in the mini card's visual editor |
| `entities` | both | None | Maps the roles of a server by hand (`cpu`, `ram`, `cpu_temp`, `system_temp`, `fans`, `volumes`, `disks`…), over the discovery, or alone for a server no integration above discovers; set in the visual editor (**Manual entities**) or in YAML. See [Manual entities](#manual-entities-entities) |
| `thresholds` | both | See [Thresholds](#thresholds) | Orange (`warning`) and red (`critical`) levels per reading: `cpu`, `ram`, `temperature` (CPU / system), `disk_temperature` and `volume` (volumes, and the mini card storage bar); set only the values to change |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv`, `el` or `ja` (auto-detects from HA settings) |

### Manual entities (`entities`)

`entities` maps each role of the card to an entity, by hand. It works alone, for a server whose integration is not discovered (a Proxmox host with a ZFS pool published by MQTT, for instance): the card then shows only the roles you give, and a missing role hides its tile. It also works over the discovery: a role set in `entities` wins over the discovered one, the others stay discovered. In the visual editor, the folded **Manual entities (any server)** section has a field per role (volumes and disks are lists you add to; they need Home Assistant 2025.7 or later, older versions show a YAML box); a cleared field is removed from the YAML.

```yaml
type: custom:nas-card
title: Proxmox host
entities:
  cpu: sensor.server_cpu_usage          # usage, %
  ram: sensor.server_ram_usage          # usage, %
  cpu_temp: sensor.server_cpu_temperature
  system_temp: sensor.server_motherboard_temperature
  uptime: sensor.server_uptime          # a duration or a boot timestamp
  status: binary_sensor.server_online   # on / a healthy word = fine
  fans:
    - sensor.server_cpu_fan             # rpm sensors, in order
    - sensor.server_system_fan
  volumes:
    - name: Tank
      state: sensor.tank_pool_state          # ONLINE, DEGRADED, FAULTED…
      task: binary_sensor.tank_pool_scrub    # on = scrub or resilver in progress
      used_percent: sensor.tank_pool_used_percent
      free: sensor.tank_pool_free            # size sensors, with their unit
      total: sensor.tank_pool_total
  disks:
    - name: Disk A
      model: Example SSD
      temperature: sensor.disk_a_temperature
      status: sensor.disk_a_health
      power_on_hours: sensor.disk_a_power_on_hours
      size: sensor.disk_a_size
```

| Role | Entity |
|---|---|
| `cpu`, `ram` | CPU and RAM usage, in % |
| `ram_used`, `ram_total` | RAM sizes, completing the RAM label |
| `cpu_temp`, `system_temp` | CPU and motherboard temperatures (the gauge shows the CPU one, else the motherboard one) |
| `uptime` | A duration sensor or a boot timestamp sensor |
| `status` | The server status: a healthy word (`ok`, `normal`, `online`…) or `on` is fine, anything else is a problem |
| `lan_down`, `lan_up` | Download and upload rates |
| `reboot`, `shutdown` | `button` entities of the power buttons |
| `fans` | A list of rpm sensors |
| `volumes` | A list: `name` (a text), `state` (an entity whose state is a health word), `task` (a binary sensor, on while a background task such as a scrub runs), `used_percent`, `used`, `total` and `free` (sizes and percentage) |
| `disks` | A list: `name`, `model` (texts), `temperature`, `status`, `problem` (a binary sensor, on = problem), `power_on_hours`, `size` |

`volumes` replaces all the discovered volumes (and their RAID state), `disks` all the discovered disks, and `fans` all the discovered fans. Unknown keys and values that are not entity ids are ignored; an entity that is unavailable shows as unavailable, like a discovered one.

The volume `state` takes the colours of the RAID chip: `ONLINE` (also `normal`, `healthy`, `ok`) is green; `DEGRADED`, `FAULTED`, `UNAVAIL`, `SUSPENDED`, `REMOVED` or `OFFLINE` is red; `scrub`, `resilver`, `rebuild` or any other word is orange, and so is a healthy volume while its `task` sensor is on.

### Optional Wake-on-LAN (restart button becomes a wake button when offline)

Wake-on-LAN is **off by default** for new cards. In the **visual card editor**, turn on
**Enable Wake-on-LAN** to reveal a **Wake-on-LAN target** dropdown. It lists available
Home Assistant Wake on LAN buttons, legacy Wake on LAN switches, FRITZ!Box Tools wake buttons
and UGREEN wake-up buttons that Home Assistant has already created.

- **Choose a target**: the card calls `button.press` on a selected WOL button or
  `switch.turn_on` on a selected WOL switch (never `turn_off`).
  **No MAC address is needed** when a target entity is selected.
- **Automatic**: leaving the dropdown on **Automatic** allows UGREEN's built-in wake button,
  an available HA Wake on LAN button or FRITZ!Box Tools button with a MAC matching `wake_mac`,
  or a legacy Wake on LAN switch matched by MAC. If no entity is available, an existing
  `wake_on_lan.send_magic_packet` action can be used with `wake_mac`.
- **No new integration required** when an existing FRITZ!Box Tools wake button works.
  FRITZ!Box Tools wake buttons for network devices are disabled by default; enable the correct
  entity under the NAS device in Home Assistant.
- **Opt-out**: `show_wake: false` disables wake-up even if a MAC address or target is configured.
  Existing cards configured with `wake_mac` or `wake_entity` before the opt-in feature stay
  enabled unless explicitly disabled, to preserve their previous behaviour.

The card itself does not create a Wake on LAN integration, a target entity or a Ping sensor;
browsers cannot send raw UDP wake packets. The NAS must support Wake-on-LAN.

**Power-state detection**: an explicitly configured `online_entity` is used if available;
otherwise the card searches for an existing Ping (ICMP) binary sensor matching the NAS name,
hostname or IP address. If no matching Ping sensor is available, NAS telemetry is used.
An unavailable NAS integration can be mistaken for a powered-off NAS; a Ping sensor improves
reliability.

The Tailscale **Connected to control** sensor tracks the connection to Tailscale's
control service. The NAS can still be reachable on the LAN when it is off. When
Home Assistant identifies this sensor in the registry, the card ignores it as an
`online_entity` and uses the same Ping and telemetry fallback as above. Choose a
local Ping sensor for an explicit override. Wake targets and packet delivery are unchanged.

Example, choosing a target already provided by the Home Assistant Wake on LAN integration:
```yaml
type: custom:nas-card
nas: Demo_NAS
language: de
show_wake: true
wake_entity: button.demo_nas_wake_on_lan   # Replace with your actual entity ID
```

Example, using an existing FRITZ!Box Tools or other WOL button automatically by MAC:
```yaml
type: custom:nas-card
nas: Demo_NAS
language: de
show_wake: true
wake_mac: "02:AA:BB:CC:DD:EE"
```

The same options work in `custom:nas-mini-card` (in its zoomed view).
If wake-up is disabled or no usable target is found, the normal restart control remains
unchanged while online and is disabled while offline.

### Unraid plugins and containers

Open **Information** and expand the tile after Unraid: the update entities of the plugins ([Unraid Management Agent](https://github.com/ruaan-deysel/ha-unraid-management-agent)) and of the Docker containers (both Unraid integrations), the updates first. With the agent, the containers need its **container update checks** option, off by default. A container shows no version: the integrations only give a tag or an image digest. As for Synology below, `show_packages: false` hides the tile and the card never installs anything.

### UPS (`ups`)

Shows the UPS that powers the NAS, from the [Network UPS Tools (NUT)](https://www.home-assistant.io/integrations/nut/) integration of Home Assistant: its state, its battery, its load and the runtime left. Pick it in the visual editor, or write one of its entities:

```yaml
type: custom:nas-card
ups: sensor.ups_load
```

- The runtime and the power (W) are entities the integration leaves disabled: enable them to see them.
- On its battery, the card says for how long. The mini card names the UPS only when something is wrong: on battery, battery low or to replace, overloaded, off.
- The card only reads the UPS: it never starts a test nor turns an outlet off.
- A UPS of another integration is written role by role. Its state is then shown as it is, without a colour unless it uses NUT's words (`OL`, `OB`, `LB`…):

```yaml
ups:
  status: sensor.my_ups_state
  charge: sensor.my_ups_battery
  load: sensor.my_ups_load
  runtime: sensor.my_ups_runtime
  power: sensor.my_ups_power
```

### Synology package updates

Open **Information** and expand **Packages** after DSM. The mini card shows this section in its expanded view. The tile is hidden when no package entities are available. Enable the package update entities for the selected NAS in the Synology DSM integration if needed. The list opens the standard Home Assistant details for each entity. The card never installs packages.

**DSM** counts packages checked through the native integration, including third-party packages. It does not identify their publisher. An update of a package never sets the OS update indicator. A skipped version, an update in progress and an unknown version have separate labels. Unavailable entities are omitted. The tile reflects the states Home Assistant has received, which can lag behind the NAS.

**Community** is optional. [Home Assistant may lack the latest version for third-party packages](https://www.home-assistant.io/integrations/synology_dsm/#package-updates). If you have a compatible catalog, select a sensor in the editor or use the following configuration.

```yaml
type: custom:nas-card
nas: Example
show_packages: true
community_packages_entity: sensor.nas_community_catalog
```

[Example Home Assistant configuration](examples/synology-community.yaml) fetches a public JSON feed on startup and hourly. Replace the placeholder URL with a trusted source that returns a `packages` array with string fields `package`, `version`, `dsm_min_ver` and optional `dsm_max_ver`. Adapt the template for other formats. Set `links` to the exact package IDs and matching Home Assistant update entities for this NAS. The HTTP request contains no inventory. The optional [DSM inventory helper](examples/synology-inventory.sh) prints package IDs, display names, versions and maintainers locally using `sh synology-inventory.sh`. No DSM script, extra login or external request is required for the native view.

Any sensor with the following attributes can supply the same data. The timestamp must be the actual successful fetch time in ISO 8601 format.

```yaml
checked_at: "<ISO 8601 time>"
packages:
  - entity_id: update.example_package
    version: "1.10-2"
    minimum: "7.1"
    maximum: "7.2.2"
```

Only an exact entity on the selected NAS with a missing native version can use the fallback. The card rejects missing, future or stale timestamps (three hours or more), ambiguous matches and unsupported version formats. It compares numeric components and checks inclusive DSM bounds against the installed DSM version. **Check in DSM** flags a newer catalog candidate. Confirm architecture, dependencies and availability in Package Center. The card cannot check these from a catalog version alone.

### Arc Loader and Arc Control

On a machine where DSM is started by [Arc](https://github.com/AuxXxilium/arc), the **Information** section can tell whether the loader and its DSM package, [Arc Control](https://github.com/AuxXxilium/arc-control), are up to date. Home Assistant does not know these versions: a small script, scheduled in DSM, sends them to a sensor.

```yaml
type: custom:nas-card
nas: Example
arc:
  entity: sensor.diskstation_arc
  control: update.diskstation_arc_control # optional, its package update entity in Synology DSM
```

Each name opens the release notes. A newer version published on GitHub is only *Check in DSM*: whether it suits the machine is told there. A reading three hours old or more no longer counts. [Setting it up](examples/arc/README.md): the sensor, the script and its schedule.

## Screenshots

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/ugreen.svg" alt="" width="24"> UGREEN

While the NAS is running, the card animates: the cooling fans spin at their live speed. It settles to a still card when they stop (and honours `prefers-reduced-motion`).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/fans.gif" alt="cooling fans animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/fans-dark.gif" alt="cooling fans animation, dark theme" width="400"> |

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card.png" alt="card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-dark.png" alt="card dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card.png" alt="mini card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-dark.png" alt="mini card dark" width="400"> |

Mini card zoomed in with its detail button (top right, click it again or anywhere outside the card to go back):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-zoom.png" alt="mini card zoomed in" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card zoomed in dark" width="400"> |

Drawn UGREEN models (aluminium DXP series, white DH series, flat all-flash DXP480T):

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/models-ugreen.svg" alt="UGREEN NAS pictures" width="760"></p>

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/synology.png" alt="" width="24"> Synology

DS923+ set up with Synology DSM: the volume and the drives come from the NAS child devices, the pill shows the security status.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology.png" alt="card synology" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-dark.png" alt="card synology dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-synology.png" alt="mini card synology" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-synology-dark.png" alt="mini card synology dark" width="400"> |

The Information section unfolded (local address, health, uptime, DSM version and update), and the drive health chips:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-info.png" alt="card synology information section" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-info-dark.png" alt="card synology information section dark" width="400"> |

[Arc Loader and Arc Control](#arc-loader-and-arc-control) under the Information section, a newer loader published:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-arc.png" alt="card synology with Arc" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-arc-dark.png" alt="card synology with Arc dark" width="400"> |

The package updates unfolded under the Information section, one of them from the optional community catalog:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-packages.png" alt="card synology package updates" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-synology-packages-dark.png" alt="card synology package updates dark" width="400"> |

The UPS of the NAS, on its battery:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-ups.png" alt="card with the UPS on battery" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-ups-dark.png" alt="card with the UPS on battery, dark" width="400"> |

Drawn Synology models (black DS towers, RS rackmounts):

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/models-synology.svg" alt="Synology NAS pictures" width="760"></p>

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/qnap.png" alt="" width="24"> QNAP

TS-464 set up with QNAP, with the drive temperatures and the volume used space enabled:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-qnap.png" alt="card qnap" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-qnap-dark.png" alt="card qnap dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-qnap.png" alt="mini card qnap" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-qnap-dark.png" alt="mini card qnap dark" width="400"> |

Drawn QNAP models (graphite towers with the copper strip, rackmounts for the models ending in U):

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/models-qnap.svg" alt="QNAP NAS pictures" width="760"></p>

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/asustor.svg" alt="" width="24"> ASUSTOR

AS5304T set up with ha-asustor, with two fans and two network interfaces:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-asustor.png" alt="card asustor" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-asustor-dark.png" alt="card asustor dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-asustor.png" alt="mini card asustor" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-asustor-dark.png" alt="mini card asustor dark" width="400"> |

Drawn ASUSTOR models, all the 83 of the manufacturer's resource page, one drawing per product family after its product photos: Drivestor (closed front with a diamond texture, orange mark), Drivestor Pro and Nimbustor (glossy black front with one tray per disk, red lines), Lockerstor and the AS50…AS70 ranges (control strip with teal and blue lines, a display from 4 bays, vertical trays, two columns of horizontal trays from 8 bays), rackmounts (a row of bays for 1U, a grid of four columns above) and the flat Flashstor (a thin slab for the FS6712X). The bay count is the last two digits of the model number (AS5304T → 4, AS6708T → 8, FS6712X → 12), or the last digit of an older three-digit one (AS-604RS → 4). Older AS-… models have no photo and use the tray drawing:

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/models-asustor.svg" alt="ASUSTOR NAS pictures" width="760"></p>

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/truenas.svg" alt="" width="24"> TrueNAS

A server read by TrueNAS Link, with two pools, one of them being scrubbed:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-truenas.png" alt="card truenas" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-truenas-dark.png" alt="card truenas dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-truenas.png" alt="mini card truenas" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-truenas-dark.png" alt="mini card truenas dark" width="400"> |

### <img src="https://raw.githubusercontent.com/juju35/ha-snmp-device/main/custom_components/snmp_device/brand/icon.png" alt="" width="24"> SNMP Device

A DS923+ read over SNMP:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-snmp.png" alt="card snmp" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-snmp-dark.png" alt="card snmp dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-snmp.png" alt="mini card snmp" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-snmp-dark.png" alt="mini card snmp dark" width="400"> |

### <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/images/unraid.svg" alt="" width="24"> Unraid

An Unraid server set up with the Unraid integration: the array, two data disks, the parity disk and a cache pool (the Unraid Management Agent integration gives the same card, with fans and the reboot and shutdown buttons):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid.png" alt="card unraid" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid-dark.png" alt="card unraid dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-unraid.png" alt="mini card unraid" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/mini-card-unraid-dark.png" alt="mini card unraid dark" width="400"> |

The plugin and Docker container updates unfolded under the Information section (Unraid Management Agent):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid-updates.png" alt="card unraid plugin and container updates" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-nas-card/main/screenshots/card-unraid-updates-dark.png" alt="card unraid plugin and container updates dark" width="400"> |

Unraid runs on any hardware: the picture is a home-server tower with Unraid's orange strip; set `image` to a drawn model or a URL to show your own case.

## How it works

### UGREEN NAS

Every entity created by the integration carries a `UGNAS_device_id` attribute. The cards use it to gather the entities of a NAS, then recognize each sensor from the end of its entity id (`cpu_usage`, `pool_1_volume_1_used_size_raw`, `pool_2_disk_1_temperature`…). Entity ids de-duplicated by Home Assistant (for example `sensor.ugreen_nas_cpu_usage_2`) are supported, and so are renamed devices. Volume sizes are read from the `*_raw` sensors (bytes) so that the used space is exact whatever the unit chosen by the integration.

The UGOS version is read from `nas_ugos_version` or, for a NAS adopted with integration v2026.10.1 or later (where the sensor became « UGOS Version »), from `ugos_version`. The **Update Available** sensor (v2026.10.1 and later) shows an « Update available » chip with the new UGOS version while it is `True`. The **Power Action: Reboot** button (`power_action_reboot`, v2026.05.1 and later) adds the reboot button at the end of the system facts, with the same confirmation popup as on Synology; buttons carry no `UGNAS_device_id`, so the cards pick the one on the NAS's device, or the one named after its entity prefix. The **Power Action: Shutdown** button (`power_action_shutdown`) adds a shutdown button beside it, found the same way (`show_shutdown: false` hides it); the wake-up button is never used.

### Synology DSM and QNAP

The cards read the Home Assistant entity and device registries instead of entity ids: every entity of these integrations is matched by its `translation_key` (`cpu_total_load`, `memory_real_usage`, `volume_percentage_used`, `disk_temp`, `drive_temp`…) and by the device it belongs to. Entity ids can therefore be in any language or renamed without breaking the cards.

- **Synology DSM**: volumes and disks are child devices of the NAS; their labels and the disk models come from there. The security status binary sensor feeds the status pill (« Normal » / « Warning »), and the uptime comes from the **Last boot** sensor. The DSM version is shown under the model. A disk is shown in red when its status or SMART status is not normal, or when its **Exceeded max bad sectors** or **Below min remaining life** binary sensor is on. The DSM **update** entity of the NAS shows an « Update available » chip with the new version while it is on, the **Reboot** button (found by its `restart` device class) adds a reboot button at the end of the system facts, and the **Shutdown** button (`mdi:power`, no device class) a shutdown button beside it (`show_shutdown: false` hides it): each asks for a confirmation at the top of the card before pressing it.
- **QNAP**: everything sits on one device; volumes and drives are told apart by the identifier the integration inserts in the entity names (for example `DataVol1` or `0:1`). The first network interface feeds the network tiles, and the firmware is shown as QTS or QuTS hero.
- Some useful sensors are disabled by default by these integrations — on QNAP, drive temperatures, SMART statuses, memory sizes, network rates and volume used space; on Synology, total volume sizes; on ASUSTOR, the total and used volume sizes (deduced from the free space and the used percentage when disabled) and the disk sizes. Enable them in **Settings → Devices & services → Entities** to fill the matching sections of the card (missing sizes are completed from the used percentage when possible).
- Fans are not reported by these integrations: the fans section only shows on UGREEN and ASUSTOR NAS, and on Unraid and Glances servers that report them.

### ASUSTOR

The [ha-asustor](https://github.com/aubierr/ha-asustor) integration (SNMP) is discovered like Synology DSM: the NAS is the root device, and its volumes, disks and network interfaces are child devices. CPU, RAM, CPU and system temperatures, uptime (converted from the unit Home Assistant displays, days by default), CPU model, fans, the ADM update chip (« ADM x.y » under the name), a volume's RAID level, status (the RAID chip) and filesystem, and each disk's temperature, status, SMART health, size and model. The first network interface feeds the network tiles. Total and used volume sizes are disabled by default in the integration: they are deduced from the free space and the used percentage. No server status and no reboot button (the integration has none). The model pictures (AS…, FS…, rackmounts for AS…R…) are drawings.

### OpenMediaVault

Select the server by its Home Assistant device name in either card. For `omv`, the card groups disks by configuration entry and shows their usage under **Volumes**. A disk needs no parent link. Reachability, updates and power buttons appear when the integration exposes them.

For `openmediavault`, select the System device. Each percentage sensor on its Filesystem device represents one volume.

### TrueNAS

A server of [TrueNAS Link](https://github.com/anto294/homeassistant-truenas). Its device is called *System*: rename it in Home Assistant to give the card its name, or set `title`. With several servers, pick the one to show with `nas`.

- **Volumes**: one per pool, with its ZFS state as the RAID chip: healthy, checking (a scrub), rebuilding (a resilver), degraded or failed. The boot pool is left out: its problems are among the critical alerts.
- **Disks**: their temperature, model and size. TrueNAS Link gives no SMART status.
- The status pill follows **Critical alerts** of TrueNAS.
- **RAM** includes the ZFS cache (ARC), as TrueNAS Link reports it: a high value is normal. Raise its [thresholds](#thresholds) if it stays orange.
- **Information** groups the updates of the **Apps**; the update of TrueNAS itself is the chip of the header.
- The network tiles follow the first physical interface (`bond0`, `eth0`, `enp3s0`…).
- No reboot nor shutdown button: TrueNAS Link offers these as actions, not as buttons.

The names of the pools, disks and interfaces are read from the entity names: renaming these entities changes them in the card.

### SNMP Device

A device of [SNMP Device](https://github.com/juju35/ha-snmp-device) is shown when it is a NAS (Synology, QNAP, UGREEN or ASUSTOR by its maker or its model) or a Linux server with its CPU or its memory; a switch, an access point or a UPS is not. They are listed last, so a card without `nas` shows a NAS of another integration first.

- SNMP Device reads neither the volumes nor each disk: **Volumes** is not shown, and **Disks** only has the temperature of the hottest one.
- The status pill is the system status of a Synology, else whether the machine answers.
- The network tiles follow the first physical interface (`bond0`, `eth0`, `enp3s0`…) whose rate sensors are enabled.

### Glances

Each server of the Glances integration is one device, named after its address: rename it in Home Assistant to give the card a better name, or set `title`. Glances runs on any machine, so its servers are listed last, and a card without `nas` shows a NAS of another integration first.

- **Volumes**: one per file system Glances sees. The system's own mounts (`/boot`, `/etc`, `/usr`, `/var`…) are left out. In a container, Glances only sees what is mounted into it: mount the storage to have it shown.
- **Temperatures**: the CPU package (else a core), then the board. Drive temperatures (`sda`, an NVMe drive's *Composite*…) show under **Disks**.
- **Network**: the first physical interface (`eth0`, `enp1s0`…); container, bridge and VPN interfaces are ignored.

The names of the file systems, sensors and interfaces are read from the entity names: renaming these entities can hide them from the card. A server the discovery does not read well can be mapped by hand with [`entities`](#manual-entities-entities).

### Unraid

Both Unraid integrations keep the server on one device, read through the registries like QNAP (by `translation_key`): CPU and RAM usage, CPU and motherboard temperatures, the boot time (uptime), and the first network interface for the network tiles. The **array** is shown as a volume, its used and total space read from the attributes of its usage sensor. Each disk (parity, data disks, pools such as cache, in that order) gathers its temperature, its health and its size: the Unraid integration's **Disk … health** binary sensor turns a disk red when on; the agent's SMART health word when it is not « PASSED ». Disks are told apart by the agent's `disk_name` attribute, or by the disk name in the entity names. The status pill is « Normal » while the array is started (Unraid) or the system is online (agent), and shows the state otherwise (« Stopped », « Array stopped »…). With the agent, its fans, the **Unraid OS** update and the **Reboot System** / **Shutdown System** buttons are used too; the entities of its Docker, VMs and controller devices are left out. Disk temperatures are disabled by default in the Unraid integration: enable them to fill the disk tiles.

### NAS pictures

The picture is drawn from the model reported by the integration, so a renamed NAS keeps the right picture: UGREEN DXP towers (aluminium) and DH towers (white) by bay count, the flat all-flash DXP480T; Synology DS towers with the bay count of their family (DS723+ has 2 bays, DS923+ 4, DS1522+ 5, DS1821+ 8…) and RS rackmounts; QNAP towers with the bay count of their name (TS-464 → 4) and rackmounts for the models ending in U (TS-873AeU, TS-1264U-RP). ASUSTOR towers (AS…, FS…) with the bay count of their number (AS5304T → 4) and rackmounts for AS…R… models. Use the `image` option to pick another one or your own.

### Units

Sizes and rates follow Home Assistant's units: `kB`, `MB`, `GB` and `TB` (and `kB/s`, `MB/s`…) are decimal (powers of 1000), `KiB`, `MiB`, `GiB` and `TiB` (and `KiB/s`, `MiB/s`…) are binary (powers of 1024), whatever unit you choose for a sensor in Home Assistant. The cards display sizes in binary units like the other ha-* cards (`KiB`, `MiB`, `GiB`, `TiB`: 2 decimals under 10, 1 under 100, none above), so a volume reported as `6.62 TB` reads `6.02 TiB`; rates stay decimal (`kB/s`, `MB/s`).

### Thresholds

Default levels, changed with the `thresholds` option (or the **Alert thresholds** section of the visual editor):

| Value | Key | Orange (`warning`) | Red (`critical`) |
|---|---|---|---|
| CPU usage | `cpu` | 70 % | 90 % |
| RAM usage | `ram` | 80 % | 95 % |
| CPU / system temperature | `temperature` | 75 °C | 90 °C |
| Disk temperature | `disk_temperature` | 60 °C | 70 °C |
| Volume usage | `volume` | 80 % | 90 % |

```yaml
thresholds:
  temperature:
    warning: 70
  disk_temperature:
    warning: 50
    critical: 60
```

Temperatures are shown in the unit of their sensor, which follows your Home Assistant unit system (°C, °F or K); the temperature thresholds are in °C and apply to the converted value, so 124 °F (51 °C) stays green.

### Narrow cards

The full card fits down to 9 columns of a sections view (about 234 px on a phone), the mini card down to 6 columns (about 156 px on a phone). On narrow cards, the NAS picture is hidden (the illustrated header keeps its wall without the scene below about 300 px; the classic header hides the picture below about 340 px on the full card, 220 px on the mini card) so that the name keeps its room, the volume details move under their bar and the mini card drops the uptime from its footer, then puts its upload rate under the download rate. Below about 200 px, the status pill shrinks to its colored dot (its text stays in its tooltip) and the mini card rows keep their icon, bar and value (the label stays in their tooltip). In a container sized by its content (a grid `auto` column, an inline-block wrapper), the cards take a width of 400 px instead of collapsing.

## Development

```bash
npm install
npm run build              # bundles src/nas-card.js into dist/nas-card.js
npm run check              # builds and checks the card (run in CI)
node scripts/models-svg.mjs  # renders the drawn model galleries of the README into images/models-*.svg
npm run screenshots        # renders the cards with mock data (scripts/mock-states.mjs) into screenshots/ (and fans.gif / fans-dark.gif, needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from.

### Releasing

1. Bump `version` in `package.json`
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-nas-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `nas-card.js`

## Translations

The cards auto-detect the language from your Home Assistant settings. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |
| 日本語 | `ja` |

Contributions for additional languages are welcome!

## Credits

UGREEN and its logo are trademarks of UGREEN Group; Synology, DSM and the Synology logo are trademarks of Synology Inc.; QNAP, QTS, QuTS hero and the QNAP logo are trademarks of QNAP Systems, Inc.; ASUSTOR, ADM and the ASUSTOR logo are trademarks of ASUSTOR Inc.; Unraid and the Unraid logo are trademarks of Lime Technology, Inc.; TrueNAS and the TrueNAS logo are trademarks of iXsystems, Inc. The NAS pictures are drawings, not product photos. This project is not affiliated with UGREEN, Synology, QNAP, ASUSTOR or Lime Technology.

The Network UPS Tools logo comes from [its website](https://github.com/networkupstools/nut-website). The Arc logo comes from [its repository](https://github.com/AuxXxilium/arc). The OpenMediaVault, TrueNAS and Glances logos come from [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons).

## License

[MIT](https://github.com/juju35/ha-nas-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
