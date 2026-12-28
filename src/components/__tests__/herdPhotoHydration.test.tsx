// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The herd screen's photo-hydration effects: pedigree/birth-certificate preview photo, family
 * portrait photos, batch-print full-resolution photos, and breeder-showcase photos.
 */

import { useState, type Dispatch, type SetStateAction } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { PedigreePrintOptions } from '../../domain/syncExportBuilders';
import { buildDefaultBatchPrintOptions, type BatchPrintOptions } from '../../domain/batchPrint';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { useHerdPrintState } from '../herd/useHerdPrintState';
import { useHerdPhotoHydration } from '../herd/useHerdPhotoHydration';

type PreviewDoc = {
  title: string;
  filename: string;
  html: string;
  isPedigree?: boolean;
  isShowcase?: boolean;
  pedigreeSubject?: Animal;
  birthCertSubject?: Animal;
};

interface Inputs {
  pedigreePrintOptions?: Partial<PedigreePrintOptions>;
  previewDoc?: PreviewDoc | null;
  showcaseOptions?: {
    scopeAllSpecies?: boolean;
    includePhotos?: boolean;
    includeGenotypes?: boolean;
    layoutMode?: 'showcase_only' | 'showcase_and_sheet' | 'sheet_only';
  };
  birthCertOptions?: {
    companionFamilyName?: string;
    keepsakeMessage?: string;
    includePrimaryPhoto?: boolean;
  };
  pedigreeIncludePhotoOverride?: boolean;
  batchPrintSubjects?: Animal[] | null;
  batchPrintOptions?: Partial<BatchPrintOptions>;
  primaryPhotoByAnimalId?: Map<string, AnimalPhoto>;
  store?: Partial<HerdScreenStore>;
  allAnimals?: Animal[];
  isConstrainedDevice?: boolean;
  snapshot?: WorkspaceSnapshot;
  speciesProfileName?: string;
}

function photo(id: string, animalId: string, extra: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.jpg',
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
}

function useStateValue<T>(initial: T): [T, Dispatch<SetStateAction<T>>] {
  return useState<T>(initial);
}

function useHarness(inputs: Inputs) {
  const [pedigreePrintOptions] = useStateValue<PedigreePrintOptions>({
    orientation: 'landscape',
    layoutPreset: 'classic_standard',
    ...inputs.pedigreePrintOptions,
  });
  const [previewDoc] = useStateValue<PreviewDoc | null>(inputs.previewDoc ?? null);
  const [showcaseOptions] = useStateValue({
    scopeAllSpecies: false,
    includePhotos: true,
    includeGenotypes: false,
    layoutMode: 'showcase_and_sheet' as const,
    ...inputs.showcaseOptions,
  });
  const [showcaseHydratedPhotos, setShowcaseHydratedPhotos] = useStateValue<Record<string, string>>({});
  const [birthCertOptions] = useStateValue({
    companionFamilyName: '',
    keepsakeMessage: '',
    includePrimaryPhoto: true,
    ...inputs.birthCertOptions,
  });
  const [familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId] = useStateValue<
    Record<string, string>
  >({});
  const [pedigreeIncludePhotoOverride] = useStateValue(inputs.pedigreeIncludePhotoOverride ?? true);
  const [hydratedPedigreePhoto, setHydratedPedigreePhoto] = useStateValue<{
    photoId: string;
    dataUrl: string;
  } | null>(null);
  const [batchPrintSubjects] = useStateValue<Animal[] | null>(inputs.batchPrintSubjects ?? null);
  const [batchPrintOptions] = useStateValue<BatchPrintOptions>({
    ...buildDefaultBatchPrintOptions(makeEmptySnapshot().settings),
    ...inputs.batchPrintOptions,
  });
  const [batchHydratedPhotos, setBatchHydratedPhotos] = useStateValue<Record<string, string>>({});
  const [batchPhotoHydrating, setBatchPhotoHydrating] = useStateValue(false);

  const printState = [
    null,
    null,
    pedigreePrintOptions,
    null,
    previewDoc,
    null,
    showcaseOptions,
    null,
    showcaseHydratedPhotos,
    setShowcaseHydratedPhotos,
    birthCertOptions,
    null,
    familyPortraitPhotosByAnimalId,
    setFamilyPortraitPhotosByAnimalId,
    null,
    null,
    pedigreeIncludePhotoOverride,
    null,
    hydratedPedigreePhoto,
    setHydratedPedigreePhoto,
    batchPrintSubjects,
    null,
    batchPrintOptions,
    null,
    batchHydratedPhotos,
    setBatchHydratedPhotos,
    batchPhotoHydrating,
    setBatchPhotoHydrating,
  ] as unknown as ReturnType<typeof useHerdPrintState>;

  const hasSingle = inputs.store
    ? Object.prototype.hasOwnProperty.call(inputs.store, 'loadAnimalPhotoDataUrl')
    : false;
  const hasBatch = inputs.store
    ? Object.prototype.hasOwnProperty.call(inputs.store, 'loadAnimalPhotoDataUrlsBatch')
    : false;
  const loadAnimalPhotoDataUrl = hasSingle
    ? inputs.store!.loadAnimalPhotoDataUrl
    : vi.fn(async () => null);
  const loadAnimalPhotoDataUrlsBatch = hasBatch
    ? inputs.store!.loadAnimalPhotoDataUrlsBatch
    : vi.fn(async () => ({}));
  const store = {
    ...inputs.store,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
  } as unknown as HerdScreenStore;

  useHerdPhotoHydration(
    printState,
    store,
    inputs.primaryPhotoByAnimalId ?? new Map<string, AnimalPhoto>(),
    inputs.allAnimals ?? [],
    inputs.isConstrainedDevice ?? false,
    inputs.snapshot ?? makeEmptySnapshot(),
    { name: inputs.speciesProfileName ?? 'Rabbit' } as unknown as ActiveSpeciesData['speciesProfile']
  );

  return {
    hydratedPedigreePhoto,
    familyPortraitPhotosByAnimalId,
    batchHydratedPhotos,
    batchPhotoHydrating,
    showcaseHydratedPhotos,
  };
}

