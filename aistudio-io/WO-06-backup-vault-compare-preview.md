# WO-06: Backup Vault "Compare With Current Herd" Preview & Health Drill

- **Bucket:** `Now` (keeper build — `backup-vault` is `active`) | **Slices:** 3 (Slice C is optional/separate)
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Before clicking **Restore** in `UnifiedBackupVaultPanel`, offer a **100% read-only "Compare"** preview showing live vs. backup counts, newest edit dates, and animals that would be added or removed — plus (Slice C) a monthly **Test My Latest Backup** health drill & throwaway sandbox preview.

## Read first
1. `src/components/UnifiedBackupVaultPanel.tsx` (lines 1–80 + grep `Restore` / `restoreBackup`)
2. `src/domain/backupVaultMerge.ts` (lines 1–80 — reuse existing read/merge helpers)
3. `src/domain/backupIntegrity.ts` (lines 1–60 — reuse checksum/validation helpers)
4. `src/domain/speciesRecordBreakdown.ts` (lines 1–60 — record counting conventions)

## Do NOT
- **NEVER** mutate live workspace state during Compare, Health Drill, or Sandbox preview.
- Do NOT alter existing Restore logic or bypass safety backup copy creation.
- Do NOT label legacy/checksumless/unsealed backups `"Verified OK"` (label them clearly as legacy/unsealed).
- Do NOT depend on unpublished engine `alpha.6` (use pinned `alpha.5` vault sealing only) or touch hidden `p2p-sync`/`cloud-sync`.

## Spec
- **Pure diff `src/domain/snapshotCompare.ts`** (zero DOM/React imports):
  ```ts
  export interface SnapshotAnimalRef { id: string; name: string; species: string; tattoo?: string; }
  export interface SnapshotDiffSummary {
    liveAnimalCount: number; backupAnimalCount: number; deltaCount: number;
    liveNewestEditIso: string | null; backupNewestEditIso: string | null;
    onlyInLive: SnapshotAnimalRef[]; onlyInBackup: SnapshotAnimalRef[];
    speciesDeltas: Array<{ species: string; live: number; backup: number }>;
    unreadableWarning?: string;
  }
  export function compareWorkspaceSnapshots(live: WorkspaceSnapshot, backup: WorkspaceSnapshot): SnapshotDiffSummary;
  ```
  - Compare strictly by animal `id` (never loose name match). Sort `onlyInLive`/`onlyInBackup` by species then name; exact counts even at 25k-cap boundary, render max **20** rows + `"+ N more"`.
  - Refuse newer-schema backups with plain-English `unreadableWarning`; handle photos-only and corrupt backups gracefully.
  - Label comparison as a point-in-time read (safe if another tab writes). Release parsed backup from state on modal close.
- **UI (`UnifiedBackupVaultPanel.tsx`):**
  - Add **`Compare`** button beside each row's **Restore** → `"Reading backup…"` → dialog showing headline (*"Live: 42 animals · Backup: 39 animals (-3)"*), newest edit dates, *"Restoring removes these X animal(s)"*, *"Restoring brings back these Y animal(s)"*, **Close** (+ optional **Proceed to Restore confirm**).
- **Slice C (Backup Health Drill & Test-Restore Sandbox):**
  - One-tap **"Test My Latest Backup"** feeds a *regular* backup (not snapshot-only) through the real restore parser in memory, counts records + photos, verifies checksums, and stamps `"Verified OK on <date>"` (show last verified good copy per safety copy; legacy/unsealed labeled, never verified).
  - Throwaway in-memory sandbox restore shows counts/diffs and discards cleanly on close.

## Slices
- **Slice A:** Create `src/domain/snapshotCompare.ts` + Vitest tests (identical, adds/removes, multi-species, missing timestamps, newer schema, corrupt, 25k counts, live immutability).
- **Slice B:** Add **Compare** button & modal in `UnifiedBackupVaultPanel.tsx` (release parsed object on close).
- **Slice C (separate):** Add **Test My Latest Backup** drill + throwaway sandbox preview.

## A11y (delta from WO-COMMON)
- Modal: `role="dialog"` `aria-modal="true"` `aria-labelledby`, `Escape` closes, focus returns to `Compare`.
- Pair every delta with `+`/`-` and words (*"would be removed"* / *"would be added"*). Errors use `role="alert"`. Stack vertically at `360px`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run verify:layers && npm run verify:memory && npm run build`
Browser (`360px` + `1280px`): add 1 test animal, click **Compare** on an older backup, verify animal shows under *"would be removed"* and live herd stays untouched.
- [ ] Preview mutates nothing (asserted in test)  [ ] Legacy backup labeled, not verified  [ ] Exact counts at 25k cap  [ ] Parsed backup released on close.

## Stop if
Restore parser cannot run read-only in memory — report; do not fake verification with counts alone.
