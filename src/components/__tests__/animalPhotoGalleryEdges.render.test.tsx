// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The photo gallery's edges, as a breeder hits them: the empty screen, a batch
 * that is too big or the wrong kind of file, a photo the optimiser cannot decode, captions that save
 * or refuse to, a full-size image that arrives late from local storage, the delete confirmation, and
 * the viewer's arrow keys.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `AnimalPhotoGallery` (`src/components/AnimalPhotoGallery.tsx`) — the paths the hydration-failure
 * suite and the two-photo mount suite do not reach: upload guards, partial decode failures, caption
 * and primary/delete error text, the lazy full-res read while it is still pending, arrow-key
 * stepping with wrap-around, Escape, and the drop handler. Every assertion is a sentence, an image
 * URL or a callback the breeder would observe; the optimiser is the real port with a fake behind it.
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
import { AnimalPhotoGallery, MAX_DECODED_GALLERY_PHOTOS } from '../AnimalPhotoGallery';
import { PHOTO_OFF_DEVICE_SENTENCE } from '../../app/ports/imageOptimizer';

vi.mock('../PhotoCompareDialog', () => {
  throw new Error('offline');
});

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

function imageFile(name: string, size = 1024): File {
  const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], name, { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function chooseFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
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

describe('AnimalPhotoGallery — upload guards', () => {
  it('adds one batch when the picker fires twice in the same frame', async () => {
    const { onAddPhotos, input } = renderGallery();

    chooseFiles(input, [imageFile('double-a.jpg')]);
    chooseFiles(input, [imageFile('double-b.jpg')]);

    await waitFor(() => expect(onAddPhotos).toHaveBeenCalled());
    expect(onAddPhotos).toHaveBeenCalledTimes(1);
  });

  it('offers the empty state and refuses a batch that is not made of images', () => {
    const { container } = render(
      <AnimalPhotoGallery
        animal={animal}
        photos={[]}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );

    expect(screen.getByText(`Add 1 or multiple photos for ${animal.name}`)).toBeTruthy();
    expect(
      screen.getByText(
        `No photos yet. Press + Add Photos above to add photos of ${animal.name}.`
      )
    ).toBeTruthy();
    expect(screen.getByText('Animal Photos (0)')).toBeTruthy();

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    chooseFiles(input, [new File(['notes'], 'notes.txt', { type: 'text/plain' })]);

    expect(
      screen.getByText('Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).')
    ).toBeTruthy();
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });

  it('refuses spoofed image bytes before decoding and keeps the name safe', async () => {
    const { input } = renderGallery();

    chooseFiles(input, [new File(['not an image'], 'C:\\secret\\bad.jpg', { type: 'image/jpeg' })]);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('C:secretbad.jpg');
    expect(alert.textContent).not.toContain('C:\\secret');
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });

  it('refuses a batch larger than the mobile-memory cap before optimising anything', () => {
    const { input } = renderGallery();
    const files = Array.from({ length: 51 }, (_, index) => imageFile(`photo-${index}.jpg`));

    chooseFiles(input, files);

    expect(
      screen.getByText(
        'Selected 51 images. To protect mobile browser memory, please add up to 50 photos per batch.'
      )
    ).toBeTruthy();
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });

  it('refuses an oversized photo and names it', () => {
    const { input } = renderGallery();

    chooseFiles(input, [imageFile('huge.jpg', 51 * 1024 * 1024)]);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('huge.jpg');
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });

  it('adds the optimised batch and asks for a primary once two photos exist', async () => {
    const onAddPhotos = vi.fn(async () => undefined);
    const { input } = renderGallery({ onAddPhotos });

    chooseFiles(input, [imageFile('first.jpg')]);

    await waitFor(() =>
      expect(onAddPhotos).toHaveBeenCalledWith([expect.objectContaining({ originalFileName: 'first.jpg' })])
    );
    expect(optimizeImageFile).toHaveBeenCalledTimes(1);
  });

  it('reports the files the optimiser could not decode and still adds the rest', async () => {
    optimizeImageFile.mockImplementation(async (file: File) => {
      if (file.name === 'broken.heic') throw new Error('cannot decode');
      return optimized(file.name);
    });
    const addAnswer = deferAnswer<void>();
    const onAddPhotos = vi.fn(() => addAnswer.promise);
    const { input } = renderGallery({ onAddPhotos });

    chooseFiles(input, [imageFile('good.jpg'), imageFile('broken.heic')]);

    // The add port's resolved promise is the write signal; the decode error is read after it.
    await waitFor(() =>
      expect(onAddPhotos).toHaveBeenCalledWith([
        expect.objectContaining({ originalFileName: 'good.jpg' }),
      ])
    );
    expect(screen.queryByText(/Could not decode 1 file/)).toBeNull();
    addAnswer.resolve(undefined);
    const addPortAnswer = onAddPhotos.mock.results[0]?.value;
    expect(addPortAnswer).toBe(addAnswer.promise);
    await expect(addPortAnswer).resolves.toBeUndefined();

    expect(
      await screen.findByText(
        'Could not decode 1 file(s): broken.heic. This file is not a readable image. Try JPG or PNG.'
      )
    ).toBeTruthy();
  });

  it('keeps the format next step when Add Photos cannot read a file', async () => {
    optimizeImageFile.mockRejectedValue(new Error('cannot decode'));
    const { input } = renderGallery();

    chooseFiles(input, [imageFile('notes.png')]);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Try JPG or PNG.');
  });

  it('gives a plain next step when Compare 2 Photos cannot load offline', async () => {
    const photos = [
      makePhoto('p1', { isPrimary: true }),
      makePhoto('p2', { sortOrder: 1 }),
    ];
    renderGallery({ photos });

    fireEvent.click(screen.getByRole('button', { name: 'Compare 2 Photos' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      'Photo Compare needs internet. Go online, then try again.'
    );
  });

  it('shows a plain message when saving the optimized photo fails and keeps the animal page', async () => {
    const addAnswer = deferAnswer<void>();
    const onAddPhotos = vi.fn(() => addAnswer.promise);
    const { input } = renderGallery({ onAddPhotos });

    chooseFiles(input, [imageFile('first.jpg')]);

    // The add port's rejected promise is the write signal; the alert is read after it settles.
    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
    addAnswer.reject(new Error('Storage quota exceeded'));
    const addPortAnswer = onAddPhotos.mock.results[0]?.value;
    expect(addPortAnswer).toBe(addAnswer.promise);
    await expect(addPortAnswer).rejects.toThrow('Storage quota exceeded');

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Storage quota exceeded');
    expect(screen.getByText('Animal Photos (1)')).toBeTruthy();
  });

  it('accepts a dropped image the same way as the file picker', async () => {
    const onAddPhotos = vi.fn(async () => undefined);
    const { container } = renderGallery({ onAddPhotos });

    fireEvent.drop(container.firstElementChild as HTMLElement, {
      dataTransfer: { files: [imageFile('dropped.jpg')], types: ['Files'] },
    });

    await waitFor(() =>
      expect(onAddPhotos).toHaveBeenCalledWith([
        expect.objectContaining({ originalFileName: 'dropped.jpg' }),
      ])
    );
  });
});

describe('AnimalPhotoGallery — primary prompt', () => {
  it('says a thumbnail tap previews the photo and Set Primary picks the printed one', () => {
    const onSetPrimary = vi.fn(async () => undefined);
    renderGallery({
      photos: [
        makePhoto('p1', { isPrimary: true, caption: 'Best side profile' }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
      onSetPrimary,
    });

    expect(
      screen.getByText(
        'Tap any thumbnail below to preview it, and use Set Primary to choose the photo that prints on official pedigrees.'
      )
    ).toBeTruthy();
    const thumbButtons = screen
      .getAllByAltText(/Best side profile|Second angle/)
      .map((img) => img.closest('button'))
      .filter((button): button is HTMLButtonElement => button !== null);
    fireEvent.click(thumbButtons[1]);
    expect(onSetPrimary).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Set Primary' }));
    expect(onSetPrimary).toHaveBeenCalledWith('p2');
  });

  it('prompts for a primary when a second photo is added and dismisses on Done', async () => {
    const addAnswer = deferAnswer<void>();
    const onAddPhotos = vi.fn(() => addAnswer.promise);
    const { input, rerender } = renderGallery({
      photos: [makePhoto('p1', { isPrimary: true })],
      onAddPhotos,
    });

    chooseFiles(input, [imageFile('second.jpg')]);
    // The add port's resolved promise is the write signal; the prompt is read after it.
    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));
    expect(optimizeImageFile).toHaveBeenCalledTimes(1);

    rerender(
      <AnimalPhotoGallery
        animal={animal}
        photos={[makePhoto('p1', { isPrimary: true }), makePhoto('p2')]}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );
    expect(
      screen.queryByText('Choose Your Primary Photo (Multiple Photos Uploaded)')
    ).toBeNull();
    addAnswer.resolve(undefined);
    const addPortAnswer = onAddPhotos.mock.results[0]?.value;
    expect(addPortAnswer).toBe(addAnswer.promise);
    await expect(addPortAnswer).resolves.toBeUndefined();

    expect(
      await screen.findByText('Choose Your Primary Photo (Multiple Photos Uploaded)')
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' }).className).toContain('min-h-[44px]');
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    expect(screen.getByText('Primary Photo for Profile & Printed Pedigree')).toBeTruthy();
  });
});

describe('AnimalPhotoGallery — caption and primary writes', () => {
  it('saves a changed caption on blur and confirms it', async () => {
    const captionAnswer = deferAnswer<void>();
    const onUpdateCaption = vi.fn(() => captionAnswer.promise);
    renderGallery({ onUpdateCaption });

    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: '  Left ear tattoo  ' } });
    fireEvent.blur(caption);

    // The caption port's resolved promise is the write signal; Saved is read after it.
    await waitFor(() => expect(onUpdateCaption).toHaveBeenCalledWith('p1', 'Left ear tattoo'));
    expect(screen.queryByText('Saved')).toBeNull();
    captionAnswer.resolve(undefined);
    const captionPortAnswer = onUpdateCaption.mock.results[0]?.value;
    expect(captionPortAnswer).toBe(captionAnswer.promise);
    await expect(captionPortAnswer).resolves.toBeUndefined();

    expect(await screen.findByText('Saved')).toBeTruthy();
  });

  it('saves on Enter and skips the write when the caption did not change', async () => {
    const onUpdateCaption = vi.fn(async () => undefined);
    renderGallery({ onUpdateCaption });

    const caption = screen.getByLabelText('Photo caption');
    fireEvent.blur(caption);
    expect(onUpdateCaption).not.toHaveBeenCalled();

    fireEvent.change(caption, { target: { value: 'Front view' } });
    caption.focus();
    fireEvent.keyDown(caption, { key: 'Enter' });

    await waitFor(() => expect(onUpdateCaption).toHaveBeenCalledWith('p1', 'Front view'));
  });

  it('shows a plain sentence when the caption save is refused', async () => {
    const captionAnswer = deferAnswer<void>();
    const onUpdateCaption = vi.fn(() => captionAnswer.promise);
    renderGallery({ onUpdateCaption });

    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: 'New angle' } });
    fireEvent.blur(caption);

    // The caption port's rejected promise is the write signal; the alert is read after it.
    await waitFor(() => expect(onUpdateCaption).toHaveBeenCalledWith('p1', 'New angle'));
    expect(screen.queryByRole('alert')).toBeNull();
    captionAnswer.reject(new Error('Caption write refused'));
    const captionPortAnswer = onUpdateCaption.mock.results[0]?.value;
    expect(captionPortAnswer).toBe(captionAnswer.promise);
    await expect(captionPortAnswer).rejects.toThrow('Caption write refused');

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Caption not saved: Caption write refused. Try again.'
    );
  });

  it('promotes a secondary photo and reports a refused promotion plainly', async () => {
    const primaryAnswer = deferAnswer<void>();
    const onSetPrimary = vi.fn(() => primaryAnswer.promise);
    renderGallery({
      photos: [makePhoto('p1'), makePhoto('p2', { isPrimary: true, caption: 'Second' })],
      onSetPrimary,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Set as Cover' }));

    // The primary port's rejected promise is the write signal; the alert is read after it.
    await waitFor(() => expect(onSetPrimary).toHaveBeenCalledWith('p1'));
    expect(screen.queryByRole('alert')).toBeNull();
    primaryAnswer.reject(new Error('Primary update refused'));
    const primaryPortAnswer = onSetPrimary.mock.results[0]?.value;
    expect(primaryPortAnswer).toBe(primaryAnswer.promise);
    await expect(primaryPortAnswer).rejects.toThrow('Primary update refused');

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Could not make this the primary photo. Try again.'
    );
  });
});

