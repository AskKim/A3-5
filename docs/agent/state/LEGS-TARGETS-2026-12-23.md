SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — E-Legs certificate file input width and 44 px targets (LEGS-TARGETS-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `LEGS-TARGETS-1`, findings 7 and 8 from `LEGS-WALK-2026-12-23.md` only.
**Base:** fresh `AskKim/A3-5` `origin/main` `b47f76a00` (fetched before building). No other finding changed. No gate, cap, ceiling, budget, wording, prompt, `AGENTS.md` or `AskKim/Pedigree` change.
**Code:** `src/components/ELegsScreen.tsx` — certificate photos `<input type="file">` and the pending certificate `Remove` button only.
**Build walked:** `npm run build:audit` on `b47f76a00` plus this fix (base `/`; entry `assets/index-coTmXtKy.js`, `builtAt` `2026-12-23T16:43:50.524Z`, commit `b47f76a0`, `appVersion` `0.1.0-alpha.4`, `dev: false`; PWA precache 153 entries / 6467.39 KiB). The audit build is used because the keeper build omits the hidden `e-legs` chunk; the browser-local override `pedigree.dev.moduleStatusOverrides.v1 = {"admin":"active","e-legs":"active"}` turned `e-legs` on and changed no source.
**Browser:** Playwright headless Chromium 159.0.8154.6 (`chromium_headless_shell-1255`) at `390 × 844` (mobile, touch, DPR 2, `(pointer: coarse)` true) and `1280 × 900` (DPR 1, `(pointer: fine)` true), loopback static server `127.0.0.1:3006` serving a copy of `dist/`. The chat cloud preview host answered `Sign-in required — This page requires an authorized link`, so the walk used local headless Chromium as other 2026-12-22/23 walks did. Rabbit sample workspace (293 animals), Herd → `E-Legs` door, row `Copper Creek Firestorm`, `Add certificate` pressed, one PNG uploaded.
**Screenshots (4 PNG):** `docs/agent/state/legs-targets-2026-12-23/390-addcert.png`, `390-pending.png`, `1280-addcert.png`, `1280-pending.png`.

## PART 1 — FOR HUMANS

### What changed

- The certificate photos file input now fills the panel width on a phone and stays inside its card, and it has a 44 px minimum height on every pointer type.
- The pending certificate `Remove` button now has a 44 × 44 px hit area on every pointer type. The label stays `Remove` and the text size stays the same.
- The judge / certificate split, the panel look at 1280, all wording and every other screen are unchanged.

### Before and after — measured boxes

| Control | Width | Before (`LEGS-WALK-2026-12-23.md`) | After (this walk) |
| --- | --- | --- | --- |
| `Certificate photos` file input | 390 × 844 | **399 × 44** at x 29, right 428 (50 px past panel right 378, 38 px past the 390 viewport) | **332 × 44** at x 29, right 361 — inside panel right 378 and viewport 390 |
| `Certificate photos` file input | 1280 × 900 | **299 × 16** | **306 × 44** at x 41, right 347 — inside panel right 1256 |
| Pending `Remove` button | 390 × 844 | 44 × 44 (touch floor), 10 px text | **44 × 44** |
| Pending `Remove` button | 1280 × 900 | **39 × 15** (10 px text) | **44 × 44** |

- `document.documentElement.scrollWidth` is 390 at 390 (no horizontal overflow) and 1280 at 1280.
- Panel box: 366 px wide (12 to 378) at 390; 1232 px wide (24 to 1256) at 1280.
- Console errors: 0 at both widths.

![390 Add certificate panel: file input fits inside the panel](./legs-targets-2026-12-23/390-addcert.png)
![390 pending certificate: Remove is 44 by 44 px](./legs-targets-2026-12-23/390-pending.png)
![1280 Add certificate panel: file input is 306 by 44 px](./legs-targets-2026-12-23/1280-addcert.png)
![1280 pending certificate: Remove is 44 by 44 px](./legs-targets-2026-12-23/1280-pending.png)

## PART 2 — FOR AI / DEVELOPERS

- **Change 1 (`src/components/ELegsScreen.tsx`, file input):** `className="text-xs"` → `className="text-xs block w-full max-w-full min-w-0 sm:w-auto min-h-[44px]"`. `w-full max-w-full min-w-0` fits the input to the panel at 390; `sm:w-auto` keeps the 299 px native width look at 1280; `min-h-[44px]` gives the 44 px height at pointer-fine and touch.
- **Change 2 (`src/components/ELegsScreen.tsx`, pending `Remove`):** added `min-h-[44px] min-w-[44px] inline-flex items-center justify-center` to the existing `text-[10px] text-[var(--workspace-danger)]`. Hit area and centring only; label and text size unchanged.
- **Test:** `src/components/__tests__/eLegsScreen.render.test.tsx` — new case `keeps the certificate file input in its panel and gives the file input and Remove a 44 px hit area`, asserting the file input's fit and height classes and the `Remove` button's `min-h-[44px]` / `min-w-[44px]` classes (jsdom has no layout, so the size contract is checked on the rendered classes as the existing lightbox test does).
- **Red first:** on `HEAD` component with only the test added, `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx -t "44 px hit area"` → 1 failed / 13 skipped (`expected 'text-xs' to contain 'w-full'`). After the component edit: `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx` → 14 passed (14).
- **Typecheck:** `npx tsc --noEmit` exit 0.
- **Gates and budget:** `npm run verify:gates` PASS (53 of 53; `npm run knowledge:write` regenerated the `KNOWLEDGE_BASE.md` test line count from 253,587 to 253,615 lines, and `npm run rules:load` wrote the session receipt); `npm run verify:bundle-budget` PASS in both directions (dev preview 132 entries / 4984 KiB, keeper 124 entries / 4651 KiB; no ceiling or budget file edited); `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` valid; `npm run verify:landing-tree` PASS.
- **Landing:** one commit through the Merge Train (`queue-*` branch pushed with `cloud_git`, landed by the train); commit and merge SHAs in the chat report.
