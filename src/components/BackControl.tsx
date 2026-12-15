/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one way back on every sub-screen: a 44 px bordered control with a left
 * arrow at the top-left of the screen's top bar. It reads `Back` for the screen's one obvious
 * parent, and `Back to <Place>` when the destination is not that parent.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * NAV-UNIFY-1. One shared back control (`BackControl`) and one label rule (`backControlLabel`)
 * for every keeper-facing sub-screen. Mount it as the first control of the screen's top bar,
 * above or beside the heading; never add a second back link or breadcrumb on the same screen.
 * The look and the 44 px height live here only.
 */
/** The one label rule: `Back` for the one obvious parent screen, `Back to <Place>` otherwise. */
export function backControlLabel(place?: string | null): string {
  const trimmed = place?.trim();
  return trimmed ? `Back to ${trimmed}` : 'Back';
}

export interface BackControlProps {
  /** The place this returns to when it is not the screen's obvious parent. Omit for `Back`. */
  place?: string;
  onBack: () => void;
}

export function BackControl({ place, onBack }: BackControlProps) {
  return (
    <button
      type="button"
      onClick={onBack}
      data-back-control=""
      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3.5 py-2 text-sm font-medium text-[var(--workspace-ink)] transition-colors hover:bg-[var(--workspace-subtle)]"
    >
      {/* Same arrow as lucide-react's ArrowLeft, inlined so this shared control adds no icon-chunk
          import edge of its own (the chunk it rides in, SaveFailureNotice, imports no icons). */}
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m12 19-7-7 7-7" />
        <path d="M19 12H5" />
      </svg>
      <span>{backControlLabel(place)}</span>
    </button>
  );
}
