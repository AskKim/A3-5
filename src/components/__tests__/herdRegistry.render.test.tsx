// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd registry list, toolbar, bulk actions, first-animal door, module gates and zoom flows.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import {
  FORCED_MODULES,
  HIDDEN_MODULES,
  cedar,
  hazel,
  pip,
  renderHerd,
  rowNames,
  setupHerdRegistryTestHooks,
  willow,
  waitForWrite,
} from './herdRegistry.render.helper';

// Every icon in the herd screen and its child panels is decorative; the tests assert text, roles
// and classes, never the SVG artwork. Present in each split file so the runner keeps the suite in
// the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupHerdRegistryTestHooks();

describe('HerdScreen registry list', () => {
  it('NARROW-HERD-TAIL-1 wraps the breed and status line on a phone instead of cutting it with an ellipsis', () => {
    const longRow = makeAnimal('a-tail', {
      name: 'Ember Cross',
      sex: 'Female',
      status: 'Active',
      breed: 'New Zealand — Broken Red',
      variety: '',
      birthDateIso: '2025-01-01',
    });
    renderHerd({ roster: [longRow] });

    const subtitle = screen.getByText(/Broken Red/).closest('[title]') as HTMLElement;
    expect(subtitle.getAttribute('title')).toMatch(/^Doe · New Zealand — Broken Red · Active/);
    const classes = subtitle.className.split(/\s+/);
    expect(classes).not.toContain('truncate');
    expect(classes).toContain('break-words');
    expect(classes).toContain('whitespace-normal');
    expect(subtitle.closest('button')?.className.split(/\s+/)).toContain('min-h-[44px]');
  });

  it('lists the animals flagged for an ear-number fix behind their own tab and badge', () => {
    const clover = makeAnimal('a-fix', {
      name: 'Clover',
      sex: 'Female',
      status: 'Active',
      tattoo: 'A-9',
      birthDateIso: '2025-01-01',
      needsFixLater: true,
    });
    renderHerd({ roster: [willow, cedar, pip, hazel, clover] });

    expect(screen.getByText(/ID to fix/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Needs Fix (1)' }));
    expect(rowNames()).toEqual(['Clover']);
  });

  it('reads the cull kind on the row and names what the Active scope hides', () => {
    const soft = makeAnimal('a-soft', {
      name: 'Cinder',
      sex: 'Male',
      tattoo: 'CN6',
      culled: true,
      cullKind: 'Soft',
    });
    const hard = makeAnimal('a-hard', {
      name: 'Ash',
      sex: 'Male',
      tattoo: 'AS8',
      culled: true,
      cullKind: 'Hard',
    });
    const retired = makeAnimal('a-ret', {
      name: 'Sorrel',
      sex: 'Male',
      tattoo: 'SR1',
      status: 'Retired',
    });
    const setArchived = makeAnimal('a-set-archived', {
      name: 'Wren',
      sex: 'Female',
      tattoo: 'WR9',
      status: 'Archived',
      archived: true,
    });
    renderHerd({ roster: [willow, cedar, soft, hard, retired, setArchived] });

    // Active is the working herd: a retired animal stays in it until it is archived; the cull-pending pair and the archived animal are out of it.
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Sorrel']);
    const hint = screen.getByTestId('herd-active-hint').textContent ?? '';
    expect(hint).not.toContain('retired');
    expect(hint).toContain('1 archived');
    expect(hint).toContain('2 cull-pending');

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Cull' } });
    expect(rowNames()).toEqual(['Cinder', 'Ash']);
    expect(screen.getByRole('button', { name: /Cinder/ }).textContent).toContain(
      'Soft cull (to sell)'
    );
    expect(screen.getByRole('button', { name: /Ash/ }).textContent).toContain(
      'Hard cull (terminal)'
    );
  });

  it('names an archived record in the Archived tab as archived, never by its Retired herd status', () => {
    const archivedRetired = makeAnimal('a-ret-arch', {
      name: 'Sorrel Archived',
      sex: 'Male',
      tattoo: 'SR2',
      status: 'Retired',
      archived: true,
    });
    const archivedSold = makeAnimal('a-sold-arch', {
      name: 'Rowan Sold',
      sex: 'Female',
      tattoo: 'RW3',
      status: 'Sold',
      archived: true,
    });
    const activeRetired = makeAnimal('a-ret-active', {
      name: 'Alder Active Retired',
      sex: 'Male',
      tattoo: 'AL4',
      status: 'Retired',
    });
    renderHerd({ roster: [willow, archivedRetired, archivedSold, activeRetired] });

    const status = screen.getByLabelText('Herd Status') as HTMLSelectElement;
    const archivedOption = Array.from(status.options).find((opt) => opt.value === 'Archived');
    expect(archivedOption?.textContent).toBe('Archived (2)');
    const hint = screen.getByTestId('herd-active-hint').textContent ?? '';
    expect(hint).toBe('Active hides 2 archived.');
    expect(hint).not.toMatch(/retired|sold|deceased/i);
    expect(rowNames()).toEqual(['Willow', 'Alder Active Retired']);
  });

  it('opens on one breed at a time when the species asks for it, and keeps every animal in the herd', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    expect(screen.getByText(/Not a herd boundary/)).toBeTruthy();
    expect((screen.getByLabelText('Herd breed view') as HTMLSelectElement).value).toBe('by-breed');
    // The counts follow the Active scope, so they match the rows the list can show.
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    expect(screen.getByRole('option', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Zealand (3)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop (1)' }));
    expect(rowNames()).toEqual(['Lop Doe']);

    // The breed column stays the first order: Holland Lop, then the New Zealand animals by name.
    fireEvent.click(screen.getByRole('button', { name: 'Holland Lop (1)' }));
    fireEvent.click(screen.getByRole('option', { name: 'All breeds (4)' }));
    expect(rowNames()).toEqual(['Lop Doe', 'Cedar', 'Pip', 'Willow']);
  });

  it('HERD-BREED-FILTER-1: uses one breed dropdown beside Herd view that closes on Escape and on a choice', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    expect(screen.getByText(/Not a herd boundary/)).toBeTruthy();
    const trigger = screen.getByRole('button', { name: 'All breeds (4)' });
    const viewSelect = screen.getByLabelText('Herd breed view');
    expect(viewSelect.parentElement?.contains(trigger)).toBe(true);
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox', { name: 'Breed filter' });
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['All breeds (4)', 'Holland Lop (1)', 'New Zealand (3)']);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(screen.getByRole('button', { name: 'All breeds (4)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    fireEvent.click(
      within(screen.getByRole('listbox', { name: 'Breed filter' })).getByRole('option', {
        name: 'Holland Lop (1)',
      })
    );
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Lop Doe']);

    fireEvent.click(screen.getByRole('button', { name: 'Holland Lop (1)' }));
    fireEvent.click(
      within(screen.getByRole('listbox', { name: 'Breed filter' })).getByRole('option', {
        name: 'All breeds (4)',
      })
    );
    expect(rowNames()).toEqual(['Lop Doe', 'Cedar', 'Pip', 'Willow']);
  });

  it('HERD-BREED-MENU-NAV-OVERLAP-1: opens the breed menu upward on phones and keeps desktop below the control', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    const listbox = screen.getByRole('listbox', { name: 'Breed filter' });
    expect(listbox.className).toContain('max-sm:bottom-full');
    expect(listbox.className).toContain('max-sm:mb-1');
    expect(listbox.className).toContain('sm:mt-1');
  });

  it('HERD-NOBREED-FILTER-1: adds a No breed option with its Active count and lists only no-breed animals', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    const noBreedDoe = makeAnimal('a-nobreed-1', {
      name: 'Nora',
      sex: 'Female',
      status: 'Active',
      tattoo: 'N-1',
      breed: '',
      birthDateIso: '2025-04-01',
    });
    const noBreedBuck = makeAnimal('a-nobreed-2', {
      name: 'Ned',
      sex: 'Male',
      status: 'Active',
      tattoo: 'N-2',
      breed: '   ',
      birthDateIso: '2025-04-02',
    });
    const archivedNoBreed = makeAnimal('a-nobreed-3', {
      name: 'Nell',
      sex: 'Female',
      status: 'Archived',
      archived: true,
      tattoo: 'N-3',
      breed: '',
      birthDateIso: '2024-04-02',
    });
    renderHerd({
      roster: [willow, lop, noBreedDoe, noBreedBuck, archivedNoBreed],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    // Counts follow the Active scope, so the archived no-breed doe is not counted here.
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    expect(screen.getByRole('option', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Zealand (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'No breed (2)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('option', { name: 'No breed (2)' }));
    expect(screen.getByRole('button', { name: 'No breed (2)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Ned', 'Nora']);

    // Named breeds still filter exactly as before.
    fireEvent.click(screen.getByRole('button', { name: 'No breed (2)' }));
    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop (1)' }));
    expect(screen.getByRole('button', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Lop Doe']);
  });

  it('HERD-NOBREED-FILTER-1: shows the picker for one named breed plus no-breed animals', () => {
    const noBreed = makeAnimal('a-nobreed', {
      name: 'Nora',
      sex: 'Female',
      status: 'Active',
      tattoo: 'N-1',
      breed: '',
      birthDateIso: '2025-04-01',
    });
    renderHerd({
      roster: [willow, noBreed],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    // One named breed alone used to hide the picker; the no-breed group makes two groups.
    const trigger = screen.getByRole('button', { name: 'All breeds (2)' });
    fireEvent.click(trigger);
    expect(
      within(screen.getByRole('listbox', { name: 'Breed filter' }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['All breeds (2)', 'New Zealand (1)', 'No breed (1)']);
    fireEvent.click(screen.getByRole('option', { name: 'No breed (1)' }));
    expect(screen.getByRole('button', { name: 'No breed (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Nora']);
  });

  it('HERD-NOBREED-FILTER-1: hides the No breed option when every animal has a breed', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    fireEvent.click(screen.getByRole('button', { name: 'All breeds (3)' }));
    const options = within(screen.getByRole('listbox', { name: 'Breed filter' }))
      .getAllByRole('option')
      .map((option) => option.textContent ?? '');
    expect(options).toEqual(['All breeds (3)', 'Holland Lop (1)', 'New Zealand (2)']);
    expect(options.some((option) => option.startsWith('No breed'))).toBe(false);
  });

  it('saves the breed view for this species only when the keeper changes it', () => {
    const { onUpdateSettings } = renderHerd();

    expect(screen.queryByText(/Not a herd boundary/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Herd breed view'), {
      target: { value: 'by-breed' },
    });

    expect(onUpdateSettings).toHaveBeenCalledWith(
      { speciesHerdView: { Rabbit: 'by-breed' } },
      { silent: true }
    );
  });

  it('filters by every indexed field and clears the search', () => {
    // The cage-location field is part of the Cages module, so this full-field case keeps it on.
    setSandboxModuleOverride('cages', 'active');
    renderHerd();
    const search = screen.getByLabelText(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes, or cage'
    );

    expect((screen.getByLabelText('Herd Status') as HTMLSelectElement).value).toBe('Active');
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip']);

    fireEvent.change(search, { target: { value: 'ced' } });
    expect(rowNames()).toEqual(['Cedar']);
    expect(screen.getByText('1 animal')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'a-9' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(screen.getByLabelText('Age'), { target: { value: 'Junior' } });
    fireEvent.change(search, { target: { value: 'blue' } });
    expect(rowNames()).toEqual(['Pip']);

    // Hazel is archived, so she is reached through the status, not the Active list.
    fireEvent.change(screen.getByLabelText('Age'), { target: { value: 'Adult' } });
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    fireEvent.change(search, { target: { value: 'r-4' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.click(screen.getByLabelText('Clear herd search'));
    expect(rowNames()).toEqual(['Hazel']);
  });

  it('shows the empty state with a clear-search affordance', () => {
    renderHerd();
    fireEvent.change(
      screen.getByLabelText('Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'),
      {
      target: { value: 'nobody' },
    });

    expect(screen.getByText(/No rabbit animals match this filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Clear Search “nobody”/ }));
    expect(rowNames()).toHaveLength(3);
  });

  it('scopes the category choices to the chosen status, including For Sale and Withdrawal', () => {
    renderHerd();
    const status = screen.getByLabelText('Herd Status');
    const sex = screen.getByLabelText('Sex');
    const age = screen.getByLabelText('Age');

    fireEvent.change(sex, { target: { value: 'Female' } });
    expect(rowNames()).toEqual(['Willow', 'Pip']);

    fireEvent.change(age, { target: { value: 'Junior' } });
    expect(rowNames()).toEqual(['Pip']);

    fireEvent.change(age, { target: { value: 'Adult' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(sex, { target: { value: 'all' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar']);

    fireEvent.change(status, { target: { value: 'Archived' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.change(sex, { target: { value: 'Female' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.change(status, { target: { value: 'Active' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(sex, { target: { value: 'all' } });
    fireEvent.click(screen.getByRole('button', { name: 'For Sale (1)' }));
    expect(rowNames()).toEqual(['Willow']);
    expect(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Withdrawal (2)' }));
    expect(rowNames()).toEqual(['Willow', 'Cedar']);
    expect(screen.getByRole('button', { name: 'Withdrawal (2)' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Withdrawal (2)' }));
    expect(rowNames()).toHaveLength(2);
  });

  it('sorts by name, tattoo and newest birth date', () => {
    renderHerd();
    const sort = screen.getByLabelText('Sort herd list');

    fireEvent.change(sort, { target: { value: 'name' } });
    expect(rowNames()).toEqual(['Cedar', 'Pip', 'Willow']);

    fireEvent.change(sort, { target: { value: 'tattoo' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip']);

    fireEvent.change(sort, { target: { value: 'newest_dob' } });
    expect(rowNames()).toEqual(['Pip', 'Willow', 'Cedar']);

    fireEvent.change(sort, { target: { value: 'withdrawal_soonest' } });
    expect(rowNames().slice(0, 2)).toEqual(['Cedar', 'Willow']);
  });

  it('lets a phone user read a whole name and the breed line', () => {
    const longName = 'Cinnamon Hollow Ember';
    renderHerd({
      roster: [
        makeAnimal('a-long', {
          name: longName,
          sex: 'Female',
          status: 'Active',
          breed: 'New Zealand',
          variety: 'Red',
        }),
      ],
    });

    // The name wraps on a phone (three lines is the most a real name needs at 320 px) and stays
    // one line from `sm` up; the tooltip is the desktop courtesy for both widths.
    const nameSpan = screen.getByText(longName);
    expect(nameSpan.getAttribute('title')).toBe(longName);
    expect(nameSpan.className).toContain('line-clamp-3');
    expect(nameSpan.className).toContain('sm:line-clamp-1');

    // The cut line keeps its whole text in the tooltip, so the two can never disagree.
    const subtitle = screen.getByText(/New Zealand/).closest('[title]');
    expect(subtitle?.getAttribute('title')).toBe((subtitle?.textContent || '').trim());
    expect(subtitle?.getAttribute('title')).toMatch(/^Doe · New Zealand — Red · Active/);
  });

  it('BREED-VARIETY-DASH-1: drops the breed segment cleanly when breed and variety are blank', () => {
    renderHerd({
      roster: [
        makeAnimal('a-blank', {
          name: 'Blank Doe',
          sex: 'Female',
          status: 'Active',
          breed: '',
          variety: '',
        }),
      ],
    });

    const row = screen.getByText('Blank Doe').closest('button');
    expect(row?.textContent).toContain('Doe · Active');
    expect(row?.textContent).not.toContain('Doe · · Active');
  });

  it('starts each row button with Open and the animal name, not the avatar letter (SR-5)', () => {
    const longName = 'Cinnamon Hollow Ember';
    renderHerd({
      roster: [
        makeAnimal('a-long', {
          name: longName,
          sex: 'Female',
          status: 'Active',
          breed: 'New Zealand',
          variety: 'Red',
        }),
      ],
    });

    const row = screen.getByRole('button', { name: /^Open Cinnamon Hollow Ember, ear number A-LONG,/ });
    expect(row.textContent).toContain(longName);
    const initial = within(row).getByText('C');
    expect(initial.getAttribute('aria-hidden')).toBe('true');
  });

  it('selects all shown rows and completes a two-step batch delete', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/Select All Shown \(3\)/));
    expect(screen.getByText('3 Rabbits selected')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    expect(screen.getByRole('button', { name: 'Confirm Delete (3)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Delete (3)' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete Selected' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete (3)' }));
    await waitForWrite<boolean>(harness.onDeleteAnimalsBatch);
    expect(harness.onDeleteAnimalsBatch).toHaveBeenCalledWith(['a-doe', 'a-buck', 'a-junior']);

    expect(screen.queryByText('3 Rabbits selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirm Delete (3)' })).toBeNull();
  });

  it('hides the Bench entry, growth compare and animal growth chart when their modules are hidden', () => {
    HIDDEN_MODULES.add('bench');
    renderHerd();
    expect(screen.queryByRole('button', { name: /^Clipboard$/ })).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete('bench');
    HIDDEN_MODULES.add('growth');
    renderHerd();
    fireEvent.click(screen.getByRole('checkbox', { name: /^Select Cedar, ear number / }));
    expect(screen.getByText('1 Rabbit selected')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Compare Rate of Gain/ })).toBeNull();
    cleanup();

    renderHerd({ selectedAnimalId: 'a-doe' });
    expect(screen.queryByRole('button', { name: 'Growth Chart' })).toBeNull();
  });

  it('archives, restores, compares and clears a single checked animal', async () => {
    const harness = renderHerd();
    const selectCedar = () => screen.getByRole('checkbox', { name: /^Select Cedar, ear number / });

    fireEvent.click(selectCedar());
    expect(screen.getByText('1 Rabbit selected')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Compare Rate of Gain (1)' }));

    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    await waitForWrite<undefined>(harness.onArchiveAnimals, 0);
    expect(harness.onArchiveAnimals).toHaveBeenCalledWith(['a-buck'], true, expect.any(Function));
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();

    // Restore to Active is hidden while in Active scope (HERD-KEEP-3).
    fireEvent.click(selectCedar());
    expect(screen.queryByRole('button', { name: /Restore to Active/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    fireEvent.click(selectCedar());
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete Selected' })).toBeNull();
  });
});

describe('HerdScreen first-animal door', () => {
  it('opens the register form on arrival when the Home door asked for it, then clears the ask', async () => {
    window.sessionStorage.setItem('app.firstAnimalDoor.v1', 'Rabbit');

    renderHerd({ logs: [], roster: [] });

    expect(
      await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 })
    ).toBeTruthy();
    // One ask, one opening: a later visit to the empty herd keeps its own Register button.
    expect(window.sessionStorage.getItem('app.firstAnimalDoor.v1')).toBeNull();
  });

  it('keeps the empty herd and its one Register button on a plain visit', () => {
    window.sessionStorage.clear();

    renderHerd({ logs: [], roster: [] });

    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: /Add Rabbit/ })).toBeNull();
  });

  it('leaves the herd count and list unchanged when the register form opens and closes without saving', async () => {
    window.sessionStorage.clear();
    const harness = renderHerd({ logs: [], roster: [] });
    const selectedStatus = () => {
      const select = screen.getByLabelText('Herd Status') as HTMLSelectElement;
      return select.options[select.selectedIndex]?.textContent ?? '';
    };

    expect(selectedStatus()).toBe('Active (0)');
    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
    expect(rowNames()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Add Rabbit' }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Add Rabbit/ })).toBeNull());

    expect(selectedStatus()).toBe('Active (0)');
    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
    expect(rowNames()).toEqual([]);
    expect(harness.onSaveAnimal).not.toHaveBeenCalled();
  });
});
describe('HerdScreen pedigree-cards gate', () => {
  it('takes the For-Sale catalog away with the module, keeping the For Sale filter', () => {
    FORCED_MODULES.delete('pedigree-cards');
    try {
      renderHerd();
      expect(screen.queryByRole('button', { name: /For-Sale Catalog/ })).toBeNull();
      expect(screen.getByRole('button', { name: 'For Sale (1)' })).toBeTruthy();
    } finally {
      FORCED_MODULES.add('pedigree-cards');
    }
  });
});
describe('HerdScreen zoom reflow at 390 px', () => {
  it('ZOOM-NEW-1: keeps the herd search inside the 195 px page at 390 px and 200%', () => {
    const { container } = renderHerd();
    const search = container.querySelector('input[aria-label^="Search Rabbit"]');
    expect(search?.closest('.herd-search')).not.toBeNull();
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.herd-search,\s*\.herd-search > div\s*\{[^}]*min-width:\s*0/);
  });
});
