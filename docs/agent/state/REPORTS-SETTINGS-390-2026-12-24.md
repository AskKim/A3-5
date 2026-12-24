SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Reports, Settings and animals list at 390 (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**JOB:** Read-only walk job. No app code, test, keeper wording, gate, cap, ceiling, budget, `AGENTS.md`, `scripts/gates.json`, `packages/engine` source or live repo changed.
**Base:** `AskKim/A3-5` fresh `origin/main` `b8e5d56f3682b3bbcab95241333e4635099f9061`. `packages/engine` initialized; no engine file edited.
**Build walked:** keeper build (`npm run build`); base `/`; `dist/build.json` → `dev` false. Engine submodule `packages/engine` initialized.
**Browser and server:** cloud Chromium (headless) at 390 × 844 CSS (DPR 1), `dist/` served on port 3000. 0 console errors observed.
**Seed and theme:** Rabbit sample workspace (293 animals); default sample theme (dark). No appearance switch.
**Check views per state:** 390 × 844; 200% text zoom (195 × 422 CSS, scaled 2× for screenshots); print preview attempted.
**Screenshots:** `docs/agent/walks/img/` — 4 PNG files (`settings-390.png`, `settings-200.png`, `herd-long-name-390.png`, `herd-long-name-200.png`).

## PART 1 — FOR HUMANS

### Result in one line

**Two of two reachable states pass at 390 and 200%; Reports is not reachable in the keeper build; print preview was not checked.** No fix was made.

### Rows

| # | State | What I saw | Result | Screenshots |
| --- | --- | --- | --- | --- |
| 1 | Reports screen, empty state | Not checked. `reports` is hidden in the keeper build (default status `hidden` in `src/app/contentPluginManifest.ts`; omitted by `scripts/vite-plugin-omit-hidden-screens.ts`). `/reports/` returns the 404 page. | **Not checked** — not reachable in a keeper build. | none |
| 2 | Settings screen, first view | Jump-to-section list and all sections render inside 390 px. Document width 380/380 at 390 and 185/185 at 200%. No control off screen, no clipped field or button, no overlapping text. | **PASS** | `settings-390.png`, `settings-200.png` |
| 3 | Animals list with a long name | `Copper Creek Rabbitry Cinder Cross` (and `Ember Cross`) wrap to two lines; no truncation or ellipsis. Search placeholder fits. Document width 380/380 at 390 and 185/185 at 200%. No off-screen control. | **PASS** | `herd-long-name-390.png`, `herd-long-name-200.png` |

### What could not be covered

- Reports screen (empty state) is not reachable in the keeper build.
- Print preview could not be emulated in the cloud browser; no print layout captured.
- Only 390 × 844 and 200% text zoom were walked; no other width, dark/light switch beyond default, real phone or installed app.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only: this page, walk page `docs/agent/walks/REPORTS-SETTINGS-390-2026-12-24.md`, 4 PNG under `docs/agent/walks/img/`, index rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry. No app source, test, gate, cap, ceiling, budget, prompt, `AGENTS.md`, engine source or live repo change.
- **Anchors:** reports hidden status `src/app/contentPluginManifest.ts` (`reports` row, default `hidden`); omission `scripts/vite-plugin-omit-hidden-screens.ts`. Settings layout `src/components/SettingsScreen`. Herd list `src/components/HerdScreen.tsx`, animal row `src/components/herd/HerdListCard.tsx`.
- **Screenshots (4 PNG):** `settings-390.png`, `settings-200.png`, `herd-long-name-390.png`, `herd-long-name-200.png`.
