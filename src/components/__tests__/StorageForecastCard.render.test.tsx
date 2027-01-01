// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Forecast card must tell the truth about used space, history,
 * contributors and the safe backup/photo links, and must survive missing or broken browser storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the exported `StorageForecastCard` directly with real props, a stubbed `localStorage`
 * and real domain forecast math. Every global is restored after each test.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto } from '../../domain/models';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import { StorageForecastCard } from '../settings-sync/StorageForecastCard';

const SAMPLES_KEY = 'pedigree.storageForecast.samples.v1';

function memoryStorage(overrides: Partial<Storage> = {}): Storage {
  const entries = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key: string) => (entries.has(key) ? entries.get(key)! : null),
    key: (index: number) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key: string) => {
      entries.delete(key);
    },
    setItem: (key: string, value: string) => {
      entries.set(key, String(value));
    },
    ...overrides,
  };
  return storage;
}

function status(overrides: Partial<StorageProtectionStatus> = {}): StorageProtectionStatus {
  return {
    supported: true,
    persisted: true,
    usageBytes: 200_000_000,
    quotaBytes: 1_000_000_000,
    percentUsed: 20,
    checkedAtIso: '2026-12-12T00:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
    ...overrides,
  };
}

function photo(overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'animal-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.jpg',
    mimeType: 'image/jpeg',
    width: 800,
    height: 600,
    originalBytes: 1000,
    storedBytes: 500_000,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('StorageForecastCard forecast, contributors and links', () => {
  it('shows a rising-history forecast, contributor rows, record estimate and callback actions', () => {
    const storage = memoryStorage();
    storage.setItem(
      SAMPLES_KEY,
      JSON.stringify([{ atIso: '2026-12-10T00:00:00.000Z', usedBytes: 100_000_000 }])
    );
    vi.stubGlobal('localStorage', storage);
    const onOpenImportExportHub = vi.fn();

    render(
      <StorageForecastCard
        storageStatus={status()}
        allPhotos={[
          photo({ species: 'Rabbit', storedBytes: 500_000 }),
          photo({ id: 'p2', species: ' rabbit ', storedBytes: 250_000 }),
          photo({ id: 'p3', species: '', storedBytes: 125_000 }),
          photo({ id: 'p4', species: '   ', storedBytes: -50 }),
          photo({ id: 'p5', species: 'Cavy', storedBytes: 75_000 }),
        ]}
        totalStoredPhotoBytes={950_000}
        totalWorkspaceRecords={42}
        onOpenImportExportHub={onOpenImportExportHub}
      />
    );

    expect(screen.getByText('Storage Forecast')).toBeTruthy();
    expect(screen.getByText(/about .* MB used/)).toBeTruthy();
    expect(screen.getByText(/about .* MB free/)).toBeTruthy();
    expect(screen.queryByText(/190\.73 MB used/)).toBeNull();
    expect(
      screen.getByRole('progressbar', { name: 'Storage forecast quota usage' }).getAttribute(
        'aria-valuenow'
      )
    ).toBe('20');
    expect(screen.getByRole('status').textContent).toMatch(/may fill up around December \d+, 2026/);
    expect(screen.getByRole('status').textContent?.endsWith('.')).toBe(true);
    expect(screen.getByText('"Bounce Right Back" readiness check')).toBeTruthy();
    expect(screen.getByText(/There is room to save a safety copy before a restore/)).toBeTruthy();

    expect(screen.getByText('Photos · Rabbit (2)')).toBeTruthy();
    expect(screen.getByText('Photos · Unspecified (2)')).toBeTruthy();
    expect(screen.getByText('Photos · Cavy (1)')).toBeTruthy();
    expect(screen.getByText('Records & other site data (42 records)')).toBeTruthy();
    expect(screen.getByText(/Record bytes are estimated/)).toBeTruthy();

    const written = JSON.parse(storage.getItem(SAMPLES_KEY) ?? '[]') as Array<{ usedBytes: number }>;
    expect(written.map((sample) => sample.usedBytes)).toEqual([100_000_000, 200_000_000]);

    fireEvent.click(screen.getByRole('button', { name: 'Backup Copies' }));
    expect(onOpenImportExportHub).toHaveBeenCalledWith('backup');
    expect(screen.getByRole('link', { name: 'Photo Management' }).getAttribute('href')).toContain(
      'maintenance-repair'
    );
    expect(screen.queryByRole('link', { name: 'Backup Copies' })).toBeNull();
  });

  it('shows a warning colour at 75% and 90% usage and clamps extreme usage to 100%', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const view = render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 750_000_000, quotaBytes: 1_000_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(
      screen.getByRole('progressbar').getAttribute('aria-valuenow')
    ).toBe('75');
    expect(screen.getByRole('link', { name: 'Backup Copies' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Backup Copies' }).getAttribute('href')).toBeTruthy();

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 950_000_000, quotaBytes: 1_000_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('95');
    expect(screen.getByText(/Space is tight/)).toBeTruthy();

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 1_500_000_000, quotaBytes: 1_000_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });

  it('renders the not-enough-history label and top-five rollup when many contributors exist', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const photos = ['A', 'B', 'C', 'D', 'E', 'F'].map((species, index) =>
      photo({ id: `p${index}`, species, storedBytes: (6 - index) * 1000 })
    );
    const view = render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 10_000, quotaBytes: 1_000_000 })}
        allPhotos={photos}
        totalStoredPhotoBytes={21_000}
        totalWorkspaceRecords={5}
      />
    );
    expect(screen.getByRole('status').textContent).toMatch(/Not enough growth history yet\./);
    const list = screen.getByText('Top space contributors').parentElement;
    expect(list).toBeTruthy();
    const items = within(list as HTMLElement).getAllByRole('listitem');
    expect(items).toHaveLength(6);
    expect(items[4].textContent).toContain('Photos · E (1)');
    expect(items[5].textContent).toContain('Other (2)');
    expect(screen.queryByText(/Record bytes are estimated/)).toBeNull();
  });
});

