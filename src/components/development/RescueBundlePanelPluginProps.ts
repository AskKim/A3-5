/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Rescue Bundle card and backup link take from the app.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `rescue-bundle` plugin package.
 * Only types cross the boundary, so no host module is loaded at runtime.
 */

import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import type { WorkspaceSnapshot } from '../../domain/models';

export interface RescueBundleSourceProps {
  readonly snapshot: WorkspaceSnapshot;
  readonly storageStatus?: StorageProtectionStatus | null;
  readonly engineName?: string | null;
}
