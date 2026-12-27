// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import { ModuleOwnershipInventory, summarizeDomOwnership } from '../ModuleOwnershipInventory';

describe('ModuleOwnershipInventory', () => {
  it('groups elements by nearest [data-module-owner], sorts descending, and puts untagged last', () => {
    const fragment = document.createElement('div');
    fragment.innerHTML = `
      <header><span>Shell title</span></header>
      <div data-module-owner="breeding">
        <section><p>A</p><p>B</p></section>
      </div>
      <div data-module-owner="genetics">
        <div><span>C</span><span>D</span><span>E</span><button>F</button></div>
      </div>
    `;

    const summary = summarizeDomOwnership(fragment, buildAdminHiderHelperProps().modules);
    expect(summary.totalElements).toBe(12);
    expect(summary.rows.map((r) => [r.ownerId, r.status, r.count])).toEqual([
      ['genetics', 'hidden', 6],
      ['breeding', 'active', 4],
      ['untagged', 'untagged', 2],
    ]);
  });

  it('renders the read-only inventory card with Refresh button and release-build note', () => {
    render(<ModuleOwnershipInventory hiderHelper={buildAdminHiderHelperProps()} />);
    expect(screen.getByText(/This screen's module ownership/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Refresh/i })).toBeTruthy();
    expect(screen.getByText(/a release build stubs them to null/i)).toBeTruthy();
  });
});