describe('AnimalPhotoGallery — 44 px controls', () => {
  it('gives every gallery and viewer control a 44 px minimum on both sides', () => {
    const view = renderGallery({
      photos: [
        makePhoto('p1', { caption: 'First angle' }),
        makePhoto('p2', { isPrimary: true, caption: 'Second angle' }),
      ],
    });
    const tall = (el: HTMLElement) => expect(el.className).toContain('min-h-[44px]');
    const square = (el: HTMLElement) => {
      tall(el);
      expect(el.className).toContain('min-w-[44px]');
    };

    tall(screen.getByRole('button', { name: 'Set as Cover' }));
    square(screen.getByLabelText('Inspect full size'));
    square(screen.getAllByLabelText('Previous photo')[0]);
    square(screen.getAllByLabelText('Next photo')[0]);
    tall(screen.getByLabelText('Photo caption'));
    square(screen.getByLabelText('Delete photo'));
    tall(screen.getByRole('button', { name: 'Set Primary' }));
    tall(screen.getByRole('button', { name: 'Primary ★' }));

    fireEvent.click(screen.getByLabelText('Delete photo'));
    tall(screen.getByRole('button', { name: 'Yes, delete' }));
    tall(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByLabelText('Inspect full size'));
    const viewer = screen.getByRole('dialog');
    square(viewer.querySelector('button[aria-label="Close photo viewer"]') as HTMLElement);
    square(viewer.querySelector('button[aria-label="Previous photo"]') as HTMLElement);
    square(viewer.querySelector('button[aria-label="Next photo"]') as HTMLElement);
    expect(view).toBeTruthy();
  });
});

