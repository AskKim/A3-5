// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species memo pad flows: the formatting toolbar and its keyboard shortcuts, the debounced autosave
 * and every flush path (Save, blur, back, journal, species switch, unmount), the save/saved status
 * the owner reads, the clear confirmation, and the formatted preview with its checklist toggle.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesMemoScreen } from '../SpeciesMemoScreen';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { formatReadableDate, todayDateIso } from '../../domain/models';

const species = makeSpeciesProfile('Rabbit');

function renderMemo(
  overrides: Partial<React.ComponentProps<typeof SpeciesMemoScreen>> = {}
) {
  const onSaveMemo = vi.fn();
  const onBackToHub = vi.fn();
  const onOpenJournal = vi.fn();
  const onOpenBackupHub = vi.fn();
  const view = render(
    <SpeciesMemoScreen
      speciesProfile={species}
      onSaveMemo={onSaveMemo}
      onBackToHub={onBackToHub}
      onOpenJournal={onOpenJournal}
      onOpenBackupHub={onOpenBackupHub}
      {...overrides}
    />
  );
  return { ...view, onSaveMemo, onBackToHub, onOpenJournal, onOpenBackupHub };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('SpeciesMemoScreen editor', () => {
  it('shows the pad title, character counter and local-storage note', () => {
    renderMemo();
    expect(screen.getByRole('heading', { name: 'Rabbit Memo Pad' })).toBeTruthy();
    expect(document.body.textContent).toMatch(/0 \/ 50,000 chars/);
    expect(screen.getByText('Stored locally on device')).toBeTruthy();
    expect(screen.getByLabelText('Rabbit Memo Pad').getAttribute('maxlength')).toBe('50000');
  });

  it('shows the last-saved date when the profile carries one', () => {
    renderMemo({
      speciesProfile: { ...species, memoText: 'Feed at dusk', memoUpdatedAt: '2026-05-04T10:00:00.000Z' },
    });
    expect(screen.getByText(/^Last saved /)).toBeTruthy();
    expect(screen.getByText(/Last saved /).textContent).toContain(
      formatReadableDate('2026-05-04')
    );
  });

  it('sanitises what is typed and marks the pad unsaved until it is flushed', () => {
    const { onSaveMemo } = renderMemo();
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'Feed\u0007plan' } });
    expect(notes.value).toBe('Feedplan');
    expect(screen.getByRole('button', { name: /Save Memo/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Save Memo/ }));
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Feedplan', { silent: false });
  });

  it('autosaves a quiet draft after the debounce', () => {
    vi.useFakeTimers();
    const { onSaveMemo } = renderMemo();
    fireEvent.change(screen.getByLabelText('Rabbit Memo Pad'), {
      target: { value: 'Pellets at dusk' },
    });
    expect(onSaveMemo).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Pellets at dusk', { silent: true });
  });

  it('formats the selected text from the toolbar and the keyboard', () => {
    renderMemo();
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'Alfalfa' } });
    notes.setSelectionRange(0, 7);
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(notes.value).toBe('**Alfalfa**');

    fireEvent.change(notes, { target: { value: 'Timothy' } });
    notes.setSelectionRange(0, 7);
    fireEvent.keyDown(notes, { key: 'i', ctrlKey: true });
    expect(notes.value).toBe('*Timothy*');

    fireEvent.change(notes, { target: { value: 'Kindling' } });
    notes.setSelectionRange(0, 8);
    fireEvent.keyDown(notes, { key: 'b', metaKey: true });
    expect(notes.value).toBe('**Kindling**');
  });

  it('inserts a heading, a bullet, a checklist line, the date stamp and an emoji', () => {
    renderMemo();
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;

    fireEvent.click(screen.getByRole('button', { name: 'Heading' }));
    expect(notes.value).toContain('## ');
    fireEvent.click(screen.getByRole('button', { name: 'Bullet List' }));
    expect(notes.value).toContain('- ');
    fireEvent.click(screen.getByRole('button', { name: 'Checklist Item' }));
    expect(notes.value).toContain('- [ ] ');
    fireEvent.click(screen.getByRole('button', { name: 'Insert Date' }));
    expect(notes.value).toContain(formatReadableDate(todayDateIso()));

    const emoji = screen.getAllByRole('button', { name: /^Insert .+ emoji$/ })[0];
    const label = emoji.getAttribute('aria-label')?.replace(/^Insert | emoji$/g, '') ?? '';
    const before = notes.value;
    fireEvent.click(emoji);
    expect(notes.value.length).toBeGreaterThan(before.length);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle emoji buttons' }));
    expect(screen.getByRole('button', { name: 'Toggle emoji buttons' }).getAttribute('aria-expanded')).toBe(
      'false'
    );
    expect(screen.queryAllByRole('button', { name: /^Insert .+ emoji$/ }).length).toBe(0);
    expect(label.length).toBeGreaterThan(0);
  });

  it('saves quietly from the keyboard and from blur', () => {
    const { onSaveMemo } = renderMemo();
    const notes = screen.getByLabelText('Rabbit Memo Pad');
    fireEvent.change(notes, { target: { value: 'One' } });
    fireEvent.keyDown(notes, { key: 's', ctrlKey: true });
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'One', { silent: false });

    fireEvent.change(notes, { target: { value: 'Two' } });
    fireEvent.blur(notes);
    expect(onSaveMemo).toHaveBeenLastCalledWith(species.id, 'Two', { silent: true });
  });

  it('keeps a toolbar insert when the blur save of the earlier draft comes back', () => {
    const onSaveMemo = vi.fn();
    const view = render(
      <SpeciesMemoScreen speciesProfile={species} onSaveMemo={onSaveMemo} onBackToHub={vi.fn()} />
    );
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'Line one' } });
    fireEvent.blur(notes);
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Line one', { silent: true });
    fireEvent.click(screen.getByRole('button', { name: 'Insert Rabbit emoji' }));
    expect(notes.value).toBe('Line one🐇');
    // The store echoes the blurred draft back as the persisted memo while the tap's text is still
    // unsaved; the pad must keep the newer draft instead of resetting to the echoed value.
    view.rerender(
      <SpeciesMemoScreen
        speciesProfile={{ ...species, memoText: 'Line one', memoUpdatedAt: '2026-12-22T11:00:00.000Z' }}
        onSaveMemo={onSaveMemo}
        onBackToHub={vi.fn()}
      />
    );
    expect(notes.value).toBe('Line one🐇');
  });

  it('cancels or confirms clearing the pad', () => {
    const { onSaveMemo } = renderMemo({
      speciesProfile: { ...species, memoText: 'Old note' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clear Pad' }));
    expect(screen.getByText(/Clear all entries in the Rabbit Memo Pad\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/Clear all entries in the Rabbit Memo Pad\?/)).toBeNull();
    expect(onSaveMemo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Pad' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear' }));
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, '', { silent: false });
    expect((screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement).value).toBe('');
  });

  it('moves focus to the clear confirmation, closes on Escape, and returns focus to Clear Pad', () => {
    renderMemo({ speciesProfile: { ...species, memoText: 'Old note' } });
    const clear = screen.getByRole('button', { name: 'Clear Pad' });
    clear.focus();
    fireEvent.click(clear);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(cancel, { key: 'Escape' });
    expect(screen.queryByText(/Clear all entries in the Rabbit Memo Pad\?/)).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear Pad' }));
  });
});

