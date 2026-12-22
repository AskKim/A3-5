SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — S6 portability proof and written rule, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `S6`, row in `AskKim/staging` `plans/handoff-opfs-sahpool-hardening.yaml` (`src/engine/storage/resilientStorageAdapter.ts + src/engine/storage/README.md + THIRD_PARTY_NOTICES.md`).

## PART 1 — FOR HUMANS

### What changed

A new test proves a portable bundle round-trips from a pool driver to `sql.js` and back, with the
`driver` field preserved on every export. A new `src/engine/storage/README.md` states the
snapshot-as-interchange rule and the driver roles. `THIRD_PARTY_NOTICES.md` carries the
`@sqlite.org/sqlite-wasm` (Apache-2.0) licence line. `KNOWLEDGE_BASE.md` was regenerated.

### Proof

`npx tsc --noEmit` pass; focused tests pass (`portableBundlePortability.test.ts` 1 test,
`lanWebRtcTransport.test.ts` 18 tests); `npm run verify:gates` pass; `npm run verify:readmes` and
`npm run verify:knowledge-base` pass; `npm run build` and `npm run verify:chunks` pass;
`git diff --check` clean. No app behaviour change, no new dependency, no fallback path deleted.

## PART 2 — FOR AI / DEVELOPERS

- **New files:** `src/engine/storage/README.md`, `src/engine/storage/__tests__/portableBundlePortability.test.ts`.
- **Changed:** `THIRD_PARTY_NOTICES.md`, `KNOWLEDGE_BASE.md`, `docs/README.md`.
- **Staging / wire:** S6 row marked `[DONE]`; dana wire line appended.
