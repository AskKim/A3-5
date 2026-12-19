SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Find the edge pushes past ten batches and names its cap

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `freebuff/83ff5f69b25ef54450234dc5`.
**Landed:** through the Merge Train on 2026-12-15.

On 2026-12-15 Kim ran `Find the edge` on her Galaxy A16 in Chrome, on the preview build from tip
`6a825bf7`. It finished all 10 of 10 batches without a refusal and showed
`This phone held every batch`: 27,231 rows in all, 123.2 seconds, 1.3 GiB written by the run, and
170 MB used by the app in the browser by `navigator.storage.estimate`. The tool was right; it had
just run out of batches. This change extends the plan and adds an honest cap.

**Old plan:** 10 batches from 200 to 7,695 animals. The largest batch was batch 10: 7,695 animals,
769 litters, 769 photos and 9,236 rows. All 10 batches added up to **27,231 rows**.

**New plan:** the first 10 batches are unchanged. Three more batches continue upward, and the
schedule stops before a batch would pass the 100,000-row cap:

| Batch | Animals | Rows | Total rows after it |
| --- | --- | --- | --- |
| 1 to 10 (unchanged) | 200 to 7,695 | 241 to 9,236 | 27,231 |
| 11 | 11,543 | 13,852 | 41,083 |
| 12 | 17,315 | 20,780 | 61,863 |
| 13 (new largest) | 25,973 | 31,168 | 93,031 |

All 13 batches add up to **93,031 rows**. The next 50% batch would be 38,960 animals and 46,753
rows, taking the total to 139,784, so it is not scheduled.

**The cap:** `100,000 rows or 2.0 GiB (2 GB) written by the run, whichever comes first`. A run stops
before a batch that would pass the row cap, and after a batch when the run's own written-byte count
reaches 2 GiB. The cap stop is a normal end, not a failure.

**What the panel says now:**

- Real refusal: headed `Where this phone stopped`, first line
  `Refused at <rows> rows, in the <animals>-animal batch.`
- Cap reached: headed `The tool stopped at its cap`, first line
  `Stopped at the tool's cap; this phone did not refuse.` A second line states the cap.
- All scheduled batches fit and no cap reached: headed `This phone held every batch`, first line
  `No refusal: every batch fitted, <rows> rows in all.`

The question before the press now names the new expected range (up to 93,031 rows in 13 batches,
200 to 25,973 animals) and the re-estimated disk space for the plan (about 946 MiB with the shared
photo-text formula). The panel still reports bytes written by this run, the browser's space estimate
for the whole site, and the time.

**Clear:** Clear still removes every row with the `stress-` prefix, from the snapshot and every
growth batch this page wrote, and reports the rows removed, the space freed and the time taken in
`Cleared`. The old ten-batch desktop walk cleared 27,222 rows in 8.7 s. A Clear at the new largest
batch (31,168 rows) is pinned by the unit/store tests below; the real phone time is for the next
phone run to write down.

**If the tab dies:** the existing `Last run` record is unchanged. Its synchronous heartbeat is
written before and during the run, so a killed tab still shows `Last run` on the next open.

## PART 2 — FOR AI / DEVELOPERS

### What changed

| File | Change |
| --- | --- |
| `src/domain/storageStress.ts` | `STORAGE_STRESS_GROWTH` keeps `startAnimals: 200`, `growthPercentPerBatch: 50`, sets `maxBatches: 14`, `capRows: 100000`, `capBytesWritten: 2 * 1024 ** 3`. `storageStressGrowthBatches()` stops before a batch that would pass the row cap, giving 13 batches / 93,031 rows with the first 10 unchanged. Added `storageStressGrowthCapReason`, `describeStorageStressGrowthCap` and `estimateStorageStressGrowthBytes` (shared bytes formula with named presets, re-estimated for the whole plan). |
| `src/components/StorageStressPage.tsx` | `EdgeReport` gains `capReason`. `handleFindEdge` checks the cap before and after every batch with the measured `readRunBytesWritten()` count and the next batch's rows; a cap stop records `finished`, a refusal still records `failed`. The saved-to-cap run shows `The tool stopped at its cap` and `Stopped at the tool's cap; this phone did not refuse.` The question before the press names the reachable rows/batches, the plan's disk estimate and the cap. `Last run`, Clear, Export and the refusal path are unchanged. |
| `src/domain/__tests__/storageStress.test.ts` | Pins the first ten batches exactly, the 13-batch / 93,031-row total, the next batch crossing 100,000 rows, the cap reason helper, the growth space estimate, and Clear at the new largest batch with keeper rows kept. |
| `src/app/__tests__/storageStressRun.test.ts` | Store test: `removeStressRun` removes all 31,168 rows of the new largest batch and leaves keeper rows in every table. |
| `src/components/__tests__/storageStressPage.edge.test.tsx` | New cap test: with written bytes at 2 GiB the run stops after the first batch, shows the cap sentence, does not show a refusal or `This phone held every batch`, and reports `1 of 3 batches written`. Existing refusal and held-every-batch tests still pass. |
| `AskKim/buffy` `agent/PHONE_TEST_LIST.md` | Human part step 2 names the new 13-batch expected range, the A16 result, the cap and the cap sentence; step 6 asks for the Clear time at the new size; PART 2 labels kept honest. The two-state structure is unchanged. |
| `src/domain/README.md`, `src/components/README.md` | Row descriptions updated for the 13-batch plan and cap. |

No new module and no new dependency. `AskKim/buffy` `agent/PHONE_TEST_LIST.md` keeps its two-state structure.

### Failing-first tests

Written and run red before the code change on 2026-12-15: 3 files failed with 3 failed / 9 passed
(the domain schedule test, the new largest-batch Clear store test and the cap sentence page test).
After the change the focused Storage Stress + Admin suites ran 18 files / 123 tests, all passed.

### Checks seen

- `npx tsc --noEmit` — exit 0.
- Storage Stress + Admin suites (18 files) — 123 passed.
- `npm run build` — exit 0.
- `npm run verify:chunks` — PASS: 109 chunks, 628 static edges, 0 cycles, largest code chunk 372 KiB
  (`index`), precache 129 entries / 4401 KiB, boot 26 chunks / 1196 KiB, all budgets held.
- `npm run verify:gates` — PASS (all 54 gates, after `npm run knowledge:write` rebuilt the inventory).
- Byte cost, measured on the all-modules build (`npm run build:audit`, `AdminScreen` chunk):
  146,501 B before → 147,809 B after, **+1,308 B (+1.28 KiB)**. The page stays behind Admin; the
  keeper entry chunk is unchanged.

### Looked at in a browser

Built dev preview (`base /A3-5/`) served for the cloud browser, Chromium at 390 × 844 and
1280 × 900. Reached `Settings` → `Admin` → `Storage Stress`. Read the updated `Find the edge`
paragraph (`...cap of 100,000 rows or 2.0 GiB written by the run, whichever comes first...`), opened
the confirmation question and read `It writes up to 93,031 rows in 13 growing batches of 200 to
25,973 animals (about 946 MiB on disk if it reaches that size)...`, then cancelled. Console errors:
none. No real write was started on the desktop, and the cap panel itself was not reached in the
browser; the unit test pins it. The real A16 run, its result and the Clear time at the new size wait
on the phone.

### Still open / waits on Kim

- Run `Find the edge` on the Galaxy A16 (State A and State B) on the next preview build and write
  down whether it refuses, stops at the 2 GiB cap, or holds all 13 batches, plus the row count,
  seconds, bytes written and `Cleared` time at that size.
- If the phone reaches the cap sentence, confirm the panel reads plainly and record the exact text.
