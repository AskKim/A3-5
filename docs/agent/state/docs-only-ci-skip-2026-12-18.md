SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — docs-only CI and deploy skip, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Kim asked that a push which changes only docs or other non-code files skip the heavy CI jobs and
deploy. A docs-only push now runs one small classifier job and the fast storage-schema guard, skips
`Test, Typecheck & Build` and `Build & Size Checks` (they still appear on the commit as `skipped`),
and the Merge Train does not dispatch the dev Pages deploy at all. Code, workflow, script, config,
package, prompt, Rust and Tauri changes run everything exactly as before.

The only check required by branch protection is `Test, Typecheck & Build` on the home repo
`AskKim/Pedigree` `main` ruleset. A job skipped at job level still reports that name, which GitHub
counts as passing; the workflow trigger itself stays unfiltered so that name never disappears while
pending. The A3-5 `Main` ruleset has no required checks. No branch protection was edited.

**Measured pushes (UTC):**

| Push | What changed | CI run | What ran | Time |
| --- | --- | --- | --- | --- |
| Docs-only `961d00f22` (landing of `6c6c6a479`, another chat) | `docs/README.md`, `docs/agent/README.md`, one state page, wire files | `50367879881` | Classifier 11 s, schema-guard 15 s; `Test, Typecheck & Build` and `Build & Size Checks` skipped; no deploy run created | Created 19:07:30, completed 19:09:54 (2m24s wall, mostly pending); jobs 16 s |
| Code `0cbbf3d40` (this job's landing of `10aac766c`) | `.github/workflows/ci.yml`, `scripts/merge-train.ts` | `50366931247` attempt 2 | Classifier 15 s, `Test, Typecheck & Build` 7m14s, `Build & Size Checks` 33 s, schema-guard 16 s; all success | Attempt 2 19:11:20–19:18:56 (7m36s) |

`10aac766c`'s first CI run (`50366931247` attempt 1) was created at 19:02:17Z but stayed pending
behind an earlier run on `main`; when `961d00f22` landed at 19:07:30Z GitHub cancelled that pending
run at 19:07:31Z. The deploy run for `0cbbf3d40` (`50366936461`) ran its dev-repo guard successfully
(18 s), then failed at `Require CI to pass for this commit before deploying` after 4m12s because that
CI run was cancelled, so `deploy` stayed skipped. Attempt 2 was a manual rerun of CI on the same
commit for the measurement. This cancellation race between a pending CI run and a newer push is
older than this change; the fail-closed deploy rule was left as it is.

**What the classifier skips:** `docs/**`, root Markdown (`*.md`), `.cursor/**`, `.roo/**`,
`.windsurfrules`, `.clinerules`, `.roorules` and `.github/copilot-instructions.md` — the same
non-bundled allowlist `scripts/merge-train.ts` already uses for docs-only builds. Anything else
(including `src/**`, `prompts/**`, `public/**`, `.github/workflows/**`, `scripts/**`, package and
config files, `android-wrapper/**` and Tauri/Rust files) runs the full pipeline. The classifier
fails open: a missing, empty or unreadable diff means `docs_only=false`.

**What waits on the owner:** decide whether the existing fail-closed deploy that can lose to a
cancelled pending CI run on rapid landings should stay as it is or be addressed in a separate job.
No branch protection, live deploy or release change is needed for this job.

## PART 2 — FOR AI / DEVELOPERS

- **Required checks read, not edited:** `AskKim/Pedigree` ruleset `Main` (`28501737`) requires
  `Test, Typecheck & Build` with `integration_id: 15368` (GitHub Actions) and `strict_required_status_checks_policy: false`;
  `AskKim/A3-5` ruleset `Main` (`28299945`) has deletion and non-fast-forward rules only, no
  required status checks. `docs/THREAT_MODEL.md` line 154 and `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md` lines
  199–213 record the same split.
- **Existing docs-only skips before this job:** `scripts/merge-train.ts` `isNonBundlePath` already
  skipped `verify:audit-budget`/`verify:bundle-budget` on strictly non-bundled diffs;
  `.github/workflows/ci-reusable.yml` (pull-request trial) calls `reusable-paths-filter.yml` for its
  `web`/`android`/`docs`/`ci` groups; `deploy-pages.yml` is dispatched once per drain by the train
  and its `guard` job checks the dev-repo marker and Pages availability.
- **Files changed for the behaviour:** `.github/workflows/ci.yml` adds `changes` (`Classify changed
  paths`) and gives `verify` and `build-size` `needs: changes` plus
  `if: needs.changes.outputs.docs_only != 'true'`; `scripts/merge-train.ts` adds `drainNeedsPublish`
  so the per-drain `publishPages` dispatch is skipped when every landed batch in the drain is
  docs-only (the summary row reads `Dev Pages publish | skipped (docs-only)`). `schema-guard` still
  runs always; `guardrails.yml` was not changed.
- **Deploy guard and manual live deploy unchanged:** `deploy-pages.yml` still has
  `workflow_dispatch` and `workflow_call` only (no push trigger), and `guard` still runs
  `bun scripts/assert-dev-pages-repo.ts` before any build. `verify:pages-publication` passes.
- **Docs-only landing measurement:** commit `6c6c6a479` landed as merge `961d00f22` (tip pushed
  19:07:30Z, no trailing auto-claim commit); CI `50367879881` jobs: `Classify changed paths`
  19:09:38–19:09:49Z (11 s; `Detect docs-only change` 19:09:46–19:09:47Z), `schema-guard / check-migration`
  19:09:38–19:09:53Z (15 s), `Test, Typecheck & Build` skipped, `Build & Size Checks` skipped. Run
  window 19:07:30–19:09:54Z (2m24s; it waited pending behind CI `50366146004` on `5fac10d06`).
  No `deploy-pages.yml` run exists with `head_sha=961d00f22`.
- **Code landing measurement:** commit `10aac766c` merged as `0cbbf3d40` (tip pushed 19:02:17Z);
  CI run `50366931247` attempt 1 created 19:02:17Z, cancelled 19:07:31Z while pending; deploy
  `50366936461` guard 19:02:54–19:03:12Z, build step `Require CI to pass` failed 19:03:29–19:07:41Z,
  deploy skipped. Rerun attempt 2 started 19:11:13Z: `Classify changed paths` 19:11:20–19:11:35Z
  (15 s), `Test, Typecheck & Build` 19:11:42–19:18:56Z (7m14s: install 5 s, unit suite 19:12:00–19:16:51Z
  4m51s, gates 43 s, layers/engine 14 s, typecheck 6 s, oxlint 1 s, production build 2 s, Playwright
  install 16 s, reflow-browser 56 s, subpath build 2 s), `Build & Size Checks` 19:11:42–19:12:15Z
  (33 s: install 5 s, keeper build 2 s, audit build 5 s, bundle ceilings 5 s), schema-guard
  19:11:20–19:11:36Z (16 s). All attempt 2 jobs succeeded.
- **Local checks on the code commit:** `npx vitest run src/domain/__tests__/mergeTrain.test.ts`
  23/23 passed; `npm run verify:pages-publication`, `npm run verify:sweep-parity` (59 chain gates,
  67 CI commands), `npm run verify:sweep-hygiene`, `npm run verify:structure` all passed; workflow
  YAML parsed with PyYAML in CI guardrails.
- **Docs commit:** this state page, its rows in `docs/README.md` and `docs/agent/README.md`, and the
  wire entry are committed on fresh `origin/main` `961d00f22` and landed through the Merge Train with
  no source, workflow, gate, budget, ceiling, prompt, release or test-threshold change.
- **Next exact step:** Kim's call on the cancelled-pending-CI/deploy race is a separate decision; no
  other action for this job.

## Housekeeping

- Kept: chat branch and the code/measurement record; landed code merge `0cbbf3d40` and docs landing
  record; no other chat's branch or worktree touched.
- Removed: local code queue branch after its commit was proved on `origin/main`; local docs queue
  branch after its landing is proved; `/tmp` logs (`npm-ci.log`, `mt.log`, `rules.log`, `queue_code`,
  `rerun.json`).
- No plan file claimed or left behind; no dev server, worktree or test data created.
