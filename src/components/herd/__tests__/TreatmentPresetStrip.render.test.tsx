// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TreatmentPresetStrip } from '../TreatmentPresetStrip';
import { saveTreatmentPreset } from '../../../domain/treatmentPresets';

function renderStrip(overrides: Record<string, unknown> = {}) {
  const props = {
    species: 'Rabbit',
    currentMedication: 'Ivermectin',
    currentDoseGuide: '0.5 mL',
    currentRoute: 'Oral',
    currentWithdrawalDays: '14',
    setMedication: vi.fn(),
    setDoseGuide: vi.fn(),
    setRoute: vi.fn(),
    setWithdrawalDays: vi.fn(),
    onAnnounce: vi.fn(),
    ...overrides,
  };
  return { ...render(<TreatmentPresetStrip {...props} />), props };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('TreatmentPresetStrip', () => {
  it('shows the empty state, then loads saved presets and applies one', async () => {
    saveTreatmentPreset('Rabbit', {
      id: 'p1',
      label: 'Deworm',
      medication: 'Ivermectin',
      doseGuide: '0.5 mL',
      route: 'Oral',
      withdrawalDays: 14,
    });
    const { props } = renderStrip();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Deworm' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Deworm' }));
    expect(props.setMedication).toHaveBeenCalledWith('Ivermectin');
    expect(props.setDoseGuide).toHaveBeenCalledWith('0.5 mL');
    expect(props.setRoute).toHaveBeenCalledWith('Oral');
    expect(props.setWithdrawalDays).toHaveBeenCalledWith('14');
    expect(props.onAnnounce).toHaveBeenCalledWith('Applied preset Deworm.');
  });

  it('asks before deleting, cancels on Escape, and deletes after confirmation', async () => {
    saveTreatmentPreset('Rabbit', {
      id: 'p1',
      label: 'Deworm',
      medication: 'Ivermectin',
      doseGuide: '0.5 mL',
      route: 'Oral',
      withdrawalDays: 14,
    });
    renderStrip();
    await waitFor(() => expect(screen.getByLabelText('Delete preset Deworm')).toBeTruthy());
    fireEvent.click(screen.getByLabelText('Delete preset Deworm'));
    expect(screen.getByText('Delete preset Deworm?')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Delete preset Deworm?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Deworm' })).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Delete preset Deworm'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Delete preset Deworm?')).toBeNull();

    fireEvent.click(screen.getByLabelText('Delete preset Deworm'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Deworm' })).toBeNull());
    expect(screen.getByText('None saved yet.')).toBeTruthy();
  });

  it('saves the current fields as a preset and reports when the cap blocks saving', async () => {
    const { props } = renderStrip({ currentMedication: '  ', currentWithdrawalDays: '' });
    await waitFor(() => expect(screen.getByText('None saved yet.')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Save current as preset' }));
    await waitFor(() => expect(props.onAnnounce).toHaveBeenCalledWith('Saved preset Preset.'));
    expect(screen.getByRole('button', { name: 'Preset' })).toBeTruthy();

    cleanup();
    localStorage.clear();
    for (let i = 0; i < 25; i++) {
      saveTreatmentPreset('Rabbit', {
        id: `p${i}`,
        label: `Preset ${i}`,
        medication: 'M',
        doseGuide: '',
        route: '',
        withdrawalDays: 0,
      });
    }
    const capped = renderStrip({ currentMedication: 'New Med' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Preset 0' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Save current as preset' }));
    await waitFor(() =>
      expect(capped.props.onAnnounce).toHaveBeenCalledWith(
        'Could not save preset (limit reached or invalid).'
      )
    );
  });
});
