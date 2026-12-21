// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The photo gallery's remaining edges, as a breeder hits them: opening the
 * viewer from the profile header's photo door, an empty file drop, a batch where every picture is
 * unreadable, a single first photo with no primary prompt, a zero-byte photo, a missing file name,
 * a caption timer, and a full-size read that finishes or fails after leaving the profile.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `AnimalPhotoGallery` (`src/components/AnimalPhotoGallery.tsx`) — the reachable arms the earlier
 * gallery suites leave dark: the `inspectRequest` effect, deferred hydration cancellation and
 * unmount paths, the upload and delete refusal fallbacks, the caption pulse timer, the drop and
 * picker empty guards, zero-value metadata and thumbnail fallbacks, the delete confirmation
 * non-Escape key, and the lightbox backdrop close. The module under test is never mocked; the
 * switches sit at the optimizer port, the diagnostic port, `URL.revokeObjectURL` and DOM events.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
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
  const file = new File(['x'], name, { type: 'image/jpeg' });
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
  const props: GalleryProps = {
    animal,
    photos: [makePhoto('p1', { isPrimary: true, caption: 'Best side profile' })],
    ...handlers,
    ...overrides,
  };
  const view = render(<AnimalPhotoGallery {...props} />);
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
  return { ...handlers, ...view, input, props };
}

beforeEach(() => {
  optimizeImageFile.mockReset();
  optimizeImageFile.mockImplementation(async (file: File) => optimized(file.name));
  setImageOptimizerPort(optimizerPort);
});

