SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A2 (`src/app/ports/incomingFile.tsx`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A2 of `workorder-coverage-repo-sweep-3` is done with no source change. The new suite
`src/app/__tests__/incomingFilePortArms.test.tsx` (8 tests) drives the real port and proves the
three shapes the row named: a chosen file that is empty (an empty `File` from a launchQueue handle
and an empty shared-inbox entry with no content type), a native payload larger than the guard
allows (refused before `atob` runs), and a shared-inbox reader that rejects (returns an empty list
and leaves the entry in place). It also covers the two-file name sort, the launchQueue consumer
with no files, the service-worker share-intake observer installed once and applying a message, and
the web port's synchronous `readBytes` answering null.

The file moved from 93.19/87.83/87.50/93.84 to 97.95/94.59/95.00/97.69. Three statements stay dark
because two private helpers (`useIncomingFilePort`, `IncomingFilePortProvider`) are never exported
or called; two branch arms are defensive guards on values that are always truthy.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A2 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a2-incoming-file` from fresh `origin/main` `b6241ccbf`.
- **Changed files:** `src/app/__tests__/incomingFilePortArms.test.tsx` (new, 8 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-sweep-3-m8-a2-2026-12-18.md`, plus the wire append and rebuilt index. No source file changed.
- **Dark arms reached:** the two-file sort comparator (257), the missing content-type fallback (251-252), the share-intake observer install and message handler (293-299), the web port `readBytes` (325), the launchQueue consumer with no files (208), and the reader-rejection catch (258).
- **Fixture shapes:** a fake Cache API holding two shared entries (one empty with no content-type header, one JSON) and a response whose `arrayBuffer()` rejects; a native envelope over a custom base64 guard with `atob` spied; an empty native payload; a fresh module with a stubbed `launchQueue` consumer called with no files and with an empty `File`; a fresh module with a stubbed `navigator.serviceWorker`; and the real web port.
- **Proof command:** `npx vitest run src/app/ports/__tests__/incomingFilePort.test.ts src/app/__tests__/incomingFilePortArms.test.tsx --coverage --coverage.include=src/app/ports/incomingFile.tsx --coverage.reportOnFailure=true` (1 file, 30 tests before; 2 files, 38 tests after).
- **Measured pair:** statements 93.19 (137/147) to 97.95 (144/147), branches 87.83 (65/74) to 94.59 (70/74), functions 87.50 (35/40) to 95.00 (38/40), lines 93.84 (122/130) to 97.69 (127/130).
- **Remaining dark:** statements 372, 373, 383 and functions `useIncomingFilePort` and `IncomingFilePortProvider` (private helpers with no callers or exports); branch arms 176 and 314 (defensive guards on always-truthy shifted values) and 373 (unused helper). All recorded in `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
