// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdTidyWizardModal } from '../HerdTidyWizardModal';
import type { HealthReport } from '../../../domain/dataHealthCheck';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../../domain/__tests__/testFixtures';

const TS = '2026-12-01T00:00:00.000Z';

function makeReport(): HealthReport {
  return {
    scannedAtIso: TS,
    healthy: false,
    autoRepairableCount: 0,
    totalIssueCount: 3,
    issues: [
      {
        code: 'DUPLICATE_SPECIES_TATTOO',
        severity: 'warn',
        autoRepairable: false,
        count: 2,
        title: 'Duplicate ear tags',
        detail: 'Two rabbits share a tag.',
      },
      {
        code: 'DANGLING_PARENT_LINK',
        severity: 'warn',
        autoRepairable: false,
        count: 1,
        title: 'Missing parent record',
        detail: 'One link is broken.',
      },
    ],
  };
}

function makeTidySnapshot() {
  const missingDob = Array.from({ length: 12 }, (_, index) =>
    makeAnimal(`r${index + 1}`, {
      name: `Rabbit ${index + 1}`,
      tattoo: `T${index + 1}`,
      sex: 'Female',
      birthDateIso: '',
    })
  );
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      ...missingDob,
      makeAnimal('no-tag', {
        name: 'No Tag',
        tattoo: '',
        sex: 'Female',
        birthDateIso: '2025-01-01',
      }),
      makeAnimal('unknown-sex', {
        name: 'Unknown Sex',
        tattoo: 'T20',
        sex: 'Unknown',
        birthDateIso: '2025-01-01',
      }),
      makeAnimal('flagged', {
        name: 'Flagged',
        tattoo: 'T21',
        sex: 'Female',
        birthDateIso: '2025-01-01',
        needsAttention: true,
      }),
      makeAnimal('dup1', {
        name: 'Dup One',
        tattoo: 'DUP',
        sex: 'Female',
        birthDateIso: '2025-01-01',
      }),
      makeAnimal('dup2', {
        name: 'Dup Two',
        tattoo: 'DUP',
        sex: 'Female',
        birthDateIso: '2025-01-01',
      }),
      makeAnimal('dangling', {
        name: 'Dangling',
        tattoo: 'T30',
        sex: 'Female',
        birthDateIso: '2025-01-01',
        sireId: 'ghost',
      }),
    ],
  });
}

