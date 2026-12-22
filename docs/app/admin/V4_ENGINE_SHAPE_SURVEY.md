SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V4 engine-shape survey

## PART 1 — FOR HUMANS

The team knew the engine split was coming, so much of the code already sits in the right shape. This
page records how much of that shape holds today, and where it drifts, before V4 moves any file. The six
survey rows that wrote it closed on 2026-12-12 and their order file was deleted. The survey only
measures and records. It changes no product code.

**Measured before the tag, not after it.** This page was measured on `80db5194` on 2026-12-12, before
`0.1.0-alpha.3` was tagged, and the tag still gates any extraction work.

## PART 2 — FOR AI / DEVELOPERS

**Measured:** 2026-12-12, on tip `80db5194` of `freebuff/bc3b47efd7a227297b03b4a4`. `git tag -l`
printed nothing, so `0.1.0-alpha.3` was **not tagged** at this measurement. That is a fact about this
dev copy, not about the live repository.

Each line below says how it was learned: **measured** (a command in this run), **read** (a file in this
run), or **not re-measured** (quoted from an older doc, unverified today). The six survey rows closed
against this page on 2026-12-12; a later measurement that contradicts a line here wins.

### 1. Where the shape holds

| Claim | Value today | How |
| --- | --- | --- |
| Non-test engine modules | 40 | measured (`find src/engine …`, `.test`/`.spec` excluded) |
| Non-test feature modules | 22 | measured (same, `src/features`) |
| `react` or `lucide-react` imports inside `src/engine` + `src/features` | 0 | measured |
| Upward imports from `src/engine`/`src/features` into `@domain`, `@app`, `src/storage`, `src/hooks`, `src/components` | 0 | measured |
| Relative `../features/` imports outside `src/features` | 0 | measured |
| Domain words in `src/engine` | 1, in a comment | measured — `src/engine/codecs/archiveAndCsvUtils.ts:349` names `src/domain/importers/pedigreeImportRouting.ts` |
| Relative `../engine/` import lines outside `src/engine` | 9, in 7 files | measured — see §2 |
| `import.meta` uses in `src/engine` | 1 | measured — `src/engine/storage/storageNamespace.ts:22` (explained at `:11`) |
| Module split recorded by `MODULES.md` | 74 framework (40 engine / 22 features / 12 utils) | read; the first two columns match today |

So the two halves that matter most — no React in the framework layers, and no upward import out of
them — hold with zero exceptions today. The drift is smaller and mechanical: imports, barrels, one
Vite reading, and work that has not run yet.

### 2. Where it drifts

**2.1 Seven files import the engine by relative path.** 9 import lines, all of them `import type` or
named imports from `../../engine/primitives/*`:

| File | Lines |
| --- | --- |
| `src/components/hub/useHubBackupActions.ts` | 47, 48 |
| `src/components/hub/HubImportsPanel.tsx` | 24 |
| `src/components/hub/HubBackupPanel.tsx` | 25 |
| `src/components/hub/useHubImportActions.ts` | 32 |
| `src/native/pedigreeBridge.ts` | 12, 13 |
| `src/domain/models/helpers.ts` | 11 |
| `src/domain/snapshotChecksum.ts` | 26 |

M2 row `B3` owns the sweep. It counts "21 relative cross-boundary imports"; today the engine half
measures 9 lines. The rest of that count was not re-measured.

**2.2 Seven barrel gaps, all still open.** Each entry was checked against the barrel file itself:

| Gap | Evidence |
| --- | --- |
| `trackedTransaction` unexported | `src/engine/storage/trackedTransaction.ts` exists; `src/engine/storage/index.ts` does not export it |
| `csvCells` unexported | `src/engine/codecs/csvCells.ts` exists; `src/engine/codecs/index.ts` does not export it |
| `icsReader` unexported | `src/features/ics-calendar/icsReader.ts` exists; `index.ts` exports `icsBuilder` only |
| `reminders` unexported | `src/features/reminders/index.ts` exists; `src/features/index.ts` omits it |
| `viewport` unexported and has no barrel | `src/features/viewport/` holds `zoomFocalPoint.ts` only |
| `render` has no barrel and is not exported | `src/engine/render/` holds `htmlDocument.ts` and `__tests__/`; `src/engine/index.ts` stops at `./codecs/archiveAndCsvUtils` |
| README/allowlist edits that go with the six above | `src/engine/README.md`, `src/features/README.md`, `src/domain/__tests__/modularLayerArchitecture.test.ts` |

M2 row `B4` calls this "7 barrel & audit gaps". Its symbol list matches the tree, with one wording
difference: it names `csvCells` as something to export from `archiveAndCsvUtils`. That file exports no
such symbol today; the codec lives in its own `src/engine/codecs/csvCells.ts`.

**2.3 One Vite reading inside the engine.** `src/engine/storage/storageNamespace.ts:22` reads
`import.meta.env.BASE_URL` to derive a storage prefix. It is the only `import.meta` use under
`src/engine`, and the module is not exported from `src/engine/storage/index.ts`. An extracted engine
would carry an app-build assumption it cannot resolve alone; `2026-12-07-split-by-protocol-not-by-read-write`
is the decision that says app-specific environment stays in Pedigree.

