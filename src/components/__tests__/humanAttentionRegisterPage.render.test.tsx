// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The register page is a tick list, so the suite checks the three things a tick list must do:
 * every section is on the page, a tick survives a remount, and clearing puts every row back. The
 * tier and sign-off fields are data, so the suite also proves they render. The freshness of the
 * rows themselves is `verify:human-register`'s job, not this suite's.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HumanAttentionRegisterPage } from '../HumanAttentionRegisterPage';
import {
  HUMAN_REGISTER_HARD_ITEM_IDS,
  HUMAN_REGISTER_SECTIONS,
} from '../../domain/humanAttentionRegister';

const TICKS_STORAGE_KEY = 'pedigree.humanAttentionRegister.ticks.v1';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(cleanup);

function renderPage() {
  const props = { onBackToAdmin: vi.fn() };
  render(<HumanAttentionRegisterPage {...props} />);
  return props;
}

describe('HumanAttentionRegisterPage', () => {
  it('renders the title, every section and the two tiers', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: /Human attention/i })).toBeTruthy();
    // Sections live in the register, so a section that is added or retired (its plan closed) moves
    // this assertion with it instead of leaving a hard-coded title that only the data knows is gone.
    for (const section of HUMAN_REGISTER_SECTIONS) {
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeTruthy();
    }
    expect(
      screen.getByRole('heading', { level: 2, name: /Hard and soft rows/i })
    ).toBeTruthy();
    expect(screen.getAllByText(/^hard$/).length).toBeGreaterThanOrEqual(
      HUMAN_REGISTER_HARD_ITEM_IDS.length
    );
  });

  it('marks the signed-off rows without hiding them', () => {
    renderPage();

    // Four rows carry the sign-off history migrated out of the retired sign-off file.
    expect(screen.getAllByText('signed off').length).toBe(4);
    expect(screen.getByText(/Press the release workflow/i)).toBeTruthy();
  });

  it('tracks a tick across a remount and keeps it in local storage', () => {
    renderPage();

    const row = screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i });
    expect((row as HTMLInputElement).checked).toBe(false);

    fireEvent.click(row);
    expect((row as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();
    expect(window.localStorage.getItem(TICKS_STORAGE_KEY)).toContain('release-human-testing');

    cleanup();
    renderPage();
    const restored = screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i });
    expect((restored as HTMLInputElement).checked).toBe(true);
  });

  it('clears every tick and returns to the untouched list', () => {
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Add the four Android signing secrets/i }));
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear ticks/i }));
    expect(screen.getByText(/[012] of \d+ owner rows ticked on this device/i)).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', {
        name: /Exercise the \d+ module surfaces/i,
      }) as HTMLInputElement).checked
    ).toBe(false);
  });

  it('returns to Admin from the back button', () => {
    const props = renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(props.onBackToAdmin).toHaveBeenCalledTimes(1);
  });
});
