// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Deep render coverage for the species personal journal. The suite drives
 * the timeline, every filter, the create/edit editor, the quick card actions
 * (star, pin, checklist, delete), and the Markdown/CSV/print exports against a
 * realistic entry set so the wiring — not just the render — is exercised.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from './support/hostUiRender';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { JournalScreen, type JournalScreenProps } from '../JournalScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { JournalEntry } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const downloadTextFile = vi.fn(async (_filename: string, _content: string, _mime: string) => {});

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: (...args: [string, string, string]) => downloadTextFile(...args),
}));

vi.mock('@askkim/pedigree-host/ui', () => ({
  usePedigreeHostUi: () => ({
    DialogShell: RealDialogShell,
    HubPageHeader: ({ title }: any) => title,
    PrintPreviewModal: ({
      title,
      htmlContent,
      onClose,
    }: {
      title: string;
      htmlContent: string;
      filename: string;
      onClose: () => void;
    }) => (
      <div data-testid="print-preview">
        <p>{title}</p>
        <p data-testid="print-html">{htmlContent}</p>
        <button type="button" onClick={onClose}>
          Close print preview
        </button>
      </div>
    ),
    downloadTextFile: async (filename: string, content: string, mimeType: string) => {
      const mod = await import('@utils/webFileActions');
      await mod.downloadTextFile(filename, content, mimeType);
    },
    isAppRouteEnabled: () => true,
  }),
  useOptionalPedigreeHostUi: () => null,
  PedigreeHostUiProvider: ({ children }: any) => children,
}));

import { DialogShell as RealDialogShell } from '../DialogShell';
const profile = makeSpeciesProfile('Rabbit');

const doe = makeAnimal('a1', { name: 'Bella', sex: 'Female', tattoo: 'B12' });
const buck = makeAnimal('a2', { name: 'Thumper', sex: 'Male' });

const journalEntries: JournalEntry[] = [
  {
    id: 'je-1',
    species: 'Rabbit',
    entryDateIso: '2026-11-12',
    title: 'Kindling Night Watch',
    body: '## Night check\n- Nest box lined\n- [ ] Weigh kits at dawn\n- [x] Warm water bottles',
    colorCategory: 'terracotta',
    starRating: 5,
    tags: ['kindling', 'watch'],
    pinned: true,
    linkedAnimalIds: ['a1'],
    createdAt: '2026-11-12T22:10:00.000Z',
    updatedAt: '2026-11-12T22:10:00.000Z',
  },
  {
    id: 'je-2',
    species: 'Rabbit',
    entryDateIso: '2026-10-03',
    title: 'Coat Check',
    body: 'Plain note on coat density.',
    colorCategory: 'amber',
    starRating: 3,
    tags: [],
    pinned: false,
    createdAt: '2026-10-03T09:00:00.000Z',
    updatedAt: '2026-10-03T09:00:00.000Z',
  },
  {
    id: 'je-3',
    species: 'Rabbit',
    entryDateIso: '2026-11-20',
    title: 'Fed the grow-outs',
    body: '- [ ] Weigh the junior litter',
    colorCategory: 'sage',
    starRating: 0,
    tags: ['feeding'],
    pinned: false,
    linkedAnimalIds: ['ghost-animal'],
    createdAt: '2026-11-20T07:30:00.000Z',
    updatedAt: '2026-11-20T07:30:00.000Z',
  },
];

const settings = makeSettings({
  workspaceName: 'Willow Bend Rabbitry',
  breederName: 'Ada Fields',
});

function makeActiveData(withEntries: JournalEntry[] = journalEntries): ActiveSpeciesData {
  return activeDataFrom(
    makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [doe, buck],
      journalEntries: withEntries,
    }),
    profile.name
  );
}

