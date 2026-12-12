// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins what every dialog shell must do: announce itself, take the focus ref,
 * and close only when the backdrop itself is clicked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused test for `DialogShell`. It asserts the one dialog element, the accessible-name passthrough,
 * the backdrop-only dismissal, the no-handler case and the ref handoff from `useAccessibleDialog`.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RefObject } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DialogShell } from '../DialogShell';

afterEach(cleanup);

describe('DialogShell', () => {
  it('renders one modal dialog element carrying the call site classes', () => {
    render(
      <DialogShell className="fixed inset-0 z-50" ariaLabel="Example">
        <p>Panel</p>
      </DialogShell>
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.tagName).toBe('DIV');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.className).toBe('fixed inset-0 z-50');
    expect(dialog.tabIndex).toBe(-1);
    expect(dialog.contains(screen.getByText('Panel'))).toBe(true);
  });

  it('passes aria-label and aria-labelledby through unchanged', () => {
    render(
      <DialogShell className="overlay" ariaLabel="Prompts Directory">
        <span id="dialog-heading">Heading</span>
      </DialogShell>
    );
    expect(screen.getByRole('dialog', { name: 'Prompts Directory' })).toBeTruthy();

    cleanup();
    render(
      <DialogShell className="overlay" ariaLabelledBy="dialog-heading">
        <span id="dialog-heading">Heading</span>
      </DialogShell>
    );
    const labelled = screen.getByRole('dialog', { name: 'Heading' });
    expect(labelled.getAttribute('aria-labelledby')).toBe('dialog-heading');
    expect(labelled.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps one name when a call site passes both a label and a heading id', () => {
    render(
      <DialogShell className="overlay" ariaLabel="Register Rabbit" ariaLabelledBy="dialog-heading">
        <span id="dialog-heading">Register Rabbit</span>
      </DialogShell>
    );
    const dialog = screen.getByRole('dialog', { name: 'Register Rabbit' });
    // Two names on one element is the bug: the heading id wins in some browsers and the label in
    // others, and a missing heading id leaves the dialog with no name at all.
    expect(dialog.getAttribute('aria-labelledby')).toBe('dialog-heading');
    expect(dialog.hasAttribute('aria-label')).toBe(false);
  });

  it('omits tabIndex when a call site never set it', () => {
    render(
      <DialogShell className="overlay" tabIndex={null} ariaLabel="Inner dialog">
        <p>Panel</p>
      </DialogShell>
    );
    expect(screen.getByRole('dialog').hasAttribute('tabindex')).toBe(false);
  });

  it('dismisses on a click on the backdrop itself, not on the panel', () => {
    const onBackdropDismiss = vi.fn();
    render(
      <DialogShell className="overlay" ariaLabel="Example" onBackdropDismiss={onBackdropDismiss}>
        <p>Panel</p>
      </DialogShell>
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.click(screen.getByText('Panel'));
    expect(onBackdropDismiss).not.toHaveBeenCalled();
    fireEvent.click(dialog);
    expect(onBackdropDismiss).toHaveBeenCalledTimes(1);
  });

  it('attaches the focus ref the accessible-dialog hook returns', () => {
    const dialogRef: RefObject<HTMLDivElement | null> = { current: null };
    render(
      <DialogShell dialogRef={dialogRef} className="overlay" ariaLabel="Example">
        <p>Panel</p>
      </DialogShell>
    );
    expect(dialogRef.current).toBe(screen.getByRole('dialog'));
  });
});
