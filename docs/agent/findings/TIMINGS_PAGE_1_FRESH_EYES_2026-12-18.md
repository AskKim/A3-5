SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Timings page 1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/timings-page-1-2026-12-18.md`](../state/timings-page-1-2026-12-18.md)
on fresh `origin/main` `df21e70d9` (`df21e70d9e0773ba1c2ef3549f60d46b0ea4b65b`), fetched on
2026-12-18. All 37 lines (31 non-blank, 2,208 bytes) were read. The page was added in
`1c3a2b517` (`1c3a2b51795ebde257d43ff452922969489b9c3d`, parent `f52b56547`) and merged by
`9ebf37706` (`9ebf37706d01c39c7e77566c70323d38927c3eb6`); it has not changed since. The target
page, rules, code, workflows and README rows were not edited; only this findings page, one row
in each README and one wire entry are added.

**Fix status (2026-12-18, fix round on fresh `origin/main` `3763d0f42`, commit `68d2fd4bf`).** The one break is fixed in [`docs/agent/state/timings-page-1-2026-12-18.md`](../state/timings-page-1-2026-12-18.md): line 35 now says "**Not changed:** master prompt, ceilings and scorecard. **Gates changed:** landing commit `1c3a2b517` added `verify:timings` to `scripts/gates.json` and `.github/workflows/ci.yml`." Neither README state row repeated the false "gates untouched" claim, so no README row changed. The old `bo.md` wire entry is left as written history (only Bo writes there); a new `chats` wire entry states the correction. The read below is kept as written and the break count stays 1.

**Merge note (2026-12-18, merged with later `origin/main` commit `78fa19df4`).** While the fix was landing, `origin/main` commit `78fa19df4` moved the shared timings page out of A3-5 to `AskKim/buffy` and rewrote the state page for that move, dropping `verify:timings` and its gate entry. The merge resolved the timings-page conflict in favor of that newer rewrite, which has no gates-untouched claim, so the break is gone at the landed tip and the break count stays 1.

**Result: 1 break.**

| # | Lines | What the page says | What is true at the tip | Proof |
| --- | --- | --- | --- | --- |
| 1 | 35 (repeated in wire `docs/agent/team/wire/bo.md:42`) | **Not changed:** master prompt, gates, ceilings and scorecard. | The gates changed. The page itself says at lines 29–32 that the guard is wired into `scripts/gates.json` and `.github/workflows/ci.yml`, and landing commit `1c3a2b517` changes both: `scripts/gates.json` adds `"verify:timings"` at line 21, and `.github/workflows/ci.yml` runs `npm run verify:timings` at line 281. So the gate list and CI gate were changed; only the master prompt, ceilings and scorecard were unchanged. The `bo.md` wire entry line 42 repeats "master prompt, gates, ceilings and scorecard untouched" in the same sentence that says "wired into package.json, gates.json, ci.yml and scripts/README.md". The two README state rows do not repeat the false "gates untouched" claim; they say the guard is wired into gates.json, CI and scripts/README.md. | `git show --name-status 1c3a2b517`; `git show 1c3a2b517 -- scripts/gates.json .github/workflows/ci.yml`; `nl -ba scripts/gates.json \| sed -n '19,23p'`; `nl -ba .github/workflows/ci.yml \| sed -n '279,283p'`; `nl -ba docs/agent/state/timings-page-1-2026-12-18.md \| sed -n '29,35p'`; `nl -ba docs/agent/team/wire/bo.md \| sed -n '39,43p'`. |

**What matched.**

- **Page shape and history.** The target page is 37 lines (31 non-blank, 2,208 bytes) with the
  SPDX header, `Last-Edited Timestamp: 2026-12-18` and PART 1 / PART 2 headings, as its landing
  page. `1c3a2b517` is the only history entry for the page (`parent f52b56547`), is an ancestor
  of merge `9ebf37706`, and both are on `origin/main` `df21e70d9`. The commit changed 16 files.
- **Facts about `docs/agent/rules/TIMINGS.md` at the tip.** The rule page is 107 lines with SPDX
  lines 1–2 and `**Status:** final.` at line 7, which names `AskKim/staging` commit `21098b15e`
  and `staging/agent-timings/REVIEW_DECISIONS.md`. It still names the poll timer (line 22), wake
  events (lines 20–26), what every poll does (section 2, lines 31–49), the plan claim heartbeat
  (line 71), the Merge Train follow-up wait (lines 73–74), scheduled repo jobs (section 5, lines
  81–95) and the human-facing rhythm (section 6, lines 97–103). A later commit `a40f47080` fixed
  breaks in `TIMINGS.md`, but every landing fact the state page states still holds at the tip.
- **Memory jogger and channel page.** `docs/agent/MEMORY_JOGGER.md:16` names the shared timings
  page as a link, and line 25 says the wire and the Dev chat box artifact are read at every poll.
  `docs/agent/team/CHANNEL.md:52-53` says the wire and the Dev chat box artifact are read at
  every poll, and lines 75–77 mark the wake-by-mail recipe heading and opening line intended and
  untested. The old "couple of times a day" wording is gone.
- **Guard and wiring.** `scripts/verify-timings.ts` compares every section 5 cron row with the
  workflows in both directions, checks the land-queue `queue-*` push trigger and `*/5 * * * *`
  cron against the workflow triggers, and fails when a prefixed backticked source path in the
  page is gone (its own scope is the section 5 rows, land-queue triggers and prefixed paths; the
  page's summary matches that scope). It is wired into `package.json:47`, `scripts/gates.json:21`,
  `.github/workflows/ci.yml:281` and `scripts/README.md:95`. `src/domain/__tests__/timingsPage.test.ts`
  has the 5 stated cases: real page passes, cron drift fails, missing scheduled workflow fails,
  land-queue trigger drift fails, and a gone named source path fails. `npm run verify:timings`
  passes and all 5 focused tests pass.
- **README state rows.** `docs/README.md:47` and `docs/agent/README.md:48` point at the state page
  with matching content: SPDX header and README row, every-poll wording, intended/untested
  wake-by-mail recipe, verifier scope, gates.json/CI/scripts README wiring and focused tests.
- **Wire entry.** `docs/agent/team/wire/bo.md:39-43` matches the landing work and the Merge Train
  landing, except for the repeated "gates ... untouched" claim counted above.
- **Not counted as a break.** The **Landed files** bullets are a summary, not a claimed
  exhaustive list: commit `1c3a2b517` also changed `KNOWLEDGE_BASE.md`, `docs/README.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`, the wire `bo.md` and `INDEX.md`, and added the state
  page itself. The page makes no false claim about not changing those files.

**What could not be checked.**

- The external `AskKim/staging` commit `21098b15e`, its `staging/agent-timings/TIMINGS.md` and
  `REVIEW_DECISIONS.md` contents are not in this repository (`git cat-file -e 21098b15e` fails),
  so Bo's calls and the source copy could only be checked against the landed tree pages, which
  agree on the commit and path.
- Whether the landing checks originally ran before commit could not be replayed; the guard and
  its 5 focused tests and the four docs checks were run at the tip and pass.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `df21e70d9e0773ba1c2ef3549f60d46b0ea4b65b`, fetched on 2026-12-18.
Target page `docs/agent/state/timings-page-1-2026-12-18.md`: 37 lines, 31 non-blank, 2,208 bytes.
Page landing commit `1c3a2b51795ebde257d43ff452922969489b9c3d`, parent
`f52b56547ff95bd625ab170666a57ad4c68fed2f`, merged by
`9ebf37706d01c39c7e77566c70323d38927c3eb6`. `git log --oneline -- docs/agent/state/timings-page-1-2026-12-18.md`
shows only `1c3a2b517`; `git merge-base --is-ancestor 1c3a2b517 9ebf37706` is true and
`1c3a2b517` is an ancestor of `origin/main`.

**Checks run.** All 37 target lines were read (`wc -l -c`, `rg -c '\\S'`); the cited TIMINGS,
JOGGER, CHANNEL, verifier, test, gates, CI, README and wire lines were read with `nl -ba`/`rg`;
`git show --name-status 1c3a2b517` shows 16 changed files; `git diff 1c3a2b517 -- scripts/verify-timings.ts src/domain/__tests__/timingsPage.test.ts`
is empty; `git show 1c3a2b517 -- scripts/gates.json .github/workflows/ci.yml` shows the added
gate and CI run; `npm run verify:timings` passes; `npx vitest run src/domain/__tests__/timingsPage.test.ts`
passes 5 tests; `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates` and `git diff --check` pass after this docs-only change. No target page,
rule, code, workflow or README row was edited.

**Break count.** 1: target line 35's "Not changed: master prompt, gates, ceilings and scorecard"
is false for "gates", contradicted by landing commit `1c3a2b517` changing `scripts/gates.json`
(line 21 adds `"verify:timings"`) and `.github/workflows/ci.yml` (line 281 runs
`npm run verify:timings`), and by the page's own lines 29–32. The same claim is repeated in the
wire entry `docs/agent/team/wire/bo.md:42`; it is counted once with target line 35.
