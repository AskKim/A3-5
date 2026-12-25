# Scripts Lint Setup — 2026-12-24T11:30Z — freebuff — freebuff/2cd3e7faa97e48a1c9ce1052 @ cb3769ebf

**Base:** `0ac2a1c550eee46141bcf338fc58b0c30682990c` (`origin/main` when this audit started, 2026-12-24T09:20Z).
**Fix tip after the six landings below:** `d9482d9e2139bc60d499389003db0e5038d0cbef` (last merge in this batch, 2026-12-24T10:40:03Z). Other work landed after it; this report is written against current `origin/main` `cb3769ebf`.
**Mode:** full sweep step `scripts-lint-setup`, round-2 audit and fix on `scripts/` and `checks/`. No ceiling or budget raised, no test skipped or narrowed, nothing under `prompts/` changed except this report, no manifest edit, no `AGENTS.md`, master prompt, deploy file or live-repo change.

## Verdict

SCORE: 100/100 — PASS (flagged=0 unresolved=0)

The scripts and helper gates now fail loudly when they cannot do their check. All six findings are fixed and on `main`: the seven Windows direct-entry guards compare real file paths; landing and guard scripts exit non-zero when git or remote reads fail; verifier and helper tools stop masking failures; the Merge Train runs `verify:syntax-floor` in its build checks; the exporter writes only under `export/`; and `lint:code` now scans `checks/` as well as `scripts/`.

