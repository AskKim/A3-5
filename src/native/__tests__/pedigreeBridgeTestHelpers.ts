// Shared test-only adapter, envelope and diagnostic helpers for the native bridge tests.
import { vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import { createPedigreeBridgePlatformAdapter } from '../pedigreeBridge';

/**
 * The concrete adapter implements every optional member of `IPlatformBridge`; the interface keeps
 * them optional only because other shells may not. Narrowing here lets a test call the member it is
 * asserting instead of optional-chaining every call site.
 */
export type AdapterFullSurface = IPlatformBridge & {
  openExternalUrl: NonNullable<IPlatformBridge['openExternalUrl']>;
  invokeStorageBridge: NonNullable<IPlatformBridge['invokeStorageBridge']>;
  getDiagnosticEvents: NonNullable<IPlatformBridge['getDiagnosticEvents']>;
  openDevPanel: NonNullable<IPlatformBridge['openDevPanel']>;
  onDiagnostic: NonNullable<IPlatformBridge['onDiagnostic']>;
};

export const createAdapter = (
  ...args: Parameters<typeof createPedigreeBridgePlatformAdapter>
): AdapterFullSurface => createPedigreeBridgePlatformAdapter(...args) as AdapterFullSurface;

export const asAdapter = (adapter: IPlatformBridge): AdapterFullSurface =>
  adapter as AdapterFullSurface;

export const sentEnvelopes = (post: ReturnType<typeof vi.fn>): Array<Record<string, unknown>> =>
  post.mock.calls
    .map((call) => call[0])
    .filter((arg): arg is string => typeof arg === 'string')
    .map((raw) => JSON.parse(raw) as Record<string, unknown>);

interface DiagnosticSource {
  getDiagnosticEvents: () => Array<{ level: string; code: string; message: string }>;
}

export function diagnosticEvents(bridge: DiagnosticSource): Array<{ level: string; code: string; message: string }> {
  return bridge.getDiagnosticEvents();
}

export function diagnosticCodes(bridge: DiagnosticSource): string[] {
  return diagnosticEvents(bridge).map((event) => event.code);
}
