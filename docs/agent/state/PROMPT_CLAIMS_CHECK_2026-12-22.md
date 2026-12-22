SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# PROMPT-CLAIMS-CHECK-1 — the two unproven prompt claims settled — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `PROMPT-CLAIMS-CHECK-1`. Settle the two unproven claims from `docs/agent/findings/MASTER_PROMPT_FRESH_EYES_2026-12-22.md` (C28 and C50) without editing `prompts/master_system_prompt.md`.
**Base:** fresh `origin/main` `3325dc8d13de823ed738bc8e6d4c41091212b733` (`3325dc8d1`). `prompts/master_system_prompt.md` is byte-identical to that tip (`git diff --quiet origin/main -- prompts/master_system_prompt.md` exit 0).
**Untouched:** `prompts/master_system_prompt.md`, every rule page, memory ceiling and deploy file.

## PART 1 — FOR HUMANS

- **Claim (a), C28 — Landing Authority date — SUPPORTED, date 2026-12-01.**
  The earliest repo record is commit `45ae99f501a7b0cc6d2240fa009e08ebb0bec80c` (`45ae99f50`), author `AskKim`, dated `2026-12-01T15:41:07+00:00` (`2026-12-01`). Its subject is `feat(governance): let any agent land on main on its own judgement`, and its body starts `Owner policy 2026-12-01: an agent no longer asks for permission to commit, push or merge to \`main\` — it lands the work itself`. The same commit added the improvement entry `imp-383` with `decidedOn: '2026-12-01'`. The prompt parenthetical `(owner policy, 2026-12-01)` entered the prompt later (`e41e35f0a`, 2026-12-20), but the policy date it names is supported by the 2026-12-01 record. No prompt edit is needed for C28.
- **Claim (b), C50 — quota write cache purge — BREAK.**
  No `QuotaExceededError` write handler purges non-essential caches before retry. The write retry path purges OPFS `/tmp` only.
  The prompt sentence (line 48) asks the owner to approve this correction:
  - Current: `Catch \`QuotaExceededError\` on writes (purge \`/tmp\` and non-essential caches before retry).`
  - Proposed: `Catch \`QuotaExceededError\` on writes (purge \`/tmp\` before retry).`
  Or the owner may choose to add a cache purge to the write path instead; the prompt stays untouched until the owner rules.

## PART 2 — FOR AI / DEVELOPERS

### Claim (a) evidence

- Prompt line 30: `**Landing Authority (owner policy, 2026-12-01):**`.
- `git show 45ae99f50`: commit date `2026-12-01T15:41:07+00:00`; body line `Owner policy 2026-12-01: ...`.
- `git show 45ae99f50:src/domain/improvements/entries/imp-383.ts`: `decidedOn: '2026-12-01'` (the improvement registry was retired later in `a93e38dae`; the commit record remains).
- `git log -S 'owner policy, 2026-12-01' -- prompts/master_system_prompt.md`: earliest hit `e41e35f0a` (2026-12-20), which added the date label to the prompt.

### Claim (b) evidence — actual write path

- `src/storage/sqliteIdbPersistence.ts:149-177` — `executeIdbWriteWithQuotaRecovery`: catches `QuotaExceededError`, calls `purgeCaches()`, retries `writeOnce()` once.
- `src/storage/sqliteIdbPersistence.ts:210-246` — `idbSetAtomic`: its purge callback (`:216-231`) calls only the caller's `onPurgeTemp` (`:221-222`) and logs `purged OPFS /tmp caches before retrying once` (`:228`). It never calls `caches.delete` or `purgePrecacheCaches`.
- `src/storage/webSqliteAdapter.ts:174-176` — `purgePrimaryQuotaCaches` calls `purgeOpfsTmp().catch(() => null)` only; passed to `idbSet`/`idbSetAtomic` at `:779`, `:829-839`.
- `src/storage/databaseStore.ts:327` — primary IndexedDB write `idbSet(IDB_PRIMARY_KEY, bytes)` passes no cache-purge callback.
- `src/storage/capturedIdeasStore.ts:294-307` — `withQuotaRetry` calls `purgeOpfsTmp()` at `:301` only.
- Cache purges exist elsewhere, not in the quota write retry: `src/storage/sqliteIdbPersistence.ts:274-307` `purgeStaleBrowserCaches` (`caches.delete` at `:288`, called by diagnostics maintenance `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts:341` and crash reset `src/components/CrashErrorBoundary.tsx:396`), and `src/storage/pwaUpdateManager.ts:606-614` `purgePrecacheCaches` (update path only).
- `packages/engine/src/engine/storage/opfsStream.ts:651-668,708` (submodule `99f8df2cf727d8065fcbd9425a5a7be1649b47a1`) — `runOpfsWriteWithQuotaRetry`: on `isOpfsQuotaError` it calls `purgeOpfsTmp()` and retries `write()` once; no cache purge.

### Checks

- `npm run verify:gates` — result is in the turn reply and the wire entry.
- No source, test, gate, prompt, rule page, ceiling, deploy file or plan row changed. Only this page, the findings pointer, three doc index rows and one wire entry.

### Wire

- One `chats` wire entry added for this job.
