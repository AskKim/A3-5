// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Render tests for the Admin Quick Add button on the Add Rabbit form. They
 * check that only admins see the button, that count presets and custom numbers drive how many
 * rabbits save, that each press uses a fresh seed, that the no-pack fallback says so plainly, and
 * that Clear removes only generated rows while a real keeper animal stays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `AdminQuickAddButton` in jsdom. The admin module is switched on with the sandbox override.
 * The photo pack loads through the real app port with `fetch` stubbed to fail, so the no-pack path
 * runs for real. The storage adapter is mocked to record Clear's delete calls.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  QUICK_ADD_TAG,
  type QuickAddPhotoPack,
} from '../../domain/adminQuickAdd';
import type { Animal, AnimalPhoto, CareLog, WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { AdminQuickAddButton } from '../AdminQuickAddButton';
import {
  clearSandboxModuleOverrides,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { cacheQuickAddPhotoPack } from '../../app/ports/adminQuickAdd';

const adapterMock = vi.hoisted(() => ({
  adapter: null as null | {
    deleteAnimalsBatch: ReturnType<typeof vi.fn>;
    deleteAnimalPhotosBatch: ReturnType<typeof vi.fn>;
    deleteCareLog: ReturnType<typeof vi.fn>;
    deleteAnimalPhoto: ReturnType<typeof vi.fn>;
  },
}));

vi.mock('../../app/ports/storageStress', () => ({
  getStorageStressAdapter: () => adapterMock.adapter,
}));

const PROFILE = makeSpeciesProfile('Rabbit');

function makeFakeAdapter() {
  const adapter = {
    deleteAnimalsBatch: vi.fn(async (_ids: string[]) => undefined),
    deleteAnimalPhotosBatch: vi.fn(async (_ids: string[]) => undefined),
    deleteCareLog: vi.fn(async (_id: string) => undefined),
    deleteAnimalPhoto: vi.fn(async (_id: string) => undefined),
  };
  adapterMock.adapter = adapter;
  return adapter;
}

function photo(id: string, animalId: string, caption: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption,
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 900,
    thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
    dataUrl: 'data:image/jpeg;base64,AAAA',
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
  };
}

function careLog(id: string, animalId: string, notes: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso: '2026-12-18',
    type: 'Journal Note',
    title: 'Note',
    weightGrams: 0,
    showLegEarned: false,
    notes,
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
  };
}

interface DraftLike {
  id?: string;
  notes?: string;
}

interface PhotoLike {
  dataUrl: string;
  caption?: string;
}

function mockSave() {
  return vi.fn(async (draft: DraftLike, _photos?: PhotoLike[]) => draft.id ?? 'saved');
}

function baseProps(overrides: Partial<Parameters<typeof AdminQuickAddButton>[0]> = {}) {
  return {
    profile: PROFILE,
    animals: [makeAnimal('keeper-1', { sex: 'Female', name: 'Keeper Doe' })],
    breeder: 'Meadowbrook',
    owner: 'Kim',
    onSave: mockSave(),
    ...overrides,
  };
}

function switchAdmin(status: 'active' | 'hidden' | null) {
  if (status === null) clearSandboxModuleOverrides();
  else setSandboxModuleOverride('admin', status);
}

