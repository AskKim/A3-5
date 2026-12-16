SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work job 18 — a cut-short JSON backup in the worker keeps its reason, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 18: one untested area given a deterministic check, with a failing case first.

**Area chosen:** restore of a damaged JSON backup on the real browser path — a file that starts
like a backup and stops partway. The findings pages already prove the refusal sentence with the
worker mocked (`RESTORE_ONTO_A_WORKSPACE.md`, `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`,
`DURABILITY_KILL_POINTS.md` DUR-2 for the SQLite byte cut). They did not prove it through the real
background worker that every browser uses.

**Broken input:** `cut-short.json` holding `{"animals":[{"id":"a1"` — a JSON backup cut off partway.

**Old behaviour:** in a browser the restore door hands the file to the archive worker. The worker
caught the `SyntaxError` and posted only its message, and the client rebuilt it as a plain
`Error`. The restore door checks the error class to decide whether the file really stopped
partway, so the keeper who picked a cut-short backup read:

> `"cut-short.json" could not be read as a backup. Nothing in your records were changed. Try that file again, or pick another backup.`

The truthful sentence — `"cut-short.json" is only half a backup: it starts like one and stops
partway.` — was reached only on the main-thread fallback and by the mocked test, not in a real
browser.

**New behaviour:** the worker now adds the thrown error's class name to a failure reply, and the
client rebuilds a `SyntaxError` when that name is `SyntaxError`. The same cut-short file now shows:

> `"cut-short.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.`

Nothing else changes: other worker failures are still plain `Error`s, the unsupported-operation
reply is unchanged, and no parser text reaches a keeper.

**Checks that pin it (red first, then green):**

- `names a cut-short JSON backup SyntaxError in the failure reply so the keeper is told it is half a backup` in `src/storage/__tests__/archiveAndImportWorker.test.ts` — drives the real worker handler with a cut-short JSON inspect request and expects `errorName: 'SyntaxError'`. Red: `expected undefined to be 'SyntaxError'`. Green: 13 passed.
- `keeps a cut-short backup that failed in the worker a SyntaxError, so the keeper reads the half-a-backup sentence` in `src/components/__tests__/importRestorePlainSentences.test.tsx` — a fake worker posts the failure reply to the real client and the test checks the rejected error is a `SyntaxError` and `describeUnreadableBackup` gives the half-a-backup sentence. Red: `expected Error: Unexpected end of JSON input to be an instance of SyntaxError`. Green: 10 passed (23 passed across the two files).

## PART 2 — FOR AI / DEVELOPERS

- **Root cause:** `src/storage/archiveAndImport.worker.ts` caught errors into
  `{ id, ok: false, error: err.message }`; `src/storage/offThreadWorkerClient.ts` rejected with
  `new Error(msg.error)`. `describeUnreadableBackup` in `src/components/hub/backupSentences.ts`
  requires `cause instanceof SyntaxError` (or no cause) to say "half a backup". Structured clone
  across `postMessage` kept the message but dropped the class.
- **Fix:** `ArchiveWorkerResponse`'s failure variant gains optional `errorName?: string`; the
  worker catch adds `errorName: err.name` when the thrown value is an `Error`; the client rejects
  with `new SyntaxError(message)` when `msg.errorName === 'SyntaxError'`, otherwise `new Error`.
  The unsupported-operation reply still has no `errorName`.
- **Files changed:** `src/storage/archiveAndImport.worker.ts`,
  `src/storage/offThreadWorkerClient.ts`, the two test files above.
- **Not changed:** no gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or
  `AskKim/Pedigree` file. No existing test was weaned or skipped.
- **Pre-existing tests that remain green:** the worker's exact-reply check for an unsupported
  operation, `posts the thrown message instead of crashing when a job fails`, the worker timeout
  tests, and the hub's mocked half-a-backup test.
- **What this does not prove:** a real browser was not driven with the production build for this
  change; the worker half and the client half are pinned separately in one process. The boot
  bundle budget is checked by `npm run verify:bundle-budget`.
