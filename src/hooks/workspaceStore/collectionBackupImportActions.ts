/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collection backup import family, composed from one hook per import door.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin composer only (IMP-4xx): the JSON door lives in `collectionJsonBackupImport.ts`, the
 * archive door in `collectionArchiveBackupImport.ts`, their shared ports and offloaded-animal
 * restore in `collectionBackupImportPorts.ts`, and their messages in
 * `collectionBackupImportSentences.ts`. The returned key set and order are unchanged.
 */

import type { CollectionActionsDeps } from './collectionActionDeps';
import { useCollectionJsonBackupImport } from './collectionJsonBackupImport';
import { useCollectionArchiveBackupImport } from './collectionArchiveBackupImport';

export function useCollectionBackupImportActions(deps: CollectionActionsDeps) {
  const { importJsonBackup } = useCollectionJsonBackupImport(deps);
  const { importBackupArchiveBytes } = useCollectionArchiveBackupImport(deps);

  return {
    importJsonBackup,
    importBackupArchiveBytes,
  };
}