describe('StorageForecastCard missing quota, unsupported and invalid states', () => {
  it('handles null status, unsupported status and a zero quota without a progress bar', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const view = render(
      <StorageForecastCard
        storageStatus={null}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText('0 B used')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('status').textContent).toMatch(/Storage quota unavailable/);

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ supported: false, usageBytes: 500_000, quotaBytes: 1_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText('0 B used')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 500_000, quotaBytes: 0 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText(/about .* KB used/)).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('does not append a sample for unsupported, missing or non-finite usage readings', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', memoryStorage({ setItem }));
    const view = render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: Number.NaN })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).not.toHaveBeenCalled();
    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: -1 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).not.toHaveBeenCalled();
    view.rerender(
      <StorageForecastCard
        storageStatus={status({ supported: false })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).not.toHaveBeenCalled();
  });

  it('renders when localStorage is unavailable and ignores corrupt stored JSON', () => {
    vi.stubGlobal('localStorage', undefined);
    render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 250_000, quotaBytes: 0 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText(/about .* KB used/)).toBeTruthy();
    cleanup();

    vi.stubGlobal('localStorage', undefined);
    render(
      <StorageForecastCard
        storageStatus={null}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText('0 B used')).toBeTruthy();
    cleanup();

    const broken = memoryStorage({
      getItem: () => {
        throw new Error('blocked read');
      },
      setItem: () => {
        throw new Error('blocked write');
      },
    });
    vi.stubGlobal('localStorage', broken);
    render(
      <StorageForecastCard
        storageStatus={status({ checkedAtIso: '' })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByRole('status')).toBeTruthy();
    cleanup();

    const corrupt = memoryStorage();
    corrupt.setItem(SAMPLES_KEY, '{not-json');
    vi.stubGlobal('localStorage', corrupt);
    render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 0, quotaBytes: 1_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByRole('status').textContent).toMatch(/Not enough growth history yet/);
  });

  it('keeps the same written sample when the same day repeats the same bytes and updates when bytes change', () => {
    const storage = memoryStorage();
    const setItem = vi.spyOn(storage, 'setItem');
    vi.stubGlobal('localStorage', storage);
    const view = render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 100_000, checkedAtIso: '2026-12-12T08:00:00.000Z' })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).toHaveBeenCalledTimes(1);
    setItem.mockClear();

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 100_000, checkedAtIso: '2026-12-12T09:00:00.000Z' })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem(SAMPLES_KEY) ?? '[]')).toEqual([
      { atIso: '2026-12-12T08:00:00.000Z', usedBytes: 100_000 },
    ]);
    setItem.mockClear();

    view.rerender(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 150_000, checkedAtIso: '2026-12-12T10:00:00.000Z' })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(setItem).toHaveBeenCalledTimes(1);
    const written = JSON.parse(storage.getItem(SAMPLES_KEY) ?? '[]') as Array<{ usedBytes: number }>;
    expect(written).toHaveLength(1);
    expect(written[0].usedBytes).toBe(150_000);
  });

  it('omits the record contributor when there are no workspace records and handles no photos', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 500_000, quotaBytes: 1_000_000 })}
        allPhotos={[]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.queryByText('Top space contributors')).toBeNull();
    expect(screen.queryByText(/Record bytes are estimated/)).toBeNull();
    expect(screen.getByRole('status').textContent).toMatch(/Not enough growth history yet/);
  });

  it('handles a non-numeric photo byte count and record bytes without a usage reading', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    render(
      <StorageForecastCard
        storageStatus={null}
        allPhotos={[photo({ species: 'Fox', storedBytes: Number.NaN })]}
        totalStoredPhotoBytes={0}
        totalWorkspaceRecords={3}
      />
    );
    expect(screen.getByText('Photos · Fox (1)')).toBeTruthy();
    expect(screen.getByText('Records & other site data (3 records)')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});
