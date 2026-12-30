// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The per-animal show results rows and E-Leg vault: placements, awards, points, remarks, uploads,
 * previews, captions, removals, withdrawal holds, and attachment limits.
 */

import type { ComponentProps } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '@askkim/pedigree-shows/showResults';
import type {
  Animal,
  ShowAnimalResult,
  ShowELegAttachment,
} from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';

function attachment(id: string, extra: Partial<ShowELegAttachment> = {}): ShowELegAttachment {
  return {
    id,
    fileName: `${id}.jpg`,
    dataUrl: `data:${id}`,
    thumbnailDataUrl: `thumb:${id}`,
    width: 800,
    height: 600,
    storedBytes: 2048,
    caption: '',
    ...extra,
  } as unknown as ShowELegAttachment;
}

function result(animalId: string, extra: Partial<ShowAnimalResult> = {}): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeName: '',
    judgeNotes: '',
    legsEarned: 0,
    pointsEarned: undefined,
    legCertificateNumber: '',
    eLegAttachments: [],
    ...extra,
  };
}

const a1 = makeAnimal('a1', { name: 'Maple', tattoo: 'M1', variety: 'Red', legsCount: 2 });
const a2 = makeAnimal('a2', { name: 'Juniper', tattoo: '', variety: '', breed: 'New Zealand', legsCount: 0 });

function baseProps(overrides: Record<string, unknown> = {}) {
  const results = {
    a1: result('a1', {
      classPlacement: '1st',
      awards: ['BOB'],
      judgeName: 'Judge A',
      judgeNotes: 'Nice coat',
      legsEarned: 1,
      pointsEarned: 2.5,
      legCertificateNumber: 'E-1',
      eLegAttachments: [attachment('att1', { caption: 'Front' })],
    }),
    ...((overrides.showResultsByAnimalId as Record<string, ShowAnimalResult> | undefined) ?? {}),
  };
  const updateAnimalShowResult = vi.fn(
    (animalId: string, updater: (prev: ShowAnimalResult) => ShowAnimalResult) => {
      results[animalId as keyof typeof results] =
        updater(results[animalId as keyof typeof results] ?? result(animalId)) as never;
    }
  );
  const toggleAnimalShowAward = vi.fn();
  const handleUploadELegFiles = vi.fn(async () => undefined);
  const onOpenELegLightbox = vi.fn();
  const setShowAnimalIds = vi.fn();
  const props = {
    baseId: 'show-1',
    showName: 'County Fair',
    showPhotoBusyAnimalId: null,
    showAnimalIds: ['a1', 'a2'],
    setShowAnimalIds,
    legCountByAnimalId: new Map([['a1', 4]]),
    showResultsByAnimalId: results,
    herdById: new Map<string, Animal>([
      ['a1', a1],
      ['a2', a2],
    ]),
    showDateWithdrawalByAnimalId: new Map([
      ['a1', { isActive: true, medicationSummary: 'Ivermectin' }],
    ]),
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
    onOpenELegLightbox,
    ...overrides,
  };
  return {
    props,
    results,
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
    onOpenELegLightbox,
    setShowAnimalIds,
  };
}

type Props = ComponentProps<typeof SpeciesShowResultsEditor>;

afterEach(() => cleanup());

