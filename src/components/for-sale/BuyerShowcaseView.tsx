/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The read-only booth you hand a buyer. It shows only buyer-safe fields,
 * the asking price stays off until you turn it on, and one big button takes you back to your
 * records. Nothing here edits, deletes or opens CRM, costs or vet notes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owned by the `'for-sale'` plugin (`T4-02b`, `IDEA-270`). The caller decides which animals are
 * buyer-visible and passes only buyer-safe fields, so this module cannot leak a private field it
 * was never given. Everything is offline: no fetch, no CDN, no font, no image outside the
 * workspace. Tablet-first layout that still reads cleanly at 360px, and phones are never blocked.
 */

import { useState } from 'react';
import { ArrowLeft, Download, Handshake, ImageOff, X } from 'lucide-react';

export interface BuyerShowcaseAnimal {
  id: string;
  name: string;
  tag?: string;
  /** Already species-correct, formatted by the caller with `formatSexForSpecies`. */
  sex?: string;
  species?: string;
  breed?: string;
  variety?: string;
  /** "2 years 3 months" or a plain date; whatever the caller wants a buyer to read. */
  ageLabel?: string;
  showcaseTagline?: string;
  /** A data URL, a blob URL or a workspace path. Missing or broken means the placeholder shows. */
  photoUrl?: string;
  /** Asking price, in the workspace currency, formatted by the caller. Never shown by default. */
  askingPrice?: string;
  /** Unique ancestors for a three-generation preview, nearest first. Empty when not available. */
  pedigreePreview?: string[];
  /** Buyer-safe coat summary only, never a full genotype dump with private notes. */
  coatGenotypes?: string;
  /** A hold shows as "Not available yet" and never as a reason or a date. */
  onHold?: boolean;
}

export interface BuyerShowcaseContact {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  website?: string;
}

export interface BuyerShowcaseViewProps {
  animals: readonly BuyerShowcaseAnimal[];
  contact?: BuyerShowcaseContact;
  breederName?: string;
  /** The offline `.html` twin; the caller still owns the file builder. */
  onDownloadHtml?: () => void;
  /** Stage 2 quick buyer info capture (`T4-03c`). Rendered only when the caller can take it. */
  onReserve?: (animalId: string) => void;
  /** Lets the caller hide a reserve button per animal, e.g. when it is already on hold. */
  canReserve?: (animalId: string) => boolean;
  onClose: () => void;
}

const PANEL_CLASS = 'fixed inset-0 z-50 flex flex-col bg-[var(--workspace-bg)] text-[var(--workspace-text)]';
const BUTTON_CLASS =
  'min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-2';

/** The bare minimum a buyer screen can show for one animal, in the order it is read. */
export function buyerShowcaseLines(
  animal: BuyerShowcaseAnimal,
  toggles: { showAskingPrice: boolean; showPedigree: boolean; showCoatGenotypes: boolean },
): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  const kinds = [animal.species, animal.breed, animal.variety].filter(Boolean).join(' · ');
  if (kinds) lines.push({ label: 'Kind', value: kinds });
  if (animal.sex) lines.push({ label: 'Sex', value: animal.sex });
  if (animal.ageLabel) lines.push({ label: 'Age', value: animal.ageLabel });
  if (toggles.showCoatGenotypes && animal.coatGenotypes) {
    lines.push({ label: 'Coat', value: animal.coatGenotypes });
  }
  if (toggles.showAskingPrice && animal.askingPrice) {
    lines.push({ label: 'Asking price', value: animal.askingPrice });
  }
  if (toggles.showPedigree && animal.pedigreePreview && animal.pedigreePreview.length > 0) {
    lines.push({ label: 'Three generations', value: animal.pedigreePreview.slice(0, 6).join(' · ') });
  }
  return lines;
}

/** True when the reserve offer is worth showing for this animal. */
export function buyerShowcaseCanReserve(
  animal: BuyerShowcaseAnimal,
  canReserve?: (animalId: string) => boolean,
): boolean {
  if (!canReserve || animal.onHold) return false;
  return canReserve(animal.id);
}

function ToggleRow(props: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 py-3 border-b border-[var(--workspace-border)] last:border-b-0 cursor-pointer">
      <input
        type="checkbox"
        className="mt-1 h-5 w-5"
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{props.label}</span>
        <span className="block text-xs text-[var(--workspace-text-muted)]">{props.hint}</span>
      </span>
    </label>
  );
}

