// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Before & After compare dialog's tap targets and calm offline message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `PhotoCompareDialog` renders a native `<dialog>`; jsdom has no `showModal()`, so the test stubs
 * it. It checks that the small date-stamp checkbox is wrapped by a 44px label target, that the
 * compact buttons carry 44px minimums, and that a failed lazy chunk import shows the calm
 * sentence with no "needs internet" wording.
 */

import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnimalPhotoGalleryHandlers } from '../animalPhotoGallery/useAnimalPhotoGalleryHandlers';
import type { AnimalPhoto } from '../../domain/models';

vi.mock('../PhotoCompareDialog', () => {
  throw new Error('offline');
});

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makePhoto(id: string, createdAt: string): AnimalPhoto {
  return {
    id,
    species: 'rabbit',
    animalId: 'a1',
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
    createdAt,
    updatedAt: createdAt,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PhotoCompareDialog — tap targets and offline message', () => {
  it('uses a 44px wrapper label for the date-stamp checkbox and 44px buttons', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const { default: PhotoCompareDialog } = await vi.importActual<
      typeof import('../PhotoCompareDialog')
    >('../PhotoCompareDialog');

    render(
      <PhotoCompareDialog
        photos={[
          makePhoto('p1', '2026-11-01T10:00:00.000Z'),
          makePhoto('p2', '2026-11-20T10:00:00.000Z'),
        ]}
        onClose={vi.fn()}
      />
    );

    const checkbox = screen.getByLabelText('Show Date Stamp');
    const label = checkbox.closest('label');
    expect(label?.className).toContain('min-h-[44px]');
    expect(label?.className).toContain('min-w-[44px]');

    for (const name of ['Close photo compare', 'Side-by-Side', 'Slider']) {
      const control = screen.getByRole('button', { name });
      expect(control.className).toContain('min-h-[44px]');
      expect(control.className).toContain('min-w-[44px]');
    }
    const dateLabel = screen.getByText('Show Date Stamp');
    expect(dateLabel.className).toContain('text-xs');
  });

  it('shows a calm sentence when the lazy compare chunk fails to load', async () => {
    const setUploadError = vi.fn();
    const setCompareDialog = vi.fn();
    let api: ReturnType<typeof useAnimalPhotoGalleryHandlers> | null = null;

    function Harness() {
      api = useAnimalPhotoGalleryHandlers(
        { setUploadError, setCompareDialog } as unknown as Parameters<
          typeof useAnimalPhotoGalleryHandlers
        >[0],
        {} as unknown as Parameters<typeof useAnimalPhotoGalleryHandlers>[1]
      );
      return null;
    }

    render(<Harness />);
    await act(async () => {
      api?.openCompare();
    });

    await waitFor(() =>
      expect(setUploadError).toHaveBeenCalledWith(
        "Photos can't load right now. The screen still works."
      )
    );
    expect(setUploadError.mock.calls[0]?.[0]).not.toMatch(/needs internet/i);
    expect(setCompareDialog).not.toHaveBeenCalled();
  });
});
