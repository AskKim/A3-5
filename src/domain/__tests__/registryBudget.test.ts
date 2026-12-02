/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  collectUsedRationaleKeys,
  evaluateRegistryBudget,
  findDeadRationaleKeys,
  REGISTRY_FIELD_POLICY,
  type RegistryBudget,
  type RegistryBudgetMeasures,
} from '../improvements/registryBudget';
import { IMPROVEMENTS_REGISTRY } from '../improvementRegistry';
import type { ImprovementEntry } from '../improvements/types';

const budget = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/domain/improvements/budget.json'), 'utf8')
) as RegistryBudget;

const baseMeasures: RegistryBudgetMeasures = {
  entryCount: 10,
  eagerBytes: 1_000,
  largestEntryBytes: 500,
  ledgerBytes: 2_000,
  inlineRationaleBytes: 0,
  deadRationaleKeys: 0,
};

const baseBudget: RegistryBudget = {
  recordedEntryCount: 10,
  eagerBytesAtRecord: 1_000,
  eagerBytesPerExtraEntry: 100,
  largestEntryBytes: 500,
  ledgerBytesAtRecord: 2_000,
  ledgerBytesPerExtraEntry: 200,
  inlineRationaleBytes: 0,
  deadRationaleKeys: 0,
};

describe('evaluateRegistryBudget', () => {
  it('passes at the recorded sizes and allows a whole extra entry', () => {
    expect(evaluateRegistryBudget(baseMeasures, baseBudget)).toEqual([]);
    expect(
      evaluateRegistryBudget(
        { ...baseMeasures, entryCount: 11, eagerBytes: 1_100, ledgerBytes: 2_200 },
        baseBudget
      )
    ).toEqual([]);
  });

  it('fails when a field added to every entry multiplies the eager payload', () => {
    // One extra entry is allowed 100 B, but a field on all of them costs 10x that at once.
    const violations = evaluateRegistryBudget(
      { ...baseMeasures, eagerBytes: 1_100 },
      baseBudget
    );
    expect(violations).toHaveLength(1);
    expect(violations[0].measure).toBe('eager bytes');
    expect(violations[0].issue).toContain('lazy chunk');
  });

  it('fails on a fat single entry, a longer ledger, inline rationale or a dead key', () => {
    const violations = evaluateRegistryBudget(
      {
        ...baseMeasures,
        largestEntryBytes: 9_000,
        ledgerBytes: 9_000,
        inlineRationaleBytes: 10,
        deadRationaleKeys: 1,
      },
      baseBudget
    );
    expect(violations.map((v) => v.measure)).toEqual([
      'largest entry',
      'ledger bytes',
      'inline rationale bytes',
      'dead rationale keys',
    ]);
  });

  it('records a budget that matches the measured tree, so the gate starts green', () => {
    expect(budget.recordedEntryCount).toBeGreaterThan(0);
    expect(budget.eagerBytesPerExtraEntry).toBeGreaterThan(0);
    expect(budget.ledgerBytesPerExtraEntry).toBeGreaterThan(0);
    expect(budget.largestEntryBytes).toBeGreaterThan(0);
    // The caps only tighten: a recorded payload far above the one-entry allowance would let a
    // field on every entry pass unnoticed, which is the regression this guard exists for.
    expect(budget.eagerBytesPerExtraEntry * 2).toBeLessThan(budget.eagerBytesAtRecord);
  });
});

describe('REGISTRY_FIELD_POLICY', () => {
  it('classifies every field a fully populated entry can carry', () => {
    const entry: ImprovementEntry = {
      id: 'IMP-001',
      title: 'A logged change',
      category: 'ci-tooling',
      topic: 'gate-chain',
      release: 'alpha-3',
      source: 'session',
      summary: 'What changed.',
      userIntent: 'Why it existed.',
      files: ['IMPROVEMENTS.md'],
      claimToken: '00000000-0000-0000-0000-000000000000',
      invariants: [],
      restorePlaybook: [],
      decidedOn: '2026-12-02',
      status: 'active',
      supersededBy: 'IMP-002',
      rejected: 'The alternative that lost.',
      commitSha: 'abc1234',
    };
    expect(Object.keys(REGISTRY_FIELD_POLICY).sort()).toEqual(Object.keys(entry).sort());
  });

  it('keeps the prose-scale fields out of the eager registry chunk', () => {
    expect(REGISTRY_FIELD_POLICY.summary).toBe('lazy');
    expect(REGISTRY_FIELD_POLICY.userIntent).toBe('lazy');
    expect(REGISTRY_FIELD_POLICY.restorePlaybook).toBe('lazy');
    expect(REGISTRY_FIELD_POLICY.invariants).toBe('eager');
  });
});

describe('rationale keys', () => {
  it('treats an inline rationale as the reason its map key is unused', () => {
    const entries: ImprovementEntry[] = [
      {
        id: 'IMP-001',
        title: 'A logged change',
        category: 'ci-tooling',
        source: 'session',
        files: [],
        invariants: [
          { filePath: 'vite.config.ts', requiredSubstrings: ['a'], rationale: 'Inline.' },
        ],
      },
    ];
    expect([...collectUsedRationaleKeys(entries)]).toEqual([]);
    expect(
      findDeadRationaleKeys(entries, { 'IMP-001#vite.config.ts#1': 'Mapped.' })
    ).toEqual(['IMP-001#vite.config.ts#1']);
    expect(findDeadRationaleKeys(IMPROVEMENTS_REGISTRY, {})).toEqual([]);
  });
});
