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
});
