SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing timing state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/landing-timing-2026-12-18.md`](../state/landing-timing-2026-12-18.md)
on fresh `origin/main` `34d731369` (`34d731369ac9a06cfbdd8e2bd22804ce2c427c60`), fetched on
2026-12-18. The tip moved during the read to `bbc4a59bf` (`bbc4a59bfa8e6cee06054654783afb5c9f1013bc`);
the target page is unchanged at both tips, and the README row and wire line refs below are at the
later tip. All 114 lines (87 non-blank, 6,004 bytes) were read. The page was added in `d16f2e697`
(`d16f2e69798527b4bb8be9b6eb1fb33aead1509a`, parent `36d610969`), at 2026-12-18 18:27:49 UTC, and
has not changed since. The target page, code and README rows were not edited; only this findings
page, one row in each README and one wire entry are added.

**Result: 6 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `063df5c73`, commit `d76dbe455`).** All 6 breaks are fixed in [`docs/agent/state/landing-timing-2026-12-18.md`](../state/landing-timing-2026-12-18.md): the enqueue time is 18:10:46.934 UTC and the duration is 4 min 18.5 s to LANDED (4 min 16.1 s to main push); fix `2a9aa60dc` landed at 18:06:54.3 UTC and pushed 18:06:55 UTC; the reflow gate step is 47 s with the separate browser-install step 13 s; install range is 2–5 s; **Files touched by this landing** now includes generated `KNOWLEDGE_BASE.md`; and housekeeping says `c288e51b2` is on `main` as an ancestor of `c6b303737`, with only `e4199957` not on `main`. Both state-page README rows now say 4 min 18.5 s enqueue→LANDED (4 min 16.1 s to main push). The old wire entry is left as written history and a new chats wire entry records this fix. The break count stays 6 and the read below is kept as written.

| # | Lines | What the page says | What is true at the tip | Proof |
| --- | --- | --- | --- | --- |
| 1 | 8, 13, 36–37, 46, 87; README `docs/README.md:65`, `docs/agent/README.md:61`; wire `chats.md:452` | Enqueued `queue-1797617446934-c6b3037` at **18:10:49.934** (branch timestamp `1797617446934` ms); enqueue to merged **4 min 15.5 s** to LANDED (4 min 13 s to main push); headline and longest-phase list say about **4 min 15 s**; both README rows and the wire entry repeat 4 min 15 s (wire also repeats 18:10:49.934). | `1797617446934` ms converts to **2026-12-18 18:10:46.934 UTC**, not 18:10:49.934. From 18:10:46.934 to the train log's `LANDED` at 18:15:05.4799516 is **4 min 18.5 s** (258.546 s), and to the 18:15:03 main push is **4 min 16.1 s** (256.066 s). The 18:15:05.48 LANDED, 18:15:03 push and 18:10:51 queue-run times themselves match. | `node -e "console.log(new Date(1797617446934).toISOString())"`; GitHub run `50357535437` has `head_branch` `queue-1797617446934-c6b3037`, created 18:10:51, cancelled 18:11:37; drain step log of job `155350563363` has `Processing` 18:11:11.7142508 and `LANDED` 18:15:05.4799516; CI run `50358321464` created 18:15:03; `nl -ba docs/agent/state/landing-timing-2026-12-18.md \| sed -n '8p;13p;36,37p;46p;87p'`; both README rows and `nl -ba docs/agent/team/wire/chats.md \| sed -n '452p'`. |
| 2 | 30 | Fix prerequisite `2a9aa60dc` "landed on `main` at 2026-12-18 18:07:07 UTC." | The Merge Train drain log for run `50355305404` (job `155345319360`, step 9) shows `LANDED queue-1797615012211-2a9aa60dc (2a9aa60) -> main (c2e6d2d)` at **18:06:54.3025781 UTC**; main CI run `50356807353` was created at **18:06:55 UTC**; merge commit `5e3ff6424` has committer time **18:03:05 UTC**. No landing or push event at 18:07:07 is found. | Downloaded drain step log lines 23–29; GitHub run `50356807353` created 18:06:55Z; `git show -s --format='%H %ad %cd %s' --date=iso-strict 5e3ff6424 2a9aa60dc`; `git log --first-parent --format='%h %ad %s' --date=iso-strict --reverse 5e3ff6424..origin/main \| head -12`. |
| 3 | 65 | Under "Key steps (Actions step timestamps)": "Crawl-surface check: 1 s; reflow-browser gate: 60 s; Pages subpath build: 1 s." | The reflow step `Verify every screen reflows at 400% and 200% zoom` ran **18:20:31→18:21:18 = 47 s**. A separate preceding step, `Install the headless browser the reflow gate drives`, ran **18:20:18→18:20:31 = 13 s**; 60 s is their sum, not the gate step time. Crawl-surface check (1 s) and Pages subpath build (1 s) are right. | GitHub run `50358321464` job `155354060530` steps 53–56; workflow `.github/workflows/ci.yml` at `010a83582` lines 229–238. |
| 4 | 89 | "Install (3–5 s), typecheck (4–7 s), build (1–3 s), bundle and size checks (5 s) are short." | Install is **2–5 s**: the deploy build job's `Install dependencies` step ran 18:19:20→18:19:22 = **2 s**, as the page itself says at line 80; CI Test install was 3 s, Build & Size install 5 s and Merge Train install 5 s. The other ranges are right. | GitHub run `50358992868` job `155355997890` step 4; run `50358321464` jobs `155354060530` step 5 and `155354061060` step 4; run `50357367994` job `155350563363` step 7; page line 80. |
| 5 | 104–106 | "**Files touched by this landing**" lists only `src/utils/__tests__/virtualWindow.test.ts` and the 5 docs files of the docs landing. | The test landing also changed generated **`KNOWLEDGE_BASE.md`**: commit `c288e51b2` changed `KNOWLEDGE_BASE.md` (2 lines) and the test file; queue tip `c6b303737` changed `KNOWLEDGE_BASE.md`; auto-commit `010a83582` changed `KNOWLEDGE_BASE.md`. `git diff --name-only d1e5ba9bf^1 010a83582` shows `KNOWLEDGE_BASE.md` and the test file. The docs landing `d16f2e697` did change exactly the 5 listed docs files. | `git show --stat c288e51b2 c6b303737 010a83582`; `git diff --name-only d1e5ba9bf^1 010a83582`; `git show --name-only --format= d16f2e697`. |
| 6 | 111–112 | "`failed-1797612132455-c288e51` and `failed-1797615146642-e419995` kept (their commits are not on `main` as the original queue tips; `c288e51b2` content landed in `c6b303737`)." | Both failed branch refs exist: `failed-1797612132455-c288e51` points at `c288e51b2` and `failed-1797615146642-e419995` at `e4199957`. **`c288e51b2` is on `main`** and is an ancestor of `c6b303737` (`c288e51b2` → `9fcfb6923` → `364548a12` → `c6b303737` → `d1e5ba9bf` → `010a83582` → `origin/main`); only `e4199957` is not on `main`. | `git ls-remote --heads origin \| rg 'failed-1797612132455\|failed-1797615146642'`; `git merge-base --is-ancestor c288e51b2 origin/main` (yes) and `e4199957 origin/main` (no); `git show -s --format='%h %p %s' c288e51b2 9fcfb6923 364548a12 c6b303737`. |

**What matched.**

- **Page shape and history.** 114 lines, 87 non-blank, 6,004 bytes; SPDX lines 1–2; PART 1 and
  PART 2; title and date. `d16f2e697` is the only history entry for the page, parent `36d610969`,
  committed 2026-12-18 18:27:49 UTC.
- **Test and commit chain.** `c288e51b2` exists (parent `8d9566c77`) and adds exactly the quoted case
  `"clamps a negative scroll offset to the top with default overscan"` at
  `src/utils/__tests__/virtualWindow.test.ts:54`; the file has 5 tests at that commit and at the
  tip, and `npx vitest run src/utils/__tests__/virtualWindow.test.ts` passes 5/5. No source file
  changed. Queue branch `queue-1797617446934-c6b3037` with tip `c6b303737` is the head branch/sha
  of GitHub run `50357535437` and is the second parent of landing merge `d1e5ba9bf`; auto-commit
  tip `010a83582` is its child. Deploy tip `23006a8f5` includes `010a83582`.
- **Fix prerequisite and root cause.** `2a9aa60dc` sets `DEV_PAGES_REPO: ''` in the release half
  of `scripts/verify-audit-budget.ts` and adds `isReusableKeeperManifest` (`devPreview === false`)
  to `scripts/verify-bundle-budget.ts`, matching the stated root cause and the keeper budget page.
  `2a9aa60dc` is an ancestor of the test queue tip `c6b303737`, so the test landing ran with the
  fix. The duplicate fix branch `queue-1797615146642-e419995` has kept ref
  `failed-1797615146642-e419995` at `e4199957` (not on main; it changed
  `scripts/verify-audit-budget.ts`, `src/domain/__tests__/windowsGates.test.ts` and
  `KNOWLEDGE_BASE.md`). `DEV_PAGES_REPO` is passed to the drain from the workflow env.
- **Runs, jobs and steps that matched.** Queue run `50357535437`: created 18:10:51, updated
  18:11:37, conclusion `cancelled`, zero jobs. Landing run `50357367994`: created 18:09:58, job
  `155350563363` started 18:10:45, install 18:11:00→18:11:05 (5 s), drain step
  18:11:05→18:18:40 (455 s); train log `Processing` 18:11:11.7142508 and `LANDED`
  18:15:05.4799516. CI run `50358321464`: created 18:15:03, updated 18:21:22 (6 min 19 s,
  success); jobs `155354060530` 18:16:06→18:21:21 (315 s), `155354061060` 18:16:07→18:16:39
  (32 s), `155354061049` 18:16:20→18:16:43 (23 s); steps install 3 s, unit suite 207 s, gate block
  28 s, typecheck 4 s, root build 1 s, crawl 1 s, Pages subpath build 1 s, Build & Size install
  5 s, keeper build 3 s, `verify:audit-budget -- --build` 4 s, both bundle-budget directions 5 s.
  Deploy run `50358992868` on `23006a8f5`: created 18:18:40, updated 18:23:52 (5 min 12 s,
  success); jobs guard 13 s, build 263 s, deploy 10 s; steps install 2 s, domain tests 225 s,
  typecheck 7 s, Bun subpath build 3 s, Deploy to GitHub Pages 6 s. The page's run/job ids and
  those times match GitHub.
- **README rows and wire entry.** `docs/README.md:65` and `docs/agent/README.md:61` point at the
  state page and match its facts, except both repeat the wrong 4 min 15 s (break 1). The wire entry
  `docs/agent/team/wire/chats.md:450-455` matches the landing, except it repeats 18:10:49.934 and
  4 min 15 s (break 1); its `Ref: Ref:` and `Do not repeat: Do not repeat:` labels are duplicated
  text only.
- **Not counted.** Landing run `50357367994` and job `155350563363` ended `failure` at 18:18:42
  after the branch had landed; the page does not claim the run or job passed. The quarantined
  duplicate fix branch changed a script and test but never landed, so it does not contradict the
  landed-files claim at line 107. The "about 90 minutes" block was not independently timed.

**What could not be checked.**

- The historical local checks before queueing (focused vitest 5/5, `verify:gates`, `gen-preflight`,
  `verify:landing-tree`, `git diff --check`) cannot be replayed from the repository. The test file
  has 5 tests and passes at the tip now; `gen-preflight` is the Node script
  `prompts/preflight/uni/scripts/gen-preflight.mjs` (a Merge Train step label), not a package
  script.
- Local-only housekeeping in lines 112–114 — the local branch `freebuff/c28480b9ba4f73a97210e672`
  kept, temporary `/tmp` logs and `dist/` removed, no worktrees, and other chats' branches and plans
  untouched — cannot be verified from a fresh clone. Both remote `failed-*` refs are present.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `34d731369ac9a06cfbdd8e2bd22804ce2c427c60`, fetched on 2026-12-18;
tip moved during the read to `bbc4a59bfa8e6cee06054654783afb5c9f1013bc`, with the target page
unchanged and `docs/README.md:65`, `docs/agent/README.md:61`, `chats.md:452` at the later tip.
Target page `docs/agent/state/landing-timing-2026-12-18.md`: 114 lines, 87 non-blank, 6,004 bytes;
only history entry `d16f2e69798527b4bb8be9b6eb1fb33aead1509a` (parent
`36d61096958a428c709898152793654135e38c24`), on `origin/main`.

**Checks run.** All 114 target lines read and numbered with `nl -ba`; `git show --stat`,
`git diff --name-only`, `git merge-base --is-ancestor`, `git log --ancestry-path`, and
`git show -s --format='%P'` on `c288e51b2`, `c6b303737`, `d1e5ba9bf`, `010a83582`, `23006a8f5`,
`2a9aa60dc`, `5e3ff6424`, `d16f2e697`, `e4199957`; GitHub app fetched runs `50358321464`,
`50358992868`, `50357535437`, `50357367994`, `50355305404`, `50356807353`, and job/step timestamps;
downloaded drain step logs for job `155350563363` step 9 and job `155345319360` step 9; timestamp
conversion with Node; `npx vitest run src/utils/__tests__/virtualWindow.test.ts` passed 5 tests.
`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates` and
`git diff --check` pass after this docs-only change. No target page, rule, code or README row was
edited.

**Break count.** 6: enqueue timestamp and derived 4 min 15 s duration (also both README rows and
wire), fix landing time 18:07:07 UTC, reflow-browser step 60 s, install range 3–5 s, missing
`KNOWLEDGE_BASE.md` in **Files touched by this landing**, and the housekeeping claim that
`c288e51b2` is not on `main`.
