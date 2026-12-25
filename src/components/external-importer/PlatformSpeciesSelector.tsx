/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: pick the source platform and the default species for rows with no species column.
 * PART 2 — FOR AI / DEVELOPERS: the platform `<select>` plus the accessible species combobox and its listbox.
 */
import {
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  isSameSpecies,
} from '../../domain/models';
import {
  stepEnabledComboboxIndex,
} from '@utils/comboboxNav';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

type PlatformSpeciesSelectorProps = Pick<
  ExternalImporterBindings,
  | 'baseId'
  | 'platformImporters'
  | 'setSelectedPlatformId'
  | 'fallbackSpecies'
  | 'setFallbackSpecies'
  | 'speciesMenuOpen'
  | 'setSpeciesMenuOpen'
  | 'setIsFilteringSpecies'
  | 'speciesActiveIndex'
  | 'setSpeciesActiveIndex'
  | 'setCsvColumnMapping'
  | 'speciesComboRef'
  | 'speciesInputRef'
  | 'speciesOptionRefs'
  | 'activePlatformId'
  | 'importer'
  | 'speciesDisplayOptions'
>;
export function PlatformSpeciesSelector(props: PlatformSpeciesSelectorProps) {
  const { baseId, platformImporters, setSelectedPlatformId, fallbackSpecies, setFallbackSpecies, speciesMenuOpen, setSpeciesMenuOpen, setIsFilteringSpecies, speciesActiveIndex, setSpeciesActiveIndex, setCsvColumnMapping, speciesComboRef, speciesInputRef, speciesOptionRefs, activePlatformId, importer, speciesDisplayOptions } = props;

  return (
    <>
      {/* Platform Selector + Instant-Open Default Species Combobox */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`${baseId}-platform`}
            className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
          >
            File type
          </label>
          <select
            id={`${baseId}-platform`}
            value={activePlatformId}
            onChange={(e) => {
              setSelectedPlatformId(e.target.value);
              setCsvColumnMapping({});
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-semibold"
          >
            {platformImporters.map((imp) => (
              <option key={imp.id} value={imp.id}>
                {imp.name}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Accessible Combobox: Drops down immediately on click/tap AND allows typing custom species */}
        <div
          ref={speciesComboRef}
          onBlur={(e) => {
            if (!speciesComboRef.current?.contains(e.relatedTarget as Node | null)) {
              setSpeciesMenuOpen(false);
              setIsFilteringSpecies(false);
              setSpeciesActiveIndex(-1);
            }
          }}
          className="relative"
        >
          <label
            htmlFor="importer-default-species-input"
            className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
          >
            Default Species (Pick from list or type custom)
          </label>
          <div className="relative flex items-center gap-2">
            <input
              id="importer-default-species-input"
              ref={speciesInputRef}
              type="text"
              role="combobox"
              aria-expanded={speciesMenuOpen}
              aria-controls={speciesMenuOpen ? 'importer-species-listbox' : undefined}
              aria-activedescendant={
                speciesMenuOpen && speciesActiveIndex >= 0 && speciesDisplayOptions[speciesActiveIndex]
                  ? `importer-species-opt-${speciesActiveIndex}`
                  : undefined
              }
              aria-autocomplete="list"
              value={fallbackSpecies}
              onFocus={() => {
                setIsFilteringSpecies(false);
                setSpeciesMenuOpen(true);
              }}
              onClick={() => {
                setSpeciesMenuOpen(true);
              }}
              onChange={(e) => {
                setFallbackSpecies(e.target.value);
                setIsFilteringSpecies(true);
                setSpeciesMenuOpen(true);
                setSpeciesActiveIndex(-1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && speciesMenuOpen) {
                  e.preventDefault();
                  e.stopPropagation();
                  setSpeciesMenuOpen(false);
                  setIsFilteringSpecies(false);
                  setSpeciesActiveIndex(-1);
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const next = stepEnabledComboboxIndex(
                    speciesMenuOpen ? speciesActiveIndex : -1,
                    speciesDisplayOptions.length,
                    e.key
                  );
                  if (!speciesMenuOpen) {
                    setIsFilteringSpecies(false);
                    setSpeciesMenuOpen(true);
                  }
                  setSpeciesActiveIndex(next);
                } else if (
                  (e.key === 'Home' || e.key === 'End') &&
                  speciesMenuOpen &&
                  speciesDisplayOptions.length > 0
                ) {
                  e.preventDefault();
                  setSpeciesActiveIndex(
                    stepEnabledComboboxIndex(speciesActiveIndex, speciesDisplayOptions.length, e.key)
                  );
                } else if (e.key === 'Enter' && speciesMenuOpen) {
                  const highlighted =
                    speciesActiveIndex >= 0 ? speciesDisplayOptions[speciesActiveIndex] : undefined;
                  if (highlighted) {
                    e.preventDefault();
                    setFallbackSpecies(highlighted.name);
                    setSpeciesMenuOpen(false);
                    setIsFilteringSpecies(false);
                    setSpeciesActiveIndex(-1);
                  }
                }
              }}
              placeholder="Species..."
              title="Select or type any species (e.g. Goat, Yak, Duck)..."
              className="w-full min-w-0 min-h-[44px] pl-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-medium"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={speciesMenuOpen ? 'Close species list' : 'Open species list'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setIsFilteringSpecies(false);
                setSpeciesMenuOpen((open) => {
                  const next = !open;
                  if (next) {
                    speciesInputRef.current?.focus();
                  } else {
                    setSpeciesActiveIndex(-1);
                  }
                  return next;
                });
              }}
              className="shrink-0 w-11 h-11 min-h-[44px] min-w-[44px] rounded-md flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors"
            >
              {speciesMenuOpen ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {speciesMenuOpen && (
            <div
              id="importer-species-listbox"
              role="listbox"
              aria-label="Default species options"
              className="absolute z-(--z-chrome) left-0 right-0 mt-1 max-h-64 overflow-y-auto p-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shadow-xl divide-y divide-[var(--workspace-border)] scrollbar-themed"
            >
              {speciesDisplayOptions.map((opt, idx) => {
                const optionId = `importer-species-opt-${idx}`;
                const isHighlighted = idx === speciesActiveIndex;

                if (opt.kind === 'custom') {
                  return (
                    <button
                      key={`__custom__:${opt.name}`}
                      id={optionId}
                      ref={(el) => {
                        speciesOptionRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={true}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setSpeciesActiveIndex(idx)}
                      onClick={() => {
                        setFallbackSpecies(opt.name);
                        setSpeciesMenuOpen(false);
                        setIsFilteringSpecies(false);
                        setSpeciesActiveIndex(-1);
                      }}
                      className={`w-full min-h-[44px] text-left px-3 py-2.5 bg-[var(--workspace-sage-tint)] hover:bg-[var(--workspace-subtle)] flex items-center justify-between gap-2 text-base ${
                        isHighlighted ? 'ring-2 ring-inset ring-[var(--workspace-sage)]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--workspace-ink)] truncate">
                          + Use Custom Species: &ldquo;{opt.name}&rdquo;
                        </div>
                        <div className="text-base text-[var(--workspace-muted)]">
                          Not in predefined list — schedule will be created automatically
                        </div>
                      </div>
                      <Check className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    </button>
                  );
                }

                const isSelected = isSameSpecies(fallbackSpecies, opt.name);
                return (
                  <button
                    key={opt.name}
                    id={optionId}
                    ref={(el) => {
                      speciesOptionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setSpeciesActiveIndex(idx)}
                    onClick={() => {
                      setFallbackSpecies(opt.name);
                      setSpeciesMenuOpen(false);
                      setIsFilteringSpecies(false);
                      setSpeciesActiveIndex(-1);
                    }}
                    className={`w-full min-h-[44px] text-left px-3 py-2 flex items-center justify-between gap-2 text-base transition-colors ${
                      isSelected
                        ? 'bg-[var(--workspace-subtle)] font-semibold'
                        : 'hover:bg-[var(--workspace-subtle)]/70'
                    } ${
                      isHighlighted ? 'ring-2 ring-inset ring-[var(--workspace-sage)] bg-[var(--workspace-subtle)]' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate">{opt.name}</span>
                        {opt.isCustomConfigured && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[10px] text-[var(--workspace-muted)]">
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="text-base text-[var(--workspace-muted)] truncate">
                        {opt.subtitle}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}

              <div className="px-3 py-2 bg-[var(--workspace-canvas)] text-base text-[var(--workspace-muted)]">
                Tip: Type any custom livestock name above (e.g. Kunekune, Yak, Duck, Donkey) if not
                listed.
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="text-base text-[var(--workspace-muted)] bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl px-3.5 py-2.5 space-y-1">
        <p>{importer.instructions}</p>
        <p className="text-base">
          <strong className="text-[var(--workspace-ink)]">What happens on import:</strong>{' '}
          New species get their own schedule. If an animal is already in this workspace, compare both
          records side by side and choose which fields to keep. Photos in the file are made smaller to
          save space.
        </p>
      </div>
    </>
  );
}
