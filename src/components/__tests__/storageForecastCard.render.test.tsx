// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Storage Forecast card: quota readout, fill-up estimate, top contributors and its two safe
 * doors. Exercises the supported, unsupported and empty-history states plus the sample cache.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageForecastCard } from '../settings-sync/StorageForecastCard';
import type { AnimalPhoto } from '../../domain/models';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';

const SAMPLES_KEY = 'pedigree.storageForecast.samples.v1';

function status(overrides: Partial<StorageProtectionStatus> = {}): StorageProtectionStatus {
  return {
    supported: true,
    persisted: true,
    usageBytes: 500,
    quotaBytes: 1000,
    percentUsed: 50,
    checkedAtIso: '2026-12-27T12:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
    ...overrides,
  };
}

function photo(id: string, species: string, storedBytes: number): AnimalPhoto {
  return {
    id,
    species,
    animalId: `animal-${id}`,
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: storedBytes,
    storedBytes,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

const emptyProps = {
  storageStatus: null,
  allPhotos: [] as AnimalPhoto[],
  totalStoredPhotoBytes: 0,
  totalWorkspaceRecords: 0,
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('StorageForecastCard', () => {
  it('reports an unavailable quota with no progress bar and plain links when nothing is supported', () => {
    render(<StorageForecastCard {...emptyProps} />);

    expect(screen.getByText('Storage Forecast')).toBeTruthy();
    expect(screen.getByText('0 B used')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(
      screen.getByText('Storage quota unavailable in this browser. Use Backup Copies to free space.')
    ).toBeTruthy();
    expect(screen.queryByText('Top space contributors')).toBeNull();

    const backup = screen.getByRole('link', { name: /Backup Copies/ });
    expect(backup.getAttribute('href')).toContain('/import-export');
    const photos = screen.getByRole('link', { name: /Photo Management/ });
    expect(photos.getAttribute('href')).toContain('#maintenance-repair');
    expect(screen.getByText(/Nothing is deleted automatically/)).toBeTruthy();
  });

  it('shows quota usage, contributors, the forecast and calls the backup callback', () => {
    window.localStorage.setItem(
      SAMPLES_KEY,
      JSON.stringify([
        { atIso: '2026-12-20T12:00:00.000Z', usedBytes: 100 },
        { atIso: '2026-12-24T12:00:00.000Z', usedBytes: 300 },
      ])
    );
    const onOpenImportExportHub = vi.fn();

    render(
      <StorageForecastCard
        storageStatus={status({ usageBytes: 800, quotaBytes: 1000, percentUsed: 80 })}
        allPhotos={[
          photo('p1', 'Rabbit', 100),
          photo('p2', 'rabbit', 50),
          photo('p3', '  ', 0),
          photo('p4', 'Sheep', 999),
        ]}
        totalStoredPhotoBytes={1149}
        totalWorkspaceRecords={3}
        onOpenImportExportHub={onOpenImportExportHub}
      />
    );

    const bar = screen.getByRole('progressbar', { name: 'Storage forecast quota usage' });
    expect(bar.getAttribute('aria-valuenow')).toBe('80');
    const fill = bar.firstElementChild as HTMLElement;
    expect(fill.className).toContain('workspace-terracotta');

    const forecast = screen.getByRole('status');
    expect(forecast.textContent).toMatch(/fills up around /);
    expect(forecast.textContent?.endsWith('.')).toBe(true);

    expect(screen.getByText('Photos · Rabbit (2)')).toBeTruthy();
    expect(screen.getByText('Photos · Unspecified (1)')).toBeTruthy();
    expect(screen.getByText('Photos · Sheep (1)')).toBeTruthy();
    expect(screen.getByText('Records & other site data (3 records)')).toBeTruthy();
    expect(screen.getByText(/Record bytes are estimated as total site usage minus stored photos/)).toBeTruthy();

    // Today's reading was appended to the stored cache.
    const cached = JSON.parse(window.localStorage.getItem(SAMPLES_KEY) || '[]') as Array<{
      atIso: string;
      usedBytes: number;
    }>;
    expect(cached).toHaveLength(3);
    expect(cached[cached.length - 1].usedBytes).toBe(800);

    fireEvent.click(screen.getByRole('button', { name: /Backup Copies/ }));
    expect(onOpenImportExportHub).toHaveBeenCalledWith('backup');
  });

  it('shows the danger colour at 90% and the calm colour below 75%', () => {
    const { rerender } = render(
      <StorageForecastCard
        {...emptyProps}
        storageStatus={status({ usageBytes: 950, quotaBytes: 1000, checkedAtIso: '2026-12-26T12:00:00.000Z' })}
      />
    );
    const dangerFill = screen.getByRole('progressbar').firstElementChild as HTMLElement;
    expect(dangerFill.className).toContain('workspace-danger');

    rerender(
      <StorageForecastCard
        {...emptyProps}
        storageStatus={status({ usageBytes: 200, quotaBytes: 1000, checkedAtIso: '2026-12-27T12:00:00.000Z' })}
      />
    );
    const calmFill = screen.getByRole('progressbar').firstElementChild as HTMLElement;
    expect(calmFill.className).toContain('workspace-sage');
  });

  it('rolls more than five contributors into an Other row', () => {
    render(
      <StorageForecastCard
        {...emptyProps}
        storageStatus={status({ usageBytes: 1000, quotaBytes: 2000 })}
        allPhotos={[
          photo('a', 'Alpha', 10),
          photo('b', 'Beta', 20),
          photo('c', 'Gamma', 30),
          photo('d', 'Delta', 40),
          photo('e', 'Epsilon', 50),
          photo('f', 'Zeta', 60),
          photo('g', 'Eta', 70),
        ]}
        totalStoredPhotoBytes={280}
        totalWorkspaceRecords={0}
      />
    );
    expect(screen.getByText('Other (2)')).toBeTruthy();
    expect(screen.queryByText(/Record bytes are estimated/)).toBeNull();
  });

  it('survives a corrupt samples cache and does not rewrite the cache for an unchanged same-day reading', () => {
    window.localStorage.setItem(SAMPLES_KEY, '{not json');
    const { unmount } = render(
      <StorageForecastCard {...emptyProps} storageStatus={status({ usageBytes: 500 })} />
    );
    expect(screen.getByText('Not enough growth history yet.')).toBeTruthy();
    unmount();

    window.localStorage.setItem(
      SAMPLES_KEY,
      JSON.stringify([{ atIso: '2026-12-27T08:00:00.000Z', usedBytes: 500 }])
    );
    const before = window.localStorage.getItem(SAMPLES_KEY);
    render(<StorageForecastCard {...emptyProps} storageStatus={status({ usageBytes: 500 })} />);
    expect(window.localStorage.getItem(SAMPLES_KEY)).toBe(before);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');
  });

  it('does not record a sample when the status is unsupported or the usage is not finite', () => {
    const { rerender } = render(
      <StorageForecastCard {...emptyProps} storageStatus={status({ supported: false, usageBytes: 500 })} />
    );
    expect(window.localStorage.getItem(SAMPLES_KEY)).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();

    rerender(
      <StorageForecastCard
        {...emptyProps}
        storageStatus={status({ usageBytes: Number.NaN, quotaBytes: 1000 })}
      />
    );
    expect(window.localStorage.getItem(SAMPLES_KEY)).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Not enough growth history yet.');
  });
});
