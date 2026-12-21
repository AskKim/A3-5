SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Where old pages go

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Old pages leave `AskKim/A3-5`; they do not vanish. `AskKim/buffy` is their home, and `agent/MOVED_FROM_A3_5.md` there maps every old A3-5 path to its buffy path. The 45 no-reader pages moved on 2026-12-19 are in `AskKim/buffy` at the paths named in that map: the specs under `specs/`, the plans under `plans/`, the audits under `audits/`, the fixture pages under `fixtures/`, and the root docs beside its `README.md`. Team prose, old audits, archive pages and proof moved earlier are in `AskKim/buffy` too.

The Tier 2 move put the old state and findings history in `AskKim/buffy` `agent/archive/state/` (438 state pages) and `agent/archive/findings/` (103 findings pages, counted at e12fee4). After the 2026-12-21 after-tag tidy batch, `docs/agent/state/` holds 16 Markdown pages and 243 tracked files: keep pages named by a rule, gate or index, the pages listed on `docs/agent/LIVE_DOCS.txt`, and the pages an open row still names. `docs/agent/findings/` holds 27 Markdown pages and 66 tracked files: keep pages, the 2026-12-19 no-reader audit page that `verify:live-docs` reads, and open-defect pages. Two old state pages and two old findings pages moved to `AskKim/staging` `agent-archive/` in that batch (`docs/agent/state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md`). Staging files live in `AskKim/staging` `staging/<job>/`; recovery logs and scratch to-dos live in `AskKim/staging` `logs/` and `todo/`.

Do not recreate a moved page in `AskKim/A3-5` for a link. Point at its `AskKim/buffy` path (`AskKim/buffy` `<path>`), or add a row to `agent/MOVED_FROM_A3_5.md` in `AskKim/buffy` if it is a new move.

## PART 2 — FOR AI / DEVELOPERS

This page is the archive signpost for `AskKim/A3-5` (`AskKim/buffy` `agent/team/no-reader-docs-plan.md`, Tier 1 and Tier 2). It lists no individual old page; the canonical old-to-new map is `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` (https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md), and Kim's 2026-12-19 ruling is in `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md` and `docs/decisions/decisions.json` row `2026-12-19-only-what-an-ai-platform-needs-stays`.

Paths:
- Batch 5, 2026-12-19: 45 Tier 1 no-reader pages now in `AskKim/buffy` (9 root, 2 `agent/`, 2 `agent/memory-map/`, 1 `archive/proof/2026-12-12-gc-honour/`, 1 `agent/team/`, 2 `audits/`, 4 `fixtures/`, 9 `plans/`, 15 `specs/`).
- Tier 2 archive: `AskKim/buffy` `agent/archive/state/` (438 state pages) and `agent/archive/findings/` (103 findings pages, counted at e12fee4), moved oldest first in batches of about 50 (the final batches were smaller). After the 2026-12-21 staging batch, 16 state and 27 findings Markdown pages remain in `AskKim/A3-5`: the keep pages that a rule, check or live reader needs, the pages on `docs/agent/LIVE_DOCS.txt`, the pages an open row still names, and the no-reader audit page that stays while `verify:live-docs` reads it. Decision records 0001-0004 and the two archive pages named by the preflight prompt remain in `AskKim/A3-5`.
- `AskKim/staging` holds staging (`staging/<job>/`), recovery logs (`logs/`), scratch to-dos (`todo/`) and the public proof archive `agent-archive/` (`state/` and `findings/`; batch record in `docs/agent/state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md`).

When a page moves, delete the A3-5 copy and add or update the row in buffy `agent/MOVED_FROM_A3_5.md`; fix live Markdown links and repo paths in A3-5 to use `` `AskKim/buffy` `<newpath>` ``. Never move a Keep page.
