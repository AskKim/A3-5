SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Where old pages go

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Old pages leave `AskKim/A3-5`; they do not vanish. `AskKim/buffy` is their home, and `agent/MOVED_FROM_A3_5.md` there maps every old A3-5 path to its buffy path. The 45 no-reader pages moved on 2026-12-19 are in `AskKim/buffy` at the paths named in that map: the specs under `specs/`, the plans under `plans/`, the audits under `audits/`, the fixture pages under `fixtures/`, and the root docs beside its `README.md`. Team prose, old audits, archive pages and proof moved earlier are in `AskKim/buffy` too.

Tier 2 history pages (state and findings) still in `AskKim/A3-5` are waiting for their own moves; when they go they will live in `AskKim/buffy` `agent/archive/state/` and `agent/archive/findings/`. Staging files live in `AskKim/staging` `staging/<job>/`; recovery logs and scratch to-dos live in `AskKim/staging` `logs/` and `todo/`.

Do not recreate a moved page in `AskKim/A3-5` for a link. Point at its `AskKim/buffy` path (`AskKim/buffy` `<path>`), or add a row to `agent/MOVED_FROM_A3_5.md` in `AskKim/buffy` if it is a new move.

## PART 2 — FOR AI / DEVELOPERS

This page is the archive signpost for `AskKim/A3-5` (`AskKim/buffy` `agent/team/no-reader-docs-plan.md`, Tier 1 and Tier 2). It lists no individual old page; the canonical old-to-new map is `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` (https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md), and Kim's 2026-12-19 ruling is in `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md` and `docs/decisions/decisions.json` row `2026-12-19-a3-5-holds-only-what-app-checks-and-platform-ais-need`.

Paths:
- Batch 5, 2026-12-19: 45 Tier 1 no-reader pages now in `AskKim/buffy` (9 root, 2 `agent/`, 2 `agent/memory-map/`, 1 `archive/proof/2026-12-12-gc-honour/`, 1 `agent/team/`, 2 `audits/`, 4 `fixtures/`, 9 `plans/`, 15 `specs/`).
- Tier 2 target: `AskKim/buffy` `agent/archive/state/` (434 state pages) and `agent/archive/findings/` (96 findings pages), moved oldest first in batches of about 50; decision records 0001-0004 and the two archive pages named by the preflight prompt stay until their own decisions.
- `AskKim/staging` holds staging (`staging/<job>/`), recovery logs (`logs/`) and scratch to-dos (`todo/`).

When a page moves, delete the A3-5 copy and add or update the row in buffy `agent/MOVED_FROM_A3_5.md`; fix live Markdown links and repo paths in A3-5 to use `` `AskKim/buffy` `<newpath>` ``. Never move a Keep page.
