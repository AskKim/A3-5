// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Bench quick-entry flows: the row/status/search filters and their empty state, the five focus
 * modes, the weight/BCS/trim/cage draft and the exact entry it commits, auto-advance and
 * Save & Stay, the last-saved banner and session progress, the over-capacity confirmation, and the
 * walkthrough queue's navigation.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { BenchScreen } from '../BenchScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { CageLocation, CareLog, WorkspaceSnapshot } from '../../domain/models';

// Decorative icons are not read by these assertions.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const names = [
    'AlertTriangle', 'Archive', 'Check', 'CheckCircle2', 'ChevronLeft', 'ChevronRight',
    'ClipboardCheck', 'ExternalLink', 'GitFork', 'List', 'Loader2', 'MapPin', 'Plus', 'QrCode',
    'RotateCcw', 'Scale', 'Scissors', 'Search', 'ShieldAlert', 'SkipForward', 'Sparkles', 'Undo2',
    'X',
  ];
  return Object.fromEntries(names.map((name) => [name, Icon]));
});

// Flush pending promises and React updates instead of polling with wall-clock timeouts.
async function flushUi<T>(check: () => T): Promise<T> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return check();
}

const TS = '2026-01-10T09:00:00.000Z';

function cage(id: string, label: string, capacity: number, section = 'Row A'): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label,
    section,
    capacity,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

const defaultAnimals = [
  makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
  makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2', status: 'Junior' }),
  makeAnimal('a3', { name: 'Willow', cageLocation: 'R-3', status: 'Active' }),
];
const defaultCages = [cage('c1', 'R-1', 1), cage('c2', 'R-2', 1), cage('c3', 'R-3', 2)];
const breedAnimals = [
  makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1', breed: 'New Zealand' }),
  makeAnimal('a2', {
    name: 'Juniper',
    cageLocation: 'R-2',
    status: 'Junior',
    breed: 'Holland Lop',
  }),
  makeAnimal('a3', { name: 'Willow', cageLocation: 'R-3', breed: 'Holland Lop' }),
];
const birthDateAnimal = [
  makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1', birthDateIso: '2026-06-01' }),
];
const singleCage = [cage('c1', 'R-1', 1)];

function benchData(
  animals = defaultAnimals,
  cages = defaultCages,
  careLogs: CareLog[] = []
) {
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    cages,
    careLogs,
    settings: makeSettings(),
  });
  return { snapshot, activeData: activeDataFrom(snapshot, 'Rabbit') };
}

const defaultBench = benchData();

function renderBench(
  overrides: Partial<Parameters<typeof BenchScreen>[0]> = {},
  animals?: Parameters<typeof benchData>[0],
  cages?: Parameters<typeof benchData>[1],
  careLogs?: Parameters<typeof benchData>[2]
) {
  const { snapshot, activeData } =
    animals === undefined && cages === undefined && careLogs === undefined
      ? defaultBench
      : benchData(animals, cages, careLogs);
  const onCommitEntry = vi.fn(async (draft: { animalId: string }) => ({
    ok: true,
    animalId: draft.animalId,
    summary: ['Weight 2.2 kg'],
  }));
  const onOpenAnimal = vi.fn();
  const onBackToHub = vi.fn();
  const view = render(
    <BenchScreen
      activeData={activeData}
      settings={snapshot.settings}
      onCommitEntry={onCommitEntry}
      onOpenAnimal={onOpenAnimal}
      onBackToHub={onBackToHub}
      {...overrides}
    />
  );
  return { ...view, onCommitEntry, onOpenAnimal, onBackToHub, activeData, snapshot };
}

