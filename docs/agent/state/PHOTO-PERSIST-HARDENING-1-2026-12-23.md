SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# PHOTO-PERSIST-HARDENING-1 — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** PHOTO-PERSIST-HARDENING-1. Unused photos freed after animal delete; browser asked to keep storage once after first real save.

## PART 1 — FOR HUMANS

Ready to land: Bo ruled the new keeper sentence is `Removed N unused photos.` (singular `Removed 1 unused photo.`), and no toast shows for zero.

1. **Orphan photos on delete** — `src/hooks/workspaceStore/useAnimalsCrud.ts` (deleteAnimalsBatchAction) now runs `removeOrphanPhotosFromSnapshotPure` on a probe snapshot with deleted animals removed, deletes the resulting photo ids from the adapter, forgets them from the photo cache, and shows `Removed N unused photos.` (singular `Removed 1 unused photo.`) only when N is above zero. Added optional `deleteAnimalPhoto`/`deleteAnimalPhotosBatch` to `AnimalsCrudAdapter`.
2. **Persist at first save** — `src/hooks/workspaceStore/useStartupHydration.ts` now reads storage status with `checkStorageStatus()` instead of `requestPersistentStorage()`, so persist is not called at first run. `src/hooks/workspaceStore/slicePorts.ts` (`runMutation`) calls `navigator.storage.persist()` once per ports instance when it exists, ignoring its answer.
3. **Tests** — `src/hooks/__tests__/animalsCrud.test.ts`: orphan-free test and persist-once test. 33 tests pass.
4. **Generated** — `KNOWLEDGE_BASE.md` regenerated.

Checks: `npm run verify:gates` PASS, `npm run verify:landing-tree` PASS.

## PART 2 — FOR AI / DEVELOPERS

- Edited: `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/workspaceStore/slicePorts.ts`, `src/hooks/__tests__/animalsCrud.test.ts`, `KNOWLEDGE_BASE.md`.
- New keeper sentence (Bo ruled): `Removed N unused photos.` / `Removed 1 unused photo.`
- Bo ruled: verb `Removed`, singular `Removed 1 unused photo.`, and no toast when zero photos go.
