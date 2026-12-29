/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One summary of every backup the app holds - the Local Backups panel: automatic monthly ones, pre-upgrade ones, cold store - with restore and export.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Unified Backup Vault & Cold store Summary Panel (`UnifiedBackupVaultPanel`).
 *
 * Consolidates OPFS `/backups` snapshots (monthly auto, pre-upgrade, pre-reset,
 * manual vault saves, and migration recovery dumps) alongside local IndexedDB
 * rolling snapshots as an automatic fallback tier. Zero pill badges.
 */
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import { B } from './unifiedBackupVault/shared';
import type { UnifiedBackupVaultPanelProps } from './unifiedBackupVault/shared';
import { useUnifiedBackupVaultController } from './unifiedBackupVault/useUnifiedBackupVaultController';
import { UnifiedBackupVaultCards } from './unifiedBackupVault/UnifiedBackupVaultCards';
import { UnifiedBackupVaultList } from './unifiedBackupVault/UnifiedBackupVaultList';
import { UnifiedBackupVaultCompareModal } from './unifiedBackupVault/UnifiedBackupVaultCompareModal';

export function UnifiedBackupVaultPanel(props: UnifiedBackupVaultPanelProps) {
  const m = useUnifiedBackupVaultController(props);
  return (
    <div className={`bvx space-y-4 border-t ${B} pt-4`}>
      {UnifiedBackupVaultCards(m, <ModuleBadge moduleId="backup-vault" placement="inline" />)}
      {UnifiedBackupVaultList(m)}
      {UnifiedBackupVaultCompareModal(m)}
    </div>
  );
}