**2.4 The prep sets (measured 2026-12-12).** At that date `src/hooks/useKeyboardInset.ts` and
`src/utils/useSpeciesReset.ts` still sat in their pre-V4 places, `src/utils/googleCalendarClient.ts`
still held the Google Calendar transport, and no `src/features/google-calendar/` folder existed yet.
V4 B6 has since moved the transport to
`packages/engine/src/features/google-calendar/googleCalendarTransport.ts` and added the app binding
`src/app/pedigreeCalendarClient.ts`; `src/hooks/useSpeciesReset.ts` is now the app hook. The two
halves of each row (`M0` prep sets 1–5, `M2` `B6`) have since moved out of those pre-V4 places.

**2.5 Fixed lists one new screen must edit (E7).** Counted on 2026-12-21 against the tree on
`origin/main` tip `1377d7f7d`; 14 named lists, plus one new file in `src/components/routes/`.

| # | List | File:line | When it applies |
| --- | --- | --- | --- |
| 1 | `WorkspaceRoute` union | `src/hooks/workspaceStore/workspaceRoutes.ts:16` | always |
| 2 | `ROUTE_TITLES` | `src/hooks/workspaceStore/workspaceRoutes.ts:62` | always |
| 3 | `ROUTES` | `src/components/routes/index.tsx:74` | always |
| 4 | `ROUTE_VIEWS` | `src/components/routes/index.tsx:105` | always |
| 5 | `ROUTE_LABELS` | `src/components/routes/index.tsx:136` | always |
| 6 | new route module | `src/components/routes/<id>.tsx` (new file) | always |
| 7 | `CONTENT_MODULE_IDS` | `src/app/moduleHiderIds.ts:82` | content screen |
| 8 | `MODULE_STATUS` | `src/app/moduleHiderIds.ts:143` | always |
| 9 | `MODULE_OWNERS` | `src/app/moduleHiderIds.ts:519` | when owned by another module |
| 10 | `DEEP_LINKABLE_ROUTE_NAMES` | `src/domain/deepLinkRoutes.ts:16` | when a `?route=` link may open it |
| 11 | `APP_ROUTE_PLANS` | `scripts/reflow-app-routes.ts:110` | when no link may open it |
| 12 | `ROUTE_DESCRIPTIONS` | `src/app/routeHeadMetadata.ts:44` | always |
| 13 | `MODULE_TALKS_TO` | `src/app/moduleCrosstalk.ts:45` | always |
| 14 | `MODULE_SHARED_CODE` | `src/app/moduleSharedCode.ts:49` | always (gate-enforced) |
| 15 | `MODULE_CHANGELOG_COPY` | `src/app/moduleChangelog.ts:45` | always |

**Master:** the `WorkspaceRoute` union in `src/hooks/workspaceStore/workspaceRoutes.ts:16`. Every
other list above is a `Record<WorkspaceRoute, ...>` (or a list derived from it), so a missed entry
is a type error, not a quiet bug. Start every new screen there.

**Reach from outside the app:** none of the 15 is reachable from a package outside the app. All of
them live in `src/hooks`, `src/components`, `src/app`, `src/domain` or `scripts`; none is in
`src/engine` or `src/features`. A package outside the app could not reach any of them today. The four
a plugin could never reach at all are the route table (`workspaceRoutes.ts` + `routes/index.tsx`),
`MODULE_STATUS` (`moduleHiderIds.ts`), the deep-link allowlist (`deepLinkRoutes.ts`) and the crosstalk
map (`moduleCrosstalk.ts`).

### 3. Numbers these docs quote that the tree contradicts

| Doc | What it says | What the tree measured 2026-12-12 |
| --- | --- | --- |
| `docs/plans/handoff-v4-engine-extraction.yaml` `verified:` (2026-12-08) | 71 framework modules: 37 engine, 22 features, 12 utils | 74: 40 engine, 22 features, 12 utils |
| Same line | 21 relative cross-boundary engine/feature imports | 9 engine import lines, plus 0 relative `../features/` imports |
| Same line | 598 non-test modules | not re-measured |
| Same line | chunk budget 115 chunks / 631 static edges / 1,252 KiB boot | not re-measured |
| `docs/plans/handoff-v4-barrel-and-import-cleanup.yaml` | 213 `../utils/` imports, 34 `vi.mock` sites | not re-measured |

`MODULES.md` agrees with today's engine and feature counts. The master plan's `verified:` line was the
stale one and was re-counted on 2026-12-12 to 652 modules (74 framework: 40 engine, 22 features, 12
utils; 578 content) and 9 relative cross-boundary imports, so the module and import rows above now
agree with it; `M1` still re-baselines the rest.

### 4. What this page is not

- Not a plan: its six survey rows closed on 2026-12-12 and their order file was deleted.
- Not a refactor list: it records drift with a file and a line; M2 owns the fixes.
- Not a gate: nothing here blocks a landing. It is the written record the V4 extractor starts from.
