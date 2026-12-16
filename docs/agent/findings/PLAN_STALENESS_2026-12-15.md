SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Plan staleness audit — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

On 2026-12-15 I checked every `docs/plans/workorder-*.yaml` file, and the briefing's plan
`workorder-pedigree-parent-path-and-arba-wording.yaml`, against `main` (tip `4bd14acb`).

The briefing's plan is not stale on `main`: it no longer exists there. Both rows were marked
`[DONE]` with evidence in `c753388b5` and the finished file and its claim were deleted in
`5dbff3f63`. The code came in `c493b5015`. The rest of the briefing's facts hold on `main`.

Of the 10 remaining `workorder-*.yaml` files, **3 are stale** against `main`:

- `workorder-coverage-repo-sweep-3.yaml` — the defect row S9 is landed on `main`, and the
  eight split rows S1b–S8b were closed on `main` in `56376e501` while the file still shows
  them `[TODO]`. Its `next_action` still says S9 is not landed and that the remaining rows
  are only those splits.
- `workorder-keeper-budget-direction.yaml` — both rows K1 and K2 are still `[TODO]`, but
  `f956384f0` made `verify:bundle-budget` measure both the dev-preview and keeper
  directions, and both the Merge Train and CI run it.
- `workorder-windows-installer.yaml` — the shell build and manual workflow run have
  happened: run `49501968556` succeeded on `main` `4ded958a8` and uploaded all three
  artifacts. Rows 1, 3 and 11, the `verified:` line and `next_action` still say the shell
  was not built, the workflow was not dispatched and it must be dispatched. What is still
  open is opening the built shell on Windows and measuring the runtime rows.

The other 7 files match `main` and their open rows are correctly gated or owner-held. I did
not edit any of the 10 plan files in this job.

## PART 2 — FOR AI / DEVELOPERS

### The briefing's plan — already resolved and removed

`docs/plans/workorder-pedigree-parent-path-and-arba-wording.yaml` is absent from `main`
(`git ls-files` / `git ls-tree origin/main`).

- `c493b5015` — code and tests: `fix(pedigree): name the parent path and ARBA eligibility words`.
- `c753388b5` — both rows marked `[DONE]` with evidence and the walk record.
- `5dbff3f63` — finished plan file and `docs/plans/claims/workorder-pedigree-parent-path-and-arba-wording.json` removed because `verify:plans` refuses a finished plan left in `docs/plans`.
- `c753388b5` and `5dbff3f63` are both in `origin/main` and `HEAD` (`4bd14acb`).

Evidence on `main`:

- Row 1 (parent path sentence): `src/components/pedigree/PedigreeControlsPanel.tsx:384`
  reads `Set an animal's own parents in Herd → the animal → Edit → Parents → Sire ({speciesProfile.maleLabel}) / Dam ({speciesProfile.femaleLabel}) → Save {speciesProfile.name} (above "More details (optional) — genetics, registry numbers and notes"); a logged breeding fills the parents of the kits it creates at kindling, never the adult's own.`
- Row 2 (ARBA heading): the same file has the comment at `:388` (`ARBA show registration eligibility, as information. It used to be a red "Blockers…`), the heading at `:409` `Not eligible for ARBA show registration yet — needs three named generations`, the sub-line at `:413` `Type Sire (Buck), Dam (Doe) and their parents back 3 generations. It blocks nothing else: herd records, weights, breedings and backups still work.`, and the count line at `:428` `… still needed:`. No `Blockers Detected` or `Fill the red boxes to clear it` remains in the file.
- The test that had to move: `src/components/__tests__/pedigreeScreenModes.render.test.tsx` — the first ARBA test starts at `:376` (`lists the blockers, opens the profile and toggles the flag overlay off`), asserts the new heading at `:381`, `not.toContain('things to fix')` at `:388`, the `Type Sire (Buck)…` sub-line at `:390`, and no `workspace-danger` class. The second test starts at `:409` (`names the two parts of the readiness total so 15 and 14 read as one sum`) and asserts the heading at `:429`, `15 still needed` at `:435` and `14 empty Gen 1–3 ancestor slots below` at `:437`.
- Walk record at 390×844 and 1280×900: recorded in the DONE row in `c753388b5` and in `docs/agent/team/wire/bo.md:167` (sentence above the ARBA heading, wraps 5 lines at 390 and 2 at 1280, scrollWidth 380/1270, no sideways scroll; typed-ancestor case also checked). No separate page exists in `docs/agent/findings/` or `docs/agent/state/` for this walk.

### The 10 `workorder-*.yaml` files

