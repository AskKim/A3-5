/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that a 10 lb animal is the same weight on every screen, in the CSV file
 * and in the printed PDF, and that no module has started carrying its own pound-to-gram number again.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behaviour of `src/engine/primitives/weightUnits.ts` and of every surface that converts a weight:
 * `parseWeightInputToGrams` (`src/domain/models/helpers.ts`), `formatWeight`, `formatPedigreeWeight`,
 * the CSV reader (`parseFlexibleWeightToGrams`, `src/engine/codecs/archiveAndCsvUtils.ts`), the
 * growth axis helpers (`src/domain/growthAnalytics/formatting.ts`) and the report rate formatter
 * (`src/domain/reportGenerators/reportHelpers.ts`). Then a source scan: `453.59237` and
 * `28.3495231` may appear only in the owner module.
 *
 * The rule under test: a stored weight is whole grams (`Math.round`), every pound figure is computed
 * from those grams, and pounds display to one decimal place.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GRAMS_PER_OUNCE,
  GRAMS_PER_POUND,
  gramsFromOunces,
  gramsFromPounds,
  gramsFromPoundsOunces,
  poundsFromGrams,
} from '@engine/primitives/weightUnits';
import { formatPedigreeWeight, formatWeight } from '../models';
import { parseWeightInputToGrams } from '../models/weightInput';
import { formatCompactWeightAxisTick, gramsToAxisNumeric } from '@askkim/pedigree-growth/growthAnalytics';
import { formatWeightRatePerDay } from '../reportGenerators/reportHelpers';
import { parseFlexibleWeightToGrams } from '@engine/codecs/archiveAndCsvUtils';

describe('one pound, one rounding rule', () => {
  it('stores whole grams from a pound figure', () => {
    expect(GRAMS_PER_POUND).toBe(453.59237);
    expect(GRAMS_PER_OUNCE).toBe(28.349523125);
    expect(gramsFromPounds(10)).toBe(4536);
    expect(gramsFromPoundsOunces(10, 4)).toBe(4649);
    expect(gramsFromOunces(16)).toBe(454);
    expect(poundsFromGrams(4536)).toBeCloseTo(10.0, 3);
  });

  it('reads 10 lb typed into the weight field as 4,536 g', () => {
    expect(parseWeightInputToGrams('10', 'lbs')).toBe(4536);
    expect(parseWeightInputToGrams('10#0', 'lbs_oz')).toBe(4536);
    expect(parseWeightInputToGrams('10.00', 'kg')).toBe(10000);
  });

  it('reads 10 lb out of a CSV cell as 4,536 g', () => {
    expect(parseFlexibleWeightToGrams('10 lbs')).toBe(4536);
    expect(parseFlexibleWeightToGrams('10 lb 4 oz')).toBe(4649);
    expect(parseFlexibleWeightToGrams('16 oz')).toBe(454);
  });

  it('prints 10 lb the same on the herd row, the pedigree and the PDF weight line', () => {
    expect(formatWeight(4536, 'lbs')).toBe('10.0 lbs');
    expect(formatWeight(4536, 'lbs_oz')).toBe('10 lb 0 oz');
    expect(formatWeight(4536, 'lbs_oz_hash')).toBe('10#0');
    expect(formatPedigreeWeight(4536, 'lbs')).toBe('10.0 lbs');
    expect(formatPedigreeWeight(4536, 'lbs', true)).toBe('10.00');
    expect(formatCompactWeightAxisTick(4536, 'lbs')).toBe('10.0lb');
    expect(gramsToAxisNumeric(4536, 'lbs')).toBe(10);
  });

  it('keeps a pound-per-day rate at three decimals, on the shared constant', () => {
    expect(formatWeightRatePerDay(453.59237, 'lbs')).toBe('1.000 lb/day (453.6 g/day)');
  });

  it('shows ounces per day in pounds-and-ounces mode, like the Growth lab', () => {
    expect(formatWeightRatePerDay(28.349523125, 'lbs_oz')).toBe('1.00 oz/day (28.3 g/day)');
    expect(formatWeightRatePerDay(-28.349523125, 'lbs_oz_hash')).toBe('-1.00 oz/day (-28.3 g/day)');
  });
});

