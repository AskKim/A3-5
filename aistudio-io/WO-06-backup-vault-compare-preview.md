# WO-06: Backup Vault "Compare With Current Herd" Preview

- **Brainstorm ID:** `#40` (Rank #6 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — `backup-vault` is `active`)
- **Slices:** 2 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Before a keeper clicks **Restore** on a backup in `UnifiedBackupVaultPanel`, offer a **read-only "Compare With Now"** preview showing animal count difference, newest edit date in the backup, and which animals would be **added** or **lost** compared to the live workspace — built as one pure diff helper reusable for Cold Store and future sync previews.

## Read first only
1. `src/components/UnifiedBackupVaultPanel.tsx` (lines 1–80 + search `Restore` / `restoreBackup` button handlers)
2. `src/domain/backupVaultMerge.ts` (top 80 lines — reuse existing helpers; do NOT duplicate merge/read logic!)
3. `src/domain/backupIntegrity.ts` (top 60 lines — reuse checksum/validation helpers!)
4. `src/domain/speciesRecordBreakdown.ts` (top 60 lines — see existing record counting conventions)

## Do NOT Touch
- **NEVER** mutate live workspace state while previewing/comparing! Preview MUST be 100% read-only in memory.
- Do NOT alter the actual Restore logic or bypass existing safety backup copy creation.
- Do NOT touch hidden modules (`p2p-sync`, `cloud-sync`).

## Design (copy exactly)

### Pure Snapshot Diff Helper (`src/domain/snapshotCompare.ts`)
Zero DOM/React imports — pure function reusable by Backup Vault, Cold Store (`#59`), and future sync previews!
```ts
export interface SnapshotAnimalRef {
  id: string;
  name: string;
  species: string;
  tattoo?: string;
}
export interface SnapshotDiffSummary {
  liveAnimalCount: number;
  backupAnimalCount: number;
  deltaCount: number;                      // backup - live
  liveNewestEditIso: string | null;
  backupNewestEditIso: string | null;
  onlyInLive: SnapshotAnimalRef[];         // Would be REMOVED on restore!
  onlyInBackup: SnapshotAnimalRef[];       // Would be ADDED on restore!
  speciesDeltas: Array<{ species: string; live: number; backup: number }>;
  unreadableWarning?: string;
}
export function compareWorkspaceSnapshots(
  liveSnapshot: WorkspaceSnapshot,
  backupSnapshot: WorkspaceSnapshot
): SnapshotDiffSummary;
```
Rules:
- Compare by animal `id` (never match loosely by name).
- Sort `onlyInLive` and `onlyInBackup` alphabetically by species then name; cap rendered list at **20** rows with `"+ N more"` text so giant herds never freeze the phone!
- Release parsed backup object after closing preview modal so phone memory stays low.
- Handle corrupt/unparseable backup gracefully with plain-English `unreadableWarning` (never throw uncaught errors or silent catches).

## Slices

### Slice A — Pure `snapshotCompare.ts` + Unit Tests
1. Create `src/domain/snapshotCompare.ts` + Vitest tests (identical snapshots, additions, removals, multi-species deltas, missing timestamps).

### Slice B — "Peek / Compare" Button & Modal in `UnifiedBackupVaultPanel.tsx`
1. Next to each backup row's **Restore** button, add **`Compare`** (`min-h-11`).
2. Clicking parses the selected backup in memory (loading spinner text `"Reading backup…"`), runs `compareWorkspaceSnapshots(live, backup)`, and opens an accessible preview dialog showing:
   - Headline plain-English counts: *"Live: 42 animals · Backup: 39 animals (-3)"*
   - Newest edit dates side by side (plain date format)
   - Warning callout if `onlyInLive.length > 0`: *"Restoring removes these X animal(s) not in the backup"* (list up to 20)
   - Info section if `onlyInBackup.length > 0`: *"Restoring brings back these Y animal(s)"* (list up to 20)
   - **Close** button (and optional **Proceed to existing Restore confirm** button)
3. Clear preview state on close so backup JSON isn't held in RAM.

## A11y (plus WO-COMMON baseline)
- Preview modal: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape closes, focus returns to the `Compare` button that opened it.
- Buttons: `min-h-11` (`>= 44px`).
- Never rely on green/red alone — pair every delta with `+` / `-` text words (*"would be removed"*, *"would be added"*).
- Loading and error states announced with `role="status"` / `role="alert"`.
- Clean vertical stacking on `360px` phone width (no cramped side-by-side table overflowing horizontally).

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run verify:layers && npm run verify:memory && npm run build
```
Visual check: at **360px** and **1280px**, click **Compare** on a backup after adding 1 test animal; verify that animal appears under *"would be removed"* and live herd is completely untouched when closing preview.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, diff check result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Muse addition — Backup Health Check + Test-Restore Sandbox

Slotted in from Muse's developer-page rescue list; overlaps brainstorm **#41 Monthly "Backup Drill"** and extends this work order's compare preview. Build once, together:

- **Backup health check:** monthly one-tap **"Test My Latest Backup"** drill that feeds a **regular backup** (Kimberly's preference — not snapshot-only) back through the app's own restore parser in memory, counts records + photos, verifies checksums, and stamps **"Verified OK on `<date>`"**. Show "last verified good copy" for every safety copy, not just the newest.
- **Test-restore sandbox (extension of Compare):** restore the selected backup into a throwaway workspace and show counts/diffs against the live herd before anything touches real records. Closing the sandbox leaves the live herd untouched.

## Addendum (2026-12-25)

- **Changed since creation:** checksum-downgrade and legacy-checksumless-backup handling are human-queue decisions; compare/health must label legacy/unsealed backups as such, never 'Verified OK'. Engine alpha.5 vault sealing is live in A3-5 via pin; alpha.6 exists on engine main, unpublished by policy — do not depend on it.
- **Edge cases:** backup from newer schema (refuse compare with plain message); huge herd diff capped rendering but exact counts; photos-only backup; compare while another tab writes (snapshot read is point-in-time, label it).
- **Acceptance:** [ ] preview mutates nothing (test asserts live snapshot unchanged) [ ] legacy backup labelled, not verified [ ] counts exact at 25k-cap boundary [ ] parsed backup released on close.
- **Stop if:** restore parser can't run read-only in memory — report; don't simulate verification with counts alone.