describe('SpeciesMemoScreen scope dropdown and All species pad', () => {
  const goat = makeSpeciesProfile('Goat');

  it('lists All species beside the species pads and reports the selected scope', () => {
    const onSelectMemoScope = vi.fn();
    renderMemo({
      speciesProfiles: [species, goat],
      onSelectMemoScope,
    });

    const select = screen.getByLabelText('Memo pad scope') as HTMLSelectElement;
    expect([...select.options].map((option) => option.textContent)).toEqual([
      'Rabbit',
      'Goat',
      'All species',
    ]);

    fireEvent.change(select, { target: { value: '__all-species__' } });
    expect(onSelectMemoScope).toHaveBeenCalledWith('all');

    fireEvent.change(select, { target: { value: 'Goat' } });
    expect(onSelectMemoScope).toHaveBeenCalledWith('Goat');
  });

  it('shows and saves the shared All species pad separately from species pads', () => {
    const onUpdateSettings = vi.fn();
    const { onSaveMemo } = renderMemo({
      speciesProfiles: [species, goat],
      memoScope: 'all',
      allSpeciesMemoText: 'Shared note',
      allSpeciesMemoUpdatedAt: '2026-12-18T09:00:00.000Z',
      onUpdateSettings,
    });

    expect(screen.getByRole('heading', { name: 'All species Memo Pad' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back to All Species' })).toBeTruthy();
    const notes = screen.getByLabelText('All species Memo Pad') as HTMLTextAreaElement;
    expect(notes.value).toBe('Shared note');

    fireEvent.change(notes, { target: { value: 'Shared note plus herd chores' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Memo/ }));

    expect(onUpdateSettings).toHaveBeenCalledWith(
      {
        allSpeciesMemoText: 'Shared note plus herd chores',
        allSpeciesMemoUpdatedAt: expect.any(String),
      },
      { silent: false }
    );
    expect(onSaveMemo).not.toHaveBeenCalled();
  });
});

describe('SpeciesMemoScreen navigation and preview', () => {
  it('flushes a pending draft when going back to the hub or opening the journal', () => {
    const { onSaveMemo, onBackToHub, onOpenJournal } = renderMemo();
    fireEvent.change(screen.getByLabelText('Rabbit Memo Pad'), {
      target: { value: 'Carry me home' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Back to Rabbit Hub' }));
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Carry me home', { silent: true });
    expect(onBackToHub).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Rabbit Memo Pad'), {
      target: { value: 'Journal note' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Personal Journal/ }));
    expect(onSaveMemo).toHaveBeenLastCalledWith(species.id, 'Journal note', { silent: true });
    expect(onOpenJournal).toHaveBeenCalledTimes(1);
  });

  it('flushes a quiet draft on unmount', () => {
    const onSaveMemo = vi.fn();
    const view = render(
      <SpeciesMemoScreen
        speciesProfile={species}
        onSaveMemo={onSaveMemo}
        onBackToHub={vi.fn()}
      />
    );
    fireEvent.change(screen.getByLabelText('Rabbit Memo Pad'), {
      target: { value: 'Unsaved at exit' },
    });
    view.unmount();
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Unsaved at exit', { silent: true });
  });

  it('saves the outgoing species pad when the active species switches', () => {
    const goat = makeSpeciesProfile('Goat');
    const onSaveMemo = vi.fn();
    const view = render(
      <SpeciesMemoScreen speciesProfile={species} onSaveMemo={onSaveMemo} onBackToHub={vi.fn()} />
    );
    fireEvent.change(screen.getByLabelText('Rabbit Memo Pad'), {
      target: { value: 'Rabbit only' },
    });
    view.rerender(
      <SpeciesMemoScreen speciesProfile={goat} onSaveMemo={onSaveMemo} onBackToHub={vi.fn()} />
    );
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Rabbit only', { silent: true });
    expect(screen.getByRole('heading', { name: 'Goat Memo Pad' })).toBeTruthy();
    expect((screen.getByLabelText('Goat Memo Pad') as HTMLTextAreaElement).value).toBe('');
  });

  it('renders headings, bold, italics, bullets and paragraphs in the preview', () => {
    renderMemo({
      speciesProfile: {
        ...species,
        memoText: '## Feed plan\n**Hay** and *pellets*\n- fresh water\nA plain closing line',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Formatted View' }));
    expect(screen.getByRole('heading', { name: 'Feed plan' })).toBeTruthy();
    expect(screen.getByText('Hay').tagName).toBe('STRONG');
    expect(screen.getByText('pellets').tagName).toBe('EM');
    expect(screen.getByText('fresh water')).toBeTruthy();
    expect(screen.getByText('A plain closing line')).toBeTruthy();
  });

  it('ticks a checklist item straight from the preview', () => {
    const { onSaveMemo } = renderMemo({
      speciesProfile: { ...species, memoText: '- [ ] Chase escaped doe' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Formatted View' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mark checklist item done' }));
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, '- [x] Chase escaped doe', { silent: true });

    fireEvent.click(screen.getByRole('button', { name: 'Mark checklist item incomplete' }));
    expect(onSaveMemo).toHaveBeenLastCalledWith(species.id, '- [ ] Chase escaped doe', {
      silent: true,
    });
  });

  it('explains an empty pad in the preview', () => {
    renderMemo();
    fireEvent.click(screen.getByRole('button', { name: 'Formatted View' }));
    expect(
      screen.getByText('Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.')
    ).toBeTruthy();
  });

  it('puts the one-line memo before the short backup note and offers the Import/Export door', () => {
    const { onOpenBackupHub } = renderMemo({
      speciesProfile: { ...species, memoText: 'Feed at dusk' },
    });
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;
    expect(notes.value).toBe('Feed at dusk');
    const aside = document.querySelector('aside');
    expect(aside).toBeTruthy();
    const editorSection = notes.closest('section');
    expect(editorSection).toBeTruthy();
    expect(document.body.textContent).not.toContain('Backups & Portability');
    expect(document.body.textContent).not.toContain('most other pedigree or livestock apps');
    expect(document.body.textContent).not.toContain('per-species scratch pads');
    expect(editorSection!.compareDocumentPosition(aside!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notes.compareDocumentPosition(aside!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const note = aside!.querySelector('p');
    expect(note?.className).not.toMatch(/line-clamp|overflow-hidden/);
    const copy = aside!.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    expect(copy.length).toBeLessThanOrEqual(90);
    expect(copy).toContain('Memo Pad entries are saved on this device.');
    expect(copy).toContain('Keep your own backup copy');
    fireEvent.click(within(aside!).getByRole('button', { name: 'Open Import/Export' }));
    expect(onOpenBackupHub).toHaveBeenCalledTimes(1);
  });
});
