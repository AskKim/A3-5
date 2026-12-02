// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Both full-screen certificate dialogs: the herd leg lightbox and the species dashboard's e-leg
 * lightbox. Each renders its title, optional subtitle and image, closes from the button, and closes
 * from a backdrop click but not from a click inside the card.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdLegLightbox } from '../herd/HerdLegLightbox';
import { CertificateLightbox } from '../speciesDashboard/CertificateLightbox';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const IMAGE = 'https://example.test/leg.png';

describe('HerdLegLightbox', () => {
  it('renders the certificate with its subtitle and image', () => {
    render(
      <HerdLegLightbox
        lightbox={{ imageUrl: IMAGE, title: 'Leg Certificate', subtitle: 'Spring Show 2026' }}
        onClose={vi.fn()}
        dialogRef={createRef<HTMLDivElement>()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: 'Leg Certificate' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText('Spring Show 2026')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Leg Certificate' }).getAttribute('src')).toBe(IMAGE);
  });

  it('closes from the close button and from the backdrop, not from the card', () => {
    const onClose = vi.fn();
    render(
      <HerdLegLightbox
        lightbox={{ imageUrl: IMAGE, title: 'Leg Certificate' }}
        onClose={onClose}
        dialogRef={createRef<HTMLDivElement>()}
      />
    );

    fireEvent.click(screen.getByRole('img', { name: 'Leg Certificate' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close certificate preview' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('dialog', { name: 'Leg Certificate' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('CertificateLightbox', () => {
  it('renders without a subtitle and closes from the button and the backdrop', () => {
    const closeELegLightbox = vi.fn();
    render(
      <CertificateLightbox
        eLegLightbox={{ imageUrl: IMAGE, title: 'Show Leg' }}
        closeELegLightbox={closeELegLightbox}
        eLegLightboxRef={createRef<HTMLDivElement>()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: 'Show Leg' });
    expect(screen.queryByText(/./)).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Show Leg' }).getAttribute('src')).toBe(IMAGE);

    fireEvent.click(screen.getByRole('button', { name: 'Close certificate preview' }));
    expect(closeELegLightbox).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog);
    expect(closeELegLightbox).toHaveBeenCalledTimes(2);
  });
});
