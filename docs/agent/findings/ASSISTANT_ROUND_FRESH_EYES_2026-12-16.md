SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Assistant round fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/ASSISTANT_ROUND.md`](../rules/ASSISTANT_ROUND.md) on fresh `origin/main` `7e4a76177`. All 69 lines (50 non-blank) were read word for word, and each path, command and rule was checked against the tree, the pages it cites, and how the team runs briefs today: `WO:` for docs and small jobs, `AR:` for work orders, and briefs vary the shape of work they ask for. The rule page was not edited; no code, copy, gate, decision row or verdict changed.

**Result: 4 breaks in the rule page.** Two are missing paths in the worked examples, and two are stale `AR:`/`WO:` descriptions that no longer match today's briefs.

**Follow-up (2026-12-17):** all four breaks are fixed in `8f0ba4441`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 27, 36 | Both worked examples name `src/components/herd/HerdScreen.tsx`; line 36 also says "and its render test". | `src/components/herd/HerdScreen.tsx` does not exist. The screen is at `src/components/HerdScreen.tsx`. No single `HerdScreen.render.test.tsx` exists; the herd render tests are nine files matching `src/components/__tests__/herd*.render.test.tsx`. | Change both example paths to `src/components/HerdScreen.tsx` and name an existing herd render test file. |
| 29 | The same-shape example says `Deliverable: docs/agent/findings/HERD_WALK_2.md`. | `docs/agent/findings/HERD_WALK_2.md` does not exist. It is a proposed deliverable in a "do not send" example, not a current page, but it is still a missing path in the page. | Name an existing findings page or write "a new findings page under `docs/agent/findings/`". |
| 26, 43, 59, 62 | Line 26 starts a findings-page brief with `AR:`; line 43 calls `AR:` the "assistant round"; line 59 calls `WO:` the "work-order round"; line 62 says "the chat writes the work-order file". | Today `WO:` is used for docs and small jobs (the current look-job series, including findings pages and pointer edits) and `AR:` is used for work orders. State pages record direct `AR:` work-order briefs: `docs/agent/state/brief-variety-2026-12-15.md:14` and `docs/agent/state/fix-tasks-status-words-2026-12-15.md:49`. | Make `AR:` the work-order round and `WO:` the docs-and-small-jobs round, change line 26 to `WO:`, and drop "the chat writes the work-order file". |
| 63-64 | A `WO:` round "replies with only `ALIGNED`, the work-order name, and `complete`", and "`ALIGNED` is never dropped on a `WO:` round". | Current `WO:` docs/small-job briefs ask for a short content report (this job asks for lines checked, breaks found and how it landed), not a work-order name or `complete`. The same old reply shape is repeated in `docs/agent/rules/AGENT_READING_MAP.md:22-23`, `docs/agent/rules/START_FAST.md:45-46` and `docs/agent/rules/WORKING_TOGETHER.md:23-24`. | Say a `WO:` reply gives the report the brief names (or keep `ALIGNED`, name and `complete` only for pre-staged batch orders), and update the three pages that repeat it. |

**Fix status (2026-12-17, commit `8f0ba4441`).**

- **Lines 27, 36 — fixed in `8f0ba4441`:** both examples now use `src/components/HerdScreen.tsx`; line 36 names `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`.
- **Line 29 — fixed in `8f0ba4441`:** the deliverable is now "a new findings page under `docs/agent/findings/`"; no missing file is named as fact.
- **Lines 26, 43, 59, 62 — fixed in `8f0ba4441`:** `WO:` is for docs and small jobs and `AR:` is for work orders; the findings-page example uses `WO:`, and the work-order-file sentence is gone.
- **Lines 63-64 — fixed in `8f0ba4441`:** `AR:` replies `ALIGNED`, the order name, and `complete`; `WO:` replies with the content report the brief asks for. `AGENT_READING_MAP.md:22-25`, `START_FAST.md:45-46` and `WORKING_TOGETHER.md:23-24` now agree with `ASSISTANT_ROUND.md`.

### What matched

- **No shell commands or Markdown links in the page:** the page has no commands to run and no Markdown links to resolve; the only path-like text is in the two fenced example briefs. The `verify:brief-variety` gate reads the page and passes.
- **The vary-briefs block matches its pointers:** lines 16-21 match `docs/agent/MEMORY_JOGGER.md:29` and the pointer in `docs/agent/rules/AGENT_READING_MAP.md:26`; the page sits before the `AR:` and `WO:` sections as `npm run verify:brief-variety` requires.
- **The owner-facing block list matches:** line 41 matches `AGENTS.md` §7, the `npm run rules:load` output, and `docs/agent/rules/AGENT_READING_MAP.md:24`.
- **The `AR:` reply shape matches the cited pages:** lines 45-57 match `docs/agent/rules/AGENT_READING_MAP.md:22,25` and `docs/agent/rules/START_FAST.md:45`; the wire entry and state page rule matches `LANDING.md`, `START_AS_A_NEW_ASSISTANT.md` and current `AR:` state pages such as `docs/agent/state/brief-variety-2026-12-15.md`.
- **The other referenced names exist:** `docs/agent/MEMORY_JOGGER.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_FAST.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/WORKING_TOGETHER.md`, `AGENTS.md` and `src/components/HerdScreen.tsx` are present; line 61 ("The brief starts with `WO:` as its first line") matches current `WO:` briefs.
- **The other brief rule matches:** lines 66-69 match `AGENTS.md` §7 and `AGENT_READING_MAP.md:24` (any other brief keeps the full owner block, and agents never drop it on their own initiative).

### Notes (not counted as separate breaks)

- **Line 29 is a hypothetical deliverable.** I counted it because the job asks that every path exist; if proposed deliverables are allowed to name a new file, the break count is 3. The source path at lines 27 and 36 is a real stale path either way.
- **Current briefs repeat the same shape.** Line 20 says two same-shape briefs in a row must be followed by a different shape, with a one-sentence why when the work cannot change shape. The current look-job series has sent several fresh-eyes findings-page briefs in a row without that why sentence. The rule text itself matches `MEMORY_JOGGER.md:29` and `verify:brief-variety`; the issue is brief practice, not a wrong line in the page.
- **The old `WO:` reply shape lives in four pages.** `AGENT_READING_MAP.md:22-23`, `START_FAST.md:45-46` and `WORKING_TOGETHER.md:23-24` repeat the same `ALIGNED`, name, `complete` rule; the 2026-12-16 `WORKING_TOGETHER` fix (`d72ebed6f`) kept that shape. One decision about the `WO:` reply should update all four pages together.
- **No `Last-Edited Timestamp` line.** The page has no timestamp; `MEMORY_AND_JUDGEMENT.md` now says rules pages carry one, though many rules pages still do not. This is metadata, not a wrong line or stale rule.

## PART 2 — FOR AI / DEVELOPERS

**Base:** fresh `origin/main` `7e4a76177e35dcd46f9d133793702c15de5b8618` (`7e4a76177`), fetched 2026-12-16 from `AskKim/A3-5`. `docs/agent/rules/ASSISTANT_ROUND.md` is unchanged since `4cd1bee0c` (2026-12-15) and is 69 lines (50 non-blank).

**Method:** read all 69 lines of `docs/agent/rules/ASSISTANT_ROUND.md` word for word; checked every path, command and rule against the tree, `AGENTS.md` §7, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_FAST.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/WORKING_TOGETHER.md`, `scripts/verify-brief-variety.ts`, and recent state pages. Read-only on the rule page; docs only; no code, copy, gate, decision row or verdict changed.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `npm run verify:brief-variety` | PASS; rule block, early map pointer and jogger line present |
| `test -e src/components/herd/HerdScreen.tsx` | missing |
| `test -e src/components/HerdScreen.tsx` | exists |
| `test -e docs/agent/findings/HERD_WALK_2.md` | missing |
| `ls src/components/__tests__/herd*.render.test.tsx` | nine files; no single `HerdScreen.render.test.tsx` |
| `npm run audit:docs -- --check` | PASS; 0 findings |
| `npm run verify:agent-doc-links` | PASS |
| `git diff --check` | clean |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-12 | SPDX, title, PART 1 owner rounds vs assistant briefs | match |
| 14-21 | PART 2 vary-briefs block, worked-brief requirement, reading map pointer | match (gate PASS); practice note on line 20 |
| 23-30 | same-shape worked brief | breaks at 26 (prefix), 27 (source path), 29 (deliverable path) |
| 32-41 | different-shape worked brief and owner-facing block | break at 36 (source path and render test); lines 35 and 41 match |
| 43-57 | `AR:` heading and reply shape, wire entry and state page | heading role counted at 43; lines 45-57 match |
| 59-64 | `WO:` heading, work-order file rule, reply shape | breaks at 59, 62 and 63-64; line 61 matches |
| 66-69 | any other brief, agents never drop the block | match |

