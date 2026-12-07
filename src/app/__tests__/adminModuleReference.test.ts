/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Admin module chart must describe the registry exactly: one row per registered module, no
 * invented rows, framework before content, and a `suite` that agrees with its evidence class. The
 * copy is what a release review reads before hiding a module, so these assertions are the guard
 * that it cannot quietly fall behind `APP_MODULES`.
 */

import { describe, expect, it } from 'vitest';
import { APP_MODULES, CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS } from '../ModuleHider';
import {
  ADMIN_MODULE_REFERENCE,
  buildAdminModuleChart,
  MODULE_CHART_LEGEND,
  MODULE_CHECK_LABELS,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDER_BEHAVIOUR,
  MODULE_HIDE_EFFECT_LABELS,
  summarizeAdminModuleChart,
} from '../adminModuleReference';

describe('adminModuleReference — the chart is the registry, described', () => {
  it('describes every registered module exactly once, and invents none', () => {
    const registeredIds = APP_MODULES.map((module) => module.id).sort();
    const referenceIds = Object.keys(ADMIN_MODULE_REFERENCE).sort();

    expect(referenceIds).toEqual(registeredIds);
    expect(buildAdminModuleChart().map((row) => row.id)).toHaveLength(registeredIds.length);
    expect(new Set(buildAdminModuleChart().map((row) => row.id)).size).toBe(registeredIds.length);
  });

  it('keeps the framework and content id lists disjoint', () => {
    const overlap = FRAMEWORK_MODULE_IDS.filter((id) =>
      (CONTENT_MODULE_IDS as readonly string[]).includes(id)
    );
    expect(overlap).toEqual([]);
  });

  it('sorts framework before content and alphabetically inside each group', () => {
    const rows = buildAdminModuleChart();
    const categories = rows.map((row) => row.category);
    const firstContent = categories.indexOf('content');
    const lastFramework = categories.lastIndexOf('framework');

    expect(lastFramework).toBeLessThan(firstContent);

    for (const category of ['framework', 'content'] as const) {
      const titles = rows.filter((row) => row.category === category).map((row) => row.title);
      expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
    }
  });

  it('passes the registration status through, so a hidden module reads as hidden', () => {
    const hiddenId = 'breeding';
    const withHidden = APP_MODULES.map((module) =>
      module.id === hiddenId ? { ...module, status: 'hidden' as const } : module
    );

    const rows = buildAdminModuleChart(withHidden);
    const hiddenIds = withHidden
      .filter((module) => module.status === 'hidden')
      .map((module) => module.id);
    expect(rows.find((row) => row.id === hiddenId)?.status).toBe('hidden');
    // The chart is sorted framework-then-title, the registry is in declaration order, so the two
    // lists only agree as sets — with `binder` hidden, "Binder" now sorts before "Breeding".
    expect(rows.filter((row) => row.status === 'hidden').map((row) => row.id).sort()).toEqual(
      [...hiddenIds].sort()
    );
    expect(summarizeAdminModuleChart(rows).hidden).toBe(hiddenIds.length);
  });

  it('keeps evidence and suite in agreement — tested means a named file', () => {
    for (const row of buildAdminModuleChart()) {
      if (row.evidence === 'tested') {
        expect(row.suite, `${row.id} claims tests but names no suite`).toMatch(
          /^src\/.+\/__tests__\/.+\.(test\.ts|test\.tsx|render\.test\.tsx)$/
        );
      }
      if (row.evidence === 'nothing') {
        expect(row.suite).toBeNull();
      }
    }
  });

  it('writes human copy for every row, including the hide consequence', () => {
    for (const row of buildAdminModuleChart()) {
      expect(row.title.trim().length, `${row.id} has no title`).toBeGreaterThan(0);
      expect(row.summary.trim().length, `${row.id} has no summary`).toBeGreaterThan(20);
      expect(row.hideNote.trim().length, `${row.id} has no hide note`).toBeGreaterThan(10);
      expect(Object.keys(MODULE_HIDE_EFFECT_LABELS)).toContain(row.hideEffect);
      expect(Object.keys(MODULE_EVIDENCE_LABELS)).toContain(row.evidence);
    }
  });

  it('counts groups, hidden modules and inert switches for the header', () => {
    const rows = buildAdminModuleChart();
    const summary = summarizeAdminModuleChart(rows);

    expect(summary.framework).toBe(FRAMEWORK_MODULE_IDS.length);
    expect(summary.content).toBe(CONTENT_MODULE_IDS.length);
    expect(summary.hidden).toBe(
      APP_MODULES.filter((module) => module.status === 'hidden').length
    );
    expect(summary.inert).toBe(rows.filter((row) => row.hideEffect === 'none').length);
  });

  it('states both sides of the Module Hider contract now that hiding is also a build switch', () => {
    expect(MODULE_HIDER_BEHAVIOUR.hides.length).toBeGreaterThanOrEqual(3);
    expect(MODULE_HIDER_BEHAVIOUR.keeps.length).toBeGreaterThanOrEqual(3);

    const hides = MODULE_HIDER_BEHAVIOUR.hides.join(' ');
    const keeps = MODULE_HIDER_BEHAVIOUR.keeps.join(' ');

    expect(hides).toMatch(/build/i);
    expect(hides).toMatch(/bundle|precache/i);
    expect(hides).toMatch(/route/i);
    expect(hides).toMatch(/navigation|shortcut/i);
    // The old promise ("its chunk still ships") is the one this reversal removes.
    expect(keeps).not.toMatch(/chunk still ships/i);
    expect(keeps).toMatch(/storage|data paths|record/i);
    expect(keeps).toMatch(/another screen|already uses/i);
  });

  it('records who checked a module outside its suite, AI and person kept apart', () => {
    const rows = buildAdminModuleChart();

    for (const row of rows) {
      for (const check of row.checks ?? []) {
        expect(Object.keys(MODULE_CHECK_LABELS)).toContain(check.by);
        expect(check.who.trim().length, `${row.id} names no checker`).toBeGreaterThan(0);
        expect(check.what.trim().length, `${row.id} records no check`).toBeGreaterThan(20);
        expect(check.on, `${row.id} has no ISO date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }

    // A check on one axis never implies the other: the suite alone is not a sign-off.
    const withChecks = rows.filter((row) => (row.checks?.length ?? 0) > 0);
    expect(withChecks.length).toBeGreaterThan(0);
    expect(withChecks.every((row) => MODULE_EVIDENCE_LABELS[row.evidence])).toBe(true);

    const pedigree = rows.find((row) => row.id === 'pedigree');
    expect(
      pedigree?.checks?.some((check) => check.by === 'ai' && /photo/i.test(check.what)),
      'the printed-pedigree photo check is not recorded'
    ).toBe(true);

    const summary = summarizeAdminModuleChart(rows);
    expect(summary.aiChecked).toBe(
      rows.filter((row) => row.checks?.some((check) => check.by === 'ai')).length
    );
    expect(summary.humanChecked).toBe(
      rows.filter((row) => row.checks?.some((check) => check.by === 'human')).length
    );
  });

  it('explains all three hide outcomes in the legend the screen prints', () => {
    const legend = MODULE_CHART_LEGEND.join(' ');

    expect(legend).toContain('Hides the screen');
    expect(legend).toContain('Hides its launchers');
    expect(legend).toContain('Is this even a thing?');
    expect(legend).toContain('Tested as working');
  });
});
