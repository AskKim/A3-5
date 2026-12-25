SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 70 follow-up — reason lines for hidden rows (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** fill the missing reason lines named by `SHAPE-70-MENU-STATUS-READ-2026-12-25.md` on `AskKim/A3-5`, using only the reason the repo already records. Base: `origin/main` **`a13baeaf3`**. No app behaviour, visibility, module status, test, gate, cap, ceiling, prompt, `AGENTS.md` or deploy file changed. Chart copy in `src/app/adminModuleReference.ts` and this docs-only page are the work. The `home` and `settings` gaps in Table 1 of the shape 70 page were left alone.

## PART 1 — FOR HUMANS

**18 rows got a reason line in their chart `hideNote`; 8 rows stayed empty because the repo records no reason why they are hidden.**

### Rows that got a reason line (18)

| Module id | Reason line added | Source |
| --- | --- | --- |
| `admin` | Hidden in the keeper build because Admin is the dev team’s tool and is meant to be hidden out of a release build; only the owner’s dev preview compiles it on. | Decisions `2026-12-07-hide-module-helper-owns-both-halves` and `2026-12-13-dev-preview-two-build-split` (`docs/decisions/decisions.json`). |
| `ocr-parser` | Hidden for its payload size. | `src/app/moduleHiderIds.ts:210` (`hiddenModuleIdsForBuild` comment: “an OCR module hidden for its payload size”). |
| `herdboss` | Hidden and stubbed out of the keeper build as an unproven import until a real export proves it; the 2026-12-21 Evans ruling names HerdBoss as the same unproven-import case (EVANS-READER-1). | `docs/agent/state/EVANS-READER-1-2026-12-21.md` (Part 2 ruling and options: hidden/stubbed until a real export proves it, “as HerdBoss is”, under the 2026-12-14 unproven-import rule); decision `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`. |
| `reports` | Hidden for this release as a scope cut, not a fault (switched off 2026-12-07 in commit d8a2db74b; recorded in REPORTS_MODULE_OFF_BY_DEFAULT). | `docs/agent/findings/REPORTS_MODULE_OFF_BY_DEFAULT_2026-12-21.md`; commit `d8a2db74b`; `docs/agent/reports/WALK_FINDINGS.md` (“switched off by choice”). |
| `pedigree-cards` | Hidden because the sales/showcase documents were never proven on a device, and the core promise is the ordinary pedigree. | Decision `2026-12-08-pedigree-cards-hidden-standard-pedigree-stays` (`docs/decisions/decisions.json`). |
| `cage-cards` | Hidden for this tag because the printed card surface has not been verified against a real thermal printer or sheet cut. | Decision `2026-12-08-cage-cards-hidden` (`docs/decisions/decisions.json`). |
| `binder-export` | Hidden as a scope cut, not by a ruling. | `docs/agent/state/MODULE_KEEP_OFF.md` Part 2, “For a later run” (“no ruling took it off; it is a scope cut”). |
| `growth` | Hidden by Kim’s HIDE-GROWTH-1 ruling (2026-12-15). | `docs/agent/state/MODULE_KEEP_OFF.md` row `growth` (HIDE-GROWTH-1, Kim, 2026-12-15). |
| `feed` | Hidden by Kim’s decision of 2026-12-14: Feed stays off for now; it is intertwined with the other four and returning alone will be messy, so it needs its own proof. | `docs/agent/state/MODULE_KEEP_OFF.md` row `feed`; decision `2026-12-14-five-hidden-modules-are-not-a-bundle`. |
| `crm` | Hidden by Kim’s decision of 2026-12-14: Client CRM stays off for now, not ready; it is not bundled with the other four and may return on its own with its own proof. | `docs/agent/state/MODULE_KEEP_OFF.md` row `crm`; decision `2026-12-14-five-hidden-modules-are-not-a-bundle`; `docs/agent/rules/MODULES_AND_OVERLAPS.md` (“Parked and not ready; hidden from the menu”). |
| `journal` | Hidden by Kim’s choice (2026-12-12) for the lean V3 release; turning it on needs a real door in the same change. | `docs/agent/state/MODULE_KEEP_OFF.md` row `journal` (Kim, 2026-12-12). |
| `judge` | Hidden by Kim’s decision of 2026-12-14: Judge’s Notebook stays off for now and may return on its own with its own proof. | `docs/agent/state/MODULE_KEEP_OFF.md` row `judge`; decision `2026-12-14-five-hidden-modules-are-not-a-bundle`. |
| `genetics` | Hidden by Kim’s decision of 2026-12-14: the Genetics Lab stays off for now and may return on its own with its own proof. | `docs/agent/state/MODULE_KEEP_OFF.md` row `genetics`; decision `2026-12-14-five-hidden-modules-are-not-a-bundle`. |
| `shows` | Hidden by Kim’s ruling (2026-12-13): Shows goes out of sight and returns later with legs and judges. | `docs/agent/state/MODULE_KEEP_OFF.md` row `shows` (Kim, 2026-12-13). |
| `e-legs` | Hidden by Kim’s ruling (2026-12-13): E-Legs is hidden and the legs an animal earned stay on the animal; the screen returns with legs and judges. | `docs/agent/state/MODULE_KEEP_OFF.md` row `e-legs` (Kim, 2026-12-13). |
| `calendar` | Hidden by Kim’s decision of 2026-12-14: Calendar stays off for now, and it has no door in the app, so switching it on alone opens a screen nobody can reach until that door is built. | `docs/agent/state/MODULE_KEEP_OFF.md` row `calendar`; decision `2026-12-14-five-hidden-modules-are-not-a-bundle`. |
| `cages` | Hidden by Kim’s HIDE-CAGES-1 ruling (2026-12-15) for V3. | `docs/agent/state/MODULE_KEEP_OFF.md` row `cages` (HIDE-CAGES-1, Kim, 2026-12-15). |
| `wool` | Hidden by Kim’s WOOL-HIDE-1 ruling (2026-12-15): wool has many problems and is a specialty she is not qualified to assess, so the module ships hidden until it is proved right. | `docs/agent/state/MODULE_KEEP_OFF.md` row `wool` (WOOL-HIDE-1, Kim, 2026-12-15); decision `2026-12-15-wool-panel-moves-into-wool-module`. |

### Rows that stayed empty (8)

These rows have no written reason line in the repo. Their chart `hideNote` still says only what hiding removes, or nothing about why. No reason was invented.

| Module id | What the repo records | Why it stayed empty |
| --- | --- | --- |
| `report-dto` | `MODULE_STATUS` word `hidden`; exporter descriptor and stub facts only. | No keep-off row, decision, comment or state page gives a reason for hiding it. |
| `p2p-sync` | `MODULE_STATUS` word `hidden`; stub note; `docs/agent/state/SITE_FIELD_GUIDE.md` §11 says it “need[s] a second device” to test. | The second-device line describes why a walk could not run it, not why the module is hidden. No reason line recorded. |
| `cloud-sync` | `MODULE_STATUS` word `hidden`; stub note; `SITE_FIELD_GUIDE.md` §11 says it “need[s] … an account” to test. | The account line describes why a walk could not run it, not why the module is hidden. No reason line recorded. |
| `economics` | `MODULE_STATUS` word `hidden`; `WALK_FINDINGS.md:426` lists it as “switched off by choice”; `MODULE_FIELD_HOMES.md:33` says it is “hidden on purpose”. | Those lines say the choice was deliberate, not why it was made. No reason line recorded. |
| `healthReference` | `MODULE_STATUS` word `hidden`; commit `d8a2db74b` says “The feed and wiki/vet-PDF modules go dark”; stub facts only. | The commit records the switch, not a reason. No reason line recorded. |
| `binder` | `MODULE_STATUS` word `hidden`; stub facts; `MODULE_SHARED_CODE` explains why its generator stays, not why the module is hidden. | No keep-off row, decision, comment or state page gives a reason for hiding it. |
| `youth-4h-books` | `MODULE_STATUS` word `hidden`; chart says it is “a slice of the economics screen”; `HIDDEN-MODULES-390-WALK-2026-12-24.md` says the controls only live inside the omitted economics screen. | “Lives inside economics” is where the controls are, not why the module is hidden. No reason line recorded. |
| `youth-ffa-books` | Same as `youth-4h-books`; `evidence: 'untested'`. | Same: no reason for hiding it is recorded. |

## PART 2 — FOR AI / DEVELOPERS

- **What changed:** only `hideNote` strings in `src/app/adminModuleReference.ts` for the 18 rows above; the other 30 rows are untouched. No status word, module list, build plugin, route, gate, test or app behaviour changed.
- **Source basis:** `src/app/moduleHiderIds.ts` (status comments and `hiddenModuleIdsForBuild` comment), `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/decisions/decisions.json`, `docs/agent/findings/REPORTS_MODULE_OFF_BY_DEFAULT_2026-12-21.md`, `docs/agent/state/EVANS-READER-1-2026-12-21.md`, `docs/agent/rules/MODULES_AND_OVERLAPS.md`, `docs/agent/rules/MODULE_FIELD_HOMES.md`, `docs/agent/reports/WALK_FINDINGS.md`, `src/app/moduleSharedCode.ts`, and commit messages `d8a2db74b`, `e00617350`, `bc8e1530c`, `c038c44ae`.
- **No reason line added:** `report-dto`, `p2p-sync`, `cloud-sync`, `economics`, `healthReference`, `binder`, `youth-4h-books`, `youth-ffa-books`. The shape 70 page Table 2 listed all 10 as empty; `herdboss` and `reports` are now filled from the record above.
- **Scope kept:** the `home` and `settings` screen gaps and the chart scope decision remain untouched.
- **Index and landing:** docs index rows added for this page (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`); landed with the chart edit as one commit on `main`.
