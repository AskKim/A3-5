/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Admin room takes from the app shell.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `admin` plugin package. Only the
 * domain type crosses the boundary, so the contract loads no host module at runtime.
 */

import type { WorkspaceSnapshot } from '../domain/models';

export interface AdminScreenPluginProps {
  onBackToSettings: () => void;
  onOpenPrompts: () => void;
  onOpenSuggestions: () => void;
  onOpenModules: () => void;
  onOpenWorkflows: () => void;
  /** The live workspace, so a Lost & Found demo draws real counts. Absent only in a bare test. */
  snapshot?: WorkspaceSnapshot;
  /** Opens one of the routes a Lost & Found row links to. */
  onOpenRoute?: (route: string) => void;
}
