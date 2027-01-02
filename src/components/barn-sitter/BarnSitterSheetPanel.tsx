/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Barn-Sitter sheet panel. Pick how many days of care notes to print, one
 * species or every active species, and whether to leave blank lines for the sitter to write on, then
 * print one calm black-and-white sheet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Docked panel for the `barn-sitter` content plugin (T4-01 slice b). It renders no sheet of its own:
 * every sheet comes from `buildBarnSitterSheetHtml` in `src/domain/barnSitterSheet.ts`, so the
 * Reports screen's Print Care Sheet button and this panel stay one generator. Shown only when
 * `isModulePanelOn('barn-sitter')` is true at the call site.
 */

import { useMemo, useState } from 'react';
import type { SpeciesProfile, WorkspaceSnapshot } from '../../domain/models';
import { buildBarnSitterSheetHtml, buildCareSheetContacts } from '../../domain/models';
import { buildBarnSitterCompanionHtml } from '../../domain/barnSitterCompanionHtml';
import { shareTextFileOrDownload } from '../../utils/webFileActions';
import type { PrintPreviewState } from '../reportsScreen/shared';

/** Days of care history the sheet can print. */
const CARE_WINDOWS = [
  { days: 1, label: 'Today' },
  { days: 3, label: '3 days' },
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
] as const;

/** Blank handwritten lines left at the bottom of the sheet for the sitter. */
const SITTER_NOTE_LINE_COUNT = 8;

export interface BarnSitterSheetPanelProps {
  readonly snapshot: WorkspaceSnapshot;
  readonly speciesProfiles: readonly SpeciesProfile[];
  readonly selectedSpeciesName: string;
  readonly onPrint: (document: PrintPreviewState) => void;
}

export function BarnSitterSheetPanel(props: BarnSitterSheetPanelProps) {
  const [careWindowDays, setCareWindowDays] = useState<number>(7);
  const [scope, setScope] = useState<'selected' | 'all'>('selected');
  const [sitterNotes, setSitterNotes] = useState<boolean>(true);
  const [tripEndIso, setTripEndIso] = useState<string>('');
  const [shareNote, setShareNote] = useState<string>('');

  const selectedSpecies = props.selectedSpeciesName.trim();
  const scopeLabel = useMemo(() => {
    if (scope === 'all') return 'All active species';
    return selectedSpecies;
  }, [scope, selectedSpecies]);

  const canPrint = scope === 'all' ? props.speciesProfiles.length > 0 : selectedSpecies !== '';

  const buildSheet = () =>
    buildBarnSitterSheetHtml({
      animals: props.snapshot.animals,
      careLogs: props.snapshot.careLogs,
      cages: props.snapshot.cages,
      animalPhotos: props.snapshot.animalPhotos,
      speciesName: scope === 'all' ? undefined : selectedSpecies,
      scopeLabel,
      workspaceName: props.snapshot.settings.workspaceName,
      careWindowDays,
      sitterNoteLines: sitterNotes ? SITTER_NOTE_LINE_COUNT : 0,
      // Shared optional contacts (T4-00). Blank write-in lines print when none are saved.
      emergencyContacts: buildCareSheetContacts(props.snapshot.settings),
    });

  const handlePrint = () => {
    if (!canPrint) return;
    const doc = buildSheet();
    props.onPrint({ title: doc.title, filename: doc.filename, html: doc.html });
  };

  const handleShareCompanion = async () => {
    if (!canPrint) return;
    const companion = buildBarnSitterCompanionHtml({
      sheet: buildSheet(),
      tripEndIso,
      ownerName: props.snapshot.settings.workspaceName,
    });
    const outcome = await shareTextFileOrDownload({
      filename: companion.filename,
      content: companion.html,
      mimeType: 'text/html',
      title: 'Barn-Sitter Sheet',
      text: 'One file for the barn sitter. It opens offline, no login.',
    });
    setShareNote(
      outcome === 'cancelled'
        ? 'Sitter file not sent.'
        : outcome === 'shared'
          ? 'Sitter file ready to send.'
          : 'Sitter file saved to this device.'
    );
  };

  return (
    <section
      aria-label="Barn-sitter sheet"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-3 space-y-2.5"
    >
      <h2 className="text-sm font-bold text-[var(--workspace-ink)]">Barn-Sitter Sheet</h2>
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="min-w-[140px]">
          <label
            htmlFor="barn-sitter-window"
            className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
          >
            Care notes for
          </label>
          <select
            id="barn-sitter-window"
            value={careWindowDays}
            onChange={(e) => setCareWindowDays(Number(e.target.value))}
            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
          >
            {CARE_WINDOWS.map((option) => (
              <option key={option.days} value={option.days}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[180px]">
          <label
            htmlFor="barn-sitter-scope"
            className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
          >
            Species
          </label>
          <select
            id="barn-sitter-scope"
            value={scope}
            onChange={(e) => setScope(e.target.value === 'all' ? 'all' : 'selected')}
            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
          >
            <option value="selected">
              {selectedSpecies ? `${selectedSpecies} only` : 'Selected species'}
            </option>
            <option value="all">All active species</option>
          </select>
        </div>

        <label className="inline-flex items-center gap-2 min-h-[44px] px-1 text-xs font-medium text-[var(--workspace-ink)]">
          <input
            type="checkbox"
            checked={sitterNotes}
            onChange={(e) => setSitterNotes(e.target.checked)}
            className="h-4 w-4"
          />
          Blank sitter note lines
        </label>

        <div className="min-w-[160px]">
          <label
            htmlFor="barn-sitter-trip-end"
            className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
          >
            Trip ends
          </label>
          <input
            id="barn-sitter-trip-end"
            type="date"
            value={tripEndIso}
            onChange={(e) => setTripEndIso(e.target.value)}
            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
          />
        </div>

        <button
          type="button"
          onClick={handlePrint}
          disabled={!canPrint}
          className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
        >
          Print Barn-Sitter Sheet
        </button>

        <button
          type="button"
          onClick={() => void handleShareCompanion()}
          disabled={!canPrint}
          className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
        >
          Send Phone-Friendly Sitter File (.html)
        </button>
      </div>
      <p className="text-xs text-[var(--workspace-muted)]">
        Feed amounts, water and diet notes, active medications and the contacts saved in Settings. No
        prices, buyers or breeding records.
      </p>
      {shareNote ? (
        <p role="status" className="text-xs font-medium text-[var(--workspace-muted)]">
          {shareNote}
        </p>
      ) : null}
    </section>
  );
}
