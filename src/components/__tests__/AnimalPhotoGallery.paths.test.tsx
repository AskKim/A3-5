// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * AnimalPhotoGallery paths: outer upload failures, cancelled hydration, repeated
 * caption saves, deleting a hydrated photo, drag chrome, picker triggers and
 * lightbox navigation buttons.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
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

function imageFile(name: string, size = 1024): File {
  const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], name, {
    type: 'image/jpeg',
  });
  Object.defineProperty(file, 'size', { value: size });
  return file;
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
    onLoadFullPhoto: vi.fn(async () => null as string | null),
  };
  const view = render(
    <AnimalPhotoGallery
      animal={animal}
      photos={[makePhoto('p1', { isPrimary: true, caption: 'Best side profile' })]}
      onAddPhotos={handlers.onAddPhotos}
      onSetPrimary={handlers.onSetPrimary}
      onUpdateCaption={handlers.onUpdateCaption}
      onDeletePhoto={handlers.onDeletePhoto}
      onLoadFullPhoto={handlers.onLoadFullPhoto}
      {...overrides}
    />
  );
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
  return { ...handlers, ...view, input };
}

function chooseFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((nextResolve) => {
    resolve = nextResolve;
  });
  return { promise, resolve };
}

beforeEach(() => {
  optimizeImageFile.mockReset();
  optimizeImageFile.mockImplementation(async (file: File) => optimized(file.name));
  setImageOptimizerPort(optimizerPort);
});

afterEach(() => {
  cleanup();
  resetImageOptimizerPort();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AnimalPhotoGallery paths', () => {
  it('reports a pixel-limit refusal and an outer upload failure plainly', async () => {
    optimizeImageFile.mockRejectedValueOnce(
      new Error('Image dimensions are too large to add after resizing')
    );
    const { input } = renderGallery();
    chooseFiles(input, [imageFile('giant.jpg')]);
    expect(
      await screen.findByText(/Image dimensions are too large to add after resizing/)
    ).toBeTruthy();

    cleanup();
    const second = renderGallery();
    const broken = imageFile('unsliceable.jpg');
    Object.defineProperty(broken, 'slice', {
      value: () => {
        throw new Error('file slice failed');
      },
    });
    chooseFiles(second.input, [broken]);
    expect(await screen.findByText(/file slice failed/)).toBeTruthy();
  });

  it('clears and restarts the caption pulse timer when a second caption is saved', async () => {
    const onUpdateCaption = vi.fn(async () => undefined);
    renderGallery({ onUpdateCaption });
    const caption = screen.getByLabelText('Photo caption');

    fireEvent.change(caption, { target: { value: 'One' } });
    fireEvent.blur(caption);
    expect(await screen.findByText('Saved')).toBeTruthy();

    fireEvent.change(caption, { target: { value: 'Two' } });
    fireEvent.blur(caption);
    await waitFor(() => expect(onUpdateCaption).toHaveBeenCalledTimes(2));

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1900));
    });
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('drops a hydrated photo URL when that photo is deleted', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const onDeletePhoto = vi.fn(async () => undefined);
    const { container } = renderGallery({
      photos: [makePhoto('p1', { dataUrl: '', caption: 'Hydrated delete', isPrimary: true })],
      onDeletePhoto,
      onLoadFullPhoto: vi.fn(async () => 'blob:hydrated-delete'),
    });

    await waitFor(() =>
      expect(container.querySelector('img[src="blob:hydrated-delete"]')).toBeTruthy()
    );
    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeletePhoto).toHaveBeenCalledWith('p1'));
    expect(revoke).toHaveBeenCalledWith('blob:hydrated-delete');
  });

  it('cancels a queued hydration and revokes a result that arrives after leaving', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const pending = deferAnswer<string | null>();
    const onLoadFullPhoto = vi.fn(() => pending.promise);
    const { unmount } = renderGallery({
      photos: [
        makePhoto('p1', { dataUrl: '', caption: 'First pending', isPrimary: true }),
        makePhoto('p2', { dataUrl: '', caption: 'Second pending' }),
      ],
      onLoadFullPhoto,
    });

    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledWith('p1'));
    const secondThumb = screen
      .getAllByAltText('Second pending')
      .map((el) => el.closest('button'))
      .find(Boolean);
    expect(secondThumb).toBeTruthy();
    fireEvent.click(secondThumb as HTMLButtonElement);
    unmount();

    await act(async () => {
      pending.resolve('blob:late-arrival');
      await pending.promise;
    });

    expect(onLoadFullPhoto).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:late-arrival'));
  });

  it('opens the picker from the add and empty dropzone buttons and clears drag chrome', () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    const empty = renderGallery({ photos: [] });
    fireEvent.click(
      screen.getByRole('button', { name: /Add 1 or multiple photos for/ })
    );
    expect(clickSpy).toHaveBeenCalledTimes(1);

    cleanup();
    const filled = renderGallery();
    fireEvent.click(screen.getByRole('button', { name: /Add Photos/ }));
    expect(clickSpy).toHaveBeenCalledTimes(2);

    const root = filled.container.firstElementChild as HTMLElement;
    fireEvent.dragOver(root);
    expect(root.className).toContain('bg-[var(--workspace-sage-tint)]/30');
    fireEvent.dragLeave(root);
    expect(root.className).not.toContain('bg-[var(--workspace-sage-tint)]/30');
  });

  it('steps the lightbox with the Previous and Next buttons and dismisses on the backdrop', () => {
    renderGallery({
      photos: [
        makePhoto('p1', { isPrimary: true, caption: 'First angle' }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
    });

    fireEvent.click(screen.getByLabelText('Inspect First angle full size'));
    expect(screen.getByText(/\(1\/2/)).toBeTruthy();

    const next = screen.getAllByRole('button', { name: 'Next photo' }).at(-1) as HTMLElement;
    fireEvent.click(next);
    expect(screen.getByText(/\(2\/2/)).toBeTruthy();

    const previous = screen
      .getAllByRole('button', { name: 'Previous photo' })
      .at(-1) as HTMLElement;
    fireEvent.click(previous);
    expect(screen.getByText(/\(1\/2/)).toBeTruthy();

    const dialog = screen.getByRole('dialog', { name: `${animal.name} photo viewer` });
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog', { name: `${animal.name} photo viewer` })).toBeNull();
  });
});
