SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reports, Settings and animals list at 390 × 844 (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Build walked:** keeper build (`npm run build`) on `AskKim/A3-5` `origin/main` `b8e5d56f3682b3bbcab95241333e4635099f9061`, dev false. Engine submodule `packages/engine` initialized.
**Browser:** cloud Chromium (headless) at 390 × 844 CSS (DPR 1), served from `dist/` on port 3000. 0 console errors observed.
**Seed:** Rabbit sample workspace (293 animals).
**Checks per state:** 390 × 844; 200% text zoom (195 × 422 CSS, scaled 2× for the screenshot); print preview attempted.

## Rows

| # | State | What I saw | Result | Screenshots |
| --- | --- | --- | --- | --- |
| 1 | Reports screen, empty state | Not checked. The `reports` module is hidden in the keeper build (default status `hidden` in `src/app/contentPluginManifest.ts`; `reports` is not in `MODULE_STATUS` active list). `/reports/` returns the 404 page and `?route=reports` redirects to `/reports/`. The route screen is omitted by `scripts/vite-plugin-omit-hidden-screens.ts`, so no Reports UI renders. | **Not checked** — not reachable in a keeper build. | none |
| 2 | Settings screen, first view | Jump-to-section list, farm identity, species/standards, appearance, calendar, storage and backup sections render inside 390 px. Document width 380/380 at 390 and 185/185 at 200%. No control off screen, no clipped field or button, no overlapping text. The only `scrollWidth > clientWidth` nodes are the visually hidden skip link and sr-only labels. | **PASS** | [390](img/settings-390.png) · [200%](img/settings-200.png) |
| 3 | Animals list with a long name | `Copper Creek Rabbitry Cinder Cross` (and `Ember Cross`) wrap to two lines; no truncation or ellipsis. Search placeholder `Name, Ear Number, reg, breed…` fits. Document width 380/380 at 390 and 185/185 at 200%. No off-screen control. | **PASS** | [390](img/herd-long-name-390.png) · [200%](img/herd-long-name-200.png) |

**Print preview:** Not checked for any state. The cloud browser could not emulate print media (`window.print()` did not switch the rendered layout), so no print layout was captured. Not claimed as pass or fail.

**Result:** 2 of 2 reachable states pass at 390 and 200%; Reports not reachable in the keeper build; print not checked.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only: this page, 4 PNG under `docs/agent/walks/img/`, dated state page `docs/agent/state/REPORTS-SETTINGS-390-2026-12-24.md`, index rows and one `chats` wire entry. No app source, test, gate, cap, ceiling, budget, prompt, `AGENTS.md`, engine source or live repo change.
- **Anchors:** reports hidden status `src/app/contentPluginManifest.ts` (`reports` row, default `hidden`); `src/app/moduleHiderIds.ts` (`CONTENT_PLUGIN_DEFAULT_STATUS`); omission `scripts/vite-plugin-omit-hidden-screens.ts`. Settings layout `src/components/SettingsScreen` (not measured beyond scroll width). Herd list `src/components/HerdScreen.tsx`, animal row `src/components/herd/HerdListCard.tsx`.
- **Screenshots (4):** `settings-390.png`, `settings-200.png`, `herd-long-name-390.png`, `herd-long-name-200.png`.
