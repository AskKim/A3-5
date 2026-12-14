// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The copy button is the whole point of the panel: Kim reads the log on a
 * phone and pastes it into a message. This test clicks the button for a three-entry log and checks
 * that every entry arrived as plain text, newest first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `BootLogPanel` renders `@storage/bootLog` and copies through `copyTextWithFallback`. The clipboard
 * is stubbed at `navigator.clipboard.writeText`, which is the first branch of that helper; the
 * textarea fallback is the branch this browser cannot exercise, so it is not claimed here.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beginBoot, finishBoot, readBootLog, recordBootEntry } from '../../storage/bootLog';
import { BootLogPanel } from '../BootLogPanel';

const writes: string[] = [];

beforeEach(() => {
  localStorage.clear();
  writes.length = 0;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) => {
        writes.push(text);
        return Promise.resolve();
      },
    },
  });
});

afterEach(() => {
  cleanup();
});

function seedThreeEntryLog(): void {
  const first = beginBoot('2026-12-13T09:00:00.000Z');
  finishBoot(first.id, { workspaceEmpty: true, rowCount: 0, seconds: 0.6, outcome: 'landed' });
  const second = beginBoot('2026-12-13T09:30:00.000Z');
  recordBootEntry({
    kind: 'notice',
    raised: 'large-workspace',
    message:
      'This workspace holds 23,501 rows. Opening it took 56 seconds on this device.',
    screen: 'home',
    nowIso: '2026-12-13T09:30:20.000Z',
  });
  finishBoot(second.id, { workspaceEmpty: false, rowCount: 23501, seconds: 56, outcome: 'landed' });
}

describe('Boot and crash log panel', () => {
  it('copies the full text of a three-entry log, newest first', async () => {
    seedThreeEntryLog();
    expect(readBootLog()).toHaveLength(3);
    render(<BootLogPanel />);

    fireEvent.click(screen.getByRole('button', { name: /copy the whole log/i }));

    await waitFor(() => expect(writes).toHaveLength(1));
    const copied = writes[0];
    expect(copied).toContain('Boot and crash log — 3 entries, newest first');
    // Newest entry first.
    expect(copied.indexOf('Boot 2')).toBeLessThan(copied.indexOf('Boot 1'));
    expect(copied).toContain('23,501 rows');
    expect(copied).toContain('56 s');
    expect(copied).toContain(
      'This workspace holds 23,501 rows. Opening it took 56 seconds on this device.'
    );
    expect(copied).toContain('Screen: home');
    expect(copied).toContain('empty workspace');
    expect(copied).toContain('landed');
    // The raw ISO stamp is what a keeper pastes, so it must be there for every entry.
    expect(copied).toContain('2026-12-13T09:00:00.000Z');
    expect(copied).toContain('2026-12-13T09:30:00.000Z');

    expect(await screen.findByText(/copied 3 entries as plain text/i)).toBeTruthy();
  });

  it('lists the entries in full on screen, newest first', () => {
    seedThreeEntryLog();
    render(<BootLogPanel />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    // Newest first: the notice was raised at 09:30:20, after that boot opened at 09:30:00.
    expect(items[0].textContent).toContain('large-workspace');
    expect(items[0].textContent).toContain('Opening it took 56 seconds');
    expect(items[1].textContent).toContain('Boot 2');
  });
});
