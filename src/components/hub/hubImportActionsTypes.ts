/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The parameter type for the hub import, sync and exporter action group.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubImportActions.ts` so the delta upload, directory sync and exporter runner
 * units share one params type without importing the hook.
 */
import type { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { Dispatch, SetStateAction } from 'react';
import type { DeviceCapabilityTierNumber } from '@engine/primitives/deviceCapabilityProfile';
import {
  PedigreeGenerationDepth,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';

export interface useHubImportActionsParams {
  activeDeviceTier: DeviceCapabilityTierNumber;
  binderIncludeArchived: boolean;
  deltaUploadLock: ReturnType<typeof useAsyncSubmitLock>;
  encryptOutgoingSync: boolean;
  exporterActionLock: ReturnType<typeof useAsyncKeyedLock>;
  exporterAnimalId: string;
  exporterGenerations: PedigreeGenerationDepth;
  exporterSpeciesScope: string;
  folderSyncLock: ReturnType<typeof useAsyncSubmitLock>;
  resolvedBinderSpecies: string;
  setExporterError: Dispatch<SetStateAction<string | null>>;
  setExporterFeedback: Dispatch<SetStateAction<{ message: string; warnings: string[]; } | null>>;
  setFolderSyncBusy: Dispatch<SetStateAction<boolean>>;
  setSyncError: Dispatch<SetStateAction<string | null>>;
  setSyncFeedback: Dispatch<SetStateAction<string | null>>;
  setSyncNeutral: Dispatch<SetStateAction<string | null>>;
  settings: WorkspaceSettings;
  syncOperations: SyncOperation[];
  syncPassphrase: string;
  onHydrateSnapshotForExport?: ( targetSnapshot?: WorkspaceSnapshot, filterSpecies?: string ) => Promise<WorkspaceSnapshot>;
  onImportDeltaOperations: (ops: SyncOperation[]) => Promise<void>;
  deviceId: string;
  snapshot: WorkspaceSnapshot;
}
