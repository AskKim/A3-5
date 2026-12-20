SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Poll list gate and page gap (2026-12-20)

**Last-Edited Timestamp:** 2026-12-20
**Job:** POLL-LIST-GATE-GAP-1, from Bea on 2026-12-20: make the poll list page name the two missing reads and make the gate hold every read the page names.
**Base:** fresh `origin/main` `ff60db153` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

`docs/agent/rules/POLL_LIST.md` had **9 numbered items**, but `scripts/verify-poll-list.ts`
checked **11 reads** in `REQUIRED_READS`. The gate passed while the page was short by two reads:
the working-together pointer sheet (`AskKim/buffy` `agent/team/WT_POINTERS.md`) and the Dev chat
box artifact for lines newer than the watermark. The page also said to read the wake card without
the conditional wording from `TIMINGS.md`.

**What changed.**

- `POLL_LIST.md` now has **11 numbered items**, adding `WT_POINTERS.md` after the wake card and the
  Dev chat box artifact after the newest rulings page, in the order `TIMINGS.md` section 2 gives.
  The wake card item ends with `if one exists for your seat`.
- `docs/agent/team/wake/README.md` now gives the shared read order from `POLL_LIST.md`: memory
  jogger, then the four per-assistant files, then the wake card if one exists, and it sends the
  reader to `POLL_LIST.md` for the rest of the list instead of `START_AS_A_NEW_ASSISTANT.md`.
- `scripts/verify-poll-list.ts` now names the two added reads in `REQUIRED_READS`: gate list length
  went from **11 to 13**. The pass line now prints the list length it checks with
  `${REQUIRED_READS.length}` instead of a hard-coded `11`.
- `scripts/README.md` no longer says `11` poll reads in the gate row.
- No new gate, no change to `scripts/gates.json` or CI, and no change to what any read is for.

| What | Before | After |
| --- | --- | --- |
| `POLL_LIST.md` numbered items | 9 | 11 |
| `REQUIRED_READS` gate list length | 11 | 13 |
| Gate pass line | `names all 11 poll reads` | `names all 13 poll reads` |

## PART 2 — FOR AI / DEVELOPERS

**Root cause.** `REQUIRED_READS` was a manually kept list that did not match the reads on the rule
page, and the summary also hard-coded the stale count `11`. The page omitted two reads from
`AskKim/buffy` `agent/TIMINGS.md` section 2 (items 4 and 9), so the gate could not notice them.

**Files changed.** `docs/agent/rules/POLL_LIST.md`, `docs/agent/team/wake/README.md`,
`scripts/verify-poll-list.ts`, `scripts/README.md`, the two README index rows,
`docs/agent/LIVE_DOCS.txt`, this page, and regenerated `KNOWLEDGE_BASE.md`. `MEMORY_JOGGER.md` was
read and left unchanged: its pointer line is already present. `TIMINGS.md` was read only.

**Red proof.** `npx tsx scripts/verify-poll-list.ts --rule /tmp/old-poll-list.md` (a scratch copy of
the old page) failed with 2 problems: missing `WT_POINTERS.md` and missing the Dev chat box
artifact/watermark entry.

**Checks.**

- `npm run verify:poll-list`: PASS — `docs/agent/rules/POLL_LIST.md names all 13 poll reads, 8 A3-5 path(s) exist, and docs/agent/MEMORY_JOGGER.md points to docs/agent/rules/POLL_LIST.md.`
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS.
- `git diff --check`: clean.
