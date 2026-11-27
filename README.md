<p align="center">
  <img src="src/img/ublock.svg" alt="uZero" width="64" height="64" />
</p>

<h1 align="center">uZero</h1>

<p align="center">
  An audited, optimized, and precision-styled fork of <a href="https://github.com/gorhill/uBlock">uBlock Origin</a> for <strong>Chromium MV3</strong> (Edge, Chrome, Brave) and <strong>Firefox MV2</strong> — 100% local filtering with zero telemetry, zero bloat, and a minimalist Zinc UI harmonized with <a href="https://github.com/nguyenvietnhan/veloshot">VeloShot</a>.
</p>

---

## Highlights

- **Deep Codebase Audit & Reliability Fixes (60 Verified Fixes)**
  - Hardened the core filtering engine (`hntrie`, `static-net-filtering`, `urlskip`, `regex-analyzer`, `jsonpath`, `s14e-serializer`, `lz4`), MV2 background/content runtime, MV3 DNR ruleset & scripting managers, and built-in scriptlets.
  - Fixed case-insensitive popup URL token matching in MV3 (`prevent-popup.js`), stale `css.specific.*` storage cleanup races, developer-mode RAM cache release, and resolved all 159 upstream ESLint errors (`npm run lint` passes with 0 errors and 0 warnings).
- **Benchmark-Verified Engine Speedups (0 Diffs Across 249,134 Requests)**
  - **JS Request Matching:** `4314.57 ms` → **`2774.85 ms`** (`-35.7%`, `11.14 µs/req`)
  - **JS Parse / Compile / Load:** `4593.23 ms` → **`3105.06 ms`** (`-32.4%`)
  - **WASM Request Matching:** `3213.81 ms` → **`2878.52 ms`** (`-10.4%`)
  - **WASM Parse / Compile / Load:** `3948.72 ms` → **`2600.22 ms`** (`-34.1%`)
  - Verified bit-identical filtering output (`0 requests differ`, `0 modified requests differ`) on upstream's 249,134-request `dig` benchmark corpus, backed by a dedicated regression suite (`npm test`).
- **Vietnamese + Anti-Overlay Preset Built In**
  - Ships with **`ABPVN List` (`vie-1`)** and **`EasyList/uBO – Overlay Notices` (`annoyances-overlays`)** enabled by default alongside `uBlock filters`, `EasyList`, `EasyPrivacy`, `Peter Lowe`, `Badware risks`, and `Malicious URL Blocklist`.
  - MV3 defaults to **Optimal** filtering mode with **Popup Blocking** and **Strict Blocking** enabled out of the box.
- **Minimalist Zinc UI/UX (MV3 & MV2)**
  - Redesigned popup (`304px` 3-zone layout with 4-step segmented filtering control), Lucide-style thin-stroke `24×24` icons, light/dark Zinc precision theme, and a glitch-free card-based Dashboard (`scrollbar-gutter: stable`, zero-shift tabs, no pane flash on load).
- **Zero-Bloat & Zero-Residue Packaging**
  - Automatically strips unused `rulesets/debug/` (~50 MB) and build `log.txt` from unpacked MV3 builds (`~31.8 MB` clean footprint) and cleans up temporary build directories on exit.
  - Zero telemetry, zero external servers, zero `IndexedDB`/`localStorage` bloat in MV3; all settings stay strictly inside browser-sandboxed extension storage and are completely removed on uninstall.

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
npm run lint           # ESLint across MV2, MV3, and JSON (0 errors)
npm test               # Regression test suite (13 tests)

# Build Chromium / Edge MV3 (fast, uses local filter cache)
npm run build:mv3      # -> dist/build/uBOLite.chromium/

# Refresh MV3 filter lists from upstream (uAssets, EasyList, ABPVN, etc.) and rebuild
npm run refresh:mv3    # -> dist/build/uBOLite.chromium/

# Build / refresh Firefox MV2
npm run build:firefox  # -> dist/build/uBlock0.firefox/
npm run refresh:firefox
```

---

## Installation (Load Unpacked)

### Microsoft Edge / Chrome / Brave (`uZero MV3`)

1. Run `npm run refresh:mv3` (or `npm run build:mv3`).
2. Open `edge://extensions` (or `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `dist/build/uBOLite.chromium`.
5. To update built-in MV3 filter lists later, run `npm run refresh:mv3` and click **Reload** on the extension card.

### Firefox (`uZero` MV2)

1. Run `npm run refresh:firefox` (or `npm run build:firefox`).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/build/uBlock0.firefox/manifest.json` (or sign via AMO for permanent installation).

---

## License & Upstream Attribution

**uZero** is a derivative work of **[uBlock Origin](https://github.com/gorhill/uBlock)**, created by **Raymond Hill** (`gorhill`) and contributors.

Licensed under the **GNU General Public License v3.0 (GPLv3)** — see [LICENSE.txt](LICENSE.txt) for full terms.
