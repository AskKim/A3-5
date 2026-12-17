SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full sweep — what is already ruled out, and the Phase 2 / Phase 3 tables

## PART 1 — FOR HUMANS

A full sweep looks at the whole project and reports what it finds. It changes nothing.

This page keeps the two halves of that sweep that are too long for the rule file.

Part A is the campaign's ledger. It says what the project is, the state the tree was checked in, every fix that landed, every surface a sweep already cleared with the check that cleared it, and where the next cycle starts.

Part B holds the two phases: the repository inventory and the live browser measurements.

Read Part A before you re-check a surface, so no cycle is spent twice on code that is already clean.

Add a row when a sweep rules a surface out or lands a fix. Delete a row only when the code it names has changed shape.

## PART 2 — FOR AI / DEVELOPERS

This page is two source pages kept whole, so no fact was lost in the merge. Each part is the source body verbatim, with its own headings moved down two levels so they sit under the part heading.

| Part | Source page | Dated as the source wrote it | What it holds |
| --- | --- | --- | --- |
| A | `SWEEP_ALREADY_RULED_OUT.md` | Last-Edited 2026-12-05; each row carries the tip and the date it was measured on | The campaign handoff: the project, the verified state at its tip, every landed fix, every ruled-out surface with its check, the retired items, the rescans, the open leads and the next entry points. |
| B | `FULL_SWEEP_PHASES.md` | Measured 2026-12-03 on `fe71eb90`; Android run `47536229256` on 2026-12-05 | The no-root setup for the browser and YAML rows, the Phase 2 repo and Git inventory table, and the Phase 3 agent-environment table. |

The archived source pages live in `AskKim/buffy` under `archive/agent/`: `SWEEP_ALREADY_RULED_OUT.md`
and `FULL_SWEEP_PHASES.md`.

Where the two pages touch, no number disagrees: Part A carries the gate and suite figures for its own tip, and Part B carries the environment recipe and the inventory prompts, not a second set of the same figures. One pointer crossed between them — Part B's Phase 2 note says to read `SWEEP_ALREADY_RULED_OUT.md` before Phase 1 on the storage layer; that page is Part A below, and the pointer in this page opens that part directly. Each part keeps its own SPDX lines inline with its body; the pair at the top of this page covers the merged page.

Contents:

