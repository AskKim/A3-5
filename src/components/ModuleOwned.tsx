/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An invisible ownership wrapper around a panel that belongs to another module.
 * When that module is hidden, the panel disappears; when it is active, the wrapper tags the DOM so
 * the inspector and screen inventory can tell which module owns each piece of the page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `ModuleOwned` (`@components/ModuleOwned`).
 *
 * - Gates `children` on `isModulePanelOn(moduleId)` (returns `null` when the owning module is
 *   `'hidden'`).
 * - When active, renders `<div data-module-owner={moduleId} data-module-label={label} style={{ display: 'contents' }}>`
 *   so it never introduces layout gaps, flex/grid children, or extra box padding.
 * - Intentionally free of `@engine/*` imports so staying screens can mount it without pulling the
 *   boot graph.
 * - Do NOT wrap `<>` fragments, `<tr>`, `<td>`, `<option>`, or `<svg>` children — those elements
 *   have strict DOM parent contracts and should use `isModulePanelOn(moduleId)` directly.
 */

import { useSyncExternalStore, type ReactNode } from 'react';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
  type AppModuleId,
} from '../app/moduleHiderIds';
import { usePreviewHiddenPanels } from './ModuleBadgeInspector';

export interface ModuleOwnedProps {
  /** Module id that owns the wrapped panel. */
  readonly moduleId: AppModuleId;
  /** Optional human-readable panel label surfaced by the badge inspector. */
  readonly label?: string;
  readonly children: ReactNode;
}

/**
 * Gates a mounted panel on its owning module's status and tags active DOM with `data-module-owner`.
 */
export function ModuleOwned({ moduleId, label, children }: ModuleOwnedProps) {
  const [previewHidden] = usePreviewHiddenPanels();
  useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
  if (!isModulePanelOn(moduleId) && !previewHidden) return null;
  return (
    <div
      data-module-owner={moduleId}
      data-module-label={label}
      style={{ display: 'contents' }}
    >
      {children}
    </div>
  );
}
