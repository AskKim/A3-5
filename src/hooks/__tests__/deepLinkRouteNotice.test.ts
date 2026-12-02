/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A rejected `?route=` used to be silent. These pin the three answers: switched off, not linkable on
 * its own, and not a screen at all (no notice).
 */
import { describe, expect, it } from 'vitest';
import { explainUnavailableRouteHint } from '../workspaceStore/deepLinkRouteNotice';

describe('explainUnavailableRouteHint', () => {
  it('names a switched-off module and says the first screen opened instead', () => {
    const notice = explainUnavailableRouteHint('herd', () => false);
    expect(notice).toContain('Herd');
    expect(notice).toContain('switched off');
  });

  it('explains a screen that cannot be opened from a link alone', () => {
    const notice = explainUnavailableRouteHint('crm', () => true);
    expect(notice).toContain('Client CRM');
    expect(notice).toContain('cannot be opened from a link alone');
  });

  it('stays quiet for a name that is not a screen, an empty hint, or no hint', () => {
    expect(explainUnavailableRouteHint('not-a-screen', () => true)).toBeNull();
    expect(explainUnavailableRouteHint('   ', () => true)).toBeNull();
    expect(explainUnavailableRouteHint(null, () => true)).toBeNull();
    expect(explainUnavailableRouteHint(undefined, () => true)).toBeNull();
  });

  it('trims the hint the way the allowlist does', () => {
    expect(explainUnavailableRouteHint('  herd  ', () => false)).toContain('Herd');
  });
});
