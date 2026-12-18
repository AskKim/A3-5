SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — staging repo rename (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The public bridge repo `AskKim/Misc` was renamed to `AskKim/staging` on 2026-12-17. GitHub
redirects the old links, but A3-5 pages still named the old repo, so a reader saw a repo name that
no longer exists. This pass changed every live mention to `AskKim/staging` and kept the folder
layout (`staging/<job>/`, `todo/`, `logs/`) as it was.

Changed files: the live rules and team pages (`MEMORY_JOGGER.md`, `MEMORY_AND_JUDGEMENT.md`,
`OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`), `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `WORKING_TOGETHER.md`,
`CHANNEL.md`, `MISC_BRIDGE.md`, `team/README.md`), the tidy plan's live rows and constraints, the
owner register's summary and action strings, and the live `docs/README.md` and
`docs/agent/README.md` index rows. The `CHANNEL.md` logs link now points at
`https://github.com/AskKim/staging/blob/main/logs/README.md`.

Left unchanged as historical records: dated findings and state pages, `LANDED.md`, the append-only
wire and ask entries, the tidy plan's dated `verified:` line, and the register's evidence quote
from a dated findings page.

No script or workflow in `scripts/` or `.github/` builds a URL or checks a path containing
`AskKim/Misc`; the search there returned no matches.

## PART 2 — FOR AI / DEVELOPERS

**Why only the name changed.** The repo's internal folders and file paths did not change, so every
`staging/<job>/`, `todo/<assistant>.md` and `logs/<assistant>/` path stays the same. Only the
`AskKim/Misc` token became `AskKim/staging`.

**Historical mentions left.** 92 pre-existing mentions stayed unchanged: 50 in dated findings
pages, 16 in dated state pages, 6 in `docs/agent/team/LANDED.md`, 14 in
`docs/agent/team/wire/bo.md`, 4 in `docs/agent/team/ask/bo.md`, 1 in the plan's dated `verified:`
line, and 1 in the owner register's evidence quote of a dated findings page.

**Checks.** `git grep -F "AskKim/Misc"` shows matches only in historical pages and records;
`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates` and
`npm run verify:landing-tree` pass.

**Not touched.** No prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold,
`AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file was changed. No folder inside
A3-5 was renamed.
