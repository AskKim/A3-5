// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A check that a button which names a module is not left on a screen after that
 * module is switched off. The Import / Export Hub had a `Printable Reports` button while the `reports`
 * module was hidden: the button was there, and pressing it opened Home with no report and no sentence.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kim's rule, 2026-12-14: a module owns its buttons, its doors and its text; a door to a hidden module
 * must leave with it, and a genuinely shared door must change its words when the module it names is
 * off. This is the second half of `verify:module-hidability`: that gate asks whether a module's *code*
 * can leave the build, and this asks whether a *door that names it* left with the code. A static gate
 * cannot see a rendered label, so the check is a render test beside the gate rather than a rule inside
 * it (see the state page `docs/agent/state/idle-a7.md` for why, and the ask line for Bea's ruling).
 *
 * The screen is the real Import / Export Hub in its real provider stack, at the keeper build's own
 * `MODULE_STATUS`, so the test answers the keeper's question and not a mock's.
 */
import { describe, expect, it } from 'vitest';
import { MODULE_STATUS } from '../../app/moduleHiderIds';
import { renderHub } from './support/hubFixture';

/** Every rendered button whose visible words name the module. */
function doorsNaming(words: RegExp): string[] {
  return Array.from(document.querySelectorAll('button'))
    .map((node) => (node.textContent ?? '').trim())
    .filter((label) => words.test(label));
}

describe('a door that names a hidden module', () => {
  it('prints no Printable Reports door on the Import / Export Hub while the reports module is hidden', () => {
    // The keeper build's own word for the module. If a later decision switches reports on, this test
    // must be answered by a door that opens the real screen, not deleted.
    expect(MODULE_STATUS.reports).toBe('hidden');

    renderHub();

    expect(doorsNaming(/Printable Reports/i)).toEqual([]);
  });
});
