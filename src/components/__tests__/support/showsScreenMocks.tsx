/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Fixture builders and light contract mocks for the Shows screen render suite. The screen,
 * editor, result rows, packing list and document toolbar stay real; heavy modules that no
 * assertion reads are replaced by light contracts of the same shape.
 */
import { useEffect, type ReactNode } from 'react';
import type { CareLog, ShowAnimalResult, ShowEvent } from '../../../domain/models';
import { todayDateIso } from '../../../domain/models';
import { makeCompactSampleSnapshot } from '../../../domain/__tests__/testFixtures';
import { activeDataFrom } from '../activeSpeciesDataFixture';

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const baseData = activeDataFrom(snapshot, species.name);
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

export type HerdAnimal = ReturnType<typeof activeDataFrom>['animals'][number];

export { baseData, snapshot, species, timestamps };

export function animalFixture(id: string, name: string): HerdAnimal {
  return {
    ...baseData.animals[0],
    id,
    name,
    cageLocation: '',
    tattoo: id.toUpperCase(),
    status: 'Active',
    archived: false,
    offloadedColdKey: undefined,
  };
}

export function showFixture(
  overrides: Partial<ShowEvent> & Pick<ShowEvent, 'id' | 'name'>
): ShowEvent {
  return {
    species: species.name,
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-12-05',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    ...timestamps,
    ...overrides,
  };
}

export function resultFixture(
  animalId: string,
  overrides?: Partial<ShowAnimalResult>
): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeName: '',
    judgeNotes: '',
    legsEarned: 0,
    legCertificateNumber: '',
    eLegAttachments: [],
    ...overrides,
  };
}

export function withdrawLog(animalId: string): CareLog {
  return {
    id: `care-withdrawal-${animalId}`,
    species: species.name,
    animalId,
    dateIso: todayDateIso(),
    type: 'Health / Vet',
    title: 'Antibiotic course',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Baytril',
    withdrawalDays: 30,
    notes: '',
    ...timestamps,
  };
}

export function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

/** Light preview modal shell: keeps the title, toolbar, close door and Escape layering. */
function PrintPreviewModal(props: {
  title?: string;
  extraToolbarContent?: ReactNode;
  onClose?: () => void;
}) {
  const { title, extraToolbarContent, onClose } = props;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onClose?.();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);
  return (
    <div role="dialog" aria-label={title || 'Print preview'} className="print-preview-dialog">
      <div className="print-preview-panel">
        <h1>{title}</h1>
        <button type="button" aria-label="Close preview" onClick={() => onClose?.()}>
          Close preview
        </button>
        {extraToolbarContent}
      </div>
    </div>
  );
}

export function previewModal() {
  return { PrintPreviewModal };
}

/** Light image optimizer port with the same injectable slot and failure sentence. */
export function imageOptimizer() {
  const defaultPort = {
    optimizeImageFile: async () => {
      throw new Error('No browser image optimizer in this test');
    },
    optimizeStagedImporterPhotos: async () => ({ results: [], errors: [] }),
  };
  let activePort = defaultPort;
  return {
    browserImageOptimizerPort: defaultPort,
    getImageOptimizerPort: () => activePort,
    setImageOptimizerPort: (next: typeof defaultPort) => {
      const previous = activePort;
      activePort = next;
      return previous;
    },
    resetImageOptimizerPort: () => {
      activePort = defaultPort;
    },
    detectCurrentDeviceTierForPhotos: () => 3,
    PHOTO_OFF_DEVICE_SENTENCE:
      'Photos are off on this device because it has very little memory, and photos can make the app slow or close.',
    PHOTO_PREPARE_FAILED_SENTENCE:
      'Photo could not be prepared on this browser. Try a smaller JPG/PNG.',
    photoOffNoticeForAssessment: () => null,
    validatePhotoFiles: (files: File[]) => ({ files, error: null }),
    optimizePhotoFiles: async (files: File[]) => ({
      optimized: files,
      results: [],
      errors: [],
      failures: [],
    }),
  };
}

/** Light carrier-genetics helpers for backup parsing; no assertion reads carrier lists. */
export function carrierGenetics() {
  return {
    reconcileCarrierTraitLists: (
      suspected: string[] = [],
      confirmed: string[] = [],
      cleared: string[] = []
    ) => ({
      suspectedCarrierOf: [...new Set(suspected.filter(Boolean))],
      confirmedCarrierOf: [...new Set(confirmed.filter(Boolean))],
      clearedCarrierOf: [...new Set(cleared.filter(Boolean))],
    }),
  };
}

/** Light genotype helpers for backup parsing; no assertion reads genotype rows. */
export function geneticsEngine() {
  return {
    parseGenotypeString: (raw: string) => {
      const text = (raw || '').trim();
      if (!text) return [];
      return text
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({
          locus: token[0] || '_',
          allele1: token[1] || '_',
          allele2: token[2] || '_',
        }));
    },
    formatGenotypeArray: (pairs: Array<{ allele1?: string; allele2?: string }> = []) =>
      pairs
        .filter((p) => p.allele1 || p.allele2)
        .map((p) => `${p.allele1 || '_'}${p.allele2 || '_'}`)
        .join(' '),
    getGeneticsSpecForSpecies: () => null,
  };
}
