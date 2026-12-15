// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * NAV-UNIFY-1: one shared back control for every keeper-facing sub-screen.
 *
 * PART 1 — FOR HUMANS: Every screen's way back is the same control, same look, 44 px tall, at
 * the top-left of the screen's top bar. It says `Back` when it returns to the one obvious parent
 * screen, and `Back to <Place>` when the place is not the obvious parent.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pins the label rule (`backControlLabel`), the shared shape (`data-back-control`,
 * `min-h-[44px]`) and the top-left placement contract: inside a screen top bar the control comes
 * before the screen's heading. Screen tests assert the same contract where each screen mounts it.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackControl, backControlLabel } from '../BackControl';

afterEach(cleanup);

describe('BackControl label rule', () => {
  it('says Back when it returns to the one obvious parent screen', () => {
    expect(backControlLabel()).toBe('Back');
    expect(backControlLabel('')).toBe('Back');
    expect(backControlLabel('   ')).toBe('Back');
  });

  it('says Back to <Place> when the place is not the obvious parent', () => {
    expect(backControlLabel('Rabbit Hub')).toBe('Back to Rabbit Hub');
    expect(backControlLabel('All Species')).toBe('Back to All Species');
    expect(backControlLabel('Settings')).toBe('Back to Settings');
    expect(backControlLabel(' Rabbit Hub ')).toBe('Back to Rabbit Hub');
  });

  it('renders the shared 44px control at the top-left of a screen top bar', () => {
    const onBack = vi.fn();
    render(
      <header data-testid="top-bar">
        <div>
          <BackControl onBack={onBack} />
        </div>
        <h1>Bench · Rabbit</h1>
      </header>
    );

    const button = screen.getByRole('button', { name: 'Back' });
    expect(button.getAttribute('data-back-control')).toBe('');
    expect(button.className).toContain('min-h-[44px]');
    // Top-left: it sits before the heading it belongs to.
    const heading = screen.getByRole('heading', { name: 'Bench · Rabbit' });
    expect(
      button.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    fireEvent.click(button);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('puts the place on the same control when the destination is not the obvious parent', () => {
    const onBack = vi.fn();
    render(<BackControl place="Rabbit Hub" onBack={onBack} />);

    const button = screen.getByRole('button', { name: 'Back to Rabbit Hub' });
    expect(button.getAttribute('data-back-control')).toBe('');
    expect(button.className).toContain('min-h-[44px]');
    fireEvent.click(button);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
