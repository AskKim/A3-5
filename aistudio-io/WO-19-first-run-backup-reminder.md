# WO-19: Calm "First-Run Backup Setup" Reminder After Real Data Appears

- **Bucket:** `Now` (keeper build — `dashboard` & `backup-vault` are `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Once a keeper leaves sample mode and has **5+ real (non-sample) animals** with no verified backup yet, show one calm, permanently dismissible inline card on `SpeciesDashboardScreen` offering a 1-tap backup path.

## Read first
1. `src/components/SpeciesDashboardScreen.tsx` (lines 118–165 + grep `backupSyncStatus` / `sample`)
2. `src/components/UnifiedBackupVaultPanel.tsx` (grep existing backup download/verified-copy handler — reuse, do NOT rewrite)

## Do NOT
- Do NOT show a blocking modal on launch (calm inline card only).
- Do NOT trigger in sample mode, when `< 5` non-sample animals exist, or after one dismissal (even if herd later grows).
- Do NOT let a **failed** backup attempt silence the reminder, or guess backup eligibility.

## Spec
- **Component `src/components/speciesDashboard/FirstRunBackupCard.tsx`:**
  - Storage key: `'pedigree.firstRunBackupReminder.v1'` (`{ dismissed: boolean }`).
  - **Eligibility (ALL 4 required):**
    1. `!isSampleMode`
    2. `totalRealAnimals >= 5` (strictly excludes `sampleManaged` animals)
    3. `!hasVerifiedGoodBackup` (read existing verified backup status / `"last verified good copy"` from `backupSyncStatus`/vault; failed backup = `false`)
    4. `!dismissed`
  - **Copy variants** (warm, plain English, zero scare tactics):
    - **No backup yet:** Heading **`Save a safety copy of your herd`** — *"You now have N real animals saved on this device. Keeping one backup file safe protects your records if your phone is lost or reset."*
    - **Unverified/legacy backup exists:** Gentler copy — Heading **`Verify your backup copy`** — *"You have an older backup on file. Run a quick check or save a fresh copy so you know it restores cleanly."*
  - **Buttons:** Primary **`Open Backup & Save Copy`** (navigates to `importExport` / Backup Vault or triggers existing download) + Secondary **`Not now`** (sets `dismissed: true` permanently; announces *"Reminder hidden. You can back up anytime under Import / Export."*).
  - **Edge case:** if keeper restores an older backup, eligibility follows the restored data's verified-backup state, not stale device flags.

## Slices
- **Slice A:** Create `FirstRunBackupCard.tsx` (with pure eligibility helper), mount on `SpeciesDashboardScreen.tsx`, and add Vitest tests (sample mode excluded, sample animals excluded from 5-count, failed backup doesn't silence, legacy/unverified copy, permanent single dismissal).

## A11y (delta from WO-COMMON)
- Container: `role="region"` `aria-label="Backup setup reminder"`. Body `>= text-sm`, contrast `>= 4.5:1`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): hidden on empty, sample, and 4 real animals; appears at 5 real animals with no verified backup; click `Not now`, reload → stays hidden.
- [ ] Never in sample mode  [ ] Failed backup doesn't dismiss  [ ] One dismissal = permanent  [ ] Calm inline card only.

## Stop if
Backup status source is ambiguous — trace the vault/`backupSyncStatus` code path; never guess eligibility.