beforeEach(() => {
  // These cases walk the cage lane, so the Cages module stays on; the hidden lane is covered by
  // cagesHiddenModule.render.test.tsx.
  setSandboxModuleOverride('cages', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('BenchScreen queue and filters', () => {
  // Bench weight hints stay slash-free and use 10#5 examples.
  it('starts on the first animal and opens its profile', () => {
    const { onOpenAnimal } = renderBench();
    expect(screen.getByText('Clipboard · Rabbit')).toBeTruthy();
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);
    expect(screen.getAllByText('R-1').length).toBeGreaterThan(0);
    expect(document.body.textContent).toMatch(/0 \/ 3 logged this session \(0%\)/);
    fireEvent.click(screen.getByRole('button', { name: /Open Profile/ }));
    expect(onOpenAnimal).toHaveBeenCalledWith('a1');
  });

  it('shows the cage code, not the first six characters, in the no-photo avatar cell', () => {
    renderBench(
      undefined,
      [makeAnimal('a1', { name: 'Maple', cageLocation: 'Hutch R-06' })],
      [cage('c1', 'Hutch R-06', 1)]
    );
    // The badge carries the whole label for the breeder and for a screen reader…
    expect(screen.getAllByText('Hutch R-06').length).toBeGreaterThan(0);
    // …and the decorated cell repeats neither the label nor the section.
    const cell = screen.getByText('R-06');
    expect(cell.getAttribute('aria-hidden')).toBe('true');
  });

  it('narrows the queue by section, herd group and search', () => {
    renderBench();
    fireEvent.change(screen.getByLabelText('Row / Section'), { target: { value: 'Row A' } });
    expect(document.body.textContent).toMatch(/3 animals/);

    fireEvent.change(screen.getByLabelText('Herd Group'), {
      target: { value: 'junior_only' },
    });
    expect(screen.getAllByText('Juniper').length).toBeGreaterThan(0);
    expect(screen.queryByText('Maple')).toBeNull();
    expect(screen.getAllByText('Juniper').length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText('Herd Group'), { target: { value: 'housing' } });
    fireEvent.change(screen.getByLabelText('Quick Jump / Filter'), {
      target: { value: 'nobody-matches' },
    });
    expect(screen.getByText(/No Rabbit Animals Match This Clipboard Filter/)).toBeTruthy();
    expect(
      screen.getByText(
        'Try switching back to All Rows & Cages, clearing your search filter, or picking All breeds.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Clipboard Filters' }));
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);
  });

  it('walks one breed at a time when the species herd view picks a breed', () => {
    const { snapshot } = benchData(breedAnimals);
    renderBench(
      { settings: { ...snapshot.settings, speciesHerdView: { Rabbit: 'by-breed' } } },
      breedAnimals
    );

    const bar = screen.getByRole('group', { name: 'Clipboard breed filter' });
    expect(within(bar).getByRole('button', { name: 'All breeds (3)' })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: 'Holland Lop (2)' })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: 'New Zealand (1)' })).toBeTruthy();

    fireEvent.click(within(bar).getByRole('button', { name: 'Holland Lop (2)' }));
    expect(document.body.textContent).toMatch(/2 animals/);
    expect(screen.getAllByText(/#1 of 2/).length).toBeGreaterThan(0);
    expect(screen.queryByText('Maple')).toBeNull();

    fireEvent.click(within(bar).getByRole('button', { name: 'All breeds (3)' }));
    expect(document.body.textContent).toMatch(/3 animals/);
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);
  });

  it('counts the breeds the Bench filters can show and clears the pick on reset', () => {
    const { snapshot } = benchData(breedAnimals);
    renderBench(
      { settings: { ...snapshot.settings, speciesHerdView: { Rabbit: 'by-breed' } } },
      breedAnimals
    );

    // The herd group keeps one animal of each breed, so the counts must follow it.
    fireEvent.change(screen.getByLabelText('Herd Group'), { target: { value: 'active_only' } });
    const bar = screen.getByRole('group', { name: 'Clipboard breed filter' });
    expect(within(bar).getByRole('button', { name: 'All breeds (2)' })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: 'New Zealand (1)' })).toBeTruthy();

    fireEvent.click(within(bar).getByRole('button', { name: 'Holland Lop (1)' }));
    expect(document.body.textContent).toMatch(/1 animal/);
    expect(screen.getAllByText('Willow').length).toBeGreaterThan(0);
    expect(screen.queryByText('Maple')).toBeNull();

    // A search with no matches shows the empty state; its reset must clear the breed pick too.
    fireEvent.change(screen.getByLabelText('Quick Jump / Filter'), {
      target: { value: 'nobody-matches' },
    });
    expect(screen.getByText(/No Rabbit Animals Match This Clipboard Filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Clipboard Filters' }));

    const resetBar = screen.getByRole('group', { name: 'Clipboard breed filter' });
    expect(
      within(resetBar).getByRole('button', { name: 'All breeds (3)' }).getAttribute('aria-pressed')
    ).toBe('true');
    expect(document.body.textContent).toMatch(/3 animals/);
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);
  });

  it('shows no breed bar when the species keeps its breeds together', () => {
    renderBench();
    expect(screen.queryByRole('group', { name: 'Clipboard breed filter' })).toBeNull();
  });

  it('explains an empty herd and returns to the hub', () => {
    const { onBackToHub } = renderBench({ onQuickAddAnimal: vi.fn() }, []);
    expect(screen.getByText('No rabbit records are ready for Clipboard yet')).toBeTruthy();
    expect(screen.queryByText(/No Rabbit Animals Match This Clipboard Filter/)).toBeNull();
    expect(screen.getByText('Use Add Rabbit to add your first rabbit.')).toBeTruthy();
    // One clear action in the empty card, and no second copy in the header.
    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
    // One shared back control on the screen: no second back button in the empty card.
    expect(document.querySelectorAll('[data-back-control]')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Rabbit Hub' }));
    expect(onBackToHub).toHaveBeenCalled();
  });
});

