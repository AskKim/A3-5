/**
 * TAB-CLOSE-NOTICE-HIDDEN-1: a real tab close discards the tab's session and its liveness lock.
 * The pending mark survives in localStorage and the reopened tab must show the interrupted notice.
 * A genuinely live second tab must still keep the notice quiet and leave the mark alone.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { scopeStorageKey } from '../../storage/storageNamespace';

const KEY = scopeStorageKey('pedigree.pendingKeeperAction.v1');

function installBrowserStubs() {
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  const makeStorage = (store: Map<string, string>) => ({
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  });
  vi.stubGlobal('localStorage', makeStorage(local));
  vi.stubGlobal('sessionStorage', makeStorage(session));

  const held = new Set<string>();
  const locks = {
    request: async (
      name: string,
      options: { mode?: 'exclusive' | 'shared'; ifAvailable?: boolean } | undefined,
      callback: (lock?: { name?: string } | null) => Promise<unknown>
    ): Promise<unknown> => {
      if (held.has(name)) {
        if (options?.ifAvailable) return callback(null);
        return new Promise(() => {});
      }
      held.add(name);
      try {
        return await callback({ name });
      } finally {
        held.delete(name);
      }
    },
  };
  vi.stubGlobal('navigator', { locks });
  return {
    local,
    session,
    heldLocks: held,
    closeTab: () => {
      session.clear();
      held.clear();
    },
  };
}

function makeSaveDeps(saveAnimal: () => Promise<void>) {
  const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
  const deps = {
    enqueueStoreMutation: async <T>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    fallbackSnapshot: null,
    adapter: {
      saveAnimal: vi.fn(saveAnimal),
      saveAnimalPhotosBatch: vi.fn(async () => undefined),
      saveAnimalsBatch: vi.fn(async () => undefined),
      saveBreeding: vi.fn(async () => undefined),
      deleteAnimalsBatch: vi.fn(async () => undefined),
      replaceAnimalsWithStubsBatch: vi.fn(async () => undefined),
    },
    deviceId: 'dev-1',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-26T12:00:00.000Z',
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    reloadFromAdapterSilently: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: () => false,
    getOffloadAnimals: () => null,
  };
  return { snapshot, deps };
}

async function startHeldAnimalSave() {
  const env = installBrowserStubs();
  vi.resetModules();
  const { saveAnimalAction } = await import('../workspaceStore/useAnimalsCrud');
  const { snapshot, deps } = makeSaveDeps(() => new Promise<void>(() => {}));
  const draft = {
    name: 'Mid Write Save',
    tattoo: 'T1',
    species: 'Rabbit',
    sex: 'Female',
  } as unknown as Parameters<typeof saveAnimalAction>[1];
  const pending = saveAnimalAction(deps, draft).catch(() => null);
  await vi.waitFor(() => expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1));
  return { env, snapshot, pending };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TAB-CLOSE-NOTICE-HIDDEN-1 tab close during a save', () => {
  it('shows the interrupted save line after a hard tab close and reopen', async () => {
    const { env, snapshot, pending } = await startHeldAnimalSave();
    const raw = env.local.get(KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    env.closeTab();
    vi.resetModules();
    const fresh = await import('../workspaceStore/pendingKeeperAction');
    const notice = await fresh.readInterruptedActionNotice(snapshot);
    void pending;

    expect(notice).toBe(INTERRUPTED_ACTION_NOTICES.save);
    expect(env.local.has(KEY)).toBe(false);
  });

  it('stays quiet and leaves the mark while the writing tab is still alive', async () => {
    const { env, snapshot, pending } = await startHeldAnimalSave();

    env.session.clear();
    vi.resetModules();
    const fresh = await import('../workspaceStore/pendingKeeperAction');
    const notice = await fresh.readInterruptedActionNotice(snapshot);
    void pending;

    expect(notice).toBeNull();
    expect(env.local.get(KEY)).toBeTruthy();
  });
});
