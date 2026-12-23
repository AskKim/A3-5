SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Settings and Memo Pad one keeper word (SETTINGS-MEMO-ONE-WORD-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `SETTINGS-MEMO-ONE-WORD-1` from `AskKim/staging` `plans/workorder-settings-memo-one-word.yaml` (source: shape 23 walk, `docs/agent/state/one-thing-two-names-2026-12-23.md`, pairs 6, 9, 10, 11 and 37).
**Base:** fresh `AskKim/A3-5` `origin/main` fetched this run at `ec46643eef51af50307af4de22984b9e8fd93b4b`; branch `settings-memo-one-word`.
**Keeper build walked:** `npm run build` on base `ec46643ee`; base `/`; `dist/build.json` → `entry: assets/index-BRYn0-e7.js`, 378,608 B (369.73 KiB), sha256 `716aa215152674999e5d5976344a7363e53c365cbe69e0e764c72a7efef76a52`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T16:28:50.642Z`, `commit: ec46643e`, `dev: false`; PWA precache 124 entries (4,648.80 KiB). The walk ran **before** the landing merge.
**Browser:** Playwright headless Chromium 159 (build 1255), fresh profile per width, `serviceWorkers: 'block'`, 390 × 844 touch (DPR 2) and 1280 × 900 (DPR 1), Rabbit sample workspace finished through Getting Started, `dist/` served on loopback. Console errors: 0 at both widths; page errors: 0 at both widths. No screenshot files kept; `/tmp` scratch removed.

## PART 1 — FOR HUMANS

### Words before and after

| Place | Before | After | File:line |
| --- | --- | --- | --- |
| Header button | `Settings` | `Settings` (already one word; no edit) | `src/App.tsx:881-885` |
| Settings page title | `Settings & Preferences` | `Settings` | `src/components/settings-sync/SettingsOverviewPanel.tsx:96` |
| Settings page eyebrow | `App Configuration & Master Preferences` | `Preferences` | `src/components/settings-sync/SettingsOverviewPanel.tsx:83` |
| Dashboard quick-action button | `App Settings` | `Settings` | `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx:258` |
| Desktop menu entry | `Memo` | `Memo Pad` | `src/components/PrimaryNav.tsx:25` |
| Memo page title (h1) | `Rabbit Memo Pad` (`{targetName} Memo Pad`; also `All species Memo Pad`, `Goat Memo Pad`) | `Memo Pad` | `src/components/SpeciesMemoScreen.tsx:284` |
| Dashboard card title | `Rabbit Memo Pad` (`{speciesProfile.name} Memo Pad`; both card layouts) | `Memo Pad` | `src/components/speciesDashboard/SpeciesPulseStrip.tsx:198`, `:510` |
| Home reminder button | `Open Memo Pad` | `Open Memo Pad` (kept) | `src/components/HomeSpeciesScreen.tsx:987` |
| Animal record note label | `Memo Pad:` | `Rabbit Note:` | `src/components/herd/AnimalProfileView.tsx:1451` |
| Edit form field label | `Memo Pad` | `Rabbit Note` | `src/components/AnimalEditorModal.tsx:1775` |
| Help guide sentence (animal record) | ``The `Memo Pad` at the bottom shows`` | ``The `Rabbit Note` at the bottom shows`` | `src/components/HelpDocumentationModal.tsx:372` |
| Help guide sentence (kit note) | `adds a line to the kit's Memo Pad:` | `adds a line to the kit's Rabbit Note:` | `src/components/HelpDocumentationModal.tsx:386` |
| Health check sentence | `Auto-repair saves the old ID into Memo Pad and clears the broken pointer cleanly.` | `Auto-repair saves the old ID into Rabbit Note and clears the broken pointer cleanly.` | `src/domain/dataHealthCheck.ts:273` |
| Health check sentence | `Auto-repair documents the mismatched parent in Memo Pad and unlinks it safely.` | `Auto-repair documents the mismatched parent in Rabbit Note and unlinks it safely.` | `src/domain/dataHealthCheck.ts:283` |
| Owner-call evidence anchor (gate anchor, not keeper copy) | `contains: 'Memo Pad'` | `contains: 'Rabbit Note'` | `src/domain/humanAttentionRegister.ts:1981` |

**Kept unchanged (workspace pad words, as ordered):** the Home card heading `Memo Pad` (`src/components/HomeSpeciesScreen.tsx:974`), `Open Memo Pad` (`:987`), `Open All species Memo Pad` (`:1233`); `Open the permanent Memo Pad` (`src/components/speciesDashboard/SpeciesPulseStrip.tsx:201`, `:513`); the pad's clear/empty/aria and backup-note sentences (`src/components/SpeciesMemoScreen.tsx:299`, `:303`, `:525`, `:552`, `:571`, `:650`; `src/components/hub/HubBackupPanel.tsx:208`); the hub door `Open {speciesProfile.name} Memo Pad` (`src/components/SpeciesDashboardScreen.tsx:801`); and the route titles `memo: 'Memo Pad'` and `settings: 'Settings'` (`src/hooks/workspaceStore/workspaceRoutes.ts:79-80`). Section headings and jump links on Settings keep their own names: `Farm & Breeder Identity`, `Species & Pedigree Standards`, `Device Storage, Photos & Memory`, `Appearance & Custom Color Studio`, `Calendar Integration & Task Alarms`, `Backup, Install & Shortcuts`. No route, field, stored data, shortcut key, gate or ceiling changed; no helper sentence about the workspace pad changed.

### Copy checks updated (kept strict)

| Check file:line | Old pin | New pin |
| --- | --- | --- |
| `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx:259` | `getByText('App Configuration & Master Preferences')` | `getByText('Preferences')` |
| `src/components/__tests__/healthAndSettingsPanels.render.test.tsx:193` | `getByText('App Configuration & Master Preferences')` | `getByText('Preferences')` |
| `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx:515`, `:518` | test name `App Settings`; `getByRole('button', { name: 'App Settings' })` | test name `Settings`; `getByRole('button', { name: 'Settings' })` |
| `src/components/__tests__/hubHeader.render.test.tsx:66` | `queryByRole('button', { name: /App Settings/ })` is null | `queryByRole('button', { name: /^Settings$/ })` is null |
| `src/components/__tests__/navBars.render.test.tsx:53`, `:92` | desktop link label `Memo` | desktop link label `Memo Pad` |
| `src/components/__tests__/speciesMemoScreenFlows.render.test.tsx:48`, `:232`, `:298` | headings `Rabbit Memo Pad`, `All species Memo Pad`, `Goat Memo Pad` | heading `Memo Pad` in each case |
| `src/components/__tests__/speciesPanels.render.test.tsx:43` | heading `${speciesName} Memo Pad` | heading `Memo Pad` |
| `src/components/__tests__/animalEditor.render.test.tsx:199` | `getByLabelText('Memo Pad')` | `getByLabelText('Rabbit Note')` |
| `src/components/__tests__/animalEditor.deep.render.test.tsx:314` | `getByLabelText('Memo Pad')` | `getByLabelText('Rabbit Note')` |
| `src/components/__tests__/animalEditorModalRefusals.render.test.tsx:468` | `getByLabelText('Memo Pad')` | `getByLabelText('Rabbit Note')` |
| `src/domain/__tests__/singleAnimalTransfer.test.ts:412` | `restored.notes` not containing `Memo Pad:` | `restored.notes` not containing `Rabbit Note:` |

No new test file and no new gate; the existing checks stayed exact (`getByText`, `getByRole`, `getByLabelText`, no wildcard).

### Walk at 390 and 1280

- **Header Settings page:** header button `Settings` (`aria-label="Settings"`); title `Settings`, page title `Settings — The Free Pedigree Project`; eyebrow `Preferences`; `Open All` showed all six section headings (`Farm & Breeder Identity`, `Species & Pedigree Standards`, `Device Storage, Photos & Memory`, `Appearance & Custom Color Studio`, `Calendar Integration & Task Alarms`, `Backup, Install & Shortcuts`); `Settings & Preferences` and `App Configuration` absent from the page at both widths.
- **Dashboard:** quick-action button `Settings` (one in main content); Memo Pad card reads `Memo Pad` with `Open the permanent Memo Pad`; `App Settings` and `Rabbit Memo Pad` absent from the page at both widths.
- **Desktop menu:** `Primary Navigation` links at 1280 read `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`. At 390 the phone bottom bar has no Memo entry, as before.
- **Memo page:** `/memo/`, title `Memo Pad — The Free Pedigree Project`, h1 `Memo Pad` at both widths.
- **Home:** both widths show button `Open Memo Pad` on the species card (plus the existing `Open All species Memo Pad`).
- **Animal record and edit form:** `Cinnamon Hollow Ember` on Herd → record → `Edit`; opened `More details (optional) — genetics, registry numbers and notes`, field label `Rabbit Note` present once, `Memo Pad` label absent; typed `Walk note for Rabbit Note`, pressed `Save Rabbit`; record then showed `Rabbit Note: Walk note for Rabbit Note` and no `Memo Pad:` at both widths.
- **Console:** 0 console errors and 0 page errors at 390 and 1280. The changed screens stay the same layout; only the words above changed.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** wording calls from `workorder-settings-memo-one-word.yaml` only; app copy, two helper-sentence files, the owner-register anchor, and the copy checks that pinned the old words. No route, shortcut key, schema, stored field, data, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` change; no new test or gate.
- **Build and walk:** `npm run build` (vite production, keeper base `/`) → stamp above; `dist/` served by a scratch Node static server on loopback with `index.html` fallback; fresh Playwright context per width; `finishSample` pressed Continue, Continue, selected `Explore with a sample herd`, pressed `Finish setup`, then visited `/settings/`, `/dashboard/`, `/memo/`, `/`, `/herd/`, opened `Cinnamon Hollow Ember`, `Edit`, expanded the notes details, filled `Rabbit Note`, pressed `Save Rabbit` and read the record.
- **Focused checks run before landing:** `npx tsc --noEmit` PASS; `npx vitest run` on the 17 touched/related files PASS — 316 tests, 17 files; `npm run build` PASS; `npm run verify:gates` PASS; `npm run verify:wire` PASS; `npm run verify:landing-tree` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS.
- **Not run:** full coverage/CI suite (CI owns it); no new screenshots kept; `/tmp/walk-settings-memo.mjs` and temporary output were removed after the walk. Docs row `SETTINGS-MEMO-ONE-WORD-2026-12-23.md` indexed in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`; chats wire entry added.
- **Landing:** through the Merge Train; merge commit and wait seconds are in the job report.
