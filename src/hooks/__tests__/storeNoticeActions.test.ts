/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it, vi } from 'vitest';
import {
  createLocateConflictsInHerd,
  createStoreNoticeActions,
} from '../workspaceStore/storeNoticeActions';

describe('createStoreNoticeActions', () => {
  it('clears the status banner and the import alert through their setters', () => {
    const setStatusMessage = vi.fn();
    const setImportConflictAlert = vi.fn();
    const actions = createStoreNoticeActions({
      setStatusMessage,
      setErrorMessage: vi.fn(),
      setImportConflictAlert,
      hasVisibleError: false,
      dismissSchemaNotice: vi.fn(),
    });

    actions.clearStatusMessage();
    actions.dismissImportConflictAlert();

    expect(setStatusMessage).toHaveBeenCalledWith(null);
    expect(setImportConflictAlert).toHaveBeenCalledWith(null);
  });

  it('clears a live error and leaves the newer-database notice alone', () => {
    const setErrorMessage = vi.fn();
    const dismissSchemaNotice = vi.fn();
    const actions = createStoreNoticeActions({
      setStatusMessage: vi.fn(),
      setErrorMessage,
      setImportConflictAlert: vi.fn(),
      hasVisibleError: true,
      dismissSchemaNotice,
    });

    actions.clearErrorMessage();

    expect(setErrorMessage).toHaveBeenCalledWith(null);
    // The warning is still true, so it comes back once the error is gone — it is not collateral.
    expect(dismissSchemaNotice).not.toHaveBeenCalled();
  });

  it('dismisses the newer-database notice when no error is showing', () => {
    const setErrorMessage = vi.fn();
    const dismissSchemaNotice = vi.fn();
    const actions = createStoreNoticeActions({
      setStatusMessage: vi.fn(),
      setErrorMessage,
      setImportConflictAlert: vi.fn(),
      hasVisibleError: false,
      dismissSchemaNotice,
    });

    actions.clearErrorMessage();

    expect(dismissSchemaNotice).toHaveBeenCalledTimes(1);
    expect(setErrorMessage).not.toHaveBeenCalled();
  });
});

describe('createLocateConflictsInHerd', () => {
  it('switches species, clears the selection and asks for the herd conflict view', () => {
    const deps = {
      setActiveSpeciesName: vi.fn(),
      clearSelectedAnimal: vi.fn(),
      requestHerdConflictView: vi.fn(),
      navigateToHerd: vi.fn(),
    };

    createLocateConflictsInHerd(deps)('Goat');

    expect(deps.setActiveSpeciesName).toHaveBeenCalledWith('Goat');
    expect(deps.clearSelectedAnimal).toHaveBeenCalledTimes(1);
    expect(deps.requestHerdConflictView).toHaveBeenCalledTimes(1);
    expect(deps.navigateToHerd).toHaveBeenCalledTimes(1);
  });

  it('keeps the current species when no name is supplied', () => {
    const deps = {
      setActiveSpeciesName: vi.fn(),
      clearSelectedAnimal: vi.fn(),
      requestHerdConflictView: vi.fn(),
      navigateToHerd: vi.fn(),
    };

    createLocateConflictsInHerd(deps)();

    expect(deps.setActiveSpeciesName).not.toHaveBeenCalled();
    expect(deps.navigateToHerd).toHaveBeenCalledTimes(1);
  });
});