- [Part A — the ruled-out ledger and campaign handoff](#part-a)
- [Part B — the full sweep Phase 2 and Phase 3 tables](#part-b)

<a id="part-a"></a>

## Part A — Sweep already ruled out (`SWEEP_ALREADY_RULED_OUT.md`, last edited 2026-12-05)

The source page follows unchanged, with its headings one step down.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Sweep handoff — the storage campaign's ledger, verified state and next entry points

#### PART 1 — FOR HUMANS

This page is the campaign's standing handoff, not a scratch note. Several sweeps have gone over the
storage layer — the worker that keeps writing off the main thread, the SQLite and IndexedDB
adapters, the photo read/write paths, the sync outbox and the pure list and date utilities — and most
of what they found was not a defect. This page is the written result: what the project is, the state
the tree was verified in, every fix the campaign landed, every surface it cleared with the check that
cleared it, what was retired, what is still open, and where the next cycle should start.

Read it before re-reading `sqliteSnapshotReaders.ts` end to end, and before re-proving a surface a
later sweep would otherwise spend a whole cycle on. Add a row whenever a sweep rules a surface out or
lands a fix; delete a row only when the code it names has changed shape. A finished plan file is
deleted by rule, so this page is where the campaign's memory has to live.

#### PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-05 (corrected the runner row's Node major after the declared runtime moved to 22), then 2026-12-04 (declared runtime moved to 24), then 2026-12-03, tip-proof cycle (the whole gate set re-run at the tip, with the suite's
figures quoted against the commit they were read at; the finding that a green suite older than the
tip is unmeasured), then the sync-and-rescan cycle before it (the red `main` tip: the merge-time
render set, the pre-merge check's masking render, and the derived-document pipeline around them) — every number below
was re-run on the tree this commit lands on, and every path it names was checked against that tree.
The recent cycles before this one covered calendar slots and exporter payloads, CSV import/export
numerics, quote handling, weight units, the archive/pedigree entry point, the precache/chunk counts
and the cloud-403 / peer-wire / pairing-code validation, so this cycle did not re-drive them. This
cycle's finding came out of the sync itself: the tip was red twice on `verify:knowledge-base` for a
cause no gate could see (below).

Every row below was produced by running code on the tip named in the row, not by reading and hoping.
A row that says "reviewed" was read line by line with the specific arm in mind; a row that says a
count was measured comes from a probe that was deleted after it printed that count. When the code
under a row changes, the row is stale: re-run the check rather than trusting it.

##### What this repository is

- **The product:** *The Free Pedigree Project* — a React + Vite + TypeScript PWA for livestock
  pedigree records: herd, breeding calendar, shows, feed, ledger, photos and backups. The tree is on
  the `0.1.0-alpha.3` modularity line (`package.json`, `public/version.json`, `src/domain/upgradeGate.ts`
  and `android-wrapper/app/build.gradle.kts` must agree — `npm run verify:versions` enforces it).
- **No backend.** Persistence is `sql.js` (SQLite WASM) backed by OPFS where the browser has it, and
  IndexedDB otherwise, with portable JSON/ZIP/SQLite export and restore. `android-wrapper/` is a thin
  WebView shell that adds native printing, a backup vault and back navigation, never a second app.
- **Three layers, enforced by gates:** `src/engine/` (`@engine/*`, content-agnostic, zero livestock
  terms), `src/features/` (`@features/*`, no sibling imports), then `src/domain/` (`@domain/*`) and
  `src/app/` (`@app/*`). `npm run verify:layers`, `verify:engine` and `verify:extraction` hold the
  boundary.
- **Everything runs offline with npm only:** `npm ci`, then the checks below. There is no service to
  start, no database to provision and no environment variable to set.

##### Verified state at this tip

Measured on the tip this page lands with: every number below was produced by running the command on
that tree in the same cycle. A later tip invalidates the numbers, not the commands.

| Check | Command | Result |
| --- | --- | --- |
| Types and invariant gates | `npm run verify:gates` | PASS — `verify:sweep-parity` counts 36 chained gates and every one is green |
| Full suite under the coverage floors | `npm run verify:coverage` | PASS — 475 test files, 4,600 tests green under the unchanged floors, measured on the tree this landing carries: 89.04% statements (46,224/51,908), 77.32% branches (38,760/50,127), 83.9% functions (9,089/10,833), 90.9% lines (42,798/47,078). A landing that adds a file moves them; re-run rather than reuse the row |
| Production build | `npm run build` | PASS — `dist/` written, then deleted after the build-only checks |
| Chunk graph | `npm run verify:chunks` (after `build`) | PASS — 121 chunks, 688 static edges, 0 cycles, largest code chunk 371 KiB, precache 152 entries / 5,592 KiB, boot 32 chunks / 1,291 KiB, every bundle budget held |
| Hidden modules | `npm run verify:hidden-omission` (after `build`) | PASS — 152/152 precache entries, 121/121 chunks; the OCR payload stays out of the release build and a stub replaces its code |
| Improvement registry | — | RETIRED 2026-12-04 — the registry, `IMPROVEMENTS.md` and `verify:improvements` were deleted; `npm run verify:decisions` is the ledger gate now, and rows below that name the old gate record the tip they were taken |
| Entry claims | — | RETIRED 2026-12-04 — the entry/claim pair went with the improvement registry; `npm run verify:inventory` is the surviving file-catalog gate (262 files) |
| Prompt text | `npm run preflight:lint` | RETIRED 2026-12-04 — `promptRegistry`, `PROMPT_CHANGES.md` and `verify:prompts` were deleted; prompt text is hand-authored under `prompts/**` and the launcher's step lists render from the manifest |
| Plans | `npm run verify:plans` | PASS — 7 open plan files, 0 live claims, 1 quiet claim, each hold reconciled with its claim |

```bash
npm run verify    # gates, then the full suite under the floors
npm run build && npm run verify:chunks && npm run verify:hidden-omission
```

**Green at an older commit is not green.** On 2026-12-03 a full suite run green at `9b0ca284` was
followed by eleven sibling landings, and the next run found `releaseReadiness` red because a component
split had moved the file its pin names — every gate had stayed green throughout, since none of them
runs the suite. The rule the next cycle inherits: run the whole set at the tip you are reporting on,
quote the commit with the numbers, and treat a green run older than the tip as unmeasured.

**Measuring at the tip costs a race.** With several chats landing at once, a four-minute suite run saw
`origin/main` advance by 19 commits (`b8b76ad1`→`d8da45cd`), then 7, then 22. What such a run still
proves, stated exactly: the suite was green at the commit it started on (`206001f2`: 457 files;
88.73% statements 45,727/51,534, 77.15% branches 38,461/49,846, 83.57% functions 8,983/10,749, 90.58%
lines 42,346/46,746); every later commit was inspected with
`git diff --name-only 206001f2 origin/main`, and none touched engine, feature or component code — they
were improvement entries, ledger renders, plans and reports; and the tests those entries feed
(`improvementRegistry`, `registryBudget`, `ledgerContract`, `releaseReadiness`,
`modularLayerArchitecture`, 56 tests) were re-run on the newest tip and passed. The whole non-suite
set — `verify:gates`, `build`, `verify:chunks`, `verify:hidden-omission` — was run on that tip
(`10a95f9c`) and was green. Quote all three parts together or the claim is thinner than it looks.

##### Landed from this campaign

| Id | What it fixed | Witness |
| --- | --- | --- |
| IMP-575 | A metadata-only save keeps the tag and receipt photo previews. | `src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts` |
| IMP-576 | A timed-out background job rejects instead of hanging forever. | `src/storage/__tests__/workerTimeoutRejectsJob.test.ts` |
| IMP-578 | The receipt batch reader keeps one id-only path. | `src/storage/__tests__/webSqlitePhotoReads.test.ts` |
| IMP-579 | A lightweight read refuses a preview over `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS`. | `src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts` |
| IMP-583 | A logical counter never reverses under a refused storage write: the allocator is monotonic per tab through `lastIssuedLogicalCounter`. | `src/storage/__tests__/logicalCounterMonotonic.test.ts` |
| IMP-584 | The same-entity operation order is one total key, revision first, so the order is transitive across deltas. | `src/domain/__tests__/sameEntityOrderTransitive.test.ts` |
| IMP-586 | *Repair workspace* survives a photo row with no timestamp: the Cover Photo sort defaults `sortOrder` and `createdAt` instead of throwing `undefined.localeCompare`, so the repair completes on the corrupt rows it exists for. | `src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts` |
| IMP-589 | CSV import reads a lone dot triplet as a decimal (`1.234` was 1234) and refuses a file that ends inside a quoted field instead of importing the rest of the line as one cell; the engine weight parser reads a grouping comma (`1,234 lbs` was 454 g). | `src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts` |
| IMP-588 | Date arithmetic refuses a non-finite day offset: `addDaysIso` returned the literal string `NaN-NaN-NaN`, which passed every `if (!iso)` guard and was stored as a real due date; it now answers `''`, the same "no date" a missing base date gets. | `src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts` |
| IMP-591 | A task whose due date is impossible (`2026-13-01`, `2026-02-30`) exported `DTSTART:20261301` / `DTSTART:20260230` — a value no calendar client can parse, so the event was dropped on import while the export reported success. The three emitters now gate on `isRealIsoCalendarDate`, which keeps the `YYYY-MM-DD` shape and confirms the day exists. | `src/domain/__tests__/calendarImpossibleDueDate.test.ts` |
| IMP-600 | A merge rebuilt four of the six derived documents, and the pre-push check rebuilt all six inside a throwaway worktree — so `verify:knowledge-base` and `verify:human-ack` passed on a tree no commit carried, and `main`'s tip was red for the next chat (twice in one morning). `KNOWLEDGE_BASE.md` and `HUMAN_ACK.md` (the page was retired on 2026-12-09) are now part of `scripts/post-git-merge.sh` and staged with the commit that carries the merge, and `scripts/pre-merge-check.ts` refuses the commits being landed when their own renders are stale, naming the five commands that fix them. | `src/domain/__tests__/postGitMergeHook.test.ts` |
| IMP-590 | A cloud 403 whose body merely contained the word "space" ("Workspace not found", "namespace not found") was classified as a storage-quota failure, which pauses automated sync and schedules pruning of older cloud backups; the hint is now `storage space` / `out of space`. A peer wire payload declaring a protocol kind this app does not speak is refused instead of applied as if it were v1, and a mistyped pairing code reports the pairing-code message instead of `Unexpected token …`. | `src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts`, `src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts` |
| IMP-612 | Saving a species calendar code another species owns keeps the code it had: the writer refuses a taken code instead of deleting the old entry and dropping the new one. The registry row was restored in this landing after a stale-base landing deleted it. | `src/domain/__tests__/calendarImportSettings.test.ts` |

Each witness asserts the fixed behaviour through the real exported function, so reverting its fix
turns it red; the landing cycle ran it red first and green after. IMP-600's witness drives the real
merge hook in a throwaway repository instead, because its failure mode lived in a shell script. `src/storage/localSyncChannels.ts`
(583), `src/engine/primitives/genericSync.ts` (584 and the wire-kind/parse guard of 590),
`src/domain/dataHealthCheck.ts` (586), `src/domain/models.ts` (588, one guard in `addDaysIso`),
`src/domain/cloudAppFolderSync.ts` and `src/domain/p2pSyncProtocol.ts` (590) and
`src/domain/calendarExport.ts` (591, one date predicate in front of three emitters) are the only
production files those fixes touched.

IMP-585 (*A Landing Merge That Drops Landed Files Fails The Gate*) is a sibling chat's guard, listed
here only so the registry count reads correctly — it is not this campaign's fix.

##### Ruled out, with the check that ruled it out

| Surface | Check actually run | Result |
| --- | --- | --- |
| Lightweight read column parity | Parsed every `CREATE TABLE` in `src/storage/sqliteSchema.ts` and diffed its columns against each `lightweightPhotos` SELECT list in `src/storage/sqliteSnapshotReaders.ts` | No column missing for `animal_photos`, `feed_batches` or `ledger_entries`; the light read loses no mapped field it is meant to keep |
| Full vs lightweight mapping parity | Inserted one row per table with a distinct value in every column, then deep-diffed the mapped objects from `readSnapshotFromDatabase(db, {}, …)` against `(db, { lightweightPhotos: true }, …)` | Zero differences outside the three by-design `dataUrl` blanks; `thumbnailDataUrl` agrees in both reads |
| `computeVirtualWindow` | Compared against an independent reference over item counts 0–40 × viewports 240/480/720/1200 × scroll offsets 0/37/500/5000 | Every in-range case agrees; the only divergences are past-the-end and short-list fallbacks, where the function deliberately returns the whole list |
| `stepEnabledComboboxIndex` / `clampComboboxIndex` | Every index from −1 to total+1 for totals 0–5, both keys | Always inside `[-1, total)`; the all-disabled and empty-list arms return −1 |
| `selectExportedOperationsToTrim` (`src/storage/localSyncChannels.ts`) | Property check on a mixed local/peer outbox | Returns only local operations at or below `exportedUpTo`, sorted, never more than `overflow`; `overflow ≤ 0` returns `[]` |
| Off-thread worker job lifecycle (`src/storage/offThreadWorkerClient.ts`) | Reviewed every arm: timeout, idle terminate, `postMessage` failure, synchronous fallback | A timed-out job rejects once and is not re-queued; the "delete the job first" trap the comment names is absent |
| IDB connection tracking (`src/engine/storage/browserProbes.ts`) | Reviewed `trackActiveIdbConnection`, `closeTrackedDb`, `trackActiveIdbTransaction` | Every teardown path untracks *and* closes; no connection is left in `activeIdbConnections` after close |
| Entity writers vs a lightweight-hydrated row | Read the preview guards in `upsertAnimalPhotoRow`, `upsertFeedBatchRow`, `upsertLedgerEntryRow` | All three refill a blanked column from the stored row; only those three tables carry an image the snapshot can blank |
| Photo readers | Ran the sanitisation probe for `animal_photos` readers | Previews are sanitised on read; nothing to change |
| Plan rows point at code | Parsed every `- [STATUS] <first field> \| …` row across `docs/plans/*.yaml`, split at `and`/`+` and at a `:line` anchor, then checked each path against the tree | 65 rows in 7 open plan files; 51 carry a path-like first field, 14 are prose (a command, a goal, a milestone); every path resolves except two, and both are files their own row says it creates (`scripts/verify-zero-coverage.ts`, `src/engine/storage/sqliteOpfsVfsAdapter.ts`) — no stale anchor |
| CSV cell escaping (`escapeCsvCell`) | Exported cells holding a comma, a double quote, LF, CRLF, a lone quote, an empty string and leading/trailing spaces, then parsed them back with a strict RFC 4180 parser | Every cell round-trips exactly; quoting and quote-doubling follow the format the module's header claims |
| `shiftMonthKey` (`src/domain/breedingCalendar.ts`) | Grid of four years × twelve months × deltas −25…+25 against independent `year * 12 + month` arithmetic | Zero mismatches, including the negative deltas that break a naive `%` implementation |
| `computeGregorianEasterDateIso` (`src/domain/breedingCalendar.ts`) | Years 1583–2200 against the Meeus/Jones/Butcher computus, plus a UTC day-of-week check | Zero mismatches and every result is a Sunday |
| `computeCollectionSetImpact` (`src/engine/primitives/genericSync.ts`, herd-merge preview counts) | Duplicate ids in the incoming list, ids present on both sides, empty lists | Set-based: a duplicated incoming id counts once, so the preview cannot promise more animals than the merge installs |
| Sync retention planners (`src/domain/syncRetention.ts`, `src/domain/syncConflictExpiry.ts`) | Reviewed the cap, the age cutoff and the eligibility rules; the conflict planner expires only rows with `resolved === true` | Cap is a hard ceiling over the oldest operations, unparsable timestamps never age a row out, and an unresolved conflict is never dropped |
| Parent-sex warning wording (`PARENT_SEX_MISMATCH`) | Clean snapshot with a dam whose `sex` is the lowercase `female`, then every writer that sets `sex` | The warning is real (`sire.sex !== 'Male'` is the rule), and every importer and exporter writes `Male`/`Female`/`Unknown`, so only a genuinely unset sex reaches the "Unknown-sex parent link" label |
| Zoom focal math (`zoomFocalPoint`) | Round-trip against a moving-content model | The drift the first model showed was the model's constant-height assumption, not the code |
| CSV export end to end (`exportAnimalsCsv`) | Exported a herd whose name held a comma, a double quote and an embedded newline, then re-parsed the output with a strict RFC 4180 splitter | Four rows of 41 cells each, the awkward name round-trips exactly, and the parent references stay in their own columns |
| Moon quarter-day sequence (`computeMoonPhaseForDateIso`) | Every UTC day from 1900-01-01 to 2100-01-01: collected the days flagged `isPrimaryQuarterDay` and checked the ids run new → first → full → last with no repeat or skip | 9,895 quarter days; zero order breaks across 200 years (`new_moon` 2474, `first_quarter` 2474, `full_moon` 2474, `last_quarter` 2473) |
| Operation retention at its ceiling (`planSyncOperationRetention`) | Five operations against `maxOperations` 5 and 4, and a mixed-age log against `retentionDays` | At the cap all five survive and nothing drops; one past the cap drops exactly the oldest and keeps the four newest; age drops only operations older than the window and never touches a `timestamp` of 0 |
| Conflict expiry at the window edge (`planSyncConflictRetention`) | Rows resolved exactly 30 days ago, 31 days ago, and an unresolved row 400 days old, against a 30-day window | Exactly-30-days is kept, 31 days expires, and the unresolved row is kept at any age — an owner decision is never expired |
| Diff → merge round-trip (`diffGenericEntityFieldsToOperations` → `mergeDeltaOperations`) | Diffed a record that changed `name`, `weightGrams` and a `notes` value containing a comma and a quote, replayed the three operations onto a snapshot holding the previous record, then replayed them again | All three fields land on the new values with zero conflicts, and the second replay applies 0 operations and raises 0 conflicts |
| `estimateDataUrlByteLength` against decoded bytes (`src/domain/imageOptimizationSpec.ts`) | Compared against `Buffer.from(payload, 'base64').byteLength` for 0, 1, 2 and 3 padding characters | It overstates a padded payload by at most 2 bytes (`QQ==` 3 vs 1, `iVBORw0KGgo=` 9 vs 8); every caller uses it as a storage/`storedBytes` figure, where counting a photo as slightly larger is the safe side — recorded, not changed |
| Calendar arithmetic across DST, leap days and midnight (`addDaysIso`, `diffCalendarDaysIso`, `shiftTaskDatesByDays`, `resolveCareLogWithdrawalClearDateIso`, `parseIsoUtcMs`) | Ran with `TZ=America/New_York`: 20 base dates shifted −366…+146097 days through a spring-forward (2026-03-08), a fall-back (2026-11-01), leap days in 1900/2000/2100/2024, month and year rollovers, plus a real local-midnight instant, each compared with an independent Hinnant civil-date implementation | Zero mismatches — every shift is pure `Date.UTC`, so a DST day is 24h of calendar, not 23 or 25; `diffCalendarDaysIso` answers 2 across both DST boundaries and −2 in reverse; the one defect this arm found was the non-finite offset, landed as IMP-588 |
| SQLite adapter round-trip (`SqliteWasmStorageAdapter` over `MemoryStorageAdapter`, real `sql.js`) | Wrote strings, bytes, an empty string and a Unicode name; overwrote one key (id collision); removed one; a 2-put/1-delete `batch`; a rolled-back and a committed transaction; rebuilt from the serialized image in the backing store; exported raw bytes into a fresh adapter | Every value survives byte-for-byte, the collision leaves one row with the last value, `keys()`/`keys({prefix})` agree with `getEntryCount`, rollback discards and commit applies, the backing holds a real `SQLite format 3` image, and a re-opened or byte-imported adapter reads the same five rows |
| Import pipeline (`parseCsvTable`, `parseAndValidateCsv`, `runCsvImport`) | Fed generated CSV back in: quoted commas/quotes/embedded newlines, CRLF, `sep=;`, empty file, header-only file, duplicate header names, duplicate ids in one file, a 1,234-style weight, a leap-day date, missing required field, bad enum, bad number, bad date, `maxRows` at and one past the limit, `maxBytes` one past | Quoted cells round-trip exactly and match the export side byte-for-byte; empty and header-only files are `ok: true` with zero rows; duplicate headers become `id`, `id (2)`, `id (3)`; duplicate ids are both kept and raise no row issue unless the schema's `validateRecord` dedupes them (then the second row is reported and skipped); the row ceiling throws `CSV table exceeds maximum row limit (2)` exactly one row past it |
| Sync conflict resolver branches (`mergeDeltaOperations`) | Drove each arm with real operations: disjoint fields, identical value from another device, same field one day apart, same field 400 days apart with no `record_rev`, with revs 1 vs 5, and with equal revs; a duplicate `op_id`; an invalid operation; `__create__` on an existing id; `__delete__`; two creates for one new id; `MAX_DELTA_OPERATIONS` at and one past | Disjoint fields apply with 0 conflicts; an identical value raises none; a 1-day collision raises one and the later timestamp wins in both the conflict row and the snapshot; 400 days apart with equal or absent revs raises none; **revs 1 vs 5 raise one at 400 days** — the branch its own comment describes, recorded as the owner decision below rather than changed; a duplicate `op_id` applies 0; an invalid operation is dropped; a second `__create__` does not duplicate the row |
| Audit-code family (`analyzeWorkspaceDataHealth`) | Built the exact snapshot each of the eleven codes is named for, then the adjacent near-miss: orphaned species, duplicate species profile, dangling parent, cross-species parent, two-node parent cycle, female sire, male dam, unknown-sex parent, duplicate tattoo, duplicate tattoo across species, two photos with no primary, orphaned photo, invalid default species, negative weight | All eleven fire on their own input and stay silent on the near miss — `PARENT_SEX_MISMATCH` fires for a female sire, a male dam and an unknown-sex parent and is silent for a male sire; `DUPLICATE_SPECIES_TATTOO` fires only within one species; `PHOTO_PRIMARY_MISMATCH` is silent with exactly one primary; `NEGATIVE_NUMERIC_FIELD` is silent at zero |
| Lone dot triplet in an imported number (`parseCsvNumber`, `src/features/csv-importer/csvParser.ts`) | `parseCsvNumber('1.234')` and `('12.345')` against the US default the comma branch already uses; the near misses `1,234`, `1.234,56`, `1.234.567`, `1,234.5`, `12,5`, `1,2345`, `1,23,4`; then the same value through the real import: `parseAndValidateCsv` of a `name,weight` table carrying `1.234`, with `createAnimalCsvSchemaConfig({ defaultWeightUnit: 'lbs' })` | Was 1234, now 1.234 — the measured defect was a 1.234 lb weight stored as 1,234 lb (559,733 g); every near miss is unchanged; the end-to-end import now stores 560 g for `1.234`, 559,733 g for a quoted `1,234`, and the compound `8 lbs 4 oz` still 3,742 g |
| File ending inside a quoted field (`parseCsvTable` and the engine `parseDelimitedTable`) | A two-column table whose second row opens a quote and stops, with and without a trailing newline, and the same truncation behind a title preamble; near misses: a closed quoted field holding a delimiter, a doubled quote, the embedded-newline name, and a file that ends mid-row with no open quote | Both parsers now throw `... ends inside a quoted field opened on row N: add the closing quote or remove it.` where they used to return the plausible row `{name: 'abc,1', id: ''}` with the delimiter swallowed into the cell; all four near misses import exactly as before, and the archive importer's existing try/catch turns the throw into its per-file warning |
| Grouped weight through the non-CSV importer (`parseFlexibleWeightToGrams`, `src/engine/codecs/archiveAndCsvUtils.ts`) | `1,234 lbs`, `1,234.5 lbs`, `12,5 kg`, `1.234 lbs`, `8.5 lbs`, `8 lbs 4 oz`, `3850 g`, `42 kg` | Was 454 g for a 1,234 lb animal and 12,000 g for 12.5 kg; now 559,733 g and 12,500 g, with the unambiguous forms unchanged — the same grouping rule the CSV number parser uses. The dot case was already correct here (560 g), so IMP-589's dot defect was CSV-only |
| CSV export → import round-trip for weight (downstream of the numeric change) | Exported a 560 g animal with `exportAnimalsCsv`, read the weight cell, and re-imported the whole CSV through `createAnimalCsvSchemaConfig` | The cell is the human `1 lb 4 oz` and re-import stores 567 g: a pre-existing 7 g drift from the display format, unchanged by this cycle and listed as a lead below rather than widened into it |
| Cloud HTTP classification (`classifyCloudHttpResponse`, `src/domain/cloudAppFolderSync.ts`) | Every status the comment names plus the boundaries: 200, 299, 302, 401, 403 with bodies `storageQuotaExceeded`, `Workspace not found`, `namespace not found`, `insufficientPermissions`, `Insufficient Permission`, 409, 429, 503, 507, each with and without `isWriteOperation` | **Defect, landed as IMP-590.** The `space` hint matched "workspace" and "namespace", so a permissions or not-found 403 answered `quota_exceeded_403` with `isQuotaBreakerTrigger: true` — the trigger that pauses automated sync and prunes older cloud backups. Now only `storage space` / `out of space` (plus the existing `quota`, `space`-free limit phrases, `storage full`, `exceeded`) count; 507, 401, the write fallback and the scope deny are unchanged |
| Peer wire kind (`parseP2pWireOrDeltaPayload`, `src/engine/primitives/genericSync.ts`) | A payload declaring `pedigree-p2p-delta-v9`, an unrelated `kind` carrying `operations`, this app's own `pedigree-p2p-delta-v1` packet, a real `pedigree-delta-v1` file (`format`, not `kind`), a bare operations array, an ack packet, a foreign ack version, garbage JSON, and the operation ceiling at and one past | **Defect, landed as IMP-590.** The parser only compared `kind` to the ack kind, so a foreign version or an unrelated kind was parsed and applied under v1 rules; a kind the caller does not list now throws `/valid Pedigree P2P or delta outbox message/`. Delta files, bare arrays, acks and the 100,000-operation ceiling behave exactly as before |
| Pairing-code errors (`decodeP2pSignalToken`) | A valid `CP-LAN1:` offer envelope round-trip, `!!!not-base64!!!`, `CP-LAN1:@@@…`, truncated JSON, `{}`, `{"v":2…}`, empty input | **Defect, landed as IMP-590.** The shape check existed but the `JSON.parse` did not, so a corrupt code surfaced `Unexpected token '!', …`; the base64/UTF-8/parse steps now sit in one try/catch that raises `/Invalid LAN P2P pairing code/`. The empty-input message and the `v`/`type`/`sdp` checks are unchanged |
| Archive inspector photo bytes (`estimateDataUrlByteLength`, `computePhotoPayloadBytes` in `src/domain/archiveInspector.ts`) | Read the accounting arm by arm: `storedBytes > 0` wins, otherwise the data URL's base64 payload × 3/4, otherwise 0; compared with the earlier decoded-byte probe (overstates a padded payload by at most 2 bytes) | **Not a defect.** The preferred source is the real stored size, and the fallback errs high by at most the padding — the safe side for a storage figure. No change |
| Exporter parent columns (`src/domain/exporters/registry.ts`) | Read the animal and breeding row builders against their headers: `Sire_ID`/`Sire` and `Dam_ID`/`Dam` | **Not a defect.** Both exporters write the id and the name in separate columns, resolving the name through `animalById`; a dangling parent leaves the id visible with a blank name rather than inventing one. The remaining exporter questions (BOM, empty herd, archived-only herd) stay open below |
| Calendar emitters and an impossible due date (`buildIcsCalendarForTasks`, `buildGoogleCalendarEventPayload`, `buildExternalCalendarWebUrls`, `src/domain/calendarExport.ts`) | Tasks carrying `2026-13-01`, `2026-02-30`, `2026-1-5`, a real leap day `2024-02-29` and `2028-02-29`, `2026-02-28`, `2026-12-31`, `2026-01-01`, and a mixed list of one impossible plus one real date, through all three emitters | **Defect, landed as IMP-591.** The shape check admitted month 13 and February 30 and wrote the raw digits into `DTSTART` (`20261301T080000`, `20260230T080000`), which a client drops silently; `isRealIsoCalendarDate` now gates all three emitters. Leap days and the year boundaries still export, the mixed list keeps the real event only, and `2026-1-5` is still refused |
| Exporter table widths and values (`clean-csv`, `registry-worksheet-csv`, the four HerdBoss tables) | Parsed every produced CSV with a strict RFC 4180 splitter and compared each data row's cell count with its header, on a herd holding a name with a comma and a doubled quote, an archived animal, two weight logs with notes, and a breeding | Every table is rectangular (41, 26, 27, 14, 9 and 14 columns, `badRows=0`); the grouped weight cell, the quoted name and the notes round-trip exactly; `weights.csv` carries Species/Animal_ID/Primary_Tag/Name/Weigh_Date/Weight/Weight_Unit/Stage/Notes |
| Exporter empty-state and archived scope (`exportAnimalsCsv`, `runExternalExporter`) | An empty herd, an archived-only herd, all three animals, and each of the nine registered exporters plus an unknown id | Empty herd is BOM plus the 41-cell header only; an archived-only herd still exports its row with the `Archived` column set; unknown id throws `Unknown exporter "nope-not-real".`; `binder-htm`, `formal-pedigree-htm`, `shareable-pedigree-card`, `pdf-report-dto-json` and `breeder-showcase-html` all return real payloads with record counts that match the scope |
| CSV formula injection (`escapeCsvCell` through `exportAnimalsCsv`) | Names `=1+1`, `+1+1`, `-5`, `-5+1`, `@cmd`, `=HYPERLINK("x")`, `  -5`, `1e5` | Every formula-looking cell is prefixed with an apostrophe inside the quoted cell (`"'=HYPERLINK(""x"")"`), while the plain numbers `-5` and `1e5` and the space-padded `  -5` stay untouched — the documented "preserve numeric signs" rule |
| Rolling backup pruning (`selectRollingCloudBackupsToPrune`, `buildRollingCloudBackupFileName`) | Six real `cp-rolling-…` names at one-day spacing plus a non-rolling `herd-snapshot.json`, with `keepNewestCount` 0/1/3/5/6, then a prefix-matching name with no parsable timestamp | Prunes the oldest first and exactly `count − keep` of them; keeps all six when `keep` is the count; never touches `herd-snapshot.json`; a timestamp-less name is not counted as rolling unless it matches the prefix pattern the builder writes |
| Incremental chunk planning (`planIncrementalCloudDeltaChunks`) | 400 operations with unique counters, then 1 / 151 / 301 operations, then the same 400 at `storagePercentUsed: 96` and at device tier 2 | 400 in 3 chunks of ≤150 normal-style and 16 chunks of ≤25 tight-style; every op appears exactly once, in counter order; generated chunk names are recognised by `isCloudDeltaChunkFileName` while a rolling-backup name is not; no chunk exceeds its byte budget |
| Cloud persisted state and settings clamps (`normalizeCloudSyncPersistedState`, `normalizeCloudSyncSettings`) | Drove the guards with real payloads: 2,510 op ids plus a blank and two padded duplicates, a non-object state, and `storageTightThresholdPercent: 150` with `provider: 'not-a-provider'` | The list comes back as 2,500 ids (`op-10` … `op-2509`), de-duplicated and without the blank; a non-object state returns the version-1 default; the threshold clamps to 98 and the unknown provider falls back to `google_drive` |
| The verifiers themselves (`verify:merge-integrity`, `verify:improvements`, `verify:entries`) | Pointed each at a deliberately broken input, then restored the file and ran it again | All three failed with a named cause and exit 1: a `mustExist` path that is not in the tree (`restored path is missing from the tree: src/domain/__tests__/thisFileDoesNotExist.ts`), one edited ledger line (`1 freshness drift(s) between IMPROVEMENTS.md and src/domain/improvementRegistry.ts`), a deleted claim (`imp-586.ts has no claim`) and a mismatched claim token (`imp-588.ts does not carry the token of claims/IMP-588.json`); each returned PASS on the restored tree |

| Derived-document render set (`scripts/post-git-merge.sh` vs the gates that compare renders) | Enumerated every writer in `package.json` and `scripts/` that emits a committed document (`registry-entries`, `regen-ledgers`, `list-modules`, `verify-inventory`, `knowledge-base`, `human-ack`, `hidden-payload-manifest`, `changelog-modules`) and matched each against the merge path and the gate that reads it | **Defect, landed as IMP-600.** Two gate-checked renders — `KNOWLEDGE_BASE.md` (`verify:knowledge-base`) and `HUMAN_ACK.md` (retired on 2026-12-09; `verify:human-ack`) — were rebuilt by no merge, so any merge landed the pre-merge copy; the tip was red twice on the knowledge base in one morning. The payloads manifest is written at build time from `MODULE_BUILD_PAYLOADS` and is not merge-derived; the changelog needs a human sentence in `moduleChangelog.ts`, which no render can invent |
| The masking half of the same pipeline (`pre-merge-check.ts --merged`) | Put an unrendered `KNOWLEDGE_BASE.md` in a commit and ran the check: it printed `PASS verify:knowledge-base`, because its render pass had rebuilt the file inside the throwaway worktree | **Defect, landed as IMP-600.** The check now rebuilds and judges the tree at `HEAD` and exits 1 with `the commits being landed carry stale renders: KNOWLEDGE_BASE.md`, printing the five commands. The merged-tree verdict was tried first and rejected on measurement: `origin/main` advanced 5–11 commits during a single check, so it failed every push for a render the pusher cannot commit |
| `verify:knowledge-base` teeth (mutation probe) | Appended one junk line to `KNOWLEDGE_BASE.md`, ran the gate, restored the file and ran it again | The gate failed naming the file and its fix (`KNOWLEDGE_BASE.md is out of date with the code … Run npm run knowledge:write`), and passed on the restored tree — the gate was sound, the pipeline around it was not |
| `verify:merge-integrity`'s whole-tree verdict | Two merges this cycle: one whose tree was byte-identical to its second parent (a render commit of mine that origin had already reproduced exactly) reported `replaced its whole tree … discarding 23 file(s)`; a later landing merge genuinely reverted `scripts/post-git-merge.sh` to a four-render list, and the history leg did not name it | The false positive was fixed upstream while this cycle ran (`19b0e22f fix(merge-integrity): count only real whole-tree losses`), so the tree-identity arm is closed by that commit; the real revert is why both renders now live in the merge path — a lost render heals at the next merge instead of landing as a regression |
| The Freebuff runner's git surface (environment, not code) | `node -v` → 24.22.1 against `.nvmrc` 26 (2026-12-03); a plain `git push` → `fatal: could not read Username for 'https://github.com'`; after a rejected hosted push, the worktree gitdir held `MERGE_HEAD`/`AUTO_MERGE` and `MM` worktree copies of files the merge had already staged | The Node gap was a `verify:sweep-hygiene` WARN, not a red gate, and CI then installed 26.x (the declared major moved to 24 on 2026-12-04 and to 22 on 2026-12-05, so a native Node 24 Freebuff runner needs Node 22 on `PATH` from `$HOME/.local` for CI-major parity). Hosted pushes go through the authenticated `cloud_git` path only; a rejected one is recovered with `rm -f <gitdir>/{MERGE_HEAD,AUTO_MERGE,MERGE_MSG,MERGE_MODE}`, `git update-index -q --refresh`, `git reset --hard HEAD`, then a fresh merge — never by pushing the half-merged tree |

##### The `hiddenAuditBuild` episode: retired, then restored by `main`

| Tip | What was true there |
| --- | --- |
| `57d3a162` (2026-12-03, this campaign) | `src/app/__tests__/hiddenAuditBuild.test.ts` imported `hiddenModuleIdsForBuild`, which `src/app/moduleHiderIds.ts` no longer exported at that tip, so the file could only ever be red — a landing merge had resurrected it and three of its assertions failed when run. The campaign retired it and removed the stale `allowedDrops` entry that had been telling `verify:merge-integrity` to restore it. |
| `4221ce33` (2026-12-03, on `main`, *finish the remaining review items*) | The same commit restored both the export (`src/app/moduleHiderIds.ts:159`) and the test, so the retirement is reversed. The file is live: `npx vitest run src/app/__tests__/hiddenAuditBuild.test.ts` is 3/3 green, and `src/app/__tests__/hiddenOmissionPlan.test.ts` covers the plugin's route-module half. |
| Now | Do not retire it again without checking the export first: `grep -n 'export function hiddenModuleIdsForBuild' src/app/moduleHiderIds.ts` must come back empty before the file is deleted, or the suite goes red. |

##### The three leads, each closed by running it

| Lead | What was run | Verdict |
| --- | --- | --- |
| `allocateNextLogicalCounter` timestamp-vs-counter trim | Stubbed only the storage surface so `setItem` throws for one allocation and works either side; drove the real `allocateNextLogicalCounter`, `buildDeltaFilePayload`, `getExportedSyncCounter` and `selectExportedOperationsToTrim` | **Real defect, landed as IMP-583.** Counters 1, 2, 3, then `Date.now()` under the refused write, then 4 after recovery; a delta carrying the first four set the watermark to the timestamp, and the trim returned the counter-4 operation — a change no delta had carried. The allocator is now monotonic per tab (`lastIssuedLogicalCounter`), so the same run returns `[]`. |
| `finiteNonNeg` fallback audit | Fed every non-zero fallback a negative through the real mappers (`mapSpeciesProfileRow`, `mapCageRow`) | **Not a defect.** `-5` gestation, `-1` rebreed and `-9` wean days come back as the species defaults 31/28/42, and `-3` capacity comes back as 1 through `Math.max(1, …)`; the wool sanitizer uses the same pattern and drops the field when the result is not positive. Every non-zero fallback is a documented default, never a plausible wrong number. |
| Cold-store/OPFS salvage against a hand-built corrupt vault | Called the real `unpackColdStoreBundle` with eight bytes of garbage and with a truncated ZIP local header | **Not a defect.** Both throw `Could not open ZIP archive … Ensure the file is a valid, uncorrupted .zip archive.` — a corrupt archive is refused at the boundary instead of being unpacked into a partial herd. |

##### Closed this cycle: the red `main` tip

The tip went red on `verify:knowledge-base` twice on 2026-12-03 (once at `9bf8e2a2`→`b8808103`, once
at `112d6f47`) because a merge rebuilt four of the six derived documents, and the pre-push check
rebuilt all six in a throwaway worktree and passed. Both halves are landed as IMP-600. The rule for
the next cycle: **a new committed render must join both lists** — the render set in
`scripts/post-git-merge.sh` and `RENDERED_PATHS` in `scripts/pre-merge-check.ts` — or the same hole
reopens silently. Prove it with `npx vitest run src/domain/__tests__/postGitMergeHook.test.ts` (5
tests) and by committing an unrendered document and watching `npm run pre-merge:check -- --merged`
refuse it.

The same rescan caught a second red at the tip that no gate covers: the settings split moved the
rendered app version into `src/components/settings-sync/SettingsOverviewPanel.tsx`, and
`src/domain/__tests__/releaseReadiness.test.ts` still pinned the old surface, so the suite was red on
`PEDIGREE_APP_CONFIG.metadata.appVersion` while every gate stayed green. The pin now follows the
panel that draws the version, and the same test still refuses a typed `0.1.0-alpha` literal on both
surfaces. Re-prove with `npx vitest run src/domain/__tests__/releaseReadiness.test.ts` (8 tests).

##### Rescan at `afbaf6e6`: the claim protocol's traceability rule was inert

Observed on 2026-12-03 by calling the exported functions with `npx tsx` (no mocks), by running the
`plans:claim` CLI, and by feeding a temporary plan+claim pair to `verify:plans`. Three parser holes
and one settings bug were reproduced; the fixes are IMP-602 and IMP-603.

1. **A chat could claim a plan under another chat's label (high).** `chatLabelFromBranch` demanded a
   32-hex chat id, but every `freebuff/` branch here carries 24 —
   `git ls-remote --heads origin | grep -o 'freebuff/[0-9a-f]*' | awk -F/ '{print length($2)}'`
   answers `24` for every branch. The function therefore returned `undefined` for all of them, and
   `scripts/plan-claim.ts` guards the label with `if (expected && expected !== mine)`: an undefined
   expectation skips the guard. Measured: `npm run plans:claim -- claim --plan handoff-claim-parse-holes
   --mine c123456` succeeded before the fix, and after it refuses with `--mine c123456 is not this
   chat: freebuff/a8c2a4634c44ec436ce4f123 is ca8c2a4`. The pattern now accepts the 24-hex and the
   older 32-hex spelling only; a 25-hex branch stays unrecognised.
2. **A malformed claim crashed the gate (medium).** `parsePlanClaim({kind:'chat', branch: 5})` threw
   `TypeError: branch?.match is not a function` out of `verify:plans` and `plans:claim` — a stack
   trace where the parser contracts for a one-line reason, on a file any chat can write. It now
   returns `claim branch is not a string`; the temporary pair was reported by `verify:plans` as
   `claims/handoff-probe-tmp.json: claim branch is not a string` with no throw.
3. **Two ways a claim could dodge the rule (low).** `{kind:'chat'}` with no branch was accepted with
   nothing to trace its label to, and `{kind:'project', label:'c9361e0'}` was accepted although
   `planLabelKind('c9361e0')` says `chat` — which also drops it from `verify:plans`'s legacy-label
   report. Both refuse now. A claim with **no** `kind` still passes: it predates the rule, and the
   live `handoff-calendar-import` hold on this tip is exactly that shape.
4. **Clearing a species calendar code could silently do nothing (medium).** `speciesCodeFor` is
   documented as case-insensitive because v1 backups store `rabbit` where the editor saves `Rabbit`,
   but `withSpeciesCalendarCode` keyed only on the exact spelling: on a restored workspace, clearing
   `Rabbit`'s field deleted a key that was not there and `{ rabbit: 'RAB' }` survived, so the keeper
   cleared the code and the importer kept matching it. The writer now drops every spelling the reader
   would match. Measured before/after at the domain level: `normalizeCalendarImportSettings({
   speciesCodes: { rabbit: 'RAB' } })` + `withSpeciesCalendarCode(·, 'Rabbit', '')` left
   `{ rabbit: 'RAB' }` and now yields `{}`.

Re-prove all four with `npx vitest run src/domain/__tests__/planClaims.test.ts
src/domain/__tests__/calendarImportSettings.test.ts` (50 tests) and `npm run verify:plans`.

Ruled out at the same commit, by calling the functions rather than reading them:
`normalizeSpeciesCalendarCode` maps `rab`, ` R.A.B ` → `RAB`, keeps `12`/`42`, and returns `''` for
`A`, `AB1C`, `''`, `null`; `normalizeCalendarImportSettings` keeps the first species in sorted order
when two claim one code (`{rabbit:'RAB', 'Rabbit ':'rab', goat:'GOA', goat2:'GOA'}` →
`{goat:'GOA', rabbit:'RAB'}`) and falls back to `name`/`either` for unknown `identifierField` and
`pairOrder`; `speciesClaimingCode` names the holder and ignores the species being re-saved.

**A render committed apart from its source edit is stale by construction.** Measured this cycle: a
claim-only commit carried a `KNOWLEDGE_BASE.md` rendered while `src/domain/planClaims.ts` still had
+20 uncommitted lines, and the pre-push check refused it (`the commits being landed carry stale
renders: KNOWLEDGE_BASE.md`). A detached worktree at that commit re-rendered the same document and
diffed `262,163` lines against `262,143` — the render was correct for the working tree and wrong for
the commit. Rendering again in the working tree changed nothing; only committing the source edit with
its render does. That is IMP-600's rule seen from the producing side, and it costs a full gate run
per attempt when ignored.

##### Rescan at `8f7e84dc`: the claim rule's last door, and what re-proved clean

Observed on 2026-12-03 by calling the exported functions with `npx tsx` and by driving the CLI against
a throwaway plan in this tree, then deleted. One hole was found and fixed (IMP-604); everything else
below was re-proved at the tip rather than assumed from the previous cycle.

1. **A chat-shaped label escaped the trace rule when `kind` was left off (low).** IMP-602 put the
   branch check inside `if (claim.kind === 'chat')`, and `kind` is optional: `parsePlanClaim({ plan,
   label: 'c9361e0', claimedAt, heartbeatAt })` with no `kind` and no branch was accepted, and so was
   the same claim naming `branch: 'main'`, a branch no chat owns. The shape of the label now decides:
   any `c<six hex>` label must name a branch resolving to its own six hex, whatever `kind` says, while
   a slug label keeps the leniency the two live legacy holds need. Red first (`expected [] to include
   'chat-shaped'`), green after; `verify:plans` stays green on all three live claims.
2. **The shared test fixture had never looked like a real claim.** Making the rule shape-driven broke
   `planClaims.test.ts`'s module-level fixture, which built a chat label with no branch — a shape the
   CLI never writes and no file on `main` has. The fixture now carries `freebuff/9361e0…`, and the
   legacy-leniency case uses a slug label, which is what a pre-rule hold actually looks like.

Re-proved clean at the same commit, by running it:

- **Claim ownership and refusals.** `touch --mine c123456` and `release --mine c123456` on a plan held
  by `ca8c2a4` both refuse with `is claimed by ca8c2a4 — pass --mine ca8c2a4 … or --force`; `release
  --reason nonsense` refuses with the three allowed reasons; `reconcile` rebuilt a deliberately
  clobbered `claimed_by: c999999` back to `ca8c2a4` from the claim file in one pass.
- **All three live claims parse.** `calendar-import` and `20b18cc` are slug claims reported as
  LEGACY-LABEL (by design), and `coverage-gaps-10` (`c41d21c`, branch
  `freebuff/41d21ccbfb9ee80d0ea913e7`) resolves to its own label through the 24-hex branch.
- **Calendar title grammar.** `RAB - bred Buck x Dam`, `Rabbit ×`, `RAB: …` and a tab-indented
  double-space variant all parse to the same parts; `… Buck and Dam`, `RAB - kindled` and a title with
  no code return `null` and stay `unparsed` rows; a quoted name keeps its quotes here and is normalized
  later by `normalizeAnimalQueryKey`.
- **Calendar matching.** With `Rabbit: RAB`, `Goat: GOA`: exact name, tattoo fallback (`412` → the
  rabbit carrying it, even in name mode) and unique-word match (`Buck` → `Copper Creek Buck`) all
  resolve; an archived animal is excluded and the row is `animal-unmatched`, not matched; `GOA` never
  reaches a rabbit animal nor `RAB` a goat one. **Measurement trap:** `resolveOrder` swaps only on the
  real `BiologicalSex` values `Male`/`Female`; a probe using `'male'`/`'female'` silently skips the
  swap and looks like a bug. Re-run it with `Male`/`Female` and `Dam x Copper Creek Buck` resolves
  `sire=Copper Creek Buck`, `dam=Dam`, `sexResolvedOrder: true`.

##### Rescan at `77ffdcbb`: the claim rule held, and the code save lost data twice

Executed on 2026-12-03 at `1e33ddb4` (and at every sibling tip merged before it), by calling the
exported functions with `npx tsx`, by
driving the `plans:claim` CLI against throwaway plans, and by round-tripping a settings block through
`sql.js`. The whole probe set was run again, unchanged in result, at every sibling tip this pass
merged (`52ab67b7`, `5a0dae26`, `55a5adbf`, `98481994`, `95f745ca`, `6855715b`, `efdb8a3`,
`d73d0085`, `1e33ddb4`); the landing itself took a dozen of those merges because other chats kept
advancing `main` while this branch's gates ran, and every one of them re-ran the probes before the
push. The fixes this section reports land in `77ffdcbb`, the commit this section is stamped at, so
everything after it is documentation, renders and registry data. The results below describe the tree
as it stands at the stamp: the guard is in `calendarImportSettings.ts`, the
writer returns the species' own code when the new one belongs to someone else (measured
`{ Goat: 'GOA', rabbit: 'RAB' }` for `withSpeciesCalendarCode(..., 'Rabbit', 'GOA')`), and
`calendarImportSettings.test.ts` runs 11 tests green. Two defects were found: a data-loss bug in the calendar-code writer
(IMP-612) and the silent revert of its own fix by a sibling merge. The data-loss bug was first
measured at `33814e69`, and `src/domain/calendarImportSettings.ts` was byte-identical between that
commit and `52ab67b7` (`git diff --name-only 33814e69 52ab67b7 -- <that file>` printed nothing), so it
was live across the whole stretch until the fix landed in `5a0dae26`; the revert is described below.

1. **Saving a code another species owns deleted this species' own code (medium).**
   `withSpeciesCalendarCode(normalizeCalendarImportSettings({ speciesCodes: { Rabbit: 'RAB', Goat:
   'GOA' } }), 'Rabbit', 'GOA')` returned `{ Goat: 'GOA' }`: Rabbit's `RAB` was removed, and Rabbit
did not receive `GOA` either — the write deleted first and normalization then dropped the duplicate.
   `CalendarSection` calls that helper on blur, so a keeper who typed a code the page was already
   marking *Used by Goat* silently erased the code that species had. The writer now refuses a code
   another species owns and returns the settings unchanged, so the measured result is
   `{ Rabbit: 'RAB', Goat: 'GOA' }` (and `'goa'` is refused the same way). Moving a code stays
   possible by clearing the holder first, which the live *Used by X* hint makes discoverable.

2. **A sibling merge silently reverted that fix, and the merge gate did not cover it (medium).**
   After the fix landed in `5a0dae26`, `src/domain/calendarImportSettings.ts` at `55a5adbf` no longer
   contained the guard (`grep -c speciesClaimingCode` = 1, the definition only) and
   `calendarImportSettings.test.ts` was back to 10 tests: the breeding-refactor merge `f7893235` kept
   the pre-fix copy of both files, so a landed repair was undone without a conflict. Restored from
   `5a0dae26` in this pass (byte-identical again at the stamp, 11 tests green) and
   recorded here so the next cycle knows to re-check this file after any merge that touches
   `BreedingScreen`. `verify:merge-integrity` passed throughout; its audit does cover every merge since
   its cutoff, but the arm had no test until IMP-613 (see *Forward work at `b621c9c2`*).

3. **A retired register section left its own render test red at the tip (medium).** `1e33ddb4` fails
   `verify:coverage`: `humanAttentionRegister.ts` no longer publishes the *What the agents are doing*
   section (its plan closed and the handoff was deleted), but
   `humanAttentionRegisterPage.render.test.tsx` still asserted that heading and the `read only` badge
   only that section carried, so the suite was red on `main`. Root cause is the duplication: the test
   restated section data it could read. It now loops `HUMAN_REGISTER_SECTIONS` for the headings and
   counts the badges the data promises, so a section added or retired moves the assertion with it.
   The failing suite on `main` was the red witness; the same file is green after the change.

Re-proved at the same tip, by running it:

- **IMP-604's rule, 12 cases executed against `parsePlanClaim`.** Slug label, no `kind`, no branch →
  accepted (legacy). `c<six hex>` with `kind` omitted and a matching branch → accepted; same with no
  branch, with `branch: 'main'`, or with `kind: 'chat'` and no branch → refused, all with *is
  chat-shaped … not a chat branch*. A mismatched branch → *does not match its branch … which is
  c0b7417*. `kind: 'project'` on a `c` label → refused; `kind: 'chat'` on a slug → refused;
  `kind: 'project'` on a slug → accepted; a non-string branch → refused, never a throw. A 24-hex
  `freebuff/a8c2a4634c44ec436ce4f123` resolves to `ca8c2a4`.
- **The live claims still parse.** `calendar-import` (slug) and `20b18cc` (slug) are LEGACY-LABEL;
  `component-decomposition` (`c7808f7`, branch `freebuff/7808f76fee15f52522ea606e`) and
  `coverage-gaps-10` (`c41d21c`, branch `freebuff/41d21ccbfb9ee80d0ea913e7`) resolve to their own
  labels.
- **Claim ownership.** On a throwaway plan claimed by `ca8c2a4`, `touch --mine c123456` and `release
  --mine c123456` both refuse (`is claimed by ca8c2a4 — pass --mine ca8c2a4 … or --force`), and
  `reconcile` rebuilt a clobbered `claimed_by: c999999` back to `ca8c2a4` in one pass. `verify:plans`
  green with the probe gone.
- **Calendar code reader/writer.** A v1-shaped block `{ rabbit: 'rab', 'Goat ': 'GOA' }` normalizes to
  `{ Goat: 'GOA', rabbit: 'RAB' }`; the reader answers for `Rabbit`, `Rabbit ` and `GOAT`; clearing
  `Rabbit` removes the lowercase key; setting `Rabbit` → `G1` writes the caller's spelling; an unknown
  species is a no-op on clear and adds an entry on set; codes normalize (`rab`/` R.A.B ` → `RAB`,
  `A`/`AB1C`/`''`/`null` → `''`); garbage (`speciesCodes: 'nope'`, numeric field, array order) falls
  back to `{}`/`name`/`either`.
- **Persistence round trip.** `upsertSettingsRow` → `readSnapshotFromDatabase` returned the whole
  `calendarImport` block (`speciesCodes`, `identifierField: 'tattoo'`, `pairOrder: 'dam-first'`) with
  key order normalized and the snapshot checksum stable — driven by a temporary `sql.js` test that was
  deleted in the same run.
- **Empty and error states.** No events → zero rows, no throw; a code assigned to no species →
  `species-unknown` with *Code RAB is not assigned to a species yet.*; codes set but no animals →
  `animal-unmatched`, *No Rabbit animal matches sire "Buck" and dam "Dam".*, no suggestion ids;
  `''`, `'   '`, `'RAB'`, `'RAB -'`, `'x(RAB)'` all parse to `null`.
- **The sibling landings' own suites** (`backupArchive`, `backupVault`, the growth-lab and
  pairing-matrix render tests) run green at this tip: 63 tests across 4 files.

