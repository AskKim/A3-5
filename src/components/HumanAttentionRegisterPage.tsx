/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The owner's own to-do page, opened from Admin. Everything that waits on a
 * person is grouped into five lists, each row marked hard or soft, and each row has a tick box so
 * you can see what you have already done on this device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register Page (`HumanAttentionRegisterPage`).
 *
 * Rendered by `AdminScreen` as a full-page view inside the admin cluster, so it inherits the
 * `admin` module's visibility and never becomes a route of its own.
 *
 * - Copy, tiers and sign-offs come from `@domain/humanAttentionRegister`; this file owns layout only.
 * - Ticks are a convenience, not a record: they live in a guarded `window.localStorage` call under
 *   one versioned key, are pruned against the current item ids on read, and never touch the
 *   workspace store. A cleared browser simply shows every row unticked again.
 * - `hard` rows can break a build or lock the owner out; `soft` rows never do. The page states which
 *   is which, so a reader can tell a real blocker from a decision.
 * - The page cannot silently describe finished work: `npm run verify:human-register` fails when a
 *   row's evidence file or anchor moved, or when a plan it tracks has no open steps left.
 */

import { ArrowLeft, CheckCircle2, ClipboardCheck, ListChecks, RotateCcw, ShieldAlert } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  HUMAN_REGISTER_HARD_ITEM_IDS,
  HUMAN_REGISTER_ITEM_IDS,
  HUMAN_REGISTER_ITEMS,
  HUMAN_REGISTER_REVIEWED_ON,
  HUMAN_REGISTER_SECTIONS,
  HUMAN_REGISTER_SOFT_ITEM_IDS,
} from '../domain/humanAttentionRegister';

interface HumanAttentionRegisterPageProps {
  onBackToAdmin: () => void;
}

/** One versioned key: a stale id list is pruned on read, so an app update cannot strand ticks. */
const TICKS_STORAGE_KEY = 'pedigree.humanAttentionRegister.ticks.v1';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-[var(--workspace-muted)]';

/**
 * Reads the stored ticks, dropping ids this version no longer has and surviving a dead storage.
 *
 * Deliberately a guarded `window.localStorage` call rather than the engine's storage probe: this is
 * one UI convenience, and importing the probe put `browserProbes` in the boot closure (boot budget
 * 31 -> 32 chunks), which is a far worse trade than four lines of try/catch here.
 */
function readStoredTicks(): readonly string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(TICKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const known = new Set<string>(HUMAN_REGISTER_ITEM_IDS);
    return parsed.filter((id): id is string => typeof id === 'string' && known.has(id));
  } catch {
    // Absence is the answer: blocked or corrupt localStorage returns empty ticks.
    return [];
  }
}

function writeStoredTicks(ids: readonly string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(TICKS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // A blocked or full storage only costs the convenience of remembering ticks across reloads.
  }
}

