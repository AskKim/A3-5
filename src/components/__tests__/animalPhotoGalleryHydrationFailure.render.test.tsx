// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A photo whose full-size copy cannot be read out of local storage used to
 * fail quietly behind the thumbnail. This case makes that read fail and proves the gallery says so
 * and records why.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `AnimalPhotoGallery` (`src/components/AnimalPhotoGallery.tsx`) — the full-resolution hydration
 * effect's catch. A dehydrated photo (`dataUrl: ''`) is what triggers the lazy read; the loader is
 * made to reject, and the assertions cover the recorded diagnostic and the visible banner.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { AnimalPhoto } from '../../domain/models';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';

const logDiagnosticEvent = vi.fn();

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  logDiagnosticEvent,
};

beforeEach(() => {
  logDiagnosticEvent.mockClear();
  setDiagnosticsPort(diagnosticsPort);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.restoreAllMocks();
});

describe('AnimalPhotoGallery — full photo hydration failure', () => {
  it('reports a failed full-size read instead of showing a blank frame', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const animal = snapshot.animals[0];
    const dehydrated: AnimalPhoto = {
      id: 'photo-1',
      species: animal.species,
      animalId: animal.id,
      isPrimary: true,
      sortOrder: 0,
      caption: 'Profile shot',
      originalFileName: 'profile.jpg',
      mimeType: 'image/jpeg',
      width: 640,
      height: 480,
      originalBytes: 120000,
      storedBytes: 40000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      dataUrl: '',
      thumbnailDataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
    };
    const onLoadFullPhoto = vi
      .fn<() => Promise<string | null>>()
      .mockRejectedValue(new Error('vault row was evicted'));

    render(
      <AnimalPhotoGallery
        animal={animal}
        photos={[dehydrated]}
        onLoadFullPhoto={onLoadFullPhoto}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );

    const message = await screen.findByText(
      'Could not open this photo. Try again, or close other tabs to free memory.'
    );
    expect(message).toBeTruthy();
    expect(message.textContent).not.toContain('vault row was evicted');
    expect(onLoadFullPhoto).toHaveBeenCalledWith(dehydrated.id);
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'media',
        message: `Failed to load full-resolution photo "${dehydrated.id}"`,
      })
    );
  });

  it('shows the full-size read failure inside the open viewer, not only behind it', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const animal = snapshot.animals[0];
    const dehydrated: AnimalPhoto = {
      id: 'photo-1',
      species: animal.species,
      animalId: animal.id,
      isPrimary: true,
      sortOrder: 0,
      caption: 'Profile shot',
      originalFileName: 'profile.jpg',
      mimeType: 'image/jpeg',
      width: 640,
      height: 480,
      originalBytes: 120000,
      storedBytes: 40000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      dataUrl: '',
      thumbnailDataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    };
    const onLoadFullPhoto = vi
      .fn<() => Promise<string | null>>()
      .mockRejectedValue(new Error('vault row was evicted'));

    render(
      <AnimalPhotoGallery
        animal={animal}
        photos={[dehydrated]}
        onLoadFullPhoto={onLoadFullPhoto}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );

    await screen.findByText(
      'Could not open this photo. Try again, or close other tabs to free memory.'
    );
    fireEvent.click(screen.getByLabelText('Inspect full size'));
    const viewer = screen.getByRole('dialog');
    expect(
      within(viewer).getByText(
        'Could not open this photo. Try again, or close other tabs to free memory.'
      )
    ).toBeTruthy();
  });
});
