/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of inputs the Home landing screen takes from the app shell and the workspace store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Props type shared by `HomeSpeciesScreen` and its sibling extracts in `src/components/home/`. It is a leaf module so the screen and its children can both import it without a module cycle.
 */

import type { WorkspaceSnapshot, WorkspaceSettings, WorkspaceTask } from '../../domain/models';
import type { WorkspaceRoute, WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { ImportExportHubSection } from '../ImportExportHubScreen';

export interface HomeSpeciesScreenProps {
  snapshot?: WorkspaceSnapshot;
  onOpenSpecies: (speciesName: string, route?: WorkspaceRoute) => void;
  onMoveSpeciesCard: (speciesId: string, direction: 'up' | 'down' | 'top') => void;
  onReorderSpeciesCards: (orderedIds: string[]) => void;
  onSaveWorkspaceName: (name: string) => void | Promise<unknown>;
  onIgnoreTaskAlerts: (taskIds: string[]) => void;
  onClearTaskAlertGroup: (speciesName: string, groupSignature: string | string[]) => void;
  onDismissMemoAlert?: (speciesName: string, signature: string) => void;
  dismissedWithdrawalSpecies?: readonly string[];
  onDismissWithdrawalAlert?: (speciesName: string) => void;
  onOpenWithdrawalHerd?: (speciesName: string) => void;
  onToggleTaskCompleted?: (task: WorkspaceTask) => void;
  onExportTasksToCalendar?: (tasks: WorkspaceTask[], filenameHint?: string) => void;
  onNavigateToAddSpecies: () => void;
  deviceCapability?: DeviceCapabilityController;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  /** Opens the shared All species memo pad directly from Home. */
  onOpenAllSpeciesMemo?: () => void;
  /** Returned so the sample-data strip can hold its busy state for the whole write. */
  onRemoveAllSampleData?: () => void | Promise<void>;
  onRemoveSpeciesSampleData?: (speciesName: string) => void | Promise<void>;
  /** Returned so the sample-data strip can hold its busy state for the whole write. */
  onLoadSampleData?: (speciesNames: string[]) => void | Promise<void>;
  /** The backup reminder shown as one compact Home row while the shell banner is off Home. */
  backupStatus?: BackupStatusEvaluation | null;
  opfsSupported?: boolean;
  onSaveVaultBackup?: () => void | Promise<unknown>;
  onSnoozeBackupReminder?: (hours?: number) => void | Promise<unknown>;
  store?: WorkspaceStore;
}