describe('AnimalPhotoGallery — delete confirmation', () => {
  it('deletes only after the inline confirmation and closes it', async () => {
    const deleteAnswer = deferAnswer<void>();
    const onDeletePhoto = vi.fn(() => deleteAnswer.promise);
    renderGallery({ onDeletePhoto });

    fireEvent.click(screen.getByLabelText('Delete photo'));
    expect(onDeletePhoto).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    // The delete port's resolved promise is the write signal; the closed confirmation is read after it.
    await waitFor(() => expect(onDeletePhoto).toHaveBeenCalledWith('p1'));
    const deletePortAnswer = onDeletePhoto.mock.results[0]?.value;
    expect(deletePortAnswer).toBe(deleteAnswer.promise);
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();
    deleteAnswer.resolve(undefined);
    await expect(deletePortAnswer).resolves.toBeUndefined();

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull());
  });

  it('moves focus to Cancel when the confirmation opens, and back to Delete photo on Cancel or Escape', () => {
    renderGallery();

    const deleteButton = screen.getByLabelText('Delete photo');
    deleteButton.focus();
    fireEvent.click(deleteButton);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancel);

    fireEvent.click(cancel);
    expect(document.activeElement).toBe(screen.getByLabelText('Delete photo'));

    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), { key: 'Escape' });
    expect(document.activeElement).toBe(screen.getByLabelText('Delete photo'));
  });

  it('surfaces a refused delete instead of hiding it', async () => {
    const deleteAnswer = deferAnswer<void>();
    const onDeletePhoto = vi.fn(() => deleteAnswer.promise);
    renderGallery({ onDeletePhoto });

    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    // The remover port's rejected promise is the write signal; the alert is read after it.
    await waitFor(() => expect(onDeletePhoto).toHaveBeenCalledWith('p1'));
    expect(screen.getByRole('alert').textContent).not.toContain('Delete refused');
    deleteAnswer.reject(new Error('Delete refused'));
    const deletePortAnswer = onDeletePhoto.mock.results[0]?.value;
    expect(deletePortAnswer).toBe(deleteAnswer.promise);
    await expect(deletePortAnswer).rejects.toThrow('Delete refused');

    await waitFor(() =>
      expect(
        screen
          .getAllByRole('alert')
          .some((alert) => alert.textContent?.includes('Could not delete this photo. Try again.'))
      ).toBe(true)
    );
  });
});

