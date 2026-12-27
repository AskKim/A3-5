/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the Task List Spreadsheet this app writes back in, so a task file can
 * make a round trip through Excel or Google Sheets. A file that cannot be read cleanly is refused
 * as a whole, with one sentence that names the row and reason.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reads the headers `exportTasksCsv` writes (case-insensitive, trimmed). `Task` is required; every
 * other exported column is optional and gets a safe default when its column is absent. All exported
 * values that the screen does not show (`Linked_Animal_ID`, `Linked_Breeding_ID`, timestamps) are
 * carried onto the task unchanged, and every row is either accepted or the whole plan throws.
 */

import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  generateUuid,
  type TaskCategory,
  type TaskPriority,
  type WorkspaceTask,
} from '../models';
import { MAX_CSV_ROWS, MAX_CSV_TEXT_BYTES } from '../inputSanitization';
import { normalizeFlexibleDateIso } from '@engine/codecs/archiveAndCsvUtils';

export const TASK_CSV_TOO_LARGE = 'Task CSV is too large; split it and try again.';

export interface TaskCsvImportPlan {
  tasks: WorkspaceTask[];
}

type TaskCsvField =
  | 'species'
  | 'task'
  | 'due'
  | 'category'
  | 'priority'
  | 'status'
  | 'animal'
  | 'linked_animal_id'
  | 'linked_breeding_id'
  | 'created_at'
  | 'updated_at';

const TASK_CSV_FIELDS: readonly TaskCsvField[] = [
  'species',
  'task',
  'due',
  'category',
  'priority',
  'status',
  'animal',
  'linked_animal_id',
  'linked_breeding_id',
  'created_at',
  'updated_at',
];

const normalizeHeader = (value: string) =>
  value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

/** Splits one RFC-4180 row into cells, keeping commas and doubled quotes inside quoted cells. */
function splitCells(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === ',') {
      cells.push(cell);
      cell = '';
    } else cell += ch;
  }
  cells.push(cell);
  return cells;
}

/** Reads a whole file into rows; quoted cells may hold line breaks. */
function readRows(raw: string): string[] {
  if (new TextEncoder().encode(raw).byteLength > MAX_CSV_TEXT_BYTES) {
    throw new Error(TASK_CSV_TOO_LARGE);
  }
  const rows: string[] = [];
  const pushRow = (value: string) => {
    if (!value.trim()) return;
    rows.push(value.replace(/\r$/, ''));
    if (rows.length > MAX_CSV_ROWS + 1) {
      throw new Error(
        `Task CSV has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows; split it and try again.`
      );
    }
  };
  let row = '';
  let quoted = false;
  let cellStart = true;
  const text = raw.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        row += '""';
        i++;
        continue;
      }
      if (ch === '"') quoted = false;
      row += ch;
      continue;
    }
    if (ch === '"' && cellStart) quoted = true;
    if (ch === '\n') {
      pushRow(row);
      row = '';
      cellStart = true;
      continue;
    }
    cellStart = ch === ',';
    row += ch;
  }
  if (quoted) throw new Error('That file has an unclosed quote. Check the CSV and try again.');
  pushRow(row);
  return rows;
}

/** Reads a task CSV and returns every task it contains, or throws one clear sentence. */
export function planTaskCsvImport(
  raw: string,
  fallbackSpecies: string,
  opts?: { nowIso?: string; newId?: () => string }
): TaskCsvImportPlan {
  const nowIso = opts?.nowIso ?? new Date().toISOString();
  const newId = opts?.newId ?? (() => generateUuid());
  const rows = readRows(raw);
  if (rows.length === 0) {
    throw new Error('That file is empty. Pick the Task List Spreadsheet this app exports.');
  }

  const headerCells = splitCells(rows[0]).map(normalizeHeader);
  const columnIndexes = new Map<TaskCsvField, number>();
  for (const field of TASK_CSV_FIELDS) {
    const index = headerCells.indexOf(field);
    if (index >= 0) columnIndexes.set(field, index);
  }
  if (!columnIndexes.has('task')) {
    throw new Error(
      'That file is missing the Task column. Pick the Task List Spreadsheet this app exports.'
    );
  }

  const dataRows = rows.slice(1);
  if (dataRows.length === 0) {
    throw new Error('No tasks in that file. Pick a Task List Spreadsheet with at least one task.');
  }

  const tasks: WorkspaceTask[] = [];
  for (let i = 0; i < dataRows.length; i++) {
    const cells = splitCells(dataRows[i]);
    if (cells.every((cell) => !cell.trim())) continue;
    const line = i + 2;
    const cell = (field: TaskCsvField): string => {
      const index = columnIndexes.get(field);
      return index === undefined ? '' : cells[index] ?? '';
    };
    const fail = (reason: string): never => {
      throw new Error(`Row ${line}: ${reason}.`);
    };

    const title = cell('task').trim();
    if (!title) fail('Task is blank');

    const species = cell('species').trim() || fallbackSpecies.trim() || 'Rabbit';

    const dueText = cell('due').trim();
    let dueDateIso = '';
    if (dueText) {
      dueDateIso = normalizeFlexibleDateIso(dueText);
      if (!dueDateIso) fail(`Due date "${dueText}" could not be read`);
    }

    const categoryText = cell('category').trim();
    const category = categoryText
      ? TASK_CATEGORIES.find((entry) => entry.toLowerCase() === categoryText.toLowerCase())
      : ('Care' as TaskCategory);
    if (!category) fail(`Category "${categoryText}" is not a task category`);

    const priorityText = cell('priority').trim();
    const priority = priorityText
      ? TASK_PRIORITIES.find((entry) => entry.toLowerCase() === priorityText.toLowerCase())
      : ('Normal' as TaskPriority);
    if (!priority) fail(`Priority "${priorityText}" is not High, Normal, or Low`);

    const statusText = cell('status').trim().toLowerCase();
    if (statusText && statusText !== 'open' && statusText !== 'completed') {
      fail(`Status "${cell('status').trim()}" is not Open or Completed`);
    }
    const completed = statusText === 'completed';

    const createdRaw = cell('created_at');
    const updatedRaw = cell('updated_at');
    const createdAt = createdRaw.trim() ? createdRaw : nowIso;
    const updatedAt = updatedRaw.trim() ? updatedRaw : createdAt;

    tasks.push({
      id: newId(),
      species,
      title,
      category: category as TaskCategory,
      priority: priority as TaskPriority,
      startDateIso: '',
      dueDateIso,
      linkedAnimalId: cell('linked_animal_id').trim(),
      linkedAnimalName: cell('animal').trim(),
      linkedBreedingId: cell('linked_breeding_id').trim(),
      completed,
      _rev: 1,
      createdAt,
      updatedAt,
    });
  }

  if (tasks.length === 0) {
    throw new Error('No tasks in that file. Pick a Task List Spreadsheet with at least one task.');
  }
  return { tasks };
}
