/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show-day packing checklist and truck-load card: pick a show, tick off
 * packed items, with active withdrawal holds flagged.
 * PART 2 — FOR AI / DEVELOPERS: Extracted from `ShowsScreen.tsx` so the host stays small.
 * State lives in the host (packingShowId, checkedPacking) and is passed in.
 */
import { buildShowPackingList } from '../../domain/showPackingList';
import { SHOW_FIELD_LABEL_CLASS, SHOW_INPUT_44_CLASS } from './showsShared';
import type { Animal, CareLog, ShowEvent } from '../../domain/models';

export function ShowDayPackingSection({
  shows,
  animals,
  careLogs,
  packingShowId,
  checkedPacking,
  onPackingShowChange,
  onCheckedPackingChange,
}: {
  shows: ShowEvent[];
  animals: Animal[];
  careLogs: CareLog[];
  packingShowId: string;
  checkedPacking: Set<string>;
  onPackingShowChange: (value: string) => void;
  onCheckedPackingChange: (next: Set<string>) => void;
}) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3">
      <h2 className="font-display text-base font-semibold">Show-day packing</h2>
      <label className="flex flex-col gap-1">
        <span className={SHOW_FIELD_LABEL_CLASS}>Show</span>
        <select
          value={packingShowId}
          onChange={(e) => {
            onPackingShowChange(e.target.value);
          }}
          className={SHOW_INPUT_44_CLASS}
        >
          <option value="">Choose a show</option>
          {shows.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {packingShowId && (() => {
        const show = shows.find((s) => s.id === packingShowId);
        if (!show) return null;
        const list = buildShowPackingList(show, animals, careLogs);
        return (
          <ul className="space-y-2" role="list">
            {list.items.map((item) => (
              <li key={item.id}>
                <label
                  htmlFor={`pack-${item.id}`}
                  className="flex items-center gap-2 min-h-11"
                >
                  <input
                    id={`pack-${item.id}`}
                    type="checkbox"
                    checked={checkedPacking.has(item.id)}
                    onChange={(e) => {
                      const next = new Set(checkedPacking);
                      if (e.target.checked) next.add(item.id);
                      else next.delete(item.id);
                      onCheckedPackingChange(next);
                    }}
                    className="min-h-11 min-w-11"
                  />
                  <span>{item.label}</span>
                  {item.category === 'withdrawal' && (
                    <span className="text-[var(--workspace-danger)] font-semibold">
                      (active hold)
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        );
      })()}
      {packingShowId && (
        <p role="status" aria-live="polite" className="text-base text-[var(--workspace-muted)]">
          {checkedPacking.size} of{' '}
          {buildShowPackingList(
            shows.find((s) => s.id === packingShowId)!,
            animals,
            careLogs
          ).items.length}{' '}
          packed
        </p>
      )}
    </section>
  );
}
