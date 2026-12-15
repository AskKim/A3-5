SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — brief variety rule and gate

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is the state page for the brief-variety lesson job. Another agent can pick it up from this page
alone.

- **Which chat and plan.** Branch `freebuff/2c32a485ac712d343f17dace`, chat label `2c32a485`. The
  brief is an `AR:` direct request, so there is no `docs/plans/` file and the brief is the plan.
- **Lesson 1 is not done because there is no lesson 11.** The page named in the brief,
  `docs/agent/LESSONS_BUFFY_B_2026-12-13.md`, does not exist; the page is at
  [`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`](../../archive/agent/LESSONS_BUFFY_B_2026-12-13.md)
  and it holds 9 numbered lessons, not 11. It stops at lesson 9 ("If it is only in my notes, nobody
  has it"). The brief says to stop there and do only lesson 2 when the page stops at 9, so only
  lesson 2 is done here.
- **What changed.** The brief rule "vary what briefs ask for" now lives at the top of PART 2 in
  [`docs/agent/rules/ASSISTANT_ROUND.md`](../rules/ASSISTANT_ROUND.md): briefs must not all ask for
  the same shape of work (for example, every brief asking for a findings page), and the next brief
  asks for a different shape unless the work cannot be done another way. The chat meets it early in
  three places: that rule page, the reply-shape block at the top of the reading map
  [`docs/agent/rules/AGENT_READING_MAP.md`](../rules/AGENT_READING_MAP.md), and one line on
  [`docs/agent/MEMORY_JOGGER.md`](../MEMORY_JOGGER.md). The rule page wins if it and the reading map
  disagree.
- **How it is enforced.** A new gate, `npm run verify:brief-variety`
  (`scripts/verify-brief-variety.ts`), is wired into `package.json`, `scripts/gates.json`, the CI
  `verify` job in `.github/workflows/ci.yml`, and the gate table in `scripts/README.md`. It fails if
  the rule block is missing, outside PART 2, below the `AR:` or `WO:` reply-shape sections, has
  fewer than three bullets, or drops the "same shape", "findings page" or "different shape" point;
  or if the reading map pointer is missing or moves after `## 1.`; or if the memory jogger line goes
  away. Briefs themselves are sent between chats and are not stored in the repo, so the gate
  enforces the rule block and its early pointers.
- **Proof.** A deliberate break on scratch copies (rule heading renamed, map pointer removed, jogger
  line removed) failed with 3 problems and exit 1; the real tree passed with exit 0. The full checks
  are quoted in PART 2.
- **What is in flight.** The branch holds the work; it lands through the Merge Train only when the
  `main` tip is green. If `main` is red, the branch stays committed and is named here and in the
  wire entry.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan.** Branch `freebuff/2c32a485ac712d343f17dace`, chat label `2c32a485`. Direct `AR:`
brief, so no plan file and no claim. Lesson 11 does not exist: the lessons page is archived at
`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` and stops at 9 lessons, so only lesson 2 is done.

**Files touched.**

- `docs/agent/rules/ASSISTANT_ROUND.md` — new `### Vary what briefs ask for` block at the top of
  PART 2, before the owner-facing block and the `AR:`/`WO:` sections.
- `docs/agent/rules/AGENT_READING_MAP.md` — one reply-shape bullet pointing at the rule before
  `## 1.`; byte figures refreshed by `npm run regen:agent-config`.
- `docs/agent/MEMORY_JOGGER.md` — one standing line naming the rule and `ASSISTANT_ROUND.md`.
- `scripts/verify-brief-variety.ts` — the gate, with `--rule <path>`, `--map <path>` and
  `--jogger <path>` for scratch-copy proof.
- `package.json` (`verify:brief-variety`), `scripts/gates.json`, `.github/workflows/ci.yml`,
  `scripts/README.md` — the gate is wired and documented.
- `KNOWLEDGE_BASE.md` — regenerated with `npm run knowledge:write` for the new script.
- `docs/agent/README.md`, `docs/README.md` — rule description and the row for this page.
- `docs/agent/state/brief-variety-2026-12-15.md` — this page.

**Deliberately not changed.** No app source, test, prompt (`prompts/master_system_prompt.md`),
scorecard, deploy file, size budget, module keep-off list, or `AskKim/Pedigree` path was touched.

**Red-first proof (scratch copies; deliberate break).**

```
$ npx tsx scripts/verify-brief-variety.ts --rule /tmp/bo-2c32-brief/ASSISTANT_ROUND.md --map /tmp/bo-2c32-brief/AGENT_READING_MAP.md --jogger /tmp/bo-2c32-brief/MEMORY_JOGGER.md
[verify:brief-variety] FAIL — 3 problem(s):
  - /tmp/bo-2c32-brief/ASSISTANT_ROUND.md is missing the "### Vary what briefs ask for" section — briefs must not all ask for the same shape of work
  - /tmp/bo-2c32-brief/AGENT_READING_MAP.md reply-shape block has no early pointer to the vary-briefs rule — add one line naming the shape, the findings-page example and ASSISTANT_ROUND.md
  - /tmp/bo-2c32-brief/MEMORY_JOGGER.md has no line about varying briefs — add one line naming the rule and ASSISTANT_ROUND.md
red_exit=1
```

**Green run on the real tree.**

```
$ npm run verify:brief-variety
> pedigree@0.1.0-alpha.3 verify:brief-variety
> tsx scripts/verify-brief-variety.ts

[verify:brief-variety] PASS — docs/agent/rules/ASSISTANT_ROUND.md holds "Vary what briefs ask for" before the AR: and WO: reply shapes, docs/agent/rules/AGENT_READING_MAP.md points to it before §1, and docs/agent/MEMORY_JOGGER.md names it on the standing memory.
green_exit=0
```

**Full checks on this branch.** `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks`,
`npm run verify:gates` and `npm run audit:docs -- --check` are run before the branch is committed;
their results are quoted in the `bo` wire entry.

**Branch and landing state.** Committed on `freebuff/2c32a485ac712d343f17dace`. It lands through the
Merge Train only when the `main` tip is green; if `main` is red it stays committed on this branch.
