// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * WO-73: the Sale Sheet preview modal — live options, the offline preview, the sample-animal
 * warning, the download action and Escape close.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

import { downloadTextFile } from '@utils/webFileActions';
import { HerdSaleSheetModal } from '../herd/HerdSaleSheetModal';
import { makeAnimal, makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';

const buck = makeAnimal('buck-1', {
  name: 'Briar Patch Comet',
  tattoo: 'BPC3',
  sex: 'Male',
  breed: 'New Zealand',
  variety: 'Chestnut',
  birthDateIso: '2025-01-01',
  askingPriceCents: 15_000,
  notes: 'PRIVATE BARN NOTE: keeps chewing the hutch.',
});
const doe = makeAnimal('doe-1', {
  name: 'Briar Patch Blossom',
  tattoo: 'BPB4',
  sex: 'Female',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2025-06-01',
  askingPriceCents: 12_000,
});
const sample = makeAnimal('seed-rabbit-1', { name: 'Sample Comet' });

function buildSnapshot(overrides: Record<string, unknown> = {}) {
  return makeEmptySnapshot({
    settings: makeSettings({
      workspaceName: 'Briar Patch Homestead',
      breederName: 'Kim',
      breederEmail: 'kim@example.org',
      breederPhone: '(555) 234-5678',
    }),
    animals: [buck, doe, sample],
    ...overrides,
  });
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('HerdSaleSheetModal', () => {
  it('previews the sheet, toggles options, downloads and closes on Escape', async () => {
    const onClose = vi.fn();
    render(
      <HerdSaleSheetModal
        snapshot={buildSnapshot()}
        selectedIds={['buck-1', 'doe-1']}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Sale Sheet (2 animals)' })).toBeTruthy();
    const preview = screen.getByTitle('Sale sheet preview') as HTMLIFrameElement;
    const first = preview.getAttribute('srcdoc') ?? '';
    expect(first).toContain('Briar Patch Homestead — Available Animals');
    expect(first).toContain('$150.00');
    expect(first).toContain('COI ');
    expect(first).toContain('Kim · (555) 234-5678 · kim@example.org');
    expect(first).not.toContain('PRIVATE BARN NOTE');

    fireEvent.click(screen.getByLabelText('Include price'));
    expect(preview.getAttribute('srcdoc')).not.toContain('$150.00');

    fireEvent.click(screen.getByLabelText('Include COI badge'));
    expect(preview.getAttribute('srcdoc')).not.toContain('COI ');

    fireEvent.click(screen.getByLabelText('Include 3-generation pedigree'));
    expect(preview.getAttribute('srcdoc')).toContain('Three-generation pedigree');

    const download = screen.getByRole('button', { name: 'Download .HTML Sheet' });
    fireEvent.click(download);
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));
    const [filename, html, mime] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(filename).toMatch(/^briar-patch-homestead-available-animals-\d{4}-\d{2}-\d{2}\.html$/);
    expect(html).toContain('<article class="card">');
    expect(mime).toBe('text/html');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('names sample animals in the preview status', () => {
    render(
      <HerdSaleSheetModal
        snapshot={buildSnapshot()}
        selectedIds={['buck-1', 'seed-rabbit-1']}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('status').textContent).toContain('Sample Comet');
    expect(screen.getByTitle('Sale sheet preview').getAttribute('srcdoc')).toContain(
      'Sample records included:'
    );
  });
});
