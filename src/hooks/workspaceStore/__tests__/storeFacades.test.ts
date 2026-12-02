// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The facades exist so a screen can name the part of the store it uses. That promise breaks in a way
 * a typecheck cannot see: a selector that copies the store, or forwards the wrong field, still
 * compiles. Each selector is pinned here against a real store mounted on the in-memory adapter, so
 * the identity is proven on a genuine 200-key surface rather than a hand-written stub.
 */
import "fake-indexeddb/auto";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildFullPredefinedSampleSnapshot } from "../../../domain/sampleData";
import { useWorkspaceStore } from "../../useWorkspaceStore";
import { createMemoryStorageAdapter } from "../../__tests__/support/memoryStorageAdapter";
import {
  selectAnimalFacade,
  selectBackupFacade,
  selectCalendarFacade,
  selectDataFacade,
  selectHusbandryFacade,
  selectPhotoFacade,
  selectShellFacade,
  selectSpeciesFacade,
  selectSyncFacade,
} from "../storeFacades";

afterEach(cleanup);

async function mountStore(): Promise<ReturnType<typeof useWorkspaceStore>> {
  const view = renderHook(() =>
    useWorkspaceStore({
      storageAdapter: createMemoryStorageAdapter(
        buildFullPredefinedSampleSnapshot(),
      ),
    }),
  );
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), {
    timeout: 10_000,
  });
  return view.result.current;
}

describe("workspace store facades", () => {
  it("hands every facade the live store, without copying it", async () => {
    const store = await mountStore();

    for (const select of [
      selectShellFacade,
      selectAnimalFacade,
      selectPhotoFacade,
      selectBackupFacade,
      selectSyncFacade,
      selectSpeciesFacade,
      selectCalendarFacade,
      selectHusbandryFacade,
      selectDataFacade,
    ]) {
      expect(select(store)).toBe(store);
    }
  });

  it("keeps each facade pointed at its own part of the store", async () => {
    const store = await mountStore();

    expect(selectShellFacade(store).setRoute).toBe(store.setRoute);
    expect(selectAnimalFacade(store).saveAnimal).toBe(store.saveAnimal);
    expect(selectPhotoFacade(store).deleteAnimalPhoto).toBe(
      store.deleteAnimalPhoto,
    );
    expect(selectBackupFacade(store).restoreRollingBackupByKey).toBe(
      store.restoreRollingBackupByKey,
    );
    expect(selectSyncFacade(store).resolveSyncConflict).toBe(
      store.resolveSyncConflict,
    );
    expect(selectSpeciesFacade(store).restoreFactoryDefaults).toBe(
      store.restoreFactoryDefaults,
    );
    expect(selectCalendarFacade(store).connectGoogleCalendar).toBe(
      store.connectGoogleCalendar,
    );
    expect(selectHusbandryFacade(store).saveCage).toBe(store.saveCage);
    expect(selectDataFacade(store).importJsonBackup).toBe(
      store.importJsonBackup,
    );
  });
});
