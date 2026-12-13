/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Only the root page shows the getting-started wizard; every other screen,
 * including every deep-linked one, opens its own page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DEFECT "WIZARD SWALLOWS DEEP LINKS": the rule used to be "every route but Import/Export", so a
 * link to `/herd/` opened the welcome screen. Each published route is checked by name here.
 */

import { describe, expect, it } from 'vitest';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../../domain/deepLinkRoutes';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import { FIRST_RUN_WIZARD_ROUTE, shouldShowFirstRunWizard } from '../workspaceStore/workspaceRoutes';

describe('first-run wizard routing', () => {
  it('shows the wizard on the landing page while setup is unfinished', () => {
    expect(FIRST_RUN_WIZARD_ROUTE).toBe('home');
    expect(shouldShowFirstRunWizard('home', true)).toBe(true);
  });

  it('hides the wizard once setup is done', () => {
    expect(shouldShowFirstRunWizard('home', false)).toBe(false);
  });

  it('never shows the wizard on a deep-linked route', () => {
    for (const routeName of DEEP_LINKABLE_ROUTE_NAMES) {
      expect(shouldShowFirstRunWizard(routeName as WorkspaceRoute, true)).toBe(false);
    }
    // The hub the "import my records" choice hands off to, and the admin screen.
    expect(shouldShowFirstRunWizard('importExport', true)).toBe(false);
    expect(shouldShowFirstRunWizard('admin', true)).toBe(false);
  });
});
