/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The reflow gate can only run where a browser exists, so the half that decides whether a route
 * rendered at all is tested here, without one: a fixture that draws nothing must be named, and the
 * emptiest real screen must pass.
 */

import { describe, expect, it } from 'vitest';
import {
  MIN_RENDERED_ELEMENTS,
  MIN_RENDERED_HEIGHT,
  MIN_RENDERED_TEXT,
  blankRouteProblem,
  type RenderSample,
} from '../../../scripts/reflow-browser-sample';

const rendered = (overrides: Partial<RenderSample> = {}): RenderSample => ({
  present: true,
  textLength: 137,
  visibleElements: 61,
  height: 537,
  ...overrides,
});

describe('blank-route verdict', () => {
  it('passes an ordinary screen', () => {
    expect(blankRouteProblem(rendered())).toBeNull();
  });

  it('passes the emptiest screen the shipped app renders', () => {
    // Settings paints ~17 characters into a 402px panel: a floor above that would fail a real route.
    expect(blankRouteProblem(rendered({ textLength: 17, height: 402, visibleElements: 12 }))).toBeNull();
  });

  it('fails when the app never mounted', () => {
    const problem = blankRouteProblem({ present: false, textLength: 0, visibleElements: 0, height: 0 });
    expect(problem).toContain('never rendered');
  });

  it('fails on an empty shell that has height but no content', () => {
    const problem = blankRouteProblem(rendered({ textLength: 0, visibleElements: 0 }));
    expect(problem).toContain(`needs ${MIN_RENDERED_ELEMENTS}`);
  });

  it('fails when main collapsed to nothing', () => {
    const problem = blankRouteProblem(rendered({ height: MIN_RENDERED_HEIGHT - 1 }));
    expect(problem).toContain('blank below');
  });

  it('fails on a screen that painted elements but no words', () => {
    const problem = blankRouteProblem(rendered({ textLength: MIN_RENDERED_TEXT - 1, visibleElements: 12 }));
    expect(problem).toContain(`needs ${MIN_RENDERED_TEXT}`);
  });
});
