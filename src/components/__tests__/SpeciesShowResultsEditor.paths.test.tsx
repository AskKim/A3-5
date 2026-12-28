// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behavioural coverage for the per-animal results editor: placement/award edits, points/legs
 * clamping, E-Leg attachment upload/caption/remove, lightbox and removal callbacks.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { Animal, ShowAnimalResult, ShowELegAttachment } from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

const attachment = (overrides: Partial<ShowELegAttachment> = {}): ShowELegAttachment => ({
  id: 'att-1',
  fileName: 'certificate.png',
  mimeType: 'image/png',
  width: 800,
  height: 600,
  storedBytes: 1536,
  thumbnailDataUrl: 'data:image/png;base64,THUMB',
  dataUrl: 'data:image/png;base64,FULL',
  addedAtIso: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const result = (animalId: string, overrides: Partial<ShowAnimalResult> = {}): ShowAnimalResult => ({
  animalId,
  classPlacement: '1st',
  awards: ['BIS'],
  judgeName: 'Pat',
  judgeNotes: 'Nice',
  legsEarned: 1,
  pointsEarned: 2.5,
  legCertificateNumber: 'E-1',
  eLegAttachments: [attachment()],
  ...overrides,
});

function renderEditor(overrides: Partial<Parameters<typeof SpeciesShowResultsEditor>[0]> = {}) {
  const animal = makeAnimal('a1', { name: 'Maple', tattoo: 'M-1', variety: 'Red' });
  const captured: ShowAnimalResult[] = [];
  const updater = vi.fn<
    Parameters<typeof SpeciesShowResultsEditor>[0]['updateAnimalShowResult']
  >((animalId, updaterFn) => {
    captured.push(updaterFn(result(animalId)));
  });
  const setShowAnimalIds = vi.fn<
    Parameters<typeof SpeciesShowResultsEditor>[0]['setShowAnimalIds']
  >();
  const toggleAnimalShowAward = vi.fn<
    Parameters<typeof SpeciesShowResultsEditor>[0]['toggleAnimalShowAward']
  >();
  const handleUploadELegFiles = vi.fn<
    Parameters<typeof SpeciesShowResultsEditor>[0]['handleUploadELegFiles']
  >(async () => undefined);
  const onOpenELegLightbox = vi.fn<
    Parameters<typeof SpeciesShowResultsEditor>[0]['onOpenELegLightbox']
  >();
  const view = render(
    <SpeciesShowResultsEditor
      baseId="base"
      showName="Fair"
      showPhotoBusyAnimalId={null}
      setShowAnimalIds={setShowAnimalIds}
      showAnimalIds={['a1']}
      legCountByAnimalId={new Map([['a1', 2]])}
      showResultsByAnimalId={{ a1: result('a1') }}
      herdById={new Map([[animal.id, animal]])}
      showDateWithdrawalByAnimalId={new Map()}
      updateAnimalShowResult={updater}
      toggleAnimalShowAward={toggleAnimalShowAward}
      handleUploadELegFiles={handleUploadELegFiles}
      onOpenELegLightbox={onOpenELegLightbox}
      {...overrides}
    />
  );
  return { ...view, captured, updater, setShowAnimalIds, toggleAnimalShowAward, handleUploadELegFiles, onOpenELegLightbox };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesShowResultsEditor', () => {
  it('edits every result field and forwards award/lightbox/removal callbacks', async () => {
    const harness = renderEditor();

    fireEvent.change(screen.getByLabelText('Class placement for Maple'), {
      target: { value: 'Best of Breed' },
    });
    fireEvent.change(screen.getByLabelText('Judge name for Maple'), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByLabelText('Legs Earned'), { target: { value: '99' } });
    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '3.456' } });
    fireEvent.change(screen.getByLabelText('E-Leg Cert #'), { target: { value: 'E-9' } });
    fireEvent.change(screen.getByLabelText('Judge remarks for Maple'), {
      target: { value: 'Great type' },
    });
    fireEvent.change(screen.getByLabelText('Caption for certificate.png'), {
      target: { value: 'Best in show' },
    });

    expect(harness.captured).toHaveLength(7);
    expect(harness.captured[0].classPlacement).toBe('Best of Breed');
    expect(harness.captured[1].judgeName).toBe('Alex');
    expect(harness.captured[2].legsEarned).toBe(20);
    expect(harness.captured[3].pointsEarned).toBe(3.46);
    expect(harness.captured[4].legCertificateNumber).toBe('E-9');
    expect(harness.captured[5].judgeNotes).toBe('Great type');
    expect(harness.captured[6].eLegAttachments[0].caption).toBe('Best in show');

    fireEvent.click(screen.getByRole('button', { name: 'BIS' }));
    expect(harness.toggleAnimalShowAward).toHaveBeenCalledWith('a1', 'BIS');

    fireEvent.click(screen.getByTitle('View full E-Leg certificate'));
    expect(harness.onOpenELegLightbox).toHaveBeenCalledWith({
      imageUrl: 'data:image/png;base64,FULL',
      title: 'Maple — Fair',
      subtitle: 'certificate.png',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove certificate.png' }));
    expect(harness.captured).toHaveLength(8);
    expect(harness.captured[7].eLegAttachments).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Remove from Show' }));
    expect(harness.setShowAnimalIds).toHaveBeenCalled();
    expect(harness.setShowAnimalIds.mock.calls[0][0](['a1', 'a2'])).toEqual(['a2']);

    const file = new File(['x'], 'cert.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Attach E-Leg Photo'), { target: { files: [file] } });
    expect(harness.handleUploadELegFiles).toHaveBeenCalledWith('a1', expect.anything());
  });

  it('handles empty points, blank uploads and missing optional data with fallbacks', () => {
    const animal = makeAnimal('a1', { name: '', tattoo: '', breed: 'Lop', variety: '' });
    const harness = renderEditor({
      showAnimalIds: ['a1', 'missing'],
      showResultsByAnimalId: {},
      herdById: new Map([[animal.id, animal]]),
      showPhotoBusyAnimalId: 'a1',
      showName: '',
      legCountByAnimalId: undefined,
      showDateWithdrawalByAnimalId: new Map([
        [
          'missing',
          {
            animalId: 'missing',
            isActive: true,
            medicationSummary: 'Penicillin',
            clearDateIso: '',
            daysRemaining: 2,
            countdownLabel: '',
            shortCountdownLabel: '',
            activeLogs: [],
          } satisfies AnimalWithdrawalEvaluation,
        ],
      ]),
    });

    expect(screen.getByText(/Lop · Current legs/)).toBeTruthy();
    expect(screen.getByText('Withdrawal Hold (Penicillin)')).toBeTruthy();
    expect(screen.getByText('missing')).toBeTruthy();
    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '3' } });
    expect(harness.captured[0].pointsEarned).toBe(3);
    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '0' } });
    expect(harness.captured[1].pointsEarned).toBeUndefined();

    expect(screen.getByText('Compressing...')).toBeTruthy();
    fireEvent.change(screen.getAllByLabelText('Attach E-Leg Photo')[0], { target: { files: null } });
    expect(harness.handleUploadELegFiles).toHaveBeenCalledWith('missing', null);
  });

  it('uses attachment fallbacks for lightbox and images and disables upload when full', () => {
    const noCaptionOrData = attachment({
      id: 'att-empty',
      fileName: 'raw.jpg',
      dataUrl: '',
      thumbnailDataUrl: 'data:image/png;base64,ONLYTHUMB',
      caption: '',
    });
    const harness = renderEditor({
      showAnimalIds: ['missing'],
      showResultsByAnimalId: {
        missing: result('missing', { eLegAttachments: [noCaptionOrData] }),
      },
      herdById: new Map(),
      showName: '',
      showPhotoBusyAnimalId: null,
    });

    fireEvent.click(screen.getByTitle('View full E-Leg certificate'));
    expect(harness.onOpenELegLightbox).toHaveBeenCalledWith({
      imageUrl: 'data:image/png;base64,ONLYTHUMB',
      title: 'Animal — Show E-Leg',
      subtitle: 'raw.jpg',
    });
    expect(screen.getByRole('img', { name: 'raw.jpg' }).getAttribute('src')).toBe(
      'data:image/png;base64,ONLYTHUMB'
    );
  });

  it('renders the default result when an entered animal has no stored record and hides vault when empty', () => {
    const full = Array.from({ length: 6 }, (_, index) => attachment({ id: `att-${index}` }));
    renderEditor({
      showAnimalIds: ['a1'],
      showResultsByAnimalId: {
        a1: result('a1', { eLegAttachments: full, pointsEarned: undefined, judgeName: undefined }),
      },
    });
    expect(screen.getByLabelText('Attach E-Leg Photo')).toHaveProperty('disabled', true);
    expect(screen.getByText('E-Leg Certificate Vault (6/6)')).toBeTruthy();
    cleanup();

    const empty = renderEditor({
      showAnimalIds: ['a2'],
      showResultsByAnimalId: {},
      herdById: new Map(),
    });
    expect(screen.getByText('E-Leg Certificate Vault (0/6)')).toBeTruthy();
    expect(screen.getByLabelText('Class placement for a2')).toBeTruthy();
    cleanup();
    renderEditor({
      showAnimalIds: [],
      showResultsByAnimalId: {},
      herdById: new Map(),
    });
    expect(screen.queryByText(/Entered Animal Placements/)).toBeNull();
  });
});
