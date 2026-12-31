/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the vet PDF backup reminder banner working in the app shell
 * without loading the switched-off health reference module at first paint.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shell hook for the periodic external vet PDF folder backup reminder. It loads
 * `src/storage/vetDocsFolder.ts` with a dynamic import only when the health reference module is
 * enabled, then owns the stored metadata state, the cross-tab and custom-event listeners and the
 * Mark Backed Up / Snooze actions. It never imports `@askkim/health-reference` at runtime, so the
 * hidden module stays out of the boot closure (`verify:hidden-boot`).
 */
import { useEffect, useState } from "react";
import type { VetDocsFolderMeta } from "@askkim/health-reference/healthReference";
import { getSafeLocalStorage } from "../storage/storageProbes";

const VET_DOCS_META_LS_KEY = "pedigree.vetDocsMeta.v1";

type VetDocsFolderStorage = typeof import("../storage/vetDocsFolder");

export interface VetDocsReminderShellReminder {
  readonly showBanner: boolean;
  readonly headline: string;
  readonly detail: string;
}

export interface VetDocsReminderShell {
  readonly reminder: VetDocsReminderShellReminder;
  readonly actionBusy: "mark" | "snooze" | null;
  readonly error: string | null;
  readonly runAction: (kind: "mark" | "snooze") => Promise<void>;
}

const HIDDEN_REMINDER: VetDocsReminderShellReminder = {
  showBanner: false,
  headline: "",
  detail: "",
};

/** Loads the reminder helpers lazily and returns the shell banner state and actions. */
export function useVetDocsReminderShell(enabled: boolean): VetDocsReminderShell {
  const [storage, setStorage] = useState<VetDocsFolderStorage | null>(null);
  const [meta, setMeta] = useState<VetDocsFolderMeta | null>(null);
  const [actionBusy, setActionBusy] = useState<"mark" | "snooze" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void import("../storage/vetDocsFolder")
      .then((mod) => {
        if (cancelled) return;
        setStorage(mod);
        const ls = getSafeLocalStorage();
        if (!ls) {
          setMeta(mod.createDefaultVetDocsFolderMeta());
          return;
        }
        try {
          const raw = ls.getItem(VET_DOCS_META_LS_KEY);
          setMeta(
            raw
              ? mod.normalizeVetDocsFolderMeta(JSON.parse(raw))
              : mod.createDefaultVetDocsFolderMeta(),
          );
        } catch {
          // Malformed stored metadata: fall back to the default folder meta.
          setMeta(mod.createDefaultVetDocsFolderMeta());
        }
        if (typeof window === "undefined") return;
        const onCustomMeta = (ev: Event) => {
          const customEv = ev as CustomEvent<VetDocsFolderMeta>;
          if (customEv.detail) {
            setMeta(mod.normalizeVetDocsFolderMeta(customEv.detail));
          }
        };
        const onStorageMeta = (ev: StorageEvent) => {
          if (ev.key !== VET_DOCS_META_LS_KEY) return;
          try {
            setMeta(
              ev.newValue
                ? mod.normalizeVetDocsFolderMeta(JSON.parse(ev.newValue))
                : mod.createDefaultVetDocsFolderMeta(),
            );
          } catch {
            // Malformed stored metadata: fall back to the default folder meta.
            setMeta(mod.createDefaultVetDocsFolderMeta());
          }
        };
        window.addEventListener("pedigree:vet-docs-meta-changed", onCustomMeta);
        window.addEventListener("storage", onStorageMeta);
        cleanup = () => {
          window.removeEventListener("pedigree:vet-docs-meta-changed", onCustomMeta);
          window.removeEventListener("storage", onStorageMeta);
        };
      })
      .catch(() => {
        // The reminder stays hidden when its lazy chunk cannot load.
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled]);

  const reminder =
    enabled && storage && meta ? storage.evaluateVetDocsBackupReminder(meta) : HIDDEN_REMINDER;

  const runAction = async (kind: "mark" | "snooze"): Promise<void> => {
    if (actionBusy) return;
    setActionBusy(kind);
    setError(null);
    try {
      await import("../storage/vetDocsFolder").then((mod) => {
        if (kind === "mark") mod.markVetDocsBackedUpNow();
        else mod.snoozeVetDocsBackupReminder(7);
      });
    } catch {
      // The banner below reports the failed update.
      setError("Could not update the vet PDF reminder. Try again.");
    } finally {
      setActionBusy(null);
    }
  };

  return { reminder, actionBusy, error, runAction };
}