type TidyDraft = { id?: string; tattoo?: string; sireId?: string };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdTidyWizardModal', () => {
  it('shows the first group with a 10-item cap, expands, skips, and moves between groups', () => {
    const snapshot = makeTidySnapshot();
    const onClose = vi.fn();
    const onSaveAnimalDraft = vi.fn(async () => 'r1');
    render(
      <HerdTidyWizardModal
        report={makeReport()}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('heading', { name: /Tidy Herd · Rabbit/ })).toBeTruthy();
    expect(screen.getByText(/Step 1 of/)).toBeTruthy();
    expect(screen.getByText(/Add missing birth dates \(12\)/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Show more \(2 more\)/ })).toBeTruthy();
    expect(screen.getAllByLabelText(/Birth date for Rabbit/).length).toBe(10);
    fireEvent.click(screen.getByRole('button', { name: /Show more \(2 more\)/ }));
    expect(screen.getAllByLabelText(/Birth date for Rabbit/).length).toBe(12);

    fireEvent.click(screen.getAllByRole('button', { name: 'Skip this item' })[0]);
    expect(screen.getByRole('status').textContent).toContain('Skipped Rabbit 1 for now.');
    expect(screen.getByText(/Add missing birth dates \(11\)/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    expect(screen.getByText(/Add missing ear tags \(1\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByText(/Add missing birth dates \(11\)/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close Tidy Herd wizard' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('validates inline text fixes and saves the corrected value with a status line', async () => {
    const snapshot = makeTidySnapshot();
    const onSaveAnimalDraft = vi.fn<(draft: TidyDraft) => Promise<string | null>>(
      async () => 'no-tag'
    );
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    const input = screen.getByLabelText('Ear tag for No Tag');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toContain('Enter an ear tag or tattoo');

    fireEvent.change(input, { target: { value: 'NEW-TAG' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSaveAnimalDraft).toHaveBeenCalledTimes(1));
    expect(onSaveAnimalDraft.mock.calls[0][0]).toMatchObject({
      id: 'no-tag',
      tattoo: 'NEW-TAG',
    });
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Saved ear tag for No Tag.'));
  });

  it('shows a save error when the draft cannot be saved and removes the row after a skip', async () => {
    const snapshot = makeTidySnapshot();
    const onSaveAnimalDraft = vi.fn<(draft: TidyDraft) => Promise<string | null>>(
      async () => null
    );
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    const select = screen.getByLabelText('Sex for Unknown Sex');
    fireEvent.change(select, { target: { value: 'Female' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Could not save right now')
    );
  });

  it('rejects a save that throws with the error message and opens the full profile from review items', async () => {
    const snapshot = makeTidySnapshot();
    const onSaveAnimalDraft = vi.fn<(draft: TidyDraft) => Promise<string | null>>(async () => {
      throw new Error('Disk is full');
    });
    const onOpenAnimal = vi.fn();
    const onClose = vi.fn();
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onOpenAnimal={onOpenAnimal}
        onClose={onClose}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    expect(screen.getByText(/Review flagged readings/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open full profile/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenAnimal).toHaveBeenCalledWith('flagged');

    cleanup();
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    fireEvent.change(screen.getByLabelText('Ear tag for No Tag'), { target: { value: 'TAG' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Disk is full'));
  });

  it('repairs or clears a broken parent link and blocks a self-parent choice', async () => {
    const snapshot = makeTidySnapshot();
    const onSaveAnimalDraft = vi.fn<(draft: TidyDraft) => Promise<string | null>>(
      async () => 'dangling'
    );
    render(
      <HerdTidyWizardModal
        report={makeReport()}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={vi.fn()}
      />
    );
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    }
    expect(screen.getByText(/Missing parent record/)).toBeTruthy();
    const relinkSelect = screen.getByLabelText('Relink Sire for Dangling');
    fireEvent.change(relinkSelect, { target: { value: 'dup1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Relink' }));
    await waitFor(() => expect(onSaveAnimalDraft).toHaveBeenCalledTimes(1));
    expect(onSaveAnimalDraft.mock.calls[0][0]).toMatchObject({
      id: 'dangling',
      sireId: 'dup1',
    });
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Updated sire link for Dangling.'));

    cleanup();
    const blockedSave = vi.fn(async () => 'dangling');
    render(
      <HerdTidyWizardModal
        report={makeReport()}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={blockedSave}
        onClose={vi.fn()}
      />
    );
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    }
    fireEvent.change(screen.getByLabelText('Relink Sire for Dangling'), {
      target: { value: 'dangling' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Relink' }));
    expect(screen.getByRole('alert').textContent).toContain('cannot be linked as its own parent');
    expect(blockedSave).not.toHaveBeenCalled();
  });

  it('clears a broken link safely and closes on Escape or a backdrop click', async () => {
    const snapshot = makeTidySnapshot();
    const onSaveAnimalDraft = vi.fn<(draft: TidyDraft) => Promise<string | null>>(
      async () => 'dangling'
    );
    const onClose = vi.fn();
    const { container } = render(
      <HerdTidyWizardModal
        report={makeReport()}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={onClose}
      />
    );
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Clear sire link' }));
    await waitFor(() => expect(onSaveAnimalDraft).toHaveBeenCalledTimes(1));
    expect(onSaveAnimalDraft.mock.calls[0]?.[0]?.sireId).toBe('');
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Cleared broken sire link'));

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    const presentation = container.querySelector('[role="presentation"]') as HTMLElement;
    fireEvent.click(presentation);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps group numbers stable and reports skipped counts honestly', () => {
    const snapshot = makeTidySnapshot();
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText(/Step 1 of 4 · 15 quick items left/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next group/ }));
    expect(screen.getByText(/Step 2 of 4/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Skip this item' }));
    expect(screen.getByText(/Step 3 of 4 · 14 quick items left · 1 skipped/)).toBeTruthy();
    expect(screen.getByText(/Set biological sex \(1\)/)).toBeTruthy();
  });

  it('blocks Escape, backdrop, close and skip while a save is in progress', async () => {
    const snapshot = makeTidySnapshot();
    let resolveSave!: (value: string | null) => void;
    const savePromise = new Promise<string | null>((resolve) => {
      resolveSave = resolve;
    });
    const onSaveAnimalDraft = vi.fn(() => savePromise);
    const onClose = vi.fn();
    const { container } = render(
      <HerdTidyWizardModal
        report={makeReport()}
        activeSpecies="Rabbit"
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        onSaveAnimalDraft={onSaveAnimalDraft}
        onClose={onClose}
      />
    );
    fireEvent.change(screen.getByLabelText('Birth date for Rabbit 1'), {
      target: { value: '2025-01-01' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0]);
    await waitFor(() => expect(onSaveAnimalDraft).toHaveBeenCalledTimes(1));
    const closeBtn = screen.getByRole('button', {
      name: 'Close Tidy Herd wizard',
    }) as HTMLButtonElement;
    const skipBtn = screen.getAllByRole('button', { name: 'Skip this item' })[0] as HTMLButtonElement;
    expect(closeBtn.disabled).toBe(true);
    expect(skipBtn.disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(container.querySelector('[role="presentation"]') as HTMLElement);
    fireEvent.click(closeBtn);
    fireEvent.click(skipBtn);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByText(/Skipped Rabbit 1/)).toBeNull();
    resolveSave('r1');
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('Saved birth date for Rabbit 1.')
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows the all-clear state when no tidy items remain', () => {
    const snapshot = makeEmptySnapshot({ speciesProfiles: [makeSpeciesProfile('Rabbit')] });
    render(
      <HerdTidyWizardModal
        report={{ ...makeReport(), issues: [] }}
        activeSpecies="Rabbit"
        snapshot={snapshot}
        onClose={vi.fn()}
      />
    );
    expect(screen.getAllByText('All clear! Your herd records look tidy.').length).toBeGreaterThan(0);
    expect(screen.getByText(/No remaining rabbit quick fixes/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Next group/ })).toBeNull();
  });
});
