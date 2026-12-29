/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The landing screen's four-metric summary strip: species count, active gestations, open tasks and the startup setting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational summary strip of `HomeSpeciesScreen`. The screen keeps `summaryPicker` and the species heading ref; the memos and JSX here are the block cut out of the screen unchanged.
 */

import React, { useMemo } from 'react';
import {
  ACTIVE_PREBIRTH_STATUSES,
  countOpenTasks,
  type WorkspaceSnapshot,
} from '../../domain/models';
import type { HomeSpeciesScreenProps } from './homeScreenProps';

const HOME_SUMMARY_CELL_CLASS =
  'grow min-h-11 px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--workspace-sage)]';

type HomeSummaryStripProps = readonly [
  snapshot: WorkspaceSnapshot,
  breedingEnabled: boolean,
  tasksEnabled: boolean,
  summaryPicker: 'gestations' | 'tasks' | null,
  setSummaryPicker: React.Dispatch<React.SetStateAction<'gestations' | 'tasks' | null>>,
  onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies'],
  onOpenSettings: HomeSpeciesScreenProps['onOpenSettings'] | undefined,
  onFocusSpeciesHeading: () => void,
];

export function HomeSummaryStrip({ v }: { v: HomeSummaryStripProps }): React.ReactElement {
  const [
    snapshot,
    breedingEnabled,
    tasksEnabled,
    summaryPicker,
    setSummaryPicker,
    onOpenSpecies,
    onOpenSettings, onFocusSpeciesHeading,
  ] = v;
  const pinnedName = snapshot.settings.pinnedLandingSpecies;
  // A chore stays on Home after its animal is sold, archived or deleted; the row marks the animal.
  const activeTasks = snapshot.tasks;

  const activeGestationRecords = useMemo(
    () =>
      snapshot.breedings.filter((b) =>
        ACTIVE_PREBIRTH_STATUSES.has(b.status)
      ),
    [snapshot.breedings]
  );
  const activeGestations = activeGestationRecords.length;
  const openTasks = useMemo(
    () => countOpenTasks(activeTasks),
    [activeTasks]
  );
  // The summary strip counts the whole workspace, so each metric also records which species hold
  // the records it counts. One species opens its screen directly; several offer a species choice.
  const gestationSpeciesRows = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({
          name: sp.name,
          count: activeGestationRecords.filter((b) => b.species === sp.name).length,
        }))
        .filter((row) => row.count > 0),
    [snapshot.speciesProfiles, activeGestationRecords]
  );
  const taskSpeciesRows = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({
          name: sp.name,
          count: countOpenTasks(activeTasks.filter((t) => t.species === sp.name)),
        }))
        .filter((row) => row.count > 0),
    [snapshot.speciesProfiles, activeTasks]
  );
  const pickerRows =
    summaryPicker === 'gestations' ? gestationSpeciesRows : summaryPicker === 'tasks' ? taskSpeciesRows : [];
  const fallbackSpeciesName = snapshot.speciesProfiles[0]?.name;
  const gestationTargetName = gestationSpeciesRows[0]?.name ?? fallbackSpeciesName;
  const taskTargetName = taskSpeciesRows[0]?.name ?? fallbackSpeciesName;
  const openSummaryTarget = (kind: 'gestations' | 'tasks') => {
    const rows = kind === 'gestations' ? gestationSpeciesRows : taskSpeciesRows;
    if (rows.length > 1) {
      setSummaryPicker((cur) => (cur === kind ? null : kind));
      return;
    }
    setSummaryPicker(null);
    const target = rows[0]?.name ?? fallbackSpeciesName;
    if (target) onOpenSpecies(target, kind === 'gestations' ? 'breeding' : 'tasks');
    else onFocusSpeciesHeading();
  };

  const summaryItems: Array<{
    key: string;
    label: string;
    value: number | string;
    name: string;
    onClick: () => void;
    expanded?: boolean | undefined;
    shrink?: boolean;
  }> = [
    {
      key: 'species',
      label: 'Species',
      value: snapshot.speciesProfiles.length,
      name: `Species: ${snapshot.speciesProfiles.length}, open species list`,
      onClick: () => onFocusSpeciesHeading(),
    },
    ...(breedingEnabled
      ? [
          {
            key: 'gestations',
            label: 'Gestations',
            value: activeGestations,
            name:
              gestationSpeciesRows.length > 1
                ? `Gestations: ${activeGestations}, choose species to open Breeding Record`
                : gestationTargetName
                  ? `Gestations: ${activeGestations}, open ${gestationTargetName} Breeding Record`
                  : `Gestations: ${activeGestations}, open species list`,
            onClick: () => openSummaryTarget('gestations'),
            expanded: gestationSpeciesRows.length > 1 ? summaryPicker === 'gestations' : undefined,
          },
        ]
      : []),
    ...(tasksEnabled
      ? [
          {
            key: 'tasks',
            label: 'Open Tasks',
            value: openTasks,
            name:
              taskSpeciesRows.length > 1
                ? `Open Tasks: ${openTasks}, choose species to open Tasks`
                : taskTargetName
                  ? `Open Tasks: ${openTasks}, open ${taskTargetName} Tasks`
                  : `Open Tasks: ${openTasks}, open species list`,
            onClick: () => openSummaryTarget('tasks'),
            expanded: taskSpeciesRows.length > 1 ? summaryPicker === 'tasks' : undefined,
          },
        ]
      : []),
    {
      key: 'startup',
      label: 'Startup',
      value: pinnedName || 'Home',
      name: `Startup: ${pinnedName || 'Home'}, open startup setting in Settings`,
      onClick: () => onOpenSettings?.(),
      shrink: true,
    },
  ];

  return (
    <>
        {/* Ultra-Compact 4-Metric Summary Bar. Each item is a control that opens the
            screen or section where those records are seen. Flex-wrap, not a grid: the narrow-screen
            reflow rule turns every grid-cols track into one column, which stacked the four items as
            four rows on a 360 px phone. */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-0.5 py-1 flex flex-wrap items-stretch gap-0.5 sm:gap-1">
                {summaryItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onClick}
                    aria-label={item.name}
                    aria-expanded={item.expanded}
                    className={`${HOME_SUMMARY_CELL_CLASS} ${item.shrink ? 'shrink min-w-0' : 'shrink-0'}`}
                  >
                    <span className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap">
                      {item.label}
                    </span>
                    <span
                      className={
                        item.shrink
                          ? 'text-[11px] font-semibold truncate'
                          : 'font-mono text-xs font-semibold tabular-nums'
                      }
                    >
                      {item.value}
                    </span>
                  </button>
                ))}
              </div>
              {summaryPicker && pickerRows.length > 1 && (
                <div
                  role="group"
                  aria-label={summaryPicker === 'gestations' ? 'Open Breeding Record by species' : 'Open Tasks by species'}
                  className="flex flex-wrap items-center gap-1.5 px-0.5 text-[11px]"
                >
                  <span className="text-[var(--workspace-muted)]">
                    {summaryPicker === 'gestations' ? 'Breeding Record for:' : 'Tasks for:'}
                  </span>
                  {pickerRows.map((row) => (
                    <button
                      key={row.name}
                      type="button"
                      onClick={() => {
                        setSummaryPicker(null);
                        onOpenSpecies(row.name, summaryPicker === 'gestations' ? 'breeding' : 'tasks');
                      }}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium"
                    >
                      {row.name} ({row.count})
                    </button>
                  ))}
                </div>
              )}
            </div>
        </div>
    </>
  );
}
