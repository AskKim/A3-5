// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * EarNumberCollisionDialog: names the clash and the level, and offers Edit, species settings,
 * Add anyway and Cancel without ever refusing the save.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EarNumberCollisionDialog } from '../animalEditor/EarNumberCollisionDialog';
import type { EarNumberUniquenessLevel } from '../../domain/models';
import { EAR_NUMBER_UNIQUENESS_EXAMPLES } from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderDialog(overrides: {
  level?: EarNumberUniquenessLevel;
  collisions?: ReturnType<typeof makeAnimal>[];
  withSettings?: boolean;
} = {}) {
  const onEdit = vi.fn();
  const onAddAnyway = vi.fn();
  const onClose = vi.fn();
  const onOpenSpeciesSettings = vi.fn();
  const collisions = overrides.collisions ?? [
    makeAnimal('a-1', { name: 'Copper', breed: 'New Zealand', variety: 'Red', sex: 'Female' }),
    makeAnimal('a-2', { name: 'Clover', breed: 'Rex', variety: 'Castor', sex: 'Female' }),
  ];
  render(
    <EarNumberCollisionDialog
      tattoo="CP-1"
      level={overrides.level ?? 'Sex'}
      collisions={collisions}
      idLabel="Ear Tag / Tattoo"
      speciesName="Rabbit"
      onEdit={onEdit}
      onOpenSpeciesSettings={overrides.withSettings ? onOpenSpeciesSettings : undefined}
      onAddAnyway={onAddAnyway}
      onClose={onClose}
    />
  );
  return { onEdit, onAddAnyway, onClose, onOpenSpeciesSettings };
}

describe('EarNumberCollisionDialog', () => {
  it('names the number, the level and every clashing animal', () => {
    const { onClose } = renderDialog();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Ear number already used/)).toBeTruthy();
    expect(screen.getByText(/CP-1/)).toBeTruthy();
    expect(screen.getByText(EAR_NUMBER_UNIQUENESS_EXAMPLES.Sex)).toBeTruthy();
    expect(screen.getByText('Copper · New Zealand · Red · Female')).toBeTruthy();
    expect(screen.getByText('Clover · Rex · Castor · Female')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('saves anyway without asking for an edit', () => {
    const { onAddAnyway, onEdit } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
    expect(onAddAnyway).toHaveBeenCalledTimes(1);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it('returns to the ear-number field on Edit', () => {
    const { onEdit, onAddAnyway } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Edit ear number' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onAddAnyway).not.toHaveBeenCalled();
  });

  it('closes on Cancel and on Escape', () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('shows the species settings button only when the host can route there', () => {
    const withoutRoute = renderDialog();
    expect(screen.queryByRole('button', { name: 'Open Rabbit settings' })).toBeNull();
    withoutRoute.onOpenSpeciesSettings.mockClear();
    cleanup();
    const withRoute = renderDialog({ withSettings: true });
    fireEvent.click(screen.getByRole('button', { name: 'Open Rabbit settings' }));
    expect(withRoute.onOpenSpeciesSettings).toHaveBeenCalledTimes(1);
  });

  it('caps a long list and says how many are hidden', () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      makeAnimal(`many-${i}`, { name: `Animal ${i}`, sex: 'Female' })
    );
    renderDialog({ collisions: many });
    expect(screen.getByText('Animal 0 · New Zealand · Red · Female')).toBeTruthy();
    expect(screen.queryByText('Animal 5 · New Zealand · Red · Female')).toBeNull();
    expect(screen.getByText('+3 more')).toBeTruthy();
  });
});