describe('BenchScreen entry drafts', () => {
  it('WEIGHT-UNITS-ENTRY-1: accepts 10#8 in the weigh-in box and saves pounds and ounces', async () => {
    const { onCommitEntry } = renderBench({ settings: makeSettings({ preferredUnit: 'lbs_oz_hash' }) });
    const input = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(input.type).toBe('text');
    expect(input.getAttribute('inputmode')).toBe('text');
    expect(input.placeholder).toMatch(/10#5/);
    expect(input.placeholder).not.toContain('/');
    fireEvent.change(input, { target: { value: '10#8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save & Stay' }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(
      (onCommitEntry.mock.calls[0][0] as unknown as { weightGrams?: number }).weightGrams
    ).toBe(4763);
  });

  it('WEIGHT-UNITS-ENTRY-1: shows a plain message for ounces 16 or more instead of saving', async () => {
    const { onCommitEntry } = renderBench({ settings: makeSettings({ preferredUnit: 'lbs_oz' }) });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '10#20' } });
    expect(screen.getByText(/15 or less/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save & Stay' }));
    await flushUi(() => expect(onCommitEntry).not.toHaveBeenCalled());
  });

  it('commits the weight and auto-advances to the next animal', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    expect(screen.getByText(/Will save:/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Quick Clipboard Note/), {
      target: { value: 'Bright eyes' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));

    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry).toHaveBeenCalledWith({
      animalId: 'a1',
      dateIso: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      weightGrams: expect.any(Number),
      bodyConditionScore: undefined,
      nailTrimDone: undefined,
      targetCageLocation: undefined,
      notes: 'Bright eyes',
    });
    await flushUi(() => expect(screen.getAllByText('Juniper').length).toBeGreaterThan(0));
    const notice = screen.getByRole('status');
    expect(within(notice).getByText('Saved Maple. Next: Juniper.')).toBeTruthy();
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    expect(notice.className).not.toMatch(/terracotta|danger/);
    const saveButton = await screen.findByRole('button', { name: /Save & Next Cage/ });
    expect(notice.parentElement).toBe(saveButton.parentElement);
    expect(document.body.textContent).toMatch(/1 \/ 3 logged this session \(33%\)/);
    expect(screen.getAllByText('Weight 2.2 kg').length).toBeGreaterThan(0);
  });

  it('saves and stays, then resets the session sheet', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save & Stay' }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Reset Sheet/ }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.body.textContent).toMatch(/0 \/ 3 logged this session/);
  });

  it('sends a BCS preset, a custom score and a nail trim', async () => {
    const onCommitEntry = vi.fn(async (draft: { animalId: string }) => ({
      ok: true,
      animalId: draft.animalId,
      summary: ['BCS 5', 'Nail Trim'],
    }));
    renderBench({ onCommitEntry });
    fireEvent.click(screen.getByRole('button', { name: 'BCS' }));
    const presets = screen.getByRole('group', { name: 'BCS quick presets' });
    fireEvent.click(within(presets).getByRole('button', { name: '5' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nail Trim' }));
    fireEvent.click(screen.getByRole('button', { name: /Tap to Mark Nail Trim Done/ }));
    expect(screen.getByText(/Nail Trim \/ Grooming Done/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));

    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({
      animalId: 'a1',
      bodyConditionScore: 5,
      nailTrimDone: true,
    });
    const notice = screen.getByRole('status');
    expect(within(notice).getByText('Saved Maple. Next: Juniper.')).toBeTruthy();
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    expect(notice.className).not.toMatch(/terracotta|danger/);
  });

  it('names one 1–9 scale, shows its end meanings and keeps a stored score on that scale', () => {
    const bcsLog: CareLog = {
      id: 'log-bcs-1',
      species: 'Rabbit',
      animalId: 'a1',
      dateIso: '2026-01-05',
      type: 'Health Score / BCS',
      title: 'Body Condition Score (7/9)',
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: 7,
      bodyConditionScale: 9,
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    renderBench(undefined, undefined, undefined, [bcsLog]);
    fireEvent.click(screen.getByRole('button', { name: 'BCS' }));
    expect(screen.getByText(/Body Condition Score \(BCS\)/)).toBeTruthy();
    expect(screen.getByText(/1–9 scale: 1 = thin, 5 = ideal, 9 = obese/)).toBeTruthy();
    expect(screen.queryByText(/1–5/)).toBeNull();
    const presets = screen.getByRole('group', { name: 'BCS quick presets' });
    expect(within(presets).getByRole('button', { name: '9' })).toBeTruthy();
    expect(within(presets).queryByRole('button', { name: '1.5' })).toBeNull();
    expect(screen.getByLabelText(/Custom \(1–9\)/)).toBeTruthy();
    expect(screen.getByText(/Latest:\s*7\/9/)).toBeTruthy();
    expect(document.body.textContent).toMatch(/Maple[\s\S]*?BCS 7\/9/);
    expect(screen.queryByText(/Saved on the old 1–5 scale/)).toBeNull();
  });

  it('labels an old untagged score 3/5 on Latest and the queue row, with the quiet line', () => {
    const oldBcsLog: CareLog = {
      id: 'log-old-bcs-1',
      species: 'Rabbit',
      animalId: 'a1',
      dateIso: '2026-01-05',
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: 3,
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    renderBench(undefined, undefined, undefined, [oldBcsLog]);
    fireEvent.click(screen.getByRole('button', { name: 'BCS' }));
    expect(screen.getByText(/Latest:\s*3\/5/)).toBeTruthy();
    expect(screen.queryByText(/Latest:\s*3\/9/)).toBeNull();
    expect(document.body.textContent).toMatch(/Maple[\s\S]*?BCS 3\/5/);
    expect(screen.queryByText(/BCS 3\/9/)).toBeNull();
    expect(
      screen.getByText('Saved on the old 1–5 scale. Enter a new score to move it to 1–9.')
    ).toBeTruthy();
    expect(oldBcsLog.bodyConditionScore).toBe(3);
    expect(oldBcsLog.bodyConditionScale).toBeUndefined();
  });

  it('shows a new score 7 as 7/9 on Latest and the queue row without the old-scale line', () => {
    const newBcsLog: CareLog = {
      id: 'log-new-bcs-1',
      species: 'Rabbit',
      animalId: 'a1',
      dateIso: '2026-01-05',
      type: 'Health Score / BCS',
      title: 'Body Condition Score (7/9)',
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: 7,
      bodyConditionScale: 9,
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    renderBench(undefined, undefined, undefined, [newBcsLog]);
    expect(screen.getByText(/Latest:\s*7\/9/)).toBeTruthy();
    expect(document.body.textContent).toMatch(/Maple[\s\S]*?BCS 7\/9/);
    expect(screen.queryByText(/3\/9\s*\(/)).toBeNull();
    expect(screen.queryByText('Saved on the old 1–5 scale. Enter a new score to move it to 1–9.')).toBeNull();
  });

  it('rounds a custom body condition score to one decimal', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'BCS' }));
    fireEvent.change(screen.getByLabelText(/Custom \(1–9\)/), {
      target: { value: '7.25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({ bodyConditionScore: 7.3 });
  });

  it('requires the over-capacity confirmation before a cage move can be saved', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Cage Move' }));
    const moves = screen.getByLabelText('Cage / Pen Move') as HTMLSelectElement;
    fireEvent.change(moves, { target: { value: 'R-2' } });

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/capacity/i);
    const submit = screen.getByRole('button', { name: /Save & Next Cage/ }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    fireEvent.click(
      within(alert).getByLabelText('Confirm moving over configured cage capacity')
    );
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({
      animalId: 'a1',
      targetCageLocation: 'R-2',
    });
  });

  it('accepts a typed custom cage label', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Cage Move' }));
    fireEvent.click(screen.getByRole('button', { name: 'Type Custom Label' }));
    const custom = screen.getByLabelText('Cage / Pen Move') as HTMLInputElement;
    expect(custom.tagName).toBe('INPUT');
    fireEvent.change(custom, { target: { value: 'Barn Row C' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({
      targetCageLocation: 'Barn Row C',
    });
  });

  it('sends an unassignment when the custom cage label is emptied', async () => {
    const { onCommitEntry } = renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Cage Move' }));
    fireEvent.click(screen.getByRole('button', { name: 'Type Custom Label' }));
    fireEvent.change(screen.getByLabelText('Cage / Pen Move'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({ targetCageLocation: '' });
  });

  it('fills the current weight and changes the chore date sent with the entry', async () => {
    const { onCommitEntry } = renderBench();
    const sameWeight = screen.getByRole('button', { name: 'Same Wt' });
    fireEvent.click(sameWeight);
    const weight = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(weight.value).not.toBe('');

    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-02-03' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toMatchObject({ dateIso: '2026-02-03' });
  });

  it('shows every entry field from a focused mode', () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Weights' }));
    expect(screen.queryByText(/Body Condition Score/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Show all 4 entry fields/ }));
    expect(screen.getByText(/Body Condition Score/)).toBeTruthy();
    expect(screen.getByText(/Nail Trim \/ Hoof Grooming/)).toBeTruthy();
    expect(screen.getByText('Cage / Pen Move')).toBeTruthy();
  });
});

describe('BenchScreen navigation and failures', () => {
  it('steps back, skips ahead and jumps from the walkthrough queue', async () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: /Skip/ }));
    expect(screen.getAllByText('Juniper').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Prev/ }));
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);

    const row = screen.getAllByText('Willow').at(-1)!.closest('button');
    expect(row).toBeTruthy();
    fireEvent.click(row!);
    expect(screen.getAllByText(/#3 of 3/).length).toBeGreaterThan(0);
  });

  it('brings the tapped rabbit entry into view and marks the row selected', async () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      renderBench();
      const row = screen.getAllByText('Juniper').at(-1)!.closest('button');
      expect(row).toBeTruthy();

      fireEvent.click(row!);

      // The entry panel for the tapped rabbit is the thing brought to the keeper, not the page top.
      await flushUi(() => expect(scrollIntoView).toHaveBeenCalled());
      const entry = screen.getByRole('region', { name: 'Entry for Juniper' });
      expect(scrollIntoView.mock.instances[0]).toBe(entry);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

      // The tapped row itself must say it is selected, in the app's own palette.
      expect(row!.getAttribute('aria-current')).toBe('true');
      expect(row!.className).toMatch(/bg-\[var\(--workspace-sage\)\]/);
      expect(within(row!).getByText('Selected')).toBeTruthy();
      expect(screen.getByTestId('bench-working-on').textContent).toContain('Juniper');
    } finally {
      if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      else delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  it('keeps the session untouched when the commit is refused', async () => {
    const onCommitEntry = vi.fn(async () => ({ ok: false, animalId: 'a1', summary: [] }));
    renderBench({ onCommitEntry });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.body.textContent).toMatch(/0 \/ 3 logged this session/);
    expect(screen.getAllByText('Maple').length).toBeGreaterThan(0);
  });

  it('sets the Entry date minimum to the active animal birth date (PRE-BIRTH-DATE-CARE-1)', () => {
    renderBench(undefined, birthDateAnimal, singleCage);

    expect((screen.getByLabelText('Entry date') as HTMLInputElement).getAttribute('min')).toBe(
      '2026-06-01'
    );
  });

  it('shows the store date refusal beside Save Entry and keeps the weight and Entry date (PRE-BIRTH-DATE-CARE-1)', async () => {
    const refusal =
      "That date is before this animal's birth date of 2026-06-01. Pick a later date.";
    const onCommitEntry = vi.fn(async () => ({
      ok: false,
      animalId: 'a1',
      summary: [],
      reason: refusal,
    }));
    renderBench({ onCommitEntry }, birthDateAnimal, singleCage);

    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-05-01' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await flushUi(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain(refusal);
    expect(onCommitEntry).toHaveBeenCalledWith(expect.objectContaining({ dateIso: '2026-05-01' }));
    expect((screen.getByLabelText('Entry date') as HTMLInputElement).value).toBe('2026-05-01');
    expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('2.2');
  });

  it('dismisses the saved banner without clearing progress', async () => {
    renderBench();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save & Stay' }));
    await flushUi(() => expect(screen.getByRole('status')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.body.textContent).toMatch(/1 \/ 3 logged this session/);
  });

  it('returns to the hub from the shared back control at the top-left of the header', () => {
    const { onBackToHub } = renderBench();
    const back = screen.getByRole('button', { name: 'Back to Rabbit Hub' });
    expect(back.getAttribute('data-back-control')).toBe('');
    expect(back.className).toContain('min-h-[44px]');
    const heading = screen.getByRole('heading', { name: /Clipboard · Rabbit/ });
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(back);
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });
});

describe('BenchScreen placed save notice (BENCH-SAVE-NEXT-1)', () => {
  it('shows the saved name and next animal beside Save & Next Cage', async () => {
    renderBench();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));

    await flushUi(() => expect(screen.getByRole('status')).toBeTruthy());
    const notice = screen.getByRole('status');
    expect(within(notice).getByText('Saved Maple. Next: Juniper.')).toBeTruthy();
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    const saveButton = await screen.findByRole('button', { name: /Save & Next Cage/ });
    const entry = screen.getByRole('region', { name: 'Entry for Juniper' });
    expect(entry.contains(notice)).toBe(true);
    expect(notice.parentElement).toBe(saveButton.parentElement);
  });

  it('says the queue is finished after the last animal is saved', async () => {
    renderBench(undefined, [
      makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
      makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2' }),
    ]);

    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() =>
      expect(within(screen.getByRole('status')).getByText('Saved Maple. Next: Juniper.')).toBeTruthy()
    );
    await screen.findByRole('button', { name: /Save & Next Cage/ });

    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.3' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));
    await flushUi(() =>
      expect(
        within(screen.getByRole('status')).getByText('Saved Juniper. Queue finished.')
      ).toBeTruthy()
    );
    const notice = screen.getByRole('status');
    const saveButton = await screen.findByRole('button', { name: /Save & Next Cage/ });
    expect(notice.parentElement).toBe(saveButton.parentElement);
  });

  it('shows a failed save beside the button and keeps the draft values', async () => {
    const onCommitEntry = vi.fn(async () => ({ ok: false, animalId: 'a1', summary: [] }));
    renderBench({ onCommitEntry });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.change(screen.getByLabelText(/Quick Clipboard Note/), {
      target: { value: 'Bright eyes' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Cage/ }));

    await flushUi(() => expect(screen.getByRole('alert')).toBeTruthy());
    const alert = screen.getByRole('alert');
    expect(
      within(alert).getByText(
        'Could not save Maple; your entries are still here, so check your device storage and try again.'
      )
    ).toBeTruthy();
    expect(alert.getAttribute('data-notice-tone')).toBe('error');
    const saveButton = await screen.findByRole('button', { name: /Save & Next Cage/ });
    expect(alert.parentElement).toBe(saveButton.parentElement);
    expect(screen.getByRole('region', { name: 'Entry for Maple' })).toBeTruthy();
    expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('2.2');
    expect((screen.getByLabelText(/Quick Clipboard Note/) as HTMLInputElement).value).toBe(
      'Bright eyes'
    );
  });

  it('shows the same placed confirmation when the form is submitted by keyboard', async () => {
    renderBench();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    const saveButton = screen.getByRole('button', { name: /Save & Next Cage/ });
    const form = saveButton.closest('form');
    expect(form).toBeTruthy();
    fireEvent.submit(form!);

    await flushUi(() => expect(screen.getByRole('status')).toBeTruthy());
    const notice = screen.getByRole('status');
    expect(within(notice).getByText('Saved Maple. Next: Juniper.')).toBeTruthy();
    const nextSaveButton = await screen.findByRole('button', { name: /Save & Next Cage/ });
    expect(notice.parentElement).toBe(nextSaveButton.parentElement);
  });

  it('pads the walkthrough queue so a row focus ring is not clipped by the card', () => {
    renderBench();
    const heading = screen.getByText(/Walkthrough Queue \(/);
    const section = heading.closest('section');
    expect(section).toBeTruthy();
    const row = within(section!).getAllByRole('button')[0];
    expect(row.parentElement?.className).toMatch(/\bp-1\.5\b/);
  });
});
