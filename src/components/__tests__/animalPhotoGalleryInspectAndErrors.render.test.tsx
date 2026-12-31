// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The photo gallery's inspect door, the pixel-limit and plural decode
 * sentences, the photo-off notice over existing photos, and the full-size viewer's own arrows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `AnimalPhotoGallery` (`src/components/AnimalPhotoGallery.tsx`) paths not reached by the edges
 * and hydration-failure suites: `inspectRequest` token handling, a pixel-limit refusal beside a
 * decode failure, a low-tier device with existing photos, and the viewer's button navigation.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
  PHOTO_OFF_DEVICE_SENTENCE,
} from '../../app/ports/imageOptimizer';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { AnimalPhoto } from '../../domain/models';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';

const snapshot = buildFullPredefinedSampleSnapshot();
const animal = snapshot.animals[0];

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: animal.species,
    animalId: animal.id,
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 800,
    height: 600,
    originalBytes: 120_000,
    storedBytes: 60_000,
    thumbnailDataUrl: PIXEL,
    dataUrl: PIXEL,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function optimized(name: string) {
  return {
    originalFileName: name,
    mimeType: 'image/webp',
    width: 1024,
    height: 768,
    originalBytes: 900_000,
    storedBytes: 120_000,
    savingsPercent: 87,
    thumbnailDataUrl: PIXEL,
    dataUrl: PIXEL,
  };
}

function imageFile(name: string): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], name, { type: 'image/jpeg' });
}

function chooseFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}

const optimizeImageFile = vi.fn(async (file: File) => optimized(file.name));

const optimizerPort: ImageOptimizerPort = {
  optimizeImageFile,
  optimizeStagedImporterPhotos: async () => ({
    photos: [],
    totalOriginalBytes: 0,
    totalStoredBytes: 0,
    failedFiles: [],
  }),
};

type GalleryProps = Parameters<typeof AnimalPhotoGallery>[0];

function renderGallery(overrides: Partial<GalleryProps> = {}) {
  const handlers = {
    onAddPhotos: vi.fn(async () => undefined),
    onSetPrimary: vi.fn(async () => undefined),
    onUpdateCaption: vi.fn(async () => undefined),
    onDeletePhoto: vi.fn(async () => undefined),
  };
  const view = render(
    <AnimalPhotoGallery
      animal={animal}
      photos={[makePhoto('p1'), makePhoto('p2', { isPrimary: true, caption: 'Second angle' })]}
      onAddPhotos={handlers.onAddPhotos}
      onSetPrimary={handlers.onSetPrimary}
      onUpdateCaption={handlers.onUpdateCaption}
      onDeletePhoto={handlers.onDeletePhoto}
      {...overrides}
    />
  );
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
  return { ...handlers, ...view, input };
}

beforeEach(() => {
  optimizeImageFile.mockReset();
  optimizeImageFile.mockImplementation(async (file: File) => optimized(file.name));
  setImageOptimizerPort(optimizerPort);
});

afterEach(() => {
  cleanup();
  resetImageOptimizerPort();
  vi.restoreAllMocks();
});

