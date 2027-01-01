// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdSavedViewsBar } from '../HerdSavedViewsBar';
import { MAX_SAVED_VIEWS_PER_SCOPE, type SavedViewRecord } from '../../../domain/savedViews';
import type { PersistedHerdFilter, SavePresetOutcome } from '../useHerdFilterState';

type Preset = SavedViewRecord<PersistedHerdFilter>;

function makePreset(id: string, name: string): Preset {
  return {
    id,
    name,
    filter: { query: '', statusFilter: 'all' } as unknown as PersistedHerdFilter,
    createdAt: '2026-12-01T00:00:00.000Z',
  };
}

function renderBar(overrides: Record<string, unknown> = {}) {
  const presets = (overrides.presets as Preset[] | undefined) ?? [
    makePreset('p1', 'For Sale'),
    makePreset('p2', 'Active Withdrawal'),
  ];
  const props = {
    scopeKey: 'Rabbit',
    presets,
    activePresetId: 'p1',
    currentQuery: '  Hazel  ',
    warning: null as string | null,
    onSavePreset: vi.fn<(name: string, includeSearch: boolean) => SavePresetOutcome>(
      () => ({ ok: true, record: makePreset('p3', 'Saved Query'), updated: false })
    ),
    onApplyPreset: vi.fn((id: string) => presets.find((p) => p.id === id) ?? null),
    onDeletePreset: vi.fn((id: string) => presets.find((p) => p.id === id) ?? null),
    ...overrides,
  };
  return { ...render(<HerdSavedViewsBar {...(props as any)} />), props };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdSavedViewsBar', () => {
  it('shows active chips, applies a view, and announces the applied name', () => {
    const { props } = renderBar();
    const active = screen.getByRole('button', { name: 'For Sale' });
    expect(active.getAttribute('aria-pressed')).toBe('true');
    fireEvent.focus(active);
    fireEvent.click(screen.getByRole('button', { name: 'Active Withdrawal' }));
    expect(props.onApplyPreset).toHaveBeenCalledWith('p2');
    expect(screen.getByText('Applied view: Active Withdrawal')).toBeTruthy();
  });

  it('opens the save form, validates errors, and saves with search inclusion', () => {
    const onSavePreset = vi
      .fn<(name: string, includeSearch: boolean) => SavePresetOutcome>()
      .mockReturnValueOnce({ ok: false, message: 'Give this view a name.' })
      .mockReturnValueOnce({
        ok: true,
        record: makePreset('p3', 'Hazel Active'),
        updated: false,
      });
    const { props } = renderBar({ onSavePreset, warning: 'Could not save views on this device.' });

    expect(screen.getByText('Could not save views on this device.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save View' }));
    const input = screen.getByLabelText('View name');
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'Hazel Active' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSavePreset).toHaveBeenCalledWith('Hazel Active', false);
    expect(screen.getByRole('alert').textContent).toBe('Give this view a name.');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    fireEvent.keyDown(screen.getByLabelText(/Include search text/), { key: 'Escape' });
    expect(screen.queryByLabelText('View name')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save View' }));
    fireEvent.change(screen.getByLabelText('View name'), { target: { value: 'Hazel Active' } });
    expect(screen.getByText('Include search text ("Hazel")')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Include search text/));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSavePreset).toHaveBeenLastCalledWith('Hazel Active', true);
    expect(screen.getByText('Saved view: Hazel Active')).toBeTruthy();
    expect(props.onApplyPreset).not.toHaveBeenCalled();
  });

  it('asks before deleting, cancels on Escape and cancel, then confirms deletion', () => {
    const { props } = renderBar();
    fireEvent.click(screen.getByLabelText('Delete saved view For Sale'));
    expect(screen.getByRole('alertdialog').textContent).toContain('Delete saved view For Sale?');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(props.onDeletePreset).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText('Delete saved view Active Withdrawal'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    fireEvent.click(screen.getByLabelText('Delete saved view For Sale'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.onDeletePreset).toHaveBeenCalledWith('p1');
    expect(screen.getByText('Deleted view: For Sale')).toBeTruthy();
  });

  it('shows the per-species limit note and closes the form with its toggle button', () => {
    const presets = Array.from({ length: MAX_SAVED_VIEWS_PER_SCOPE }, (_, i) =>
      makePreset(`p${i}`, `View ${i}`)
    );
    renderBar({ presets, activePresetId: null });
    const toggle = screen.getByRole('button', { name: 'Save View' });
    fireEvent.click(toggle);
    expect(screen.getByText(/You have reached the limit of 12 saved views/)).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.queryByLabelText('View name')).toBeNull();
  });
});
