/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tailwind class strings shared by the animal editor's fields, alerts and folded sections.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; each value is the exact class string the JSX used before.
 * The strings sit in one short-keyed object so the minifier keeps one copy instead of inlining each constant.
 */

const CLASSES = {
  a: 'block text-xs font-medium text-[var(--workspace-muted)] mb-1',
  b:
    'w-full min-h-11 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm',
  c: '',
  d: 'mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]',
  e: 'rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40',
  f:
    'cursor-pointer select-none px-4 py-3 min-h-11 text-xs font-semibold text-[var(--workspace-ink)]',
  g: 'px-4 pb-4 pt-1 space-y-5',
  h:
    'w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm',

  j: 'text-[11px] text-[var(--workspace-muted)]',
  k: 'mt-0.5 min-w-11 min-h-11 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]',
  l: 'flex flex-wrap items-center justify-between gap-2',
  m: 'text-xs font-medium text-[var(--workspace-muted)]',
  n:
    'flex-1 min-w-0 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono',
  o:
    'flex items-start gap-2.5 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs cursor-pointer',

  q: 'font-semibold text-[var(--workspace-ink)]',
  r: 'block text-[11px] text-[var(--workspace-muted)] mt-0.5',

  t: 'text-xs font-semibold text-[var(--workspace-ink)]',
  u:
    'p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3',
  v: 'flex flex-wrap items-center justify-end gap-2',
  w: 'text-[var(--workspace-ink)] leading-relaxed',
  x: 'text-xs text-[var(--workspace-muted)]',
  z: 'flex flex-wrap items-center gap-2',
  A: 'border-t border-[var(--workspace-border)] pt-4 space-y-3',
  B: 'w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0',
  C: 'flex items-start gap-2.5',
  D: 'text-[var(--workspace-muted)] leading-relaxed',
  E: 'grid grid-cols-1 sm:grid-cols-3 gap-4',
  F: 'px-0.5 text-[var(--workspace-muted)]',
  G: 'w-3.5 h-3.5 shrink-0 mt-0.5',
  H: 'flex-1 min-w-0 space-y-2',
  I: 'text-[var(--workspace-ink)]',
  J: 'px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55',
  K: 'rounded-lg border border-[var(--workspace-border)] px-3 text-sm hover:bg-[var(--workspace-subtle)] whitespace-nowrap',
  L: 'min-w-11 rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center',
};

CLASSES.c = `${CLASSES.b} font-mono`;

export const FIELD_LABEL_CLASS = CLASSES.a;
export const FIELD_INPUT_CLASS = CLASSES.b;
export const FIELD_INPUT_MONO_CLASS = CLASSES.c;
export const FIELD_ERROR_CLASS = CLASSES.d;
export const DETAILS_CLASS = CLASSES.e;
export const DETAILS_SUMMARY_CLASS = CLASSES.f;
export const DETAILS_BODY_CLASS = CLASSES.g;
export const NOTES_INPUT_CLASS = CLASSES.h;
export const MUTED_TEXT_11_CLASS = CLASSES.j;
export const CHECKBOX_CLASS = CLASSES.k;
export const ROW_BETWEEN_CLASS = CLASSES.l;
export const MUTED_TEXT_XS_MEDIUM_CLASS = CLASSES.m;
export const MONO_INPUT_SMALL_CLASS = CLASSES.n;
export const WARNING_BOX_CLASS = CLASSES.o;
export const INK_SEMIBOLD_CLASS = CLASSES.q;
export const FIELD_HINT_BLOCK_CLASS = CLASSES.r;
export const INK_XS_SEMIBOLD_CLASS = CLASSES.t;
export const CARD_BODY_CLASS = CLASSES.u;
export const ROW_END_CLASS = CLASSES.v;
export const INK_BODY_CLASS = CLASSES.w;
export const MUTED_TEXT_XS_CLASS = CLASSES.x;
export const ROW_CLASS = CLASSES.z;
export const SECTION_DIVIDER_CLASS = CLASSES.A;
export const DANGER_ICON_CLASS = CLASSES.B;
export const ALERT_HEADER_ROW_CLASS = CLASSES.C;
export const MUTED_BODY_CLASS = CLASSES.D;
export const BASIC_GRID_CLASS = CLASSES.E;
export const DATE_SEPARATOR_CLASS = CLASSES.F;
export const SMALL_ICON_CLASS = CLASSES.G;
export const STACK_FLEX_CLASS = CLASSES.H;
export const TEXT_INK_CLASS = CLASSES.I;
export const SECONDARY_BUTTON_REST = CLASSES.J;
export const SECONDARY_ACTION_REST = CLASSES.K;
export const ICON_ACTION_REST = CLASSES.L;