function renderJournal(
  options: {
    entries?: JournalEntry[];
    saveResult?: 'saved' | 'refused';
    withMemo?: boolean;
  } = {}
) {
  const onSaveJournalEntry = vi.fn(
    async (
      _draft: Parameters<JournalScreenProps['onSaveJournalEntry']>[0]
    ): Promise<string | null> => (options.saveResult === 'refused' ? null : 'je-new')
  );
  const onDeleteJournalEntry = vi.fn(async () => {});
  const onBackToHub = vi.fn();
  const onOpenMemo = options.withMemo ? vi.fn() : undefined;
  const onOpenAnimal = vi.fn();

  render(
    <JournalScreen
      activeData={makeActiveData(options.entries)}
      settings={settings}
      onBackToHub={onBackToHub}
      onOpenMemo={onOpenMemo}
      onOpenAnimal={onOpenAnimal}
      onSaveJournalEntry={onSaveJournalEntry}
      onDeleteJournalEntry={onDeleteJournalEntry}
    />
  );

  return { onSaveJournalEntry, onDeleteJournalEntry, onBackToHub, onOpenMemo, onOpenAnimal };
}

function card(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 3, name: title });
  const article = heading.closest('article');
  if (!article) throw new Error(`No article card found for ${title}`);
  return article;
}

beforeEach(() => {
  downloadTextFile.mockClear();
});

afterEach(() => {
  cleanup();
});

