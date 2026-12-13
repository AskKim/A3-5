# A3-5 — Landed

## PART 1 — FOR HUMANS

Four of the five V3 fixes are in, and the test suite blocks a bad change now instead of letting it through.

Two things got fixed on the way that mattered more than they look: a restore used to bring deleted animals back to life, and nothing used to be able to stop a merge.

## PART 2 — FOR AI / DEVELOPERS

Newest first. A landing is proven by ancestry and by no `failed-*` branch, never by the commit id matching, because the train adds commits.

### 2026-12-13

- **this landing** — a check that fails a hidden module in the boot closure, and the two offenders
  it found: the OCR pipeline imported by the wiring (61 KiB chunk) and the genetics engine forced
  into the `domain-foundations` boot group (27 KiB). Boot at base `/`: 29 chunks / 1198 KiB → 27 /
  1170 KiB. No exemption was needed. Declared build-only in the preflight manifest so `preflight:lint` accepts it.
  `verify:gates` 44/44; WIRE entry at `11:05 CST`.

- **`ee585ee2b`** — docs only: `docs/agent/team/CROSS_TALK_FINDINGS.md` and `docs/agent/PEDIGREE_EXPRESS_PLAN.md` exist and are listed; `AGENTS.md` §5.5 now names the core copy's five preconditions, the V5–V6 window and the go/no-go, says no measurement is fixed yet, and keeps "lean" (the AI Studio workaround) apart from the product. No gate, ceiling or count changed.

- **`dfd5fb0a2`** — the ARBA identity guard: `registrationNumber` and `grandChampionNumber` are proved to live in the core record (a test fails, naming the module and the field, if either is reached only from a hideable module), to survive the internal vault backup and the keeper's own `.JSON` export and restore, and to stay on the profile while `shows` and `e-legs` are hidden, with the record byte-identical. No ceiling, count or gate changed.

- **this landing** — the three keeper-walk defects: a kit is no longer offered as a breeding parent
  (`isAnimalNonAdult` in the parent candidates, with the test that would have caught it), the
  not-found page fits a phone and follows the base the build is served from, and the first-run device
  card leads with plain words while keeping its measured numbers under `Measured here`. Checked:
  `npx tsc --noEmit` clean; `verify:site-identity` and `verify:indexability` pass for a root build and
  a `/Pedigree/` build; `/tasks/` at 390 measures `innerWidth 390` / `scrollWidth 390`; the pickers
  list adults only; the card reads plainly at 390 and 1280. WIRE entry at `09:51 CST`.

- **`7923f44ff`** — the import summary card says where the records went, and the card's room was measured instead of moved: keeper 132 entries / 4,403 KiB of 4,488, dev preview 133 / 4,407 of 4,439. Seen at 390 and 1280 px with a file of two new animals, two duplicate ids and one unreadable row: no clipping, no sideways scroll, the workspace name reads `Willow Creek Rabbitry`. A `src/sw.ts` precache filter was tried and reverted; the wire entry records why. No ceiling, count or gate changed.

- **`ee8331ab6`** — this docs landing: the team folder catches up to the tip it is written against, and Kim's photo-tier ruling joins the decision ledger. Docs only, so no app change and no test change. Checked: `audit:docs` scanned 1,988 files with 0 findings, `verify:decisions` 80, `verify:knowledge-base` PASS, and the suite 6,970 passed, 3 skipped, 0 failed.

- **`eae902316`** — the dev preview build split: Admin is compiled on for the owner's preview build and off for a keeper build, with its own 4 KiB allowance in `scripts/chunk-budget.json`. Suite 6,973, 0 failed.

- **`c35b7d1c4`** — this landing: the team folder, five pages under `docs/agent/team/` and five rows in `docs/README.md`. Docs only, so no app change and no test change, and the suite count did not move. Checked: `audit:docs` scanned 1,985 files with 0 findings, `verify:gates` green, and the suite 6,959 passed, 3 skipped, 0 failed.

- **`1c6930794`** — `#33`: delete an animal that is in use, the backup reader fix, and the every-field round-trip check. Also a flake: the test released its promise before the reset port was called, so the write never resolved and a 1 s wait timed out under a different test name each run. Fixed in the test file only, proven with 20 runs of that file twice and three full suites. On the landed tip: 6,962 ran, 3 skipped, 0 failed.

- **`7ae47fc7a`** — `#36`: one suite run per pull request, and a red test now blocks a landing. `allow-red-tests` is owner-only and records the tests by name.

### 2026-12-12

- **`4a0e5a34`** — `#35`: the four V3 blockers. Suite 6,936, 0 failed.

- **`2e94a1b7`** — `#38`: six stale tests that had been red on `main` for days. Tip after the registry commit: `f014b9a57`.

### How a landing happens

1. The branch is on top of `main`.

2. `npm run land -- --dry-run`.

3. `npm run land`.

4. The new `main` tip is the proof. A `failed-*` branch is a quarantine: name the gate and stop. Never retry, force, or delete it.