Score rule: start at 100, minus 8 per open HIGH finding, minus 6 per open MED finding, minus 3 per open LOW finding, minus 10 while a required check is not verified. All findings are fixed and the checks in this report pass.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin main` | 0 | Current report-time `origin/main` = `cb3769ebf`; latest CI run `51568551451` completed success on that tip. |
| `npm run lint` | 0 | `tsc --noEmit` passed; 172 TypeScript files under `scripts/` and `checks/` are in the typecheck. |
| `npm run lint:code` | 0 | `oxlint --config .oxlintrc.json src scripts checks`; 1750 files, 824 warnings, 0 errors. |
| `npx vitest run src/domain/__tests__/verifyLiveDocs.test.ts src/domain/__tests__/cleanupFailedBranches.test.ts src/domain/__tests__/landStatusFreshness.test.ts src/domain/__tests__/landBatch.test.ts src/domain/__tests__/landBranchGuard.test.ts scripts/lib/__tests__/landingMerge.test.ts scripts/lib/__tests__/mergeIntegrityLegs.test.ts` | 0 | 7 files, 51 tests passed. |
| `npx tsx scripts/verify-wire-index.ts` | 0 | PASS — direct-entry guard runs on this platform. |
| `npx tsx scripts/verify-ask-index.ts` | 0 | PASS — direct-entry guard runs on this platform. |
| `npm run verify:gates` | 0 | PASS — every fast gate in the half is green (53 gates); coverage floor is run by `npm run verify`, not by this command. |
| `npm run verify:syntax-floor` | 0 | PASS — `es-check es2018` accepts 18 eager chunks from entry `index-DnXBvsXu.js`; SQLite driver chunk not present in this build. |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced. |
| `npm run verify:live-docs` | 0 | PASS — 409 docs pages named in `docs/agent/LIVE_DOCS.txt`. |
| `npm run verify:agent-config` | 0 | PASS — rules, generated files, scripts cited and rules receipt agree. |
| `npm run preflight:lint` | 0 | `PREFLIGHT_LINT_OK`; manifest valid (31 steps), generated files in sync. |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Manifest valid and generated files in sync. |
| `sh -n scripts/post-git-merge.sh` and `sh -n scripts/setup-browser-libs.sh` | 0 | Shell syntax valid (run on the fix tree before landing). |
| `node --check scripts/repo-guard.mjs` and `node --check scripts/android-build-remote.mjs` | 0 | Node syntax valid (run on the fix tree before landing). |
| `python3 -m py_compile scripts/export-repo-to-md.py` | 0 | Python syntax valid; temporary `scripts/__pycache__` was removed (run on the fix tree before landing). |
| `OUTPUT_DIR=docs python3 scripts/export-repo-to-md.py` | 1 | Refused with `Invalid output_dir: 'docs' — exports only write inside 'export/' ...`; no folder was cleaned. |
| `npm run verify:landing-tree` | 0 | PASS — clean landing tree and branch commits; run after this report was written. |
| `git diff --check` | 0 | Clean; run after this report was written. |

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| Windows direct-entry guards | All seven guarded scripts now use `path.resolve(fileURLToPath(import.meta.url))`: `scripts/ask-append.ts:118`, `scripts/ask-index.ts:49`, `scripts/wire-append.ts:104`, `scripts/wire-index.ts:48`, `scripts/verify-ask-index.ts:41`, `scripts/verify-wire-index.ts:41`, `scripts/verify-a11y-keyboard.ts:240`. |
| Landing-merge check | `scripts/verify-landing-merge.ts:37-41` exits 1 when no ref resolves instead of auditing nothing and passing. |
| Failed-branch cleanup | `scripts/cleanup-failed-branches.ts:432-458` records remote URL and branch-list failures in `errors`; `:510` suppresses the report publish when errors exist; `:528-532` makes the CLI exit 1. The library still returns the summary, so the existing test that keeps branches on doubt still passes. |
| Repo guard | `scripts/repo-guard.mjs:148-159` exits 2 when a pull-request base ref cannot be fetched or resolved. |
| Landing helper | `scripts/land.ts:116-140` treats failed `git status` or failed conflict-marker search as fatal exit 2; only `git grep` exit 1 (no match) stays clean. |
| Merge hook | `scripts/post-git-merge.sh:20-26` exits 1 and prints the `STALE RENDERS` block when the repository root cannot be found. |
| Live-docs verifier | `scripts/verify-live-docs.ts:61-73` throws when `git ls-files` fails inside a real `.git` checkout instead of treating tracked pages as pending. |
| Agent-config verifier | `scripts/verify-agent-config.ts:809-824` adds a problem when a real checkout cannot run `git status` while checking for an unloaded rules receipt. |
| Pre-merge check | `scripts/pre-merge-check.ts:290-299` fails exit 2 on a `git status` spawn error or non-zero status while checking stale renders. |
| Browser library setup | `scripts/setup-browser-libs.sh:78-99` fails when the unpacked library folder is missing, the Chromium binary is missing, `ldd` fails, or any library is still missing. |
| Android remote helper | `scripts/android-build-remote.mjs:147-172` returns a boolean from `listArtifacts`; a failed artifact list forces exit 1. |
| Merge Train build checks | `scripts/merge-train.ts:644-648` runs `verify:syntax-floor` after the build that `verify:audit-budget -- --build` leaves behind; fast gates use `--skip-build`. |
| Exporter output guard | `scripts/export-repo-to-md.py:246-252` rejects an absolute path, a `..` path, or any first path part other than `export` before the cleanup loop at `:280-289`. |
| Lint and typecheck coverage | `package.json:51` runs oxlint on `src scripts checks`; the unused `TRUE_UTC` constant in `checks/clock-skew-offline/clockSkewUnseenOffline.test.ts` is removed. |

### Accepted by design (not findings)

- Monitor scripts report findings in their output and keep exit 0 by design: `scripts/check-generated-files.ts`, `scripts/nightly-upkeep.ts`, `scripts/owner-register-digest.ts`, `scripts/orphan-docs-retired-cards.ts`, `scripts/weekly-doc-sweep.ts`. They are report producers, not gates; a gate wraps them where a red exit is needed.
- `verify:syntax-floor` prints SKIP when no built `dist/assets` exists. That is documented pre-build behavior; CI runs it after the build at `.github/workflows/ci.yml:388`, and the Merge Train now also runs it after its build.
- `verify-hidden-builds` deliberately flips hidden modules for the check and restores them. `verify-wire` keeps its documented skip when a ref cannot be read; the other wire guard now fails loudly.
- Shell and Python scripts have no permanent syntax gate in this repo. Manual `sh -n`, `node --check` and `py_compile` checks pass on every file changed here. Adding a permanent shell/Python toolchain gate is an owner toolchain decision and is not scored in this report.

## Findings

| # | Severity | Status | Finding, evidence and required fix |
| --- | --- | --- | --- |
| 1 | high | FIXED | **Seven direct-entry guards compared a `file://` URL with a drive path on Windows, so the CLI could skip its entry and exit 0.** Fixed in `d0cf290a62d1632f7062075ca3a7b818da8353b4` (merge `0ad4725fb54bb013b31c50a17f30341d61ac675c`): `scripts/ask-append.ts:118`, `scripts/ask-index.ts:49`, `scripts/wire-append.ts:104`, `scripts/wire-index.ts:48`, `scripts/verify-ask-index.ts:41`, `scripts/verify-wire-index.ts:41` and `scripts/verify-a11y-keyboard.ts:240` now import `fileURLToPath` and compare `fileURLToPath(import.meta.url)`. |
| 2 | high | FIXED | **Landing and guard helpers swallowed git and remote failures and looked green.** Fixed in `ccb6a2926c6bc60eee5229a3a06c7228b1cbe516` (merge `e9a2de3467e87cf0834816fe8e2a11eaded41136`): `scripts/verify-landing-merge.ts:37-41` fails exit 1 when no ref resolves; `scripts/cleanup-failed-branches.ts:432-458,510,528-532` records remote/list errors, skips publish and exits 1; `scripts/repo-guard.mjs:148-159` fails exit 2 when the PR base cannot be fetched; `scripts/land.ts:116-140` fails exit 2 on unreadable status or conflict-marker search; `scripts/post-git-merge.sh:20-26` exits 1 with the `STALE RENDERS` block when the top level cannot be found. |
| 3 | med | FIXED | **Verifier and helper tools masked failures and could pass silently.** Fixed in `cee710bf5c857d8e40382888e962aa14b76895bd` (merge `8c8e039627277ef9560dbc8fb826d86db5fd490f`): `scripts/verify-live-docs.ts:61-73` throws on `git ls-files` failure; `scripts/verify-agent-config.ts:809-824` reports a failed `git status`; `scripts/pre-merge-check.ts:290-299` fails exit 2 on a status spawn error; `scripts/setup-browser-libs.sh:78-99` fails on missing library folder, missing Chromium, failed `ldd`, or missing libraries; `scripts/android-build-remote.mjs:147-172` returns success only when `--artifacts` listing succeeds. |
| 4 | med | FIXED | **Merge Train build checks skipped the deferred `verify:syntax-floor` check.** Fixed in `ff86d6a3494f3a9a7eaa92fd2f1623fa38639a08` (merge `9ee7d9b9ae8746aea7b779a86aab8db8b0d758e7`): `scripts/merge-train.ts:644-648` adds `verify:syntax-floor` right after the keeper `dist` build that `verify:audit-budget -- --build` leaves, before bundle-budget checks. |
| 5 | med | FIXED | **`export-repo-to-md.py` cleaned the contents of any folder named by `OUTPUT_DIR`, including folders outside `export/`.** Fixed in `e54138c9f09e510214f765da2b152e0d4093f6e5` (merge `ff1ebc7439a2d9dae7505ff094e159bca4bdacb7`): `scripts/export-repo-to-md.py:246-252` rejects absolute, parent-traversal and non-`export` output paths before the cleanup loop at `:280-289`. |
| 6 | low | FIXED | **`lint:code` did not scan `checks/`, and `checks/` carried an unused constant.** Fixed in `f8a8a8525498900a190e85b7d666460848916657` (merge `d9482d9e2139bc60d499389003db0e5038d0cbef`): `package.json:51` now runs `oxlint --config .oxlintrc.json src scripts checks`; the unused `TRUE_UTC` in `checks/clock-skew-offline/clockSkewUnseenOffline.test.ts` was removed, and `KNOWLEDGE_BASE.md` was regenerated for the `lint:code` row. |

