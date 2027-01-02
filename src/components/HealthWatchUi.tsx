/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Watch Closely" control on an animal's page and the compact Health Watch
 * card on the species dashboard. A keeper pins an animal for 3 or 7 days with a short reason, then
 * clears it with Better, extends it with Still Watching, or opens the animal's care journal.
 * PART 2 — FOR AI / DEVELOPERS: WO-86 lazy UI module. Loaded only through dynamic import when the
 * keeper presses `Show Health Watch` in `AnimalProfileCare.tsx` or `SpeciesDashboardHubView.tsx`,
 * and excluded from the service-worker precache in vite.config.ts so opening those screens offline
 * does not import it and the install budget does not grow (OFFLINE-SURFACE-1, 2026-12-30).
 */
import { useId, useState, type FormEvent } from 'react';
import { HeartPulse } from 'lucide-react';
import {
  extendHealthWatchPin,
  isWatchCheckInDue,
  loadHealthWatchPins,
  removeHealthWatchPin,
  upsertHealthWatchPin,
  type HealthWatchDurationDays,
  type HealthWatchPin,
} from '../domain/healthWatchPins';

const FIELD_CLASS =
  'block w-full min-h-11 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 text-sm';

interface WatchCloselyControlProps {
  animalId: string;
  animalName: string;
  species: string;
}

