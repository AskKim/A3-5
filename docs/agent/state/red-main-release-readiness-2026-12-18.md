SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — red main release-readiness test on 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and base.** Urgent fix on fresh `origin/main` (`f9883a435`), branch
  `fix/red-main-release-readiness`. CI run `50388023329` on main `1868ab75f` (and run
  `50385143250` on `b6da6ced7`) failed the job "Test, Typecheck & Build" at the step
  "Verify no unit test fails that is not on the known-red list".
- **What failed.** One unlisted failing test:
  `src/domain/__tests__/releaseReadiness.test.ts > IMP-053 release readiness — version sync, calendar math, worker freeze & prompt governance IMP-062: keeps NODE_ENV=production scoped off npm install in build-android-apk.yml and disables cache on status.json in Android wrapper`.
- **Why.** `b51016212` (ci(workflows): unify Windows installer build and share platform setup)
  moved the Android install and PWA build steps out of `build-android-apk.yml` into the shared
  `reusable-platform-setup.yml`. The test still searched `build-android-apk.yml` for the old
  step names `Install PWA dependencies` and `Build production PWA bundle`, so its anchors were
  not found. The behavior itself did not regress: in the shared workflow the install step still
  has no `NODE_ENV: production`, and the build step `Build the PWA at the root base` still sets
  `NODE_ENV: production`.
- **Fix.** Test-only. The test now asserts that `build-android-apk.yml` calls the shared
  `reusable-platform-setup.yml`, then checks the same `NODE_ENV: production` scope on the
  `Install dependencies` and `Build the PWA at the root base` steps in that shared workflow.
  The `status.json` no-cache check in `PedigreeAssetPathHandler.kt` is unchanged. No assertion
  was removed or loosened.
- **Known-red list.** Not changed: `docs/agent/known-red-tests.json` stays `[]`.
- **Proof.** Focused `npx vitest run src/domain/__tests__/releaseReadiness.test.ts`: 8/8 passed.
  `npx tsc --noEmit` exit 0. `npm run verify:gates` PASS (after the doc rows); see PART 2 for
  the full check list and push result.
- **Never touched.** `docs/agent/known-red-tests.json`, `prompts/`, the master prompt, the
  scorecard, deploy files and `AskKim/Pedigree`.

## PART 2 — FOR AI / DEVELOPERS

**Failing test on `1868ab75f` before the fix:**

- `src/domain/__tests__/releaseReadiness.test.ts > IMP-053 release readiness — version sync, calendar math, worker freeze & prompt governance IMP-062: keeps NODE_ENV=production scoped off npm install in build-android-apk.yml and disables cache on status.json in Android wrapper` — `expect(installStepStart).toBeGreaterThan(-1)` fails because `Install PWA dependencies` is no longer in `build-android-apk.yml` after `b51016212`.

**Files changed.** `src/domain/__tests__/releaseReadiness.test.ts`, this state page,
`docs/README.md`, `docs/agent/README.md`, and one `bo` wire entry (via `wire:append`).

**Checks.** Focused `releaseReadiness.test.ts` 8/8; `npx tsc --noEmit` exit 0;
`npm run verify:gates` PASS; `verify:wire` and `verify:wire-index` PASS; `audit:docs -- --check`
PASS. No source behavior changed.