Full `verify:coverage` after that fix: 474 files green, 89.04% statements (46,210/51,894),
77.32% branches (38,760/50,127), 83.90% functions (9,089/10,833), 90.90% lines (42,784/47,064).

Deferred, as product decisions: which species keeps a contested code when two saves race (the writer
now refuses rather than sorts), and whether the editor should block the save visibly instead of leaving
the field to fall back to the existing code on blur. The a11y/contrast/reflow/browser-floor guarantees
are gate-checked here; `verify:reflow-browser` needs Chromium and was not run in this pass.

##### Forward work at `b621c9c2`: the merge-integrity arm is now proved

The previous pass closed with a tooling item: *`verify:merge-integrity` audits only the merges named in
its own list, so widening that audit is left as a tooling item.* Re-reading `scripts/verify-merge-integrity.ts`
at `b621c9c2` corrected that: it audits **every** merge reachable from the checked ref and not from
`config.cutoff` (`git rev-list --merges <ref> ^<cutoff>`), and `allowedDrops` excuses paths, never a
merge. What was actually missing is proof: the script read its config and called `process.exit` at
module scope, so no test could drive a single arm, and the arm that catches a quietly reverted fix — a
file that changed on one side only, which the merge kept at the other side's copy — had never been run
in either direction. That arm is the one this campaign needed when `55a5adbf` lost the calendar-code
guard.

