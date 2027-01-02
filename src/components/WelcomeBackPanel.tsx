/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calm welcome-back step on Getting Started. It asks what happened, names
 * the backups this browser still holds, and opens the backup-file loader. Every step has a way back
 * to setup, and nothing is wiped.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `GettingStartedScreen` mounts `WelcomeBackPanel` inside its own lazy route chunk, so the first-run
 * entry chunk stays small. It reads the browser-held backup lists only when the keeper asks what happened, catches a failed
 * read as an empty list, and never invents a backup. The backup-file door is the existing Import /
 * Export loader, reached through `GettingStartedScreen`'s import completion path.
 */

import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  loadBrowserBackups,
  type BrowserBackupSummary,
} from '../app/ports/welcomeBackBackups';

const SHARED_CLASS_1 = 'flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2';
const SHARED_CLASS_2 = 'text-xs leading-relaxed text-[var(--workspace-muted)]';
const SHARED_CLASS_3 = 'text-xs text-[var(--workspace-muted)]';

export type { BrowserBackupSummary } from '../app/ports/welcomeBackBackups';

interface WelcomeBackPanelProps {
  /** Return to the first Getting Started screen with the wizard state untouched. */
  onBackToSetup: () => void;
  /** Finish setup in import mode and open the existing backup-file loader. */
  onOpenBackupLoader: () => void;
  /** Test seam: the real loader reads OPFS, rolling IndexedDB and cold-store lists. */
  loadBackups?: () => Promise<BrowserBackupSummary[]>;
  /** A save failure from the import completion path, shown instead of hiding it. */
  errorMessage?: string | null;
  /** True while the import completion write is in flight. */
  busy?: boolean;
}

type View = 'question' | 'accident' | 'file' | 'phone';

function WayBack({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[44px] text-xs font-semibold underline underline-offset-2 text-[var(--workspace-sage)]"
    >
      {"I'm new — set me up"}
    </button>
  );
}

function BackToSetup({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold inline-flex items-center gap-1.5"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back
    </button>
  );
}

function AnswerButton({
  children,
  onClick,
}: {
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-left text-sm font-medium hover:bg-[var(--workspace-subtle)]"
    >
      {children}
    </button>
  );
}

function OpenBackupButton({
  onClick,
  busy,
}: {
  onClick: () => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
    >
      {busy ? 'Saving…' : 'Finish and open Import'}
    </button>
  );
}

export function WelcomeBackPanel({
  onBackToSetup,
  onOpenBackupLoader,
  loadBackups = loadBrowserBackups,
  errorMessage,
  busy,
}: WelcomeBackPanelProps) {
  const [view, setView] = useState<View>('question');
  const [backups, setBackups] = useState<BrowserBackupSummary[] | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    if (view !== 'accident' || backups !== null) return;
    let cancelled = false;
    void loadBackups()
      .then((list) => {
        if (!cancelled) setBackups(list);
      })
      .catch(() => {
        if (!cancelled) setBackups([]);
      });
    return () => {
      cancelled = true;
    };
  }, [view, backups, loadBackups]);

  const heading =
    view === 'question'
      ? 'Welcome back'
      : view === 'accident'
        ? "Your browser's backups"
        : view === 'file'
          ? 'Load a backup file'
          : 'Move to a new phone';

  return (
    <section
      id="welcome-back-panel"
      data-welcome-back-panel=""
      aria-labelledby="welcome-back-heading"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-6 space-y-4"
    >
      <h2
        id="welcome-back-heading"
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-lg font-semibold focus:outline-none"
      >
        {heading}
      </h2>

      {view === 'question' && (
        <>
          <p className={SHARED_CLASS_2}>
            If the browser cleared this site's data, your way back is a backup you saved
            elsewhere. This browser may also still hold a copy.
          </p>
          <p className="text-xs font-semibold">What happened?</p>
          <div className="grid gap-2" role="group" aria-label="What happened?">
            <AnswerButton onClick={() => setView('accident')}>
              I cleared or reset my data by accident
            </AnswerButton>
            <AnswerButton onClick={() => setView('file')}>I have a backup file</AnswerButton>
            <AnswerButton onClick={() => setView('phone')}>I moved to a new phone</AnswerButton>
          </div>
        </>
      )}

      {view === 'accident' && (
        <>
          {backups === null ? (
            <p role="status" className={SHARED_CLASS_3}>
              Looking for backups in this browser…
            </p>
          ) : backups.length > 0 ? (
            <>
              <p className={SHARED_CLASS_3}>
                This browser still holds these backups. This list shows what is here. To restore one, use the backup file button below.
              </p>
              <ul className="divide-y divide-[var(--workspace-border)]/70 rounded-xl border border-[var(--workspace-border)] overflow-hidden">
                {backups.map((backup) => (
                  <li key={backup.key} className="px-3 py-2.5">
                    <p className="text-sm font-semibold break-words">{backup.label}</p>
                    <p className="text-[11px] text-[var(--workspace-muted)]">{backup.detail}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={SHARED_CLASS_3}>
              This browser has no backup to list.
            </p>
          )}
          <p className={SHARED_CLASS_3}>
            If you saved a backup file outside this browser, open it in Import / Export.
          </p>
          <div className={SHARED_CLASS_1}>
            <OpenBackupButton onClick={onOpenBackupLoader} busy={busy} />
            <WayBack
              onClick={() => {
                setView('question');
                onBackToSetup();
              }}
            />
          </div>
        </>
      )}

      {view === 'file' && (
        <>
          <p className={SHARED_CLASS_2}>
            Open the backup file you saved. It can be a .ZIP, .JSON or .SQLITE file.
          </p>
          <div className={SHARED_CLASS_1}>
            <OpenBackupButton onClick={onOpenBackupLoader} busy={busy} />
            <WayBack
              onClick={() => {
                setView('question');
                onBackToSetup();
              }}
            />
          </div>
        </>
      )}

      {view === 'phone' && (
        <>
          <p className={SHARED_CLASS_2}>
            A new phone can bring your records across with a backup file. Save it on the new phone,
            then open it in Import / Export.
          </p>
          <div className={SHARED_CLASS_1}>
            <OpenBackupButton onClick={onOpenBackupLoader} busy={busy} />
            <WayBack
              onClick={() => {
                setView('question');
                onBackToSetup();
              }}
            />
          </div>
        </>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
        >
          Not saved. {errorMessage}
        </p>
      )}

      {view === 'question' && (
        <WayBack
          onClick={() => {
            setView('question');
            onBackToSetup();
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <BackToSetup
          onClick={() => {
            setView('question');
            onBackToSetup();
          }}
        />
      </div>
    </section>
  );
}