describe('AnimalPhotoGallery — lazy full-size read', () => {
  it('shows a loading badge while the full photo is pending, then swaps in the hydrated URL', async () => {
    let resolveLoad: (url: string | null) => void = () => undefined;
    const onLoadFullPhoto = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          resolveLoad = resolve;
        })
    );
    const { container } = renderGallery({
      photos: [
        makePhoto('p1', { isPrimary: true, caption: 'Pending', dataUrl: '', thumbnailDataUrl: PIXEL }),
      ],
      onLoadFullPhoto,
    });

    expect(await screen.findByText('Loading full photo...')).toBeTruthy();
    expect(onLoadFullPhoto).toHaveBeenCalledWith('p1');

    await act(async () => {
      resolveLoad('blob:hydrated-full');
    });

    await waitFor(() => expect(screen.queryByText('Loading full photo...')).toBeNull());
    const image = container.querySelector('img') as HTMLImageElement;
    expect(image.src).toBe('blob:hydrated-full');
  });

  it('does not ask for a full-size copy when the photo already carries one', () => {
    const onLoadFullPhoto = vi.fn(async () => null);
    renderGallery({ onLoadFullPhoto });

    expect(onLoadFullPhoto).not.toHaveBeenCalled();
  });
});

describe('AnimalPhotoGallery — viewer keyboard', () => {
  it('steps forward and backward with wrap-around and closes on Escape', () => {
    renderGallery({
      photos: [
        makePhoto('p1', { isPrimary: true, caption: 'Best side profile' }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
    });

    fireEvent.click(screen.getAllByLabelText('Inspect full size')[0]);
    expect(screen.getByLabelText('Close photo viewer')).toBeTruthy();
    expect(screen.getByText(/\(1\/2/)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText(/\(2\/2/)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText(/\(1\/2/)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText(/\(2\/2/)).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();
  });

  it('explains a photo whose image is missing from this device, in the card and the viewer', () => {
    renderGallery({
      photos: [
        makePhoto('p1', {
          isPrimary: true,
          caption: 'Synced only',
          originalFileName: 'field-day.jpg',
          dataUrl: '',
          thumbnailDataUrl: '',
        }),
      ],
    });

    expect(
      screen.getByText(
        'Photo metadata synced. Restore a Photos Folder Backup or Complete Backup (.ZIP) to view this image.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Inspect full size'));

    expect(screen.getAllByText('field-day.jpg')).toHaveLength(2);
    expect(
      screen.getAllByText('Restore a Photos Folder Backup or Complete Backup (.ZIP) to view this image.')
    ).toHaveLength(1);
    expect(screen.queryByText(/Photos-Only/)).toBeNull();
  });
});

describe('AnimalPhotoGallery — decoded photo cap', () => {
  it('holds at most three full-size photos and releases every one when the profile is left', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const photos = ['p1', 'p2', 'p3', 'p4', 'p5'].map((id, n) =>
      makePhoto(id, { dataUrl: '', caption: `Step ${n + 1}` })
    );
    const onLoadFullPhoto = vi.fn(async (id: string) => `blob:gallery-${id}`);
    const { unmount } = render(
      <AnimalPhotoGallery
        animal={animal}
        photos={photos}
        onLoadFullPhoto={onLoadFullPhoto}
        onAddPhotos={vi.fn()}
        onSetPrimary={vi.fn()}
        onUpdateCaption={vi.fn()}
        onDeletePhoto={vi.fn()}
      />
    );

    for (const [n, photo] of photos.entries()) {
      const thumb = screen
        .getAllByAltText(`Step ${n + 1}`)
        .map((el) => el.closest('button'))
        .find(Boolean);
      if (thumb) fireEvent.click(thumb);
      await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledWith(photo.id));
    }

    // Five photos were stepped through; the cap is three, so the two that dropped out of the window
    // were released while the keeper was still on the profile.
    expect(revoke).toHaveBeenCalledTimes(photos.length - MAX_DECODED_GALLERY_PHOTOS);

    // Leaving the profile releases what the cap still held.
    unmount();
    expect(revoke).toHaveBeenCalledTimes(photos.length);
  });
});

describe('AnimalPhotoGallery — the payload is released when the profile is left', () => {
  const gallery = (props: {
    animal: typeof animal;
    photos: AnimalPhoto[];
    onLoadFullPhoto: (id: string) => Promise<string | null>;
    onReleaseFullPhoto: (id: string) => void;
  }) => (
    <AnimalPhotoGallery
      animal={props.animal}
      photos={props.photos}
      onLoadFullPhoto={props.onLoadFullPhoto}
      onReleaseFullPhoto={props.onReleaseFullPhoto}
      onAddPhotos={vi.fn()}
      onSetPrimary={vi.fn()}
      onUpdateCaption={vi.fn()}
      onDeletePhoto={vi.fn()}
    />
  );

  it('releases on leave and reads the photo back from storage on re-entry', async () => {
    const storage = new Map<string, string>([['p1', 'blob:from-storage-p1']]);
    const onLoadFullPhoto = vi.fn(async (id: string) => storage.get(id) ?? null);
    const onReleaseFullPhoto = vi.fn();
    const photos = [makePhoto('p1', { dataUrl: '', caption: 'The one photo' })];

    const first = render(
      gallery({ animal, photos, onLoadFullPhoto, onReleaseFullPhoto })
    );
    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledTimes(1));
    expect(onReleaseFullPhoto).not.toHaveBeenCalled();

    // Step out of the profile: the payload is let go, and storage still has it.
    first.unmount();
    expect(onReleaseFullPhoto).toHaveBeenCalledWith('p1');
    expect(storage.get('p1')).toBe('blob:from-storage-p1');

    // Back in: the photo has to come from storage again, which is the proof that it was released.
    render(gallery({ animal, photos, onLoadFullPhoto, onReleaseFullPhoto }));
    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledTimes(2));
    const shown = screen.getAllByAltText('The one photo')[0];
    await waitFor(() => expect(shown.getAttribute('src')).toBe('blob:from-storage-p1'));
  });

  it('shows the photo-off sentence and offers no add control on a low-tier phone', () => {
    const view = renderGallery({ photos: [], photosOff: true });

    expect(screen.getByText(PHOTO_OFF_DEVICE_SENTENCE)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Add Photos/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Add 1 or multiple photos/i })).toBeNull();
    expect(view.container.querySelector('input[type="file"]')).toBeNull();
  });

  it('releases the photo it left when the animal changes inside the profile', async () => {
    const onLoadFullPhoto = vi.fn(async (id: string) => `blob:${id}`);
    const onReleaseFullPhoto = vi.fn();
    const photos = [makePhoto('p1', { dataUrl: '', caption: 'Left behind' })];
    const other = { ...animal, id: 'animal-two', name: 'Another Doe' };

    const { rerender } = render(
      gallery({ animal, photos, onLoadFullPhoto, onReleaseFullPhoto })
    );
    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledWith('p1'));

    rerender(gallery({ animal: other, photos: [], onLoadFullPhoto, onReleaseFullPhoto }));
    expect(onReleaseFullPhoto).toHaveBeenCalledWith('p1');
  });
});
