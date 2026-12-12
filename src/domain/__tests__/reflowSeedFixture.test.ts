/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small workspace the reflow sweep imports is checked here, so a broken
 * fixture fails a test instead of quietly measuring an empty app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/fixtures/reflow-seed.json` is the only data `scripts/reflow-app-routes.ts` seeds. It must
 * stay small, carry the `reflow-` ids (never `seed-`, which the app treats as testing data), and keep
 * one record per family the in-app screens need, or a route loses its door and the sweep reports a
 * limit instead of a measurement.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseWorkspaceBackupJson } from '../syncAndExports';
import { makeSettings } from './testFixtures';

const FIXTURE = path.join(process.cwd(), 'scripts/fixtures/reflow-seed.json');

describe('reflow seed fixture', () => {
  const json = fs.readFileSync(FIXTURE, 'utf8');
  const snapshot = parseWorkspaceBackupJson(json, makeSettings());

  it('stays small enough to read and to commit', () => {
    expect(json.length).toBeLessThan(40_000);
    expect(snapshot.animals.length).toBeLessThanOrEqual(4);
  });

  it('carries one record for every family an in-app route needs', () => {
    expect(snapshot.animals.length).toBeGreaterThanOrEqual(2);
    expect(snapshot.tasks?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.shows?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.feedBatches?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.feedAllocations?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.clientContacts?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.waitlistEntries?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.judgeAssignments?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.breedings?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(snapshot.settings.enableJudgeNotebook).toBe(true);
  });

  it('never borrows the sample herd', () => {
    const ids = [
      ...snapshot.animals.map((row) => row.id),
      ...(snapshot.tasks ?? []).map((row) => row.id),
      ...(snapshot.shows ?? []).map((row) => row.id),
      ...(snapshot.feedBatches ?? []).map((row) => row.id),
    ];
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(id.startsWith('reflow-')).toBe(true);
      expect(id.startsWith('seed-')).toBe(false);
    }
  });
});
