SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the two wording jobs, 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for two small wording jobs: the full-storage sentence and the save-failure
wording record. Both were decided before the run, so nothing waited on a person.

Chat `cf3819d89390930eecbfa843`, branch `freebuff/cf3819d89390930eecbfa843`. No plan file in
`docs/plans/` covers this work, so there is no claim and no plan row to close.

- Done: a full browser store now shows the keeper `This app's storage in this browser is full. Free
  some space, or export a backup first.` The three checks that held the old sentence hold this one.
- Done: the findings page records the short line "Not saved. Open the warning." as settled by Bea's
  team ruling, not by Kim's approval. The sentence in the app did not change.
- In flight: the commit is landing through the merge train. Until `main` holds it, the work is not
  landed.
- Waits on whom: nothing.
- Files touched: `src/hooks/useWorkspaceStore.ts`, its three checks, `SAVE_FAILURE_VISIBILITY.md`,
  `V3_TAG.md`, the keeper-error message table, and this page.
- Next exact step: read `origin/main` and confirm the commit is in it.

## PART 2 — FOR AI / DEVELOPERS

- **The raise point:** the `quotaHit` branch of `reportPersistenceFailure` in
  `src/hooks/useWorkspaceStore.ts`. It sets `errorMessage`, which `src/App.tsx` draws in the save
  banner on every screen. `isQuotaExceededError` catches a `QuotaExceededError`, code 22 and any
  message with `quota` in it, so the keeper gets the sentence, not the browser's text.
- **Checks updated to the new sentence:** `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`,
  `src/hooks/__tests__/persistenceFailureReporting.test.tsx`,
  `src/hooks/__tests__/workspaceStoreFacadeResiduals.test.tsx`.
- **Job 2:** `docs/agent/findings/SAVE_FAILURE_VISIBILITY.md` now says the wording is settled by
  Bea's team ruling on 2026-12-14, and that it is not Kim's approval. `docs/agent/V3_TAG.md` says the
  same in its proved list. `src/components/SaveFailureNotice.tsx` still reads "Not saved. Open the
  warning."
- **In flight:** `npm run land` puts the commit on a `queue-*` branch; the train merges it and runs
  the gates. A quarantine keeps the commit on a `failed-*` branch.
- **Waits on whom:** nothing.
- **Files touched:** `src/hooks/useWorkspaceStore.ts`;
  `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`;
  `src/hooks/__tests__/persistenceFailureReporting.test.tsx`;
  `src/hooks/__tests__/workspaceStoreFacadeResiduals.test.tsx`;
  `docs/agent/findings/SAVE_FAILURE_VISIBILITY.md`; `docs/agent/V3_TAG.md`;
  `AskKim/buffy` `audits/KEEPER_ERROR_MESSAGES_2026-12-14.md`; `docs/README.md`;
  `docs/agent/state/wording-two-jobs.md`.
- **Next exact step:** `git fetch origin main && git merge-base --is-ancestor <commit> origin/main`.
  If it is not there, read the `failed-*` branch the train names, repair that gate on a new branch and
  land again.
