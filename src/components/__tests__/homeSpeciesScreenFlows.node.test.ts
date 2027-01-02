/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// Home species screen flows — node-only shell menu checks.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('HomeSpeciesScreen — redesigned home order', () => {
  it('keeps the hamburger menu in the shell top bar', () => {
    const shell = fs.readFileSync('src/App.tsx', 'utf8');
    expect(shell).toContain('aria-label="Menu"');
    expect(shell).toContain('TopMenu');
    const menu = fs.readFileSync('src/components/TopMenu.tsx', 'utf8');
    for (const label of ['Settings', 'Developer', 'Import / Export', 'Admin', 'Memo Pad', 'Refresh app']) {
      expect(menu).toContain(label);
    }
  });
});
