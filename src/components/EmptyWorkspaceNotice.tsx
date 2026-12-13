/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The card a deep-linked page shows when the workspace has no records yet: it
 * says the workspace is empty and gives one button that opens Getting Started.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Empty-workspace notice (`src/components/EmptyWorkspaceNotice.tsx`).
 *
 * DEFECT "WIZARD SWALLOWS DEEP LINKS": once the wizard stopped covering every route, a deep link
 * such as `/herd/` with no workspace would have opened a blank screen with no word about why. The
 * shell renders this under the route's own heading, so the page keeps its title and says plainly
 * that the workspace is empty and where setup happens.
 */

export function EmptyWorkspaceNotice({ onOpenWizard }: { onOpenWizard: () => void }) {
  return (
    <section
      aria-labelledby="empty-workspace-heading"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-2.5"
    >
      <h2 id="empty-workspace-heading" className="font-display text-lg font-semibold">
        This workspace is empty
      </h2>
      <p className="text-xs text-[var(--workspace-muted)] max-w-2xl">
        Pages that list your animals fill in once the workspace has records; the owner&apos;s tools
        read this repository. Getting Started names the workspace, picks the species and offers a
        sample herd.
      </p>
      <button
        type="button"
        onClick={onOpenWizard}
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
      >
        Open Getting Started
      </button>
    </section>
  );
}
