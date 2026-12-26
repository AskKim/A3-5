/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree chart's card sizes, column widths, node positions and connector curves.
 * PART 2 — FOR AI / DEVELOPERS: Layout and geometry concern split out of `usePedigreeScreenBindings`.
 */

import { useEffect, useMemo, useState } from 'react';
import type { PedigreeSlot } from '../../domain/pedigreeCalculator';
import type { PedigreeGenerationDepth } from '../../domain/models';

/**
 * The narrow card-column query, the same geometry as the scroll-snap rule in `src/index.css`:
 * 320 px phone widths and the 320 x 512 zoom geometry. The 195/98 px zoom tree, the 390 px
 * 100% tree and desktop widths keep their 235 px column pitch.
 */
const NARROW_CARD_COLUMN_MEDIA = '(min-width: 16rem) and (max-width: 24rem)';

export function usePedigreeLayout(
  drawnGenerations: PedigreeGenerationDepth,
  generations: PedigreeGenerationDepth,
  expandedGen3Branches: Set<number>,
  isArbaFlagOverlayActive: boolean,
  visibleSlots: PedigreeSlot[]
) {

  // Narrow 320 px card columns: 295 px pitch leaves one full 198 px card in the scrollport
  // with the + Gen 4+ toggle beside it, so a scroll snap never splits a card mid-word.
  const [isNarrowCardColumn, setIsNarrowCardColumn] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    try {
      return window.matchMedia(NARROW_CARD_COLUMN_MEDIA).matches;
    } catch {
      // Capability probe: a restricted host that throws matchMedia gets the wide geometry.
      return false;
    }
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia(NARROW_CARD_COLUMN_MEDIA);
    } catch {
      // Capability probe: without matchMedia there is no narrow query to listen to.
      return;
    }
    if (!mq) return;
    const sync = () => setIsNarrowCardColumn(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Dynamic card dimensions across 3 through 8 generations (memoized before early return)
  const layoutConfig = useMemo(
    () =>
      drawnGenerations >= 7
        ? { colWidth: 198, cardWidth: 170, cardHeight: 68, rowPitch: 76, compact: true }
        : drawnGenerations === 6
        ? { colWidth: 174, cardWidth: 150, cardHeight: 44, rowPitch: 50, compact: true }
        : drawnGenerations === 5
        ? { colWidth: 198, cardWidth: 170, cardHeight: 56, rowPitch: 64, compact: true }
        : drawnGenerations === 4
        ? {
            // 320 px card column pitch: one full card plus the + Gen 4+ toggle, snapped whole.
            // Card height leaves room for the detail line to wrap onto a second line.
            colWidth: isNarrowCardColumn ? 295 : 235,
            cardWidth: 198,
            cardHeight: isArbaFlagOverlayActive ? 104 : 94,
            rowPitch: isArbaFlagOverlayActive ? 116 : 106,
            compact: false,
          }
        : {
            // Card height leaves room for the detail line to wrap onto a second line.
            colWidth: 265,
            cardWidth: 222,
            cardHeight: isArbaFlagOverlayActive ? 120 : 106,
            rowPitch: isArbaFlagOverlayActive ? 134 : 124,
            compact: false,
          },
    [drawnGenerations, isArbaFlagOverlayActive, isNarrowCardColumn]
  );

  const { colWidth, cardWidth, cardHeight, rowPitch, compact } = layoutConfig;
  const branchToggleGutter = drawnGenerations >= 4 ? 78 : 0;
  const hasAnyExpandedGen4 = drawnGenerations >= 4 && expandedGen3Branches.size > 0;

  const { nodeCoords, connectorPaths, canvasWidth, canvasHeight } = useMemo(() => {
    const coords = new Map<string, { x: number; y: number; slot: PedigreeSlot }>();
    const paths: Array<{ d: string; isSire: boolean; isKnown: boolean; targetIsUnique: boolean }> = [];
    if (visibleSlots.length === 0) {
      return {
        nodeCoords: coords,
        connectorPaths: paths,
        canvasWidth: 960,
        canvasHeight: 640,
      };
    }

    const slotByKey = new Map<string, PedigreeSlot>();
    for (const sl of visibleSlots) {
      slotByKey.set(`${sl.generation}:${sl.slotIndex}`, sl);
    }

    let computedHeight: number;
    let computedWidth: number;

    if (drawnGenerations <= 3) {
      const leafCount = 1 << drawnGenerations;
      computedHeight = Math.max(460, leafCount * rowPitch + 40);
      computedWidth = (drawnGenerations + 1) * colWidth + 24;

      for (const sl of visibleSlots) {
        const slotsInGen = 1 << sl.generation;
        const x = 16 + sl.generation * colWidth;
        const bandHeight = (computedHeight - 32) / slotsInGen;
        const y = 16 + bandHeight * (sl.slotIndex + 0.5) - cardHeight / 2;
        coords.set(`${sl.generation}:${sl.slotIndex}`, { x, y, slot: sl });
      }
    } else {
      computedWidth = hasAnyExpandedGen4
        ? (drawnGenerations + 1) * colWidth + branchToggleGutter + 24
        : 4 * colWidth + branchToggleGutter + 32;

      const xForGen = (gen: number) =>
        16 + gen * colWidth + (gen >= 4 ? branchToggleGutter : 0);

      let yCursor = 16;
      const gen3CenterY = new Array<number>(8);
      const subLeafCountPerBranch = 1 << (generations - 3);
      const collapsedBranchBandHeight = Math.max(cardHeight + 18, 68);

      for (let b = 0; b < 8; b++) {
        if (expandedGen3Branches.has(b)) {
          const bandHeight = Math.max(cardHeight + 18, subLeafCountPerBranch * rowPitch);
          for (let g = 4; g <= generations; g++) {
            const slotsPerBranchAtG = 1 << (g - 3);
            const slotBand = bandHeight / slotsPerBranchAtG;
            const baseIdx = b * slotsPerBranchAtG;
            for (let k = 0; k < slotsPerBranchAtG; k++) {
              const slotIdx = baseIdx + k;
              const sl = slotByKey.get(`${g}:${slotIdx}`);
              if (!sl) continue;
              const y = yCursor + slotBand * (k + 0.5) - cardHeight / 2;
              coords.set(`${g}:${slotIdx}`, { x: xForGen(g), y, slot: sl });
            }
          }
          gen3CenterY[b] = yCursor + bandHeight / 2;
          yCursor += bandHeight;
        } else {
          gen3CenterY[b] = yCursor + collapsedBranchBandHeight / 2;
          yCursor += collapsedBranchBandHeight;
        }

        const g3Slot = slotByKey.get(`3:${b}`);
        if (g3Slot) {
          coords.set(`3:${b}`, {
            x: xForGen(3),
            y: gen3CenterY[b] - cardHeight / 2,
            slot: g3Slot,
          });
        }
      }

      const gen2CenterY = new Array<number>(4);
      for (let i = 0; i < 4; i++) {
        gen2CenterY[i] = (gen3CenterY[i * 2] + gen3CenterY[i * 2 + 1]) / 2;
        const sl = slotByKey.get(`2:${i}`);
        if (sl) {
          coords.set(`2:${i}`, {
            x: xForGen(2),
            y: gen2CenterY[i] - cardHeight / 2,
            slot: sl,
          });
        }
      }

      const gen1CenterY = new Array<number>(2);
      for (let i = 0; i < 2; i++) {
        gen1CenterY[i] = (gen2CenterY[i * 2] + gen2CenterY[i * 2 + 1]) / 2;
        const sl = slotByKey.get(`1:${i}`);
        if (sl) {
          coords.set(`1:${i}`, {
            x: xForGen(1),
            y: gen1CenterY[i] - cardHeight / 2,
            slot: sl,
          });
        }
      }

      const rootCenterY = (gen1CenterY[0] + gen1CenterY[1]) / 2;
      const rootSlot = slotByKey.get('0:0');
      if (rootSlot) {
        coords.set('0:0', {
          x: xForGen(0),
          y: rootCenterY - cardHeight / 2,
          slot: rootSlot,
        });
      }

      computedHeight = Math.max(460, yCursor + 24);
    }

    for (let g = 0; g < generations; g++) {
      const count = 1 << g;
      for (let idx = 0; idx < count; idx++) {
        const parentBox = coords.get(`${g}:${idx}`);
        const sireBox = coords.get(`${g + 1}:${idx * 2}`);
        const damBox = coords.get(`${g + 1}:${idx * 2 + 1}`);
        if (!parentBox || !sireBox || !damBox) continue;

        const x1 = parentBox.x + cardWidth;
        const y1 = parentBox.y + cardHeight / 2;

        for (const [target, isSire] of [
          [sireBox, true],
          [damBox, false],
        ] as const) {
          const x2 = target.x;
          const y2 = target.y + cardHeight / 2;
          const cx = (x1 + x2) / 2;
          paths.push({
            d: `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`,
            isSire,
            isKnown: Boolean(target.slot.animal),
            targetIsUnique:
              target.slot.generation >= 1 &&
              Boolean(target.slot.animal) &&
              target.slot.occurrenceCount <= 1,
          });
        }
      }
    }

    return {
      nodeCoords: coords,
      connectorPaths: paths,
      canvasWidth: computedWidth,
      canvasHeight: computedHeight,
    };
  }, [
    visibleSlots,
    expandedGen3Branches,
    hasAnyExpandedGen4,
    branchToggleGutter,
    colWidth,
    cardWidth,
    cardHeight,
    rowPitch,
    drawnGenerations,
    generations,
  ]);

  return {
    branchToggleGutter,
    canvasHeight,
    canvasWidth,
    cardHeight,
    cardWidth,
    colWidth,
    compact,
    connectorPaths,
    hasAnyExpandedGen4,
    layoutConfig,
    nodeCoords,
    rowPitch,
  };
}
