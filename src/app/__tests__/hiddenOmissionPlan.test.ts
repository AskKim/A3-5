/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Parser coverage for the build-time half of the Module Hider. The plugin reads the route modules
 * in `src/components/routes/` instead of keeping a second route→screen table, so these tests are
 * what makes a new screen fail loudly rather than becoming silently un-omittable.
 */

import { describe, expect, it } from 'vitest';
import {
  hiddenContentModulesWithoutRoute,
  hiddenRouteIdsFor,
  hiddenStubId,
  hiddenStubSource,
  loadRouteSources,
  missingRouteScreens,
  parseRouteScreens,
  planHiddenOmission,
} from '../../../scripts/hidden-omission-plan';

const routeSources = () => loadRouteSources(process.cwd());

describe('hidden screen omission plan', () => {
  it('resolves every route module to a screen module and an export name', () => {
    const parsed = parseRouteScreens(routeSources());

    expect(parsed.routeIds.length).toBeGreaterThanOrEqual(20);
    expect(missingRouteScreens(parsed)).toEqual([]);
    for (const routeId of parsed.routeIds) {
      const screen = parsed.screens[routeId];
      expect(screen?.modulePath).toMatch(/^\.\.\/[A-Za-z]/);
      expect(screen?.exportName.length).toBeGreaterThan(0);
    }
  });

  it('omits nothing while every module is active', () => {
    expect(planHiddenOmission(parseRouteScreens(routeSources()), [])).toEqual([]);
  });

  it('omits the screen of a hidden route id', () => {
    const omitted = planHiddenOmission(parseRouteScreens(routeSources()), ['judge']);

    expect(omitted).toHaveLength(1);
    expect(omitted[0]).toMatchObject({
      id: 'judge',
      component: 'JudgeNotebookScreen',
      modulePath: '../JudgeNotebookScreen',
      exportName: 'JudgeNotebookScreen',
    });
  });

  it('leaves a hidden module that is not a route to its launchers', () => {
    expect(planHiddenOmission(parseRouteScreens(routeSources()), ['ocr-parser'])).toEqual([]);
  });

  it('throws rather than shipping a hidden route with no parseable screen', () => {
    const parsed = parseRouteScreens(routeSources());
    const doctored = {
      routeIds: [...parsed.routeIds, 'ghost'],
      screens: parsed.screens,
    };

    expect(() => planHiddenOmission(doctored, ['ghost'])).toThrow(/ghost.*hidden.*no parseable screen/s);
  });

  it('names hidden content modules that no route renders', () => {
    const parsed = parseRouteScreens(routeSources());

    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, ['genetics'])).toEqual(['genetics']);
    expect(
      hiddenContentModulesWithoutRoute(parsed.routeIds, ['judge', 'genetics', 'ocr-parser'])
    ).toEqual(['genetics']);
    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, ['ocr-parser'])).toEqual([]);
    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, [])).toEqual([]);
  });

  it('serves a stub under a virtual id that keeps the named export', () => {
    const stub = hiddenStubSource('JudgeNotebookScreen');

    expect(hiddenStubId('JudgeNotebookScreen')).not.toBe(hiddenStubId('HerdScreen'));
    expect(stub).toContain('export const JudgeNotebookScreen = () => null;');
    expect(stub).toContain('export default JudgeNotebookScreen;');
  });

  it('drops the screens an owner takes with it, as the runtime gate does', () => {
    const parsed = parseRouteScreens(routeSources());

    // The folder, not a hand-kept list, is the route order: sorted by module file name.
    expect(hiddenRouteIdsFor(parsed.routeIds, ['admin'])).toEqual([
      'admin',
      'modules',
      'prompts',
      'suggestions',
    ]);
    expect(planHiddenOmission(parsed, hiddenRouteIdsFor(parsed.routeIds, ['admin'])).map(
      (screen) => screen.id
    )).toEqual(['admin', 'modules', 'prompts', 'suggestions']);
    expect(hiddenRouteIdsFor(parsed.routeIds, ['judge'])).toEqual(['judge']);
    expect(hiddenRouteIdsFor(parsed.routeIds, [])).toEqual([]);
  });
});
