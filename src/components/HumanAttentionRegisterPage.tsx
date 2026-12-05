/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The owner's own to-do page, opened from Admin. Everything that waits on a
 * person is grouped into five lists plus a read-only note of what the agents are doing, and each
 * row has a tick box so you can see what you have already done on this device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register Page (`HumanAttentionRegisterPage`).
 *
 * Rendered by `AdminScreen` as a full-page view inside the admin cluster, so it inherits the
 * `admin` module's visibility and never becomes a route of its own (which would cost a module id,
 * a lazy chunk and a chunk-budget re-pin for a hidden owner surface).
 *
 * - Copy and structure come from `@domain/humanAttentionRegister`; this file owns layout only.
 * - Ticks are a convenience, not a record: they live in a guarded `window.localStorage` call under
 *   one versioned key, are pruned against the current item ids on read, and never touch the
 *   workspace store. A cleared browser simply shows every row unticked again.
 * - The page cannot silently describe finished work: `npm run verify:human-register` fails when a
 *   row's evidence file or anchor moved, or when a plan it tracks has no open steps left.
 */

import { ArrowLeft, CheckCircle2, ClipboardCheck, ListChecks, RotateCcw } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  HUMAN_REGISTER_BYPASS,
  HUMAN_REGISTER_BYPASSED_ROW_IDS,
  HUMAN_REGISTER_REVIEWED_ON,
  HUMAN_REGISTER_OWNER_CHECKS,
  HUMAN_REGISTER_SECTIONS,
  HUMAN_REGISTER_TICKABLE_ITEM_IDS,
} from '../domain/humanAttentionRegister';

interface HumanAttentionRegisterPageProps {
  onBackToAdmin: () => void;
}

/** One versioned key: a stale id list is pruned on read, so an app update cannot strand ticks. */
const TICKS_STORAGE_KEY = 'pedigree.humanAttentionRegister.ticks.v1';

/** Numeric id order, so HUM-10 sits after HUM-9 even though the steps are queued per module. */
const OWNER_CHECKS_BY_ID = [...HUMAN_REGISTER_OWNER_CHECKS].sort(
  (a, b) => Number(a.id.replace(/[^0-9]/g, '')) - Number(b.id.replace(/[^0-9]/g, ''))
);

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
    const known = new Set<string>(HUMAN_REGISTER_TICKABLE_ITEM_IDS);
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
  const total = HUMAN_REGISTER_TICKABLE_ITEM_IDS.length;
  const waivedCount = HUMAN_REGISTER_BYPASSED_ROW_IDS.length;
  const openCount = Math.max(total - tickedCount - waivedCount, 0);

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
            proofs that need a real device. The last section lists what the agents are still doing,
            so it cannot be mistaken for your queue.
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

      <section className={`${CARD_CLASS} space-y-1.5`} aria-labelledby="human-attention-bypass">
        <h2
          id="human-attention-bypass"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Waived for this pin, not done
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          {waivedCount} of {total} owner rows are waived for{' '}
          <span className="font-mono">{HUMAN_REGISTER_BYPASS.release}</span> and carried to{' '}
          <span className="font-mono">{HUMAN_REGISTER_BYPASS.carriedTo}</span> (decided{' '}
          {HUMAN_REGISTER_BYPASS.decidedOn}). {HUMAN_REGISTER_BYPASS.reason}
        </p>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          The press stays in the queue: <span className="font-mono">release-dispatch</span> is the
          one row this version still needs from you, and the release workflow stops unless{' '}
          <span className="font-mono">allow_unacked</span> is set at dispatch — that setting is the
          waiver, so it is never the default.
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
              row here; it does not sign anything the release workflow checks.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={BADGE_CLASS}>
            {openCount === 0 ? 'nothing left' : `${openCount} open`}
          </span>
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
                {section.tickable ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]"
                    aria-hidden="true"
                  />
                ) : (
                  <ListChecks
                    className="h-4 w-4 shrink-0 text-[var(--workspace-muted)]"
                    aria-hidden="true"
                  />
                )}
                <h2
                  id={sectionTitleId}
                  className="font-display text-sm font-bold text-[var(--workspace-ink)]"
                >
                  {section.title}
                </h2>
              </div>
              {section.tickable ? (
                <span className={BADGE_CLASS}>
                  {sectionTicked} of {section.items.length}
                </span>
              ) : (
                <span className={BADGE_CLASS}>read only</span>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
              {section.intro}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {section.items.map((item) => {
                const isTicked = tickedSet.has(item.id);
                return (
                  <li
                    key={item.id}
                    className={`${CARD_CLASS} text-left ${isTicked ? 'opacity-70' : ''}`}
                  >
                    {section.tickable ? (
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
                          {HUMAN_REGISTER_BYPASSED_ROW_IDS.includes(item.id) ? (
                            <span className={`${BADGE_CLASS} mt-1`}>
                              waived for {HUMAN_REGISTER_BYPASS.release}, carried to{' '}
                              {HUMAN_REGISTER_BYPASS.carriedTo}
                            </span>
                          ) : null}
                          <span className="mt-1 block text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                            {item.summary}
                          </span>
                        </span>
                      </label>
                    ) : (
                      <div className="min-h-[44px]">
                        <span className="block text-sm font-semibold text-[var(--workspace-ink)]">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                          {item.summary}
                        </span>
                      </div>
                    )}
                    <dl className="mt-2.5 space-y-1.5 border-t border-[var(--workspace-border)]/60 pt-2.5 text-[11px] leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[var(--workspace-ink)]">Do this</dt>
                        <dd className="text-[var(--workspace-muted)]">{item.action}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--workspace-ink)]">Done when</dt>
                        <dd className="text-[var(--workspace-muted)]">{item.doneWhen}</dd>
                      </div>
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

      <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="human-attention-owner-checks">
        <h2
          id="human-attention-owner-checks"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Owner checks you sign by command
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          Generated from the release prompts, so a row cannot go missing without the gate going red.
          Tick one with{' '}
          <span className="font-mono">npm run human-ack -- sign HUM-7 --note &quot;done&quot;</span>,
          and the release workflow prints whatever is still open when you press it.
        </p>
        <ul className="space-y-1.5 text-[11px] leading-relaxed">
          {OWNER_CHECKS_BY_ID.map((check) => (
            <li key={check.id} className="flex gap-2">
              <span className="font-mono shrink-0 text-[var(--workspace-ink)]">{check.id}</span>
              <span className="text-[var(--workspace-muted)]">{check.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${CARD_CLASS} space-y-1.5`}>
        <h2 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
          How this page stays current
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          Every row cites the file that makes it true. The verification gate checks those files and
          anchors, regenerates the owner-check labels from the release prompts and refuses a stale
          copy, and rejects a row whose plan has no open steps left — so finishing a plan turns this
          page red until the row is updated. Running the gate is an agent job; seeing the row is
          yours.
        </p>
      </section>
    </section>
  );
}