## Fix landing log

| Finding | Commit | Merge onto main | Landed |
| --- | --- | --- | --- |
| 1 | `d0cf290a62d1632f7062075ca3a7b818da8353b4` | `0ad4725fb54bb013b31c50a17f30341d61ac675c` | 2026-12-24T10:00:07Z |
| 2 | `ccb6a2926c6bc60eee5229a3a06c7228b1cbe516` | `e9a2de3467e87cf0834816fe8e2a11eaded41136` | 2026-12-24T10:32:05Z |
| 3 | `cee710bf5c857d8e40382888e962aa14b76895bd` | `8c8e039627277ef9560dbc8fb826d86db5fd490f` | 2026-12-24T10:39:55Z |
| 4 | `ff86d6a3494f3a9a7eaa92fd2f1623fa38639a08` | `9ee7d9b9ae8746aea7b779a86aab8db8b0d758e7` | 2026-12-24T10:39:58Z |
| 5 | `e54138c9f09e510214f765da2b152e0d4093f6e5` | `ff1ebc7439a2d9dae7505ff094e159bca4bdacb7` | 2026-12-24T10:40:00Z |
| 6 | `f8a8a8525498900a190e85b7d666460848916657` | `d9482d9e2139bc60d499389003db0e5038d0cbef` | 2026-12-24T10:40:03Z |

Findings 2–6 were landed in one Merge Train batch as five separate commits and five separate merge commits. No ceiling or budget file was edited. The existing cleanup test was not changed; the CLI now exits non-zero while the library keeps its tested fallback.

## Unresolved

None for scored findings.

## Files Changed

- `scripts/ask-append.ts`, `scripts/ask-index.ts`, `scripts/wire-append.ts`, `scripts/wire-index.ts`, `scripts/verify-ask-index.ts`, `scripts/verify-wire-index.ts`, `scripts/verify-a11y-keyboard.ts` — Windows-safe direct-entry guards (finding 1).
- `scripts/verify-landing-merge.ts`, `scripts/cleanup-failed-branches.ts`, `scripts/repo-guard.mjs`, `scripts/land.ts`, `scripts/post-git-merge.sh` — loud failure on git and remote read failures (finding 2).
- `scripts/verify-live-docs.ts`, `scripts/verify-agent-config.ts`, `scripts/pre-merge-check.ts`, `scripts/setup-browser-libs.sh`, `scripts/android-build-remote.mjs` — no masked verifier and helper failures (finding 3).
- `scripts/merge-train.ts` — `verify:syntax-floor` in the Merge Train build checks (finding 4).
- `scripts/export-repo-to-md.py` — exporter output confined to `export/` (finding 5).
- `package.json`, `checks/clock-skew-offline/clockSkewUnseenOffline.test.ts`, `KNOWLEDGE_BASE.md` — oxlint covers `checks/`, unused constant removed, generated table synced (finding 6).
- `prompts/preflight/uni/reports/scripts-lint.md` — this round-2 report. No manifest edit, no test change, no `AGENTS.md`, master prompt, deploy file or live-repo change.

SEVERITY: crit=0 high=0 med=0 low=0 info=0

Estimated Scripts Lint Setup: 100/100 — all six findings are fixed and on `main`, and the lint, typecheck, focused tests, fast gates, syntax floor and report checks pass.
