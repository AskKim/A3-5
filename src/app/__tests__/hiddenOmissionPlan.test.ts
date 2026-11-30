/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Parser coverage for the build-time half of the Module Hider. The plugin reads `src/App.tsx`
 * instead of keeping a second route→screen table, so these tests are what makes a new screen fail
 * loudly rather than becoming silently un-omittable.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hiddenContentModulesWithoutRoute,
  hiddenRouteIdsFor,
  hiddenStubId,
  hiddenStubSource,
  missingRouteScreens,
  parseRouteScreens,
  planHiddenOmission,
} from '../../../scripts/hidden-omission-plan';

const APP_SOURCE = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

describe('hidden screen omission plan', () => {
  it('resolves every route in App.tsx to a screen module and an export name', () => {
    const parsed = parseRouteScreens(APP_SOURCE);

    expect(parsed.routeIds.length).toBeGreaterThanOrEqual(20);
    expect(missingRouteScreens(parsed)).toEqual([]);
    for (const routeId of parsed.routeIds) {
      const screen = parsed.screens[routeId];
      expect(screen?.modulePath).toMatch(/^\.\/components\//);
      expect(screen?.exportName.length).toBeGreaterThan(0);
    }
  });

  it('omits nothing while every module is active', () => {
    expect(planHiddenOmission(parseRouteScreens(APP_SOURCE), [])).toEqual([]);
  });

  it('omits the screen of a hidden route id', () => {
    const omitted = planHiddenOmission(parseRouteScreens(APP_SOURCE), ['judge']);

    expect(omitted).toHaveLength(1);
    expect(omitted[0]).toMatchObject({
      id: 'judge',
      component: 'JudgeNotebookScreen',
      modulePath: './components/JudgeNotebookScreen',
      exportName: 'JudgeNotebookScreen',
    });
  });

  it('leaves a hidden module that is not a route to its launchers', () => {
    expect(planHiddenOmission(parseRouteScreens(APP_SOURCE), ['ocr-parser'])).toEqual([]);
  });

  it('throws rather than shipping a hidden route with no parseable screen', () => {
    const parsed = parseRouteScreens(APP_SOURCE);
    const doctored = {
      routeIds: [...parsed.routeIds, 'ghost'],
      screens: parsed.screens,
    };

    expect(() => planHiddenOmission(doctored, ['ghost'])).toThrow(/ghost.*hidden.*no parseable screen/s);
  });

  it('names hidden content modules that no route renders', () => {
    const parsed = parseRouteScreens(APP_SOURCE);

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
    const parsed = parseRouteScreens(APP_SOURCE);

    expect(hiddenRouteIdsFor(parsed.routeIds, ['admin'])).toEqual([
      'prompts',
      'suggestions',
      'admin',
      'modules',
    ]);
    expect(planHiddenOmission(parsed, hiddenRouteIdsFor(parsed.routeIds, ['admin'])).map(
      (screen) => screen.id
    )).toEqual(['prompts', 'suggestions', 'admin', 'modules']);
    expect(hiddenRouteIdsFor(parsed.routeIds, ['judge'])).toEqual(['judge']);
    expect(hiddenRouteIdsFor(parsed.routeIds, [])).toEqual([]);
  });
});
