SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work job 18 — a cut-short JSON backup in the real worker keeps its reason, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 18 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *one untested area given a deterministic check, with a failing case first. Done when the check fails before the fix and passes after.*

**Area chosen:** restore of a damaged JSON backup through the real background worker, not a mocked restore door. The earlier restore checks proved the refusal sentence with the worker mocked or on the main-thread fallback; they did not prove the real worker reply keeps the error class the restore door reads.

**Defect id:** `BACKUP-WORKER-HALF-1`.

**Broken input:** `cut-short.json` holding `{"animals":[{"id":"a1"` — a JSON backup that starts like a backup and stops partway.

**Old behaviour:** the hub restore door hands the file to the archive worker. The worker caught the `SyntaxError` raised by the parser and posted only its message. The client rebuilt every failure as a plain `Error`, so `describeUnreadableBackup` could not tell that the file stopped partway. The keeper read:

> `"cut-short.json" could not be read as a backup. Nothing in your records was changed. Try that file again, or pick another backup.`

**New behaviour:** the worker failure reply now carries the thrown error class name when it is an `Error`, and the client rebuilds a `SyntaxError` when that name is `SyntaxError`. The same file now reaches the honest sentence:

> `"cut-short.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.`

**Failing case first (before the fix):**

- In `src/storage/__tests__/archiveAndImportWorker.test.ts`, `keeps SyntaxError on a cut-short JSON backup failure reply so the restore door says half a backup` failed: `expected { id: 'cut-short-json', …(2) } to match object { ok: false, errorName: 'SyntaxError' }` — the reply had no `errorName`.
- In `src/storage/__tests__/storageBacklogResiduals.test.ts`, `keeps a SyntaxError from the worker reply so the restore door can say half a backup` failed: `expected Error: Unexpected end of JSON input to be an instance of SyntaxError`.
- Red run: `Tests 2 failed | 93 skipped (95)`, exit 1.

**After the fix:** both files pass, 95 tests; `npx tsc --noEmit` exit 0; `npm run verify:gates` PASS; `npm run build` exit 0; `npm run verify:bundle-budget` PASS for the dev preview (base `/A3-5/`) and keeper (base `/`) trees. No gate, ceiling, budget, test count or other wording moved.

## PART 2 — FOR AI / DEVELOPERS

- **Base and branch:** fresh `origin/main` `0df4f93b8`, branch `freebuff/0235c0d7f343d1fc039b9708`.
- **Root cause:** `src/storage/archiveAndImport.worker.ts` caught errors into `{ id, ok: false, error: err.message }`; `src/storage/offThreadWorkerClient.ts` rejected with `new Error(msg.error || 'Archive worker failed.')`. Structured clone across `postMessage` kept the message but dropped the `SyntaxError` class. `describeUnreadableBackup` in `src/components/hub/backupSentences.ts` needs `cause instanceof SyntaxError` (or no cause) to say half a backup.
- **Smallest fix:** add optional `errorName?: string` to the failure variant of `ArchiveWorkerResponse`; in the worker catch add `...(err instanceof Error ? { errorName: err.name } : {})`; in the client reject with `new SyntaxError(message)` when `msg.errorName === 'SyntaxError'`, otherwise `new Error(message)`. The unsupported-operation reply still has no `errorName` and is unchanged.
- **Tests added:** the two tests named above. The worker test drives the real worker handler with a cut-short JSON inspect request and asserts the failure reply carries `errorName: 'SyntaxError'`. The client test sends that reply through the real client worker `onmessage` handler and asserts the rejected promise is a `SyntaxError`. The existing `describeUnreadableBackup` and hub restore tests still pin the half-a-backup sentence from a `SyntaxError`.
- **Generated file:** `KNOWLEDGE_BASE.md` regenerated with `npm run knowledge:write`; no other generated file changed.
- **Scope limits:** no real browser was driven for this fix; the worker and client are pinned in one process each. The boot bundle budget was checked in both directions, and no existing test was skipped, weakened or removed. No gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or `AskKim/Pedigree` file changed.
