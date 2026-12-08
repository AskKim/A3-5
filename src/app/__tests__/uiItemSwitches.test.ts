/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  buildUiItemSwitchesSnippet,
  isUiItemEnabled,
  listUiItemSwitches,
  summarizeUiItemSwitches,
  type UiItemSwitchSpec,
} from '../uiItemSwitches';

const SAMPLE_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = {
  'zeta-tool': { where: 'Settings', description: 'Second tool', status: 'active' },
  'alpha-tool': { where: 'Development', description: 'First tool', status: 'hidden' },
};

describe('uiItemSwitches', () => {
  it('defaults unregistered ids to true and respects hidden status', () => {
    expect(isUiItemEnabled('missing-id', SAMPLE_SWITCHES)).toBe(true);
    expect(isUiItemEnabled('zeta-tool', SAMPLE_SWITCHES)).toBe(true);
    expect(isUiItemEnabled('alpha-tool', SAMPLE_SWITCHES)).toBe(false);
  });

  it('lists rows sorted alphabetically by id and summarizes counts', () => {
    const rows = listUiItemSwitches(SAMPLE_SWITCHES);
    expect(rows.map((r) => r.id)).toEqual(['alpha-tool', 'zeta-tool']);
    expect(summarizeUiItemSwitches(rows)).toEqual({ total: 2, active: 1, hidden: 1 });
  });

  it('builds a copyable snippet for both empty and populated registries', () => {
    expect(buildUiItemSwitchesSnippet([])).toContain('example-tool');
    const snippet = buildUiItemSwitchesSnippet(listUiItemSwitches(SAMPLE_SWITCHES));
    expect(snippet).toContain("'alpha-tool'");
    expect(snippet).toContain("status: 'hidden'");
    expect(snippet).toContain("'zeta-tool'");
    expect(snippet).toContain("status: 'active'");
  });
});
