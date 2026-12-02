/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The prompt shown after a Sold/Deceased save that offers to keep the record in
 * the Archived tab or compress its photos and care logs into an OPFS `/archives` vault bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only: the modal owns the prompt, the "always offload" preference and the offload
 * call. Markup is the block moved verbatim out of `AnimalEditorModal` (IMP-523).
 */

import React from 'react';

export interface AnimalEditorArchivePromptProps {
  prompt: { animalId: string; animalName: string; status: string };
  rememberAutoOffload: boolean;
  onRememberAutoOffloadChange: (next: boolean) => void;
  offloadingNow: boolean;
  onOffloadingChange: (next: boolean) => void;
  onSetAutoOffloadRetired: () => void;
  onOffloadRetiredAnimal: (animalId: string) => Promise<unknown> | void;
  onClose: () => void;
}

export const AnimalEditorArchivePrompt: React.FC<AnimalEditorArchivePromptProps> = ({
  prompt,
  rememberAutoOffload,
  onRememberAutoOffloadChange,
  offloadingNow,
  onOffloadingChange,
  onSetAutoOffloadRetired,
  onOffloadRetiredAnimal,
  onClose,
}) => (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
              <div className="font-semibold text-sm text-[var(--workspace-ink)]">
                Offload full photos &amp; logs to OPFS <code className="font-mono">/archives</code>?
              </div>
              <p className="text-[var(--workspace-muted)] leading-relaxed">
                <strong>{prompt.animalName}</strong> was saved as{' '}
                <strong>{prompt.status}</strong>. You can keep its record in the local
                Archived tab, or compress its full-resolution photos and care logs into an{' '}
                <code className="font-mono">.archive.zip</code> bundle in OPFS{' '}
                <code className="font-mono">/archives</code> (any sire/dam pedigree lineage links
                stay intact as a lightweight Pedigree Reference stub).
              </p>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={rememberAutoOffload}
                onChange={(e) => onRememberAutoOffloadChange(e.target.checked)}
                className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              <span>
                <strong className="text-[var(--workspace-ink)]">
                  Always auto-offload Sold/Deceased records
                </strong>
                <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  Automatically archives future Sold or Deceased animals without prompting (can be
                  changed anytime in Import &amp; Settings).
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]">
              <button
                type="button"
                disabled={offloadingNow}
                onClick={() => {
                  if (rememberAutoOffload) {
                    onSetAutoOffloadRetired();
                  }
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
              >
                Keep in Archived Tab
              </button>
              <button
                type="button"
                disabled={offloadingNow}
                onClick={async () => {
                  onOffloadingChange(true);
                  try {
                    if (rememberAutoOffload) {
                      onSetAutoOffloadRetired();
                    }
                    await onOffloadRetiredAnimal(prompt.animalId);
                  } finally {
                    onOffloadingChange(false);
                    onClose();
                  }
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50"
              >
                {offloadingNow ? 'Offloading to /archives...' : 'Offload to OPFS /archives'}
              </button>
            </div>
  </div>
);
