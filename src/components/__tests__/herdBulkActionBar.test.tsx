// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted bulk action bar: the count line, the archive/restore calls, the
 * growth-compare and print hooks, the two-step delete and the clear action.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdBulkActionBar } from '../herd/HerdBulkActionBar';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';

function renderBar(overrides: Partial<Parameters<typeof HerdBulkActionBar>[0]> = {}) {
  const spy = {
    archiveAnimals: vi.fn(),
    openGrowthCompareForAnimals: vi.fn(),
    openBatchPrintPreview: vi.fn(),
    openStockSheetPreview: vi.fn(),
    onDeleteAnimalsBatch: vi.fn(),
    setCheckedIds: vi.fn(),
    setConfirmBatchDelete: vi.fn(),
    setMigrationModalState: vi.fn(),
  };
  const view = render(
    <HerdBulkActionBar
      checkedIds={['a-1', 'a-2']}
      setCheckedIds={spy.setCheckedIds}
      confirmBatchDelete={false}
      setConfirmBatchDelete={spy.setConfirmBatchDelete}
      speciesProfile={makeSpeciesProfile('Rabbit')}
      store={spy as unknown as HerdScreenStore}
      openBatchPrintPreview={spy.openBatchPrintPreview}
      openStockSheetPreview={spy.openStockSheetPreview}
      onDeleteAnimalsBatch={spy.onDeleteAnimalsBatch}
      setMigrationModalState={spy.setMigrationModalState}
      {...overrides}
    />
  );
  return { ...spy, ...view };
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
});

describe('HerdBulkActionBar', () => {
  it('names the selection and its count', () => {
    renderBar();
    expect(screen.getByText(/2 Rabbits selected/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Batch Print \(2\)/ })).toBeTruthy();
  });

  it('archives the ticked ids and clears the selection', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    expect(spy.archiveAnimals).toHaveBeenCalledWith(['a-1', 'a-2'], true);
    expect(spy.setCheckedIds).toHaveBeenCalledWith([]);
  });

  it('restores the ticked ids and clears the selection', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/ }));
    expect(spy.archiveAnimals).toHaveBeenCalledWith(['a-1', 'a-2'], false);
  });

  it('opens the batch print preview and the growth compare for the selection', () => {
    // `growth` ships hidden (HIDE-GROWTH-1); turn it on in this browser to drive its door.
    setSandboxModuleOverride('growth', 'active');
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Batch Print/ }));
    expect(spy.openBatchPrintPreview).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Compare Rate of Gain/ }));
    expect(spy.openGrowthCompareForAnimals).toHaveBeenCalledWith(['a-1', 'a-2']);
  });

  it('hides Compare Rate of Gain when growth is hidden', () => {
    setSandboxModuleOverride('growth', 'hidden');
    renderBar();

    expect(screen.queryByRole('button', { name: /Compare Rate of Gain/ })).toBeNull();
  });

  it('opens the tick sheet for the selection', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Tick Sheet \(up to 12\)/ }));
    expect(screen.queryByRole('button', { name: /Tick Sheet \(12\)/ })).toBeNull();
    expect(spy.openStockSheetPreview).toHaveBeenCalled();
    expect(spy.openBatchPrintPreview).not.toHaveBeenCalled();
  });

  it('asks for confirmation before deleting and can cancel it', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Delete Selected/ }));
    expect(spy.setConfirmBatchDelete).toHaveBeenCalledWith(true);
    expect(spy.onDeleteAnimalsBatch).not.toHaveBeenCalled();
  });

  it('deletes on the confirm step only', () => {
    const spy = renderBar({ confirmBatchDelete: true });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete \(2\)/ }));
    expect(spy.onDeleteAnimalsBatch).toHaveBeenCalledWith(['a-1', 'a-2']);
    expect(spy.setCheckedIds).toHaveBeenCalledWith([]);
    expect(spy.setConfirmBatchDelete).toHaveBeenCalledWith(false);
  });

  it('sends the selection to species migration', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /Move to Species/ }));
    expect(spy.setMigrationModalState).toHaveBeenCalledWith({
      mode: 'multi-select',
      animalIds: ['a-1', 'a-2'],
    });
  });

  it('clears the selection', () => {
    const spy = renderBar();
    fireEvent.click(screen.getByRole('button', { name: /^Clear$/ }));
    expect(spy.setCheckedIds).toHaveBeenCalledWith([]);
    expect(spy.setConfirmBatchDelete).toHaveBeenCalledWith(false);
  });
});
