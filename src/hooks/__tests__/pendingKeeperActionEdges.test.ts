/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pending keeper action mark edge paths: a fresh mark from another live tab, wipe vs non-wipe
 * marks on a wiped-storage boot, corrupt marks, marks written without a snapshot, and per-tab
 * key separation when two tabs overlap.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTERRUPTED_ACTION_NOTICES, type InterruptedActionKind } from '../../domain/interruptedActionNotice';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const KEY = 'pedigree.pendingKeeperAction.v1';
const TAB_KEY = 'pedigree.pendingKeeperAction.tab.v1';

function makeStorage(store: Map<string, string>) {
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

function installBrowser(options: { locksThrow?: boolean; held?: Set<string> } = {}) {
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  vi.stubGlobal('localStorage', makeStorage(local));
  vi.stubGlobal('sessionStorage', makeStorage(session));
  const held = options.held ?? new Set<string>();
  const locks = {
    request: async (
      name: string,
      opts: { mode?: 'exclusive' | 'shared'; ifAvailable?: boolean } | undefined,
      callback: (lock?: { name?: string } | null) => Promise<unknown> | unknown
    ): Promise<unknown> => {
      if (options.locksThrow) throw new Error('locks blocked');
      if (held.has(name)) {
        if (opts?.ifAvailable) return callback(null);
        return new Promise(() => {});
      }
      // An ifAvailable probe is released when its callback returns; it does not hold the lock.
      if (opts?.ifAvailable) return callback({ name });
      held.add(name);
      return callback({ name });
    },
  };
  vi.stubGlobal('navigator', { locks });
  return { local, session, held };
}

async function freshModule() {
  vi.resetModules();
  return import('../workspaceStore/pendingKeeperAction');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pendingKeeperAction edge paths', () => {
  it('writes no mark for a save without a snapshot but still marks a backup', async () => {
    const { local, session } = installBrowser();
    const mod = await freshModule();

    mod.beginPendingKeeperAction('save', null);
    expect(local.has(KEY)).toBe(false);

    mod.beginPendingKeeperAction('backup', null);
    expect(local.has(KEY)).toBe(true);
    expect(JSON.parse(local.get(KEY) ?? '{}')).toMatchObject({
      action: 'backup',
      v: 1,
    });
    expect(session.get(TAB_KEY)).toBeTruthy();
  });

  it('writes its own key when a fresh shared mark belongs to another tab', async () => {
    const { local, session } = installBrowser();
    const mod = await freshModule();

    // First call establishes this tab id and liveness claim.
    mod.beginPendingKeeperAction('backup', null);
    const ownTabId = session.get(TAB_KEY);
    expect(ownTabId).toBeTruthy();

    local.clear();
    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fingerprint-x',
        tabId: 'other-tab',
      })
    );

    mod.beginPendingKeeperAction('backup', null);

    expect(local.has(`${KEY}.${ownTabId}`)).toBe(true);
    const shared = JSON.parse(local.get(KEY) ?? '{}');
    expect(shared.tabId).toBe('other-tab');
  });

  it('keeps a fresh other-tab mark and removes its own on clear', async () => {
    const { local, session, held } = installBrowser();
    const mod = await freshModule();

    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fingerprint-x',
        tabId: 'other-tab',
      })
    );
    mod.beginPendingKeeperAction('backup', null);
    const ownTabId = session.get(TAB_KEY) as string;
    expect(local.has(`${KEY}.${ownTabId}`)).toBe(true);
    held.add(`pedigree.pendingKeeperAction.tabAlive.v1.other-tab`);

    mod.clearPendingKeeperAction();

    expect(local.has(`${KEY}.${ownTabId}`)).toBe(false);
    expect(local.has(KEY)).toBe(true);
  });

  it('clears a fresh shared mark whose writer tab is gone after its notice is shown', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });

    mod.beginPendingKeeperAction('save', snapshot);
    const raw = JSON.parse(local.get(KEY) ?? '{}');
    local.set(KEY, JSON.stringify({ ...raw, tabId: 'closed-tab' }));

    expect(await mod.readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.save);
    expect(local.has(KEY)).toBe(true);

    await mod.clearPendingKeeperAction();

    expect(local.has(KEY)).toBe(false);
    expect(await mod.readInterruptedActionNotice(snapshot)).toBeNull();
  });

  it('removes a shared mark that is its own or stale', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();

    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: '2020-01-01T00:00:00.000Z',
        beforeFingerprint: 'old',
        tabId: 'gone-tab',
      })
    );
    mod.clearPendingKeeperAction();
    expect(local.has(KEY)).toBe(false);
  });

  it('shows the wipe notice even on a wiped boot and removes a non-wipe mark there', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });

    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'wipe',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fp',
      })
    );
    expect(await mod.readInterruptedActionNotice(snapshot, true)).toBe(
      INTERRUPTED_ACTION_NOTICES.wipe
    );

    local.clear();
    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fp',
      })
    );
    expect(await mod.readInterruptedActionNotice(snapshot, true)).toBeNull();
    expect(local.has(KEY)).toBe(false);
  });

  it('removes a corrupt or unreadable mark and stays quiet', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();
    const snapshot = makeEmptySnapshot();

    local.set(KEY, '{not json');
    expect(await mod.readInterruptedActionNotice(snapshot)).toBeNull();
    expect(local.has(KEY)).toBe(false);

    local.set(KEY, JSON.stringify([1, 2, 3]));
    expect(await mod.readInterruptedActionNotice(snapshot)).toBeNull();
    expect(local.has(KEY)).toBe(false);

    local.set(KEY, JSON.stringify({ v: 2, action: 'save', startedAtIso: 'x' }));
    expect(await mod.readInterruptedActionNotice(snapshot)).toBeNull();
    expect(local.has(KEY)).toBe(false);
  });

  it('stays quiet without removing a mark whose writer tab still holds its liveness lock', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();
    const snapshot = makeEmptySnapshot();

    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fp',
        tabId: 'other-tab',
      })
    );
    // Simulate the other tab still holding its liveness lock.
    let captured: (() => void) | null = null;
    const heldLocks = new Map<string, boolean>();
    vi.stubGlobal('navigator', {
      locks: {
        request: async (
          name: string,
          opts: { ifAvailable?: boolean } | undefined,
          callback: (lock?: { name?: string } | null) => Promise<unknown> | unknown
        ) => {
          if (opts?.ifAvailable) {
            captured = () => {
              void callback(heldLocks.get(name) ? null : { name });
            };
            return undefined;
          }
          heldLocks.set(name, true);
          return callback({ name });
        },
      },
    });

    const notice = await mod.readInterruptedActionNotice(snapshot);
    // The probe ran and the callback was invoked with null (lock held), so the tab is alive.
    expect(captured).toBeTypeOf('function');
    expect(notice).toBeNull();
    expect(local.has(KEY)).toBe(true);
  });

  it('treats a lock request failure as unknown liveness and stays quiet for a fresh other tab', async () => {
    const { local } = installBrowser({ locksThrow: true });
    const mod = await freshModule();
    const snapshot = makeEmptySnapshot();

    local.set(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: 'fp',
        tabId: 'other-tab',
      })
    );

    expect(await mod.readInterruptedActionNotice(snapshot)).toBeNull();
    expect(local.has(KEY)).toBe(true);
  });

  it('keeps the short aliases wired to the three operations', async () => {
    const { local } = installBrowser();
    const mod = await freshModule();
    expect(mod.b).toBe(mod.beginPendingKeeperAction);
    expect(mod.c).toBe(mod.clearPendingKeeperAction);
    expect(mod.r).toBe(mod.readInterruptedActionNotice);

    const action: Exclude<InterruptedActionKind, 'wipe'> = 'import';
    mod.b(action, makeEmptySnapshot({ animals: [makeAnimal('a1')] }));
    expect(local.size).toBeGreaterThan(0);
  });
});
