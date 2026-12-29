// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Red-first proof for the Admin Simulate errors page: every tile reaches a real seam or error
 * boundary, shows the recovery route in plain words, writes a SIMULATED diagnostic entry, and
 * can be stopped in one press. A reload clears the in-memory fault registry.
 */

import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { buildAdminSubViewPluginProps } from '../../app/adminViewHost';
import { CrashErrorBoundary } from '../CrashErrorBoundary';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { SimulateErrorsPage } from '../SimulateErrorsPage';
import { getEffectiveOnlineStatus } from '../../storage/storageProtection';
import { getDiagnosticsPort, resetDiagnosticsPort, setDiagnosticsPort } from '../../app/ports/diagnostics';

const logged: Array<Record<string, unknown>> = [];
const crashMessages: string[] = [];

function installDiagnosticsSpy() {
  const real = getDiagnosticsPort();
  setDiagnosticsPort({
    ...real,
    logDiagnosticEvent: ((params: Record<string, unknown>) => {
      logged.push(params);
      return null;
    }) as typeof real.logDiagnosticEvent,
    recordReactCrash: ((error: Error, stack?: string) => {
      crashMessages.push(`${error.name}: ${error.message}`);
      return null;
    }) as typeof real.recordReactCrash,
  });
}

const pageServices = {
  CrashErrorBoundary,
  getDiagnosticsPort,
};

function renderPage(handlers?: { onBackToAdmin?: () => void; onOpenRoute?: (route: string) => void }) {
  const props = {
    onBackToAdmin: handlers?.onBackToAdmin ?? vi.fn(),
    onOpenRoute: handlers?.onOpenRoute ?? vi.fn(),
  };
  render(<SimulateErrorsPage React={React} {...pageServices} {...props} />);
  return props;
}

async function stopAll() {
  const button = screen.getByRole('button', { name: 'Stop all simulations' });
  await act(async () => {
    fireEvent.click(button);
  });
}

beforeEach(() => {
  logged.length = 0;
  crashMessages.length = 0;
  installDiagnosticsSpy();
});

