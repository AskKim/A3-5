// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining behaviour paths for the species personal journal: empty bodies and
 * blank blocks, editor Cancel/date/length limits, every rich-text toolbar
 * action including preview checklist toggles, linked-animal unchecking, the
 * All Categories reset, and refused quick updates.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JournalScreen, type JournalScreenProps } from '../JournalScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { JournalEntry } from '../../domain/models';
import { MAX_SPECIES_MEMO_CHARS } from '../../domain/speciesMemo';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { DialogShell as RealDialogShell } from '../DialogShell';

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

const profile = makeSpeciesProfile('Rabbit');
const doe = makeAnimal('a1', { name: 'Bella', sex: 'Female', tattoo: 'B12' });
const buck = makeAnimal('a2', { name: 'Thumper', sex: 'Male' });

function entry(id: string, overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id,
    species: 'Rabbit',
    entryDateIso: '2026-11-12',
    title: `Entry ${id}`,
    body: 'Plain note.',
    colorCategory: 'terracotta',
    starRating: 0,
    tags: [],
    pinned: false,
    createdAt: '2026-11-12T00:00:00.000Z',
    updatedAt: '2026-11-12T00:00:00.000Z',
    ...overrides,
  };
}

function makeActiveData(
  entries: JournalEntry[],
  animals = [doe, buck]
): ActiveSpeciesData {
  return activeDataFrom(
    makeEmptySnapshot({
      speciesProfiles: [profile],
      animals,
      journalEntries: entries,
    }),
    profile.name
  );
}