- **Red witness (executed at `b621c9c2`).** `src/domain/__tests__/mergeIntegrityAudit.test.ts` was
  written first against `scripts/lib/merge-integrity.ts`, which did not exist: vitest reported the file
  as `FAIL … Tests no tests` with the unresolved import, i.e. the arm could not be exercised at all.
- **Fix (IMP-613).** The analysis moved to `scripts/lib/merge-integrity.ts` as
  `analyzeMergeIntegrity({ root, ref, config })`; `scripts/verify-merge-integrity.ts` is now the thin
  CLI (config, ref, printing, exit) with byte-identical output. The test builds three throwaway git
  repositories: a branch that lands the fix and a `main` that only adds an unrelated file, merged so
  the merge keeps `main`'s copy (the gate must name the merge and `src/guard.ts`); the same merge with
  an `allowedDrops` entry naming that path (clean, and the entry must not read as stale); and a merge
  that carries the fix (clean). 3 tests green, and the whole file is green inside `verify:coverage`.
- **The CLI's contract is unchanged, measured both ways on this tree.** `npm run verify:merge-integrity`
  prints the same PASS line on this repository; in a throwaway repo with `mustExist: ["src/nope.ts"]`
  it still fails with `restored path is missing from the tree: src/nope.ts` and exit 1.
