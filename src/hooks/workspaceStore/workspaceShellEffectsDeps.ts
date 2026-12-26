/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports the workspace shell effects receive from the store.
 * PART 2 — FOR AI / DEVELOPERS: Shared dependency type for `useWorkspaceShellEffects.ts` and its
 * calendar and outbox effect units.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { WorkspaceRoute } from './workspaceRoutes';

export interface WorkspaceShellEffectsDeps {
  route: WorkspaceRoute;
  isLoading: boolean;
  snapshot: WorkspaceSnapshot | null;
  statusMessage: string | null;
  /** Changes on every notice, even when the text repeats, so the timer restarts. */
  statusMessageId: number;
  setStatusMessage: Dispatch<SetStateAction<string | null>>;
  setGoogleAuthConnected: Dispatch<SetStateAction<boolean>>;
  setGoogleUserEmail: Dispatch<SetStateAction<string | null>>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  loadSyncOperationsFromIdbAndIndex: () => Promise<SyncOperation[]>;
}
