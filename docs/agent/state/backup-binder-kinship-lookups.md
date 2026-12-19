SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the backup's printable binder, measured on a 427-animal herd

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is the state page for one measured, function-preserving pass on the backup writer. Another agent
can repeat the reading from this page alone.

- **Chat and plan.** Chat `d2e9b3e5d8c93af85d467246`, branch
  `freebuff/d2e9b3e5d8c93af85d467246`. No `docs/plans/` file owns this job, so no claim is taken; the
  request is the plan.
- **The cost, measured first.** The complete backup (`.ZIP`) writes the herd's printable binder, and
  on the map's 427-animal herd that binder is most of the file-building time: **39.3 ms of the 63 ms
  the writer spends building files**, before the zip compression. Inside the binder, one walk ran
  once per animal and rebuilt the same two lookups every time.
- **The change.** The binder now builds those two lookups once and hands them to every animal's
  kinship walk. The answer for each animal is the same object it was before, and the binder's HTML
  is byte-identical.
- **The result.** The herd's binder fell from **39.3 ms to 32.4 ms** (−6.9 ms, −18%), and the kinship
  walk itself from **6.6 ms to 2.4 ms** (−64%) for the same 300 animals. The whole archive moved
  107.1 → 101.5 ms, which is inside this machine's noise.
- **What waits on Kim.** Nothing. The rest of the binder's time is drawing 4.9 MB of HTML, and the
  two per-animal scans that remain would cost about 5 ms and can change a rare label, so they were
  left alone.

## PART 2 — FOR AI / DEVELOPERS

### Where the time goes, before the change

Keeper herd as `seed-backup.ts` builds it — `UniversalPedigreeImporter.parse` over
`docs/agent/memory-map/herd-large-427.csv`: 427 animals (300 in herd), one species (Rabbit), 11
species profiles, no photos. Node 24.22.1, 4 vCPU cloud VM, load average 0.2–0.4. Seven runs per
phase, median reported, machine idle between phases.

| Phase | Median | Share of the file-building phase |
| --- | --- | --- |
| `buildCompleteBackupZipFiles`, binders on | 63.0 ms | 100% |
| `buildCompleteBackupZipFiles`, binders off | 7.8 ms | 12% |
| One species binder, `generateSpeciesBinderHtml` (427 animals) | 39.3 ms | 62% |
| Inside it, the per-animal kinship walk, 300 in-herd animals | 6.6 ms | 10% |
| Whole archive, files + `zipSync` | 107.1 ms | — |
| Whole archive, streamed (`streamCompleteBackupZipArchive`) | 117.4 ms | — |

The binder's own 4.9 MB of HTML is the largest single item, so the removable part had to be inside
the walk. 55% of one `computeAnimalKinshipSummary` call was building `herdById` from the species herd
(6.73 ms of the 12.23 ms a 300-call walk cost, measured with a scratch script at the time), and the
binder asked for one walk per animal: 427 builds of the same 427-entry map per binder.

### What changed

Three edits, no new dependency, no change to any exported signature a caller outside the binder uses:

- `src/domain/binder.ts` — a new `AnimalKinshipLookups` type and `buildAnimalKinshipLookups(careLogs,
  herdById)`, and an optional fifth parameter on `computeAnimalKinshipSummary`. Without the parameter
  it builds both lookups exactly as it did; with it, it reads them.
- `src/domain/binder.ts` — `generateSpeciesBinderHtml` builds one lookups object per binder and hands
  a one-argument closure to the dossier builder. The `herdById` it passes is the map the dossiers
  already read for the COI and the parents, so the binder builds no extra map.
- `src/domain/binderSections.ts` — the section context's `kinshipFor` takes the animal only, so a
  section cannot pass a herd that does not match the lookups it was given.

Why the answer cannot change: the lookups hold exactly what the walk derived before — the species
herd by id, and the show-leg count per animal — from the same two lists the binder passes to the
walk. The remaining per-animal work (offspring and sibling scans, the ancestor walk, the sorts) is
untouched.

### Before and after, side by side

Two rounds, each round running the whole harness on the reverted tree and then on the changed tree,
back to back, so a slow minute is paid by both sides.

| What was measured | Before | After | Change |
| --- | --- | --- | --- |
| One binder, 427 animals (round A, 7 runs) | **39.3 ms** [38.8–40.3] | **32.4 ms** [31.2–33.3] | **−6.9 ms, −18%**, ranges do not overlap |
| Kinship walk, 300 calls, per-call lookups vs one (round A) | 6.6 ms [6.4–7.7] | 2.4 ms [2.4–2.4] | −4.2 ms, −64%, ranges do not overlap |
| One binder, 427 animals (round B, 9 runs, busier machine) | 44.9 ms [41.8–53.0] | 41.0 ms [37.4–48.3] | −3.9 ms; ranges overlap, so read it as "about −4 to −7 ms" |
| Kinship walk, 300 calls, both ways in one run (round B) | 8.1 ms [7.5–17.5] | 2.8 ms [2.8–3.4] | −5.3 ms, ranges do not overlap |
| Whole archive, files + `zipSync` (round A) | 107.1 ms | 101.5 ms | −5.6 ms, inside the noise |
| Whole archive, streamed (round A) | 117.4 ms | 113.3 ms | −4.1 ms, inside the noise |
| `buildCompleteBackupZipFiles`, binders off (control, unchanged code) | 7.8 ms | 8.0 ms | noise, as expected |

