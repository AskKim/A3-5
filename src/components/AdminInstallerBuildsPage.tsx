/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Installer builds page inside Admin. It shows the newest successful
 * Android APK and Windows installer builds on `main`, says plainly whether each is fresh or stale,
 * and links to the exact GitHub run's Artifacts section and workflow page. It never asks for a
 * token and never changes a record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Installer Builds page (`AdminInstallerBuildsPage`). Read-only, rendered in place by
 * `AdminScreen` like `RunPage` and `HumanAttentionRegisterPage`, so it costs no route, no module id
 * and no chunk of its own; it leaves the build with the `admin` module.
 *
 * Data and decisions live in `@app/installerBuilds`: public GitHub API reads only, no Authorization
 * header, no storage, no store. The panel fetches on mount, offers "Check again", and renders one of
 * three states: loading, a plain failure (offline, rate-limited, network, HTTP, unreadable answer),
 * or both build cards with status, run commit, build date, artifact names, retention/expiry state,
 * stale reasons, links, and a plain sentence when a newer run is in progress.
 */

import { AlertTriangle, ArrowLeft, FileCode2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { downloadTextFile } from '../utils/webFileActions';
import {
  ADMIN_QUICK_ADD_PACK_FILENAME,
  adminQuickAddPackUrl,
  fetchAndCacheAdminQuickAddPack,
  readCachedAdminQuickAddPack,
} from '../app/adminQuickAddPack';
import {
  INSTALLER_REPO,
  daysUntil,
  fetchInstallerBuilds,
  formatBytes,
  formatUtc,
  plainRunStatus,
  shortSha,
  type InstallerArtifactView,
  type InstallerBuildReport,
  type InstallerBuildsFailure,
  type InstallerBuildsSuccess,
} from '../app/installerBuilds';

interface AdminInstallerBuildsPageProps {
  onBackToAdmin: () => void;
}

type LoadState =
  | { phase: 'loading' }
  | { phase: 'error'; failure: InstallerBuildsFailure }
  | { phase: 'ready'; snapshot: InstallerBuildsSuccess };

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap';
const LINK_CLASS =
  'min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center';
const BUTTON_CLASS =
  'min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 whitespace-nowrap';

function artifactLine(artifact: InstallerArtifactView, nowMs: number): string {
  const size = formatBytes(artifact.sizeInBytes);
  if (artifact.state === 'missing') return 'Missing from this run';
  if (artifact.state === 'expired') {
    const expiredOn = formatUtc(artifact.expiresAt);
    return `${expiredOn ? `Expired on ${expiredOn}` : 'Expired'}${size ? ` · ${size}` : ''}`;
  }
  const expires = formatUtc(artifact.expiresAt);
  const days = daysUntil(artifact.expiresAt, nowMs);
  const expiryText = expires
    ? `expires ${expires}${days !== null && days > 0 ? ` (${days} ${days === 1 ? 'day' : 'days'} left)` : ''}`
    : 'no expiry date reported by GitHub';
  return `Available · ${expiryText}${size ? ` · ${size}` : ''}`;
}

function BuildCard({ build, nowMs }: { build: InstallerBuildReport; nowMs: number }) {
  const fresh = build.state === 'fresh';
  const titleId = `installer-${build.workflow.id}-title`;
  return (
    <article
      aria-labelledby={titleId}
      className={`${CARD_CLASS} space-y-3 ${fresh ? '' : 'border-[var(--workspace-terracotta)]'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={titleId} className="font-display text-base font-bold text-[var(--workspace-ink)]">
            {build.workflow.label}
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--workspace-muted)]">
            {build.workflow.workflowFile}
          </p>
        </div>
        <span
          className={`${BADGE_CLASS} ${
            fresh
              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]'
              : 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]'
          }`}
        >
          {fresh ? 'Fresh' : 'Stale'}
        </span>
      </div>

      {fresh ? (
        <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">
          Fresh: built from the current main tip, and every artifact is available.
        </p>
      ) : (
        <div className="text-xs leading-relaxed text-[var(--workspace-ink)]">
          <p className="font-semibold">Stale. Why:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[var(--workspace-muted)]">
            {build.staleReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {build.inProgressRun ? (
        <p
          role="status"
          className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--workspace-ink)]"
        >
          {build.run ? 'A newer run on main is in progress' : 'A run on main is in progress'}: run #
          {build.inProgressRun.id} ({plainRunStatus(build.inProgressRun.status)}).
        </p>
      ) : null}

      {build.run ? (
        <div className="space-y-2 text-xs leading-relaxed text-[var(--workspace-ink)]">
          <p>
            Run #{build.run.id} · commit{' '}
            <code className="font-mono" title={build.run.headSha}>
              {shortSha(build.run.headSha)}
            </code>{' '}
            · build date {formatUtc(build.run.createdAt) ?? 'not reported'}
          </p>
          <div className="flex flex-wrap gap-2">
            {build.artifactsUrl ? (
              <a
                href={build.artifactsUrl}
                target="_blank"
                rel="noreferrer noopener"
                className={LINK_CLASS}
              >
                Artifacts for run {build.run.id}
              </a>
            ) : null}
            <a
              href={build.workflowUrl}
              target="_blank"
              rel="noreferrer noopener"
              className={LINK_CLASS}
            >
              Workflow page
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-2 text-xs leading-relaxed">
          <p>No successful build on main yet.</p>
          <a
            href={build.workflowUrl}
            target="_blank"
            rel="noreferrer noopener"
            className={LINK_CLASS}
          >
            Workflow page
          </a>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold text-[var(--workspace-ink)]">Artifacts</h3>
        <ul className="mt-1 space-y-1.5">
          {build.artifacts.map((artifact) => (
            <li
              key={artifact.name}
              className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-[11px] leading-relaxed"
            >
              <p className="font-mono break-all text-[var(--workspace-ink)]">{artifact.name}</p>
              <p className="text-[var(--workspace-muted)]">{artifactLine(artifact, nowMs)}</p>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function AdminInstallerBuildsPage({ onBackToAdmin }: AdminInstallerBuildsPageProps) {
  const [state, setState] = useState<LoadState>({ phase: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);
  const [packCachedCount, setPackCachedCount] = useState<number | null>(null);
  const [packBusy, setPackBusy] = useState(false);
  const [packMessage, setPackMessage] = useState<string | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const packUrl = adminQuickAddPackUrl(import.meta.env.BASE_URL);

  useEffect(() => {
    let active = true;
    void readCachedAdminQuickAddPack()
      .then((pack) => {
        if (active) setPackCachedCount(pack ? pack.photos.length : 0);
      })
      .catch(() => {
        if (active) setPackCachedCount(0);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePackDownload = async () => {
    setPackBusy(true);
    setPackError(null);
    setPackMessage(null);
    try {
      const result = await fetchAndCacheAdminQuickAddPack({ url: packUrl });
      if (!result) {
        setPackError(
          'Could not download the pack. Check the connection or try again; quick add still works text-only.'
        );
        return;
      }
      setPackCachedCount(result.photos.length);
      await downloadTextFile(ADMIN_QUICK_ADD_PACK_FILENAME, result.text, 'application/json');
      setPackMessage(
        `Saved ${ADMIN_QUICK_ADD_PACK_FILENAME} (${result.photos.length} photos); cached on this device for offline quick add.`
      );
    } catch (err) {
      // The failure is shown in the pack card; the rest of the page stays usable.
      setPackError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save the pack.'
      );
    } finally {
      setPackBusy(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ phase: 'loading' });
    const load = async () => {
      try {
        const snapshot = await fetchInstallerBuilds({ signal: controller.signal });
        if (!active) return;
        setState(
          snapshot.ok ? { phase: 'ready', snapshot } : { phase: 'error', failure: snapshot }
        );
      } catch {
        // Leaving the page aborts the request; an aborted check is not an error to show.
      }
    };
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadToken]);

  const resetText =
    state.phase === 'error' &&
    state.failure.kind === 'rate-limited' &&
    state.failure.rateLimitResetMs !== null
      ? ` GitHub's public limit resets at ${formatUtc(
          new Date(state.failure.rateLimitResetMs).toISOString()
        )}.`
      : '';

  return (
    <section className="space-y-4" aria-labelledby="page-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <FileCode2
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Installer builds
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            The newest successful Android APK and Windows installer builds on{' '}
            <code className="font-mono">main</code> in{' '}
            <span className="font-mono">{INSTALLER_REPO}</span>, with GitHub links. Read-only: no
            token is sent and no record changes. The quick-add pack below caches on this device after
            download.
          </p>
        </div>
        <button type="button" onClick={onBackToAdmin} className={BUTTON_CLASS}>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <div className={`${CARD_CLASS} space-y-2`} aria-labelledby="quick-add-pack-title">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h2
              id="quick-add-pack-title"
              className="font-display text-base font-bold text-[var(--workspace-ink)]"
            >
              Quick-add photo pack
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
              A small pool of rabbit photos for Admin Quick Add. Download once here; the cached copy
              works offline. Without it, quick add still works text-only.
            </p>
          </div>
          <a
            href={packUrl}
            download={ADMIN_QUICK_ADD_PACK_FILENAME}
            aria-disabled={packBusy}
            onClick={(event) => {
              event.preventDefault();
              if (!packBusy) void handlePackDownload();
            }}
            className={`${LINK_CLASS} ${packBusy ? 'opacity-55 pointer-events-none' : ''}`}
          >
            {packBusy ? 'Downloading…' : 'Download & cache quick-add pack'}
          </a>
        </div>
        <p role="status" className="text-xs leading-relaxed text-[var(--workspace-muted)]">
          {packCachedCount === null
            ? 'Checking for a cached pack…'
            : packCachedCount > 0
              ? `Cached on this device: ${packCachedCount} photo${packCachedCount === 1 ? '' : 's'}.`
              : 'Not cached on this device yet.'}
          {packMessage ? ` ${packMessage}` : ''}
        </p>
        {packError ? (
          <p role="alert" className="text-xs leading-relaxed text-[var(--workspace-danger)]">
            {packError}
          </p>
        ) : null}
      </div>

      {state.phase === 'loading' ? (
        <p role="status" className={`${CARD_CLASS} text-xs text-[var(--workspace-muted)]`}>
          Checking the newest builds on GitHub…
        </p>
      ) : null}

      {state.phase === 'error' ? (
        <div
          role="alert"
          className={`${CARD_CLASS} space-y-2 border-[var(--workspace-terracotta)]`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">
              Could not check the installer builds
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
            {state.failure.message}
            {resetText}
          </p>
          {state.failure.detail ? (
            <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
              Detail: {state.failure.detail}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className={BUTTON_CLASS}
          >
            Check again
          </button>
        </div>
      ) : null}

      {state.phase === 'ready' ? (
        <>
          <div
            className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed text-[var(--workspace-ink)]`}
          >
            <p>
              <ShieldCheck
                className="mr-1 inline h-4 w-4 shrink-0 align-text-bottom text-[var(--workspace-sage)]"
                aria-hidden="true"
              />
              Current main tip: <code className="font-mono">{shortSha(state.snapshot.mainHeadSha)}</code>
              {state.snapshot.mainHeadDate
                ? ` (${formatUtc(state.snapshot.mainHeadDate)})`
                : ''}{' '}
              · checked {formatUtc(new Date(state.snapshot.fetchedAtMs).toISOString())}
            </p>
            <button
              type="button"
              onClick={() => setReloadToken((value) => value + 1)}
              className={BUTTON_CLASS}
            >
              Check again
            </button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {state.snapshot.builds.map((build) => (
              <BuildCard key={build.workflow.id} build={build} nowMs={state.snapshot.fetchedAtMs} />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
