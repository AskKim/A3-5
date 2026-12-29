/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calm Memorial Keepsake card shown on a deceased, retired or archived
 * animal's profile, with a Print Keepsake action.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`. Active animals render nothing here, so
 * their profile stays uncluttered. Honors come from the existing show summary (read ungated) and
 * appear only when the record has them. The print document is loaded only when Print Keepsake is
 * pressed, through a dynamic `import()`.
 */
import { useState } from 'react';
import { Heart, Printer } from 'lucide-react';
import { buildMemorialSummary, isMemorialAnimal } from '../../../domain/memorialSummary';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS } from './helpers';

export function AnimalProfileMemorial({
  deps,
  activeAnimal,
  activeAnimalShowSummary,
}: {
  deps: AnimalProfileViewDeps;
  activeAnimal: AnimalProfileViewDeps['activeAnimal'];
  activeAnimalShowSummary: AnimalProfileViewDeps['activeAnimalShowSummary'];
}) {
  const [printLoadError, setPrintLoadError] = useState('');
  if (!isMemorialAnimal(activeAnimal)) return null;
  const summary = buildMemorialSummary(activeAnimal, deps.allAnimals, activeAnimalShowSummary);
  const primaryPhoto = deps.primaryPhotoByAnimalId.get(activeAnimal.id) ?? null;
  const cardPhotoUrl = primaryPhoto?.thumbnailDataUrl || primaryPhoto?.dataUrl || '';
  const printPhotoUrl = primaryPhoto?.dataUrl || primaryPhoto?.thumbnailDataUrl || '';
  const displayName = (activeAnimal.name || '').trim() || activeAnimal.tattoo || activeAnimal.id;
  const wording =
    summary.kind === 'deceased'
      ? `Remembering ${displayName} with care.`
      : summary.kind === 'retired'
        ? `A quiet thank-you for ${displayName}'s years in the herd.`
        : `A keepsake of ${displayName}'s record and place in the herd.`;
  const facts: Array<{ label: string; value: string }> = [
    { label: 'Lifespan', value: summary.lifespanText },
    { label: 'Direct offspring', value: String(summary.directOffspringCount) },
    { label: 'Grand-offspring', value: String(summary.grandOffspringCount) },
    { label: 'All descendants', value: String(summary.totalDescendantsCount) },
  ];
  if (summary.honorsText) facts.push({ label: 'Honors', value: summary.honorsText });

  return (
    <section
      aria-label={`Memorial Keepsake for ${displayName}`}
      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3 min-w-0"
    >
      <div className={CLASSES.g}>
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-mono uppercase tracking-wide text-[var(--workspace-muted)]">
            <Heart className="w-3.5 h-3.5 inline shrink-0 text-[var(--workspace-terracotta)]" {...ICON_PROPS} />{' '}
            Memorial Keepsake · {summary.label}
          </div>
          <h3 className="text-base sm:text-lg font-semibold break-words">{displayName}</h3>
          <p className={`text-sm break-words ${CLASSES.d}`}>{wording}</p>
        </div>
        {cardPhotoUrl && (
          <img
            src={cardPhotoUrl}
            alt={`Photo of ${displayName}`}
            className="w-24 h-24 object-cover rounded-xl border border-[var(--workspace-border)] grayscale shrink-0"
          />
        )}
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-xs">
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <dt className={CLASSES.d}>{fact.label}</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums mt-0.5 break-words whitespace-normal">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      <button
        {...BUTTON_PROPS}
        onClick={() => {
          setPrintLoadError('');
          void import('../../../app/pedigreePdfActions').then(
            ({ buildMemorialKeepsakeDocument }) => {
              const doc = buildMemorialKeepsakeDocument(activeAnimal, summary, {
                workspaceName: deps.settings.workspaceName,
                speciesName: deps.speciesProfile.name,
                photoDataUrl: printPhotoUrl,
              });
              deps.setPreviewDoc({ title: doc.title, filename: doc.filename, html: doc.html });
            },
            () => setPrintLoadError('Print Keepsake needs internet the first time.')
          );
        }}
        className={CLASSES.a}
      >
        <Printer className={CLASSES.r} {...ICON_PROPS} />
        Print Keepsake
      </button>
      {printLoadError && (
        <p role="status" className={`text-xs ${CLASSES.d}`}>
          {printLoadError}
        </p>
      )}
    </section>
  );
}
