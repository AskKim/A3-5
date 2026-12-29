// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The inline facility pen editor: draft building from a cage, every field edit, feedlot datalist,
 * maintenance fields, cancel and save lock states.
 */

import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CageLocation, FeedBatch } from '../../domain/models';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import {
  FacilityPenEditDraft,
  buildEditDraftFromCage,
  type CageEditDraft,
} from '../facility/FacilityPenEditDraft';

function cage(overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id: 'c1',
    species: 'Rabbit',
    label: 'R-1',
    section: '',
    capacity: 2,
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function feedBatch(id: string, extra: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Brand',
    productName: 'Pellet',
    lotNumber: '',
    quantity: 10,
    unit: 'lbs',
    lowThreshold: 1,
    openedDateIso: '2026-01-01',
    ...extra,
  } as unknown as FeedBatch;
}

function Harness({ locked = false, feedEnabled = true, batches = [] as FeedBatch[], onSave = vi.fn() }) {
  const [editDraft, setEditDraft] = useState<CageEditDraft | null>(buildEditDraftFromCage(cage()));
  const [editingId, setEditingId] = useState<string | null>('c1');
  const actionLock = {
    isKeyLocked: (key: string) => locked && key === 'edit:c1',
  } as unknown as ReturnType<typeof useAsyncKeyedLock>;
  if (!editDraft) {
    return <p>edit closed for {editingId ?? 'none'}</p>;
  }
  return (
    <FacilityPenEditDraft
      cage={cage()}
      editDraft={editDraft}
      setEditDraft={setEditDraft}
      setEditingCageId={setEditingId}
      feedBatches={batches}
      actionLock={actionLock}
      savePenEditedCage={onSave}
      feedEnabled={feedEnabled}
    />
  );
}

afterEach(() => cleanup());

describe('buildEditDraftFromCage', () => {
  it('copies present values and drops empty or non-positive numbers', () => {
    expect(
      buildEditDraftFromCage(
        cage({
          capacity: 0,
          unitType: 'hutch',
          feedLotName: 'Bin A',
          feedStockRemaining: 12.5,
          feedStockUnit: 'kg',
          feedLowThreshold: 2,
          dailyRationNote: '6 oz/day',
          maintenanceTaskLabel: 'Clean',
          maintenanceIntervalDays: 7,
          lastMaintenanceDateIso: '2026-01-02',
          notes: 'note',
          _rev: 4,
        })
      )
    ).toEqual({
      label: 'R-1',
      section: '',
      capacity: '1',
      unitType: 'hutch',
      feedLotName: 'Bin A',
      feedStockRemaining: '12.5',
      feedStockUnit: 'kg',
      feedLowThreshold: '2',
      dailyRationNote: '6 oz/day',
      maintenanceTaskLabel: 'Clean',
      maintenanceIntervalDays: '7',
      lastMaintenanceDateIso: '2026-01-02',
      notes: 'note',
      _baseRev: 4,
    });

    expect(
      buildEditDraftFromCage(
        cage({
          feedStockRemaining: 0,
          feedStockUnit: undefined,
          feedLowThreshold: -1,
          maintenanceIntervalDays: 0,
        })
      )
    ).toMatchObject({
      feedStockRemaining: '',
      feedStockUnit: 'lbs',
      feedLowThreshold: '',
      maintenanceIntervalDays: '',
    });
  });
});

describe('FacilityPenEditDraft', () => {
  it('edits every pen field, including feedlot and maintenance details', () => {
    const onSave = vi.fn(async () => undefined);
    render(<Harness onSave={onSave} batches={[feedBatch('b1', { lotNumber: 'L1' }), feedBatch('b2')]} />);

    fireEvent.change(screen.getByPlaceholderText('Hutch R-09'), { target: { value: 'R-9' } });
    fireEvent.change(screen.getByPlaceholderText('Row A / North Pasture'), {
      target: { value: 'Row B' },
    });
    fireEvent.change(screen.getByDisplayValue('Auto-detect'), { target: { value: 'hutch' } });
    fireEvent.change(screen.getByDisplayValue('2'), { target: { value: '5' } });
    fireEvent.change(screen.getByPlaceholderText('Feed lot (e.g. 18% Show Pellet - Bin A)'), {
      target: { value: 'Bin A' },
    });
    expect(document.getElementById('facility-feed-lot-list-c1')?.querySelectorAll('option')).toHaveLength(2);

    fireEvent.change(screen.getByLabelText('Daily ration note'), { target: { value: '6 oz' } });
    fireEvent.change(screen.getByLabelText('Remaining feed stock'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Feed stock unit'), { target: { value: 'lbs' } });
    fireEvent.change(screen.getByLabelText('Low stock alert threshold'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Maintenance task label'), {
      target: { value: 'Sanitize' },
    });
    fireEvent.change(screen.getByLabelText('Maintenance interval in days'), {
      target: { value: '14' },
    });
    fireEvent.change(document.querySelector('input[type="date"]') as HTMLInputElement, {
      target: { value: '2026-02-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Pen/ }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect((screen.getByPlaceholderText('Hutch R-09') as HTMLInputElement).value).toBe('R-9');
  });

  it('hides the feedlot block when feed is off and omits the datalist without batches', () => {
    render(<Harness feedEnabled={false} />);
    expect(screen.queryByText('Feedlot Inventory Link (Optional)')).toBeNull();

    cleanup();
    render(<Harness feedEnabled batches={[]} />);
    expect(screen.getByText('Feedlot Inventory Link (Optional)')).toBeTruthy();
    expect(document.getElementById('facility-feed-lot-list-c1')).toBeNull();
  });

  it('cancels the editor and disables actions while an edit is locked or the label is empty', () => {
    render(<Harness locked />);
    expect(screen.getByRole('button', { name: /Saving/ }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' }).hasAttribute('disabled')).toBe(true);

    cleanup();
    render(<Harness />);
    const save = screen.getByRole('button', { name: /Save Pen/ }) as HTMLButtonElement;
    fireEvent.change(screen.getByPlaceholderText('Hutch R-09'), { target: { value: '   ' } });
    expect(save.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText(/edit closed for none/)).toBeTruthy();
  });
});