- **`workorder-agent-struggle-ledger.yaml` — current (not stale).** 11 rows, 1 open `[TODO]` (C2, explicitly deferred by Bea to `v0.1.0-alpha.4`). `next_action` matches. C5 is `[DONE]`; `verify:landing-tree` is in `scripts/gates.json:49` and `scripts/land.ts` exists.
- **`workorder-android-sign-in-return.yaml` — current (not stale).** 7 rows, 1 open `[TODO]`: `prove on the A16`, waiting on Kim's Galaxy A16 and an installed build; claim `c24f845`; state page `docs/agent/state/android-sign-in-return-2026-12-15.md` records the same wait. No A16 proof record exists.
- **`workorder-browser-libs-audit-size-and-c4.yaml` — current (not stale).** 7 rows, 1 open `[TODO]`: J3, blocked on C2. No `.gitmodules` and no `packages/` directory exist on `main`; `docs/plans/handoff-v4-package-shell-and-gate-split.yaml:7` still has M4 P3 `[TODO]`; state page `docs/agent/state/browser-libs-audit-size-and-c4-2026-12-15.md` records the same.
- **`workorder-coverage-repo-sweep-3.yaml` — STALE.** 63 rows, 46 `[TODO]`. Evidence on `main`:
  - M2 S9 (`:55`) says `the fix is written but NOT LANDED`; `next_action` (`:113`) says S9 `must not be taken until the built chunks have byte room`. On `main`: `src/domain/backupVaultMerge.ts:741` defines `rasterMimeTypeFromBytes`, `:831` collects `refusedPhotos`, `:985-987` builds the keeper sentence from `refusedRows`; `src/domain/__tests__/backupVaultManifestTrust.test.ts` exists; landed as `2162d57a8` (`fix(backup): read a photo's own bytes instead of trusting the manifest`, in `origin/main`), with the 390/1280 browser restore recorded in `docs/agent/team/wire/bea.md:326-331`.
  - Split rows S1b, S2b, S4b, S5b, S6b, S7b, S7c, S8b are still `[TODO]` (e.g. S1b at `:42`), yet `docs/agent/team/wire/bo.md:925-931` records that all eight were closed with one test file each in `56376e501` (merged `9139299ff`, in `HEAD`/`origin/main`), and says the plan rows stay `[TODO]` on purpose so quoted counts do not move. The test files exist on `main`, e.g. `src/storage/__tests__/vetDocsFolderInternals.test.ts`, `localSyncFolderHandlesInternals.test.ts`, `cloudAppFolderSyncRefusals.test.ts`.
  - `next_action` also says `the remaining rows are the splits (S1b, S2b, S4b, S5b, S6b, S7b, S8b, S7c)`, while the file holds 37 other open `[TODO]` rows in M3–M8 (H1–H5, C1–C9, E1–E7, F1–F5, X1–X5, A1–A6).
