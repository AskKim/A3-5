// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The documentation screen shows no guide content until the guides are written, so this pins the
 * honest state: the dialog opens under its name, says it is not built yet, shows no species guide, and
 * closes from its button or its backdrop.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { DOCS_SECTION_PLACEHOLDER, HelpDocumentationModal } from '../HelpDocumentationModal';

afterEach(cleanup);

const profiles = buildFullPredefinedSampleSnapshot().speciesProfiles;

function renderModal(activeSpeciesName?: string) {
  const onClose = vi.fn();
  const view = render(
    <HelpDocumentationModal
      speciesProfiles={profiles}
      activeSpeciesName={activeSpeciesName}
      onClose={onClose}
    />,
  );
  return { ...view, onClose };
}

describe('HelpDocumentationModal', () => {
  it('says the section is not built yet and shows no species guide', () => {
    renderModal();

    expect(
      screen.getByRole('dialog', { name: 'Documentation & Species Guides' }),
    ).toBeTruthy();
    expect(screen.getByText(DOCS_SECTION_PLACEHOLDER)).toBeTruthy();
    expect(
      screen.queryByText('Per-Species Breeding & Management Guides'),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /^Species Guides \(/ })).toBeNull();
  });

  it('closes from the close button', () => {
    const { onClose } = renderModal();

    fireEvent.click(
      screen.getByLabelText('Close documentation and species guides'),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the backdrop is clicked, but not when the panel is', () => {
    const { container, onClose } = renderModal();

    fireEvent.click(screen.getByText(DOCS_SECTION_PLACEHOLDER));
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = container.firstElementChild;
    if (!backdrop) throw new Error('the modal rendered no backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
