SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M4 C2 LostAndFoundPage coverage suite (2026-12-18)

## PART 1 — FOR HUMANS

Row M4 C2 of `workorder-coverage-repo-sweep-3` is done with no source change. The row named an
empty state, a failed restore and a record another tab already restored, but this page has none of
those — they live in the restore and sync screens. What was really dark was the page's own edges:
a browser with no `localStorage`, a device record with no verdict, a structured-data panel that
unmounts before its read answers, a host with no `navigator`, a row marked twice, and the merge
between the committed seen log and the device log. The file moved from 95.28/87.14/92.11/96.81 to
98.11/97.14/94.74/97.87. Two cut-off statements and two functions (uncalled helpers and an
impossible union fallthrough) stay dark and are written down in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `0afdf8025d26f1fdb956c6fc` (claim `c0afdf8`), branch
  `freebuff/0afdf8025d26f1fdb956c6fc`, plan `workorder-coverage-repo-sweep-3` in `AskKim/A3-5`.
- **What is done:** extended `src/components/__tests__/lostAndFoundPage.render.test.tsx` (6 added,
  19 tests) for the browser with no `localStorage` (82, 94), marking one row twice (384), a device
  record with no verdict (345), a structured-data read that answers or fails after unmount (145,
  148), and the offline panel on a host with no `navigator` (197). Added
  `src/components/__tests__/lostAndFoundPageRepoLog.render.test.tsx` (3 tests) with an edge fixture
  for the raw import `adminSeenLog.json?raw`, holding committed rows (one newer than the device
  mark, one older, one without a verdict), which reaches the `This device: <date>` badge and the
  merge ordering (345, 348). The page module is never mocked.
- **Measured pair:** `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/LostAndFoundPage.tsx`
  before (231 files, 2,678 tests): statements 95.28 (101/106), branches 87.14 (61/70), functions
  92.11 (35/38), lines 96.81 (91/94). After (232 files, 2,687 tests): statements 98.11 (104/106),
  branches 97.14 (68/70), functions 94.74 (36/38), lines 97.87 (92/94).
- **Stays dark, with the reason:** 227-228 (`demoWipedContext`) and 240 (`noopAsync`) are uncalled
  helpers with no caller anywhere in `src/`; 259 false arm and 275 (`return null` in `DemoView`)
  cannot run because the demo union has only three handled values; 143 right arm (`textContent ??
  ''`) cannot fire because `textContent` on an element is always a string. Recorded in
  `docs/agent/rules/COVERAGE.md`.
- **Files touched:** `src/components/__tests__/lostAndFoundPage.render.test.tsx`,
  `src/components/__tests__/lostAndFoundPageRepoLog.render.test.tsx`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, `docs/README.md`,
  `docs/agent/README.md`, this state page.
- **No other changes:** no source, gate, floor, budget, prompt, deploy file, `AskKim/Pedigree` or
  live-deploy file changed.
