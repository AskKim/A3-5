// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The About window keeps its help, developer and backup doors. The Prompts Directory is Admin's,
 * so it is not reachable from here any more — Settings -> Admin is the only way in. The
 * Documentation & Guides door follows the `documentation` module, which ships hidden.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AboutModal } from '../AboutModal';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
  // A sandbox override is browser-local state: clear it so one test cannot switch a module on for the next.
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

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

    expect(screen.getByRole('button', { name: /Development/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Prompts Directory/i })).toBeNull();
  });

  it('hides the Development door while development is switched off', () => {
    setSandboxModuleOverride('development', 'hidden');
    resetSandboxModuleOverridesCache();

    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Development/i })).toBeNull();
  });

  it('hides the Documentation & Guides door while the guides are switched off', () => {
    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Documentation & Guides/i })).toBeNull();
  });

  it('offers the Documentation & Guides door once the guides are switched on', () => {
    setSandboxModuleOverride('documentation', 'active');
    resetSandboxModuleOverridesCache();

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
  });
});