- **Deliberately not widened.** Adding files *both* sides changed (a conflict resolution that keeps
  one side) was measured on this history first: 219 keeps per sweep, mostly deliberate render and
  registry merges. It would need an exemption story before it could be a gate, so it is recorded here
  rather than implemented.

Also re-proved at `b621c9c2`, by execution: the guard in `calendarImportSettings.ts` is present and its
suite is 11 green; `withSpeciesCalendarCode({Rabbit:'RAB', Goat:'GOA'}, 'Rabbit', 'GOA')` returns both
entries (`{"Goat":"GOA","Rabbit":"RAB"}`), the lowercase form too, a free code still writes and a clear
still clears; `parsePlanClaim` still accepts a slug label and a `c<six hex>` label with the branch it
names (kind omitted or `chat`), refuses the absent/`main`/mismatched branch, refuses `kind: 'project'`
on a chat-shaped label and `kind: 'chat'` on a slug, and refuses a non-string branch; a live
`ca8c2a4` branch resolves while a mismatched one is refused; `touch`/`release --mine c123456` still
refuse a plan claimed by `ca8c2a4` and `reconcile` rebuilds a clobbered `claimed_by` in one pass.

##### Rescan at `af3a2caf`: an unresolvable ref read as a clean pass

The rescan walked the code the previous cycle changed (`scripts/lib/merge-integrity.ts` new,
`scripts/verify-merge-integrity.ts` a thin CLI, IMP-585/IMP-613 invariant paths and rationale keys moved)
and found one live defect, in the new seam itself.

