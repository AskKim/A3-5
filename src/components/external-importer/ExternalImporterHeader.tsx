/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the importer's title row: what platform is being imported and what it does.
 * PART 2 — FOR AI / DEVELOPERS: header markup only; every value comes from the bindings slice.
 */
import { CLASSES } from '../hub/hubClasses';
import {
  FolderUp,
} from 'lucide-react';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

type ExternalImporterHeaderProps = Pick<
  ExternalImporterBindings,
  | 'importer'
> & { isOwnExport?: boolean };
export function ExternalImporterHeader(props: ExternalImporterHeaderProps) {
  const { importer, isOwnExport = false } = props;

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="font-display text-xl font-semibold leading-tight">
              {isOwnExport ? 'Herd Review' : 'Import from a file'}
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-semibold whitespace-nowrap">
              {isOwnExport ? "This app's own CSV" : importer.badge}
            </span>
          </div>
          {!isOwnExport && (
            <p className={`${CLASSES.b} mt-1`}>
              {importer.summary}
            </p>
          )}
        </div>
        <FolderUp className={`w-5 h-5 mt-1 ${CLASSES.n}`} aria-hidden="true" />
      </div>
    </>
  );
}
