/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The zoom-around-a-point sum the tree view and the print preview both do, written once so the two cannot drift.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The implementation now lives in `@engine/primitives/zoomAnchorMath`, because two feature modules
 * need it and feature-to-feature imports are forbidden. This module stays as the viewport feature's
 * own entry point so existing callers and tests keep their import path.
 */
export * from '@engine/primitives/zoomAnchorMath';