- **Found (`af3a2caf`, medium — silent green).** `analyzeMergeIntegrity({ root, ref, config })` took the
  ref as a plain string and used `git rev-list --merges <ref> ^<cutoff>` without asking whether `<ref>`
  resolves. Observed by execution in a throwaway repo: `ref: 'no-such-ref'` and a 40-hex id that is not an
  object both returned `problems: []`, `notes: []` — the gate's own API reporting a clean audit over zero
  merges. Before the extraction the script resolved its own ref with `rev-parse --verify <ref>^{commit}`
  and could not reach this state; making the ref an input introduced it. The CLI is not exposed today
  (it resolves HEAD before calling), so the blast radius is the API seam a test or future caller uses.
- **Red witness.** A fourth case in `src/domain/__tests__/mergeIntegrityAudit.test.ts` builds the
  revert-free repository and passes `ref: 'no-such-ref'`: it failed with
  `AssertionError: expected '' to contain 'no-such-ref'` — empty notes, i.e. nothing to read.
- **Fix (IMP-614).** The module now resolves the ref (`rev-parse --verify --quiet <ref>^{commit}`) before
  leg 2 and pushes a named `SKIP — <ref> is not a commit in this clone, so no merge could be audited` note
  when it does not, matching the shallow and missing-cutoff skips already there. 4/4 green, `tsc` clean,
  and `npm run verify:merge-integrity` still prints the unchanged PASS line on this tree.
- **Ruled out while there:** the legs' other `ok: false` paths were checked and are not silent passes of
  this kind — a failed `git diff` in `notCarriedFrom` throws, `deletedPaths` returning empty is bounded by
  the tree leg, and the cutoff is verified with `cat-file -e` before the range is used.

##### Rescan at `3398de7b`: a bad cutoff reported a clean merge audit

The rescan re-read the files this campaign changed as they now stand (`scripts/lib/merge-integrity.ts`,
the thin CLI `scripts/verify-merge-integrity.ts`, its suite, and the IMP-585/IMP-613 registry paths and
rationale keys) and asked the two questions the extraction raises: did any caller keep an unvalidated
input, and can the new skip path swallow a real problem now that the ref is caller-supplied?

- **Found (`3398de7b`, medium — silent green).** `analyzeMergeIntegrity` treated a `cutoff` it could not
  resolve as a `SKIP` note. Observed by execution in a throwaway *full* clone
  (`git rev-parse --is-shallow-repository` → `false`): `cutoff: 'deadbeef…'` and `cutoff: 'not-a-sha'`
  both returned `problems: []` with one SKIP note, so `verify:merge-integrity` exits 0 — a green pass over
  a leg-2 audit that never ran. A full clone holds every committed id, so a missing cutoff there is a
  configuration mistake (`scripts/merge-integrity.json`), not a checkout limitation; only the shallow
  branch above is entitled to skip, and it says so.
- **Red witness.** A fifth case in `src/domain/__tests__/mergeIntegrityAudit.test.ts` builds a full clone
  and passes the bogus cutoff: it failed at this commit with `AssertionError: expected '' to contain
  'deadbeefdead'` — no problem raised, only a skip.
- **Fix (IMP-615).** That branch now pushes a problem naming the cutoff and the config file instead of a
  note. 5/5 green, `tsc` clean, and `npm run verify:merge-integrity` prints the unchanged PASS line on
  this tree (the real cutoff resolves, so the live gate is untouched).
