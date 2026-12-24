SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-20

# Remaining work — hand page

## PART 1 — FOR HUMANS

This is a hand-written map of where remaining work lives. It is a pointer, not a ledger, and no script generates it.

**Where the work is.** Open rows are the `[TODO]` rows of the plan files in `AskKim/staging` `plans/`. The plan files are the record. State pages and findings pages in A3-5 hold what each row found.

**How to take work.** Open the plan file and read its own `next_action`. Work one row per landing through the Merge Train. The Merge Train is the one process that writes `main`: your commit goes onto a `queue-*` branch, and the train merges it, rebuilds the generated files and runs the gates. `docs/agent/rules/LANDING.md` owns the detail. In the wire entry, record the two UTC times — when the commit was ready and pushed, and when the merge landed — and the wait between them in minutes.

**Owner-only rows.** Work only the owner can do lives in `src/domain/humanAttentionRegister.ts`, the single owner queue, with `hard` and `soft` tiers. Do not decide an owner row inside a coding run.

**Retired.** Do not look for the plans queue, `plans:index`, `plans:claim`, `verify:plans`, `verify:remaining-work`, `verify:plan-freshness`, or the `docs/plans/` folder in A3-5. They are gone from this repo.

## PART 2 — FOR AI / DEVELOPERS

- This page is hand-written; edit it by hand. Nothing regenerates it, and `.gitattributes` has no `merge=ours` entry for it.
- Open work is the `[TODO]` rows in the YAML plan files under `AskKim/staging` `plans/`. The plan files own the row text, `next_action`, files, acceptance checks and blockers.
- State pages under `docs/agent/state/` and findings pages under `docs/agent/findings/` hold the evidence each row found.
- Owner-only work is the `hard` and `soft` tiers in `src/domain/humanAttentionRegister.ts`; do not decide an owner row in a coding run.
- Land one row per landing through the Merge Train (`docs/agent/rules/LANDING.md`). The wire entry records the two UTC times and the wait in minutes.
- The five V4 engine prep sets in `AskKim/staging` `plans/completed/` (`v4-engine-prep-set-1-of-5-boundary-hooks.md` through `-5-of-5-route-descriptors.md`) are done. The prep came before the V4 engine extraction, and the extraction waited for the move to V4 (`0.1.0-alpha.4`), where the project is now.
