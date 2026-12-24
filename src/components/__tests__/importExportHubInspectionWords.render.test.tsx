// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Import / Export hub restore inspection card: the Animals and Record checks tiles must use
 * keeper words and show the same numbers the inspection computes. The old abbreviations
 * arch), dup · and sex · must be gone from that card.
 */
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fileInputs, renderHub } from './support/hubFixture';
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
  duplicateTattooCount: 2,
  parentSexMismatchCount: 3,
  healthIssueCount: 4,
  healthIssueLines: ['Parent sex mismatch(es) (Mochi)', 'Dangling parent link(s) pointing to deleted/missing animals'],
  preBirthDateWarnings: [],
  replaceImpact: {
    currentAnimalCount: 12,
    currentActiveAnimalCount: 10,
    currentArchivedAnimalCount: 2,
    currentPhotoCount: 5,
    netAnimalDelta: 0,
    currentAnimalsNotInIncoming: 0,
    droppedAnimals: [],
  },
  mergeImpact: { newAnimalsToAdd: 2, existingAnimalsMatched: 10, newPhotosToAdd: 1, existingPhotosMatched: 4 },
};

const inspectMock = vi.hoisted(() => ({ fn: vi.fn() }));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    inspectBackupArchiveOffThread: inspectMock.fn,
  };
});

describe('Import / Export hub — restore inspection card words', () => {
  it('uses plain keeper words and the same numbers, with the old abbreviations gone from the card', async () => {
    inspectMock.fn.mockResolvedValue({ inspection });
    renderHub({ section: 'imports' });
    const mergeInput = fileInputs().find(
      (input) => input.accept === '.json,.zip,application/json,application/zip'
    );
    if (!mergeInput) throw new Error('merge backup file input is missing');
    fireEvent.change(mergeInput, {
      target: {
        files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })],
      },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    const text = region.textContent ?? '';

    expect(text).toContain('Animals');
    expect(text).toContain('12 (10 active / 2 archived)');
    expect(text).toContain('Backup check: pedigree-full-backup-2026-11-28.json');
    expect(text).toContain('Add to this app');
    expect(text).toContain('Record checks');
    expect(text).toContain('Species in this backup file');
    expect(text).toContain('What adding will change');
    expect(text).not.toContain('Pre-Restore');
    expect(text).not.toContain('Integrity Checks');
    expect(text).not.toContain('Species Breakdown in Archive');
    expect(text).not.toContain('Merge Impact Summary');
    expect(text).toContain('Duplicate tattoos: 2');
    expect(text).toContain('Parent sex mismatch: 3');
    expect(text).toContain('Health issues: 4');
    expect(text).toContain('Parent sex mismatch(es) (Mochi)');

    const dupAt = text.indexOf('Duplicate tattoos: 2');
    const sexAt = text.indexOf('Parent sex mismatch: 3');
    const healthAt = text.indexOf('Health issues: 4');
    expect(dupAt).toBeGreaterThan(-1);
    expect(sexAt).toBeGreaterThan(dupAt);
    expect(healthAt).toBeGreaterThan(sexAt);

    expect(text).not.toContain('arch)');
    expect(text).not.toContain('dup ·');
    expect(text).not.toContain('sex ·');
    expect(text).not.toContain('health');
    expect(text).not.toContain('Animal Transfer File');
  });

  it('names an Animal Transfer File at the merge door, with what arrives and what is not linked', async () => {
    inspectMock.fn.mockResolvedValue({
      inspection: {
        ...inspection,
        fileName: 'willow-farm-mk-003-transfer-2026-12-21.json',
        animalCount: 1,
        activeAnimalCount: 1,
        archivedAnimalCount: 0,
        transferShape: 'single-animal',
      },
    });
    renderHub({ section: 'imports' });
    const mergeInput = fileInputs().find(
      (input) => input.accept === '.json,.zip,application/json,application/zip'
    );
    if (!mergeInput) throw new Error('merge backup file input is missing');
    fireEvent.change(mergeInput, {
      target: {
        files: [
          new File(['{"schemaVersion":3}'], 'willow-farm-mk-003-transfer-2026-12-21.json', {
            type: 'application/json',
          }),
        ],
      },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    expect(region.textContent ?? '').toContain(
      'Animal Transfer File: one animal with its photos, tasks and care log, not a full backup; parents not in the file are not linked.'
    );
  });

  it('states that the sire and dam are not in the file and the reason is saved in notes', async () => {
    inspectMock.fn.mockResolvedValue({
      inspection: {
        ...inspection,
        fileName: 'willow-farm-mk-003-transfer-2026-12-21.json',
        animalCount: 1,
        activeAnimalCount: 1,
        archivedAnimalCount: 0,
        transferShape: 'single-animal',
      },
    });
    renderHub({ section: 'imports' });
    const mergeInput = fileInputs().find(
      (input) => input.accept === '.json,.zip,application/json,application/zip'
    );
    if (!mergeInput) throw new Error('merge backup file input is missing');
    fireEvent.change(mergeInput, {
      target: {
        files: [
          new File(['{"schemaVersion":3}'], 'willow-farm-mk-003-transfer-2026-12-21.json', {
            type: 'application/json',
          }),
        ],
      },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    expect(region.textContent ?? '').toContain(
      "This animal's sire and dam are not in this file. Both parent links will be removed, and the reason is saved in the animal's notes."
    );
  });
});
