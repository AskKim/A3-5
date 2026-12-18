SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Brief variety state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/brief-variety-2026-12-15.md`](../state/brief-variety-2026-12-15.md)
on fresh `origin/main` `e41316a4c` (`e41316a4cb1c965b891a69f40ad99053527460ef`),
fetched on 2026-12-17. All 95 lines (78 non-blank; 5,973 bytes) were read in one pass;
no part was skipped. Every path, line reference, commit, check, proof quote and scope
claim was checked against the current tree, git history and the existing README rows.
The reusable look/measure shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read
(HTTP 200, 13,510 bytes; 123 lines). The source page was not edited; docs only.
No code, copy, gate, script, test or workflow file changed.

**Result: 5 breaks.** The archive now holds 11 lessons, the work landed and its branch
is gone, the landed change carried two wire files the page omits, the page points at
PART 2 for full-check output that is not there, and the quoted gate output plus gate
summary predate the worked-brief checks.

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 15-20, 46-48 | "Lesson 1 is not done because there is no lesson 11"; the archive "holds 9 numbered lessons, not 11. It stops at lesson 9"; "Lesson 11 does not exist ... stops at 9 lessons". | `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` currently has headings 1-11: `### 9.` at line 97, `### 10.` at line 106 and `### 11.` at line 117. At `d2232d4c4` it had 9 lessons (headings at lines 20-92). Later commits added lesson 11 (`eb91dcb0a`, 2026-12-16T13:26:42Z) and restored lesson 10 (`772f177f9`, 2026-12-17T11:00:25Z). | Say the archive now holds eleven lessons with lesson 11 present, and state whether Lesson 1 is still open. | Open — read-only job; source page not edited. |
| 40-42, 93-95 | "The branch holds the work; it lands through the Merge Train only when the `main` tip is green"; "Branch and landing state. Committed on `freebuff/2c32a485ac712d343f17dace`." | `git ls-remote origin refs/heads/freebuff/2c32a485ac712d343f17dace` is empty and no local branch exists. Commit `d2232d4c4` is on `origin/main` through landing merge `4bd14acba` (2026-12-15T11:07:55Z) for queue `queue-1797332833682-5240b7a`. The landing diff has 14 files. | Replace the in-flight and branch text with the landing merge and say the branch is deleted. | Open — read-only job; source page not edited. |
| 50-63 | "**Files touched.**" lists 12 files: the rule, map, jogger, gate script, four wiring/doc files, `KNOWLEDGE_BASE.md`, two READMEs and the state page. | Commit `d2232d4c4` touches those 12 files, but landing merge `4bd14acba` carries 14 files. It also carries `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` from commit `8294b6d3e` ("docs(wire): record brief-variety rule and gate"). | Add both wire files and `8294b6d3e` to Files touched. | Open — read-only job; source page not edited. |
| 37-39 | "The full checks are quoted in PART 2." | PART 2 lines 70-88 quote only `verify:brief-variety` scratch-red and real-tree-green output. The other checks (`npx tsc --noEmit`, `npm run build`, `npm run verify:chunks`, `npm run verify:gates`, `npm run audit:docs -- --check`) are named at lines 90-92 and their results are quoted in `docs/agent/team/wire/bo.md:779`, not in PART 2. | Say the other check results are quoted in the `bo` wire entry, not PART 2, or add them. | Open — read-only job; source page not edited. |
| 29-36, 80-88 | The gate fails for the listed rule, pointer and jogger conditions; the quoted green run says the rule holds "before the AR: and WO: reply shapes, docs/agent/rules/AGENT_READING_MAP.md points to it before §1, and docs/agent/MEMORY_JOGGER.md names it on the standing memory." | The current gate still fails for all listed conditions, and now also requires a worked "Same shape" and "Different shape" brief pair under ten lines each, sharing a file path, with the different-shape brief not asking for a findings page (`4cd1bee0c`, 2026-12-16T11:21:24Z; rule lines 16-39). Current PASS output adds "with a worked same-shape / different-shape brief pair under ten lines each" before `docs/agent/rules/AGENT_READING_MAP.md points...`. | Refresh the gate summary and quoted PASS output, or date the quote to `d2232d4c4`. | Open — read-only job; source page not edited. |

### What matched

- **Shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-15`, both PART
  headings, 95 lines (78 non-blank; 5,973 bytes), blob
  `fa257ce020e544994e587b8427eb93bf64532d52`. Its only commit is
  `d2232d4c4` (2026-12-15T10:53:16Z), parent `0cf29a9c8`. The job branch merged fresh
  main in `5240b7a71` and landed in `4bd14acba` through queue
  `queue-1797332833682-5240b7a`.
- **Chat, plan and claim:** chat label `2c32a485` matches `docs/agent/team/wire/bo.md:776-781`.
  No brief-variety plan file or claim exists under `docs/plans/`, matching the page's
  direct `AR:` statement. No plan file was edited.
- **Lesson claim at write time:** `git show d2232d4c4:docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
  had exactly headings 1-9, so the source page was true when written. It is stale on
  current `origin/main`; that staleness is break 1.
