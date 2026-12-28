SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Kept `failed-*` heads review — 2026-12-28

**Last-Edited Timestamp:** 2026-12-28

## PART 1 — FOR HUMANS

Cleanup review of the `failed-*` and `queue-*` heads against `origin/main` `aaae23117` on
2026-12-28, using the GitHub compare API.

Thirteen heads were checked. Nine held no unique work: their changes are already on `main` or
superseded by a newer commit, so they were deleted. Four still hold unique work and stay.

| Branch | Top commit | Topic | Files touched | Why it is still unique | Follow-up |
| --- | --- | --- | --- | --- | --- |
| `failed-1798440157595-0162e7e6e` | `0162e7e6eed609969016baa4464f0d2b1b030ab5` | WO-72: Before & After photo compare view | `src/domain/photoCompare.ts` (new), `src/domain/__tests__/photoCompare.test.ts` (new), `src/components/AnimalPhotoGallery.tsx`, `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` | 1 ahead, 70 behind; `photoCompare.ts` and the compare view are not on `main` in any form | Merge `origin/main`, resolve generated files, and land on a fresh `queue-*` branch through the Merge Train |
| `failed-1798440157814-271f3f7` | `271f3f79f9ba957c1ade24ce38ff3e4ae6010a1c` | WO-71: bulk assign cage, set status, and group care actions | `src/domain/bulkHerdUpdates.ts` (new), `src/domain/__tests__/bulkHerdUpdates.test.ts` (new), `src/components/herd/HerdBulkActionDialogs.tsx` (new), `src/components/herd/HerdBulkActionBar.tsx`, `src/components/HerdScreen.tsx`, `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` | 1 ahead, 70 behind; `bulkHerdUpdates.ts` and the bulk action dialogs are not on `main` | Merge `origin/main`, resolve generated files, and land on a fresh `queue-*` branch through the Merge Train |
| `failed-1798440925000-0def487fd` | `0def487fd7e428dcf3687df25c5134c97127e921` | WO-73: sale-ready showcase sheet export | `src/domain/saleSheetExport.ts` (new), `src/domain/__tests__/saleSheetExport.test.ts` (new), `src/components/herd/HerdSaleSheetModal.tsx` (new), `src/components/herd/HerdBulkActionBar.tsx`, `src/components/HerdScreen.tsx`, `src/components/__tests__/componentsRoutesAndPanelsTailResiduals.test.tsx`, `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` | 1 ahead, 70 behind; `saleSheetExport.ts` and `HerdSaleSheetModal.tsx` are not on `main` | Merge `origin/main`, resolve generated files, and land on a fresh `queue-*` branch through the Merge Train |
| `failed-1798441439352-e9a85bd` | `e9a85bd2f4b35ccbd18c37aa6a6f1d4fa0f97eec` | SWEEP-2026-12-27 R10(a): split `SchedulerGantt` into `schedulerGantt/` modules | `src/components/SchedulerGantt.tsx`, `src/components/schedulerGantt/{SchedulerGanttChart,SchedulerGanttImplementation,SchedulerGanttP2pDrawer}.tsx`, `src/components/schedulerGantt/shared.ts` (new), `src/app/moduleSharedCode.ts`, `docs/agent/rules/{COVERAGE,SILENT_CATCH_REASONS,AGENT_READING_MAP}.md`, `MODULES.md`, `KNOWLEDGE_BASE.md` | 1 ahead, 12 behind; `main` still has the 1286-line `SchedulerGantt.tsx` and no `schedulerGantt/` directory. The older duplicate `failed-1798441075808-f1019d0` (`f1019d03c`, 105 behind) was deleted as superseded by this newer version | Merge `origin/main`, resolve generated files, and land on a fresh `queue-*` branch through the Merge Train |

Deleted as already on `main` or superseded: `failed-1798426018248-2919cd7`,
`failed-1798427219140-7ca06df`, `failed-1798427414605-7ca06df` (dana sampleData wire entry already on
`main`), `failed-1798427686682-341507d` and `failed-1798431035219-30043bc` (iOS missing-bridge
warning and rule row on `main`), `failed-1798432683146-8f8a28f` (Co-Ownership files byte-identical on
`main`), `failed-1798437899660-8ab5a35` (audit-303-304 files byte-identical on `main`),
`failed-1798440521000-464a40d` (rescue merge of `2919cd7`, already on `main`), and
`failed-1798441075808-f1019d0` (superseded by `e9a85bd`).

## PART 2 — FOR AI / DEVELOPERS

- Compare method: `GET /repos/AskKim/A3-5/compare/main...<branch>` for each head against `main`
  `aaae23117cb796373afd6a8acf23f299af9eb3ba`, then `git rev-parse origin/main:<path>` against the
  branch blob to tell "already on main" from "unique".
- Kept heads are quarantined `failed-*` branches. Do not delete them until their work is on `main`;
  land from a fresh `queue-<unix_ms>-<shortsha>` branch after merging `origin/main`.
- `e9a85bd` is the newer of two copies of the same `SchedulerGantt` split; `f1019d0` was the older
  copy and was deleted.
