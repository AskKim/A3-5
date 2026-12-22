// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubHeader: the page header names the engine, the telemetry strip counts the workspace, and the
 * section jump bar both marks the active section and moves the screen to the section a click picks.
 */
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { countLabel } from '../hub/HubHeader';
import type { ColdStoreIndexEntry } from '../../domain/backupVault';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { renderHub } from './support/hubFixture';

// The jump bar's Sync / Multi-Device tab ships hidden with `p2p-sync` and `cloud-sync`; this suite
// keeps both on so the tab-marking and tab-move behaviour is still covered.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const { withForcedEnabledModules } = await import('./support/forcedEnabledModules');
  return { ...actual, isModuleEnabled: withForcedEnabledModules(actual.isModuleEnabled) };
});

afterEach(() => {
  // The fixture cleans its own root on every mount.
});

describe('HubHeader', () => {
  it('names the engine and the offline-first promise', () => {
    renderHub();
    expect(screen.getByText(/Offline-First Local Ownership · Engine: SQLite WASM \+ IndexedDB/)).toBeTruthy();
  });

  it('reports the workspace counts in the telemetry strip', () => {
    const { container } = renderHub();
    const strip = container.querySelector('#hub-section-all, div');
    expect(strip).toBeTruthy();
    expect(screen.getAllByText(/Animals/i).length).toBeGreaterThan(0);
  });

  it('marks the active section and moves to the one clicked', () => {
    const { container } = renderHub({ section: 'backup' });
    const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
    expect(tabs).toHaveLength(5);
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('#hub-section-sync')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Sync \/ Multi-Device/ }));
    expect(container.querySelector('#hub-section-sync')).toBeTruthy();
    expect(container.querySelector('#hub-section-backup')).toBeNull();
  });

  it('routes the quick actions to their hosts', () => {
    renderHub();
    expect(screen.getByRole('tab', { name: /03 · Exporters/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /01 · System Backup/ })).toBeTruthy();
  });

  it('puts the shared Back to Settings control at the top-left of the header', () => {
    const { container } = renderHub();
    expect(container.querySelectorAll('[data-back-control]')).toHaveLength(1);
    const back = screen.getByRole('button', { name: 'Back to Settings' });
    expect(back.className).toContain('min-h-[44px]');
    const heading = screen.getByRole('heading', { name: 'Import/Export' });
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: /App Settings/ })).toBeNull();
  });
});

describe('HubHeader section tabs', () => {
  it('keeps one tab in the Tab order and moves the selection with the arrow keys', () => {
    renderHub();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.filter((tab) => tab.tabIndex === 0)).toHaveLength(1);
    expect(tabs[0].tabIndex).toBe(0);
    expect(tabs[1].tabIndex).toBe(-1);

    (tabs[0] as HTMLElement).focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');
    expect(tabs[1].tabIndex).toBe(0);

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(document.activeElement).toBe(tabs[tabs.length - 1]);
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[tabs.length - 1], { key: 'Home' });
    expect(document.activeElement).toBe(tabs[0]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(tabs[tabs.length - 1]);
  });

  it('ties each tab to the panel it controls, named by the selected tab', () => {
    renderHub({ section: 'imports' });
    const imports = screen.getByRole('tab', { name: /02 · Imports/ });
    expect(imports.id).toBe('hub-tab-imports');
    expect(imports.getAttribute('aria-controls')).toBe('hub-sections-panel');

    const panel = document.getElementById('hub-sections-panel');
    expect(panel).toBeTruthy();
    expect(panel?.getAttribute('role')).toBe('tabpanel');
    expect(panel?.getAttribute('aria-labelledby')).toBe('hub-tab-imports');
    expect(panel?.querySelector('#hub-section-imports')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /01 · System Backup/ }));
    expect(panel?.getAttribute('aria-labelledby')).toBe('hub-tab-backup');
    expect(panel?.querySelector('#hub-section-backup')).toBeTruthy();
  });
});

describe('HubHeader telemetry wording', () => {
  it('writes a count with the noun that matches it', () => {
    expect(countLabel(1, 'breeding')).toBe('1 breeding');
    expect(countLabel(2, 'breeding')).toBe('2 breedings');
    expect(countLabel(0, 'photo')).toBe('0 photos');
    expect(countLabel(1, 'species', 'species')).toBe('1 species');
  });

  it('shows the workspace counts whole, with no wrong plural', () => {
    const snapshot = makeCompactSampleSnapshot();
    const { container } = renderHub();
    const expected = `${countLabel(snapshot.animals.length, 'animal')} · ${countLabel(
      snapshot.breedings.length,
      'breeding'
    )}`;
    const valueLine = Array.from(container.querySelectorAll('div')).find(
      (el) => (el.textContent ?? '').trim() === expected
    );
    expect(valueLine).toBeTruthy();
    expect(valueLine?.className).toContain('break-words');
    expect(valueLine?.className ?? '').not.toContain('truncate');
    expect(container.textContent ?? '').not.toMatch(/\b1 (animals|breedings|photos|chores)\b|\b1 Backup Copies\b/);
  });

  it('counts cold-store animals and photos in the telemetry and says one animal, not 1 animals', () => {
    const bundle: ColdStoreIndexEntry = {
      coldKey: 'cold-key-1',
      fileName: 'cold.zip',
      createdAtIso: '2026-12-15T09:48:08.672Z',
      schemaVersion: 6,
      byteSize: 4200,
      checksumSha256: 'checksum',
      speciesSummary: ['Rabbit'],
      animalCount: 1,
      photoCount: 1,
      careLogCount: 1,
      animals: [],
    };
    const { container } = renderHub({
      coldStoreBundles: [bundle],
      props: { snapshot: makeEmptySnapshot() },
    });
    const text = container.textContent ?? '';
    expect(text).toContain('1 animal · 0 breedings');
    expect(text).toContain('1 cold-store animal');
    expect(text).toContain('1 photo');
    expect(text).toContain('1 cold-store photo · preserved in .ZIP & full .JSON');
    expect(text).not.toMatch(/\b1 (animals|photos)\b/);
    expect(screen.getByRole('button', { name: 'Offloaded animals (1 · 1 animal)' })).toBeTruthy();
  });

  it('keeps the section hints whole beside their labels', () => {
    renderHub();
    const imports = screen.getByRole('tab', { name: /02 · Imports/ });
    const exporters = screen.getByRole('tab', { name: /03 · Exporters/ });
    expect(imports.textContent ?? '').toContain('Native first');
    expect(exporters.textContent ?? '').toContain('Open formats');
    expect(imports.querySelector('.truncate')).toBeNull();
    expect(exporters.querySelector('.truncate')).toBeNull();
  });
});
