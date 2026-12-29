/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Names the kinds of Backup Copy the app writes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Small helper shared by screens that show a Backup Copy kind without loading the backup vault.
 */

/** Kinds of vault backup the app can write. */
export type VaultBackupKind =
  | 'monthly'
  | 'pre_upgrade'
  | 'manual'
  | 'pre_reset'
  | 'recovery_dump';

/** Display labels for each vault backup kind. */
export const VAULT_KIND_LABELS: Record<VaultBackupKind, string> = {
  monthly: 'Monthly Backup Copy',
  pre_upgrade: 'Pre-Upgrade Backup Copy',
  manual: 'Manual Backup Copy',
  pre_reset: 'Pre-Reset Backup Copy',
  recovery_dump: 'Recovery Backup Copy',
};
