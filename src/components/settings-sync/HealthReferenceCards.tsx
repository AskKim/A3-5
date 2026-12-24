/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The curated health reference wiki links, preferred sources, and restricted sources cards inside the Health Reference panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `HealthReferencePanel.tsx` (U6). Presentational: receives all state,
 * IDs, and handlers from `HealthReferencePanel` with zero `src/storage/*` imports.
 */

import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Plus,
  ShieldBan,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { Dispatch, FormEvent, SetStateAction, useRef, useState } from 'react';
import {
  findMatchingPreferredWikiSource,
  HealthWikiReference,
  PreferredWikiSource,
  RestrictedWikiSource,
} from '../../domain/healthReference';
import { APP_LOCALE } from '../../domain/models';

interface HealthWikiCardsSectionProps {
  readonly speciesName: string;
  readonly allowedLanguages: readonly string[];
  readonly wikiScope: 'species' | 'all';
  readonly setWikiScope: Dispatch<SetStateAction<'species' | 'all'>>;
  readonly wikiGroups: {
    readonly speciesMatches: readonly HealthWikiReference[];
    readonly generalReferences: readonly HealthWikiReference[];
  };
  readonly totalWikiCount: number;
  readonly isOnline: boolean;
  readonly visibleWikis: readonly HealthWikiReference[];
  readonly preferredSources: readonly PreferredWikiSource[];
  readonly restrictedSources: readonly RestrictedWikiSource[];
  readonly handleOpenWiki: (ref: HealthWikiReference) => void;
  readonly showPreferredSources: boolean;
  readonly setShowPreferredSources: Dispatch<SetStateAction<boolean>>;
  readonly handleRemovePreferredSource: (src: PreferredWikiSource) => void;
  readonly handleAddPreferredSource: (e: FormEvent) => void;
  readonly preferredNameInputId: string;
  readonly preferredDomainInputId: string;
  readonly preferredDescInputId: string;
  readonly preferredNameDraft: string;
  readonly setPreferredNameDraft: Dispatch<SetStateAction<string>>;
  readonly preferredDomainDraft: string;
  readonly setPreferredDomainDraft: Dispatch<SetStateAction<string>>;
  readonly preferredDescDraft: string;
  readonly setPreferredDescDraft: Dispatch<SetStateAction<string>>;
  readonly showRestrictedSources: boolean;
  readonly setShowRestrictedSources: Dispatch<SetStateAction<boolean>>;
  readonly handleRemoveRestrictedSource: (src: RestrictedWikiSource) => void;
  readonly handleAddRestrictedSource: (e: FormEvent) => void;
  readonly restrictedNameInputId: string;
  readonly restrictedDomainInputId: string;
  readonly restrictedReasonInputId: string;
  readonly restrictedNameDraft: string;
  readonly setRestrictedNameDraft: Dispatch<SetStateAction<string>>;
  readonly restrictedDomainDraft: string;
  readonly setRestrictedDomainDraft: Dispatch<SetStateAction<string>>;
  readonly restrictedReasonDraft: string;
  readonly setRestrictedReasonDraft: Dispatch<SetStateAction<string>>;
}

