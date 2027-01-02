/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of Quick-Jump search matches: each row shows the item's icon, name, subtitle and kind, marks the highlighted row, and notes sample items and other-species switches.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `QuickJumpResults` renders the ranked `QuickJumpItem` list as ARIA `option` buttons (`${optionPrefix}-${idx}`), with hover and keyboard selection wired to the dialog.
 */

import { Compass, PawPrint, CalendarCheck, FileText, CornerDownLeft } from 'lucide-react';
import type { QuickJumpItem } from '../../domain/quickJumpIndex';
import { GROUP_LABELS } from './shared';
import type { IndexedEntry } from './shared';

function GroupIcon({ group }: { group: QuickJumpItem['group'] }) {
  if (group === 'screen') {
    return <Compass className="w-4 h-4 text-(--workspace-sage) shrink-0" aria-hidden="true" />;
  }
  if (group === 'animal') {
    return <PawPrint className="w-4 h-4 text-(--workspace-sage) shrink-0" aria-hidden="true" />;
  }
  if (group === 'task') {
    return <CalendarCheck className="w-4 h-4 text-(--workspace-sage) shrink-0" aria-hidden="true" />;
  }
  return <FileText className="w-4 h-4 text-(--workspace-sage) shrink-0" aria-hidden="true" />;
}

interface QuickJumpResultsProps {
  results: QuickJumpItem[];
  totalCount: number;
  expanded: boolean;
  onExpand: () => void;
  indexed: { byId: Map<string, IndexedEntry> };
  clampedIndex: number;
  optionPrefix: string;
  trimmedQuery: string;
  setActiveIndex: (idx: number) => void;
  handleSelectItem: (item: QuickJumpItem) => void;
}

export function QuickJumpResults({
  results,
  totalCount,
  expanded,
  onExpand,
  indexed,
  clampedIndex,
  optionPrefix,
  trimmedQuery,
  setActiveIndex,
  handleSelectItem,
}: QuickJumpResultsProps) {
  if (results.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-(--workspace-muted)">
        {`No matches for '${trimmedQuery}'. Try an ear #, name, or screen.`}
      </div>
    );
  }
  return (
    <>
      {results.map((item, idx) => {
        const isSelected = idx === clampedIndex;
        const entry = indexed.byId.get(item.id);
        return (
          <button
            key={item.id}
            id={`${optionPrefix}-${idx}`}
            type="button"
            role="option"
            aria-selected={isSelected}
            onMouseEnter={() => setActiveIndex(idx)}
            onClick={() => handleSelectItem(item)}
            className={`w-full min-h-12 px-3.5 py-2.5 text-left flex items-center gap-3 border-l-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--workspace-sage) ${
              isSelected
                ? 'bg-(--workspace-sage-tint) border-(--workspace-sage) text-(--workspace-ink)'
                : 'bg-transparent border-transparent text-(--workspace-ink) hover:bg-(--workspace-subtle)'
            }`}
          >
            <GroupIcon group={item.group} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span
                  className={`text-sm truncate ${
                    isSelected ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.title}
                </span>
                {entry?.isSample && (
                  <span className="shrink-0 px-1.5 py-0.5 rounded border border-(--workspace-border) bg-(--workspace-canvas) text-[11px] font-semibold text-(--workspace-muted)">
                    Sample
                  </span>
                )}
                {entry?.switchSpeciesLabel && (
                  <span className="shrink-0 px-1.5 py-0.5 rounded border border-(--workspace-sage)/50 bg-(--workspace-sage-tint) text-[11px] font-semibold text-(--workspace-ink)">
                    {entry.switchSpeciesLabel}
                  </span>
                )}
              </div>
              {item.subtitle && (
                <div className="text-xs text-(--workspace-muted) truncate">
                  {item.subtitle}
                </div>
              )}
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded-md border border-(--workspace-border) bg-(--workspace-canvas) text-[11px] font-semibold uppercase tracking-wide text-(--workspace-muted)">
              {GROUP_LABELS[item.group]}
            </span>
            {isSelected && (
              <CornerDownLeft
                className="w-3.5 h-3.5 text-(--workspace-sage) shrink-0 hidden sm:block"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
      {!expanded && totalCount > results.length && (
        <button
          type="button"
          onClick={onExpand}
          className="w-full min-h-12 px-3.5 py-3 text-left text-sm font-medium text-(--workspace-ink) hover:bg-(--workspace-subtle) border-t border-(--workspace-border) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--workspace-sage)"
        >
          {`Show all ${totalCount} matches`}
        </button>
      )}
    </>
  );
}