describe('JournalScreen', () => {
  it('renders the empty journal with the first-entry call to action', () => {
    renderJournal({ entries: [] });

    expect(screen.getByText(/No rabbit personal journal entries yet/)).toBeTruthy();
    expect(screen.getByText('0 active months')).toBeTruthy();
    expect(screen.getByText('—')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Write First Journal Entry' }));
    expect(screen.getByRole('dialog', { name: /New Rabbit Journal Entry/ })).toBeTruthy();
  });

  it('summarises totals, pins, average rating and five-star highlights', () => {
    renderJournal();

    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('2 active months')).toBeTruthy();
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('2 rated entries')).toBeTruthy();
    expect(screen.getByText('4 ★')).toBeTruthy();
  });

  it('filters by search text, clears it, and follows a tag chip', () => {
    renderJournal();

    const search = screen.getByLabelText('Full-text search journal entries');
    fireEvent.change(search, { target: { value: 'coat' } });
    expect(screen.getByText('Coat Check')).toBeTruthy();
    expect(screen.queryByText('Kindling Night Watch')).toBeNull();

    fireEvent.click(screen.getByLabelText('Clear journal search'));
    expect(screen.getByText('Kindling Night Watch')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '#feeding' }));
    expect(screen.getByText('Fed the grow-outs')).toBeTruthy();
    expect(screen.queryByText('Coat Check')).toBeNull();
  });

  it('applies the category, minimum rating, pinned and month filters', () => {
    renderJournal();

    fireEvent.click(screen.getByRole('button', { name: /Shows & Milestones/ }));
    expect(screen.getByText('Coat Check')).toBeTruthy();
    expect(screen.queryByText('Kindling Night Watch')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Shows & Milestones/ }));

    fireEvent.change(screen.getByLabelText('Minimum star rating filter'), { target: { value: '5' } });
    expect(screen.getByText('Kindling Night Watch')).toBeTruthy();
    expect(screen.queryByText('Coat Check')).toBeNull();

    fireEvent.change(screen.getByLabelText('Minimum star rating filter'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Pinned Only/ }));
    expect(screen.getByText('Kindling Night Watch')).toBeTruthy();
    expect(screen.queryByText('Fed the grow-outs')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Pinned Only/ }));

    fireEvent.change(screen.getByLabelText('Filter by month'), { target: { value: '2026-10' } });
    expect(screen.getByText('Coat Check')).toBeTruthy();
    expect(screen.queryByText('Kindling Night Watch')).toBeNull();
  });

  it('resets every filter from the empty-result panel', () => {
    renderJournal();

    fireEvent.change(screen.getByLabelText('Full-text search journal entries'), {
      target: { value: 'zzz-nothing' },
    });
    expect(screen.getByText('No journal entries matched your search or filter criteria.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset All Filters' }));
    expect(screen.getByText('Kindling Night Watch')).toBeTruthy();
  });

  it('shows the linked animal, the milestone badges and drills into the herd', () => {
    const { onOpenAnimal } = renderJournal();

    const nightWatch = card('Kindling Night Watch');
    expect(within(nightWatch).getAllByText('Pinned').length).toBeGreaterThan(0);
    expect(within(nightWatch).getByText('Breeding & Litters')).toBeTruthy();

    fireEvent.click(within(nightWatch).getByRole('button', { name: 'Bella (B12)' }));
    expect(onOpenAnimal).toHaveBeenCalledWith('a1');
  });

  it('creates an entry with the chosen category, rating, pin, tags and linked animal', async () => {
    const { onSaveJournalEntry } = renderJournal();

    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));

    fireEvent.change(dialog.getByLabelText('Entry Title *'), { target: { value: '  Spring coat review  ' } });
    fireEvent.change(dialog.getByPlaceholderText(/Write formatted workspace notes/), {
      target: { value: '## Coat\n- density improving' },
    });
    fireEvent.change(dialog.getByLabelText('Tags (comma-separated)'), {
      target: { value: 'Coat, spring, Coat' },
    });
    fireEvent.click(dialog.getByLabelText('Bella (B12)'));
    fireEvent.click(dialog.getByRole('button', { name: 'Shows & Milestones' }));
    fireEvent.click(dialog.getByLabelText('Rate 4 stars'));
    fireEvent.click(dialog.getByRole('button', { name: 'Pin' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Create Journal Entry' }));

    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(1));
    expect(onSaveJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        title: 'Spring coat review',
        colorCategory: 'amber',
        starRating: 4,
        tags: ['Coat', 'spring'],
        pinned: true,
        linkedAnimalIds: ['a1'],
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('blocks an empty entry and keeps the editor open when the save is refused', async () => {
    const { onSaveJournalEntry } = renderJournal({ saveResult: 'refused' });

    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const form = screen.getByRole('dialog').querySelector('form');
    if (!form) throw new Error('Journal editor form not found');
    fireEvent.submit(form);

    expect(screen.getByRole('alert').textContent).toContain('Please enter a title or journal note.');
    expect(onSaveJournalEntry).not.toHaveBeenCalled();

    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('Entry Title *'), { target: { value: 'Draft note' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Create Journal Entry' }));

    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
  });

  it('edits an existing entry and saves it with its id', async () => {
    const { onSaveJournalEntry } = renderJournal();

    fireEvent.click(within(card('Coat Check')).getByRole('button', { name: 'Edit' }));
    const dialog = within(screen.getByRole('dialog'));
    expect((dialog.getByLabelText('Entry Title *') as HTMLInputElement).value).toBe('Coat Check');
    expect((dialog.getByLabelText('Entry Date *') as HTMLInputElement).value).toBe('2026-10-03');

    fireEvent.change(dialog.getByLabelText('Entry Title *'), { target: { value: 'Coat Check (revised)' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Save Journal Entry' }));

    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(1));
    expect(onSaveJournalEntry.mock.calls[0][0]).toMatchObject({
      id: 'je-2',
      title: 'Coat Check (revised)',
    });
  });

  it('formats the body from the toolbar and round-trips write and preview modes', () => {
    renderJournal();

    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));
    const body = dialog.getByPlaceholderText(/Write formatted workspace notes/) as HTMLTextAreaElement;

    fireEvent.change(body, { target: { value: 'Show prep' } });
    body.setSelectionRange(0, 9);
    fireEvent.click(dialog.getByLabelText('Bold'));
    expect(body.value).toContain('**');
    expect(body.value).toContain('Show prep');

    fireEvent.click(dialog.getByLabelText('Toggle emoji bar'));
    fireEvent.click(dialog.getAllByLabelText(/^Insert /)[0]);

    fireEvent.click(dialog.getByRole('button', { name: 'Preview' }));
    expect(dialog.queryByPlaceholderText(/Write formatted workspace notes/)).toBeNull();
    fireEvent.click(dialog.getByRole('button', { name: 'Write' }));
    expect(dialog.getByPlaceholderText(/Write formatted workspace notes/)).toBeTruthy();
  });

  it('disables Preview until the entry has text, and says why', () => {
    renderJournal();

    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));
    const emptyPreview = dialog.getByRole('button', { name: 'Preview' }) as HTMLButtonElement;
    expect(emptyPreview.disabled).toBe(true);
    expect(emptyPreview.title).toBe('Write something first — there is nothing to preview.');

    fireEvent.change(dialog.getByPlaceholderText(/Write formatted workspace notes/), {
      target: { value: 'Show prep' },
    });
    expect((dialog.getByRole('button', { name: 'Preview' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('updates stars, pins, checklist items and deletes from the timeline card', async () => {
    const { onSaveJournalEntry, onDeleteJournalEntry } = renderJournal();

    const nightWatch = card('Kindling Night Watch');
    fireEvent.click(within(nightWatch).getByLabelText('Set 2 star rating'));
    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(1));
    expect(onSaveJournalEntry.mock.calls[0][0]).toMatchObject({ id: 'je-1', starRating: 2 });

    fireEvent.click(within(nightWatch).getByLabelText('Unpin entry'));
    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(2));
    expect(onSaveJournalEntry.mock.calls[1][0]).toMatchObject({ id: 'je-1', pinned: false });

    fireEvent.click(within(nightWatch).getByLabelText('Mark checklist item done'));
    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(3));
    expect(String(onSaveJournalEntry.mock.calls[2][0].body)).toContain('- [x] Weigh kits at dawn');

    const coat = card('Coat Check');
    fireEvent.click(within(coat).getByLabelText('Delete Coat Check'));
    expect(within(coat).getByRole('alert').textContent).toContain(
      'Delete the journal entry “Coat Check”? Only this entry is removed. This cannot be undone.'
    );
    fireEvent.click(within(coat).getByRole('button', { name: 'Keep' }));
    expect(within(coat).getByLabelText('Delete Coat Check')).toBeTruthy();

    fireEvent.click(within(coat).getByLabelText('Delete Coat Check'));
    fireEvent.click(within(coat).getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteJournalEntry).toHaveBeenCalledWith('je-2'));
  });

  it('exports the filtered journal as Markdown and CSV', async () => {
    renderJournal();

    fireEvent.click(screen.getByRole('button', { name: 'Markdown' }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));
    expect(downloadTextFile.mock.calls[0][0]).toMatch(/^rabbit-journal-\d{4}-\d{2}-\d{2}\.md$/);
    expect(downloadTextFile.mock.calls[0][1]).toContain('Kindling Night Watch');
    expect(downloadTextFile.mock.calls[0][2]).toContain('text/markdown');

    fireEvent.click(screen.getByRole('button', { name: 'CSV' }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(2));
    expect(downloadTextFile.mock.calls[1][0]).toMatch(/^rabbit-journal-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(downloadTextFile.mock.calls[1][1]).toContain('Coat Check');
  });

  it('opens the printable journal book for the filtered entries', async () => {
    renderJournal();

    fireEvent.click(screen.getByRole('button', { name: 'Print Journal' }));
    expect(await screen.findByTestId('print-preview')).toBeTruthy();
    expect(screen.getByText('Rabbit Personal Journal (3 entries)')).toBeTruthy();
    expect(screen.getByTestId('print-html').textContent).toContain('Kindling Night Watch');

    fireEvent.click(screen.getByRole('button', { name: 'Close print preview' }));
    expect(screen.queryByTestId('print-preview')).toBeNull();
  });

  it('navigates back to the hub and opens the scratch memo pad', () => {
    const { onBackToHub, onOpenMemo } = renderJournal({ withMemo: true });

    fireEvent.click(screen.getByRole('button', { name: 'Open Scratch Memo Pad' }));
    expect(onOpenMemo).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Back to Rabbit Hub/ }));
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });
});
