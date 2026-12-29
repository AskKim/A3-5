// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the sample-data strip beyond the slim home bar: the full card,
 * the removal menu keyboard behaviour, per-species and all removals with busy notes, the
 * sample-load chooser, and the empty-workspace prompt that offers a sample herd.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `SampleDataNotice` in its non-slim, compact and empty
 * states with real snapshots.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SampleDataNotice } from '../SampleDataNotice';
import {
  buildEmptyShellSnapshot,
  createEmptyAnimal,
  type WorkspaceSnapshot,
} from '../../domain/models';

afterEach(cleanup);

function sampleSnapshot(profiles: string[], seededSpecies: string[]): WorkspaceSnapshot {
  const snapshot = buildEmptyShellSnapshot();
  snapshot.speciesProfiles = snapshot.speciesProfiles.filter((p) => profiles.includes(p.name));
  snapshot.animals = [
    ...seededSpecies.map((species, index) =>
      createEmptyAnimal({
        id: `seed-${species.toLowerCase()}-${index + 1}`,
        name: `Sample ${species} ${index + 1}`,
        species,
        sex: 'Female',
      })
    ),
    createEmptyAnimal({ id: 'real-1', name: 'Mine', species: 'Rabbit', sex: 'Female' }),
  ];
  return snapshot;
}

function emptySnapshot(profiles: string[]): WorkspaceSnapshot {
  const snapshot = buildEmptyShellSnapshot();
  snapshot.speciesProfiles = snapshot.speciesProfiles.filter((p) => profiles.includes(p.name));
  snapshot.animals = [];
  return snapshot;
}