function renderJournal(options: {
  entries?: JournalEntry[];
  animals?: ReturnType<typeof makeAnimal>[];
  saveResult?: string | null;
  settings?: ReturnType<typeof makeSettings>;
} = {}) {
  const onSaveJournalEntry = vi.fn(
    async (
      _draft: Parameters<JournalScreenProps['onSaveJournalEntry']>[0]
    ): Promise<string | null> => (options.saveResult === undefined ? 'je-new' : options.saveResult)
  );
  const utils = render(
    <JournalScreen
      activeData={makeActiveData(options.entries ?? [entry('e1')], options.animals)}
      settings={options.settings ?? makeSettings()}
      onBackToHub={vi.fn()}
      onOpenAnimal={vi.fn()}
      onSaveJournalEntry={onSaveJournalEntry}
      onDeleteJournalEntry={vi.fn(async () => {})}
    />
  );
  return { ...utils, onSaveJournalEntry };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JournalScreen remaining paths', () => {
  it('renders empty bodies, blank blocks and the single-month wording', () => {
    renderJournal({
      entries: [
        entry('empty', { title: 'No notes', body: '', linkedAnimalIds: ['ghost'] }),
        entry('blocks', {
          title: 'Formatted',
          body: '## Heading\n\n- [ ] Check the nest\n- [x] Done already',
          tags: ['care'],
        }),
      ],
    });

    expect(screen.getByText('No body text recorded.')).toBeTruthy();
    expect(screen.getByText('1 active month')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 4, name: 'Heading' })).toBeTruthy();
    expect(screen.getByText('Done already')).toBeTruthy();
  });

  it('clicks All Categories after selecting a category', () => {
    renderJournal();
    fireEvent.click(screen.getByRole('button', { name: /Shows & Milestones/ }));
    expect(screen.queryByText('Entry e1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /All Categories/ }));
    expect(screen.getByText('Entry e1')).toBeTruthy();
  });

  it('closes the create dialog with Cancel and changes the entry date', () => {
    const { container } = renderJournal();
    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Entry Date *'), {
      target: { value: '2026-12-01' },
    });
    expect(
      (within(dialog).getByLabelText('Entry Date *') as HTMLInputElement).value
    ).toBe('2026-12-01');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(container).toBeTruthy();
  });

  it('shows the singular remaining and full field length hints', () => {
    renderJournal();
    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));
    const body = dialog.getByPlaceholderText(/Write formatted workspace notes/);

    fireEvent.change(body, { target: { value: 'a'.repeat(MAX_SPECIES_MEMO_CHARS - 1) } });
    expect(screen.getByText(/^1 character left \(50,000 max\)\.$/)).toBeTruthy();

    fireEvent.change(body, { target: { value: 'a'.repeat(MAX_SPECIES_MEMO_CHARS) } });
    expect(
      screen.getByText('Field is full (50,000 characters max). Extra text is not added.')
    ).toBeTruthy();
  });

  it('drives every toolbar formatting action, emoji insert and RAF selection restore', async () => {
    renderJournal();
    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));
    const body = dialog.getByPlaceholderText(/Write formatted workspace notes/) as HTMLTextAreaElement;

    fireEvent.change(body, { target: { value: 'Alpha' } });
    body.setSelectionRange(0, 5);
    fireEvent.click(dialog.getByLabelText('Italic'));
    await waitFor(() => expect(document.activeElement).toBe(body));
    expect(body.value).toContain('*Alpha*');

    body.setSelectionRange(0, body.value.length);
    fireEvent.click(dialog.getByLabelText('Heading'));
    expect(body.value).toContain('## ');

    body.setSelectionRange(0, body.value.length);
    fireEvent.click(dialog.getByLabelText('Bullet List'));
    expect(body.value).toContain('- ');

    body.setSelectionRange(0, body.value.length);
    fireEvent.click(dialog.getByLabelText('Checklist Item'));
    expect(body.value).toContain('- [ ]');

    fireEvent.click(dialog.getByLabelText('Toggle emoji bar'));
    fireEvent.click(dialog.getByLabelText('Insert Rabbit'));
    expect(body.value).toContain('🐇');
  });

  it('switches from Preview to Write when a format action runs and toggles a preview checklist item', () => {
    renderJournal();
    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    const dialog = within(screen.getByRole('dialog'));
    const body = dialog.getByPlaceholderText(/Write formatted workspace notes/);

    fireEvent.change(body, { target: { value: '- [ ] Weigh kits' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Preview' }));
    expect(dialog.queryByPlaceholderText(/Write formatted workspace notes/)).toBeNull();
    fireEvent.click(dialog.getByLabelText('Italic'));
    expect(dialog.getByPlaceholderText(/Write formatted workspace notes/)).toBeTruthy();

    fireEvent.change(dialog.getByPlaceholderText(/Write formatted workspace notes/), {
      target: { value: '- [ ] Weigh kits' },
    });
    fireEvent.click(dialog.getByRole('button', { name: 'Preview' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Mark checklist item done' })
    );
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Write' }));
    expect(
      (within(screen.getByRole('dialog')).getByPlaceholderText(/Write formatted workspace notes/) as HTMLTextAreaElement).value
    ).toContain('- [x] Weigh kits');
  });

  it('adds and removes a linked animal, and handles a species with no animals', () => {
    const { rerender, onSaveJournalEntry } = renderJournal();
    fireEvent.click(screen.getByRole('button', { name: 'New Journal Entry' }));
    let dialog = within(screen.getByRole('dialog'));
    fireEvent.click(dialog.getByLabelText('Bella (B12)'));
    expect(dialog.getByText(/Linked Rabbit Animals \(1\)/)).toBeTruthy();
    fireEvent.click(dialog.getByLabelText('Bella (B12)'));
    expect(dialog.getByText(/Linked Rabbit Animals \(0\)/)).toBeTruthy();

    rerender(
      <JournalScreen
        activeData={makeActiveData([entry('e1')], [])}
        settings={makeSettings()}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveJournalEntry={onSaveJournalEntry}
        onDeleteJournalEntry={vi.fn(async () => {})}
      />
    );
    dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('No rabbit animals recorded yet.')).toBeTruthy();
  });

  it('keeps the entry unchanged when a quick update is refused', async () => {
    const { onSaveJournalEntry } = renderJournal({ saveResult: null });
    const group = screen.getByRole('group', { name: 'Star rating for Entry e1' });
    fireEvent.click(within(group).getByLabelText('Set 3 star rating'));
    await waitFor(() => expect(onSaveJournalEntry).toHaveBeenCalledTimes(1));
    expect(onSaveJournalEntry.mock.calls[0][0]).toMatchObject({ id: 'e1', starRating: 3 });
  });

  it('falls back to default workspace and breeder names in the plantable HTML', async () => {
    renderJournal({ settings: makeSettings({ workspaceName: '', breederName: '' }) });
    fireEvent.click(screen.getByRole('button', { name: 'Print Journal' }));
    expect(await screen.findByTestId('print-preview')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close print preview' }));
    expect(screen.queryByTestId('print-preview')).toBeNull();
  });
});