/** Walk `src/` and return every file outside the owner that still carries a conversion constant. */
const strayConstants = (): string[] => {
  const root = path.join(process.cwd(), 'src');
  const owner = 'src/engine/primitives/weightUnits.ts';
  const offenders: string[] = [];
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
    const full = path.join(entry.parentPath, entry.name);
    const relative = path.relative(process.cwd(), full).split(path.sep).join('/');
    if (relative.includes('/__tests__/') || relative === owner) continue;
    if (/453\.59237|28\.3495231/.test(readFileSync(full, 'utf8'))) offenders.push(relative);
  }
  return offenders;
};

describe('one constant, not six', () => {
  it('keeps the pound and ounce constants in the engine module only', () => {
    expect(strayConstants()).toEqual([]);
  });
});

/**
 * Weight boxes that are not the shared WeightField, and why they stay raw:
 * - Feed ledger Wt / Bag: a quantity per bag in its own Unit box (lbs, kg, bales or bags).
 * - Scanned pedigree weight: OCR text with the unit written inside it (for example 4# 8oz).
 * - Bench WO-82 batch weight table rows: one screen-level unit and a compact per-row New Wt box
 *   that calls `parseWeightInputToGrams` directly, so a per-row WeightField unit select would
 *   slow two-person weigh-in entry.
 */
const RAW_WEIGHT_INPUT_ALLOWED: Record<string, string> = {
  'src/components/feed-ledger/FeedLedgerBatchModal.tsx': 'Wt / Bag',
  'src/components/pedigreeOcr/PedigreeOcrScannerPanelPart4.tsx': 'Weight',
  'src/components/bench/BenchTableMode.tsx': 'New weight for',
};

/** Walk `src/components` and return every raw weight input outside the shared WeightField. */
const rawWeightInputs = (): string[] => {
  const root = path.join(process.cwd(), 'src/components');
  const offenders: string[] = [];
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.tsx')) continue;
    const full = path.join(entry.parentPath, entry.name);
    const relative = path.relative(process.cwd(), full).split(path.sep).join('/');
    if (relative.includes('/__tests__/') || relative === 'src/components/WeightUnitSelect.tsx') continue;
    const source = readFileSync(full, 'utf8');
    for (const match of source.matchAll(/<input\b[\s\S]*?\/>/g)) {
      const raw = match[0];
      const type = /\btype="([^"]+)"/.exec(raw)?.[1] ?? 'text';
      if (['checkbox', 'radio', 'range', 'date', 'file', 'hidden', 'color', 'search'].includes(type)) {
        continue;
      }
      const attrs = [
        ...raw.matchAll(/\b(?:aria-label|placeholder)=(?:"([^"]*)"|\{`([^`]*)`\}|\{'([^']*)'\})/g),
      ]
        .map((m) => m[1] ?? m[2] ?? m[3] ?? '')
        .join(' ');
      const start = match.index ?? 0;
      let before = source.slice(Math.max(0, start - 280), start);
      before = before.replace(/(?:\s*<\/[A-Za-z][^<>]*>)*\s*$/, '');
      const tail = before.slice(before.lastIndexOf('>') + 1).replace(/<[^>]*>/g, ' ');
      const context = `${tail} ${attrs}`.replace(/\s+/g, ' ').trim();
      if (!/\bweight\b|\bwt\b|wt \/ bag/i.test(context)) continue;
      // The IAGARB scorecard's "Weight (/20)" is judging points, not a mass; a weight check
      // summary placeholder is not a weight entry.
      if (/\(\/\d+\)|\bscore\b|\bpoints\b|%|weight[\s-]*(?:check|gain|trend|unit)\b/i.test(context)) {
        continue;
      }
      const allowed = RAW_WEIGHT_INPUT_ALLOWED[relative];
      if (allowed && context.includes(allowed)) continue;
      const line = source.slice(0, start).split('\n').length;
      offenders.push(`${relative}:${line} (${context})`);
    }
  }
  return offenders;
};

describe('one weight field, not many', () => {
  it('uses the shared WeightField for every weight box outside the documented raw cases', () => {
    expect(rawWeightInputs()).toEqual([]);
  });
});
