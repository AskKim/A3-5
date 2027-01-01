/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Calendar import dialog body helpers: .ics refusal and empty-calendar checks, animal label, and the no-pairing summary lines.
 */
import type { Animal } from '../../domain/models';
import { MAX_ICS_EVENTS, MAX_ICS_LINES, type EmptyCalendarKind, type CalendarImportApplyRow } from './shared';
import type { CalendarImportRow } from '../../domain/calendarImportMatching';
import type { CalendarImportRowChoice } from '../../domain/calendarImportApply';

export function icsRefusal(fileName: string, problem: string): string {
  return `“${fileName}” ${problem} Pick a smaller .ics file.`;
}

export function icsTextCapRefusal(text: string, fileName: string): string | null {
  if (!text) return null;
  let lines = 1;
  let events = 0;
  let lineStart = 0;
  for (let i = 0; i <= text.length; i += 1) {
    const atEnd = i === text.length;
    const code = atEnd ? -1 : text.charCodeAt(i);
    if (!atEnd && code !== 10 && code !== 13) continue;
    if (text.slice(lineStart, i).trim().toUpperCase() === 'BEGIN:VEVENT') {
      events += 1;
      if (events > MAX_ICS_EVENTS) return icsRefusal(fileName, 'has over 1,000 events, so it was not opened.');
    }
    if (atEnd) break;
    if (code === 13 && text.charCodeAt(i + 1) === 10) i += 1;
    lines += 1;
    if (lines > MAX_ICS_LINES) return icsRefusal(fileName, 'has over 10,000 lines, so it was not opened.');
    lineStart = i + 1;
  }
  return null;
}

export function emptyCalendarKindFor(text: string): EmptyCalendarKind {
  return /\bBEGIN:VCALENDAR\b/i.test(text) ? 'calendar-no-events' : 'not-calendar';
}

export function formatCalendarAnimalLabel(animal: Animal | undefined): string {
  if (!animal) return '';
  const tattoo = animal.tattoo ? ` · ${animal.tattoo}` : '';
  return `${animal.name || '(unnamed)'}${tattoo}`;
}


export function buildNoPairingSummaryLines(
  pendingRows: CalendarImportApplyRow[],
  rows: CalendarImportRow[],
  savedMatchByEvent: Map<string, string>,
  choices: Record<string, CalendarImportRowChoice>,
  rowChoice: (row: CalendarImportRow) => CalendarImportRowChoice
): string[] {
  const noPairingSummaryLines: string[] = [];
  if (pendingRows.length === 0 && rows.length > 0) {
    const counts = {
      missingTitle: 0,
      unreadableDate: 0,
      notPairing: 0,
      speciesNotSettled: 0,
      twoSpecies: 0,
      codeUnassigned: 0,
      animalUnmatched: 0,
      skippedByYou: 0,
      savedMatch: 0,
      other: 0,
    };
    for (const row of rows) {
      if (row.status === 'unparsed') {
        if (row.skipKind === 'missing-title') counts.missingTitle += 1;
        else if (row.skipKind === 'unreadable-date') counts.unreadableDate += 1;
        else counts.notPairing += 1;
      } else if (row.status === 'species-unknown') {
        if (row.skipKind === 'two-species') counts.twoSpecies += 1;
        else if (row.skipKind === 'code-unassigned' || row.speciesCode) counts.codeUnassigned += 1;
        else counts.speciesNotSettled += 1;
      } else if (row.status === 'animal-unmatched') counts.animalUnmatched += 1;
      else if (row.status === 'matched') {
        const effectiveChoice =
          savedMatchByEvent.has(row.eventId) && !choices[row.eventId] ? 'skip' : rowChoice(row);
        if (savedMatchByEvent.has(row.eventId) && !choices[row.eventId]) counts.savedMatch += 1;
        else if (effectiveChoice === 'skip') counts.skippedByYou += 1;
        else counts.other += 1;
      }
    }
    if (counts.missingTitle > 0) {
      noPairingSummaryLines.push(
        `${counts.missingTitle} calendar ${counts.missingTitle === 1 ? 'entry has' : 'entries have'} no title and ${counts.missingTitle === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
    if (counts.unreadableDate > 0) {
      noPairingSummaryLines.push(
        `${counts.unreadableDate} calendar ${counts.unreadableDate === 1 ? 'entry has' : 'entries have'} a date that could not be read and ${counts.unreadableDate === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
    if (counts.notPairing > 0) {
      noPairingSummaryLines.push(
        `${counts.notPairing} ${counts.notPairing === 1 ? 'title is' : 'titles are'} not a pairing (tasks, shows and notes) and stay skipped.`
      );
    }
    if (counts.speciesNotSettled > 0) {
      noPairingSummaryLines.push(
        `${counts.speciesNotSettled} pairing ${counts.speciesNotSettled === 1 ? 'title names' : 'titles name'} an animal that is not in your herd, so the species could not be read from the title; ${counts.speciesNotSettled === 1 ? 'it stays' : 'they stay'} skipped. Tick “My calendar titles have no species code” in Settings to import these under one species.`
      );
    }
    if (counts.twoSpecies > 0) {
      noPairingSummaryLines.push(
        `${counts.twoSpecies} pairing ${counts.twoSpecies === 1 ? 'title names' : 'titles name'} animals from two species, so ${counts.twoSpecies === 1 ? 'it stays' : 'they stay'} skipped — add a species code to the title.`
      );
    }
    if (counts.codeUnassigned > 0) {
      noPairingSummaryLines.push(
        `${counts.codeUnassigned} ${counts.codeUnassigned === 1 ? 'title uses' : 'titles use'} a species code that is not assigned yet; ${counts.codeUnassigned === 1 ? 'it stays' : 'they stay'} skipped.`
      );
    }
    if (counts.animalUnmatched > 0) {
      noPairingSummaryLines.push(
        `${counts.animalUnmatched} ${counts.animalUnmatched === 1 ? 'title names' : 'titles name'} a species, but the herd does not match both animals; ${counts.animalUnmatched === 1 ? 'it stays' : 'they stay'} skipped.`
      );
    }
    if (counts.savedMatch > 0) {
      noPairingSummaryLines.push(
        `${counts.savedMatch} ${counts.savedMatch === 1 ? 'entry matches' : 'entries match'} a saved breeding and ${counts.savedMatch === 1 ? 'starts' : 'start'} on Skip.`
      );
    }
    if (counts.skippedByYou > 0) {
      noPairingSummaryLines.push(
        `${counts.skippedByYou} ${counts.skippedByYou === 1 ? 'entry you marked' : 'entries you marked'} Skip.`
      );
    }
    if (counts.other > 0) {
      noPairingSummaryLines.push(
        `${counts.other} ${counts.other === 1 ? 'entry could' : 'entries could'} not be saved as a pairing and ${counts.other === 1 ? 'stays' : 'stay'} skipped.`
      );
    }
  }
  return noPairingSummaryLines;
}