afterEach(async () => {
  const { stopAllSimulatedFaults } = await import('../../app/simulatedFaults');
  act(() => {
    stopAllSimulatedFaults();
  });
  cleanup();
  resetDiagnosticsPort();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Simulate errors page', () => {
  it('opens from the Admin tools grid in place and returns to Admin', async () => {
    render(
      <AdminScreen
        onBackToSettings={vi.fn()}
        onOpenPrompts={vi.fn()}
        onOpenSuggestions={vi.fn()}
        onOpenModules={vi.fn()}
        onOpenWorkflows={vi.fn()}
        getDiagnosticsPort={getDiagnosticsPort}
        crashErrorBoundary={CrashErrorBoundary}
        simulateErrorsPage={SimulateErrorsPage}
        projectRulesMarkdown=""
        agentExpectationsMarkdown=""
        preReleaseVerificationMarkdown=""
        humanRegisterOpenItems={[]}
        saveBackupNow={async () => ({
          filename: 'pedigree-full-backup-test.json',
          animals: 0,
          photos: 0,
          unreadableColdCount: 0,
        })}
        {...buildAdminSubViewPluginProps()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Simulate errors/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Simulate errors' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Admin' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
  });

  it('lists all eight fault tiles with plain words and the expected recovery route', () => {
    renderPage();

    const titles = [
      /Save did not hold \(IndexedDB write failure\)/i,
      /Storage full/i,
      /ArrayBuffer allocation failure \(memory\)/i,
      /OCR failure/i,
      /^Offline$/i,
      /Update-check failure/i,
      /Boot error \/ panic screen/i,
      /Unhandled render error/i,
    ];
    for (const title of titles) {
      const tile = screen.getByRole('button', { name: title });
      const article = tile.closest('article');
      expect(article?.textContent).toMatch(/Recovery route:/);
      expect(article?.textContent?.length ?? 0).toBeGreaterThan(80);
    }
  });

  it('arms the save did not hold fault and shows the recovery route', async () => {
    const props = renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save did not hold/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toContain('The save did not hold');
    expect(result.textContent).toMatch(/Back Up Now/);
    expect(result.textContent).toMatch(/Import\/Export/);
    expect(screen.getByRole('status', { name: '' }).textContent ?? '').toContain('SIMULATED');
    expect(screen.getByRole('button', { name: 'Stop all simulations' })).toBeTruthy();
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);

    fireEvent.click(within(result).getByRole('button', { name: /Back Up Now/i }));
    expect(props.onBackToAdmin).toHaveBeenCalled();
  });

  it('arms storage full, shows the real storage warning banner and keeps Import/Export reachable', async () => {
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Storage full$/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toMatch(/storage.*full|quota/i);
    expect(screen.getByRole('alert').textContent).toContain('Export a backup now');
    expect(result.textContent).toMatch(/Back Up Now/);
    expect(result.textContent).toMatch(/Import\/Export/);
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);
  });

  it('arms the ArrayBuffer memory fault and names the memory recovery route', async () => {
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ArrayBuffer allocation failure/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toContain('ArrayBuffer allocation failed');
    expect(result.textContent).toMatch(/Back Up Now/);
    expect(result.textContent).toMatch(/Import\/Export/);
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);
  });

  it('arms OCR failure and points to Import/Export manual entry', async () => {
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^OCR failure$/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toMatch(/simulated OCR failure/i);
    expect(result.textContent).toMatch(/Import\/Export/);
    expect(result.textContent).toMatch(/manually/i);
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);
  });

  it('makes the connectivity seam report offline and recovers when simulations stop', async () => {
    renderPage();
    expect(getEffectiveOnlineStatus()).toBe(true);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Offline$/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toMatch(/offline/i);
    expect(result.textContent).toMatch(/Back Up Now/);
    expect(getEffectiveOnlineStatus()).toBe(false);
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);

    await stopAll();
    expect(getEffectiveOnlineStatus()).toBe(true);
  });

  it('arms the update-check fault without a network fetch and points to Developer', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Update-check failure/i }));
    });

    const result = await screen.findByTestId('simulation-result');
    expect(result.textContent).toMatch(/unavailable/i);
    expect(result.textContent).toMatch(/Developer/);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(logged.some((entry) => /SIMULATED/.test(String(entry.message)))).toBe(true);
  });

  it('shows the real CrashErrorBoundary panic screen and logs a SIMULATED crash', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Boot error \/ panic screen/i }));
    });

    expect(await screen.findByRole('heading', { name: /Something interrupted this screen/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reload App/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Try Recovering Screen/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Clear Cache and Reset/i })).toBeTruthy();
    expect(crashMessages.some((message) => /SIMULATED/.test(message))).toBe(true);
    expect(screen.getAllByText(/SIMULATED/i).length).toBeGreaterThan(0);
  });

  it('lets the real DevelopmentErrorBoundary catch the unhandled render error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <DevelopmentErrorBoundary onExitToSettings={vi.fn()} onExitToHome={vi.fn()}>
        <SimulateErrorsPage
          React={React}
          {...pageServices}
          onBackToAdmin={vi.fn()}
          onOpenRoute={vi.fn()}
        />
      </DevelopmentErrorBoundary>
    );

    const faultButton = await screen.findByRole('button', { name: /Unhandled render error/i });
    await act(async () => {
      fireEvent.click(faultButton);
    });

    expect(await screen.findByRole('heading', { name: /Diagnostic Panel Hit an Isolated Error/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Retry Developer Panel/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Back to Settings/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Crash Logs/i })).toBeTruthy();
    expect(crashMessages.some((message) => /SIMULATED/.test(message))).toBe(true);
    expect(screen.getAllByText(/SIMULATED/i).length).toBeGreaterThan(0);
  });

  it('stops every fault with one button and removes the visible marker', async () => {
    const { getActiveSimulatedFaults } = await import('../../app/simulatedFaults');
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Storage full$/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Offline$/i }));
    });
    expect(getActiveSimulatedFaults().length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Stop all simulations' })).toBeTruthy();

    await stopAll();

    expect(getActiveSimulatedFaults()).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Stop all simulations' })).toBeNull();
    expect(document.querySelector('[data-simulated-fault-marker]')).toBeNull();
    expect(getEffectiveOnlineStatus()).toBe(true);
  });

  it('clears every fault on reload because no fault is persisted', async () => {
    renderPage();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Offline$/i }));
    });
    expect((await import('../../app/simulatedFaults')).getActiveSimulatedFaults()).not.toEqual([]);
    const storageBefore = window.localStorage.length + window.sessionStorage.length;

    // A reload drops module state. Re-importing the registry is the same fresh start.
    document.body.innerHTML = '';
    vi.resetModules();
    const fresh = await import('../../app/simulatedFaults');

    expect(fresh.getActiveSimulatedFaults()).toEqual([]);
    expect(window.localStorage.length + window.sessionStorage.length).toBe(storageBefore);
  });
});
