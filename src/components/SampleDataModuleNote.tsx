/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One plain line for a module screen that has no records: it says the sample herd
 * does not fill this module, so an empty screen never reads as a broken one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The sample herd fills the active modules only (Herd, Breeding, Tasks, Shows, Pedigree, Growth and the
 * rest of the MVP cut). The modules that are hidden by `MODULE_STATUS` stay empty when a keeper switches
 * one on, by decision `2026-12-12-hidden-modules-stay-empty-with-a-note`: seeding them would rebuild the
 * screens the MVP cut parked. This note is the sentence every such screen shows in its empty state, in
 * one place so ten screens cannot drift into ten different wordings.
 *
 * It takes no props on purpose: the sentence is true of the sample herd, not of the keeper's own data,
 * so it needs no snapshot and no counting to stay correct.
 */

export function SampleDataModuleNote() {
  return (
    <p className="text-[11px] text-[var(--workspace-muted)]">
      This module has no sample data. The sample herd fills Herd, Breeding, Tasks and Shows only, so
      this screen starts empty.
    </p>
  );
}
