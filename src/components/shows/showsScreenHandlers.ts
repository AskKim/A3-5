/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Show create/edit/delete, result, upload, validation and save handlers for the Shows screen.
 *
 * PART 1 — FOR HUMANS: Show create, edit, delete, result, upload, validation and save handlers for the Shows screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import React, { useCallback } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import type { ShowsScreenHandlerCtx } from './showsScreenState';
import { useShowsScreenFormHandlers } from './showsScreenFormHandlers';
import { useShowsScreenSaveHandlers } from './showsScreenSaveHandlers';

export function useShowsScreenHandlers(ctx: ShowsScreenHandlerCtx) {
  const {
    onDeleteShow, addShowButtonRef,
    showEditorOpen, eLegLightbox,
    setShowEditorOpen, setShowPhotoError, setShowFormError, setShowDateError,
    setPendingShowWithdrawalWarning, setELegLightbox,
  } = ctx;

  const handleDeleteShow = useCallback(
    (showId: string) => {
      onDeleteShow(showId);
      addShowButtonRef.current?.focus();
    },
    [onDeleteShow, addShowButtonRef]
  );

  const closeShowEditor = useCallback(() => {
    setPendingShowWithdrawalWarning(null);
    setShowPhotoError(null);
    setShowFormError(null);
    setShowDateError(null);
    setShowEditorOpen(false);
  }, [setPendingShowWithdrawalWarning, setShowPhotoError, setShowFormError, setShowDateError, setShowEditorOpen]);

  const showEditorDialogRef = useAccessibleDialog({
    isOpen: showEditorOpen,
    onClose: closeShowEditor,
    closeOnEscape: !eLegLightbox,
  });

  const closeELegLightbox = useCallback(() => setELegLightbox(null), [setELegLightbox]);
  const eLegLightboxRef = useAccessibleDialog({
    isOpen: Boolean(eLegLightbox),
    onClose: closeELegLightbox,
  });

  const formHandlers = useShowsScreenFormHandlers(ctx);
  const saveHandlers = useShowsScreenSaveHandlers(ctx);

  return {
    handleDeleteShow,
    closeShowEditor,
    showEditorDialogRef,
    closeELegLightbox,
    eLegLightboxRef,
    ...formHandlers,
    ...saveHandlers,
  };
}