- **Rule and early pointers:** `docs/agent/rules/ASSISTANT_ROUND.md:14,16-39` puts
  `### Vary what briefs ask for` at the top of PART 2, before the owner-facing block
  (line 41) and the `### AR:` and `### WO:` sections (lines 43 and 50). The rule says
  briefs must not all ask for the same shape of work, the next brief asks for a
  different shape unless the work cannot be done another way, and "this page is the
  rule" (line 21). `docs/agent/rules/AGENT_READING_MAP.md:26` has one reply-shape
  bullet before `## 1.` at line 28. `docs/agent/MEMORY_JOGGER.md:29` has one standing
  line naming the rule and `ASSISTANT_ROUND.md`.
- **Gate wiring and proof:** `package.json:116` defines `verify:brief-variety` as
  `tsx scripts/verify-brief-variety.ts`; `scripts/gates.json:48` lists it; the CI
  `verify` job in `.github/workflows/ci.yml:36,157` runs it; `scripts/README.md:149`
  has the gate-table row. `npm run verify:brief-variety` passes with exit 0 on current
  main. Scratch copies with the rule heading renamed, the map pointer removed and
  the jogger line removed fail with 3 problems and exit 1, matching the red proof at
  lines 70-79 apart from the `/tmp` paths.
- **Wire checks and scope:** `docs/agent/team/wire/bo.md:779` quotes `npx tsc --noEmit`
  exit 0, `npm run build` exit 0, `verify:chunks` PASS (108 chunks, 620 edges, 0
  cycles), `verify:gates` PASS and `audit:docs -- --check` 0 findings. The landing
  diff `4bd14acba^1..4bd14acba` changes only docs, scripts, `package.json`,
  `.github/workflows/ci.yml` and `KNOWLEDGE_BASE.md`; no app source, test, prompt,
  scorecard, deploy file, size budget, module keep-off list or `AskKim/Pedigree` path
  changed.
- **Links and existing rows:** all four source-page links resolve (the archived
  lessons page, `../rules/ASSISTANT_ROUND.md`, `../rules/AGENT_READING_MAP.md` and
  `../MEMORY_JOGGER.md`). Existing rows are at `docs/README.md:343` and
  `docs/agent/README.md:195`.

### Notes (not counted as breaks)

- **Existing README rows repeat the stale lesson claim:** `docs/agent/README.md:195`
  says "only lesson 2 was done because the lesson log stops at lesson 9." This
  read-only job did not edit the existing source-page rows, matching the earlier
  fresh-eyes read convention; it only adds rows for this findings page.
- **Reading map reply shapes differ from the rule page:** `AGENT_READING_MAP.md:22-23`
  still shows `AR:` → `DONE` / `OPEN` / `NEED` and `WO:` → `ALIGNED`, name, `complete`,
  while `ASSISTANT_ROUND.md:43-54` gives `AR:` → `ALIGNED`, order name, `complete`
  and `WO:` → the content report the brief asks for. The source page says the rule
  page wins if they disagree (line 27), so this is not a break in this page.
- **Wire entry is historical:** `docs/agent/team/wire/bo.md:776-781` still says main
  tip CI was in progress and the branch would land after green. That wire entry was
  not edited; the stale in-flight claim in the source page is break 2.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `e41316a4cb1c965b891a69f40ad99053527460ef` (`e41316a4c`),
fetched 2026-12-17. Source page 95 lines (78 non-blank; 5,973 bytes), blob
`fa257ce020e544994e587b8427eb93bf64532d52`; only commit `d2232d4c4`
(2026-12-15T10:53:16Z), parent `0cf29a9c87da7dcfd61748549eae948700fa30a6`. Read-only on
the source page. Changed files for this job: this findings page and one row in each
of `docs/README.md` and `docs/agent/README.md`. No source page, code, copy, gate,
script, test or workflow changed.

