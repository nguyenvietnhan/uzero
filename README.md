<p align="center">
  <img src="platform/mv3/extension/img/icon_512.png" alt="uZero" width="96" height="96" />
</p>

<h1 align="center">uZero</h1>

<p align="center">
  An audited, optimized, and precision-styled fork of <a href="https://github.com/gorhill/uBlock">uBlock Origin</a> for <strong>Chromium MV3</strong> (Edge, Chrome, Brave) and <strong>Firefox MV2</strong> — 100% local filtering with zero telemetry, zero bloat, and a minimalist Zinc UI harmonized with <a href="https://github.com/nguyenvietnhan/veloshot">VeloShot</a>.
</p>

---

## Highlights

- **Comprehensive Product Audit & Hardening (MV3 + MV2)**
  - **DNR Strict-Block Coalescing (`ruleset-manager.js`):** Prioritizes domain-list rules (`^https?://.*` + `requestDomains`) and coalesces compatible host regexes (`761` session regex rules on default presets, safely under Chromium's `1,000` cap with zero dropped strict-block domains from `urlhaus-full`, `vie-1`, `annoyances-overlays`, and `ublock-badware`).
  - **Engine, Reliability & Security Fixes:** Hardened `hntrie`, `static-net-filtering`, `urlskip`, `regex-analyzer`, `jsonpath`, `s14e-serializer` (synced into MV3 builds), schema-validated `backup-restore`, `compiled-filters` offscreen lifecycle/cleanup, query-stripped issue reports, case-insensitive `popupBlockMode`, `splitHostname` IPv4/IPv6 + multi-part TLD (`.com.vn`) support, and Zapper/Picker/Unpicker host-focus cleanup.
  - **Verified Lint & Test Coverage:** `npm run lint` passes with `0` errors/warnings across MV2, MV3, CLI, tests, and JSONs, backed by **17** regression tests (`npm test`) and GitHub Actions CI.
- **Benchmark-Verified Engine Speedups (0 Diffs Across 249,134 Requests)**
  - **JS Request Matching:** `4314.57 ms` → **`2774.85 ms`** (`-35.7%`, `11.14 µs/req`)
  - **JS Parse / Compile / Load:** `4593.23 ms` → **`3105.06 ms`** (`-32.4%`)
  - **WASM Request Matching:** `3213.81 ms` → **`2878.52 ms`** (`-10.4%`)
  - **WASM Parse / Compile / Load:** `3948.72 ms` → **`2600.22 ms`** (`-34.1%`)
  - Verified bit-identical filtering output (`0 requests differ`, `0 modified requests differ`) on upstream's 249,134-request `dig` benchmark corpus.
- **Vietnamese + Anti-Overlay Preset Built In**
  - Ships with **`ABPVN List` (`vie-1` / `VIE-1`)** and **`EasyList/uBO – Overlay Notices` (`annoyances-overlays`)** (plus `easylist-newsletters` & `ublock-annoyances` in MV2) enabled by default alongside `uBlock filters`, `EasyList`, `EasyPrivacy`, `Peter Lowe`, `Badware risks`, and `Malicious URL Blocklist`.
  - MV3 defaults to **Optimal** filtering mode with **Popup Blocking** and **Strict Blocking** enabled out of the box.
- **Minimalist Zinc UI/UX & Full 71-Locale Rebrand**
  - Redesigned `304px` 3-zone popup with keyboard-accessible (`role="radio"`, arrow keys, pointer drag) 4-step segmented filtering control, Lucide-style SVG icons, FOUC-free live light/dark Zinc theme, first-run onboarding & inline settings status feedback, and `uZero` / `uZero MV3` branding across all 71 MV3 and 71 MV2 locales.
- **Zero-Bloat Packaging & Pure-Node CLI**
  - Automatically strips unused `rulesets/debug/` (~50 MB) and build `log.txt` from MV3 packages (`~31.8 MB` footprint), removes legacy `Metropolis` font assets, and builds Firefox MV2 metadata purely in Node.js (`tools/make-firefox-meta.mjs`, no Python required).

---

## Requirements

- **Node.js** `>= 22`
- **Git** (on Windows, Git for Windows provides Git Bash — `tools/uzero-cli.mjs` locates it automatically without needing WSL)

---

## Development & Build Commands

```bash
git clone --recurse-submodules https://github.com/nguyenvietnhan/uzero.git
cd uzero
npm install

# Quality checks
npm run lint              # ESLint across MV2, MV3, tools, tests, and JSON (0 errors)
npm test                  # Regression test suite (17 tests)

# Build Chromium / Edge MV3 (dev build includes declarativeNetRequestFeedback for Matched Rules)
npm run build:mv3         # -> dist/build/uBOLite.chromium/
npm run build:mv3:release # -> dist/build/uBOLite.chromium/ (store-clean, omits DNR feedback permission)
npm run build:edge        # -> dist/build/uBOLite.edge/ (rulesets relocated to package root)

# Refresh MV3 filter lists from upstream (uAssets, EasyList, ABPVN, etc.) and rebuild
npm run refresh:mv3       # -> dist/build/uBOLite.chromium/

# Build / refresh Firefox MV2 (pure Node.js metadata step, no Python required)
npm run build:firefox     # -> dist/build/uBlock0.firefox/
npm run refresh:firefox
```

---

## Installation (Load Unpacked)

### Microsoft Edge / Chrome / Brave (`uZero MV3`)

1. Run `npm run refresh:mv3` (or `npm run build:mv3` / `npm run build:mv3:release` / `npm run build:edge`).
2. Open `edge://extensions` (or `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `dist/build/uBOLite.chromium` (or `dist/build/uBOLite.edge` for Edge packages).
5. To update built-in MV3 filter lists later, run `npm run refresh:mv3` and click **Reload** on the extension card.

### Firefox (`uZero` MV2)

1. Run `npm run refresh:firefox` (or `npm run build:firefox`).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/build/uBlock0.firefox/manifest.json` (or sign via AMO for permanent installation).

---

## License & Upstream Attribution

**uZero** is a derivative work of **[uBlock Origin](https://github.com/gorhill/uBlock)**, created by **Raymond Hill** (`gorhill`) and contributors.

Licensed under the **GNU General Public License v3.0 (GPLv3)** — see [LICENSE.txt](LICENSE.txt) for full terms.
