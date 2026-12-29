// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the empty-workspace notice shown under a deep-linked page when the
 * workspace has no records yet.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `EmptyWorkspaceNotice`'s accessible heading and its
 * Open Getting Started button.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmptyWorkspaceNotice } from '../EmptyWorkspaceNotice';

afterEach(cleanup);

describe('EmptyWorkspaceNotice', () => {
  it('names the empty workspace under its own heading and explains where setup happens', () => {
    render(<EmptyWorkspaceNotice onOpenWizard={() => undefined} />);

    const section = screen.getByRole('region', { name: 'This workspace is empty' });
    expect(section).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'This workspace is empty' })).toBeTruthy();
    expect(
      screen.getByText(/Pages that list your animals fill in once the workspace has records/)
    ).toBeTruthy();
  });

  it('calls onOpenWizard once when Open Getting Started is pressed', () => {
    const onOpenWizard = vi.fn();
    render(<EmptyWorkspaceNotice onOpenWizard={onOpenWizard} />);

    const button = screen.getByRole('button', { name: 'Open Getting Started' });
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onOpenWizard).toHaveBeenCalledTimes(1);
  });
});
