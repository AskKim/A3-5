/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Manual Offline is one state that the app draws in two shapes — a sentence bar
 * on a phone and a short pill in the desktop header. This test holds the two shapes to one account of
 * that state: both name Manual Offline, both say the keeper's work is saved here, and the bar keeps
 * the one detail the pill drops, that the app holds its network actions. It failed on the words
 * before 2026-12-14, where the pill said a bare `App Offline` and the bar said `Manual App Offline
 * Mode — network actions held locally.`
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The strings live in `src/App.tsx`, which is boot-locked, so this reads the source instead of
 * rendering the shell. Every manual-offline word is written as a ternary on the state test — either
 * `connectivity.reason === "manual_offline" ? "<words>"` or, since `bed0d2fd6` hoisted the
 * predicate, `manualOffline ? "<words>"` — in source order: the pill's `title`, the pill's label,
 * the sentence bar. A word that stops naming the state, or a pill that stops carrying any meaning,
 * fails here rather than shipping as two accounts of one condition.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = process.cwd();

function manualOfflineWords(): string[] {
  const source = fs.readFileSync(path.join(ROOT_DIR, 'src/App.tsx'), 'utf8');
  return [
    ...source.matchAll(
      /(?:connectivity\.reason === "manual_offline"|\bmanualOffline)[\s\S]{0,80}?\?\s*"([^"]+)"/g
    ),
  ].map(
    (match) => match[1]!
  );
}

describe('the two shapes of Manual Offline name one state', () => {
  const words = manualOfflineWords();
  const [title, pill, sentence] = words;

  it('finds the three manual-offline words in source order: pill title, pill label, sentence bar', () => {
    expect(words).toHaveLength(3);
    expect(title).toBeDefined();
    expect(pill).toBeDefined();
    expect(sentence).toBeDefined();
  });

  it('names Manual Offline in every shape, not only the state of being offline', () => {
    for (const text of words) {
      expect(text).toMatch(/manual offline/i);
    }
  });

  it('says in the short shape what the bar says: the keeper keeps their work here', () => {
    expect(pill).toMatch(/saved here|stays here/i);
    expect(sentence).toMatch(/saved here|stays here/i);
  });

  it('keeps the bar as the teacher: it alone carries the network half in fewer words for the pill', () => {
    expect(sentence).toMatch(/network/i);
    expect(sentence).toMatch(/held/i);
    expect(pill!.length).toBeLessThan(sentence!.length);
  });

  it('never claims two things at once: the two shapes swap at the same breakpoint', () => {
    const source = fs.readFileSync(path.join(ROOT_DIR, 'src/App.tsx'), 'utf8');
    // The class that hides a shape sits on the element that wraps it, so each word is read with the
    // markup just before it.
    const barBlock = source.slice(source.indexOf(sentence!) - 700, source.indexOf(sentence!));
    const pillBlock = source.slice(source.lastIndexOf('<button', source.indexOf(pill!)), source.indexOf(pill!));
    // One shape goes exactly where the other arrives; any other pair would draw both, or neither.
    const barBreakpoint = barBlock.match(/(?:^|[\s"])(sm|md|lg|xl):hidden/)?.[1];
    const pillBreakpoint = pillBlock.match(/hidden (sm|md|lg|xl):inline-flex/)?.[1];
    expect(barBreakpoint).toBeDefined();
    expect(pillBreakpoint).toBe(barBreakpoint);
    // The pill is 232 px wide with its keeper words; at 768 px it pushed Settings off the header
    // (right edge 900, no hit test), so the swap is at `lg` and the sentence carries 640–1023.
    expect(barBreakpoint).toBe('lg');
  });
});
