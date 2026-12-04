<div align="center">
  <img src="platform/mv3/extension/img/icon_512.png" alt="uZero Logo" width="88" height="88" />
  <h1>uZero</h1>
  <p>
    <strong>Precision, low-overhead content blocker for Chromium MV3 &amp; Firefox MV2</strong><br />
    Chrome · Edge · Brave · Firefox
  </p>
  <p>
    <code>Manifest V3 &amp; MV2</code> · <code>100% Local Filtering</code> · <code>Zero Telemetry</code> · <code>Light &amp; Dark Mode</code>
  </p>
</div>

---

An audited, performance-tuned fork of <a href="https://github.com/gorhill/uBlock">uBlock Origin</a> with Declarative Net Request strict-block coalescing, built-in Vietnamese and anti-overlay presets, a minimalist Zinc interface, and zero external tracking.

## Features

- **Hardened Filtering Engine & DNR Coalescing**
  - **Strict-Block Coalescing (`ruleset-manager.js`)**: Prioritizes `requestDomains` rules and batches compatible host regexes (`761` active session regex rules on default presets, safely under Chromium's `1,000` regex rule cap) so `urlhaus-full`, `vie-1`, `annoyances-overlays`, and `ublock-badware` load without dropped domains.
  - **Core Engine Reliability**: Hardened `hntrie`, `static-net-filtering`, `urlskip`, `regex-analyzer`, `jsonpath`, `s14e-serializer` (synced into MV3 builds), `compiled-filters` offscreen cleanup, case-insensitive `popupBlockMode`, and `splitHostname` IPv4/IPv6 + multi-part suffix (`.com.vn`) handling.
  - **Safe Backup, Reporting & Interactive Tools**: Schema-validated `backup-restore` with inline status banners, query-stripped issue report defaults (`[unknown]` guarded), and host-focus `Delete` / `Esc` cleanup across Element Zapper, Picker, and Unpicker.
- **Built-in Vietnamese & Anti-Overlay Presets**
  - **Default Enabled Lists**: Ships with **`ABPVN List`** (`vie-1` / `VIE-1`) and **`EasyList/uBO – Overlay Notices`** (`annoyances-overlays`) enabled out of the box (plus `easylist-newsletters` and `ublock-annoyances` in MV2) alongside `uBlock filters`, `EasyList`, `EasyPrivacy`, `Peter Lowe`, `Badware risks`, and `Malicious URL Blocklist`.
  - **Sensible Protection Defaults**: MV3 defaults to **Optimal** filtering mode with **Popup Blocking** and **Strict Blocking** enabled.
- **Minimalist Zinc UI/UX & Full Rebrand**
  - **3-Zone Popup & Accessible Slider**: `304px` popup layout with `role="radio"`, `aria-checked`, pointer drag, and full keyboard navigation (`ArrowLeft`/`ArrowRight`, `Home`/`End`, `Enter`/`Space`).
  - **FOUC-Free Adaptive Theme & 71 Locales**: Instant Light/Dark CSS theme response with zero flash on load, Lucide-style thin SVG icons, card-based Dashboard with `firstRun` onboarding, and `uZero` / `uZero MV3` branding across all 71 MV3 and 71 MV2 languages.
- **Zero-Bloat & Pure-Node Packaging**
  - Strips `rulesets/debug/` (~50 MB), build `log.txt`, and unused `Metropolis` font assets automatically (`~31.8 MB` clean MV3 package footprint).
  - Pure Node.js Firefox metadata generation (`tools/make-firefox-meta.mjs`, no Python required) and automated GitHub Actions CI (`npm run lint` + `npm test`).

## Build Targets

| Target | Command | Output | Best For |
| --- | --- | --- | --- |
| **Chromium MV3 (Dev)** | `npm run build:mv3` | `dist/build/uBOLite.chromium/` | Local unpacked testing (`declarativeNetRequestFeedback` included for *Matched rules*) |
| **Chromium MV3 (Release)** | `npm run build:mv3:release` | `dist/build/uBOLite.chromium/` | Store-clean MV3 package (`declarativeNetRequestFeedback` omitted) |
| **Edge MV3** | `npm run build:edge` | `dist/build/uBOLite.edge/` | Microsoft Edge Add-ons layout (rulesets relocated to package root) |
| **Firefox MV2** | `npm run build:firefox` | `dist/build/uBlock0.firefox/` | Firefox temporary add-on or AMO packaging (pure Node.js build) |

## Engine Benchmarks

Verified bit-identical filtering output (`0` requests differ, `0` modified requests differ) across upstream's `249,134`-request `dig` benchmark corpus:

| Engine Phase | Before | After | Delta |
| --- | --- | --- | --- |
| **JS Request Matching** | `4314.57 ms` | **`2774.85 ms`** (`11.14 µs/req`) | `-35.7%` |
| **JS Parse / Compile / Load** | `4593.23 ms` | **`3105.06 ms`** | `-32.4%` |
| **WASM Request Matching** | `3213.81 ms` | **`2878.52 ms`** | `-10.4%` |
| **WASM Parse / Compile / Load** | `3948.72 ms` | **`2600.22 ms`** | `-34.1%` |

## Keyboard Controls

| Context | Key | Action |
| --- | --- | --- |
| Popup Slider | `ArrowLeft` / `ArrowRight` | Decrease / increase site filtering mode |
| Popup Slider | `Home` / `End` | Jump to **No filtering** / **Complete** |
| Popup Controls | `Enter` / `Space` | Select mode stop or activate tool button |
| Element Zapper | `Delete` | Remove highlighted element on page |
| Element Zapper | `Esc` | Exit Zapper mode and clean up overlay |

## Development

Requires **Node.js `>= 22`** and **Git** (on Windows, `tools/uzero-cli.mjs` locates Git Bash from Git for Windows automatically).

```bash
git clone --recurse-submodules https://github.com/nguyenvietnhan/uzero.git
cd uzero
npm install
npm run lint              # ESLint across MV2, MV3, tools, tests, and 142 locale JSONs
npm test                  # 17 regression tests
npm run build:mv3         # Chromium/Edge MV3 dev build -> dist/build/uBOLite.chromium/
npm run build:mv3:release # Store-clean MV3 build -> dist/build/uBOLite.chromium/
npm run build:edge        # Edge MV3 build -> dist/build/uBOLite.edge/
npm run refresh:mv3       # Fetch fresh filter lists & rebuild MV3
npm run build:firefox     # Firefox MV2 build -> dist/build/uBlock0.firefox/
npm run refresh:firefox   # Update uAssets & rebuild Firefox MV2
```

## Load Unpacked in Chrome / Edge / Brave

1. Run `npm run refresh:mv3` (or `npm run build:mv3` / `npm run build:mv3:release` / `npm run build:edge`).
2. Open `edge://extensions` (or `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `dist/build/uBOLite.chromium` (or `dist/build/uBOLite.edge`).

## Load Temporary Add-on in Firefox

1. Run `npm run refresh:firefox` (or `npm run build:firefox`).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/build/uBlock0.firefox/manifest.json`.

## License & Upstream Attribution

**uZero** is a derivative work of **[uBlock Origin](https://github.com/gorhill/uBlock)**, created by **Raymond Hill** (`gorhill`) and contributors, licensed under the **GNU General Public License v3.0 (GPLv3)** — see [LICENSE.txt](LICENSE.txt).
