// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The boot and crash record has to survive the thing it records. These tests
 * throw in the middle of a boot, reload the module with nothing in memory, and read the text back
 * from storage — the same way a keeper's phone would after a crash.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `@storage/bootLog`. Every assertion goes through storage: `readBootLog()` re-parses
 * `localStorage[BOOT_LOG_KEY]`, and the reload case drops the module with `vi.resetModules()` so no
 * in-memory copy can be mistaken for a record that survived.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOOT_LOG_KEY,
  BOOT_LOG_MAX_MESSAGE_CHARS,
  BOOT_LOG_RING_SIZE,
  beginBoot,
  bootLogAsPlainText,
  finishBoot,
  readBootLog,
  recordBootEntry,
} from '../bootLog';

const iso = (seconds: number) => new Date(Date.UTC(2026, 11, 13, 10, 0, seconds)).toISOString();

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('boot log survives the crash it records', () => {
  it('leaves a readable entry when a boot throws mid-hydration, after a reload and the next boot', async () => {
    const boot = beginBoot(iso(0));
    // The hydration throws; the boot effect never reaches `finishBoot`.
    await expect(
      (async () => {
        throw new Error('mid-hydration explosion');
      })()
    ).rejects.toThrow('mid-hydration explosion');

    // Asserted against the stored text, not against anything held in memory.
    const storedText = localStorage.getItem(BOOT_LOG_KEY);
    expect(storedText).toContain(iso(0));
    expect(storedText).toContain(`"bootNumber":${boot.bootNumber}`);

    // A reload: the module starts again with nothing in memory.
    vi.resetModules();
    const reloaded = await import('../bootLog');
    const afterReload = reloaded.readBootLog();
    expect(afterReload).toHaveLength(1);
    expect(afterReload[0]).toMatchObject({ kind: 'boot', outcome: 'started', bootNumber: 1 });

    // The next boot is the one that can tell the story: the previous opening never finished.
    reloaded.beginBoot(iso(300));
    const entries = reloaded.readBootLog();
    expect(entries[0]).toMatchObject({ kind: 'boot', bootNumber: 2, outcome: 'started' });
    expect(entries[1]).toMatchObject({ kind: 'boot', bootNumber: 1, outcome: 'crashed' });
    expect(localStorage.getItem(BOOT_LOG_KEY)).toContain('"outcome":"crashed"');
    expect(reloaded.bootLogAsPlainText()).toContain('crashed');
  });

  it('records a notice in full with the screen it was raised on', () => {
    beginBoot(iso(0));
    recordBootEntry({
      kind: 'notice',
      raised: 'corruption-notice',
      message: 'The saved database could not be opened and was rebuilt from the last good copy. Nothing you saved was deleted.',
      screen: 'herd',
      nowIso: iso(2),
    });

    const entry = readBootLog().find((row) => row.kind === 'notice');
    expect(entry?.raised).toBe('corruption-notice');
    expect(entry?.message).toBe(
      'The saved database could not be opened and was rebuilt from the last good copy. Nothing you saved was deleted.'
    );
    expect(entry?.screen).toBe('herd');
    expect(entry?.bootNumber).toBe(1);
    expect(bootLogAsPlainText()).toContain(
      'Nothing you saved was deleted.'
    );
  });
});

describe('boot log ring', () => {
  it('appends a second boot instead of replacing the first, and drops the oldest past twenty', () => {
    for (let index = 0; index < 25; index += 1) {
      const boot = beginBoot(iso(index));
      finishBoot(boot.id, {
        workspaceEmpty: index === 0,
        rowCount: index * 10,
        seconds: 0.4,
        outcome: 'landed',
      });
    }

    const entries = readBootLog();
    expect(entries).toHaveLength(BOOT_LOG_RING_SIZE);
    // Newest first, and the numbers keep counting: the ring drops rows, not the boot count.
    expect(entries.map((entry) => entry.bootNumber)).toEqual(
      Array.from({ length: BOOT_LOG_RING_SIZE }, (_, index) => 25 - index)
    );
    expect(entries[0]).toMatchObject({ rowCount: 240, outcome: 'landed', seconds: 0.4 });
    expect(entries[BOOT_LOG_RING_SIZE - 1]?.bootNumber).toBe(6);
  });

  it('holds a fixed text cap, so one huge message costs an old entry and never the whole log', () => {
    beginBoot(iso(0));
    for (let index = 0; index < BOOT_LOG_RING_SIZE + 2; index += 1) {
      recordBootEntry({
        kind: 'notice',
        raised: `raised-${index}`,
        message: 'x'.repeat(BOOT_LOG_MAX_MESSAGE_CHARS * 2),
        screen: 'home',
        nowIso: iso(index + 1),
      });
    }

    const stored = localStorage.getItem(BOOT_LOG_KEY) ?? '';
    expect(stored.length).toBeLessThanOrEqual(24_000 + 8_000);
    const entries = readBootLog();
    expect(entries.length).toBeLessThanOrEqual(BOOT_LOG_RING_SIZE);
    expect(entries.length).toBeGreaterThan(0);
    // The newest message is still readable in full, and each stored message is bounded.
    expect(entries[0]?.raised).toBe(`raised-${BOOT_LOG_RING_SIZE + 1}`);
    for (const entry of entries) {
      expect((entry.message ?? '').length).toBeLessThanOrEqual(BOOT_LOG_MAX_MESSAGE_CHARS + 1);
    }
  });

  it('is empty rather than broken when the stored record is not JSON', () => {
    localStorage.setItem(BOOT_LOG_KEY, '{not json');
    expect(readBootLog()).toEqual([]);
    beginBoot(iso(0));
    expect(readBootLog()).toHaveLength(1);
  });

  it('gives two events in the same millisecond distinct ids even when the ring is full', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    let tick = 0;
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        for (let i = 0; i < bytes.length; i += 1) {
          tick = (tick + 17) & 0xff;
          bytes[i] = tick;
        }
        return bytes;
      },
    });
    beginBoot(iso(0));
    for (let index = 0; index < BOOT_LOG_RING_SIZE; index += 1) {
      recordBootEntry({
        kind: 'notice',
        raised: `prefill-${index}`,
        message: 'x',
        nowIso: iso(index + 1),
      });
    }

    const first = recordBootEntry({ kind: 'notice', raised: 'a', message: 'a', nowIso: iso(30) });
    const second = recordBootEntry({ kind: 'notice', raised: 'b', message: 'b', nowIso: iso(31) });

    expect(first.id).toMatch(/^evt-/);
    expect(second.id).toMatch(/^evt-/);
    expect(second.id).not.toBe(first.id);
  });
});
