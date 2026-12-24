/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owns the one banner, the short status line, the conflict-locate jump and the pedigree-depth control.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Notice and small derived controls moved from `useWorkspaceStore.ts` unchanged: the notice actions,
 * `clearErrorMessage`, `locateConflictsInHerd`, `handleSetPedigreeGenerations` and `bannerMessage`.
 */
import { useCallback, useMemo } from 'react';
import type { PedigreeGenerationDepth, WorkspaceSettings } from '../../domain/models';
import { clearSaveFailureNotice } from '../../app/saveFailureNoticeStore';
import { resolveBannerMessage } from './startupSchemaNotice';
import { createLocateConflictsInHerd, createStoreNoticeActions } from './storeNoticeActions';
import type { StoreState } from './storeTypes';

interface StoreNoticesDeps {
  state: StoreState;
  updateSettings: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean>;
}

export function useStoreNotices({ state, updateSettings }: StoreNoticesDeps) {
  const {
    snapshot,
    setPedigreeGenerations,
    errorMessage,
    startupSchemaNotice,
    schemaNoticeDismissed,
    setSchemaNoticeDismissed,
    setStatusMessage,
    setErrorMessage,
    setImportConflictAlert,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setRequestedHerdConflictNonce,
    setRoute,
  } = state;

  const handleSetPedigreeGenerations = useCallback(
    (gen: PedigreeGenerationDepth) => {
      setPedigreeGenerations(gen);
      if (snapshot && snapshot.settings.pedigreePreviewGenerations !== gen) {
        void updateSettings({ pedigreePreviewGenerations: gen }, { silent: true });
      }
    },
    [snapshot, updateSettings]
  );

  // What the single error/notice banner shows: a live error first, the newer-database warning next,
  // and nothing once that warning is dismissed for this session.
  const bannerMessage = resolveBannerMessage({
    errorMessage,
    schemaNotice: startupSchemaNotice,
    schemaNoticeDismissed,
  });

  const storeNoticeActions = useMemo(
    () =>
      createStoreNoticeActions({
        setStatusMessage,
        setErrorMessage,
        setImportConflictAlert,
        hasVisibleError: Boolean(errorMessage),
        dismissSchemaNotice: () => setSchemaNoticeDismissed(true),
      }),
    [setStatusMessage, setErrorMessage, setImportConflictAlert, errorMessage]
  );
  // Dismissing the banner also clears the short line at the control that reported the failure.
  const clearErrorMessage = useCallback(() => {
    storeNoticeActions.clearErrorMessage();
    clearSaveFailureNotice();
  }, [storeNoticeActions]);
  const locateConflictsInHerd = useMemo(
    () =>
      createLocateConflictsInHerd({
        setActiveSpeciesName,
        clearSelectedAnimal: () => setSelectedAnimalId(null),
        requestHerdConflictView: () => setRequestedHerdConflictNonce((n) => n + 1),
        navigateToHerd: () => setRoute('herd'),
      }),
    [setActiveSpeciesName, setRequestedHerdConflictNonce, setRoute]
  );

  return {
    handleSetPedigreeGenerations,
    bannerMessage,
    storeNoticeActions,
    clearErrorMessage,
    locateConflictsInHerd,
  };
}
