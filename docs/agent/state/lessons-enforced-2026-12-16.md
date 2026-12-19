SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — lessons enforced (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This page records what now enforces the two lessons named for this job, and what could not be done.

**Updated later on 2026-12-16:** lesson 11 was added to the archived log and landed on `main`, so the
log now holds ten lessons (numbered 1–9 and 11). Lesson 10 and Bea's half are still absent. The page
below records this job's earlier state.

### Lesson 1 — "Lesson 11" is not in the repo

- **Where the lessons live now.** The only lessons log is
  [`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`](../../archive/agent/LESSONS_BUFFY_B_2026-12-13.md).
  It is titled "Lessons — 2026-12-13 (1 of 2)" and holds nine numbered lessons. It stops at lesson 9,
  "If it is only in my notes, nobody has it — not even my own agents". Lesson 9's own rule is: "A
  ruling is only durable when it is (a) a file in the repo, (b) landed, and (c) pointed at by the
  briefs and the wire."
- **Why lesson 11 is not enforced.** No lesson 11 text exists in the tree or on any remote branch.
  The log names Bea's half at `docs/agent/LESSONS_BEA_2026-12-13.md`, which is not in the tree. A
  search for `lesson 11` finds only this page and the 2026-12-15 state page saying lesson 11 is
  missing. I did not invent a rule to stand in for it.
- **What enforces it.** Nothing yet, because the lesson's own words are absent. When its text lands,
  add its rule to the page that owns brief writing and extend the matching gate, or write the check
  if the rule has a testable shape.
- **How someone can see this.** Open the archived log (9 numbered lessons, ending at lesson 9);
  search `docs/` for `lesson 11`; read the log's `docs/README.md` row, which says "Nine lessons". The
  earlier note is [`brief-variety-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/brief-variety-2026-12-15.md).
- **Human decision needed.** Name which lesson "Lesson 11" means (the log's last lesson is lesson 9),
  or land Bea's lessons log or the missing lessons 10 and 11.

### Lesson 2 — vary what briefs ask for

- **The rule in its own words.** From [`ASSISTANT_ROUND.md`](../rules/ASSISTANT_ROUND.md) § *Vary
  what briefs ask for*: "Briefs must not all ask for the same shape of work. For example, do not send
  every brief as a request for a findings page." And: "If two briefs in a row ask for the same shape,
  the next brief asks for a different shape unless the work cannot be done another way."
- **Where it lives now.** The rule block at the top of PART 2 in
  [`ASSISTANT_ROUND.md`](../rules/ASSISTANT_ROUND.md) — the page that owns brief writing — now
  carries a worked pair: `#### Same shape — what the last twenty briefs asked (do not send)` and
  `#### Different shape — same files, a different question (send this)`. Each brief is four lines.
  Both name `src/components/herd/HerdScreen.tsx`; the same-shape brief asks for another findings
  page and the different-shape brief asks for a failing test and the smallest copy fix on the same
  files. Early pointers stay in `AGENT_READING_MAP.md` and `MEMORY_JOGGER.md`.
- **What enforces it.** `npm run verify:brief-variety` (`scripts/verify-brief-variety.ts`, wired in
  `scripts/gates.json` and CI). It already failed when the rule block, its bullets, its findings-page
  example or its early pointers went away. It now also fails when either worked brief is missing,
  has no fenced brief, is 10 lines or longer, when the pair shares no file path, or when the
  different-shape brief still asks for a findings page. Briefs themselves are not stored in the repo,
  so the gate enforces the rule and the template writers copy.
- **How someone can see it working.** Run `npm run verify:brief-variety` (PASS). For the deliberate
  failure, copy `ASSISTANT_ROUND.md` to scratch, delete the `#### Different shape` block, and run
  `npx tsx scripts/verify-brief-variety.ts --rule <scratch>`: it exits 1 with
  `vary-briefs block needs a "#### Different shape" worked brief — one bad or good brief a writer can copy`.
- **Suggestion (not done).** If Bea's lessons log is found, land it beside the archived log or merge
  the two logs behind one index. This change did not move or restructure any doc.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `docs/lessons-enforced-2026-12-16`, based on fresh `origin/main` `5083bc545` (fetched
2026-12-16). The request is a direct docs-and-checks brief, so there is no plan file and no claim.

**Lesson 11 evidence.** `git ls-files | grep -i lesson` lists only
`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` and
`docs/knowledge/08-history-and-hard-lessons.md`; `git branch -r | grep -i lesson` is empty; a search
for `lesson 11` under `docs/agent`, `docs/archive` and `docs/plans` matches only the two older notes.
The archived page has headings `### 1.` through `### 9.` and no `### 10.` or `### 11.`.

**Files touched.**

- `docs/agent/rules/ASSISTANT_ROUND.md` — worked pair of briefs inside `### Vary what briefs ask for`.
- `scripts/verify-brief-variety.ts` — the gate now requires both worked briefs (1 to 9 lines each,
  shared file path, different-shape brief not another findings page) and names the pair in its PASS
  line.
- `scripts/README.md` — the gate's row describes the worked-pair checks.
- `docs/agent/state/lessons-enforced-2026-12-16.md` — this page.
- `docs/README.md` — the row for this page.
- `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` — one `bo` wire entry and its
  regenerated index.

**Deliberately not changed.** No product code, tests, prompt file, scorecard, deploy file, budget or
ceiling, keep-off list, `AskKim/Pedigree` path or archive lesson wording. No doc was moved.

**Red-first proof (scratch copy with the `#### Different shape` block deleted).**

```
$ npx tsx scripts/verify-brief-variety.ts --rule .scratch-brief-check/ASSISTANT_ROUND.md
[verify:brief-variety] FAIL — 1 problem(s):
  - .scratch-brief-check/ASSISTANT_ROUND.md:16 vary-briefs block needs a "#### Different shape" worked brief — one bad or good brief a writer can copy
red_exit=1
```

**Green run on the real tree.**

```
$ npm run verify:brief-variety
[verify:brief-variety] PASS — docs/agent/rules/ASSISTANT_ROUND.md holds "Vary what briefs ask for" before the AR: and WO: reply shapes with a worked same-shape / different-shape brief pair under ten lines each, docs/agent/rules/AGENT_READING_MAP.md points to it before §1, and docs/agent/MEMORY_JOGGER.md names it on the standing memory.
green_exit=0
```

**Required checks.** `npm run audit:docs -- --check`, `npm run verify:agent-config`,
`npm run verify:agent-doc-links`, `npm run verify:human-register`, `npm run verify:gates`,
`npm run wire:index` and `npm run verify:wire-index` are run on this branch before commit; their
results are quoted in the `bo` wire entry.