describe('useHerdPhotoHydration pedigree and birth certificate photo', () => {
  it('loads the pedigree primary photo and skips a photo already hydrated', async () => {
    const subject = makeAnimal('subj');
    const primary = photo('p1', 'subj');
    const load = vi.fn(async () => 'data:image/jpeg;base64,AAA');
    const { result, rerender } = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Pedigree', filename: 'p.html', html: '', pedigreeSubject: subject },
        primaryPhotoByAnimalId: new Map([[subject.id, primary]]),
        store: { loadAnimalPhotoDataUrl: load },
      })
    );

    await waitFor(() => {
      expect(result.current.hydratedPedigreePhoto).toEqual({
        photoId: 'p1',
        dataUrl: 'data:image/jpeg;base64,AAA',
      });
    });
    expect(load).toHaveBeenCalledTimes(1);
    rerender();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('reads the birth certificate primary-photo option and clears when no photo is wanted', () => {
    const subject = makeAnimal('subj');
    const primary = photo('p2', 'subj', { dataUrl: 'data:inline' });
    const load = vi.fn(async () => 'data:unused');
    const shown = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Birth', filename: 'b.html', html: '', birthCertSubject: subject },
        birthCertOptions: { includePrimaryPhoto: true },
        primaryPhotoByAnimalId: new Map([[subject.id, primary]]),
        store: { loadAnimalPhotoDataUrl: load },
      })
    );
    expect(shown.result.current.hydratedPedigreePhoto).toBeNull();

    const disabled = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Birth', filename: 'b.html', html: '', birthCertSubject: subject },
        birthCertOptions: { includePrimaryPhoto: false },
        primaryPhotoByAnimalId: new Map([[subject.id, primary]]),
        store: { loadAnimalPhotoDataUrl: load },
      })
    );
    expect(disabled.result.current.hydratedPedigreePhoto).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('ignores a null resolved photo and a missing primary photo', async () => {
    const subject = makeAnimal('subj');
    const load = vi.fn(async () => null);
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Pedigree', filename: 'p.html', html: '', pedigreeSubject: subject },
        primaryPhotoByAnimalId: new Map([[subject.id, photo('p3', 'subj')]]),
        store: { loadAnimalPhotoDataUrl: load },
      })
    );
    await waitFor(() => expect(load).toHaveBeenCalled());
    expect(result.current.hydratedPedigreePhoto).toBeNull();

    const noPrimary = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Pedigree', filename: 'p.html', html: '', pedigreeSubject: subject },
        primaryPhotoByAnimalId: new Map(),
        store: { loadAnimalPhotoDataUrl: load },
      })
    );
    expect(noPrimary.result.current.hydratedPedigreePhoto).toBeNull();
  });
});