**Evidence read.** `docs/agent/state/brief-variety-2026-12-15.md`; commits `d2232d4c4`,
`8294b6d3e`, `5240b7a71`, `4bd14acba`, `4cd1bee0c`, `eb91dcb0a`, `772f177f9`,
`0cf29a9c8`; `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`;
`docs/agent/rules/ASSISTANT_ROUND.md`; `docs/agent/rules/AGENT_READING_MAP.md`;
`docs/agent/MEMORY_JOGGER.md`; `scripts/verify-brief-variety.ts`; `package.json`;
`scripts/gates.json`; `.github/workflows/ci.yml`; `scripts/README.md`;
`docs/agent/team/wire/bo.md`; `docs/README.md`; `docs/agent/README.md`; the reusable
shape at `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 13,510 bytes (123 lines) |
| Source page stats | `wc -l -c`: 95 lines, 5,973 bytes; 78 non-blank; blob `fa257ce020e544994e587b8427eb93bf64532d52` |
| Source page history | `git log`: only `d2232d4c4` (2026-12-15T10:53:16Z), parent `0cf29a9c8` |
| Archive at source commit | `git show d2232d4c4:docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` has headings 1-9 at lines 20-92 |
| Archive on fresh main | Headings 1-11; `### 10.` at line 106, `### 11.` at line 117; `eb91dcb0a` adds lesson 11, `772f177f9` restores lesson 10 |
| Branch and landing probe | `git ls-remote origin refs/heads/freebuff/2c32a485ac712d343f17dace` empty; landing merge `4bd14acba` (2026-12-15T11:07:55Z), queue `queue-1797332833682-5240b7a`; chain `d2232d4c4`, `8294b6d3e`, `5240b7a71` |
| Landing diff | `git diff --name-status 4bd14acba^1 4bd14acba`: 14 files, adding `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` over the 12 files in `d2232d4c4` |
| Rule and pointer probe | `ASSISTANT_ROUND.md:14,16-39,41,43,50`; map pointer `AGENT_READING_MAP.md:26` before `## 1.` at line 28; jogger line `MEMORY_JOGGER.md:29` |
| Gate wiring probe | `package.json:116`; `scripts/gates.json:48`; `.github/workflows/ci.yml:36,157` in the `verify` job; `scripts/README.md:149` |
| Gate green probe | `npm run verify:brief-variety`: PASS exit 0; current PASS line includes the worked-brief pair phrase; source quote at lines 80-88 does not |
| Gate red probe | Scratch copies in `/tmp/bv-read` with rule heading renamed, map pointer removed and jogger line removed: 3 problems, exit 1; messages match source lines 72-79 apart from paths |
| Gate extension probe | `git show 4cd1bee0c` (2026-12-16T11:21:24Z) adds worked-brief pair rule and gate checks; current `ASSISTANT_ROUND.md:25-39` has the pair and current script enforces it |
| Wire checks probe | `docs/agent/team/wire/bo.md:776-781`; line 779 quotes tsc exit 0, build exit 0, `verify:chunks` PASS (108 chunks, 620 edges, 0 cycles), `verify:gates` PASS, `audit:docs -- --check` 0 findings |
| Scope probe | Landing diff has no app source, test, prompt, scorecard, deploy file, budget, keep-off or `AskKim/Pedigree` path; no brief-variety plan or claim under `docs/plans/` |
| Existing README rows | `docs/README.md:343`; `docs/agent/README.md:195` (agent row repeats stale lesson-9 claim) |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX, title, Last-Edited date | Match; no break |
| 8-14 | PART 1 intro, chat, branch, direct `AR:` plan and claim | Chat and branch name match history; no plan or claim exists; no break |
| 15-20 | Lesson 1, missing lesson 11, archive path and count | Break 1: archive now has 11 lessons and lesson 11 |
| 21-28 | Rule location, brief-variety wording, three early places, rule-page wins | Current rule, map pointer, jogger line and rule-page sentence match; extra worked pair noted in break 5; no break |
| 29-39 | Gate wiring, failure list, proof count and "full checks quoted in PART 2" | Wiring and listed gate failures match; full checks are not in PART 2 (break 4); gate now also checks worked pair (break 5) |
| 40-42 | What is in flight and branch state | Break 2: branch is gone and work landed in `4bd14acba` |
| 44-48 | PART 2 chat/plan and lesson 11 count | No plan/claim matches; lesson 11 exists now (break 1) |
| 50-63 | Files touched list | Break 3: omits wire `bo.md` and `INDEX.md`; listed 12 files match `d2232d4c4`; no break in the rest |
| 65-66 | Deliberately not changed | Landing diff confirms all exclusions; no break |
| 68-79 | Red-first scratch proof | Reproduces 3 problems and exit 1 with matching messages apart from `/tmp` paths; no break |
| 80-88 | Green run quote | PASS exit 0 reproduces; quoted PASS line is stale after `4cd1bee0c` (break 5) |
| 90-95 | Full checks source and branch/landing state | Check results match `bo.md:779`; branch/landing statement stale (break 2) |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `git diff --check` and `npm run verify:brief-variety`
run on this branch before landing; results are in the landing report. Only this
findings page and the two README rows were added; the source state page, code, copy,
gates, scripts and workflows were not edited.
