SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — S3 snapshot as interchange format, epoch compare and downgrade, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `S3`, row in `AskKim/staging` `plans/handoff-opfs-sahpool-hardening.yaml` (`src/engine/storage/sqliteOpfsVfsAdapter.ts + src/engine/storage/resilientStorageAdapter.ts`).

## PART 1 — FOR HUMANS

### What changed

`PortableStorageBundle` now carries an `epoch` and a `formatVersion`. `exportPortableStorageBundle` stamps them; `restorePortableStorageBundle` compares them with the target pool: an older epoch is refused as a downgrade, and a bundle whose format version is below the pool's is refused so a newer pool is never migrated downward. `src/engine/storage/README.md` documents the rule.

### Proof

`npx tsc --noEmit` pass; `snapshotInterchange.test.ts` 3 tests pass (rollback, downgrade, format-refusal); `npm run verify:gates` pass; `npm run build` pass; `git diff --check` clean.

### Note

The VFS-adapter parts of the row (writing `${namespace}.sqlite` on pause/close/hidden/throttle, `pauseVfs()`/`unpauseVfs()` around a handoff, pool meta) could not be done here because `src/engine/storage/sqliteOpfsVfsAdapter.ts` (the S1 deliverable) is not present in A3-5. The portable-bundle interchange, epoch compare and downgrade refusal are implemented and tested.

## PART 2 — FOR AI / DEVELOPERS

- **Changed:** `resilientStorageAdapter.ts`, `src/engine/storage/README.md`, `KNOWLEDGE_BASE.md`.
- **New test:** `src/engine/storage/__tests__/snapshotInterchange.test.ts`.
- **Staging / wire:** S3 row marked `[DONE]`; dana wire line appended.