afterEach(() => {
  cleanup();
  resetImageOptimizerPort();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('AnimalPhotoGallery — inspect requests', () => {
  it('opens the named photo from inspectRequest and ignores a repeated token or unknown photo', () => {
    const { props, rerender } = renderGallery({
      photos: [
        makePhoto('p1', { isPrimary: true, caption: 'First angle' }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
    });
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    rerender(<AnimalPhotoGallery {...props} inspectRequest={{ photoId: 'p2', token: 1 }} />);
    expect(screen.getByText(/\(2\/2/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Close photo viewer'));
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    rerender(<AnimalPhotoGallery {...props} inspectRequest={{ photoId: 'p2', token: 1 }} />);
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    rerender(<AnimalPhotoGallery {...props} inspectRequest={{ photoId: 'ghost', token: 2 }} />);
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();

    rerender(<AnimalPhotoGallery {...props} inspectRequest={{ photoId: 'p1', token: 3 }} />);
    expect(screen.getByText(/\(1\/2/)).toBeTruthy();
  });
});

describe('AnimalPhotoGallery — upload edges', () => {
  it('reports every file the optimiser could not decode and adds nothing', async () => {
    optimizeImageFile.mockRejectedValue(new Error('cannot decode'));
    const onAddPhotos = vi.fn(async () => undefined);
    const { input } = renderGallery({ onAddPhotos });

    chooseFiles(input, [imageFile('bad-a.jpg'), imageFile('bad-b.jpg')]);

    expect(
      await screen.findByText(
        'Could not decode 2 file(s): bad-a.jpg, bad-b.jpg. Try exporting HEIC/RAW images as JPG or PNG.'
      )
    ).toBeTruthy();
    expect(onAddPhotos).not.toHaveBeenCalled();
  });

  it('PHOTO-GALLERY-DIM-1 keeps the optimizer pixel-limit reason for a huge-dimension PNG', async () => {
    optimizeImageFile.mockRejectedValueOnce(
      new Error(
        'Image "huge.png" (20000x300 px) exceeds the safe pixel resolution limit (16,384px / 100 MP).'
      )
    );
    const onAddPhotos = vi.fn(async () => undefined);
    const { input } = renderGallery({ onAddPhotos });

    chooseFiles(input, [imageFile('huge.png')]);

    expect(
      await screen.findByText(
        'Image "huge.png" (20000x300 px) exceeds the safe pixel resolution limit (16,384px / 100 MP).'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Try exporting HEIC\/RAW images as JPG or PNG/)).toBeNull();
    expect(onAddPhotos).not.toHaveBeenCalled();
  });

  it('PHOTO-GALLERY-DIM-1 still reports a renamed text file and a PDF as decode failures', async () => {
    for (const name of ['notes.png', 'manual.pdf']) {
      optimizeImageFile.mockRejectedValueOnce(
        new Error(`Unsupported or unreadable image format (${name}). Try JPG, PNG, or WebP.`)
      );
      const { input } = renderGallery();

      chooseFiles(input, [imageFile(name)]);

      expect(
        await screen.findByText(
          `Could not decode 1 file(s): ${name}. Try exporting HEIC/RAW images as JPG or PNG.`
        )
      ).toBeTruthy();
      cleanup();
    }
  });

  it('does not ask for a primary photo when the first photo is uploaded', async () => {
    const onAddPhotos = vi.fn(async () => undefined);
    const { input } = renderGallery({ photos: [], onAddPhotos });

    chooseFiles(input, [imageFile('first.jpg')]);

    await waitFor(() => expect(onAddPhotos).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByText('Choose Your Primary Photo (Multiple Photos Uploaded)')
    ).toBeNull();
  });

  it('falls back to the plain add-photos message when the save rejects without one', async () => {
    for (const reason of ['disk full', new Error('')]) {
      const onAddPhotos = vi.fn(() => Promise.reject(reason));
      const { input } = renderGallery({ onAddPhotos });

      chooseFiles(input, [imageFile('first.jpg')]);

      expect(
        await screen.findByText('Could not save the photos. Try again.')
      ).toBeTruthy();
      cleanup();
    }
  });

  it('ignores an empty drop and an empty file picker change', () => {
    const { container, input, onAddPhotos } = renderGallery();
    const zone = container.firstElementChild as HTMLElement;

    fireEvent.drop(zone, { dataTransfer: { files: [] } });
    chooseFiles(input, []);

    expect(onAddPhotos).not.toHaveBeenCalled();
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });
});

describe('AnimalPhotoGallery — caption, primary and delete edges', () => {
  it('keeps the Saved pulse through a second save and clears it after 1.8 s', async () => {
    vi.useFakeTimers();
    const onUpdateCaption = vi.fn(async () => undefined);
    renderGallery({ onUpdateCaption });

    const caption = screen.getByLabelText('Photo caption');
    await act(async () => {
      fireEvent.change(caption, { target: { value: 'First angle' } });
      fireEvent.blur(caption);
    });
    expect(screen.getByText('Saved')).toBeTruthy();

    await act(async () => {
      fireEvent.change(caption, { target: { value: 'Second angle' } });
      fireEvent.blur(caption);
    });
    expect(screen.getByText('Saved')).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(1800);
    });
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('steps the caption without saving on a key other than Enter', () => {
    const { onUpdateCaption } = renderGallery();

    fireEvent.keyDown(screen.getByLabelText('Photo caption'), { key: 'a' });

    expect(onUpdateCaption).not.toHaveBeenCalled();
  });

  it('falls back to the plain caption message when the writer rejects without one', async () => {
    for (const reason of ['refused', new Error('')]) {
      const onUpdateCaption = vi.fn(() => Promise.reject(reason));
      renderGallery({ onUpdateCaption });

      const caption = screen.getByLabelText('Photo caption');
      fireEvent.change(caption, { target: { value: 'New angle' } });
      fireEvent.blur(caption);

      expect(await screen.findByText('Could not save the photo caption. Try again.')).toBeTruthy();
      cleanup();
    }
  });

  it('falls back to the plain primary message when the writer rejects without one', async () => {
    for (const reason of ['refused', new Error('')]) {
      const onSetPrimary = vi.fn(() => Promise.reject(reason));
      renderGallery({ photos: [makePhoto('p1')], onSetPrimary });

      fireEvent.click(screen.getByRole('button', { name: 'Set as Cover' }));

      expect(
        await screen.findByText('Could not make this the primary photo. Try again.')
      ).toBeTruthy();
      cleanup();
    }
  });

  it('releases a hydrated photo when it is deleted', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const onLoadFullPhoto = vi.fn(async () => 'blob:hydrated-delete');
    const onDeletePhoto = vi.fn(async () => undefined);
    renderGallery({
      photos: [makePhoto('p1', { dataUrl: '', thumbnailDataUrl: PIXEL })],
      onLoadFullPhoto,
      onDeletePhoto,
    });

    await waitFor(() =>
      expect(screen.getByAltText(`${animal.name} photo`).getAttribute('src')).toBe(
        'blob:hydrated-delete'
      )
    );
    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => expect(onDeletePhoto).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:hydrated-delete'));
  });

  it('returns focus to Add Photos when the last photo is deleted', async () => {
    const deleteAnswer = deferAnswer<void>();

    function LastPhotoGallery() {
      const [photos, setPhotos] = useState<AnimalPhoto[]>([
        makePhoto('p1', { isPrimary: true, caption: 'Only' }),
      ]);
      return (
        <AnimalPhotoGallery
          animal={animal}
          photos={photos}
          onAddPhotos={vi.fn()}
          onSetPrimary={vi.fn()}
          onUpdateCaption={vi.fn()}
          onDeletePhoto={async () => {
            await deleteAnswer.promise;
            setPhotos([]);
          }}
        />
      );
    }

    render(<LastPhotoGallery />);
    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await act(async () => {
      deleteAnswer.resolve(undefined);
      await deleteAnswer.promise;
    });

    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Add Photos/i }));
  });

  it('falls back to the plain delete message when the remover rejects without one', async () => {
    for (const reason of ['refused', new Error('')]) {
      const onDeletePhoto = vi.fn(() => Promise.reject(reason));
      renderGallery({ onDeletePhoto });

      fireEvent.click(screen.getByLabelText('Delete photo'));
      fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

      expect(
        (await screen.findAllByText('Could not delete this photo. Try again.')).length
      ).toBeGreaterThan(0);
      cleanup();
    }
  });

  it('keeps the delete confirmation open on a key other than Escape', () => {
    renderGallery();

    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();

    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
  });
});

describe('AnimalPhotoGallery — metadata and lightbox edges', () => {
  it('shows a zero-width photo with no savings and opens it with the animal name as alt text', () => {
    renderGallery({
      photos: [
        makePhoto('p1', {
          isPrimary: true,
          caption: '',
          width: 0,
          height: 0,
          originalBytes: 0,
          storedBytes: 0,
        }),
      ],
    });

    expect(screen.getByText(/Stored footprint: 0 B/)).toBeTruthy();
    expect(screen.queryByText(/· Saved/)).toBeNull();
    expect(screen.getByAltText(`${animal.name} photo`)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(`Inspect ${animal.name} photo full size`));
    const viewer = screen.getByRole('dialog', { name: `${animal.name} photo viewer` });
    expect(viewer.querySelector('img')?.getAttribute('alt')).toBe(animal.name);
    expect(viewer.textContent).not.toContain(' — ');
  });

  it('shows the synced metadata placeholder when the photo has no file name', () => {
    renderGallery({
      photos: [
        makePhoto('p1', {
          isPrimary: true,
          caption: '',
          originalFileName: '',
          dataUrl: '',
          thumbnailDataUrl: '',
          width: 0,
          originalBytes: 0,
          storedBytes: 0,
        }),
      ],
    });

    expect(screen.getByText('Synced photo metadata')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Inspect full size'));
    const viewer = screen.getByRole('dialog', { name: `${animal.name} photo viewer` });
    expect(within(viewer).getByText('Synced photo metadata')).toBeTruthy();
  });

  it('uses the full image for a thumbnail without a preview and names an untitled photo', () => {
    renderGallery({
      photos: [
        makePhoto('p1', {
          isPrimary: true,
          caption: '',
          thumbnailDataUrl: '',
          dataUrl: PIXEL,
        }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
    });

    const thumbnail = screen.getByAltText('Photo 1');
    expect(thumbnail.getAttribute('src')).toBe(PIXEL);
  });

  it('shows a placeholder thumbnail for a synced photo with no image data', () => {
    renderGallery({
      photos: [
        makePhoto('p1', {
          isPrimary: true,
          caption: 'Synced only',
          thumbnailDataUrl: '',
          dataUrl: '',
        }),
        makePhoto('p2', { caption: 'Second angle' }),
      ],
    });

    expect(
      screen.getByTitle('Photo metadata synced — restore ZIP backup for image')
    ).toBeTruthy();
  });

  it('closes the viewer when its backdrop is clicked', () => {
    renderGallery();

    fireEvent.click(screen.getByLabelText('Inspect full size'));
    expect(screen.getByLabelText('Close photo viewer')).toBeTruthy();

    fireEvent.click(screen.getByRole('dialog', { name: `${animal.name} photo viewer` }));
    expect(screen.queryByLabelText('Close photo viewer')).toBeNull();
  });
});

describe('AnimalPhotoGallery — hydration edges', () => {
  it('drops a queued photo load and a late answer when the profile is left', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const answers = new Map<string, ReturnType<typeof deferAnswer<string | null>>>();
    const onLoadFullPhoto = vi.fn((id: string) => {
      const answer = deferAnswer<string | null>();
      answers.set(id, answer);
      return answer.promise;
    });
    const { unmount } = renderGallery({
      photos: [
        makePhoto('p1', { dataUrl: '', caption: 'One' }),
        makePhoto('p2', { dataUrl: '', caption: 'Two' }),
      ],
      onLoadFullPhoto,
    });
    await waitFor(() => expect(answers.has('p1')).toBe(true));

    fireEvent.click(screen.getByAltText('Two').closest('button') as HTMLElement);
    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledTimes(1));

    unmount();
    await act(async () => {
      answers.get('p1')!.resolve('blob:late-p1');
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(revoke).toHaveBeenCalledWith('blob:late-p1');
    expect(onLoadFullPhoto).toHaveBeenCalledTimes(1);
  });

  it('ignores a hydration rejection that arrives after the profile is left', async () => {
    const answer = deferAnswer<string | null>();
    const onLoadFullPhoto = vi.fn(() => answer.promise);
    const { unmount } = renderGallery({
      photos: [makePhoto('p1', { dataUrl: '', caption: 'One' })],
      onLoadFullPhoto,
    });
    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledWith('p1'));

    unmount();
    await act(async () => {
      answer.reject(new Error('late failure'));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('falls back to the plain storage message when a hydration read rejects without one', async () => {
    for (const reason of ['plain refusal', new Error('')]) {
      const onLoadFullPhoto = vi.fn(async () => {
        throw reason;
      });
      renderGallery({
        photos: [makePhoto('p1', { dataUrl: '', caption: 'One' })],
        onLoadFullPhoto,
      });

      expect(
        await screen.findByText('Could not open this photo. Try again, or close other tabs to free memory.')
      ).toBeTruthy();
      cleanup();
    }
  });
});
