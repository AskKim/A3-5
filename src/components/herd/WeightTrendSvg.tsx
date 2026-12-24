/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The little weight chart on an animal's page, drawn as an SVG so it needs no
 * charting library.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The weight sparkline that used to sit at the bottom of `HerdScreen.tsx`. Moved verbatim on
 * 2026-12-02; the markup, the `role="img"` label and the coordinates are unchanged, and the screen
 * still decides when it renders (`weightPoints.length >= 2`).
 */
import type { CareLog, WorkspaceSettings } from '../../domain/models';
import { formatWeight } from '../../domain/models';

export function WeightTrendSvg({
  points,
  unit,
}: {
  points: CareLog[];
  unit: WorkspaceSettings['preferredUnit'];
}) {
  if (points.length === 0) return null;
  const width = 460;
  const height = 84;
  const padX = 14;
  const padY = 14;

  const weights = points.map((p) => p.weightGrams);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const span = Math.max(1, maxW - minW);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.weightGrams - minW) / span) * (height - padY * 2);
    return { x, y, log: p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
      <div className="flex justify-between text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums mb-1">
        <span>
          Start: {formatWeight(points[0].weightGrams, unit)} ({points[0].dateIso})
        </span>
        <span>
          Latest: {formatWeight(points[points.length - 1].weightGrams, unit)} (
          {points[points.length - 1].dateIso})
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Weight trend chart from ${formatWeight(points[0].weightGrams, unit)} on ${
          points[0].dateIso
        } to ${formatWeight(points[points.length - 1].weightGrams, unit)} on ${
          points[points.length - 1].dateIso
        } across ${points.length} measurements`}
        className="w-full h-20 overflow-visible"
      >
        <polyline
          fill="none"
          stroke="var(--workspace-sage)"
          strokeWidth="2.2"
          points={polyline}
        />
        {coords.map((c) => (
          <circle key={c.log.id} cx={c.x} cy={c.y} r="3.5" fill="var(--workspace-sage)" />
        ))}
      </svg>
    </div>
  );
}
