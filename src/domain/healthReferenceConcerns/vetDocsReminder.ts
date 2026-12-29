/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The external vet PDF backup reminder schedule and messages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Vet PDF backup reminder evaluation moved verbatim out of `src/domain/healthReference.ts` (R10(a)).
 */

import { localDayIso, nowEpochMs } from '../models';
import type { VetDocsBackupReminderEvaluation, VetDocsFolderMeta } from './shared';
import { INITIAL_UNVERIFIED_GRACE_DAYS, normalizeReminderIntervalDays } from './shared';

const MS_PER_DAY = 24 * 60 * 60 * 1000;



export function evaluateVetDocsBackupReminder(

  meta: VetDocsFolderMeta,

  nowMs: number = nowEpochMs(),

  hasDirectoryHandle: boolean = false

): VetDocsBackupReminderEvaluation {

  const intervalDays = normalizeReminderIntervalDays(meta.reminderIntervalDays);

  const hasPointer = Boolean(meta.folderName || hasDirectoryHandle);

  const hasLocationNote = Boolean(meta.folderLocationNote.trim());

  const isConfigured = hasPointer || hasLocationNote;



  if (!isConfigured) {

    return {

      level: 'unconfigured',

      isConfigured: false,

      needsReminder: false,

      showBanner: false,

      ageDays: null,

      nextDueAtIso: null,

      headline: 'No local vet PDF folder pointed yet',

      detail:

        'Connect a folder or record a device path to keep offline vet guides handy and schedule external folder backup reminders.',

    };

  }



  const folderLabel = meta.folderName

    ? `"${meta.folderName}"`

    : `your vet folder (${meta.folderLocationNote.trim()})`;

  const isSnoozed = meta.snoozedUntilMs > nowMs;



  if (meta.lastBackedUpAtIso) {

    const backedUpMs = new Date(meta.lastBackedUpAtIso).getTime();

    if (!Number.isNaN(backedUpMs)) {

      const ageDays = Math.max(0, (nowMs - backedUpMs) / MS_PER_DAY);

      const nextDueMs = backedUpMs + intervalDays * MS_PER_DAY;

      const nextDueAtIso = new Date(nextDueMs).toISOString();



      if (ageDays >= intervalDays) {

        const wholeDays = Math.floor(ageDays);

        if (isSnoozed) {

          return {

            level: 'snoozed',

            isConfigured: true,

            needsReminder: true,

            showBanner: false,

            ageDays,

            nextDueAtIso,

            headline: `Vet PDF folder backup due (snoozed · ${wholeDays}d since last copy)`,

            detail: `Remember to copy ${folderLabel} to an external USB drive, SD card, or synced archive.`,

          };

        }

        return {

          level: 'overdue',

          isConfigured: true,

          needsReminder: true,

          showBanner: true,

          ageDays,

          nextDueAtIso,

          headline: `Back up external vet PDFs (${wholeDays}d since last copy)`,

          detail: `Because local PDF files stay outside app backups, copy ${folderLabel} to another drive or cloud vault every ${intervalDays} days.`,

        };

      }



      return {

        level: 'up_to_date',

        isConfigured: true,

        needsReminder: false,

        showBanner: false,

        ageDays,

        nextDueAtIso,

        headline: 'External veterinary PDF folder backup recorded',

        detail: `Marked backed up ${Math.floor(ageDays)}d ago · Next ${intervalDays}-day reminder scheduled for ${localDayIso(nextDueAtIso)}.`,

      };

    }

  }



  // Never marked backed up yet

  const configuredMs = meta.configuredAtIso ? new Date(meta.configuredAtIso).getTime() : NaN;

  const setupAgeDays = !Number.isNaN(configuredMs)

    ? Math.max(0, (nowMs - configuredMs) / MS_PER_DAY)

    : INITIAL_UNVERIFIED_GRACE_DAYS;



  if (setupAgeDays < INITIAL_UNVERIFIED_GRACE_DAYS) {

    const dueMs = (Number.isNaN(configuredMs) ? nowMs : configuredMs) + INITIAL_UNVERIFIED_GRACE_DAYS * MS_PER_DAY;

    return {

      level: 'initial_unverified',

      isConfigured: true,

      needsReminder: false,

      showBanner: false,

      ageDays: setupAgeDays,

      nextDueAtIso: new Date(dueMs).toISOString(),

      headline: 'External vet folder connected — mark initial backup when ready',

      detail: `Personal PDFs in ${folderLabel} are not included inside The Free Pedigree Project exports; confirm when you have an external copy.`,

    };

  }



  if (isSnoozed) {

    return {

      level: 'snoozed',

      isConfigured: true,

      needsReminder: true,

      showBanner: false,

      ageDays: setupAgeDays,

      nextDueAtIso: null,

      headline: 'External vet PDF backup reminder snoozed',

      detail: `Remember to keep an external copy of ${folderLabel} since PDFs stay outside app .ZIP backups.`,

    };

  }



  return {

    level: 'never_acknowledged',

    isConfigured: true,

    needsReminder: true,

    showBanner: true,

    ageDays: setupAgeDays,

    nextDueAtIso: null,

    headline: 'Back up your external veterinary PDF folder',

    detail: `Local files in ${folderLabel} stay on-device and are not bundled in workspace exports. Save an external copy and confirm below.`,

  };

}
