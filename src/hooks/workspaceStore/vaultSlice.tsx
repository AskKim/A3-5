/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Passes the vault collections and actions to the screens that use them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Vault slice context — second step of the milestone 5 split.
 *
 * The Import/Export hub was handed four vault collections and five vault actions as props it only
 * forwards to the backup panels, so any vault change re-rendered the whole hub. This slice carries
 * them on their own context and memoises the counts the panels derive from the collections.
 *
 * The store still returns all of its keys; this is an additional way in, not a replacement.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { RollingBackupMeta } from '../../storage/storageProtection';

type PreUpgradeBackupResult = {
  verified: boolean;
  fileName: string;
  checksumSha256: string;
} | null;

interface VaultSliceValue {
  opfsSupported: boolean;
  opfsVaultBackups: VaultBackupMetadata[];
  rollingBackups: RollingBackupMeta[];
  coldStoreBundles: ColdStoreIndexEntry[];
  /** Counts the backup panels would otherwise recompute on every render. */
  vaultBackupCount: number;
  rollingBackupCount: number;
  coldBundleCount: number;
  onSaveManualOpfsVaultBackup: (note?: string) => Promise<unknown> | void;
  onCreateVerifiedPreUpgradeBackup: () => Promise<PreUpgradeBackupResult>;
  onRestoreOpfsVaultBackup: (key: string) => Promise<void>;
  onDeleteOpfsVaultBackup: (key: string) => Promise<void>;
  onRestoreRollingBackup: (key: string) => Promise<void>;
}

const VaultSliceContext = createContext<VaultSliceValue | null>(null);

type VaultSliceProviderProps = Omit<
  VaultSliceValue,
  'vaultBackupCount' | 'rollingBackupCount' | 'coldBundleCount'
> & { children: ReactNode };

export function VaultSliceProvider({
  opfsSupported,
  opfsVaultBackups,
  rollingBackups,
  coldStoreBundles,
  onSaveManualOpfsVaultBackup,
  onCreateVerifiedPreUpgradeBackup,
  onRestoreOpfsVaultBackup,
  onDeleteOpfsVaultBackup,
  onRestoreRollingBackup,
  children,
}: VaultSliceProviderProps) {
  const value = useMemo<VaultSliceValue>(
    () => ({
      opfsSupported,
      opfsVaultBackups,
      rollingBackups,
      coldStoreBundles,
      vaultBackupCount: opfsVaultBackups.length,
      rollingBackupCount: rollingBackups.length,
      coldBundleCount: coldStoreBundles.length,
      onSaveManualOpfsVaultBackup,
      onCreateVerifiedPreUpgradeBackup,
      onRestoreOpfsVaultBackup,
      onDeleteOpfsVaultBackup,
      onRestoreRollingBackup,
    }),
    [
      opfsSupported,
      opfsVaultBackups,
      rollingBackups,
      coldStoreBundles,
      onSaveManualOpfsVaultBackup,
      onCreateVerifiedPreUpgradeBackup,
      onRestoreOpfsVaultBackup,
      onDeleteOpfsVaultBackup,
      onRestoreRollingBackup,
    ]
  );
  return <VaultSliceContext.Provider value={value}>{children}</VaultSliceContext.Provider>;
}

export function useVaultSlice(): VaultSliceValue {
  const value = useContext(VaultSliceContext);
  if (!value) {
    throw new Error('useVaultSlice must be used inside <VaultSliceProvider>.');
  }
  return value;
}
