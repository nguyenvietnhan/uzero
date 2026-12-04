# uZero MV3

**uZero MV3** is a streamlined Manifest V3 content blocker forked from [uBlock Origin Lite](https://github.com/gorhill/uBlock), with Vietnamese filter list presets (`vie-1` / ABPVN), overlay blocking (`annoyances-overlays`), DNR strict-block coalescing, and a minimalist Zinc UI.

## Build from source

Requires **Node.js `>= 22`** and **Git** (on Windows, Git Bash from Git for Windows is detected automatically).

```bash
# Local unpacked Chromium / Edge MV3 build (includes declarativeNetRequestFeedback for Matched Rules)
npm run build:mv3

# Store / release Chromium MV3 build (omits declarativeNetRequestFeedback)
npm run build:mv3:release

# Microsoft Edge MV3 package (rulesets relocated to package root)
npm run build:edge

# Refresh upstream filter lists and rebuild
npm run refresh:mv3
```

The build output is written to `dist/build/uBOLite.chromium` (or `dist/build/uBOLite.edge`), which can be loaded via `chrome://extensions` or `edge://extensions` with **Developer mode** enabled.

## Source & License

- Repository: https://github.com/nguyenvietnhan/uzero
- Upstream origin: https://github.com/gorhill/uBlock
- License: **GPLv3** — see `LICENSE.txt`
