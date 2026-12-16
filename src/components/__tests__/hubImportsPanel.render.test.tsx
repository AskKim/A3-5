// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubImportsPanel: the imports section keeps the native merge / replace / SQLite entries, the
 * external importer picker, the paper OCR scanner entry and the dry-run inspector that a picked
 * archive opens.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { describe, expect, it } from 'vitest';
import { button, fileInputs, renderHub } from './support/hubFixture';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';

const inspection: PreRestoreArchiveInspection = {
  fileName: 'pedigree-full-backup-2026-11-28.json',
  sourceFormat: 'json',
  isPhotosOnly: false,
  encrypted: false,
  schemaVersion: 3,
  workspaceName: 'Willow Creek Rabbitry',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  animalCount: 12,
  activeAnimalCount: 10,
  archivedAnimalCount: 2,
  breedingCount: 3,
  taskCount: 4,
  cageCount: 2,
  careLogCount: 30,
  showCount: 1,
  feedBatchCount: 0,
  feedAllocationCount: 0,
  ledgerEntryCount: 0,
  processingLogCount: 0,
  youthProjectBookCount: 0,
  photoCount: 5,
  photoBytes: 250000,
  speciesBreakdown: [{ species: 'Rabbit', animalCount: 12, photoCount: 5, photoBytes: 250000 }],
  duplicateTattooCount: 0,
  parentSexMismatchCount: 0,
  healthIssueCount: 1,
  replaceImpact: { currentAnimalCount: 12, currentActiveAnimalCount: 10, currentArchivedAnimalCount: 2, currentPhotoCount: 5, netAnimalDelta: 0, currentAnimalsNotInIncoming: 0, droppedAnimals: [] },
  mergeImpact: { newAnimalsToAdd: 2, existingAnimalsMatched: 10, newPhotosToAdd: 1, existingPhotosMatched: 4 },
};

// `herdboss` is switched off in the shipped build; these cases exercise the picker entry it adds,
// so it is forced back on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['herdboss']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) || actual.isModuleEnabled(config, id),
  };
});

// Held outside the mock factory so a test can wait on the inspection itself rather than on the
// workspace name it prints.
const inspectMock = vi.hoisted(() => ({ fn: vi.fn() }));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return { ...actual, inspectBackupArchiveOffThread: inspectMock.fn };
});

inspectMock.fn.mockResolvedValue({ inspection });

describe('HubImportsPanel', () => {
  it('keeps the native import entries, including the app’s own roster CSV door', () => {
    renderHub({ section: 'imports' });
    expect(button(/Merge \(\.JSON \/ \.ZIP\)/)).toBeTruthy();
    expect(button(/Restore \/ Replace/)).toBeTruthy();
    expect(button(/Load \.SQLITE File/)).toBeTruthy();
    expect(button(/Import Herd Roster \(\.CSV\)/)).toBeTruthy();
    expect(screen.getByText(/Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other/i)).toBeTruthy();
  });

  it('keeps the external importer picker and the HerdBoss entry', () => {
    const { container } = renderHub({ section: 'imports' });
    expect(container.querySelector('[id$="-platform"]')).toBeTruthy();
    expect(button(/Select HerdBoss \.ZIP File/)).toBeTruthy();
    expect(button(/Download Starter CSV Template/)).toBeTruthy();
  });

  it('opens the dry-run inspector for a picked archive', async () => {
    renderHub({ section: 'imports' });
    inspectMock.fn.mockClear();
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    // The off-thread inspection is the read that produces the summary; the name is read after it.
    await waitFor(() => expect(inspectMock.fn).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getAllByText(/Willow Creek Rabbitry/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/Animals to add|Merge impact|Replace impact/i).length).toBeGreaterThan(0);
  });

  it('lists Shows with its count in the dry-run inspector', async () => {
    renderHub({ section: 'imports' });
    inspectMock.fn.mockClear();
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    const showsTile = Array.from(region.querySelectorAll('div')).find(
      (el) => el.textContent?.trim() === 'Shows'
    )?.parentElement;
    expect(showsTile?.textContent).toMatch(/Shows\s*1\b/);
  });

  it('says No shows in the dry-run inspector when the file holds none', async () => {
    inspectMock.fn.mockResolvedValueOnce({ inspection: { ...inspection, showCount: 0 } });
    renderHub({ section: 'imports' });
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    const region = await screen.findByRole('region', { name: /Pre-Restore Archive Inspector/i });
    const showsTile = Array.from(region.querySelectorAll('div')).find(
      (el) => el.textContent?.trim() === 'Shows'
    )?.parentElement;
    expect(showsTile?.textContent).toMatch(/Shows\s*No shows/);
  });

  it('opens the calendar review beside the native imports, writing nothing', () => {
    renderHub({ section: 'imports' });
    fireEvent.click(button(/Review a Calendar \(\.ICS\) File/));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Import from a calendar file/)).toBeTruthy();
    // No writer was injected, so the dialog offers no apply button at all.
    expect(screen.queryByText(/^Create \d+ pairing/)).toBeNull();
  });

  it('stays out of the way when another section is active', () => {
    const { container } = renderHub({ section: 'backup' });
    expect(container.querySelector('#hub-section-imports')).toBeNull();
  });
});
