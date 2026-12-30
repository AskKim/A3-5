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

import { CLASSES } from './settingsClasses';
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
} from '@askkim/health-reference/healthReference';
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

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

function SourceField({
  id,
  label,
  maxLength,
  placeholder,
  value,
  onChange,
  className = 'space-y-1',
}: {
  id: string;
  label: string;
  maxLength: number;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={`${CLASSES.w} ${CLASSES.B}`}
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full min-h-[36px] px-2.5 py-1 rounded-lg ${CLASSES.d} ${CLASSES.z}`}
      />
      <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
        {fieldLengthHint(value, maxLength)}
      </p>
    </div>
  );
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
  const submitOnce = (
    e: FormEvent,
    key: string,
    lastRef: { current: { key: string; at: number } | null },
    setBlocked: Dispatch<SetStateAction<string | null>>,
    add: (e: FormEvent) => void
  ) => {
    e.preventDefault();
    const now = Date.now();
    const last = lastRef.current;
    if (last && last.key === key && now - last.at < 400) return;
    lastRef.current = { key, at: now };
    setBlocked(key);
    window.setTimeout(() => setBlocked((cur) => (cur === key ? null : cur)), 400);
    add(e);
  };
  const submitPreferred = (e: FormEvent) =>
    submitOnce(e, preferredKey, lastPreferredRef, setBlockedPreferredKey, handleAddPreferredSource);
  const submitRestricted = (e: FormEvent) =>
    submitOnce(e, restrictedKey, lastRestrictedRef, setBlockedRestrictedKey, handleAddRestrictedSource);
  return (
    <section className={`space-y-3 ${CLASSES.f} pt-4`}>
      <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
        <div className="space-y-0.5">
          <h3 className={`text-sm font-semibold flex ${CLASSES.v}`}>
            <BookOpen className={CLASSES.N} aria-hidden="true" />
            <span>Curated Health Reference Wikis</span>
          </h3>
          <p className={CLASSES.b}>
            Authoritative veterinary references · Required language:{' '}
            <span className="font-mono">{allowedLanguages.join(', ')}</span> (App:{' '}
            <span className="font-mono">{APP_LOCALE}</span>) · Opens in external browser
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter health reference wikis by species"
          className={`${CLASSES.g} p-1 rounded-lg bg-[var(--workspace-canvas)] ${CLASSES.a}`}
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
        <div className={`px-3 py-2 ${CLASSES.n} border ${CLASSES.z} text-[var(--workspace-muted)] flex items-center gap-2`}>
          <WifiOff className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
          <span>
            You appear offline. External wiki links require an internet connection; use your
            local Veterinary PDF folder below for offline manuals.
          </span>
        </div>
      )}

      <div className={`divide-y divide-[var(--workspace-border)] ${CLASSES.a} ${CLASSES.n}`}>
        {visibleWikis.length === 0 && (
          <p className={`px-3.5 py-3 ${CLASSES.E}`}>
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
                <div className={`text-xs ${CLASSES.c}`}>
                  {ref.title}
                </div>
                <div className={`${CLASSES.b} ${CLASSES.i} gap-x-1.5 gap-y-0.5`}>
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
                <p className={CLASSES.b}>{ref.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenWiki(ref)}
                className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border ${CLASSES.k} hover:border-[var(--workspace-sage)] ${CLASSES.x} font-semibold ${CLASSES.g} justify-center gap-1.5 whitespace-nowrap shrink-0`}
              >
                <span>Open Guide</span>
                <ExternalLink className={CLASSES.p} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Preferred Wiki Article Sources */}
      <div className={`rounded-xl border ${CLASSES.e} overflow-hidden`}>
        <button
          type="button"
          aria-expanded={showPreferredSources}
          onClick={() => setShowPreferredSources((prev) => !prev)}
          className={`w-full px-3.5 py-2.5 flex ${CLASSES.m} gap-2 text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
        >
          <span className={`${CLASSES.h} flex ${CLASSES.v} min-w-0`}>
            <ShieldCheck
              className={`${CLASSES.p} shrink-0`}
              aria-hidden="true"
            />
            <span className="truncate">
              Preferred Wiki Sources ({preferredSources.length})
            </span>
          </span>
          <span className={`${CLASSES.b} ${CLASSES.g} gap-1 shrink-0`}>
            <span>{showPreferredSources ? 'Hide' : 'Manage'}</span>
            {showPreferredSources ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {showPreferredSources && (
          <div className={`${CLASSES.f} px-3.5 py-3 space-y-3 bg-[var(--workspace-surface)]`}>
            <p className={CLASSES.b}>
              Preferred sources are prioritized first for each species. Only sources matching
              required wiki languages (<span className="font-mono">{allowedLanguages.join(', ')}</span>)
              and not on the restricted list are shown.
            </p>

            <div className={`divide-y divide-[var(--workspace-border)] ${CLASSES.a} rounded-lg bg-[var(--workspace-canvas)]`}>
              {preferredSources.length === 0 && (
                <p className={`px-3 py-2 ${CLASSES.b}`}>
                  No preferred wiki sources added yet. Add one below.
                </p>
              )}
              {preferredSources.map((src) => (
                <div
                  key={src.id}
                  className="px-3 py-2 flex items-start justify-between gap-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className={`${CLASSES.c} ${CLASSES.i} gap-x-2 gap-y-0.5`}>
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
                    <p className={CLASSES.b}>{src.description}</p>
                  </div>

                  {!src.builtIn && (
                    <button
                      type="button"
                      onClick={() => handleRemovePreferredSource(src)}
                      aria-label={`Remove ${src.name} from preferred wiki sources`}
                      className={`min-h-[32px] px-2.5 py-1 rounded-md border ${CLASSES.o} text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap shrink-0`}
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
                    <SourceField
                      id={preferredNameInputId}
                      label="Preferred Source Name"
                      maxLength={140}
                      placeholder="e.g. University of Guelph"
                      value={preferredNameDraft}
                      onChange={setPreferredNameDraft}
                    />
                    <SourceField
                      id={preferredDomainInputId}
                      label="Domain or Suffix (optional)"
                      maxLength={160}
                      placeholder="e.g. uoguelph.ca or .edu"
                      value={preferredDomainDraft}
                      onChange={setPreferredDomainDraft}
                    />
              <div className="flex items-end gap-2">
                    <SourceField
                      id={preferredDescInputId}
                      label="Note (optional)"
                      maxLength={220}
                      placeholder="Why preferred"
                      value={preferredDescDraft}
                      onChange={setPreferredDescDraft}
                        className="flex-1 min-w-0 space-y-1"
                    />
                <button
                  type="submit"
                  disabled={blockedPreferredKey === preferredKey}
                  aria-busy={blockedPreferredKey === preferredKey}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg border ${CLASSES.e} hover:border-[var(--workspace-sage)] ${CLASSES.x} font-semibold ${CLASSES.g} gap-1 whitespace-nowrap shrink-0 disabled:opacity-60`}
                >
                  <Plus className={CLASSES.p} aria-hidden="true" />
                  <span>Prefer</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Restricted Wiki Article Sources */}
      <div className={`rounded-xl border ${CLASSES.e} overflow-hidden`}>
        <button
          type="button"
          aria-expanded={showRestrictedSources}
          onClick={() => setShowRestrictedSources((prev) => !prev)}
          className={`w-full px-3.5 py-2.5 flex ${CLASSES.m} gap-2 text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
        >
          <span className={`${CLASSES.h} flex ${CLASSES.v} min-w-0`}>
            <ShieldBan
              className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              Restricted Wiki Sources ({restrictedSources.length})
            </span>
          </span>
          <span className={`${CLASSES.b} ${CLASSES.g} gap-1 shrink-0`}>
            <span>{showRestrictedSources ? 'Hide' : 'Manage'}</span>
            {showRestrictedSources ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {showRestrictedSources && (
          <div className={`${CLASSES.f} px-3.5 py-3 space-y-3 bg-[var(--workspace-surface)]`}>
            <p className={CLASSES.b}>
              Sources listed below are excluded from curated health wiki article connections
              and blocked from external link launch.
            </p>

            <div className={`divide-y divide-[var(--workspace-border)] ${CLASSES.a} rounded-lg bg-[var(--workspace-canvas)]`}>
              {restrictedSources.length === 0 && (
                <p className={`px-3 py-2 ${CLASSES.b}`}>
                  No restricted wiki sources added yet. Add one below.
                </p>
              )}
              {restrictedSources.map((src) => (
                <div
                  key={src.id}
                  className="px-3 py-2 flex items-start justify-between gap-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className={`${CLASSES.c} ${CLASSES.i} gap-x-2 gap-y-0.5`}>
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
                    <p className={CLASSES.b}>{src.reason}</p>
                  </div>

                  {!src.builtIn && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRestrictedSource(src)}
                      aria-label={`Remove ${src.name} from restricted wiki sources`}
                      className={`min-h-[32px] px-2.5 py-1 rounded-md border ${CLASSES.o} text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap shrink-0`}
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
                    <SourceField
                      id={restrictedNameInputId}
                      label="Source Name"
                      maxLength={120}
                      placeholder="e.g. Example Pet Blog"
                      value={restrictedNameDraft}
                      onChange={setRestrictedNameDraft}
                    />
                    <SourceField
                      id={restrictedDomainInputId}
                      label="Domain (optional)"
                      maxLength={160}
                      placeholder="e.g. example.org"
                      value={restrictedDomainDraft}
                      onChange={setRestrictedDomainDraft}
                    />
              <div className="flex items-end gap-2">
                    <SourceField
                      id={restrictedReasonInputId}
                      label="Reason (optional)"
                      maxLength={220}
                      placeholder="Why restricted"
                      value={restrictedReasonDraft}
                      onChange={setRestrictedReasonDraft}
                        className="flex-1 min-w-0 space-y-1"
                    />
                <button
                  type="submit"
                  disabled={blockedRestrictedKey === restrictedKey}
                  aria-busy={blockedRestrictedKey === restrictedKey}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg border ${CLASSES.e} hover:border-[var(--workspace-sage)] ${CLASSES.x} font-semibold ${CLASSES.g} gap-1 whitespace-nowrap shrink-0 disabled:opacity-60`}
                >
                  <Plus className={CLASSES.p} aria-hidden="true" />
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
