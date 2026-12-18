SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `ADMIN-QUICK-ADD-1`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page: `ADMIN_QUICK_ADD_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/admin-quick-add-1-2026-12-18.md.

**Add Rabbit Record** now has an **Admin Quick Add** button at the top of the form, owned by the
`admin` module. A keeper build hides the button and stubs its panel. In an Admin-enabled build the
panel adds a chosen count of random made-up rabbits (presets 5/10/25/50 or custom 1–200) with
varied names, breeds, dates, weights, tattoos, notes and edge cases, and with photos from a small
cached photographic pool when one is downloaded. Every generated rabbit uses a `qadd-` id and the
`admin-quick-add` tag; its Clear button removes only those generated rows.

**Admin → Installer builds** has a **Quick-add photo pack** card that downloads
`admin-quick-add-pack.json`, validates and caches it on the device, and keeps it available offline
after one download. Without the pack, quick add still creates text-only rabbits.

## PART 2 — FOR AI / DEVELOPERS

- **Work order:** `ADMIN-QUICK-ADD-1` from Kim, relayed by Bea on 2026-12-17 19:34. Branch
  `feat/admin-quick-add-1`; landed through Merge Train after merging current `origin/main`.
- **Files:**
  - `src/domain/adminQuickAdd.ts` — generator, strict predicates, Clear selection.
  - `src/app/ports/adminQuickAddRun.ts` — batch write/clear order.
  - `src/app/adminQuickAddPack.ts` — pack parsing, Cache API storage, fetch/download helper.
  - `src/components/AdminQuickAddPanel.tsx` — Admin-owned button/panel.
  - `public/admin-quick-add-pack.json` — 4-photo quick-add pack (112,602 bytes).
  - `src/components/AnimalEditorModal.tsx`, `src/components/herd/HerdOverlays.tsx`,
    `src/components/herdScreenStoreProps.ts`, `src/components/AdminInstallerBuildsPage.tsx`,
    `src/app/moduleHiderIds.ts`, `vite.config.ts` — mounts, refresh wiring, pack card, build stub
    and chunk grouping.
  - Tests under `src/domain/__tests__`, `src/app/__tests__` and `src/components/__tests__`,
    including red-first `adminQuickAdd*` suites; `PHONE_TEST_LIST.md` row and quick check added.
- **Defects/tests:** no unrelated defect was changed. The keeper-absence test failed red before the
  panel declaration existed, and the Clear-only-qadd render test failed red before the panel/adapter
  path existed; both pass after implementation. Focused suites, `tsc --noEmit`, `verify:gates`,
  `verify:chunks`, `verify:hidden-omission`, `verify:module-hidability`, `verify:active-adapter`,
  `audit:docs -- --check` and `verify:landing-tree` are recorded below after the final run.
- **Budgets unchanged:** keeper 108 chunks / 630 static edges / 129 precache entries / 4574 KiB /
  boot 25 chunks / 1213 KiB; deploy-like dev preview 115 chunks / 674 static edges / 136 precache
  entries / 4939 KiB / boot 25 chunks / 1216 KiB. `scripts/chunk-budget.json`, gates, boot ceilings,
  master prompt and live repo were not touched.
- **Limits:** no browser or physical-phone walk was run; the pack is a JSON download outside the
  service-worker precache and contains generated sample photos.

## Checks

- `npx tsc --noEmit` — PASS.
- Focused suites (`adminQuickAdd*`, hiding, icons, store props, installer page/pack, AnimalEditorModal,
  HerdOverlays) — PASS, 11 files / 81 tests.
- Keeper `npm run build` + `npm run verify:chunks` — PASS (108 chunks, 630 static edges, boot
  25 chunks / 1213 KiB, precache 129 entries / 4574 KiB).
- Dev preview build (`--base /A3-5/`) + `verify:chunk-graph.ts` — PASS (115 chunks, 674 static
  edges, precache 136 entries / 4939 KiB, boot 25 chunks / 1216 KiB).
- `npm run verify:hidden-omission` — PASS.
- `npm run verify:hidden-boot` — PASS.
- `npm run verify:module-hidability` — PASS.
- `npm run verify:active-adapter` — PASS.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:landing-tree` — PASS.

## Housekeeping

- **Removed:** scratch pack source folder `/tmp/qadd-pack`, Pillow install `/tmp/pillow`, temporary
  build/verify logs under `/tmp/qadd-*`, baseline worktree `/tmp/qadd-base`, and the temporary
  queue branch after landing. No scratch, screenshot or claim file was added to the repo.
- **Kept:** the feature code, tests, public pack, findings/state pages, README rows, `PHONE_TEST_LIST`
  quick check, generated `MODULES.md`/`KNOWLEDGE_BASE.md` if changed, and the final git commit.
- **Why:** only durable feature and proof files stay; the pack is the small photo pool Kim asked
  for, and all scratch test/build files are disposable.

## What landed / what is left

- **Landed:** Admin Quick Add button and panel on Add Rabbit Record, qadd-only Clear, cached photo
  pack download on Admin installer page, keeper stub/absence, tests and docs, through the Merge
  Train.
- **Left:** a real browser/phone walk of the new button and photo pack is still a human check; no
  product decision was requested from Bea or Kim.
