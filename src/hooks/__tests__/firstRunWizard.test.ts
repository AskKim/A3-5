/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: First-run setup holds every screen. Until setup is finished, a deep link to
 * any page lands on Home and shows Getting Started.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One rule decides whether the shell mounts the first-run wizard. It depends only on whether setup
 * is unfinished, never on which route was open.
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

  it('shows the wizard on every route while setup is unfinished', () => {
    for (const routeName of DEEP_LINKABLE_ROUTE_NAMES) {
      expect(shouldShowFirstRunWizard(routeName as WorkspaceRoute, true)).toBe(true);
    }
    expect(shouldShowFirstRunWizard('importExport', true)).toBe(true);
    expect(shouldShowFirstRunWizard('admin', true)).toBe(true);
  });

  it('hides the wizard once setup is done', () => {
    for (const routeName of DEEP_LINKABLE_ROUTE_NAMES) {
      expect(shouldShowFirstRunWizard(routeName as WorkspaceRoute, false)).toBe(false);
    }
    expect(shouldShowFirstRunWizard('importExport', false)).toBe(false);
    expect(shouldShowFirstRunWizard('home', false)).toBe(false);
  });

});
