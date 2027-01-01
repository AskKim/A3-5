/**
 * PART 1 — FOR HUMANS: Herd page overlays entry. The overlay markup lives in HerdOverlaysContent.
 * PART 2 — FOR AI / DEVELOPERS: Herd page overlays entry. The overlay markup lives in HerdOverlaysContent.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd page overlays entry. The overlay markup lives in HerdOverlaysContent.
 */
import type { ComponentProps } from 'react';
import { HerdOverlaysContent } from './HerdOverlaysContent';

export type { PreviewDocument, HerdOverlaysDeps, HerdOverlaysProps } from './HerdOverlaysContent';

export function HerdOverlays({ deps }: { deps: ComponentProps<typeof HerdOverlaysContent>['deps'] }) {
  return <HerdOverlaysContent deps={deps} />;
}
