// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the "On This Day (Past Years)" card shows past-year entries and hides
 * when none match, and that a journal entry can add, view, close and remove a photo without losing
 * its text when photo storage is blocked.
 * PART 2 — FOR AI / DEVELOPERS: Vitest coverage for WO-111 Slice B UI pieces.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JournalOnThisDayCard } from '../journal/JournalOnThisDayCard';
import { JournalScreen, type JournalScreenProps } from '../JournalScreen';
import type { JournalEntry } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { getJournalPhotoStorageKey, loadJournalPhotoAttachment } from '../../domain/journalOnThisDay';
import {
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const profile = makeSpeciesProfile('Rabbit');

function entry(id: string, overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id,
    species: 'Rabbit',
    entryDateIso: '2024-06-15',
    title: `Entry ${id}`,
    body: 'Plain journal note that must stay safe.',
    colorCategory: 'sage',
    starRating: 3,
    tags: [],
    pinned: false,
    createdAt: '2024-06-15T10:00:00.000Z',
    updatedAt: '2024-06-15T10:00:00.000Z',
    ...overrides,
  };
}

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    key: (index) => Array.from(map.keys())[index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function renderJournal(entries: JournalEntry[]) {
  const props: JournalScreenProps = {
    activeData: activeDataFrom(
      makeEmptySnapshot({ speciesProfiles: [profile], animals: [], journalEntries: entries }),
      profile.name
    ),
    settings: makeSettings(),
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveJournalEntry: vi.fn(async () => 'saved'),
    onDeleteJournalEntry: vi.fn(async () => {}),
  };
  return render(<JournalScreen {...props} />);
}

function pastDateForToday(yearsBack: number): string {
  const [year, month, day] = todayDateIso().split('-').map(Number);
  for (let back = yearsBack; back < yearsBack + 8; back += 1) {
    const candidate = new Date(Date.UTC(year - back, month - 1, day));
    if (candidate.getUTCMonth() === month - 1 && candidate.getUTCDate() === day) {
      return candidate.toISOString().slice(0, 10);
    }
  }
  return `${year - yearsBack}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const PHOTO_BYTES = new File(['fake-png-bytes'], 'barn.png', { type: 'image/png' });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WO-111 Slice B journal UI', () => {
  it('shows the On This Day card newest year first and hides it when nothing matches', () => {
    const { rerender } = render(
      <JournalOnThisDayCard
        todayIso="2025-06-15"
        entries={[
          entry('older', { entryDateIso: '2023-06-15', title: 'Older feed shift' }),
          entry('last', { entryDateIso: '2024-06-15', title: 'Last year lambing' }),
          entry('other', { entryDateIso: '2024-06-14', title: 'Day before' }),
        ]}
      />
    );

    expect(screen.getByRole('heading', { name: /On This Day \(Past Years\)/ })).toBeTruthy();
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(['Last year · 2024', '2 years ago · 2023']);
    const items = screen.getAllByText(/Last year lambing|Older feed shift/).map((el) => el.textContent);
    expect(items).toEqual(['Last year lambing', 'Older feed shift']);
    expect(screen.queryByText('Day before')).toBeNull();

    rerender(
      <JournalOnThisDayCard todayIso="2025-06-15" entries={[entry('today', { entryDateIso: '2025-06-15' })]} />
    );
    expect(screen.queryByText('On This Day (Past Years)')).toBeNull();
    rerender(<JournalOnThisDayCard todayIso="2025-06-15" entries={[]} />);
    expect(screen.queryByText('On This Day (Past Years)')).toBeNull();
  });

  it('shows the card above the timeline in JournalScreen and hides it when empty', () => {
    const past = pastDateForToday(1);
    const { unmount } = renderJournal([
      entry('past', { entryDateIso: past, title: 'Past year note', body: 'Old barn note.' }),
      entry('today', { entryDateIso: todayDateIso(), title: 'Today note' }),
    ]);
    expect(screen.getByText('On This Day (Past Years)')).toBeTruthy();
    expect(screen.getAllByText('Past year note').length).toBeGreaterThan(0);
    unmount();

    renderJournal([entry('today', { entryDateIso: todayDateIso(), title: 'Today note' })]);
    expect(screen.queryByText('On This Day (Past Years)')).toBeNull();
  });

  it('adds, views, closes with Escape and removes a photo without touching entry text', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    renderJournal([entry('e1', { title: 'Barn note' })]);

    const input = screen.getByLabelText('Add photo') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [PHOTO_BYTES] } });
    await waitFor(() => expect(screen.getByText('Photo saved with this entry.')).toBeTruthy());
    expect(loadJournalPhotoAttachment('e1')).toMatchObject({ fileName: 'barn.png' });
    expect(screen.getByText('Photo attached: barn.png.')).toBeTruthy();
    expect(screen.getByText('Plain journal note that must stay safe.')).toBeTruthy();

    const viewButton = screen.getByRole('button', { name: 'View photo' });
    viewButton.focus();
    fireEvent.click(viewButton);
    expect(screen.getByRole('dialog', { name: /Photo for Barn note/ })).toBeTruthy();
    expect(screen.getByAltText('Attached photo for Barn note')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(viewButton));

    fireEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(screen.getByText('Photo removed from this entry.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'View photo' })).toBeNull();
    expect(window.localStorage.getItem(getJournalPhotoStorageKey('e1'))).toBeNull();
    expect(screen.getByText('Plain journal note that must stay safe.')).toBeTruthy();
  });

  it('shows a plain notice when photo storage is blocked and keeps the entry text', async () => {
    const blocked: Storage = {
      length: 0,
      clear: () => undefined,
      getItem: () => {
        throw new Error('storage blocked');
      },
      key: () => null,
      removeItem: () => {
        throw new Error('storage blocked');
      },
      setItem: () => {
        throw new Error('storage blocked');
      },
    };
    vi.stubGlobal('localStorage', blocked);
    renderJournal([entry('e1', { title: 'Blocked storage note' })]);

    expect(screen.getByText('Plain journal note that must stay safe.')).toBeTruthy();
    const input = screen.getByLabelText('Add photo') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [PHOTO_BYTES] } });
    await waitFor(() =>
      expect(
        screen.getByText('Photo could not be saved on this device. The entry text is still safe.')
      ).toBeTruthy()
    );
    expect(screen.queryByRole('button', { name: 'View photo' })).toBeNull();
    expect(screen.getByText('Plain journal note that must stay safe.')).toBeTruthy();
  });

  it('refuses a non-image file with a plain notice', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    renderJournal([entry('e1')]);
    const input = screen.getByLabelText('Add photo') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['plain text'], 'notes.txt', { type: 'text/plain' })] },
    });
    await waitFor(() => expect(screen.getByText('Choose an image file to attach.')).toBeTruthy());
    expect(screen.getByText('Plain journal note that must stay safe.')).toBeTruthy();
  });
});
