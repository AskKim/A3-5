/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Descendant Poster button on the Pedigree offspring strip. It opens
 * a printable chart of the subject's children, grandchildren and later generations. An Active only
 * box leaves archived and deceased descendants out when checked; they stay in the chart by default.
 * PART 2 — FOR AI / DEVELOPERS: Owned by the hidden-by-default `descendants` module. The
 * keeper build stubs this file and drops the tree and poster builders from the bundle. Gating is
 * checked here so the parent strip carries only one stub call.
 */

import { Printer } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { isModulePanelOn } from '../app/moduleHiderIds';
import {
  buildDescendantPosterDocument,
  buildDescendantTree,
} from '@askkim/pedigree-charts/descendantTree';
import type { Animal, SpeciesProfile } from '../domain/models';
import { LazyPrintPreviewModal } from './LazyPrintPreviewModal';

interface DescendantsProps {
  readonly subject: Animal | null;
  readonly allAnimals: readonly Animal[];
  readonly speciesProfile: SpeciesProfile;
  readonly settings: { readonly workspaceName?: string };
}

export function Descendants(props: DescendantsProps) {
  const { subject, allAnimals, speciesProfile, settings } = props;
  const rootId = subject?.id ?? '';
  const workspaceName = settings.workspaceName;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeOnly, setActiveOnly] = useState(false);
  const includeArchived = !activeOnly;
  const activeOnlyId = useId();

  const tree = useMemo(
    () => (rootId ? buildDescendantTree(rootId, allAnimals, { includeArchived }) : null),
    [rootId, allAnimals, includeArchived]
  );
  const document = useMemo(
    () =>
      previewOpen && rootId
        ? buildDescendantPosterDocument(rootId, allAnimals, {
            includeArchived,
            workspaceName,
            speciesName: speciesProfile.name,
          })
        : null,
    [previewOpen, rootId, allAnimals, includeArchived, workspaceName, speciesProfile.name]
  );

  if (!isModulePanelOn('descendants')) return null;
  if (!tree || (tree.totals.children === 0 && !activeOnly)) return null;

  const totalLabel = `${tree.totals.children} ${
    tree.totals.children === 1 ? 'child' : 'children'
  } · ${tree.totals.grandchildren} ${
    tree.totals.grandchildren === 1 ? 'grandchild' : 'grandchildren'
  } · ${tree.totals.totalDescendants} ${
    tree.totals.totalDescendants === 1 ? 'descendant' : 'descendants'
  }`;

  return (
    <>
      <span role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
        {totalLabel}
      </span>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-haspopup="dialog"
        title="Print a descendant poster"
        className="min-h-11 min-w-11 px-3 py-1 rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] font-medium whitespace-nowrap hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] inline-flex items-center gap-1.5"
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        Descendant Poster
      </button>
      <label
        htmlFor={activeOnlyId}
        className="min-h-11 min-w-11 inline-flex items-center gap-1.5 text-xs text-[var(--workspace-muted)] cursor-pointer"
      >
        <input
          id={activeOnlyId}
          type="checkbox"
          checked={activeOnly}
          onChange={(event) => setActiveOnly(event.target.checked)}
          className="min-h-11 min-w-11 accent-[var(--workspace-sage)]"
        />
        Active only
      </label>
      {document && (
        <LazyPrintPreviewModal
          title={document.title}
          filename={document.filename}
          htmlContent={document.html}
          moduleBadgeId="descendants"
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  );
}