export function HealthWikiCardsSection({
  speciesName,
  allowedLanguages,
  wikiScope,
  setWikiScope,
  wikiGroups,
  totalWikiCount,
  isOnline,
  visibleWikis,
  preferredSources,
  restrictedSources,
  handleOpenWiki,
  showPreferredSources,
  setShowPreferredSources,
  handleRemovePreferredSource,
  handleAddPreferredSource,
  preferredNameInputId,
  preferredDomainInputId,
  preferredDescInputId,
  preferredNameDraft,
  setPreferredNameDraft,
  preferredDomainDraft,
  setPreferredDomainDraft,
  preferredDescDraft,
  setPreferredDescDraft,
  showRestrictedSources,
  setShowRestrictedSources,
  handleRemoveRestrictedSource,
  handleAddRestrictedSource,
  restrictedNameInputId,
  restrictedDomainInputId,
  restrictedReasonInputId,
  restrictedNameDraft,
  setRestrictedNameDraft,
  restrictedDomainDraft,
  setRestrictedDomainDraft,
  restrictedReasonDraft,
  setRestrictedReasonDraft,
}: HealthWikiCardsSectionProps) {
  const preferredKey = `${preferredNameDraft}|${preferredDomainDraft}|${preferredDescDraft}`;
  const restrictedKey = `${restrictedNameDraft}|${restrictedDomainDraft}|${restrictedReasonDraft}`;
  const lastPreferredRef = useRef<{ key: string; at: number } | null>(null);
  const lastRestrictedRef = useRef<{ key: string; at: number } | null>(null);
  const [blockedPreferredKey, setBlockedPreferredKey] = useState<string | null>(null);
  const [blockedRestrictedKey, setBlockedRestrictedKey] = useState<string | null>(null);
  const submitPreferred = (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const last = lastPreferredRef.current;
    if (last && last.key === preferredKey && now - last.at < 400) return;
    lastPreferredRef.current = { key: preferredKey, at: now };
    setBlockedPreferredKey(preferredKey);
    window.setTimeout(
      () => setBlockedPreferredKey((cur) => (cur === preferredKey ? null : cur)),
      400
    );
    handleAddPreferredSource(e);
  };
  const submitRestricted = (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const last = lastRestrictedRef.current;
    if (last && last.key === restrictedKey && now - last.at < 400) return;
    lastRestrictedRef.current = { key: restrictedKey, at: now };
    setBlockedRestrictedKey(restrictedKey);
    window.setTimeout(
      () => setBlockedRestrictedKey((cur) => (cur === restrictedKey ? null : cur)),
      400
    );
    handleAddRestrictedSource(e);
  };
  return (
    <section className="space-y-3 border-t border-[var(--workspace-border)] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Curated Health Reference Wikis</span>
          </h3>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Authoritative veterinary references · Required language:{' '}
            <span className="font-mono">{allowedLanguages.join(', ')}</span> (App:{' '}
            <span className="font-mono">{APP_LOCALE}</span>) · Opens in external browser
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter health reference wikis by species"
          className="inline-flex items-center p-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        >
          <button
            type="button"
            aria-pressed={wikiScope === 'species'}
            onClick={() => setWikiScope('species')}
            className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              wikiScope === 'species'
                ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] shadow-sm font-semibold'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            {speciesName} &amp; General (
            {wikiGroups.speciesMatches.length + wikiGroups.generalReferences.length})
          </button>
          <button
            type="button"
            aria-pressed={wikiScope === 'all'}
            onClick={() => setWikiScope('all')}
            className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              wikiScope === 'all'
                ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] shadow-sm font-semibold'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            All Species ({totalWikiCount})
          </button>
        </div>
      </div>

      {!isOnline && (
        <div className="px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
          <span>
            You appear offline. External wiki links require an internet connection; use your
            local Veterinary PDF folder below for offline manuals.
          </span>
        </div>
      )}

      <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)]">
        {visibleWikis.length === 0 && (
          <p className="px-3.5 py-3 text-xs text-[var(--workspace-muted)]">
            No health reference wiki matches this filter yet. Try All Species or add a species match.
          </p>
        )}
        {visibleWikis.map((ref) => {
          const preferredMatch = findMatchingPreferredWikiSource(
            ref,
            preferredSources,
            restrictedSources
          );
          return (
            <div
              key={ref.id}
              className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                  {ref.title}
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span>{ref.source}</span>
                  {preferredMatch && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[var(--workspace-sage)]">
                        Preferred ({preferredMatch.categoryLabel})
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{ref.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ref.speciesTags.join(', ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{ref.language}</span>
                </div>
                <p className="text-[11px] text-[var(--workspace-muted)]">{ref.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenWiki(ref)}
                className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Open Guide</span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Preferred Wiki Article Sources */}
      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] overflow-hidden">
        <button
          type="button"
          aria-expanded={showPreferredSources}
          onClick={() => setShowPreferredSources((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--workspace-subtle)] transition-colors"
        >
          <span className="text-xs font-semibold flex items-center gap-1.5 min-w-0">
            <ShieldCheck
              className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              Preferred Wiki Sources ({preferredSources.length})
            </span>
          </span>
          <span className="text-[11px] text-[var(--workspace-muted)] inline-flex items-center gap-1 shrink-0">
            <span>{showPreferredSources ? 'Hide' : 'Manage'}</span>
            {showPreferredSources ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {showPreferredSources && (
          <div className="border-t border-[var(--workspace-border)] px-3.5 py-3 space-y-3 bg-[var(--workspace-surface)]">
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Preferred sources are prioritized first for each species. Only sources matching
              required wiki languages (<span className="font-mono">{allowedLanguages.join(', ')}</span>)
              and not on the restricted list are shown.
            </p>

            <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-lg bg-[var(--workspace-canvas)]">
              {preferredSources.length === 0 && (
                <p className="px-3 py-2 text-[11px] text-[var(--workspace-muted)]">
                  No preferred wiki sources added yet. Add one below.
                </p>
              )}
              {preferredSources.map((src) => (
                <div
                  key={src.id}
                  className="px-3 py-2 flex items-start justify-between gap-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-[var(--workspace-ink)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{src.name}</span>
                      {src.builtIn && (
                        <span className="text-[10px] font-mono uppercase tracking-wide text-[var(--workspace-sage)]">
                          Built-in
                        </span>
                      )}
                    </div>
                    {(src.domains.length > 0 || src.domainSuffixes.length > 0) && (
                      <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate">
                        {[...src.domains.slice(0, 4), ...src.domainSuffixes.slice(0, 4)].join(
                          ', '
                        )}
                        {src.domains.length + src.domainSuffixes.length > 8 ? ' ...' : ''}
                      </div>
                    )}
                    <p className="text-[11px] text-[var(--workspace-muted)]">{src.description}</p>
                  </div>

                  {!src.builtIn && (
                    <button
                      type="button"
                      onClick={() => handleRemovePreferredSource(src)}
                      aria-label={`Remove ${src.name} from preferred wiki sources`}
                      className="min-h-[32px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap shrink-0"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={submitPreferred}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end pt-1"
            >
              <div className="space-y-1">
                <label
                  htmlFor={preferredNameInputId}
                  className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                >
                  Preferred Source Name
                </label>
                <input
                  id={preferredNameInputId}
                  type="text"
                  maxLength={140}
                  placeholder="e.g. University of Guelph"
                  value={preferredNameDraft}
                  onChange={(e) => setPreferredNameDraft(e.target.value)}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={preferredDomainInputId}
                  className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                >
                  Domain or Suffix (optional)
                </label>
                <input
                  id={preferredDomainInputId}
                  type="text"
                  maxLength={160}
                  placeholder="e.g. uoguelph.ca or .edu"
                  value={preferredDomainDraft}
                  onChange={(e) => setPreferredDomainDraft(e.target.value)}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0 space-y-1">
                  <label
                    htmlFor={preferredDescInputId}
                    className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                  >
                    Note (optional)
                  </label>
                  <input
                    id={preferredDescInputId}
                    type="text"
                    maxLength={220}
                    placeholder="Why preferred"
                    value={preferredDescDraft}
                    onChange={(e) => setPreferredDescDraft(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={blockedPreferredKey === preferredKey}
                  aria-busy={blockedPreferredKey === preferredKey}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  <span>Prefer</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Restricted Wiki Article Sources */}
      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] overflow-hidden">
        <button
          type="button"
          aria-expanded={showRestrictedSources}
          onClick={() => setShowRestrictedSources((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--workspace-subtle)] transition-colors"
        >
          <span className="text-xs font-semibold flex items-center gap-1.5 min-w-0">
            <ShieldBan
              className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              Restricted Wiki Sources ({restrictedSources.length})
            </span>
          </span>
          <span className="text-[11px] text-[var(--workspace-muted)] inline-flex items-center gap-1 shrink-0">
            <span>{showRestrictedSources ? 'Hide' : 'Manage'}</span>
            {showRestrictedSources ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {showRestrictedSources && (
          <div className="border-t border-[var(--workspace-border)] px-3.5 py-3 space-y-3 bg-[var(--workspace-surface)]">
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Sources listed below are excluded from curated health wiki article connections
              and blocked from external link launch.
            </p>

            <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-lg bg-[var(--workspace-canvas)]">
              {restrictedSources.length === 0 && (
                <p className="px-3 py-2 text-[11px] text-[var(--workspace-muted)]">
                  No restricted wiki sources added yet. Add one below.
                </p>
              )}
              {restrictedSources.map((src) => (
                <div
                  key={src.id}
                  className="px-3 py-2 flex items-start justify-between gap-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-[var(--workspace-ink)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{src.name}</span>
                      {src.domains.length > 0 && (
                        <span className="text-[11px] font-mono text-[var(--workspace-muted)] font-normal">
                          {src.domains.join(', ')}
                        </span>
                      )}
                      {src.builtIn && (
                        <span className="text-[10px] font-mono uppercase tracking-wide text-[var(--workspace-muted)]">
                          Built-in
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)]">{src.reason}</p>
                  </div>

                  {!src.builtIn && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRestrictedSource(src)}
                      aria-label={`Remove ${src.name} from restricted wiki sources`}
                      className="min-h-[32px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap shrink-0"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={submitRestricted}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end pt-1"
            >
              <div className="space-y-1">
                <label
                  htmlFor={restrictedNameInputId}
                  className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                >
                  Source Name
                </label>
                <input
                  id={restrictedNameInputId}
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Example Pet Blog"
                  value={restrictedNameDraft}
                  onChange={(e) => setRestrictedNameDraft(e.target.value)}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={restrictedDomainInputId}
                  className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                >
                  Domain (optional)
                </label>
                <input
                  id={restrictedDomainInputId}
                  type="text"
                  maxLength={160}
                  placeholder="e.g. example.org"
                  value={restrictedDomainDraft}
                  onChange={(e) => setRestrictedDomainDraft(e.target.value)}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0 space-y-1">
                  <label
                    htmlFor={restrictedReasonInputId}
                    className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
                  >
                    Reason (optional)
                  </label>
                  <input
                    id={restrictedReasonInputId}
                    type="text"
                    maxLength={220}
                    placeholder="Why restricted"
                    value={restrictedReasonDraft}
                    onChange={(e) => setRestrictedReasonDraft(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={blockedRestrictedKey === restrictedKey}
                  aria-busy={blockedRestrictedKey === restrictedKey}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  <span>Restrict</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
