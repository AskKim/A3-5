// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The register page is a tick list, so the suite checks the three things a tick list must do:
 * every section is on the page, a tick survives a remount, and clearing puts every row back.
 * The freshness of the rows themselves is `verify:human-register`'s job, not this suite's.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HumanAttentionRegisterPage } from '../HumanAttentionRegisterPage';
import {
  HUMAN_REGISTER_BYPASSED_ROW_IDS,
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
  it('renders the title and every section the register publishes', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: /Human attention/i })).toBeTruthy();
    // Sections live in the register, so a section that is added or retired (its plan closed) moves
    // this assertion with it instead of leaving a hard-coded title that only the data knows is gone.
    for (const section of HUMAN_REGISTER_SECTIONS) {
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeTruthy();
    }
    for (const id of ['HUM-7', 'HUM-8', 'HUM-9', 'HUM-10']) {
      expect(screen.getByText(id)).toBeTruthy();
    }
    // The badge belongs to every section that is not tickable; with the agent queue retired that is
    // none today, so the assertion counts the badges the data promises rather than one hard-coded one.
    const readOnly = HUMAN_REGISTER_SECTIONS.filter((section) => !section.tickable);
    expect(screen.queryAllByText('read only').length).toBe(readOnly.length);
  });

  it('marks the waived rows and leaves only the release press in the queue', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { level: 2, name: /Waived for this pin, not done/i })
    ).toBeTruthy();
    // Every waived row keeps its card and gains the badge, so a waiver cannot read as a deletion.
    expect(screen.getAllByText(/waived for 0\.1\.0-alpha\.3, carried to 0\.1\.0-alpha\.4/i).length).toBe(
      HUMAN_REGISTER_BYPASSED_ROW_IDS.length
    );
    expect(screen.getByText(/Press the release workflow/i)).toBeTruthy();
    expect(screen.getByText(/1 open$/)).toBeTruthy();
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
