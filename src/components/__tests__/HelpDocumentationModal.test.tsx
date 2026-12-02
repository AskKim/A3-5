// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The help modal is the only documentation a keeper has offline, so the states that decide what
 * they can reach are pinned here: closing by button or backdrop, the three section filters, the
 * per-species accordions (including the species they are currently working in) and Expand/Collapse
 * All.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { HelpDocumentationModal } from '../HelpDocumentationModal';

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

const speciesAccordion = (name: string): HTMLButtonElement =>
  screen.getByRole('button', { name: new RegExp(`^${name}\\b`) });

describe('HelpDocumentationModal', () => {
  it('closes from the close button', () => {
    const { onClose } = renderModal();
    expect(
      screen.getByRole('dialog', { name: 'Documentation & Species Guides' }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByLabelText('Close documentation and species guides'),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the backdrop is clicked, but not when the panel is', () => {
    const { container, onClose } = renderModal();

    fireEvent.click(screen.getByText('Works 100% offline on device'));
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = container.firstElementChild;
    if (!backdrop) throw new Error('the modal rendered no backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('switches between all, app and species documentation', () => {
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'App Features' }));
    expect(
      screen.queryByText('Per-Species Breeding & Management Guides'),
    ).toBeNull();
    expect(
      screen
        .getByRole('button', { name: 'App Features' })
        .getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /^Species Guides \(/ }));
    expect(
      screen.getByText('Per-Species Breeding & Management Guides'),
    ).toBeTruthy();
  });

  it('expands and collapses every species guide', () => {
    renderModal();

    fireEvent.click(screen.getByText('Expand All'));
    for (const profile of profiles) {
      expect(speciesAccordion(profile.name).getAttribute('aria-expanded')).toBe(
        'true',
      );
    }

    fireEvent.click(screen.getByText('Collapse All'));
    for (const profile of profiles) {
      expect(speciesAccordion(profile.name).getAttribute('aria-expanded')).toBe(
        'false',
      );
    }
  });

  it('opens the active species, marks it, and toggles a single accordion', () => {
    const active = profiles[0];
    if (!active) throw new Error('no species profile to start from');
    renderModal(active.name);

    expect(speciesAccordion(active.name).getAttribute('aria-expanded')).toBe(
      'true',
    );
    expect(screen.getByText('Active Tab')).toBeTruthy();

    fireEvent.click(speciesAccordion(active.name));
    expect(speciesAccordion(active.name).getAttribute('aria-expanded')).toBe(
      'false',
    );

    fireEvent.click(speciesAccordion(active.name));
    expect(speciesAccordion(active.name).getAttribute('aria-expanded')).toBe(
      'true',
    );
  });
});