The honest reading: the binder gain is real and repeated (−6.9 ms with disjoint ranges on an idle
machine, −3.9 ms on a busy one), and it is consistent with the walk saving scaled to 427 calls
(4.2 ms × 427/300 ≈ 6.0 ms). The whole-archive figure carries a ±5 ms spread on this machine, so it
is quoted as "inside the noise", never as the gain.

### Output bytes are identical

The writer stamps the clock into its own text, so the harness normalises ISO timestamps before it
hashes. The binder's normalised SHA-256 (first 16 hex) was **`6d5beead65c43ca6` before the change and
`6d5beead65c43ca6` after it**, and the same value on three separate process runs — the herd, the
kinship labels, the noteworthy tables and the ordering are unchanged. The zip is 165,586–165,594 B
across runs, the few bytes moving with the backup's own export timestamp inside `pedigree-backup.json`
(534,073 chars both before and after).

### What it costs in the bundle

The same 110 chunks before and after, and the entry chunk is unchanged at **382,028 B** (identical
size, different content hash): the binder sits in modules outside the entry. Total JavaScript grew
**+330 B**, all of it the binder's two copies — `archiveAndImport.worker` 306,356 → 306,523 B
(+167) and `thermalCageCard` 93,645 → 93,808 B (+163). `npm run verify:chunks` reports 110 chunks, 629
static edges, largest code chunk 374 KiB, PASS.

### The test that catches the regression

`src/domain/__tests__/binder.test.ts`, two new cases:

- *answers every dossier from one set of kinship lookups, and gives the same answer with or without
  them* — for a seven-animal herd (sire, dam, full sibling, half sibling, grand-offspring, one show
  leg), every animal's summary through the lookups deep-equals the four-argument call, and the
  relationships still name `dam`, `half`, `kid2`, `sire` and the grand-offspring.
- *counts show legs once per binder, not once per animal on the page* — reads one care log's `type`
  through a getter and requires the count to be the same for a 24-animal herd as for a 3-animal one.
  Measured red before the change (**26 reads at 24 animals against 5 at 3**) and green after.

### How to repeat the reading

```
npm ci
git checkout <this commit>^ -- src/domain/binder.ts src/domain/binderSections.ts   # the before tree
npx tsx docs/agent/memory-map/backup-write-cost.ts 7
git checkout <this commit> -- src/domain/binder.ts src/domain/binderSections.ts    # the after tree
npx tsx docs/agent/memory-map/backup-write-cost.ts 7
```

Each run prints, per phase, the median and every raw run. The script builds the herd itself, so it
needs no browser, no server and no prepared profile, and it refuses a herd that is not 300 active of
427. Read the binder and kinship lines first: those are the tight figures. Treat the whole-archive
lines as ±5 ms on a shared machine.

### What was measured and not taken

- **The two per-animal scans that remain** (offspring, then siblings and grandchildren, each walking
  the whole species herd): about 5 ms of the binder's 32.4 ms today. Replacing them with an index
  means registering relatives in a different order, and two relations share a priority — half sibling
  and grand-offspring — so a candidate that is both could show the other label. That is a change to
  what a keeper reads, for 5 ms, so it waits for a decision instead of riding this pass.
- **The dossier HTML itself**, about 27 ms of the 32.4 ms: 427 pages of strings with pedigrees,
  genetics, health and shows. Cutting it means cutting what the binder prints.
- **`exportWorkspaceBackupJson` (1.4 ms) and `exportAnimalsCsv` (8.7 ms)** were measured on the same
  herd and are already proportional to their output: nothing repeated to remove.
- **The restore path is closed** for this kind of pass: `AskKim/buffy` `agent/memory-map/RESTORE_RETAINERS.md`
  disproved both candidate copies with tagged runs, so nothing there was re-opened.

### Landed

- Code, tests, this page, the harness and the two README rows: commit `6f7cedf42`.
- The wire entry and the rebuilt index: commit `a87cf764b`; branch tip queued `2f4bb0d1e`.
- A first queue attempt (`a87cf764b`, queue `1797294387772`) quarantined on wire-file conflicts with
  other chats' landings — no gate was red. `main` was merged again (`2f4bb0d1e`), and the landing
  merge on `main` is `f96fc74c0`, followed by the train's own registry commit `b64708c34`.
- The ledger line below was added after the landing, so it waits on one more pass through the train.

### Next exact step

Nothing for this change. A later run that changes the binder should re-read
`npx tsx docs/agent/memory-map/backup-write-cost.ts 7` before and after it, as above.

### What waits on Kim

Nothing for this change. One decision is offered, not needed: the per-animal kinship scans (about
5 ms of a 32.4 ms binder) and the two labels they could touch.
