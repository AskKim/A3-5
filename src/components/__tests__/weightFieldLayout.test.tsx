// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Locks the shared weight field's compact unit choices and one-line box rules. At 200% zoom on a
 * phone the select must show its unit word without the 48% cap cutting it to one letter; the full
 * words stay on each option's accessible name.
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeightField } from '../WeightUnitSelect';

afterEach(cleanup);

describe('WeightField compact layout', () => {
  it('keeps both boxes on one line with 16px gap and 44px minimum targets, without a 48% select cap', () => {
    render(
      <WeightField
        id="layout-weight"
        value=""
        unit="lbs_oz"
        placeholder="e.g. 10.5"
        onValueChange={vi.fn()}
        onUnitChange={vi.fn()}
      />
    );
    const group = screen.getByRole('group', { name: 'Weight, 0 pounds and ounces' });
    expect(group.className).toContain('gap-4');
    const input = screen.getByLabelText('Weight');
    const select = screen.getByLabelText('Weight unit');
    for (const box of [input, select]) {
      expect(box.className).toContain('min-w-[44px]');
      expect(box.className).toContain('min-h-[48px]');
    }
    expect(input.className).toContain('flex-1');
    expect(select.className).not.toContain('max-w-[48%]');
  });

  it('shows compact unit words while keeping each option full accessible name', () => {
    render(
      <WeightField
        id="layout-weight"
        value=""
        unit="lbs_oz"
        placeholder="e.g. 10.5"
        onValueChange={vi.fn()}
        onUnitChange={vi.fn()}
      />
    );
    const select = screen.getByLabelText('Weight unit');
    expect(within(select).getByRole('option', { name: 'Pounds & Oz' }).textContent).toBe('lb/oz');
    expect(within(select).getByRole('option', { name: 'Pounds # Oz (7#6)' }).textContent).toBe('lb#oz');
    expect(within(select).getByRole('option', { name: 'Decimal Pounds' }).textContent).toBe('lb');
    expect(within(select).getByRole('option', { name: 'Kilograms (Metric)' }).textContent).toBe('kg');
    expect(within(select).getByRole('option', { name: 'Grams (Metric)' }).textContent).toBe('g');
  });
});