export function WatchCloselyControl({
  animalId,
  animalName,
  species,
}: WatchCloselyControlProps) {
  const reasonId = useId();
  const durationId = useId();
  const formId = useId();
  const displayName = animalName.trim() || 'this animal';
  const [pins, setPins] = useState<HealthWatchPin[]>(() => loadHealthWatchPins(species));
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [durationDays, setDurationDays] = useState<HealthWatchDurationDays>(3);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const currentPin = pins.find((pin) => pin.animalId === animalId) ?? null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Add a short reason for watching this animal.');
      return;
    }
    const result = upsertHealthWatchPin(species, {
      animalId,
      reason: trimmed,
      durationDays,
    });
    setError('');
    setPins(result.pins);
    if (result.saved) {
      const savedPin = result.pins.find((pin) => pin.animalId === animalId);
      setFormOpen(false);
      setReason('');
      setAnnouncement(
        `${displayName} is pinned for ${durationDays} days. Check in on ${savedPin?.checkInIso ?? ''}.`
      );
    } else {
      setAnnouncement('Could not save the watch on this device. Try again.');
    }
  };

  const handleClear = () => {
    const result = removeHealthWatchPin(species, animalId);
    setPins(result.pins);
    setAnnouncement(
      result.saved
        ? `${displayName} is no longer on Health Watch.`
        : 'Could not save the change on this device. Try again.'
    );
  };

  return (
    <section
      aria-label={`Health Watch for ${displayName}`}
      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">
            <HeartPulse className="h-3.5 w-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Health Watch
          </p>
          {currentPin ? (
            <p className="text-xs text-[var(--workspace-muted)] break-words">
              Watching closely: {currentPin.reason} · check in {currentPin.checkInIso}
            </p>
          ) : (
            <p className="text-xs text-[var(--workspace-muted)]">
              Pin this animal for a short daily check-in.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={formOpen}
            aria-controls={formId}
            onClick={() => {
              setFormOpen((open) => !open);
              setError('');
            }}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)]"
          >
            Watch Closely
          </button>
          {currentPin && (
            <button
              type="button"
              onClick={handleClear}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Stop Watching
            </button>
          )}
        </div>
      </div>

      {formOpen && (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="space-y-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 text-xs"
        >
          <div>
            <label htmlFor={reasonId} className="mb-1 block text-xs font-medium">
              Observation reason
            </label>
            <input
              id={reasonId}
              type="text"
              value={reason}
              maxLength={80}
              placeholder="For example: Soft stool"
              onChange={(event) => {
                setReason(event.target.value);
                if (error) setError('');
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${reasonId}-error` : undefined}
              className={FIELD_CLASS}
            />
            {error && (
              <p
                id={`${reasonId}-error`}
                role="alert"
                className="mt-1 text-[11px] text-[var(--workspace-danger)]"
              >
                {error}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={durationId} className="mb-1 block text-xs font-medium">
              Watch for
            </label>
            <select
              id={durationId}
              value={durationDays}
              onChange={(event) =>
                setDurationDays(event.target.value === '7' ? 7 : 3)
              }
              className={FIELD_CLASS}
            >
              <option value="3">3 days</option>
              <option value="7">7 days</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
            >
              Save Watch
            </button>
          </div>
        </form>
      )}

      {announcement && (
        <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
          {announcement}
        </p>
      )}
    </section>
  );
}

interface HealthWatchAnimal {
  id: string;
  name?: string | undefined;
  tattoo?: string | undefined;
}

interface HealthWatchCardProps {
  species: string;
  animals: readonly HealthWatchAnimal[];
  todayIso: string;
  onOpenAnimal: (animalId: string) => void;
  onClose?: () => void;
  onPinsChange?: (count: number) => void;
}

export function HealthWatchCard({
  species,
  animals,
  todayIso,
  onOpenAnimal,
  onClose,
  onPinsChange,
}: HealthWatchCardProps) {
  const [pins, setPins] = useState<HealthWatchPin[]>(() => loadHealthWatchPins(species));
  const [announcement, setAnnouncement] = useState('');

  if (pins.length === 0) {
    return (
      <section
        aria-label={`Health Watch for ${species}`}
        className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <HeartPulse
              className="w-5 h-5 text-[var(--workspace-sage)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">Health Watch</h2>
              <p className="text-xs text-[var(--workspace-muted)]">
                No {species.toLowerCase()} animals are being watched closely right now. Open an
                animal&apos;s page and tap <strong className="font-semibold text-[var(--workspace-ink)]">Watch Closely</strong>{' '}
                to pin it here for a 3- or 7-day daily check-in.
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] shrink-0"
            >
              Hide
            </button>
          )}
        </div>
        {announcement && (
          <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
            {announcement}
          </p>
        )}
      </section>
    );
  }

  const animalName = (animalId: string) => {
    const animal = animals.find((item) => item.id === animalId);
    return animal?.name?.trim() || 'Animal';
  };

  const handleBetter = (pin: HealthWatchPin) => {
    const result = removeHealthWatchPin(species, pin.animalId);
    setPins(result.pins);
    onPinsChange?.(result.pins.length);
    const name = animalName(pin.animalId);
    setAnnouncement(
      result.saved
        ? `${name} is marked better and removed from Health Watch.`
        : `Could not save the change for ${name}. Try again.`
    );
  };

  const handleStillWatching = (pin: HealthWatchPin) => {
    const result = extendHealthWatchPin(species, pin.animalId);
    setPins(result.pins);
    const name = animalName(pin.animalId);
    const nextCheckIn = result.pins.find((item) => item.animalId === pin.animalId)?.checkInIso;
    setAnnouncement(
      result.saved
        ? `${name} is still watching. Next check-in ${nextCheckIn ?? ''}.`
        : `Could not save the change for ${name}. Try again.`
    );
  };

  return (
    <section
      aria-label={`Health Watch for ${species}`}
      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <HeartPulse
            className="w-5 h-5 text-[var(--workspace-sage)] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">Health Watch</h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              {pins.length} {pins.length === 1 ? 'animal' : 'animals'} watched closely for a short daily
              check-in.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] shrink-0"
          >
            Hide
          </button>
        )}
      </div>

      {announcement && (
        <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
          {announcement}
        </p>
      )}

      <ul className="divide-y divide-[var(--workspace-border)]">
        {pins.map((pin) => {
          const name = animalName(pin.animalId);
          const animal = animals.find((item) => item.id === pin.animalId);
          const overdue = isWatchCheckInDue(pin, todayIso);
          return (
            <li
              key={pin.animalId}
              className="py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-[var(--workspace-ink)] break-words">
                  {name}
                  {animal?.tattoo ? (
                    <span className="ml-1.5 font-mono text-xs text-[var(--workspace-muted)]">
                      ({animal.tattoo})
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-[var(--workspace-muted)] break-words">{pin.reason}</p>
                <p className="text-xs text-[var(--workspace-muted)]">
                  {overdue
                    ? `Check-in overdue · due ${pin.checkInIso}`
                    : `Check-in due ${pin.checkInIso}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBetter(pin)}
                  className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
                >
                  Better
                </button>
                <button
                  type="button"
                  onClick={() => handleStillWatching(pin)}
                  className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)]"
                >
                  Still Watching
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAnimal(pin.animalId)}
                  className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
                >
                  Log Care
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
