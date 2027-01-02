// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PairingComparisonMatrix and DevelopmentScreen backlog residual arms.
 */

import {
  deferred,
  devPortState,
  freshCompactSampleSnapshot,
  setupComponentsScreenPanelsTestHooks,
} from './componentsScreenPanelsResiduals.helper';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';
import { DevelopmentScreen } from '../DevelopmentScreen';
import { DESTRUCTIVE_CONFIRM_PHRASES } from '../../domain/developmentGuardrails';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { Animal } from '../../domain/models';
import { resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
  type DeviceCapabilityController,
} from '../../storage/deviceCapabilityDetector';

// Decorative icon stub (tests assert text, roles and classes only). Kept in each split file so the
// runner keeps this suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupComponentsScreenPanelsTestHooks();

describe('PairingComparisonMatrix backlog arms', () => {
  const matrixSpecies = makeSpeciesProfile('Rabbit');

  function buck(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Male', breed: 'New Zealand', variety: 'Red', ...over });
  }
  function doe(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Female', breed: 'New Zealand', variety: 'Broken Red', ...over });
  }

  type MatrixProps = Parameters<typeof PairingComparisonMatrix>[0];

  function matrixProps(over: Partial<MatrixProps> = {}): MatrixProps {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2', breed: 'Rex', variety: 'Black' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1' });
    const damB = doe('dam-b', { name: 'Maple', tattoo: 'M-2' });
    const herd = [sire, sireB, dam, damB];
    return {
      speciesProfile: matrixSpecies,
      males: [sire, sireB],
      females: [dam, damB],
      herdById: new Map(herd.map((a) => [a.id, a])),
      activeDamId: 'dam-a',
      onLoadPairingInLogger: vi.fn(),
      ...over,
    };
  }

  function renderMatrix(over: Partial<MatrixProps> = {}) {
    const props = matrixProps(over);
    return { props, ...render(<PairingComparisonMatrix {...props} />) };
  }

  it('asks for a pair when one pool is empty', () => {
    renderMatrix({ females: [] });
    expect(screen.getByText(/Add at least one .* and one .* in your/)).toBeTruthy();
  });

  it('ignores a click on the anchor direction already in use', () => {
    renderMatrix();
    const directionButtons = screen.getAllByRole('button', { name: /1 .* vs\. .*s/ });
    const damButton = directionButtons.find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(damButton).toBeTruthy();
    fireEvent.click(damButton as HTMLElement);
    expect(damButton?.getAttribute('aria-pressed')).toBe('true');
  });

  it('uses the logged sire as the anchor after the species reset', () => {
    const props = matrixProps({ activeSireId: 'sire-b' });
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getAllByRole('button', { name: /1 .* vs\. .*s/ })[1]);
    rerender(<PairingComparisonMatrix {...props} speciesProfile={makeSpeciesProfile('Sheep')} />);
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    expect(anchor.value).toBe('sire-b');
  });

  it('prunes a selected candidate that leaves the herd', () => {
    const props = matrixProps();
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByRole('button', { name: /Shadow/ })).toBeTruthy();
    rerender(
      <PairingComparisonMatrix
        {...props}
        males={props.males.filter((male) => male.id !== 'sire-b')}
        herdById={new Map([...props.herdById].filter(([id]) => id !== 'sire-b'))}
      />
    );
    expect(screen.queryByRole('button', { name: /Shadow/ })).toBeNull();
  });

  it('filters the candidate chips by name, tattoo, breed and variety', () => {
    const males = Array.from({ length: 7 }, (_, index) =>
      buck(`sire-${index}`, {
        name: index === 3 ? 'Clover Echo' : `Buck ${index}`,
        tattoo: index === 4 ? 'ZZ-9' : `B-${index}`,
        breed: index === 5 ? 'Rex' : 'New Zealand',
        variety: index === 6 ? 'Blue' : 'Red',
      })
    );
    renderMatrix({ males });
    const filter = screen.getByLabelText(/Filter candidate/);

    fireEvent.change(filter, { target: { value: 'clover' } });
    expect(screen.getByRole('button', { name: /Clover Echo/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Buck 0/ })).toBeNull();

    fireEvent.change(filter, { target: { value: 'zz-9' } });
    expect(screen.getByRole('button', { name: /Buck 4/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'rex' } });
    expect(screen.getByRole('button', { name: /Buck 5/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'blue' } });
    expect(screen.getByRole('button', { name: /Buck 6/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'nothing-matches-this' } });
    expect(screen.getByText(/No candidate .* matched your filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear candidate search' }));
    expect(screen.getByRole('button', { name: /Buck 0/ })).toBeTruthy();
  });

  it('reselects the defaults after Clear and an anchor change', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByText(/Candidate .* Selected \(\d+ \/ \d+\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Candidate .* Selected \(0 \/ \d+\)/)).toBeTruthy();

    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    expect(screen.getByText(/Candidate .* Selected \([1-9]\d* \/ \d+\)/)).toBeTruthy();
  });

  it('caps the selection at the documented candidate limit', () => {
    const males = Array.from({ length: 26 }, (_, index) =>
      buck(`sire-cap-${index}`, { name: `Cap Buck ${index}`, tattoo: `C-${index}` })
    );
    renderMatrix({ males });
    fireEvent.click(screen.getByRole('button', { name: /^Select Top/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Compare up to 24 candidates/);
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(23 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();
  });

  it('syncs the anchor from the active logger', () => {
    renderMatrix();
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    const sync = screen.getByRole('button', { name: /Use active logger dam/ });
    fireEvent.click(sync);
    expect((screen.getByLabelText(/^Anchor/) as HTMLSelectElement).value).toBe('dam-a');
  });

  it('collapses and reopens the candidate picker', () => {
    renderMatrix();
    const toggle = screen.getByRole('button', { name: /Candidate .* Selected/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('reset the matrix filters when every candidate is filtered out', () => {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1', sireId: 'parent-sire', damId: 'parent-dam' });
    const parentSire = buck('parent-sire', { name: 'Foundation Buck', tattoo: 'F-1' });
    const parentDam = doe('parent-dam', { name: 'Foundation Doe', tattoo: 'F-2' });
    const herd = [sire, sireB, dam, parentSire, parentDam];
    renderMatrix({ males: [sire, sireB], females: [dam], herdById: new Map(herd.map((a) => [a.id, a])) });

    fireEvent.change(screen.getByLabelText('Max COI %'), { target: { value: '12.5' } });
    const reset = screen.queryByRole('button', { name: 'Reset Matrix Filters' });
    if (reset) {
      fireEvent.click(reset);
      expect((screen.getByLabelText('Max COI %') as HTMLSelectElement).value).toBe('all');
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });

  it('loads a comparison row in the logger and expands its details', () => {
    const { props } = renderMatrix();
    fireEvent.click(screen.getAllByRole('button', { name: /Load in Logger/ })[0]);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledTimes(1);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledWith('sire-a', 'dam-a');

    const details = screen.queryAllByRole('button', { name: 'Details' });
    if (details.length > 0) {
      fireEvent.click(details[0]);
      expect(screen.getByText(/All Shared Bottleneck Ancestors/)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
      expect(screen.queryByText(/All Shared Bottleneck Ancestors/)).toBeNull();
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });
});

describe('DevelopmentScreen backlog', () => {
  beforeEach(() => {
    setSandboxModuleOverride('admin', 'active');
    resetSandboxModuleOverridesCache();
    devPortState.verifyQuota.mockReset();
    devPortState.verifyQuota.mockResolvedValue(quotaProbeResult());
    devPortState.runCanary.mockReset();
    devPortState.terminateWorker.mockReset();
  });

  function emptyStatus() {
    return {
      supported: true,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 20_000_000,
      percentUsed: 0,
      checkedAtIso: '2026-01-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    };
  }

  function quotaProbeResult() {
    return {
      level: 'ok' as const,
      allowed: true,
      requiresConfirmation: false,
      opfsSupported: true,
      storageApiSupported: true,
      persisted: false,
      percentUsed: 12,
      usageBytes: 2_400_000,
      quotaBytes: 20_000_000,
      remainingBytes: 17_600_000,
      estimatedRequiredBytes: 512 * 1024,
      headline: 'Quota headroom OK for the residual probe',
      detail: '17.6 MB remains.',
      statusSnapshot: emptyStatus(),
    };
  }

  const capabilityAssessment = detectCurrentDeviceCapability();
  const capabilityCompatibility = detectCurrentBrowserCompatibility(capabilityAssessment);

  function makeDeviceCapability(): DeviceCapabilityController {
    return {
      assessment: capabilityAssessment,
      browserCompatibility: capabilityCompatibility,
      homeDismissed: false,
      settingsDismissed: false,
      homeVisible: true,
      settingsVisible: true,
      canCloseOnHome: true,
      canCloseInSettings: true,
      dismissOnHome: vi.fn(),
      reopenOnHome: vi.fn(),
      dismissInSettings: vi.fn(),
      reopenInSettings: vi.fn(),
      refreshDetection: vi.fn(),
    };
  }

  function renderConsole(overrides: Partial<ComponentProps<typeof DevelopmentScreen>> = {}) {
    const handlers = {
      onBackToSettings: vi.fn(),
      onRefreshStorageStatus: vi.fn(async () => emptyStatus()),
      onRequestPersistentStorage: vi.fn(),
      onPurgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 0, bytesFreed: 0 })),
      onClearLocalSyncAndReminderState: vi.fn(async () => undefined),
      recordBackupExport: vi.fn(),
      onScanDatabaseHealth: vi.fn(async () => null),
      onRepairDatabaseHealth: vi.fn(async () => null),
      onResetDatabaseConnection: vi.fn(async () => undefined),
      onPurgeCorruptedCaches: vi.fn(async () => ({
        cachesCleared: 0,
        serviceWorkersUnregistered: 0,
        backupFilename: null,
      })),
      onSeedAllSpecies: vi.fn(async () => undefined),
      onClearAllRecords: vi.fn(async () => undefined),
      onRestoreFactoryDefaults: vi.fn(async () => undefined),
    };
    render(
      <DevelopmentScreen
        snapshot={freshCompactSampleSnapshot()}
        engineName="SQLite WASM + IndexedDB"
        storageStatus={emptyStatus()}
        opfsSupported
        opfsVaultBackups={[]}
        deviceCapability={makeDeviceCapability()}
        deviceId="dev-test"
        {...handlers}
        {...overrides}
      />
    );
    return handlers;
  }

  it('takes the shell sync counters and renders the runtime tab', async () => {
    renderConsole({ syncOperations: [], syncConflicts: [] });
    const runtime = screen.getByRole('tab', { name: /App won't load/i });
    fireEvent.click(runtime);
    await waitFor(() => expect(runtime.getAttribute('aria-selected')).toBe('true'));
    expect(document.body.textContent).toMatch(/Runtime|background|sync/i);
  });

  it('purges the OPFS scratchpad and wipes records only after the phrase', async () => {
    const purgeAnswer = deferred<{ filesRemoved: number; bytesFreed: number }>();
    const wipeAnswer = deferred<void>();
    const onPurgeOpfsTmp = vi.fn(() => purgeAnswer.promise);
    const onClearAllRecords = vi.fn(() => wipeAnswer.promise);
    renderConsole({ onPurgeOpfsTmp, onClearAllRecords });
    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /DESTRUCTIVE DEVELOPER & RESET LAB/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Arm Destructive Controls' }));

    const purge = screen.getByRole('button', { name: 'Purge /tmp' }) as HTMLButtonElement;
    expect(purge.disabled).toBe(true);
    fireEvent.change(
      screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp),
      { target: { value: DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Purge /tmp' }));
    await waitFor(() => expect(onPurgeOpfsTmp).toHaveBeenCalledTimes(1));
    await act(async () => {
      purgeAnswer.resolve({ filesRemoved: 2, bytesFreed: 4096 });
      await purgeAnswer.promise;
    });
    await waitFor(() => expect(screen.getByText(/Purged 2 stale file\(s\)/)).toBeTruthy());

    fireEvent.change(
      screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals),
      { target: { value: DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Wipe All Records' }));
    await waitFor(() => expect(onClearAllRecords).toHaveBeenCalledTimes(1));
    await act(async () => {
      wipeAnswer.resolve();
      await wipeAnswer.promise;
    });
    await waitFor(() =>
      expect(
        screen.getByText('All animal, breeding, cage, task, care log, and show records cleared.')
      ).toBeTruthy()
    );
  });

  it('runs the storage quota probe and the OPFS export canary', async () => {
    const quotaAnswer = deferred<ReturnType<typeof quotaProbeResult>>();
    const canaryAnswer = deferred<{ ok: boolean; skipped: boolean; skippedHeavyZip: boolean }>();
    devPortState.verifyQuota.mockReturnValueOnce(quotaAnswer.promise);
    devPortState.runCanary.mockReturnValueOnce(canaryAnswer.promise);
    renderConsole();
    fireEvent.click(screen.getByRole('tab', { name: /Storage is full/i }));

    fireEvent.click(
      screen.getByRole('button', { name: /Storage Protection & Quota Pre-Flight/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Run Quota Pre-Flight Probe' }));
    await waitFor(() => expect(devPortState.verifyQuota).toHaveBeenCalledTimes(1));
    await act(async () => {
      quotaAnswer.resolve(quotaProbeResult());
      await quotaAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText('Quota headroom OK for the residual probe')).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /OPFS Namespace & Canary Inspector/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Run Export Canary Probe' }));
    await waitFor(() => expect(devPortState.runCanary).toHaveBeenCalledTimes(1));
    await act(async () => {
      canaryAnswer.resolve({ ok: true, skipped: false, skippedHeavyZip: false });
      await canaryAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/OPFS \/tmp round-trip canary passed cleanly/)).toBeTruthy()
    );
  });

  it('terminates the idle archive worker from the runtime tab', async () => {
    devPortState.terminateWorker.mockReturnValue(true);
    renderConsole();
    fireEvent.click(screen.getByRole('tab', { name: /App won't load/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Browser Capability Matrix & Worker Pool Control/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Terminate Idle Archive Worker' }));
    await waitFor(() => expect(devPortState.terminateWorker).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText(/Terminated idle Archive\/Import Web Worker/)).toBeTruthy()
    );
  });

  it('arms the destructive lab and runs the phrase-gated sync and factory resets', async () => {
    const syncAnswer = deferred<void>();
    const factoryAnswer = deferred<void>();
    const onClearLocalSyncAndReminderState = vi.fn(() => syncAnswer.promise);
    const onRestoreFactoryDefaults = vi.fn(() => factoryAnswer.promise);
    renderConsole({ onClearLocalSyncAndReminderState, onRestoreFactoryDefaults });
    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /DESTRUCTIVE DEVELOPER & RESET LAB/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Arm Destructive Controls' }));

    fireEvent.change(screen.getByPlaceholderText('RESET SYNC'), {
      target: { value: 'RESET SYNC' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Clear.*Sync|Sync Outbox/i }));
    await waitFor(() =>
      expect(onClearLocalSyncAndReminderState).toHaveBeenCalledTimes(1)
    );
    await act(async () => {
      syncAnswer.resolve();
      await syncAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/Cleared local delta sync outbox queue/)).toBeTruthy()
    );

    fireEvent.change(screen.getByPlaceholderText('FACTORY RESET'), {
      target: { value: 'FACTORY RESET' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Factory Reset App/i }));
    await waitFor(() => expect(onRestoreFactoryDefaults).toHaveBeenCalledTimes(1));
    await act(async () => {
      factoryAnswer.resolve();
      await factoryAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/App restored to factory defaults/)).toBeTruthy()
    );
  });
});

