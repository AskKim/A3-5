/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The in-app documentation and species guides. The guides are not written yet,
 * so this screen says that in one calm line and shows no guide content, instead of showing placeholder
 * text that reads like a finished manual.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App Documentation & Species Guides modal (`HelpDocumentationModal`), in its own lazy chunk.
 *
 * The keyboard-shortcut quick reference used to share this file; it moved to `ShortcutsHelpDialog.tsx`
 * so that hiding the `documentation` module stubs this file alone and leaves the shortcuts dialog in
 * the release.
 *
 * The section is a route-less module (`documentation`) that ships hidden, so a release build replaces
 * this file with an empty stand-in. The sentence below is the honest state of the guides, not a
 * placeholder: it stays true until the guides are written.
 */

import { BookOpen, X } from 'lucide-react';

import type { SpeciesProfile } from '../domain/models';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';

interface HelpDocumentationModalProps {
  speciesProfiles: SpeciesProfile[];
  activeSpeciesName?: string;
  onClose: () => void;
}

/** The one sentence the screen shows while the guides are unwritten. */
export const DOCS_SECTION_NOTICE =
  'The documentation and species guides are still being written, so this screen shows no guide content yet.';

/** One keeper-facing help doc, written into the documentation module's own data for later display. */
export interface KeeperHelpDoc {
  readonly id: string;
  /** The page title, also the first heading in `markdown`. */
  readonly title: string;
  /** Plain-language Markdown body. */
  readonly markdown: string;
}

/**
 * The drafted keeper help docs.
 *
 * These are kept here, inside the `documentation` module, so they are found when the guides are
 * built. The modal does not render them yet and keeps its honest notice. The module ships hidden
 * and its modal file is stubbed out of the keeper build, so no keeper sees this content yet.
 */
export const KEEPER_HELP_DOCS: readonly KeeperHelpDoc[] = Object.freeze([
  Object.freeze({
    id: 'active-archived-retired',
    title: 'Active, Archived, and Retired',
    markdown: [
      '# Active, Archived, and Retired',
      '',
      'Active and Archived are places. Retired and the cull types are flags. Archived never competes with Retired as a status.',
      '',
      '## Active',
      '',
      'Active is an animal we are actively feeding or routinely editing. Active can include:',
      '',
      '- a retired animal;',
      '- an animal going to a soft cull, usually for sale;',
      '- an animal going to a hard cull (a terminal cull: butchered, put down or euthanized), but not yet done.',
      '',
      '## Archived',
      '',
      'Archived is a storage box of notebooks. It is a place for records of animals we are no longer feeding or routinely editing. Their entries are kept.',
      '',
      'After an animal is sold, soft culled, hard culled or otherwise done, it moves to Archived. Archive is a storage unit, a box of records.',
      '',
      '## Retired',
      '',
      'Retired is a flag. A retired animal is still fed and cared for, so it is still active. It does not surface in the breeding dropdown for new breeding pairs. A keeper can still find it with a filter if an accident needs it. How Retired displays is not fully decided yet.',
      '',
      '## Example',
      '',
      'A show steer is active, retired (flag) and future terminal cull (flag).',
    ].join('\n'),
  }),
]);

export function HelpDocumentationModal({ onClose }: HelpDocumentationModalProps) {
  const modalRef = useAccessibleDialog({
    isOpen: true,
    onClose,
  });

  return (
    <DialogShell
      dialogRef={modalRef}
      onBackdropDismiss={onClose}
      ariaLabelledBy="help-docs-modal-title"
      className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl flex flex-col overflow-hidden focus:outline-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--workspace-border)] flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <h2 id="help-docs-modal-title" className="font-display text-xl font-semibold">
                Documentation &amp; Species Guides
              </h2>
            </div>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              In-app guides for everyday workflows and each species.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close documentation and species guides"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The honest state: no guide content until the guides are written. */}
        <div className="p-5 space-y-2">
          <p className="text-sm font-medium text-[var(--workspace-ink)]">{DOCS_SECTION_NOTICE}</p>
          <p className="text-xs text-[var(--workspace-muted)]">
            Nothing here is a care or breeding reference yet. Use your breed club or veterinarian
            material for those decisions.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-[var(--workspace-muted)]">
            The species care notes and app guides will arrive in a later release.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold"
          >
            Close Guide
          </button>
        </div>
      </div>
    </DialogShell>
  );
}