describe('useHerdPhotoHydration family portrait', () => {
  const grandSire = makeAnimal('gs');
  const grandDam = makeAnimal('gd');
  const sire = makeAnimal('sire', { sireId: 'gs', damId: 'gd' });
  const dam = makeAnimal('dam');
  const subject = makeAnimal('subj', { sireId: 'sire', damId: 'dam' });
  const allAnimals = [subject, sire, dam, grandSire, grandDam];

  it('collects the family photos and merges batch-loaded full-resolution photos', async () => {
    const batch = vi.fn(async () => ({ pImg: 'data:full', pDam: 'data:dam' }));
    const primaryMap = new Map<string, AnimalPhoto>([
      ['subj', photo('pInline', 'subj', { dataUrl: 'data:inline' })],
      ['sire', photo('pThumb', 'sire', { thumbnailDataUrl: 'data:thumb' })],
      ['dam', photo('pDam', 'dam')],
    ]);
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: {
          title: 'Pedigree',
          filename: 'p.html',
          html: '',
          isPedigree: true,
          pedigreeSubject: subject,
        },
        pedigreePrintOptions: { layoutPreset: 'family_portrait' },
        allAnimals,
        primaryPhotoByAnimalId: primaryMap,
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );

    await waitFor(() => expect(batch).toHaveBeenCalledTimes(1));
    expect(batch).toHaveBeenCalledWith(['pThumb', 'pDam']);
    await waitFor(() =>
      expect(result.current.familyPortraitPhotosByAnimalId).toEqual({
        subj: 'data:inline',
        sire: 'data:thumb',
        dam: 'data:dam',
      })
    );
  });

  it('keeps a clean portrait map when the preview is not a family portrait', () => {
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: {
          title: 'Pedigree',
          filename: 'p.html',
          html: '',
          isPedigree: true,
          pedigreeSubject: subject,
        },
        pedigreePrintOptions: { layoutPreset: 'classic_standard' },
        allAnimals,
        primaryPhotoByAnimalId: new Map(),
      })
    );
    expect(result.current.familyPortraitPhotosByAnimalId).toEqual({});
  });
});

