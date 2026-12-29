import { describe, expect, it, vi } from 'vitest';
import { createStorePorts } from '../workspaceStore/storePorts';

describe('createStorePorts', () => {
  it('serialises mutations and keeps going after a rejection', async () => {
    const ports = createStorePorts({ deviceId: 'dev-1' });
    const order: string[] = [];

    const first = ports.enqueueStoreMutation(async () => {
      order.push('first');
      throw new Error('boom');
    });
    const second = ports.enqueueStoreMutation(async () => {
      order.push('second');
      return 2;
    });

    await expect(first).rejects.toThrow('boom');
    await expect(second).resolves.toBe(2);
    expect(order).toEqual(['first', 'second']);
  });

  it('never allocates a revision lower than one already seen for the entity', () => {
    const ports = createStorePorts({ deviceId: 'dev-1' });
    const first = ports.nextEntityRev('a1', 7);
    const stale = ports.nextEntityRev('a1', 2);
    const other = ports.nextEntityRev('a2');

    expect(first).toBe(8);
    expect(stale).toBe(9);
    expect(other).toBe(1);
  });

  it('supplies safe defaults for the optional callbacks', () => {
    const local = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    };
    const idbOpen = vi.fn();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('indexedDB', { open: idbOpen });
    vi.stubGlobal('navigator', { onLine: true });
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T12:34:56.789Z'));
    try {
      const ports = createStorePorts({ deviceId: 'dev-1' });
      expect(ports.snapshotRef.current).toBeNull();
      expect(ports.notify('x')).toBeUndefined();
      expect(ports.reportPersistenceFailure('save', new Error('x'))).toBeUndefined();
      expect(ports.setPendingCalendarSync({ tasks: [], filenameHint: 'x' })).toBeUndefined();
      expect(ports.nowIsoUtc()).toBe('2026-12-27T12:34:56.789Z');
      expect(ports.isOnline()).toBe(true);
      expect(local.getItem).not.toHaveBeenCalled();
      expect(local.setItem).not.toHaveBeenCalled();
      expect(local.removeItem).not.toHaveBeenCalled();
      expect(local.clear).not.toHaveBeenCalled();
      expect(idbOpen).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('uses the caller-supplied snapshot ref and online probe', () => {
    const snapshotRef = { current: null };
    const isOnline = vi.fn(() => false);
    const ports = createStorePorts({ deviceId: 'dev-1', snapshotRef, isOnline });

    expect(ports.snapshotRef).toBe(snapshotRef);
    expect(ports.isOnline()).toBe(false);
  });
});
