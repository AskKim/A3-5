/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-408, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_408: ImprovementProse = {
  summary:
    'Startup hydration honours `?route=` and then rewrites the address bar to the bare pathname, which is right: the query is a hint from an app shortcut, share target or QR code, and leaving it in place would make every later refresh re-open that screen. The side effect was that the only record of where the user was went with it, so a refresh in the middle of a workflow landed back on All Species. `useLastRouteMemory` keeps the route in `localStorage` under `pedigree:lastRoute`, `RouteHeading` writes it on every route change, and hydration reads it only when the incoming link carries no screen hint of its own and no emergency reset is pending. Both directions go through `resolveDeepLinkableRouteName`, so a stored value cannot route the shell to a screen the build does not ship, and a blocked or quota-full storage degrades to the old landing screen instead of failing startup. A later refinement limits when that memory applies: only a refresh, a Back/Forward return or an installed apps cold start resumes the remembered screen. Tapping the sites link from another app opens on the landing screen instead, because arriving on a screen left behind hours earlier reads as a broken launch rather than a helpful one.',
  userIntent:
    'A refresh, a phone screen-off, or an OS memory reclaim should not cost the user their place. The audit found the address bar always rewrote to `/`, so a copied URL always pointed at Home and a reload always dropped the workflow; keeping the last screen is the smaller, quieter fix than making the URL the source of truth.',
  restorePlaybook: [
    'Keep the allowlist: `readRememberedRoute` must resolve through `resolveDeepLinkableRouteName`, or a stale key from an older build routes the app to a screen that no longer exists.',
    'Do not let restoration outrank a link. `deepTarget.hasDeepLink` and `deepTarget.emergencyReset` both suppress it; a share target that names an animal, cage or chore picks the screen itself.',
    'Storage failures stay silent by design — private mode and quota errors must leave the app on its normal landing screen, never block boot.',
  ],
};
