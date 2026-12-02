/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-502, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_502: ImprovementProse = {
  summary:
    'Eight components spelled out the same modal wrapper by hand: the `role="dialog"` element with `aria-modal="true"`, a `tabIndex={-1}` focus target, an `aria-label` or `aria-labelledby`, a backdrop-click handler and the overlay classes. `DialogShell` now renders that element once and takes the panel as children. Each converted call site keeps its classes, its accessible name, its focus ref from `useAccessibleDialog` and its exact dismissal rule — three of them never had a backdrop click, and the prompts modal in Settings keeps its `role="presentation"` parent that owns the click, so it passes `tabIndex={null}` and no ref. Nothing about focus trapping, Escape or scroll locking moved.',
  userIntent:
    'Make the modal contract one component, so a new dialog cannot forget `aria-modal`, the focus target or the backdrop rule, and a change to the shell reaches every dialog at once.',
  restorePlaybook: [
    '`DialogShell` adds no wrapper: it renders the `role="dialog"` element itself, so a converted dialog keeps the same parent and the same panel markup.',
    '`ariaLabel` and `ariaLabelledBy` are passed through separately because the call sites use one or the other; do not set both.',
    '`onBackdropDismiss` is optional on purpose — a dialog that only closes from its own buttons passes nothing, and the shell then renders no click handler at all.',
    '`tabIndex` defaults to `-1`; `null` leaves the attribute off for the prompts modal, whose parent presentation element owns the backdrop.',
    'Focus trapping, Escape and focus restore live in `src/utils/useAccessibleDialog.ts` and are untouched by this extraction.',
  ],
};
