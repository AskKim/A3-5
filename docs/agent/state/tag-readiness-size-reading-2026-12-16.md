SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — keeper size reading at fresh tip, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `docs/tag-readiness-size-reading-2026-12-16`
**Base:** fresh `origin/main` at `7ff1c8c4927f3a75028f24a54073516ce06a11ff` (`7ff1c8c49`), fetched 2026-12-16

## PART 1 — FOR HUMANS

Docs-only pass; no app code changed. `TAG_READINESS` row 11 held a size reading taken at
`4601742cf`. I rebuilt fresh `origin/main` `7ff1c8c49` in keeper direction and recorded the new
reading in row 11.

| Item | Reading at `7ff1c8c49` | Ceiling / budget | Room |
| --- | --- | --- | --- |
| Entry chunk | `index-D5HdPG7y.js`, **378,366 B** = 369.50 KiB | 372 KiB (380,928 B) | **2,562 B** (about 2.5 KiB) |
| Boot | 25 chunks / 1,212 KiB | 29 chunks / 1,213 KiB | 4 chunks / 1 KiB |
| Precache | 128 entries / 4,395 KiB | 132 entries / 4,488 KiB | 4 entries / 93 KiB |
| Chunks | 108 | 112 | 4 |
| Static edges | 630 | 641 | 11 |

`npm run verify:chunks` passes and warns that the boot closure is under budget and names 28 hidden
modules. `npm run verify:bundle-budget` also passes both keeper and dev-preview directions. The
entry chunk is not over or very close to its ceiling.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on `origin/main` `7ff1c8c49`; `dist/build.json` =
  `{"entry":"assets/index-D5HdPG7y.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T15:37:42.105Z","commit":"7ff1c8c4","dev":false}`;
  `stat -c%s dist/assets/index-D5HdPG7y.js` printed `378366`.
- **Chunk check:** `npm run verify:chunks` exit 0:
  `108 chunks, 630 static edges, 0 distinct cycle(s)` and
  `budget — 108 chunks, 630 static edges, largest code chunk 370 KiB (index-D5HdPG7y.js), precache 128 entries / 4395 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 25 chunks / 1212 KiB`;
  `PASS — no new circular chunk imports, every bundle budget held.`
- **Budget check:** `npm run verify:bundle-budget` exit 0, PASS for keeper and dev preview.
- **Files changed:** `docs/agent/TAG_READINESS_2026-12-14.md` (row 11 only), this page, and the two
  docs index rows.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates`, `git diff --check` — all PASS.
- **Push:** branch `docs/tag-readiness-size-reading-2026-12-16` is pushed with the connected GitHub
  push route, not `npm run land`.