function BuyerCard(props: {
  animal: BuyerShowcaseAnimal;
  toggles: { showAskingPrice: boolean; showPedigree: boolean; showCoatGenotypes: boolean };
  onReserve?: (animalId: string) => void;
  canReserve?: (animalId: string) => boolean;
}) {
  const [photoBroken, setPhotoBroken] = useState(false);
  const { animal, toggles } = props;
  const lines = buyerShowcaseLines(animal, toggles);
  const showReserve = buyerShowcaseCanReserve(animal, props.canReserve);
  const initials = animal.name.trim().slice(0, 1).toUpperCase() || '?';

  return (
    <article className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] overflow-hidden flex flex-col">
      <div className="aspect-[4/3] bg-[var(--workspace-subtle)] flex items-center justify-center">
        {animal.photoUrl && !photoBroken ? (
          <img
            src={animal.photoUrl}
            alt={animal.name}
            className="h-full w-full object-cover"
            onError={() => setPhotoBroken(true)}
          />
        ) : (
          <span className="flex flex-col items-center gap-1 text-[var(--workspace-text-muted)]">
            <ImageOff aria-hidden className="h-6 w-6" />
            <span className="text-2xl font-semibold">{initials}</span>
            <span className="text-xs">No photo to show</span>
          </span>
        )}
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div>
          <h3 className="text-base font-semibold break-words">{animal.name}</h3>
          {animal.tag ? (
            <p className="text-xs text-[var(--workspace-text-muted)] break-words">Tag {animal.tag}</p>
          ) : null}
        </div>
        {animal.showcaseTagline ? (
          <p className="text-sm text-[var(--workspace-text-muted)] break-words">{animal.showcaseTagline}</p>
        ) : null}
        <dl className="flex flex-col gap-1 text-sm">
          {lines.map((line) => (
            <div key={line.label} className="flex flex-wrap gap-x-2">
              <dt className="text-[var(--workspace-text-muted)]">{line.label}</dt>
              <dd className="min-w-0 break-words">{line.value}</dd>
            </div>
          ))}
        </dl>
        {animal.onHold ? (
          <p className="mt-1 inline-flex w-fit rounded-full bg-[var(--workspace-subtle)] px-3 py-1 text-xs">
            Not available yet
          </p>
        ) : null}
        {showReserve && props.onReserve ? (
          <button
            type="button"
            className={`${BUTTON_CLASS} mt-auto`}
            onClick={() => props.onReserve?.(animal.id)}
          >
            <Handshake aria-hidden className="h-4 w-4" />
            I am interested
          </button>
        ) : null}
      </div>
    </article>
  );
}

export function BuyerShowcaseView(props: BuyerShowcaseViewProps) {
  const [stage, setStage] = useState<'setup' | 'booth'>('setup');
  const [showAskingPrice, setShowAskingPrice] = useState(false);
  const [showPedigree, setShowPedigree] = useState(false);
  const [showCoatGenotypes, setShowCoatGenotypes] = useState(false);
  const toggles = { showAskingPrice, showPedigree, showCoatGenotypes };
  const contact = props.contact ?? {};
  const contactLines = [contact.name ?? props.breederName, contact.location, contact.email, contact.phone, contact.website]
    .filter((line): line is string => Boolean(line));

  return (
    <div className={PANEL_CLASS} role="dialog" aria-modal="true" aria-label="Buyer showcase view">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-[var(--workspace-border)]">
        <h2 className="text-base font-semibold flex-1 min-w-0 break-words">
          {stage === 'setup' ? 'Get the booth ready' : `${props.animals.length} for sale`}
        </h2>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => {
            if (stage === 'booth') setStage('setup');
            else props.onClose();
          }}
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          {stage === 'booth' ? 'Edit what shows' : 'Close'}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {stage === 'setup' ? (
          <div className="mx-auto w-full max-w-xl flex flex-col gap-4">
            <p className="text-sm text-[var(--workspace-text-muted)]">
              Pick what a buyer can see. Price, coat and pedigree stay off until you turn them on.
            </p>
            <div className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4">
              <ToggleRow
                label="Show asking price"
                hint="Off by default. Turn it on only when you want the price on the booth."
                checked={showAskingPrice}
                onChange={setShowAskingPrice}
              />
              <ToggleRow
                label="Show three-generation pedigree preview"
                hint="Names only, up to six ancestors."
                checked={showPedigree}
                onChange={setShowPedigree}
              />
              <ToggleRow
                label="Show public coat genotypes"
                hint="Buyer-safe coat summary only."
                checked={showCoatGenotypes}
                onChange={setShowCoatGenotypes}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BUTTON_CLASS} onClick={() => setStage('booth')}>
                Open booth
              </button>
              {props.onDownloadHtml ? (
                <button type="button" className={BUTTON_CLASS} onClick={props.onDownloadHtml}>
                  <Download aria-hidden className="h-4 w-4" />
                  Download Showcase (.html)
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {props.animals.map((animal) => (
                <BuyerCard
                  key={animal.id}
                  animal={animal}
                  toggles={toggles}
                  onReserve={props.onReserve}
                  canReserve={props.canReserve}
                />
              ))}
            </div>
            {contactLines.length > 0 ? (
              <p className="text-sm text-[var(--workspace-text-muted)] break-words">{contactLines.join(' · ')}</p>
            ) : null}
            <div className="flex flex-col gap-2 pb-2">
              <button type="button" className={`${BUTTON_CLASS} text-base`} onClick={props.onClose}>
                <X aria-hidden className="h-4 w-4" />
                Done — return to my records
              </button>
              <p className="text-xs text-[var(--workspace-text-muted)]">
                This button stops accidental taps. It does not lock the screen, so hand the device over
                rather than leaving it open on a table.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BuyerShowcaseView;
