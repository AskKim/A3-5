SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Defect done-without-check sweep — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

- **Chat and base:** `DEFECT-DONE-NO-CHECK-1` on `AskKim/A3-5` `origin/main` `13162b966` (fetched 2026-12-21). Shape 19 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The defect list swept for anything marked done without a check. Done when each one says whether a keeper could still hit it."
- **Defect list read:** `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` is the live list on fresh `origin/main`. It holds 32 rows (10 musts + 22 can-waits): 29 closed, 1 open (C11), 2 moot while hidden (C9, C19). The 29 closed rows were swept on 2026-12-19; all 29 have a check. `src/domain/humanAttentionRegister.ts` has 67 items, all open, none marked done. `docs/agent/FRESH_EYES_EDGE_CASES.yaml` holds 14 [DONE] defects, all with tests. `docs/agent/state/MODULE_KEEP_OFF.md` holds 1 defect (KOFF-1) with `verify:keep-off`. Staging plans hold 137+ [DONE] rows; 5 of them have no check for the claimed fix.
- **Result:** 44 proved (29 floor + 14 fresh-eyes + 1 KOFF-1). 5 done without a check (S1, S2, S4, B1, B2 from staging plans). 68 not marked done (C11 open + 67 human register items).
- **Keeper risk in the 5 rows without a check:** none today. S1/S2/S4 name an OPFS pool adapter not on main; B1/B2 name retired plan-freshness tooling. No keeper path reaches them.

### Proved (check exists and names the defect)

| Row | Source | Check |
| --- | --- | --- |
| M1–M10 (10 rows) | `FRIEND_READY_FLOOR.md` | Commit + gate or browser proof recorded in each row |
| C1–C8, C10, C12–C18, C20–C22 (19 rows) | `FRIEND_READY_FLOOR.md` | Commit + gate or browser proof recorded in each row |
| 14 edge-case defects | `FRESH_EYES_EDGE_CASES.yaml` | Named test files in evidence block (e.g. `routePaths.test.ts`, `backupStatus.test.ts`) |
| KOFF-1 | `MODULE_KEEP_OFF.md` | `npm run verify:keep-off` |

### Done without a check (row says done, no check names it)

| Row | Claim | Keeper can still hit? | Cheap check to settle it |
| --- | --- | --- | --- |
| `handoff-opfs-sahpool-hardening.yaml` L6 `S1` | Added `probeOpfsSahPoolVfs()` and `sqliteOpfsVfsAdapter.ts` | No — adapter not on main | `grep -r "sqliteOpfsVfsAdapter" src/` returns nothing; add the file and a probe test |
| `handoff-opfs-sahpool-hardening.yaml` L7 `S2` | Lifetime writer lease + read-only follower | No — pool driver not on main | Add `ifAvailable` lease code and a two-context test |
| `handoff-opfs-sahpool-hardening.yaml` L9 `S4` | Pool init snapshot + integrity check + timeout + fallback | No — pool driver not on main | Add pool-init snapshot test with `STORAGE_ADAPTER_FALLBACK` |
| `workorder-agent-struggle-ledger.yaml` L9 `B1` | Plan row quotes the command, not the figure | No — plan-authoring protocol only | Re-add `verify:plan-freshness` or cite `verify:gates` + `audit:docs` |
| `workorder-agent-struggle-ledger.yaml` L10 `B2` | Freshness gate prints cited commands | No — plan tooling only | Re-add `scripts/verify-plan-freshness.ts` or retire the row |

### Not marked done (list only, no work)

| Source | Count | Notes |
| --- | --- | --- |
| `FRIEND_READY_FLOOR.md` C11 | 1 | Open can-wait row |
| `FRIEND_READY_FLOOR.md` C9, C19 | 2 | Moot while hidden (`wool`, `growth` modules off) |
| `src/domain/humanAttentionRegister.ts` | 67 | All open; owner queue, not defect rows |

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `AskKim/A3-5` `origin/main` `13162b966`; `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`; `AskKim/staging` `plans/` (137+ [DONE] rows).
- **How checks were found:** each named test file, script, `npm run` command and commit was checked against the `origin/main` tree and `package.json`. Missing symbols were confirmed absent with `grep` and `ls`.
- **What counts as a check here:** a named test file that exists, a gate or script command that exists, or a recorded browser walk / CI build / measured number in the row. Owner rulings, design decisions, docs passes and surveys need no code check.
- **No source, test, plan or target page was changed.** This is a report-only state page.
- **Next job it revealed:** `S1`, `S2` and `S4` (OPFS pool adapter) are the three rows that most need a check — the adapter is not on main, so a keeper cannot hit them today, but if someone lands the adapter without the three acceptance cases, the pool-init snapshot, timeout and fallback will be unproven. Land the adapter with its probe, lease and init tests in one change.