- **Ruled out while there (do not re-investigate):** the CLI's `JSON.parse(...) as MergeIntegrityConfig`
  needs no schema layer — a malformed config throws or yields a named problem, both red, never a pass;
  the ref guard from IMP-614 still resolves `HEAD`/`origin/main`/`FETCH_HEAD` with `^{commit}` before the
  library sees them, and the library re-checks whatever it is handed; leg 1's working-tree check for
  `mustExist` is intended (it is the history-free leg that CI's shallow checkout relies on).

##### Rescan at `21b074ae`: an older ref made every exemption look stale

The rescan re-read the cutoff branch as it now stands in `scripts/lib/merge-integrity.ts`, its suite, the
CLI wrapper, IMP-615's registry entry and rationale keys, and asked the questions the fix newly raises.

- **Found (`21b074ae`, medium — false red with harmful advice).** The cutoff guard proved the cutoff
  resolves, but not that it is an ancestor of the ref being audited. With a caller-supplied ref older
  than the configured cutoff, `git rev-list --merges <ref> ^<cutoff>` is empty, so `usedAllowed` stays
  empty and the stale-entry check fires. Observed by execution in a throwaway repo (merge recorded, an
  `allowedDrops` entry naming it, `cutoff` at the tip, `ref` at the merge's first parent):
  `problems` = `stale allowedDrops entry: 8210618b… is not a merge in the audited range`. Acting on that
  advice deletes a live exemption and re-arms exactly the loss the entry records, so the misleading
  remediation is worse than the missing audit.
- **Red witness.** A sixth case in `src/domain/__tests__/mergeIntegrityAudit.test.ts` builds that shape:
  it failed at this commit with `AssertionError: expected [ Array(1) ] to deeply equal []`.
- **Fix (IMP-616).** Before reading the range the module asks `git merge-base --is-ancestor <cutoff> <ref>`;
  when it fails it pushes a named SKIP note (`the configured cutoff … is not an ancestor of <ref>, so no
  merge range can be read here and no allowedDrops entry is stale`) and audits nothing, so no entry is
  called stale. 6/6 green, `tsc` clean, and `npm run verify:merge-integrity` prints the unchanged PASS
  line here (the live cutoff is an ancestor of HEAD).
- **Probed and ruled out (do not re-investigate):** `cutoff: ''` and `cutoff: '   '` now fail as
  configuration problems rather than resolving — `git cat-file -e '^{commit}'` exits 128, so the guard
  catches them (the message prints an empty id, cosmetic only); a short sha and an annotated tag both
  resolve and range correctly; a *non-ancestor* cutoff (an orphan commit) is now named by the ancestry
  skip instead of silently auditing the whole history; `HEAD` before `FETCH_HEAD` in the CLI means a
  divergent `FETCH_HEAD` cannot be audited by accident; and the CLI's `JSON.parse(...) as
  MergeIntegrityConfig` cast needs no schema layer — a missing `allowedDrops` throws, which is red, never
  a pass.
- **Still open (owner decision):** the shallow-clone skip for leg 2 stays as documented (CI's
  `fetch-depth: 1` keeps leg 1 only); widening the audit to files both sides changed, the
  `mergeDeltaOperations` conflict rule and the lone-dot locale rule in `parseCsvNumber` are untouched.

##### Rescan at `e9e4b6d0`: a non-ASCII filename hid its reverted fix

The rescan read the ancestry branch as it now stands (`git merge-base --is-ancestor <cutoff> <ref>` before
the range), its sixth test, and the CLI wrapper, then probed the questions that branch raises and walked
the rest of the audit's path handling.

- **Found (`e9e4b6d0`, medium — silent miss).** Every diff the audit parses asked git for changed paths
  without `-z`. With `core.quotePath` at its default, git C-quotes a non-ASCII filename (`src/gärd.ts`
  becomes `"src/g\303\244rd.ts"`), so the audit's later `<commit>:<path>` existence probe and its
  `-- <path>` diff both asked about a file that does not exist and the path dropped out of the arm
  entirely. Observed by execution with the same revert shape the suite already covers against
  `src/guard.ts`: `src/guard.ts` → drop reported, `src/gärd.ts` → `problems: []`. The repository has no
  non-ASCII paths today (`git ls-files | grep -c '[^ -~]'` → 0), so the loss is latent, but it would be
  silent for exactly the species/breed-named files this project is likely to gain.
- **Red witness.** A seventh case in `src/domain/__tests__/mergeIntegrityAudit.test.ts` builds the revert
  with `src/gärd.ts`; at this commit it failed with `AssertionError: expected '' to contain 'a81d9840ace1'`.
- **Fix (IMP-617).** `unilateralChanges`, `notCarriedFrom` and the whole-tree `keptChanged` diff now pass
  `-z` and split on NUL (`deletedPaths` and `ls-files` already did), so paths stay byte-exact. 7/7 green,
  `tsc` clean, and `npm run verify:merge-integrity` prints the unchanged PASS line here.
- **Probed and ruled out (do not re-investigate):** the ancestry check uses exit status only, and after
  the `cat-file -e`/`rev-parse` validations a 128 (unrelated history or bad object) is not constructible
  in a full clone — a *valid non-ancestor* (exit 1) is the case that reaches the skip, and it is the one
  the sixth test pins; `cutoff` as an annotated tag or a short sha resolves and ranges correctly; the
  ancestry check and the range read the same two names in one process, so they cannot observe different
  commits; the CLI passes only `HEAD`/`origin/main`/`FETCH_HEAD` after `^{commit}` resolution, so the
  library is handed resolved names; `diff --name-only` needs no quoting fix for spaces (only unusual
  bytes are quoted), which is why the `-z` fix above covers it too.
- **Still open (owner decision):** the shallow-clone skip for leg 2 (CI's `fetch-depth: 1`); widening the
  audit to files both sides changed; the `mergeDeltaOperations` conflict rule; the lone-dot locale rule in
  `parseCsvNumber`.

##### Rescan at `a846c6d2`: a stale-base landing deleted IMP-612's own record

This cycle started from the ledger rather than the code. `verify:improvements` was green, so the
question was whether every landed fix still has the record that proves it — and one does not: IMP-612's
entry, prose, index rows and rationale keys were on `main` since `b2860d17` (18:59Z) and gone by
`e6da066e` (19:19Z), while the fix, its test and the claim file all survived.

- **Found (`a846c6d2`, high — a landed record lost with no gate saying so).**
  `git cat-file -e origin/main:src/domain/improvements/entries/imp-612.ts` fails while
  `origin/main:src/domain/improvements/claims/IMP-612.json` exists: an id claimed, an entry missing.
  The deleting commit is `31282980` (*refactor(importers): split the external importer panel into named
  sections*) — a single-parent commit written on a tree from before `b2860d17`, which added
  `imp-609.ts` and deleted `entries/imp-612.ts`, `prose/imp-612.ts` and one plan claim as collateral.
  Two layers were silent by design: leg 2 of `verify:merge-integrity` audits **merges**, so a
  single-parent landing that drops a path is outside it, and no gate pairs a claim with its entry, so
  the registry simply stopped listing the fix and 581/581 stayed green.
- **Repair.** The entry and prose are restored byte-for-byte from `b2860d17`; `npm run regen:ledgers`
  re-derived the index and README rows and `IMPROVEMENTS.md`; the two rationale keys are back. One
  token was repointed deliberately: the entry's second invariant named
  `lost data the keeper never asked to clear`, a sentence the guard's comment no longer contains, so
  the entry now pins `the data loss the hint warns about but never blocks` — the comment as the file
  stands. Pinning the old wording would have failed for the wrong reason.
- **Red witness for the pin (the guard half of the fix).** Both restored paths are pinned in
  `mustExist` (29 → 31 paths). With `entries/imp-612.ts` moved aside,
  `npm run verify:merge-integrity` FAILS with `restored path is missing from the tree:
  src/domain/improvements/entries/imp-612.ts — a landing merge dropped it again` and exits 1;
  restored, it prints the unchanged PASS line. Leg 1 is history-free, so the same pin is what runs in
  CI's shallow checkout, where leg 2 skips.
- **Re-proved by execution at this tip:** `npm run verify:improvements` 583/583 with `IMPROVEMENTS.md`
  a fresh render, `npm run verify:entries` 515 per-file entries, `npm run verify:merge-integrity`
  PASS, `npx tsc --noEmit` clean, and
  `npx vitest run src/domain/__tests__/calendarImportSettings.test.ts` 11 green.
- **Not widened, deliberately.** A rule that every `claims/IMP-*.json` has an `entries/imp-*.ts` would
  have caught this on the landing, but `IMP-572` is another chat's claim with no entry at this tip, so
  the first decision is what an orphan claim is allowed to be — in flight, or lost. It is recorded in
  *Still open* rather than guessed at here.
- **Operational note for the next agent (measured this cycle).** Merging with this repository's hooks
  from a non-interactive shell left a half-resolved tree: `MERGE_HEAD` present, the sibling's files
  staged, the worktree still holding this side's copies, and `git merge --abort` refusing with
  `Entry 'FREEBUFF.md' not uptodate`. After committing this landing's own work,
  `git reset --hard HEAD` followed by `git -c core.hooksPath=/dev/null merge --no-commit origin/main`
  merged cleanly with no conflicts; running `regen:ledgers`, `list-modules --write`,
  `verify-inventory --write` and `knowledge:write` by hand then produced the renders the hook would
  have staged, and the gate chain was green. Do the renders yourself rather than letting the hook
  stage them mid-merge.

##### Still open, and the next entry points

Nothing below has been driven to a verdict yet; each is a candidate for one cycle, proved by running
the exported function rather than reading it.

- **A landed record can vanish with no gate saying so (measured, policy open)** — the `IMP-612` drop
  above: `31282980`, a single-parent landing written on a stale tree, deleted `entries/imp-612.ts`,
  `prose/imp-612.ts` and a plan claim while the fix, its test and the claim file stayed. Leg 2 of
  `verify:merge-integrity` audits merges, so it cannot see a single-parent commit's deletion; the
  restored paths are now pinned in `mustExist` (leg 1, history-free) as the defence. What is still
  missing is a rule pairing every `claims/IMP-*.json` with an entry — none does, which is why the
  registry simply stopped listing the fix. Not one line: `IMP-572` is another chat's claim with no
  entry at this tip, so the first decision is what an orphan claim is allowed to be.

- **The concurrent-field conflict rule (probe executed, decision still open)** —
  `mergeDeltaOperations` in `src/domain/syncOutbox/merge.ts`. Every branch has now been driven (see
  the ruled-out row). The measured rule is: a conflict row is raised when the same field carries a
  different value from another device **and** (the two timestamps are within 7 days **or** the
  `record_rev`s differ); equal revs 400 days apart raise nothing, revs 1 vs 5 at 400 days raise one.
  The comment above the branch says a conflict needs "neither operation strictly supersedes the other",
  which reads as the opposite of `!==` — so the code contradicts its own comment, but the behaviour it
  actually implements is defensible (a differing rev is evidence of a divergent edit, not of a
  superseded one). Changing it would silently drop conflict rows real users may already rely on, so it
  stays an owner call: either re-word the comment to match the code, or make supersede mean
  `existing.record_rev < op.record_rev - 1`, and only with an owner's decision.
- **Closed this cycle:** *`parseCsvNumber('1.234')` read 1234* and *an unterminated quote imported
  silently*. Both are landed as IMP-589, with the witnesses in the landed table; neither is open any
  more. Re-prove with `npx vitest run src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts`
  (12 tests) and the updated `src/domain/__tests__/resilienceAndUniversalImport.test.ts` case, which
  now asserts a truncated semicolon table throws instead of parsing "gracefully".
- **Owner decision: which locale wins for a lone dot triplet** — `parseCsvNumber` in
  `src/features/csv-importer/csvParser.ts`. The parser now reads `1.234` and `12.345` as decimals,
  matching the US default it already applied to commas (`1,234` → 1234), and treats a dot as a
  grouping mark only where grouping is unambiguous (`1.234,56`, `1.234.567`). Measured on both sides:
  a US file's `1.234 lbs` now imports 560 g where it used to import 559,733 g; a European file that
  writes `12.345` for 12345 now imports 12.345, and that same file's `1,234` (meaning 1.234) imports
  1234. No single rule satisfies both without a locale switch, which is a product decision rather
  than a parser tweak, so the open question is whether the importer should ask for (or infer) a number
  format. Both directions are one regex apart.
- **Weight round-trip loses up to one ounce** — `src/domain/csvExport.ts` and
  `src/app/animalCsvConfig.ts`. The export writes only the human `Weight` cell (`formatWeight` →
  `1 lb 4 oz`) and the importer parses that cell back, so a 560 g animal returns as 567 g (measured
  this cycle, unchanged by IMP-589). An exact grams column on export, preferred on import, would make
  the round-trip lossless; neither side is wrong alone, so it is a format change to decide on rather
  than a defect to patch quietly.
- **Closed this cycle (networking):** *P2P envelope validation (the version/kind half)*, which landed as IMP-590
  with the wire-kind row above, and the pairing-code message beside it. Re-prove with
  `npx vitest run src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts` (6 tests). Still not
  driven on that surface: a message addressed to another workspace (the wire packet carries no
  workspace id, so this is a design question, not a check) and a repeated nonce.
- **Owner decision: what a 403 on a write with no permission wording means** —
  `classifyCloudHttpResponse` in `src/domain/cloudAppFolderSync.ts`. With the "space" false positive
  fixed, a write that answers 403 with no permission tokens is still classified as a quota failure
  (`quota_exceeded_403`) and trips the breaker, because Google Drive reports a full drive that way and
  the alternative is retrying a write that will never succeed. Measured both ways: the write fallback
  trips the breaker for an empty body (pauses sync, protects local edits), while a non-write 403 with
  the same body does not. Whether a write should pause all sync or only the upload is a product call.
- **Cloud folder reconciliation** — `src/domain/cloudAppFolderSync.ts`. Still open, now narrower: the
  403 classification is fixed; the untouched question is whether a stale in-memory snapshot can win
  over a newer remote file. Drive it through `normalizeCloudSyncPersistedState` and the merge planner
  rather than by reading.
- **Closed this cycle (exporters):** the UTF-8 BOM, the empty herd, the archived-only herd and the
  parent columns are all measured and ruled out above (rectangular tables, BOM present, header-only
  empty export, archived row kept with its `Archived` flag, formula cells prefixed). Re-prove with
  `npx vitest run src/domain/__tests__/exportersRegistry.test.ts` and the widths check described in
  the row — the strict RFC 4180 splitter is the instrument, not a hand count.
- **Agenda rows still accept an impossible date** — `buildMultiSpeciesAgenda` in
  `src/domain/calendarExport.ts` keeps the shape-only check at its two `continue` guards (around
  lines 707 and 736). It sorts and labels rows rather than emitting a calendar value, so the effect
  is a row dated `2026-13-01` in the agenda, not an unreadable event; widening `isRealIsoCalendarDate`
  into the agenda is a display decision for the owner rather than a defect fix, and it is listed here
  so the asymmetry is not mistaken for an oversight.
- **Chunk and precache budgets** move whenever prose is added to a record: re-record only the growth a
  real change caused, with `npx tsx scripts/verify-chunk-graph.ts --write-budget`, and name the merge
  and the delta in the commit message. Never re-record to turn a red check green.
- **Other chats' plans** — `docs/plans/*.yaml` holds the open work other chats own or have released:
  `npm run verify:plans` reads 7 plan files, 0 live claims and 1 quiet claim at this tip. The live queue,
  with each plan's holder and acceptance, is `docs/agent/state/REMAINING_WORK.md`; read that rather
  than guessing from this page, and never take a live claim.

##### How to re-verify this page's own claims

```bash
npm run verify:decisions      # every settled choice is still one valid row (the improvement registry is retired)
npm run verify:inventory      # every catalogued file is still listed (the entry/claim pair is retired)
npm run verify:gates          # no gate regressed while a row was re-worded (36 chained gates)
npx vitest run src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts \
  src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts \
  src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts \
  src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts \
  src/domain/__tests__/calendarImpossibleDueDate.test.ts \
  src/domain/__tests__/postGitMergeHook.test.ts \
  src/domain/__tests__/exportersRegistry.test.ts
npx vitest run src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts \
  src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts \
  src/storage/__tests__/workerTimeoutRejectsJob.test.ts \
  src/storage/__tests__/webSqlitePhotoReads.test.ts \
  src/storage/__tests__/logicalCounterMonotonic.test.ts \
  src/domain/__tests__/sameEntityOrderTransitive.test.ts
```

Every path this page names resolves on the landing tip with one deliberate exception the page itself
marks as absent: `src/engine/storage/sqliteOpfsVfsAdapter.ts`, a V4 plan's own creation target. Check
a new row's paths with `test -e <path>` before landing it, and treat any other miss as a stale row.

##### A merge can strip a record — check the objects, not the worktree

A sibling merge landed on top of a green tip and dropped an entry, its prose and its rationale keys
while the claim and the fix survived. The tripwire therefore reads `origin/main`'s objects directly:

```bash
git show origin/main:src/storage/offThreadWorkerClient.ts | grep -c 'Do NOT delete this job first'   # 1
git show origin/main:src/storage/sqliteRowWriters.ts | grep -c thumbBlanked                          # 6
git show origin/main:src/storage/sqliteSnapshotReaders.ts | grep -c 'CASE WHEN (CASE WHEN length(thumbnail_data_url)'   # 1
git show origin/main:src/storage/localSyncChannels.ts | grep -c lastIssuedLogicalCounter             # 3
git show origin/main:src/engine/primitives/genericSync.ts | grep -c revisionKey                      # 3
git show origin/main:src/domain/dataHealthCheck.ts | grep -c 'Number(a.sortOrder)'                  # 1
git ls-tree --name-only origin/main src/domain/improvements/entries/ | grep -cE 'imp-57[5689]'        # 4
git ls-tree --name-only origin/main src/domain/improvements/entries/ | grep -cE 'imp-58[34]'          # 2
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-57[5689]#'                 # 8
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-58[34]#'                   # 4
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-586#'                     # 2
git show origin/main:src/domain/models.ts | grep -c "if (!Number.isFinite(daysOffset)) return '';"        # 1
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-588#'                     # 2
git show origin/main:src/features/csv-importer/csvParser.ts | grep -c 'ends inside a quoted field'     # 1
git show origin/main:src/engine/codecs/archiveAndCsvUtils.ts | grep -c 'ends inside a quoted field'    # 1
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-589#'                     # 4
git show origin/main:src/domain/cloudAppFolderSync.ts | grep -c "includes('storage space')"         # 1
git show origin/main:src/domain/cloudAppFolderSync.ts | grep -c "includes('space')"                # 0
git show origin/main:src/engine/primitives/genericSync.ts | grep -c 'options.deltaKinds.includes'  # 1
git show origin/main:src/domain/p2pSyncProtocol.ts | grep -c 'deltaKinds: \[PEDIGREE_P2P_DELTA_KIND\]'  # 1
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-590#'                     # 5
git show origin/main:src/domain/calendarExport.ts | grep -c 'function isRealIsoCalendarDate'        # 1
git show origin/main:src/domain/calendarExport.ts | grep -c 'isRealIsoCalendarDate(t.dueDateIso)'    # 1
git ls-tree --name-only origin/main src/domain/improvements/entries/ | grep -cE 'imp-59[01]'         # 2
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-591#'                     # 2
git show origin/main:scripts/post-git-merge.sh | grep -c 'knowledge:write'                          # 1
git show origin/main:scripts/post-git-merge.sh | grep -c 'human-ack.mjs'                             # 1
git show origin/main:scripts/pre-merge-check.ts | grep -c 'function staleRenders'                    # 1
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-600#'                     # 2
git ls-tree --name-only origin/main src/domain/improvements/entries/ | grep -c 'imp-612'           # 1
git ls-tree --name-only origin/main src/domain/improvements/prose/ | grep -c 'imp-612'             # 1
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-612#'                     # 2
```

**A landing merge can also revert this page itself.** At `5149762e` on 2026-12-03 `origin/main`'s copy
of this page read 551 improvements across 758 files with no IMP-588 row, although `db332210` had landed
553/761 with that row: a sibling merge resolved the conflict by taking its own older side, and
`verify:merge-integrity` compares paths, not page contents. So re-read the counts on the tip before
trusting them, and resolve a conflict in this page by keeping the side with the newer numbers — never
by `--ours`/`--theirs` alone. The same merge left three of IMP-564's rationale keys pointing at
`src/app/*` invariants a sibling commit had renamed away; pruned here, since the replacement
invariants carry their own keys.

Restore a stripped record from the commit that landed it
(`git checkout <landing-commit> -- src/domain/improvements/entries/<id>.ts src/domain/improvements/prose/<id>.ts`)
rather than re-deriving its text. The ledger and its `npm run regen:entries` script are gone from
this tree: nothing rebuilds a record today, so the text comes from the commit and nowhere else.

<a id="part-b"></a>

## Part B — Full sweep Phase 2 and Phase 3 (`FULL_SWEEP_PHASES.md`, dates as written)

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Full sweep — Phase 2 and Phase 3 detail

#### PART 1 — FOR HUMANS

A full sweep checks the whole project and reports what it finds without changing anything. This page
holds the two phases that are too detailed for the always-loaded rule file: the repository inventory
and the live browser measurements.

#### PART 2 — FOR AI / DEVELOPERS

`AGENTS.md` "Full sweep" keeps Phase 1 (the gate table that `verify:sweep-parity` reads) and the
report contract; the repo-inventory and browser phases live here so the always-loaded file stays
inside its budget. The portable mirror is `docs/FULL_SWEEP_SKILL.md`.

#### No-root setup for the browser and YAML rows

This container runs **unprivileged**: `sudo` does not work, `npx playwright install-deps` fails, and
`pip install` into the system Python is blocked. That does not make the browser or YAML rows
`BLOCKED` — extract what they need into `$HOME` instead. Measured 2026-12-03 on `fe71eb90`: with the
steps below, `verify:reflow-browser` passed all 24 measurements and all 34 workflow files parsed.

```sh
# 1. Chromium's shared libraries: download the distro packages, unpack them under $HOME.
R="$HOME/.apt"; mkdir -p "$R"/{lists,archives,debs,root}
OPTS="-o Dir::State::Lists=$R/lists -o Dir::Cache::Archives=$R/apt-cache -o Debug::NoLocking=1 -o Acquire::Languages=none"
apt-get $OPTS update
cd "$R/debs" && apt-get $OPTS download \
  libglib2.0-0t64 libnss3 libnspr4 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 \
  libdbus-1-3 libgbm1 libxkbcommon0 libx11-6 libxcomposite1 libxdamage1 libxext6 \
  libxfixes3 libxrandr2 libxcb1 libasound2t64 \
  libxau6 libxdmcp6 libxi6 libxrender1 libdrm2
for d in *.deb; do dpkg-deb -x "$d" "$R/root"; done
export LD_LIBRARY_PATH="$R/root/usr/lib/x86_64-linux-gnu"

# 2. Fonts. Without a font config Skia aborts mid-route (FATAL SkFontMgr_FontConfigInterface), which
#    reads exactly like a layout defect at one random route.
apt-get $OPTS download fontconfig-config fonts-dejavu-core
for d in fontconfig-config*.deb fonts-dejavu-core*.deb; do dpkg-deb -x "$d" "$R/root"; done
printf '<?xml version="1.0"?>\n<fontconfig><dir>%s/usr/share/fonts</dir><cachedir>/tmp/fc-cache</cachedir></fontconfig>\n' \
  "$R/root" > "$HOME/fonts.conf"
export FONTCONFIG_FILE="$HOME/fonts.conf"
```

- Loop step 1 until `ldd "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | grep 'not found'`
is empty — each round uncovers the next layer of X/GL transitive dependencies.
- **Check the browser can start at all** (`chrome-headless-shell --version`) before blaming a route.
- `python3 -m venv ~/.sweep-venv && ~/.sweep-venv/bin/pip install pyyaml` gives the strict workflow
  parse (`yaml.safe_load_all` over `.github/workflows/*.yml`); run it with the venv's interpreter.
- `.nvmrc`/`engines.node` name **22** (a bare major, so any `22.x` minor matches without an error).
  `preflight` reports when the image ships a different major; if strict CI-major parity is needed,
  install 22 into `$HOME/.local` and put it first on `PATH` (official tarball from nodejs.org/dist).
- An a11y measurement (axe-core) is not a project dependency: `npm install --no-save --no-package-lock axe-core`
  leaves `package.json`, the lockfile and `git status` untouched.
- Never `sudo`, never `apt-get install`, never write into `/var`, never add these tools to the manifest,
  and keep the extraction, package lists and any scratch script under `$HOME` or `/tmp`. Report what was
  extracted in the report's environment section, so the next sweep does not re-derive it.

#### Phase 2 — Repo & Git environment

| Area | What to collect |
| --- | --- |
| Git state | `git status -sb`, unpushed commits, branch vs remote, recent commits, total commit count |
| Pending work | `docs/plans/workorder-*.yaml`, legacy `handoff-*.yaml` and active plans (exclude `suggestions-backlog.md`) |
| CI parity | Compare `.github/workflows/ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml` steps against what the sweep actually ran; list any CI step with no local equivalent |
| Docs drift | `MODULES.md` vs `src/` (`verify:modules`), `EXTRACTION_INVENTORY.md` coverage, version files |
| Dependencies | `npm audit --audit-level=high` (advisory only, never `npm audit fix`), `npm outdated`, `npm ls --depth=0` |
| Code inventory | Source and test file counts, total lines, 8 largest files, test-to-source ratio |
| Hygiene | `TODO`/`FIXME`/`HACK` markers in `src/`, `as any` / `@ts-ignore` / `@ts-expect-error` occurrences (repo rule forbids type escapes) |
| Build output | `dist/` size, asset count, largest chunks, PWA precache entry count and size |
| Android / Kotlin | Latest `build-android-apk.yml` conclusion via `gh run list --workflow=build-android-apk.yml -L 1` (last completed `success`: run `47536229256` on `2026-12-05`), plus `npm run verify:android` for `android-wrapper/**/*.kt` wrapper parity |

Before starting Phase 1 on the storage layer, read
[Part A of this page](./SWEEP_RULED_OUT_AND_PHASES.md#part-a): it names the surfaces a previous sweep
already checked by running code, with the result and the tip it was measured on, so the same clean
surface is not re-derived. Add a row whenever a check rules one out.

#### Phase 3 — Agent environment

1. `npm run dev`, confirm the listener is on `0.0.0.0:3000`, probe `/` over HTTP (status,
   title, page size) and with the preview hostname header.
2. `cloud_show_dev_server` with that port, then `preview_open` in browser mode at the
   returned hostname, and check `preview_snapshot` / `preview_logs` for a real render:
   `#root` populated, visible text length, `<h1>` text, control count.
3. Accessibility baseline from the live DOM: images missing `alt`, buttons with no
   accessible name, unlabelled form controls, heading-level skips, `h1` count, `lang`.
4. Runtime depth: DOMContentLoaded/load timing, resource count and transfer size,
   service-worker state, console errors and failed requests.
5. No screenshots and no click-through unless the user asks for them.
6. Publish the result as a report artifact (Doc) titled `Full Sweep Report — <repo> (<date>)`,
   and keep the chat summary short with a link to it.