export function HumanAttentionRegisterPage({ onBackToAdmin }: HumanAttentionRegisterPageProps) {
  const [ticked, setTicked] = useState<readonly string[]>(() => readStoredTicks());

  const tickedSet = useMemo(() => new Set(ticked), [ticked]);
  const tickedCount = ticked.length;
  const total = HUMAN_REGISTER_ITEM_IDS.length;
  const hardCount = HUMAN_REGISTER_HARD_ITEM_IDS.length;
  const softCount = HUMAN_REGISTER_SOFT_ITEM_IDS.length;
  const signedCount = HUMAN_REGISTER_ITEMS.filter((item) => item.status === 'signed-off').length;

  const toggle = useCallback((id: string) => {
    setTicked((previous) => {
      const next = previous.includes(id)
        ? previous.filter((entry) => entry !== id)
        : [...previous, id];
      writeStoredTicks(next);
      return next;
    });
  }, []);

  const clearTicks = useCallback(() => {
    writeStoredTicks([]);
    setTicked([]);
  }, []);

  return (
    <section className="space-y-5" aria-labelledby="human-attention-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <ClipboardCheck
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="human-attention-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Human attention
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            Everything in this project that waits on a person: the release checks, the decisions
            only the owner can make, the accounts and secrets, the repository settings, and the
            proofs that need a real device. Each row is marked hard or soft.
          </p>
          <p className="text-[11px] text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            The ticks are a convenience for you alone. They are saved in this browser, never in your
            records, and nothing on this page is required to use the app.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAdmin}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <section className={`${CARD_CLASS} space-y-1.5`} aria-labelledby="human-attention-tiers">
        <h2
          id="human-attention-tiers"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Hard and soft rows
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          <span className="font-semibold text-[var(--workspace-ink)]">Hard ({hardCount})</span> rows
          break something or need a setting only you control — a secret, a ruleset, a tag rule, the
          release press or the release branch. Bypassing one can fail a build or lock you out.{' '}
          <span className="font-semibold text-[var(--workspace-ink)]">Soft ({softCount})</span> rows
          are decisions, preferences, device proofs and reviews: they matter, but work continues
          around them and nothing breaks. {signedCount}{' '}
          {signedCount === 1 ? 'row is' : 'rows are'} already signed off.
        </p>
      </section>

      <section className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2.5">
          <ListChecks className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[var(--workspace-ink)]">
              {tickedCount === total
                ? 'Every owner row is ticked on this device'
                : `${tickedCount} of ${total} owner rows ticked on this device`}
            </p>
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Reconciled with the repository on {HUMAN_REGISTER_REVIEWED_ON}. A tick says you did the
              row here; it does not change a sign-off.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={BADGE_CLASS}>{total - tickedCount} open</span>
          <button
            type="button"
            onClick={clearTicks}
            disabled={tickedCount === 0}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Clear ticks</span>
          </button>
        </div>
      </section>

      {HUMAN_REGISTER_SECTIONS.map((section) => {
        const sectionTitleId = `human-attention-${section.id}`;
        const sectionTicked = section.items.filter((item) => tickedSet.has(item.id)).length;
        return (
          <section key={section.id} className="space-y-3" aria-labelledby={sectionTitleId}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]"
                  aria-hidden="true"
                />
                <h2
                  id={sectionTitleId}
                  className="font-display text-sm font-bold text-[var(--workspace-ink)]"
                >
                  {section.title}
                </h2>
              </div>
              <span className={BADGE_CLASS}>
                {sectionTicked} of {section.items.length}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
              {section.intro}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {section.items.map((item) => {
                const isTicked = tickedSet.has(item.id);
                const isHard = item.tier === 'hard';
                return (
                  <li
                    key={item.id}
                    className={`${CARD_CLASS} text-left ${isTicked ? 'opacity-70' : ''}`}
                  >
                    <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isTicked}
                        onChange={() => toggle(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--workspace-sage)]"
                      />
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-semibold text-[var(--workspace-ink)] ${
                            isTicked ? 'line-through decoration-1' : ''
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className={`${BADGE_CLASS} gap-1`}>
                            {isHard ? (
                              <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                            ) : null}
                            {item.tier}
                          </span>
                          {item.status === 'signed-off' ? (
                            <span className={BADGE_CLASS}>signed off</span>
                          ) : null}
                        </span>
                        <span className="mt-1 block text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                          {item.summary}
                        </span>
                      </span>
                    </label>
                    <dl className="mt-2.5 space-y-1.5 border-t border-[var(--workspace-border)]/60 pt-2.5 text-[11px] leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[var(--workspace-ink)]">Do this</dt>
                        <dd className="text-[var(--workspace-muted)]">{item.action}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--workspace-ink)]">Done when</dt>
                        <dd className="text-[var(--workspace-muted)]">{item.doneWhen}</dd>
                      </div>
                      {item.status === 'signed-off' && item.note ? (
                        <div>
                          <dt className="font-semibold text-[var(--workspace-ink)]">
                            Sign-off
                            {item.signedOffAt ? ` (${item.signedOffAt.slice(0, 10)})` : ''}
                          </dt>
                          <dd className="text-[var(--workspace-muted)]">{item.note}</dd>
                        </div>
                      ) : null}
                    </dl>
                    <p className="mt-2 text-[10px] leading-relaxed text-[var(--workspace-muted)]">
                      Kept honest by{' '}
                      <span className="font-mono">
                        {item.evidence.map((evidence) => evidence.path).join(', ')}
                      </span>
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section className={`${CARD_CLASS} space-y-1.5`}>
        <h2 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
          How this page stays current
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          Every row cites the file that makes it true. The verification gate checks those files and
          anchors and rejects a row whose plan has no open steps left — so finishing a plan turns this
          page red until the row is updated. The release workflow prints the open rows and builds
          anyway: this list is a record, never a gate. Running the gate is an agent job; seeing the
          row is yours.
        </p>
      </section>
    </section>
  );
}
