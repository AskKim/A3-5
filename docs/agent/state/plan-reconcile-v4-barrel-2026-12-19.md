SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — plan reconcile: handoff-v4-barrel-and-import-cleanup, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Doc-check/bookkeeping pass on fresh `origin/main` `4db37b0f5`. I picked
`docs/plans/handoff-v4-barrel-and-import-cleanup.yaml` because its B2 and B3 rows still quoted
the 2026-12-14 import counts that commit `943e5c40f` had already re-counted for the parent plan,
and its B1, B3, B4, B6 and B7 line references pointed at moved code.

I corrected only counts and line references that a check proved wrong. Every B1–B7 row stays
`[TODO]`: the plan waits for `0.1.0-alpha.3` to be released and M1 (`handoff-v4-engine-extraction`)
to be done. I closed no row, started no work, and added no claim. This plan has no `claimed_by:`
marker and no claim file in `docs/plans/claims/`.

B5 was left alone: `assemblePdfDocument` is still in `src/domain/pdf/pdfDocument.ts:21` and
`src/engine/render/pdfWriter.ts` does not exist, so that row still matches the tree.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** `freebuff/a598081882abded4577ebf76`; docs-only bookkeeping pass.
- **Base:** fresh `origin/main` `4db37b0f5` (fetched before edits).
- **Changed rows and proof:**
  - **B1** — line references now `vite.config.ts` `L877–L894` (resolve.alias), `vitest.config.ts`
    `L139–L156`, `scripts/audit-layers.ts` `L44–L48` (ALIASES), `scripts/lib/module-cycles.ts`
    `L54–L63` (resolveSpecifier); `tsconfig.json` `L17–L45` was checked and is still right.
  - **B2** — re-counted 2026-12-19: 200 non-test (361 total) relative `../utils/` imports outside
    `src/utils/`, 69 `vi.mock('../../utils/...')` sites, and 55 `typeof import('../../utils/...')`
    type references. The 943e5c40f record had 199 non-test (361 total) on `cdd842431`; the total
    matches and today's tree has one more non-test import.
  - **B3** — re-counted 2026-12-19: 15 non-test (37 total) relative cross-boundary imports.
    `src/components/CalendarImportModal.tsx:63` already imports `@features/ics-calendar/icsReader`,
    so it no longer needs a relative-import replacement; `src/domain/__tests__/calendarImportSample.test.ts:23`
    is the remaining relative import and `archiveAndImportWorkerOpfs.test.ts` mocks at `L45`.
  - **B4** — `EXTRACTABLE_CORE_FILES` and `PURE_ZERO_DOM_CORE_FILES` are in
    `scripts/lib/architecture-scan.ts:55` and `:68`, and repeated in
    `src/engine/__tests__/frameworkArchitecture.test.ts:62` and `:75`; they are no longer in
    `src/domain/__tests__/modularLayerArchitecture.test.ts`. `src/engine/render/index.ts` and
    `src/features/viewport/index.ts` are still absent, so the row stays `[TODO]`.
  - **B6** — current lines: `useSettingsSyncBindings.tsx` `L63–L73` (already imports
    `@app/pedigreeCalendarClient` on 2026-12-19), `settingsSyncTypes.tsx` `L34`,
    `pedigreeAppWiring.ts` `L83`, and the test import/mock at `L29` and `L112–L113`.
    `src/features/google-calendar/` is still absent, so the row stays `[TODO]`.
  - **B7** — current lines: `vite.config.ts` groups `storage-sqlite` `L986`, `storage-sync`
    `L1005`, `domain-foundations` `L1092`; `.github/workflows/ci.yml` `schema-globs` is `L432`.
    Both stranded test files are still in their old folders, so the row stays `[TODO]`.
- **Left alone:** B5 (proof above); all row statuses and the constraints/decisions/verified/
  next_action fields.
- **Checks:** `npm run verify:plans`, `npm run verify:plan-freshness`,
  `npm run verify:remaining-work`, `npm run audit:docs -- --check`,
  `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`.
- **Files touched:** `docs/plans/handoff-v4-barrel-and-import-cleanup.yaml`, this page,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md`,
  `docs/agent/team/wire/INDEX.md`.
- **Not touched:** app code, tests, workflows, `release.yml`, live deploy, gates, ceilings, budget,
  master prompt, `AskKim/Pedigree`, any claim file.
- **Next exact step:** land this docs commit through the Merge Train; after alpha.3 is released and
  M1 is done, claim the plan and start B1.
