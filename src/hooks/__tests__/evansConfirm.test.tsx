// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML keeper confirm tests (EVANS-READER-1 part 2 row 3). The mounted store takes the Evans
 * preview through the shared confirm path (`applyPlatformImportPreview`) and the saved herd shows
 * the mapped animals with `SireKey` and `DamKey` linked to real herd ids. The XML is invented.
 */
import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getPlatformImporterById } from '../../domain/importers/registry';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const FAMILY_XML = `<?xml version="1.0" encoding="utf-8"?>
<ExportedData>
<Header><ExportTarget>Creatures</ExportTarget><Species>Rabbit</Species></Header>
<Animals>
<Record><CID>201</CID><Breed>Mini Rex</Breed><Storage_Area>Active_I:Active</Storage_Area><Ear_Num>KIT-1</Ear_Num><Name>KIT ONE</Name><Sex>Buck</Sex><SireKey>202</SireKey><DamKey>203</DamKey></Record>
<Record><CID>202</CID><Breed>Mini Rex</Breed><Storage_Area>Active_I:Active</Storage_Area><Ear_Num>SIRE-1</Ear_Num><Name>SIRE ONE</Name><Sex>Buck</Sex></Record>
<Record><CID>203</CID><Breed>Mini Rex</Breed><Storage_Area>Active_I:Active</Storage_Area><Ear_Num>DAM-1</Ear_Num><Name>DAM ONE</Name><Sex>Doe</Sex></Record>
</Animals>
<Contacts></Contacts><Winnings></Winnings><Litters></Litters><CritterWeights></CritterWeights>
<LitterWeights></LitterWeights><Mileage></Mileage><PictureMap></PictureMap><Wool></Wool>
</ExportedData>`;

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore() {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

function familyPreview() {
  return getPlatformImporterById('evans-xml').parse(
    [{ fileName: 'family.xml', bytes: new TextEncoder().encode(FAMILY_XML) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('Evans XML keeper confirm', () => {
  it('installs the mapped animals and links SireKey and DamKey to herd ids', async () => {
    const preview = familyPreview();
    expect(preview.animals).toHaveLength(3);
    expect(preview.parentLinksResolved).toBe(2);

    const { view, adapter } = await bootStore();
    await act(async () => {
      await view.result.current.applyPlatformImportPreview(preview);
    });

    const animals = view.result.current.snapshot?.animals ?? [];
    expect(animals).toHaveLength(3);
    const kit = animals.find((a) => a.name === 'KIT ONE');
    const sire = animals.find((a) => a.name === 'SIRE ONE');
    const dam = animals.find((a) => a.name === 'DAM ONE');
    expect(kit).toBeDefined();
    expect(sire).toBeDefined();
    expect(dam).toBeDefined();

    // The links point at the herd ids the animals were saved under, not at Evans keys.
    expect(kit?.sireId).toBe(sire?.id);
    expect(kit?.damId).toBe(dam?.id);
    expect(kit?.sireId).not.toBe('202');
    expect(kit?.damId).not.toBe('203');

    // The same ids are in the saved workspace, not only in memory.
    const saved = (await adapter.loadSnapshot())?.animals ?? [];
    expect(saved.map((a) => a.id).sort()).toEqual(animals.map((a) => a.id).sort());
    const savedKit = saved.find((a) => a.name === 'KIT ONE');
    const savedSire = saved.find((a) => a.name === 'SIRE ONE');
    const savedDam = saved.find((a) => a.name === 'DAM ONE');
    expect(savedKit?.sireId).toBe(savedSire?.id);
    expect(savedKit?.damId).toBe(savedDam?.id);
  });

  it('keeps the same herd ids and links when the same file is imported again', async () => {
    const { view } = await bootStore();
    await act(async () => {
      await view.result.current.applyPlatformImportPreview(familyPreview());
    });
    const firstIds = (view.result.current.snapshot?.animals ?? []).map((a) => a.id).sort();

    const secondPreview = getPlatformImporterById('evans-xml').parse(
      [{ fileName: 'family.xml', bytes: new TextEncoder().encode(FAMILY_XML) }],
      view.result.current.snapshot ?? makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    await act(async () => {
      await view.result.current.applyPlatformImportPreview(secondPreview);
    });

    const animals = view.result.current.snapshot?.animals ?? [];
    expect(animals).toHaveLength(3);
    expect(animals.map((a) => a.id).sort()).toEqual(firstIds);
    const kit = animals.find((a) => a.name === 'KIT ONE');
    const sire = animals.find((a) => a.name === 'SIRE ONE');
    const dam = animals.find((a) => a.name === 'DAM ONE');
    expect(kit?.sireId).toBe(sire?.id);
    expect(kit?.damId).toBe(dam?.id);
  });
});