describe('SpeciesShowResultsEditor', () => {
  it('renders nothing when no animals are entered', () => {
    const { props } = baseProps({ showAnimalIds: [] });
    const { container } = render(<SpeciesShowResultsEditor {...(props as unknown as Props)} />);
    expect(container.textContent).toBe('');
  });

  it('shows names, varieties, leg counts, withdrawal holds and fallbacks for missing data', () => {
    const { props } = baseProps();
    render(<SpeciesShowResultsEditor {...(props as unknown as Props)} />);
    expect(screen.getByText('Maple (M1)')).toBeTruthy();
    expect(screen.getByText(/Red · Current legs: 4/)).toBeTruthy();
    expect(screen.getByText('Withdrawal Hold (Ivermectin)')).toBeTruthy();
    expect(screen.getByText('Juniper (No ID)')).toBeTruthy();
    expect(screen.getByText(/New Zealand · Current legs: 0/)).toBeTruthy();
    expect(screen.getByText('E-Leg Certificate Vault (1/6)')).toBeTruthy();

    cleanup();
    const missing = baseProps({
      showAnimalIds: ['ghost'],
      herdById: new Map(),
      showResultsByAnimalId: {},
    });
    render(<SpeciesShowResultsEditor {...(missing.props as unknown as Props)} />);
    expect(screen.getByText('ghost')).toBeTruthy();
    expect(screen.getByLabelText('Class placement for ghost')).toBeTruthy();
  });

  it('edits placement, judge fields, legs, points, certificate and remarks', () => {
    const { props, results, updateAnimalShowResult } = baseProps();
    render(<SpeciesShowResultsEditor {...(props as unknown as Props)} />);

    fireEvent.change(screen.getByLabelText('Class placement for Maple'), {
      target: { value: '2nd' },
    });
    fireEvent.change(screen.getByLabelText('Judge name for Maple'), { target: { value: 'Judge B' } });
    fireEvent.change(screen.getAllByLabelText('Legs Earned')[0], { target: { value: '99' } });
    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '3.456' } });
    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '' } });
    fireEvent.change(screen.getAllByLabelText('E-Leg Cert #')[0], { target: { value: 'E-2' } });
    fireEvent.change(screen.getByLabelText('Judge remarks for Maple'), {
      target: { value: 'Great type' },
    });
    expect(updateAnimalShowResult).toHaveBeenCalledTimes(7);
    expect(results.a1.classPlacement).toBe('2nd');
    expect(results.a1.judgeName).toBe('Judge B');
    expect(results.a1.legsEarned).toBe(20);
    expect(results.a1.pointsEarned).toBeUndefined();
    expect(results.a1.legCertificateNumber).toBe('E-2');
    expect(results.a1.judgeNotes).toBe('Great type');

    fireEvent.change(screen.getAllByLabelText('Show Points')[0], { target: { value: '3.456' } });
    expect(results.a1.pointsEarned).toBe(3.46);
    fireEvent.change(screen.getAllByLabelText('Legs Earned')[0], { target: { value: '-5' } });
    expect(results.a1.legsEarned).toBe(0);
  });

  it('toggles awards, removes animals, uploads photos and previews or edits attachments', async () => {
    const { props, results, toggleAnimalShowAward, setShowAnimalIds, handleUploadELegFiles, onOpenELegLightbox } =
      baseProps();
    render(<SpeciesShowResultsEditor {...(props as unknown as Props)} />);

    const bob = screen.getAllByRole('button', { name: 'BOB' })[0];
    expect(bob.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(bob);
    expect(toggleAnimalShowAward).toHaveBeenCalledWith('a1', 'BOB');

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove from Show' })[0]);
    const updater = setShowAnimalIds.mock.calls[0][0] as (prev: string[]) => string[];
    expect(updater(['a1', 'a2'])).toEqual(['a2']);

    fireEvent.click(screen.getByTitle('View full E-Leg certificate'));
    expect(onOpenELegLightbox).toHaveBeenCalledWith({
      imageUrl: 'data:att1',
      title: 'Maple — County Fair',
      subtitle: 'Front',
    });

    fireEvent.change(screen.getByLabelText('Caption for att1.jpg'), { target: { value: 'Back' } });
    expect(results.a1.eLegAttachments[0].caption).toBe('Back');

    const file = new File(['x'], 'cert.jpg', { type: 'image/jpeg' });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fireEvent.change(fileInput);
    expect(handleUploadELegFiles).toHaveBeenCalledWith('a1', [file]);

    fireEvent.click(screen.getByRole('button', { name: 'Remove att1.jpg' }));
    await waitFor(() => expect(results.a1.eLegAttachments).toEqual([]));
  });

  it('shows the busy upload state and disables the picker at the attachment cap', () => {
    const { props } = baseProps({ showPhotoBusyAnimalId: 'a1' });
    render(<SpeciesShowResultsEditor {...(props as unknown as Props)} />);
    expect(screen.getByText('Compressing...')).toBeTruthy();
    const busyInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(busyInput.disabled).toBe(true);

    cleanup();
    const full = baseProps({
      showPhotoBusyAnimalId: null,
      showResultsByAnimalId: {
        a1: result('a1', {
          eLegAttachments: Array.from(
            { length: MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT - 1 },
            (_, index) => attachment(`att-${index}`)
          ),
        }),
      },
    });
    render(<SpeciesShowResultsEditor {...(full.props as unknown as Props)} />);
    expect(
      screen.getByText(
        `E-Leg Certificate Vault (${MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT - 1}/${MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT})`
      )
    ).toBeTruthy();
  });
});
