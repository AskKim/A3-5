SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 21 follow-up — worst three spacing gaps fixed (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** follow-up fix from the 2026-12-26 shape 21 walk (`docs/agent/findings/SHAPE-21-TAP-TARGETS-CONTRAST-2026-12-26.md`): widen only the worst three spacing gaps under 8 px to at least 8 px, with no control under 44 × 44 px, no text, colour, control, field, module, screen or storage change.

**Base and build stamps:** clean `main` on `AskKim/A3-5` at **`1e4f6e51d`**. Before build: keeper `npm run build` at **`builtAt` `2026-12-26T09:38:59.527Z`**, entry **`assets/index-DPxHY5lk.js`**, `commit` `1e4f6e51`, `dev: false`. After build: keeper `npm run build` at **`builtAt` `2026-12-26T09:40:11.021Z`**, entry **`assets/index-CKn4VRQi.js`**, `commit` `1e4f6e51`, `dev: false`. Measured in headless Chromium 159.0.8154.6 with Playwright at **390 × 844, touch on, mobile on**, on a fresh sample Rabbit herd served from `dist/` on port 3023.

## PART 1 — FOR HUMANS

### Before and after (side by side)

| # | Screen and controls | Control sizes | Before | After | Build stamps |
| --- | --- | --- | --- | --- | --- |
| 1 | **Animal profile** — `Edit Weight Check entry from Dec 7, 2026` and `Delete Weight Check entry from Dec 7, 2026` | 48 × 48 px each | **2 px** gap | **8 px** gap | before `assets/index-DPxHY5lk.js` (`builtAt` `2026-12-26T09:38:59.527Z`, `1e4f6e51`); after `assets/index-CKn4VRQi.js` (`builtAt` `2026-12-26T09:40:11.021Z`, `1e4f6e51`) |
| 2 | **Birth Certificate preview** toolbar — `Zoom out preview` / `36%` / `Zoom in preview` | 44 × 48 px, 52 × 48 px, 44 × 48 px | **4 px** and **4 px** gaps | **8 px** and **8 px** gaps | before `assets/index-DPxHY5lk.js` (`builtAt` `2026-12-26T09:38:59.527Z`, `1e4f6e51`); after `assets/index-CKn4VRQi.js` (`builtAt` `2026-12-26T09:40:11.021Z`, `1e4f6e51`) |
| 3 | **Backup and Restore** — sample-data option card and Binder-pages option card | 324 × 148 px each | **4 px** gap | **8 px** gap | before `assets/index-DPxHY5lk.js` (`builtAt` `2026-12-26T09:38:59.527Z`, `1e4f6e51`); after `assets/index-CKn4VRQi.js` (`builtAt` `2026-12-26T09:40:11.021Z`, `1e4f6e51`) |

All three gaps reach at least 8 px. The measured sizes stay above 44 × 44 px: 48 × 48 for the weight-check buttons, 44 × 48 / 52 × 48 / 44 × 48 for the zoom controls, and 324 × 148 for both Backup option cards. The other 18 spaced pairs named by the walk are not changed.

### Checks (after build `assets/index-CKn4VRQi.js`, `builtAt` `2026-12-26T09:40:11.021Z`, `commit` `1e4f6e51`)

- `npx tsc --noEmit` — PASS.
- Tests for the touched screens (8 files: `animalProfileView.render.test.tsx`, `printPreview.controls.render.test.tsx`, `printPreview.render.test.tsx`, `printPreviewFileActions.test.ts`, `printPreviewModalRefusals.render.test.tsx`, `printPreviewModes.render.test.tsx`, `hubBackupPanel.render.test.tsx`, `importExportHubBackupRestore.render.test.tsx`; 211 tests) — PASS.
- `npm run build` — PASS.
- No new test, check, budget, gate, ceiling, workflow, `AGENTS.md`, deploy file or engine pin changed. `npm run verify:live-docs` was not run.

## PART 2 — FOR AI / DEVELOPERS

**Code changes (spacing classes only; 3 files):**

- `src/components/herd/HerdCareJournal.tsx`: the edit/delete care-log action row changed from `gap-0.5` (2 px) to `gap-2` (8 px).
- `src/components/print-preview/PreviewToolbar.tsx`: the inner zoom button group (`Zoom out preview`, the percent button, `Zoom in preview`) changed from `gap-1` (4 px) to `gap-2` (8 px).
- `src/components/hub/HubBackupPanel.tsx`: the `Downloadable Backups` block containing the sample-data and Binder-pages option labels changed from `space-y-1` (4 px) to `space-y-2` (8 px).

**Measurement method.** A small headless Chromium Playwright script at 390 × 844 (`hasTouch: true`, `isMobile: true`, `deviceScaleFactor: 1`) against `npx vite preview --host 0.0.0.0 --port 3023` over the keeper `dist/`: it finishes Getting Started with the sample mode radio, opens the Animal profile (`Copper Creek Firestorm`), the Birth Certificate preview and Import/Export, and reads `getBoundingClientRect()` of the two weight-check buttons, the three zoom controls and the two Backup checkbox labels. The same script ran before the edits on the before build and after the edits on the after build. No other controls were measured again; the walk page records the other 18 pairs and the full 240-control baseline.
