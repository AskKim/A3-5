/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collection actions (money, clients, reservations, wool, mileage, journal,
 * judge records, reminders and backup import) are still returned here as one flat set of callbacks —
 * but each family is written in its own file now, so a reader looking at how a reservation saves
 * never has to scroll past the judge notebook to find it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin composer only (IMP-4xx): the bodies live in `collectionFinanceActions.ts`,
 * `collectionClientRegisterActions.ts`, `collectionLogActions.ts`,
 * `collectionJudgeNotebookActions.ts`, `collectionCrmReminderActions.ts` and
 * `collectionBackupImportActions.ts`, each a hook that takes this same `CollectionActionsDeps`.
 * The returned key set and order are unchanged, and so is every callback's dependency array and the
 * position of the `useReservationSale` call — the store wires this object straight into its frozen
 * 200-key return, and `collectionActions.test.tsx` pins the shape.
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import type { CollectionActionsDeps } from './collectionActionDeps';
import { useCollectionBackupImportActions } from './collectionBackupImportActions';
import { useCollectionClientRegisterActions } from './collectionClientRegisterActions';
import { useCollectionCrmReminderActions } from './collectionCrmReminderActions';
import { useCollectionFinanceActions } from './collectionFinanceActions';
import { useCollectionJudgeNotebookActions } from './collectionJudgeNotebookActions';
import { useCollectionLogActions } from './collectionLogActions';
import { useReservationSale } from './useReservationSale';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';

export type { CollectionActionsDeps } from './collectionActionDeps';

export function useCollectionActions(deps: CollectionActionsDeps) {
  const {
    adapterRef,
    snapshot,
    snapshotRef,
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    recordOutboxOps,
  } = deps;

  const finance = useCollectionFinanceActions(deps);
  const clientRegisters = useCollectionClientRegisterActions(deps);
  const logs = useCollectionLogActions(deps);
  const judgeNotebook = useCollectionJudgeNotebookActions(deps);
  const crmReminders = useCollectionCrmReminderActions(deps);
  const backupImports = useCollectionBackupImportActions(deps);

  const { completeReservationSale } = useReservationSale({
    enqueueStoreMutation,
    snapshotRef,
    fallbackSnapshot: snapshot,
    getAdapter: () => requireAdapter(adapterRef),
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    nowIsoUtc: getAdjustedNowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  });

  return {
    completeReservationSale,
    ...finance,
    ...clientRegisters,
    ...logs,
    ...judgeNotebook,
    ...crmReminders,
    ...backupImports,
  };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