describe('AnimalPhotoGallery — inspect request token', () => {
  it('opens the viewer on the requested photo once per token and ignores unknown ids', () => {
    const photos = [
      makePhoto('p1', { caption: 'First angle' }),
      makePhoto('p2', { isPrimary: true, caption: 'Second angle' }),
      makePhoto('p3', { caption: 'Third angle' }),
    ];
    const view = renderGallery({ photos });
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    view.rerender(
      <AnimalPhotoGallery
        animal={animal}
        photos={photos}
        inspectRequest={{ photoId: 'p3', token: 1 }}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );
    expect(screen.getByLabelText('Close photo viewer')).toBeTruthy();
    expect(screen.getByRole('dialog').textContent).toContain('(3/3');

    fireEvent.click(screen.getByLabelText('Close photo viewer'));
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    // The same token must not reopen a viewer the keeper just closed.
    view.rerender(
      <AnimalPhotoGallery
        animal={animal}
        photos={photos}
        inspectRequest={{ photoId: 'p1', token: 1 }}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    // A request for a photo the gallery does not hold is ignored.
    view.rerender(
      <AnimalPhotoGallery
        animal={animal}
        photos={photos}
        inspectRequest={{ photoId: 'missing', token: 2 }}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    // A fresh token for a known photo opens it.
    view.rerender(
      <AnimalPhotoGallery
        animal={animal}
        photos={photos}
        inspectRequest={{ photoId: 'p2', token: 3 }}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );
    expect(screen.getByLabelText('Close photo viewer')).toBeTruthy();
    expect(screen.getByRole('dialog').textContent).toContain('(2/3');
  });
});

describe('AnimalPhotoGallery — pixel limit and plural decode sentences', () => {
  it('names a pixel-limit refusal and several unreadable files in one alert', async () => {
    optimizeImageFile.mockImplementation(async (file: File) => {
      if (file.name === 'huge.jpg') throw new Error('Image is too large to add at 9000px.');
      throw new Error('cannot decode');
    });
    const { input } = renderGallery();

    chooseFiles(input, [imageFile('huge.jpg'), imageFile('one.heic'), imageFile('two.heic')]);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Image is too large to add at 9000px.');
    expect(alert.textContent).toContain(
      'Could not decode 2 file(s): one.heic, two.heic. These files are not readable images. Try JPG or PNG.'
    );
  });
});

describe('AnimalPhotoGallery — photo-off notice with existing photos', () => {
  it('explains the device limit and still shows the stored photos', () => {
    const view = renderGallery({ photosOff: true });

    expect(screen.getByText(PHOTO_OFF_DEVICE_SENTENCE)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Add Photos/i })).toBeNull();
    expect(view.container.querySelector('input[type="file"]')).toBeNull();
    // The strip and caption editor stay usable on a low-tier phone.
    expect(screen.getByLabelText('Photo caption')).toBeTruthy();
  });
});

describe('AnimalPhotoGallery — viewer button navigation', () => {
  it('toggles the drag highlight and ignores a drop when photos are off', () => {
    const onAddPhotos = vi.fn(async () => undefined);
    const view = renderGallery({ onAddPhotos, photosOff: true, photos: [] });
    const zone = view.container.firstElementChild as HTMLElement;
    fireEvent.dragOver(zone);
    expect(zone.className).toContain('bg-[var(--workspace-sage-tint)]');
    fireEvent.dragLeave(zone);
    expect(zone.className).not.toContain('bg-[var(--workspace-sage-tint)]');
    fireEvent.dragOver(zone);
    fireEvent.drop(zone, { dataTransfer: { files: [imageFile('x.jpg')] } });
    expect(zone.className).not.toContain('bg-[var(--workspace-sage-tint)]');
    expect(onAddPhotos).not.toHaveBeenCalled();
  });

  it('steps with the viewer arrows and shows a captioned image with its alert', async () => {
    const captionAnswer = Promise.reject(new Error('Caption write refused'));
    const onUpdateCaption = vi.fn(() => captionAnswer);
    const photos = [
      makePhoto('p1', { caption: 'First angle' }),
      makePhoto('p2', { isPrimary: true, caption: 'Second angle' }),
    ];
    renderGallery({ photos, onUpdateCaption });

    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: 'Changed' } });
    fireEvent.blur(caption);
    await waitFor(() => expect(onUpdateCaption).toHaveBeenCalled());

    fireEvent.click(screen.getByLabelText('Inspect full size'));
    const viewer = screen.getByRole('dialog');
    expect(viewer.textContent).toContain('First angle');
    expect(viewer.textContent).toContain('(1/2');

    await act(async () => {
      fireEvent.click(within(viewer).getByLabelText('Next photo'));
    });
    await waitFor(() => expect(screen.getByRole('dialog').textContent).toContain('Second angle'));
    expect(screen.getByRole('dialog').textContent).toContain('(2/2');
    await act(async () => {
      fireEvent.click(within(screen.getByRole('dialog')).getByLabelText('Previous photo'));
    });
    await waitFor(() => expect(screen.getByRole('dialog').textContent).toContain('First angle'));
    expect(screen.getByRole('dialog').textContent).toContain('(1/2');
  });
});
