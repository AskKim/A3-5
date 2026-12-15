// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The placed notice must stay readable, wait while the keeper scrolls or the screen is busy, and
 * never time out a real error. These are the timing rules the four screen tests rely on.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActionNotice } from '../ActionNotice';
import { ACTION_NOTICE_MIN_MS, useActionNotice } from '../../utils/useActionNotice';

function Probe({ paused = false }: { paused?: boolean }) {
  const { notice, showSuccess, showError, dismiss } = useActionNotice({ paused });
  return (
    <>
      <button type="button" onClick={() => showSuccess('Saved 6 live / 1 stillborn for Willow.')}>
        success
      </button>
      <button type="button" onClick={() => showError('Could not save the kindling for Willow.')}>
        error
      </button>
      <ActionNotice notice={notice} onDismiss={dismiss} />
    </>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useActionNotice', () => {
  it('keeps a success notice readable for the minimum and pauses while scrolling', () => {
    render(<Probe />);
    fireEvent.click(screen.getByText('success'));
    expect(screen.getByRole('status')).toBeTruthy();

    act(() => vi.advanceTimersByTime(ACTION_NOTICE_MIN_MS - 1000));
    expect(screen.getByRole('status')).toBeTruthy();

    fireEvent.scroll(window);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('status')).toBeTruthy();

    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(ACTION_NOTICE_MIN_MS));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('waits while the screen is busy, then resumes the readable time', () => {
    const view = render(<Probe paused />);
    fireEvent.click(screen.getByText('success'));
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByRole('status')).toBeTruthy();

    view.rerender(<Probe paused={false} />);
    act(() => vi.advanceTimersByTime(ACTION_NOTICE_MIN_MS));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('keeps a real error until the keeper dismisses it', () => {
    render(<Probe />);
    fireEvent.click(screen.getByText('error'));
    expect(screen.getByRole('alert').textContent).toContain('Could not save the kindling');
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