describe('SampleDataNotice full card', () => {
  it('shows the computed counts, opens the first species herd, and hides the body on compact', () => {
    const snapshot = sampleSnapshot(['Rabbit', 'Goat'], ['Rabbit', 'Goat']);
    const onOpenSpecies = vi.fn();
    const { rerender } = render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
        onLoadSampleData={vi.fn()}
        onOpenSpecies={onOpenSpecies}
      />
    );

    expect(screen.getByText(/Sample data: 2 records across\s+2 species/)).toBeTruthy();
    expect(screen.getByText(/2 sample animals, not your own/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open Rabbit herd' }));
    expect(onOpenSpecies).toHaveBeenCalledWith('Rabbit');

    rerender(
      <SampleDataNotice
        snapshot={snapshot}
        compact
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );
    expect(screen.getByText(/Sample data: 2 records across\s+2 species/)).toBeTruthy();
    expect(screen.queryByText(/sample animals, not your own/)).toBeNull();
  });

  it('walks the removal menu with the keyboard, closes on Tab, outside tap and Escape', () => {
    const snapshot = sampleSnapshot(['Rabbit', 'Goat'], ['Rabbit', 'Goat']);
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );

    const menuButton = screen.getByRole('button', { name: /Remove sample data/ });
    fireEvent.click(menuButton);
    const menu = screen.getByRole('menu', { name: 'Remove sample data options' });
    const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    expect(items).toHaveLength(3);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(menu, { key: 'End' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(menu, { key: 'Enter' });
    expect(items[2].click).toBeTruthy();

    fireEvent.keyDown(menu, { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.keyDown(menuButton, { key: 'ArrowUp' });
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(menuButton);

    fireEvent.click(menuButton);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('removes one species after confirmation and reports the busy note while in flight', async () => {
    const snapshot = sampleSnapshot(['Rabbit', 'Goat'], ['Rabbit', 'Goat']);
    let release: () => void = () => undefined;
    const onRemoveSpeciesSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={vi.fn()}
        onRemoveSpeciesSampleData={onRemoveSpeciesSampleData}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Remove sample data/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove Goat sample data/ }));
    expect(screen.queryByRole('menu')).toBeNull();
    const confirm = screen.getByRole('group', { name: 'Confirm sample-data removal' });
    expect(confirm.textContent).toContain('Remove 1 sample records in Goat?');
    expect(confirm.textContent).toContain('Only sample data is removed');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: 'Remove Goat sample data' }));
    expect(onRemoveSpeciesSampleData).toHaveBeenCalledWith('Goat');
    expect(screen.getByRole('status').textContent).toMatch(/Removing 1 sample records/);

    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.queryByRole('group', { name: 'Confirm sample-data removal' })).toBeNull();
  });

  it('removes all sample data after confirmation and can cancel the confirmation', async () => {
    const snapshot = sampleSnapshot(['Rabbit', 'Goat'], ['Rabbit', 'Goat']);
    let release: () => void = () => undefined;
    const onRemoveAllSampleData = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onRemoveAllSampleData={onRemoveAllSampleData}
        onRemoveSpeciesSampleData={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Remove sample data/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    expect(screen.getByText(/Remove 2 sample records \(2 sample animals\) across 2 species\?/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'Confirm sample-data removal' })).toBeNull();
    expect(onRemoveAllSampleData).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Remove sample data/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status').textContent).toMatch(/Removing 2 sample records/);
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('offers Explore more only for species without samples and loads the chosen species', async () => {
    const snapshot = sampleSnapshot(['Rabbit', 'Goat', 'Sheep'], ['Rabbit']);
    const onLoadSampleData = vi.fn(async () => undefined);
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onOpenSpecies={vi.fn()}
        onLoadSampleData={onLoadSampleData}
        onRemoveAllSampleData={vi.fn()}
      />
    );

    const explore = screen.getByRole('button', { name: 'Explore more' });
    fireEvent.click(explore);
    const chooser = screen.getByRole('group', { name: 'Choose a species to load sample data' });
    expect(chooser.textContent).toContain('Goat');
    expect(chooser.textContent).toContain('Sheep');
    expect(chooser.textContent).not.toContain('Rabbit');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull();
    expect(document.activeElement).toBe(explore);

    fireEvent.click(explore);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull();

    fireEvent.click(explore);
    fireEvent.click(screen.getByRole('button', { name: 'Sheep' }));
    expect(onLoadSampleData).toHaveBeenCalledWith(['Sheep']);
    expect(screen.getByRole('status').textContent).toMatch(/Loading sample herd for 1 species/);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('slim mode shows nothing once the sample data is gone', () => {
    const snapshot = sampleSnapshot(['Rabbit'], []);
    render(<SampleDataNotice snapshot={snapshot} slim onRemoveAllSampleData={vi.fn()} />);
    expect(screen.queryByRole('region', { name: 'Sample data' })).toBeNull();
  });
});

describe('SampleDataNotice empty workspace prompt', () => {
  it('offers to load a sample herd and loads the chosen species', async () => {
    const snapshot = emptySnapshot(['Rabbit', 'Goat']);
    const onLoadSampleData = vi.fn(async () => undefined);
    render(<SampleDataNotice snapshot={snapshot} onLoadSampleData={onLoadSampleData} />);

    expect(screen.getByText(/Trying things out\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    const chooser = screen.getByRole('group', { name: 'Choose a species to load sample data' });
    expect(chooser.textContent).toContain('Rabbit');
    expect(chooser.textContent).toContain('Goat');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Choose a species to load sample data' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    fireEvent.click(screen.getByRole('button', { name: 'Goat' }));
    expect(onLoadSampleData).toHaveBeenCalledWith(['Goat']);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('renders nothing when the workspace already has real records or no loader is given', () => {
    const withReal = sampleSnapshot(['Rabbit'], []);
    withReal.animals.push(
      createEmptyAnimal({ id: 'real-2', name: 'Real', species: 'Rabbit', sex: 'Male' })
    );
    const { rerender } = render(
      <SampleDataNotice snapshot={withReal} onLoadSampleData={vi.fn()} />
    );
    expect(screen.queryByText(/Trying things out\?/)).toBeNull();

    rerender(<SampleDataNotice snapshot={emptySnapshot(['Rabbit'])} />);
    expect(screen.queryByText(/Trying things out\?/)).toBeNull();
  });
});
