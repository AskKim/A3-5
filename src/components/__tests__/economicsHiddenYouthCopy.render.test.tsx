// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shipped hidden state: `youth-4h-books` and `youth-ffa-books` are off in moduleHiderIds.ts, so
 * the economics header must not advertise 4-H / FFA books that have no tab or door on screen.
 */
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Economics header with youth books hidden', () => {
  it('does not promise 4-H or FFA books when both youth modules are off', () => {
    renderEconomics();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Rabbit Economics & Yields'
    );
    expect(document.body.textContent).not.toMatch(/4-H|FFA/i);
    expect(screen.queryByRole('tab', { name: /4-H \/ FFA Project Books/ })).toBeNull();
  });
});