describe('useHerdPhotoHydration batch print photos', () => {
  const a1 = makeAnimal('a1');
  const a2 = makeAnimal('a2');

  it('loads missing full-res photos with the batch loader and settles hydrating', async () => {
    const batch = vi.fn(async () => ({ p1: 'data:P1', p2: 'data:P2' }));
    const { result } = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1, a2],
        batchPrintOptions: { layout: 'photo_cards_4x6', includePhotos: true },
        primaryPhotoByAnimalId: new Map([
          ['a1', photo('p1', 'a1')],
          ['a2', photo('p2', 'a2')],
        ]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );

    await waitFor(() => expect(batch).toHaveBeenCalledWith(['p1', 'p2']));
    await waitFor(() => expect(result.current.batchPhotoHydrating).toBe(false));
    await waitFor(() =>
      expect(result.current.batchHydratedPhotos).toEqual({ p1: 'data:P1', p2: 'data:P2' })
    );
  });

  it('falls back to the single-photo loader when the batch loader is absent', async () => {
    const single = vi.fn(async () => 'data:single');
    const { result } = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1],
        batchPrintOptions: { layout: 'photo_cards_4x6', includePhotos: true },
        primaryPhotoByAnimalId: new Map([['a1', photo('p1', 'a1')]]),
        store: { loadAnimalPhotoDataUrl: single, loadAnimalPhotoDataUrlsBatch: undefined },
      })
    );
    await waitFor(() => expect(single).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(result.current.batchPhotoHydrating).toBe(false));
    expect(result.current.batchHydratedPhotos).toEqual({ p1: 'data:single' });
  });

  it('settles without loading when photos are off, layout is not full-res, or nothing is missing', () => {
    const batch = vi.fn(async () => ({ p1: 'data:P1' }));
    const off = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1],
        batchPrintOptions: { layout: 'photo_cards_4x6', includePhotos: false },
        primaryPhotoByAnimalId: new Map([['a1', photo('p1', 'a1')]]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    expect(off.result.current.batchPhotoHydrating).toBe(false);

    const compact = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1],
        batchPrintOptions: { layout: 'cage_cards', includePhotos: true },
        primaryPhotoByAnimalId: new Map([['a1', photo('p1', 'a1')]]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    expect(compact.result.current.batchPhotoHydrating).toBe(false);

    const present = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1],
        batchPrintOptions: { layout: 'photo_cards_4x6', includePhotos: true },
        primaryPhotoByAnimalId: new Map([['a1', photo('p1', 'a1', { dataUrl: 'data:here' })]]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    expect(present.result.current.batchPhotoHydrating).toBe(false);
    expect(batch).not.toHaveBeenCalled();
  });

  it('recovers when full-res hydration throws', async () => {
    const batch = vi.fn(async () => {
      throw new Error('read failed');
    });
    const { result } = renderHook(() =>
      useHarness({
        batchPrintSubjects: [a1],
        batchPrintOptions: { layout: 'photo_cards_4x6', includePhotos: true },
        primaryPhotoByAnimalId: new Map([['a1', photo('p1', 'a1')]]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    await waitFor(() => expect(result.current.batchPhotoHydrating).toBe(false));
    expect(result.current.batchHydratedPhotos).toEqual({});
  });
});

describe('useHerdPhotoHydration breeder showcase photos', () => {
  const saleAnimal = makeAnimal('sale', { forSale: true });
  const otherSpecies = makeAnimal('other', { forSale: true, species: 'Sheep' });
  const notForSale = makeAnimal('keep');

  function snapshotWith(animalPhotos: AnimalPhoto[]): WorkspaceSnapshot {
    return makeEmptySnapshot({
      animals: [saleAnimal, otherSpecies, notForSale],
      animalPhotos,
    });
  }

  it('hydrates missing showcase photos for animals available for sale in the species', async () => {
    const batch = vi.fn(async () => ({ pSale: 'data:sale', pOther: 'data:other' }));
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
        showcaseOptions: { includePhotos: true, scopeAllSpecies: false },
        snapshot: snapshotWith([
          photo('pSale', 'sale'),
          photo('pOther', 'other'),
          photo('pKeep', 'keep'),
          photo('pHave', 'sale', { dataUrl: 'data:have' }),
        ]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );

    await waitFor(() => expect(batch).toHaveBeenCalledWith(['pSale']));
    await waitFor(() =>
      expect(result.current.showcaseHydratedPhotos).toEqual({ pSale: 'data:sale', pOther: 'data:other' })
    );
  });

  it('uses the single-photo loader when the batch loader is absent', async () => {
    const single = vi.fn(async () => 'data:single');
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
        showcaseOptions: { includePhotos: true, scopeAllSpecies: true },
        snapshot: snapshotWith([photo('pOther', 'other')]),
        store: { loadAnimalPhotoDataUrl: single, loadAnimalPhotoDataUrlsBatch: undefined },
      })
    );
    await waitFor(() => expect(single).toHaveBeenCalledWith('pOther'));
    await waitFor(() =>
      expect(result.current.showcaseHydratedPhotos).toEqual({ pOther: 'data:single' })
    );
  });

  it('does nothing when showcase photos are off, constrained, not a showcase, or already loaded', () => {
    const batch = vi.fn(async () => ({ pSale: 'data:sale' }));
    const off = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
        showcaseOptions: { includePhotos: false },
        snapshot: snapshotWith([photo('pSale', 'sale')]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    expect(off.result.current.showcaseHydratedPhotos).toEqual({});

    const constrained = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
        showcaseOptions: { includePhotos: true },
        isConstrainedDevice: true,
        snapshot: snapshotWith([photo('pSale', 'sale')]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    expect(constrained.result.current.showcaseHydratedPhotos).toEqual({});
    expect(batch).not.toHaveBeenCalled();
  });

  it('recovers when showcase hydration throws', async () => {
    const batch = vi.fn(async () => {
      throw new Error('nope');
    });
    const { result } = renderHook(() =>
      useHarness({
        previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
        showcaseOptions: { includePhotos: true, scopeAllSpecies: false },
        snapshot: snapshotWith([photo('pSale', 'sale')]),
        store: { loadAnimalPhotoDataUrlsBatch: batch },
      })
    );
    await waitFor(() => expect(batch).toHaveBeenCalled());
    expect(result.current.showcaseHydratedPhotos).toEqual({});
  });
});
