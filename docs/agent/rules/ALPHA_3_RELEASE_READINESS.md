SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

Alpha 3, the V3 tag and `v0.1.0-alpha.3` were one release and one gate. The tag `v0.1.0-alpha.3` is
cut and published on 2026-12-21, on `AskKim/Pedigree` `release` at `baadeb2` (pre-release published
01:27 CST with the PWA zip, APKs and Windows installers), and the rows that waited for it can start.

The code was green. The V3 gate was Kim's gate in the live row
`2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`: CSV import works fully, a friend imports their own
herd through the CSV path, uses the app for a day without a dead end, and gets their data out and in
whole. CSV in and CSV out work fully at V3; Evans and Everbreed are after V3 and before V4. Offline
handling fixes were a firm tag block; the dated record in [`V3_TAG.md`](../V3_TAG.md) says Kim's one
phone check over them and the OAuth callback row had not happened at 2026-12-19, and the 2026-12-13
data-loss and database failures were not proved gone on both phones. The tag call stayed Kim's until
the tag was cut and published on 2026-12-21.

## PART 2 — FOR AI / DEVELOPERS

Measured on `main` at `02ce943ad`, 2027-01-02.

### Passes today

- `npm run verify` **exit 0** on the last full run: `verify:gates` PASS, coverage floor green; today's
  tree has **1,160 test files**.
- `npm run build` exit 0; `verify:chunks` PASS, every bundle budget held. Ceiling **4488** in
  `scripts/chunk-budget.json` (keeper precache ceiling, 4726 KiB).
-   `verify:versions` PASS (**12 checks**: `0.1.0-alpha.4`, schema 6, versionCode 3, `changelogs/3.txt`
  release notes, desktop `Cargo.toml`, WiX).
- `preflight:lint` OK; `audit:docs` 0 findings.
- CI runs on `fa6d51ea8` were queued when this was read (Preflight CI #3758, Repo Guardrails #4025,
  CI #3947).

### The wart gate still stands

```
WART_TOTAL crit=0 high=12 med=28 low=20 info=38   WARTS_NOT_RUN=0
WART_GATE: FAIL — critical or high findings are open.
```

**12 high findings, 10 distinct**: 5 yours, 3 unowned refactors, 1 stale sweep, 1 CI row awaiting a
run's step list (`CI #2592` did pass on `1ed4120`). One closed breeding-test row is still in the report
total; two rows are one step repeating another step's row.

### Closed this session

| Finding | How it closed | Evidence |
| --- | --- | --- |
| Exporters tab opened with every exporter module off | Fixed: `kindling-records-csv` mapped to `csv-exporter`, plus a guard test | 20 tests pass |
| Two breeding tests asserted the old `Junior` newborn | Fixed to the model: `Kit`, and tattoo `D1-K2` | 52 tests pass |
| Nine tests asserted doors the hidden-module cut removed | Fixed to `MODULE_STATUS` and the Kits chip | 115 tests pass |
| `agent-optimization-audit` ledger row read high=1 | False: its own report says high=0 since run 12 | row corrected, dated note |

**Data-loss fault, its own row.** `SpeciesProfile.juniorAgeMonths` was never stored, so a restore reset a
custom junior age (a rabbit at 5 months to the 6-month default, or a cavy to its 4-month default), and
the restore check failed.
Fixed in four named places: the column in `species_profiles` (`src/storage/sqliteSchema.ts`), the
forward-only `ALTER TABLE species_profiles ADD COLUMN junior_age_months` (`src/storage/webSqliteSchema.ts`),
the write in `upsertSpeciesRow` (`src/storage/sqliteRowWriters.ts`), the read in `mapSpeciesProfileRow`
(`src/storage/sqliteRowMappers.ts`). Proven by `snapshotRestoreRoundTrip`, which failed before and passes now.

### Red, and yours

1. **Tag and release — done 2026-12-21.** The tag `v0.1.0-alpha.3` is cut and published on
   `AskKim/Pedigree` `release` at `baadeb2`; rows that waited for it can start. Publishing remains
   the owner's call (`release-dispatch`, `release-final-go-no-go`).
2. **First-run landing — decided 2026-12-24: Home (All Species).** Kim's call: "Home is home lol."
   Fresh setup now lands on Home (`38eace21d`), and the click-through gate expects Home (All Species)
   again (the product and the journey agree).
3. **Search Console plus sitemap** — add the Google and Bing verification secrets, verify the property in Google Search Console and Bing Webmaster Tools, and submit the sitemap (`account-verification-strings`).
4. **`lightningcss` licence** — 12 MPL-2.0 build-time packages: accept on the record or replace it.
5. **Installed-client upgrade** — needs a tagged build or a device holding the last build
   (`device-apk-upgrade`).

Also still open, and still yours: the two OAuth device proofs (`account-oauth-two-device-proofs`) — a real
account pushing a delta from one device and reading it on another — and the leaked Google API key row
(`settings-rotate-leaked-key`), deferred to its 2027-01-09 recheck. The full open list is the human
queue (`src/domain/humanAttentionRegister.ts`): **142 open items, 11 hard**; the release section has 8
rows (`release-human-testing`, `release-post-merge-smoke`, `release-offline-reload`,
`release-recovery-accepted`, `release-final-go-no-go`, `release-dispatch`, `release-branch`,
`hold-release-time-checks`), and other
hard rows include `account-android-signing` and `account-verification-strings`.

Not yours, still open: **131 functions over 250 lines**, the 964-line store, and no file over 2,000
lines. Cut 1 (backup, restore and wipe wiring) and the `pdfExporter.ts` split are done. The sweep stays
stale (17 steps, a day); stamping it without running it would be a lie.

### The deploy

**Green preview.** Latest completed A3-5 Pages run **50092840417** on **`b259edcda`** succeeded on
2026-12-17, and the preview answers 200 with `assets/index-DlnRFTw0.js`; run **50095364966** on
`8dd103043` was still in progress when this was read. That is the A3-5 preview only. The live site is
the `release` branch in `AskKim/Pedigree`, which answers 200 with `assets/index-Gy6j0lg1.js`. Nothing
landed on `main` is live until you promote that branch and press Deploy Pages in `AskKim/Pedigree`
(`release-plan.md`, hard row `release-branch`).

### The three refactor highs, judged

None of them can break the release if left alone: she ships a data registry, and a long store body is
ugly, not lethal. Details are in
`AskKim/buffy` `agent/archive/state/REFACTOR_PLAN_WORKSPACE_STORE.md`, which records **Cut 1 done**
(backup, restore and wipe wiring) and the `pdfExporter.ts` split done (now a 56-line entry). The store
file is 964 lines and its hook spans lines 93–960 (**868 lines**); **no block in it is over 80
lines**, because `storeSliceBoundary` passes (max 24). The "13 files over 2,000 lines" list is stale —
the named files are now 25–897 lines, leaving no file over the line (the largest is
`src/hooks/__tests__/utilsFeaturesAppResiduals.test.tsx`, 1,945).

### Her order

1. Accept or reject `lightningcss`. The first-run landing is decided: Home (All Species). The
   release dispatch is done for `v0.1.0-alpha.3`: the tag is cut and published on 2026-12-21, on
   `AskKim/Pedigree` `release` at `baadeb2`. Promote the release branch and press Deploy Pages in
   `AskKim/Pedigree` if the live site should move. Rows that waited for the tag can start, including
   the APK and the installed-upgrade proof.
2. Verify Search Console and submit the sitemap, and do the two OAuth device proofs on the same devices.
   Without these the release ships, but the crawl evidence and the sync proof stay missing.
