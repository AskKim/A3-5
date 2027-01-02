/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared class strings the imports cards use so every title and stat card matches.
 * PART 2 — FOR AI / DEVELOPERS: Split out of HubImportsPanel.tsx for the 2026-12-28 spaghetti audit HIGH split.
 */
import { CLASSES } from './hubClasses';

export const HUB_CLASS_1 =
  `${CLASSES.H} border ${CLASSES.g} text-sm ${CLASSES.P} disabled:opacity-55 disabled:cursor-not-allowed ${CLASSES.p} gap-1.5`;
export const M = 'text-[var(--workspace-muted)]';
export const I = 'text-[var(--workspace-ink)]';
export const HUB_CLASS_2 = `font-mono font-semibold tabular-nums ${I}`;
export const HUB_CLASS_3 = M;
export const HUB_CLASS_6 = CLASSES.h;
export const HUB_CLASS_7 =
  'text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-sage)]';
export const HUB_CLASS_8 = I;
export const HUB_CLASS_9 = 'flex flex-wrap items-center gap-2';
export const HUB_CLASS_10 = `text-sm ${CLASSES.N}`;
export const HUB_CLASS_11 = 'font-display text-base sm:text-lg font-semibold';
export const STAT_CARD_CLASS = `p-2.5 ${CLASSES.A} ${CLASSES.a}`;
