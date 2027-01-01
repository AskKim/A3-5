/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the calm Morning Barn Briefing text: due tasks, expected litters,
 * active medication holds, and how old the last backup is.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure text builder for T5-04b. It reuses the existing alert, withdrawal-poster and backup-status
 * selectors and adds no new business rules. Reads only; zero DOM/store/network calls.
 */
import { buildWithdrawalHoldPosterRows } from '@askkim/care-log/withdrawalHoldPoster';
import {
  evaluateSpeciesArrivingBabiesAlert,
  evaluateSpeciesDueTasksAlert,
} from './alerts';
import { evaluateBackupStatus, type LastBackupMeta } from './backupStatus';
import {
  formatReadableDate,
  formatWithdrawalHoldLabel,
  type Animal,
  type BreedingRecord,
  type CareLog,
  type SpeciesProfile,
  type WorkspaceSnapshot,
  type WorkspaceTask,
} from './models';

export interface MorningBarnBriefingInput {
  todayIso: string;
  nowMs?: number;
  speciesProfile: SpeciesProfile;
  animals: readonly Animal[];
  tasks: readonly WorkspaceTask[];
  breedings: readonly BreedingRecord[];
  careLogs: readonly CareLog[];
  snapshot: WorkspaceSnapshot;
  lastBackupMeta?: LastBackupMeta | null;
}

export interface MorningBarnBriefingSection {
  heading: string;
  lines: string[];
}

export interface MorningBarnBriefing {
  title: string;
  dateLabel: string;
  sections: MorningBarnBriefingSection[];
  text: string;
}

/** Builds readable briefing lines from today's workspace facts as of `todayIso`. */
export function buildMorningBarnBriefing(input: MorningBarnBriefingInput): MorningBarnBriefing {
  const { todayIso, speciesProfile } = input;
  const dueAlert = evaluateSpeciesDueTasksAlert([...input.tasks], speciesProfile.name, {
    todayIso,
  });
  const arrivingAlert = evaluateSpeciesArrivingBabiesAlert(
    [...input.breedings],
    speciesProfile,
    { todayIso }
  );
  const withdrawalRows = buildWithdrawalHoldPosterRows({
    animals: input.animals,
    careLogs: input.careLogs,
    speciesName: speciesProfile.name,
    todayIso,
  });
  const backup = evaluateBackupStatus(
    input.snapshot,
    input.lastBackupMeta ?? input.snapshot.settings.lastBackupMeta ?? null,
    input.nowMs
  );

  const dueLines =
    dueAlert.tasks.length === 0
      ? ['No tasks due today.']
      : dueAlert.tasks.map((task) => {
          const dateLabel = formatReadableDate(task.dueDateIso);
          const timing =
            task.dueDateIso < todayIso ? `overdue since ${dateLabel}` : 'due today';
          return `${task.title || 'Open task'} — ${timing}.`;
        });

  const litterLines =
    arrivingAlert.items.length === 0
      ? ['No litters expected in the next few days.']
      : arrivingAlert.items.map((item) => {
          const dam = item.breeding.damName || 'Dam';
          const sire = item.breeding.sireName || 'Sire';
          const dateLabel = formatReadableDate(item.breeding.expectedDueDateIso);
          return `${dam} × ${sire} — ${item.timingLabel}, expected ${dateLabel}.`;
        });

  const holdLines =
    withdrawalRows.length === 0
      ? ['No active medication holds.']
      : withdrawalRows.map((row) => {
          const holdLabel = formatWithdrawalHoldLabel(row.clearOnIso);
          return `${row.animalName}: ${row.medication} — ${holdLabel}.`;
        });

  const backupLine =
    backup.level === 'never_backed_up'
      ? 'No backup saved off this device yet.'
      : `Last backup: ${backup.lastExportRelative || backup.lastExportLabel} — ${backup.headline}.`;

  const title = 'Morning Barn Briefing';
  const dateLabel = `${speciesProfile.name} · ${formatReadableDate(todayIso)}`;
  const sections: MorningBarnBriefingSection[] = [
    { heading: 'Due tasks', lines: dueLines },
    { heading: 'Litters and expected births', lines: litterLines },
    { heading: 'Medication holds', lines: holdLines },
    { heading: 'Last backup', lines: [backupLine] },
  ];
  const text = [
    title,
    dateLabel,
    ...sections.flatMap((section) => [`${section.heading}:`, ...section.lines]),
  ].join('\n');

  return { title, dateLabel, sections, text };
}
