// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A screen shows one navigation. The top links and the phone bar never appear
 * together.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DEFECT "TWO NAVS": the phone bar carried `display: grid` as an inline style, and an inline style
 * outranks the `md:hidden` utility, so a wide screen drew the bottom bar under the header's Primary
 * Navigation. jsdom has no breakpoints, so the check holds the cause instead of the symptom: the bar
 * must keep `display` in the class list where the breakpoint can win, and the two landmarks must
 * keep distinct names.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobileBottomNav } from '../MobileBottomNav';
import { PrimaryNav } from '../PrimaryNav';

afterEach(cleanup);

describe('the shell navigation landmarks', () => {
  it('leaves the phone bar able to hide at the desktop breakpoint', () => {
    render(<MobileBottomNav route="herd" onNavigate={vi.fn()} />);

    const bar = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    // The regression was an inline `display`, which no `md:hidden` can override.
    expect(bar.style.display).toBe('');
    expect(bar.className).toContain('md:hidden');
    expect(bar.className).toContain('grid');
    // The track count still fills the bar, so this is a moved style, not a dropped one.
    expect(bar.style.gridTemplateColumns).toMatch(/^repeat\(\d+, minmax\(0(px)?, 1fr\)\)$/);
  });

  it('gives the top links and the phone bar their own names', () => {
    render(
      <>
        <PrimaryNav route="herd" onNavigate={vi.fn()} />
        <MobileBottomNav route="herd" onNavigate={vi.fn()} />
      </>
    );

    expect(screen.getByRole('navigation', { name: 'Primary Navigation' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' })).toBeTruthy();
    // One of the two is the desktop-only bar and the other the phone-only bar; a name shared by
    // both would leave a screen reader with two landmarks it cannot tell apart.
    expect(screen.getAllByRole('navigation')).toHaveLength(2);
  });
});