- **`workorder-keeper-budget-direction.yaml` — STALE.** 2 rows, both `[TODO]`: K1 (`:5`) and K2 (`:6`); `next_action` (`:11`) asks to claim and start with K2 as an owner decision. On `main`: `scripts/verify-bundle-budget.ts:77-81` `budgetDirections()` returns `dev-preview` (base `/<repo>/`) and `keeper` (base `/`), `:181` runs every direction; `scripts/merge-train.ts:229` runs `verify:bundle-budget`; `.github/workflows/ci.yml:291` runs `verify:chunks` and `:314` runs `verify:bundle-budget` in `build-size`; `docs/agent/state/BUDGET_DIRECTIONS.md` states both directions are measured by the train and CI (last commit `4bf9dd359`). Landed by `f956384f0` (`fix(budget): measure both build directions, and the audit build, on every run`, in `origin/main`). K1's premise (train builds only the deploy tree; keeper enforced by nothing in CI) and K2's premise (keeper measured only by a local build) are contradicted by the tree.
- **`workorder-mvp-transfer-importers-and-photos.yaml` — current (not stale).** 3 rows, all `[TODO]` (T1, T2, T3) and all wait for `0.1.0-alpha.3` to be released/tagged. `next_action` matches. No single-animal transfer or QR handoff exists in `src/components/routes/importExport.tsx` or `src/utils/webFileActions.ts`; no Evans reader or exporter is built (`docs/agent/findings/EVANS_XPEDX_FORMAT.md` records the `.XPEDX` shape; the hidden `.HTM` chart reader was removed on 2026-12-15), and no photo tier exists in `src/engine/primitives/deviceCapabilityProfile.ts`. `package.json` says `0.1.0-alpha.3`, but state pages (`storage-stress-u4-walk-2026-12-15.md`) record the tag is not created.
- **`workorder-spaghetti-shape-residuals.yaml` — current (not stale).** 7 rows, 4 open `[TODO]` (W1, W2, W4, W7), all waiting on people. `decision-w1-store-split` is still in `src/domain/humanAttentionRegister.ts:360`; `parseDollarsToCents` is still defined twice (`src/components/JudgeNotebookScreen.tsx:66`, `src/components/MileageTaxPanel.tsx:127`). W3, W5 and W6 are `[DONE]`. Note: W1's quoted 2026-12-14 line counts have moved (`useWorkspaceStore.ts` is now 1,615 lines, `sampleData.ts` 1,603, `LitterOutcomeModal.tsx` 975), which is expected for an open row, not shipped work.
- **`workorder-test-signals-and-fixtures.yaml` — current (not stale).** 27 rows, all 27 `[TODO]` (F1–F26, D1), each marked `Waits for 0.1.0-alpha.3`; `next_action` matches. No `0.1.0-alpha.3` tag record exists; state pages say the tag waits on Kim.
- **`workorder-unreachable-screens.yaml` — current (not stale).** 1 open `[TODO]`: V1, waiting for the `0.1.0-alpha.3` tag; U4 is `[DONE]` with state page `docs/agent/state/storage-stress-u4-walk-2026-12-15.md`. `next_action` matches.
- **`workorder-windows-installer.yaml` — STALE.** 17 rows, 12 `[TODO]`. Evidence on `main`:
  - Row 11 (`:25`) says `the workflow was not dispatched and no windows-latest artifact was seen`; row 1 (`:5`) says `the shell build and first launch are unproven; run build-windows-installer.yml on Windows and open the artifact`; row 3 (`:9`) says `Rust compile and runtime proof wait on a Windows/Tauri toolchain`; `verified:` (`:49`) says `shell-rust-build=unrun`; `next_action` (`:51`) starts `On Windows, dispatch build-windows-installer.yml`.
  - On `main`: `docs/agent/state/windows-installer-build-2026-12-15.md` (commit `a8a4a4295`) and `docs/agent/team/wire/bo.md:72-73` record run `49501968556` on `main` `4ded958a8` succeeding and uploading `windows-installer-nsis` (4,833,169 B), `windows-installer-msi` (5,781,710 B) and `windows-portable-zip` (5,844,479 B); the Rust shell compiled (release, 4m 33s) and the NSIS `.exe` and MSI were built.
  - Still open on `main`: nobody has opened the built shell on a Windows machine, so the runtime proofs (rows 3 runtime, 4 A4 print, 7 folder access, 10 OCR/camera/Back) and the owner OAuth redirect row stay open. The stale part is the "not dispatched / not built" wording and the `next_action` asking to dispatch again.

### Audit method and limits

- Read every `workorder-*.yaml` file's `next_action`, `verified:` line and `[TODO]` rows; checked the tree, git history (`git log -S`, `git show`, `git merge-base --is-ancestor`) and the existing state/wire pages.
- I did not read every code line of every open coverage row (37 M3–M8 rows were not individually re-audited); their status as open is not contradicted by the tree.
- I did not start the app, drive a browser, or edit any plan file other than creating this page.

### Follow-up — plan files corrected (2026-12-15)

The three stale plan files were corrected in the same day's follow-up job:

- `docs/plans/workorder-coverage-repo-sweep-3.yaml`: S9 is `[DONE]` with `2162d57a8`, its test and the 390/1280 browser restore (`docs/agent/team/wire/bea.md:326-331`); a comment plus `next_action` say the eight split rows S1b–S8b stay `[TODO]` on purpose (closed in `56376e501`, merged `9139299ff`) so quoted counts do not move; `next_action` names the 37 open `[TODO]` rows in M3–M8 (H1–H5, C1–C9, E1–E7, F1–F5, X1–X5, A1–A6).
- `docs/plans/workorder-keeper-budget-direction.yaml`: K1 is `[DONE]` with `f956384f0`, `scripts/verify-bundle-budget.ts:77-81` and `:181`, `scripts/merge-train.ts:229`, `.github/workflows/ci.yml:291` and `:314`, and `docs/agent/state/BUDGET_DIRECTIONS.md`. K2 stays `[TODO]` because no owner ruling is recorded: the one line still undecided is whether Kim keeps the added keeper-direction build in the train and CI, or instead changes a keeper ceiling with a stated reason.
- `docs/plans/workorder-windows-installer.yaml`: rows 1, 3, 4, 7, 10 and 11, the `verified:` line and `next_action` now record run `49501968556` on `main` `4ded958a8` and its three artifacts (row 11 is `[DONE]`); the runtime rows (row 3 runtime, row 4 A4 print, row 7 folder access, row 10 OCR/camera/Back) and the owner OAuth row (row 6) stay open.

No source, rule, budget, gate or keep-off file was changed.