**Break details.**

1. **Lines 27 and 36 — missing source path and unnamed render test.** Both example briefs name `src/components/herd/HerdScreen.tsx`; that path is absent. The screen is `src/components/HerdScreen.tsx`. The render tests under `src/components/__tests__/` are `herdLightboxes.render.test.tsx`, `herdOverlays.render.test.tsx`, `herdPanels.render.test.tsx`, `herdRegistry.render.test.tsx`, `herdScreenBulkAndFilters.render.test.tsx`, `herdScreenModalsAndBatchPrint.render.test.tsx`, `herdScreenPrintAndColdStore.render.test.tsx`, `herdScreenResidualBranches.render.test.tsx` and `herdScreenResiduals.render.test.tsx`; there is no `HerdScreen.render.test.tsx`.
2. **Line 29 — missing deliverable path.** `docs/agent/findings/HERD_WALK_2.md` is absent from the tree. It is a hypothetical deliverable in the "do not send" example, not a cited page; counted only because the job requires every path to exist.
3. **Lines 26, 43, 59 and 62 — prefix roles are stale.** The page treats `AR:` as the general assistant round and `WO:` as the work-order round where the chat writes the work-order file. Current team practice is `WO:` for docs and small jobs and `AR:` for work orders. The current look-job series arrives as `WO:` docs jobs; `docs/agent/state/brief-variety-2026-12-15.md:14` and `docs/agent/state/fix-tasks-status-words-2026-12-15.md:49` record direct `AR:` work-order briefs. Line 26's findings-page example therefore uses the wrong prefix for today's practice.
4. **Lines 63-64 — `WO:` reply shape no longer matches current `WO:` briefs.** The page says a `WO:` round replies only `ALIGNED`, the work-order name and `complete`, and that `ALIGNED` is never dropped. Today's `WO:` docs/small-job briefs ask for the report the brief names (this job asks for lines checked, breaks found and how it landed) and do not ask for a work-order name or `complete`. The same old line is repeated in `AGENT_READING_MAP.md:22-23`, `START_FAST.md:45-46` and `WORKING_TOGETHER.md:23-24`; a fix should settle all four pages together.

**Checks.** `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links` PASS; `git diff --check` clean; `npm run verify:brief-variety` PASS. No rule page edit; docs only; no code, copy, gate, decision row or verdict changed.
