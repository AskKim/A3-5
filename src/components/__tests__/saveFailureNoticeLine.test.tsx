// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The short "Not saved." line next to the save control, and its button that
 * jumps to and focuses the full warning banner at the top of the page.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real `SaveFailureNotice` with the save-failure store,
 * checks scope filtering and the banner scroll/focus behaviour with and without a banner present.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { clearSaveFailureNotice, recordSaveFailure } from '../../app/saveFailureNoticeStore';

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
  document.body.innerHTML = '';
});

describe('SaveFailureNotice', () => {
  it('draws only in its own save area and returns null after the notice clears', () => {
    act(() => recordSaveFailure('save location R-04'));
    const { rerender } = render(<SaveFailureNotice scope="tasks" />);
    expect(screen.queryByRole('alert')).toBeNull();

    rerender(<SaveFailureNotice scope="cages" />);
    expect(screen.getByRole('alert').textContent).toContain('Not saved.');
    expect(screen.getByRole('button', { name: 'Open the warning' })).toBeTruthy();

    act(() => clearSaveFailureNotice());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('scrolls to and focuses the full warning banner when it exists, and is a quiet no-op when it does not', () => {
    act(() => recordSaveFailure('save location R-04'));
    render(<SaveFailureNotice scope="cages" />);
    const openWarning = screen.getByRole('button', { name: 'Open the warning' });

    expect(() => fireEvent.click(openWarning)).not.toThrow();

    const banner = document.createElement('div');
    banner.setAttribute('data-save-failure-banner', '');
    banner.tabIndex = -1;
    const scrollIntoView = vi.fn();
    banner.scrollIntoView = scrollIntoView;
    document.body.appendChild(banner);

    fireEvent.click(openWarning);

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    expect(document.activeElement).toBe(banner);
  });
});