beforeEach(() => {
  window.localStorage.clear();
  adapterMock.adapter = null;
  switchAdmin(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('offline');
    })
  );
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  adapterMock.adapter = null;
  switchAdmin(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AdminQuickAddButton', () => {
  it('is hidden when the admin module is off', () => {
    switchAdmin('hidden');
    render(<AdminQuickAddButton {...baseProps()} />);

    expect(screen.queryByRole('button', { name: 'Admin Quick Add' })).toBeNull();
  });

  it('shows the button for admins, opens the panel, and chooses presets or a custom count', async () => {
    switchAdmin('active');
    const onSaveAnimal = mockSave();
    render(<AdminQuickAddButton {...baseProps({ onSave: onSaveAnimal })} />);

    const button = screen.getByRole('button', { name: 'Admin Quick Add' });
    fireEvent.click(button);

    const panel = await screen.findByRole('region', { name: 'Admin Quick Add panel' });
    expect(panel).toBeTruthy();
    for (const preset of ['10', '50', '250']) {
      expect(screen.getByRole('button', { name: preset })).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: '50' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: '50' }));
    expect(screen.getByRole('button', { name: '50' }).getAttribute('aria-pressed')).toBe('true');

    const custom = screen.getByLabelText('Custom rabbit count');
    fireEvent.change(custom, { target: { value: '3' } });
    expect(screen.getByRole('button', { name: '50' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(3));
    const ids = onSaveAnimal.mock.calls.map(([draft]) => String(draft.id));
    expect(ids.every((id) => id.startsWith('qadd-'))).toBe(true);
    expect(new Set(ids).size).toBe(3);
    for (const [draft] of onSaveAnimal.mock.calls) {
      expect(draft.notes).toContain(QUICK_ADD_TAG);
    }

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Added 3 rabbits in');
    expect(status.textContent).toContain('No photo pack yet, so these were added without photos.');
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
  });

  it('uses a fresh seed on each press so two batches do not repeat ids', async () => {
    switchAdmin('active');
    const onSaveAnimal = mockSave();
    render(<AdminQuickAddButton {...baseProps({ onSave: onSaveAnimal })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Admin Quick Add' }));
    const custom = screen.getByLabelText('Custom rabbit count');
    fireEvent.change(custom, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(2));
    const firstIds = onSaveAnimal.mock.calls.map(([draft]) => String(draft.id));

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(4));
    const allIds = onSaveAnimal.mock.calls.map(([draft]) => String(draft.id));
    const secondIds = allIds.slice(2);

    expect(new Set(allIds).size).toBe(4);
    expect(secondIds.some((id) => firstIds.includes(id))).toBe(false);
  });

  it('says plainly when no photo pack is available and still adds text-only rabbits', async () => {
    switchAdmin('active');
    const onSaveAnimal = mockSave();
    render(<AdminQuickAddButton {...baseProps({ onSave: onSaveAnimal })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Admin Quick Add' }));
    const fallback = await screen.findByText(/No photo pack downloaded yet/);
    expect(fallback.textContent).toContain('rabbits are added without photos');
    expect(screen.getByRole('button', { name: 'Load photo pack file' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '10' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(10));
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Added 10 rabbits');
    expect(status.textContent).toContain('0 photos');
    for (const [, photos] of onSaveAnimal.mock.calls) {
      expect(photos).toBeUndefined();
    }
  });

  it('uses a cached photo pack offline and attaches captioned photos to some rabbits', async () => {
    switchAdmin('active');
    const pack: QuickAddPhotoPack = {
      schema: 1,
      name: 'test-pack',
      version: 'test',
      source: 'test',
      photos: [
        {
          id: 'rabbit-bright',
          fileName: 'rabbit-bright.jpg',
          mimeType: 'image/jpeg',
          width: 160,
          height: 160,
          originalBytes: 1200,
          storedBytes: 1200,
          dataUrl: 'data:image/jpeg;base64,AAAA',
        },
      ],
    };
    expect(cacheQuickAddPhotoPack(pack)).toBe(true);
    const onSaveAnimal = mockSave();
    render(<AdminQuickAddButton {...baseProps({ onSave: onSaveAnimal })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Admin Quick Add' }));
    await screen.findByText(/Photo pack ready: 1 photo, cached on this device/);
    fireEvent.click(screen.getByRole('button', { name: '10' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(10));

    const withPhotos = onSaveAnimal.mock.calls.filter(([, photos]) => Array.isArray(photos) && photos.length > 0);
    expect(withPhotos.length).toBeGreaterThan(0);
    expect(withPhotos.length).toBeLessThan(10);
    for (const [, photos] of withPhotos) {
      expect(photos?.[0]?.dataUrl.startsWith('data:image/')).toBe(true);
      expect(photos?.[0]?.caption?.startsWith(QUICK_ADD_TAG)).toBe(true);
    }
    const status = await screen.findByRole('status');
    expect(status.textContent).not.toContain('No photo pack yet');
  });

  it('clears only generated rows and keeps a real keeper animal, its photos and logs', async () => {
    switchAdmin('active');
    const adapter = makeFakeAdapter();
    const keeper = makeAnimal('keeper-1', { name: 'Keeper Doe', notes: 'My best doe' });
    const generatedA = makeAnimal('qadd-a-old-0001', {
      sex: 'Female',
      notes: `${QUICK_ADD_TAG} friendly`,
    });
    const generatedB = makeAnimal('qadd-a-old-0002', {
      sex: 'Male',
      notes: QUICK_ADD_TAG,
    });
    const keeperPhoto = photo('photo-keeper', keeper.id, 'Keeper photo');
    const generatedPhoto = photo(
      'photo-qadd',
      generatedA.id,
      `${QUICK_ADD_TAG} rabbit-bright`
    );
    const keeperLog = careLog('log-keeper', keeper.id, 'Keeper care note');
    const generatedLog = careLog('log-qadd', generatedB.id, `${QUICK_ADD_TAG} routine`);
    const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
      animals: [keeper, generatedA, generatedB],
      animalPhotos: [keeperPhoto, generatedPhoto],
      careLogs: [keeperLog, generatedLog],
    });
    const onAfterClear = vi.fn(async () => undefined);
    render(
      <AdminQuickAddButton
        {...baseProps({
          animals: snapshot.animals,
          snapshot,
          onAfterClear,
        })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Admin Quick Add' }));
    fireEvent.click(screen.getByRole('button', { name: /Clear generated rows/ }));
    const status = await screen.findByRole('status');

    expect(status.textContent).toContain('Cleared 4 generated rows');
    expect(adapter.deleteAnimalsBatch).toHaveBeenCalledTimes(1);
    expect(adapter.deleteAnimalsBatch).toHaveBeenCalledWith([generatedA.id, generatedB.id]);
    expect(adapter.deleteAnimalPhotosBatch).toHaveBeenCalledWith([generatedPhoto.id]);
    expect(adapter.deleteAnimalPhoto).not.toHaveBeenCalled();
    expect(adapter.deleteCareLog).toHaveBeenCalledTimes(1);
    expect(adapter.deleteCareLog).toHaveBeenCalledWith(generatedLog.id);
    expect(adapter.deleteCareLog).not.toHaveBeenCalledWith(keeperLog.id);
    expect(adapter.deleteAnimalsBatch.mock.calls[0]?.[0]).not.toContain(keeper.id);
    expect(onAfterClear).toHaveBeenCalledTimes(1);
  });

  it('saves generated care logs through the supplied care-log path', async () => {
    switchAdmin('active');
    const onSaveAnimal = mockSave();
    const onSaveCareLog = vi.fn(async (_draft: { animalId: string; notes: string }) => true);
    render(
      <AdminQuickAddButton
        {...baseProps({ onSave: onSaveAnimal, onSaveLog: onSaveCareLog })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Admin Quick Add' }));
    fireEvent.click(screen.getByRole('button', { name: '50' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(onSaveAnimal).toHaveBeenCalledTimes(50));
    await waitFor(() => expect(onSaveCareLog).toHaveBeenCalled());
    for (const [log] of onSaveCareLog.mock.calls) {
      expect(log?.animalId.startsWith('qadd-')).toBe(true);
      expect(log?.notes).toContain(QUICK_ADD_TAG);
    }
  });
});
