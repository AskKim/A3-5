// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The About window keeps its help, developer and backup doors. The Prompts Directory is Admin's,
 * so it is not reachable from here any more — Settings -> Admin is the only way in.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AboutModal } from '../AboutModal';

afterEach(cleanup);

describe('AboutModal', () => {
  it('offers the non-admin system pages and no Prompts Directory door', () => {
    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Documentation & Guides/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Development/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Prompts Directory/i })).toBeNull();
  });
});
