/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional Linebreeding Map layer on the Pedigree canvas. It shows a
 * letter badge (A, B, C...) and total count on every repeated ancestor card, a compact legend with
 * exact Sire and Dam counts, and lets a tap highlight all copies of one ancestor while the rest of
 * the tree dims. Clear highlight or Escape clears the selection.
 * PART 2 — FOR AI / DEVELOPERS: Owned by the hidden-by-default `linebreeding-map` module. The
 * keeper build stubs this file out and drops the analyzer. The component renders a control bar
 * above the canvas and portals its badge, dim and branch overlay into the existing canvas stage.
 */

import { useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { isModulePanelOn } from '../app/moduleHiderIds';
import { analyzeRepeatedAncestors, type RepeatedAncestor } from '../domain/linebreedingMap';
import type { Animal } from '../domain/models';
import type { PedigreeSlot } from '../domain/pedigreeCalculator';

type CanvasNodeBox = {
  x: number;
  y: number;
  slot: PedigreeSlot;
};

export type LinebreedingMapProps = {
  slots: readonly PedigreeSlot[];
  nodeCoords: ReadonlyMap<string, CanvasNodeBox>;
  stageRef: RefObject<HTMLDivElement | null>;
  cardWidth: number;
  cardHeight: number;
};

const STRIPE_BACKGROUND =
  'repeating-linear-gradient(135deg, var(--workspace-sage-tint) 0 4px, var(--workspace-surface) 4px 8px)';
const SOFT_SAGE_BACKGROUND =
  'color-mix(in srgb, var(--workspace-sage-tint) 25%, transparent)';
const DIM_BACKGROUND = 'color-mix(in srgb, var(--workspace-surface) 68%, transparent)';

export function LinebreedingMap(props: LinebreedingMapProps) {
  if (!isModulePanelOn('linebreeding-map')) return null;
  return <LinebreedingMapActive {...props} />;
}

function LinebreedingMapActive({ slots, nodeCoords, stageRef, cardWidth, cardHeight }: LinebreedingMapProps) {
  const [mapOn, setMapOn] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);

  const root = slots.find((slot) => slot.generation === 0)?.animal ?? null;
  const rootId = root?.id ?? '';
  const maxGenerations = slots.reduce((highest, slot) => Math.max(highest, slot.generation), 0);

  const animalsById = useMemo(() => {
    const map = new Map<string, Animal>();
    if (root) map.set(root.id, root);
    for (const slot of slots) {
      if (slot.animal) map.set(slot.animal.id, slot.animal);
    }
    return map;
  }, [root, slots]);

  const analysis = useMemo(
    () => analyzeRepeatedAncestors(rootId, animalsById, maxGenerations),
    [rootId, animalsById, maxGenerations]
  );

  const repeatedBySlotKey = useMemo(() => {
    const map = new Map<string, RepeatedAncestor>();
    for (const entry of analysis.repeatedAncestors) {
      for (const key of entry.slotKeys) map.set(key, entry);
    }
    return map;
  }, [analysis]);

  const selected = selectedId ? analysis.byAnimalId.get(selectedId) ?? null : null;

  useEffect(() => {
    setSelectedId(null);
    setStatusMessage('');
  }, [rootId, maxGenerations]);

  useEffect(() => {
    setStageEl(stageRef.current);
  }, [stageRef, rootId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setSelectedId(null);
      setStatusMessage('Highlight cleared.');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const chooseEntry = (entry: RepeatedAncestor | null) => {
    if (!entry || selectedId === entry.ancestorId) {
      setSelectedId(null);
      setStatusMessage('Highlight cleared.');
      return;
    }
    const name = animalsById.get(entry.ancestorId)?.name || entry.ancestorId;
    setSelectedId(entry.ancestorId);
    setStatusMessage(
      `Highlighted ${entry.badge} ${name}: ${entry.sireCount}× Sire · ${entry.damCount}× Dam, ${entry.totalCount} matching card${entry.totalCount === 1 ? '' : 's'} in the tree.`
    );
  };

  const highlightPaths = useMemo(() => {
    if (!selected) return [] as string[];
    const paths: string[] = [];
    const seen = new Set<string>();
    for (const occurrence of selected.occurrences) {
      let generation = occurrence.generation;
      let slotIndex = occurrence.slotIndex;
      while (generation > 0) {
        const parentBox = nodeCoords.get(`${generation - 1}:${Math.floor(slotIndex / 2)}`);
        const childBox = nodeCoords.get(`${generation}:${slotIndex}`);
        if (parentBox && childBox) {
          const x1 = parentBox.x + cardWidth;
          const y1 = parentBox.y + cardHeight / 2;
          const x2 = childBox.x;
          const y2 = childBox.y + cardHeight / 2;
          const cx = (x1 + x2) / 2;
          const d = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
          if (!seen.has(d)) {
            seen.add(d);
            paths.push(d);
          }
        }
        generation -= 1;
        slotIndex = Math.floor(slotIndex / 2);
      }
    }
    return paths;
  }, [selected, nodeCoords, cardWidth, cardHeight]);

  if (!root) return null;

  const toggleMap = () => {
    const next = !mapOn;
    setMapOn(next);
    setSelectedId(null);
    setStatusMessage(next ? '' : 'Linebreeding map hidden.');
  };

  const overlayItems: ReactNode[] = [];
  if (mapOn) {
    for (const { x, y, slot } of nodeCoords.values()) {
      if (slot.generation === 0) continue;
      const slotKey = `${slot.generation}:${slot.slotIndex}`;
      const repeated = repeatedBySlotKey.get(slotKey);
      if (repeated) {
        const pressed = selectedId === repeated.ancestorId;
        const dimmed = Boolean(selectedId && !pressed);
        const name = animalsById.get(repeated.ancestorId)?.name || repeated.ancestorId;
        overlayItems.push(
          <button
            key={`lb-card-${slotKey}`}
            type="button"
            aria-pressed={pressed}
            aria-label={`Highlight repeated ancestor ${name}, badge ${repeated.badge}, ${repeated.sireCount} times Sire, ${repeated.damCount} times Dam`}
            onClick={() => chooseEntry(repeated)}
            style={{
              left: x,
              top: y,
              width: cardWidth,
              height: cardHeight,
              ...(pressed ? { background: SOFT_SAGE_BACKGROUND } : {}),
              ...(dimmed ? { background: DIM_BACKGROUND } : {}),
            }}
            className={`pointer-events-auto absolute rounded-xl border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
              pressed
                ? 'border-[var(--workspace-sage)]'
                : dimmed
                ? 'border-transparent opacity-55'
                : 'border-transparent hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <span
              className={`pointer-events-none absolute right-1 top-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-mono font-bold text-[var(--workspace-ink)] shadow-sm ${
                pressed
                  ? 'border-[var(--workspace-sage)]'
                  : 'border-[var(--workspace-border)]'
              }`}
              style={{ backgroundImage: STRIPE_BACKGROUND }}
            >
              <span>{repeated.badge}</span>
              <span>{repeated.totalCount}×</span>
            </span>
          </button>
        );
        continue;
      }
      if (selected) {
        overlayItems.push(
          <div
            key={`lb-dim-${slotKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-xl"
            style={{
              left: x,
              top: y,
              width: cardWidth,
              height: cardHeight,
              background: DIM_BACKGROUND,
              backdropFilter: 'grayscale(70%)',
            }}
          />
        );
      }
    }
  }

  const overlay =
    mapOn && stageEl
      ? createPortal(
          <div
            className="pointer-events-none absolute inset-0"
            data-linebreeding-overlay="true"
            style={{ zIndex: 5 }}
          >
            {selected && highlightPaths.length > 0 && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
                style={{ width: '100%', height: '100%' }}
              >
                {highlightPaths.map((d) => (
                  <path
                    key={d}
                    d={d}
                    fill="none"
                    stroke="var(--workspace-sage)"
                    strokeWidth="4"
                    strokeOpacity="0.9"
                    strokeLinecap="round"
                  />
                ))}
              </svg>
            )}
            {overlayItems}
          </div>,
          stageEl
        )
      : null;

  return (
    <>
      <section
        aria-label="Linebreeding Map controls"
        className="mb-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 py-2 space-y-1.5"
        data-linebreeding-bar="true"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={mapOn}
            onClick={toggleMap}
            title="Show or hide repeated ancestor badges and branch highlighting"
            className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
              mapOn
                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-block h-3 w-4 shrink-0 rounded-sm border border-[var(--workspace-sage)]"
              style={{ backgroundImage: STRIPE_BACKGROUND }}
            />
            Linebreeding Map
          </button>
          {mapOn && selected && (
            <button
              type="button"
              onClick={() => chooseEntry(null)}
              className="min-h-[44px] px-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
            >
              Clear highlight
            </button>
          )}
          {mapOn && (
            <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
              {analysis.repeatedAncestors.length} repeated
            </span>
          )}
        </div>

        {mapOn && (
          <div
            role="group"
            aria-label="Repeated ancestors legend"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="text-[11px] font-semibold text-[var(--workspace-ink)]">
              Repeated ancestors
            </span>
            {analysis.repeatedAncestors.length === 0 ? (
              <span className="text-[11px] text-[var(--workspace-muted)]">
                No repeated ancestors in this {analysis.maxGenerations}-generation tree.
              </span>
            ) : (
              analysis.repeatedAncestors.map((entry) => {
                const name = animalsById.get(entry.ancestorId)?.name || entry.ancestorId;
                const pressed = selectedId === entry.ancestorId;
                return (
                  <button
                    key={entry.ancestorId}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => chooseEntry(entry)}
                    className={`min-h-[44px] max-w-full px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-left whitespace-normal break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                      pressed
                        ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                        : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    <span
                      className="inline-flex items-center justify-center px-1 rounded border border-[var(--workspace-sage)] font-mono font-bold"
                      style={{ backgroundImage: STRIPE_BACKGROUND, minWidth: 22 }}
                    >
                      {entry.badge}
                    </span>
                    <span className="font-semibold">{name}</span>
                    <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
                      {entry.sireCount}× Sire · {entry.damCount}× Dam
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        <p
          role="status"
          aria-live="polite"
          className="text-[11px] leading-snug text-[var(--workspace-ink)]"
          style={{ minHeight: '1em' }}
        >
          {statusMessage}
        </p>
      </section>
      {overlay}
    </>
  );
}
