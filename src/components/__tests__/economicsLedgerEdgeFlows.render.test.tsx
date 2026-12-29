// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Economics form guards and export failures: non-money text, blank titles,
 * a refused CSV download and closing a form with Escape.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `EconomicsLedgerScreen` (`src/components/EconomicsLedgerScreen.tsx`) validation guards and
 * export failure paths not reached by economicsLedger.render.test.tsx.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { downloadTextFile } from '@utils/webFileActions';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: vi.fn(async () => undefined),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['youth-4h-books', 'youth-ffa-books']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

const TS = '2026-01-15T12:00:00.000Z';

function buildWorkspace() {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: [makeAnimal('a-doe', { name: 'Willow', sex: 'Female', tattoo: 'A-9' })],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
  });
  return { activeData: activeDataFrom(snapshot) as ActiveSpeciesData, settings };
}

function renderEconomics() {
  const { activeData, settings } = buildWorkspace();
  const onSaveLedgerEntry = vi.fn(async () => true);
  const onSaveProcessingLog = vi.fn(async () => true);
  const onSaveYouthProjectBook = vi.fn(async () => true);
  render(
    <EconomicsLedgerScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={vi.fn()}
      onOpenAnimal={vi.fn()}
      onSaveLedgerEntry={onSaveLedgerEntry}
      onDeleteLedgerEntry={vi.fn()}
      onSaveProcessingLog={onSaveProcessingLog}
      onDeleteProcessingLog={vi.fn()}
      onSaveYouthProjectBook={onSaveYouthProjectBook}
      onDeleteYouthProjectBook={vi.fn()}
      onSaveMileageLog={vi.fn(async () => true)}
      onDeleteMileageLog={vi.fn()}
    />
  );
  return { onSaveLedgerEntry, onSaveProcessingLog, onSaveYouthProjectBook };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsLedgerScreen form guards', () => {
  it('rejects non-money ledger amounts before save and closes the editor on Escape', () => {
    const { onSaveLedgerEntry } = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    fireEvent.change(screen.getByLabelText('Title / Description *'), { target: { value: 'Feed' } });
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: 'twelve' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form') as HTMLFormElement);
    expect(screen.getByRole('alert').textContent).toBeTruthy();
    expect(onSaveLedgerEntry).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('rejects a blank processing title and non-money processing costs', async () => {
    const { onSaveProcessingLog } = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));

    fireEvent.change(screen.getByLabelText('Batch or Animal Title *'), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter a batch or animal processing title.'
    );

    fireEvent.change(screen.getByLabelText('Batch or Animal Title *'), { target: { value: 'Pen 1' } });
    fireEvent.change(screen.getByLabelText('Processing Cost (USD)'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));
    expect(screen.getByRole('alert').textContent).toBeTruthy();
    expect(onSaveProcessingLog).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('rejects non-money project values', async () => {
    const { onSaveYouthProjectBook } = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));
    fireEvent.change(screen.getByLabelText('Project Title *'), { target: { value: 'Market Pen' } });
    fireEvent.change(screen.getByLabelText('Starting Inventory Value (USD)'), {
      target: { value: 'lots' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Project Book' }));
    expect(screen.getByRole('alert').textContent).toBeTruthy();
    expect(onSaveYouthProjectBook).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

});

describe('EconomicsLedgerScreen export failures', () => {
  it('surfaces the download error for the ledger CSV and the yields CSV', async () => {
    vi.mocked(downloadTextFile)
      .mockRejectedValueOnce(new Error('Download blocked'))
      .mockRejectedValueOnce(new Error('Yields download blocked'));
    renderEconomics();

    fireEvent.click(screen.getByRole('button', { name: /Export Ledger CSV/ }));
    expect(await screen.findByText('Download blocked')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Export Yields CSV/ }));
    expect(await screen.findByText('Yields download blocked')).toBeTruthy();
  });
});
