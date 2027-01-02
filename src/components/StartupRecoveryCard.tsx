/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain-language recovery card shown when the app cannot finish opening.
 * Reassures keepers that their saved records are safe, leads with the single best next step,
 * and tucks raw developer error text inside a collapsible "Technical details" section so long
 * URLs never spill off a phone screen.
 */

import {
  Check,
  ChevronDown,
  Copy,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';

interface StartupRecoveryCardProps {
  readonly errorMessage: string | null;
  readonly isReconnecting: boolean;
  readonly onRetry: () => void;
  readonly onReconnect: () => void;
  readonly onReload: () => void;
}

const MODULE_LOAD_PATTERN =
  /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|chunkloaderror|loading chunk|unable to preload css/i;

const TECHNICAL_JARGON_PATTERN =
  /https?:\/\/|node_modules\/|\.tsx?\b|\.mjs\b|dynamically imported|typeerror:|referenceerror:|syntaxerror:|at\s+\S+\s+\(/i;

function isModuleLoadError(message: string): boolean {
  return MODULE_LOAD_PATTERN.test(message);
}

function isPlainLanguageMessage(message: string): boolean {
  if (!message) return false;
  if (message.length > 220) return false;
  return !TECHNICAL_JARGON_PATTERN.test(message);
}

export function StartupRecoveryCard({
  errorMessage,
  isReconnecting,
  onRetry,
  onReconnect,
  onReload,
}: StartupRecoveryCardProps) {
  const [copied, setCopied] = useState(false);

  const rawDetail = (errorMessage ?? '').trim();
  const isUpdateOrDownloadIssue = isModuleLoadError(rawDetail);
  const plainSummary =
    !isUpdateOrDownloadIssue && isPlainLanguageMessage(rawDetail)
      ? rawDetail
          .replace(/Your saved records on this device stay safe\.?/gi, '')
          .replace(/\s{2,}/g, ' ')
          .trim()
      : '';

  const title = isUpdateOrDownloadIssue
    ? 'App Needs a Quick Reload'
    : 'Could Not Open Your Records';

  const explanation = isUpdateOrDownloadIssue
    ? 'One of the app files did not finish loading — this usually happens right after an update or when signal drops for a moment.'
    : plainSummary ||
      'The app paused before your workspace finished opening. This is usually cleared by trying again or reloading.';

  const technicalText = rawDetail || '';

  const handleCopyDetails = async () => {
    if (!technicalText) return;
    try {
      await navigator.clipboard.writeText(technicalText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts; leave the details visible to copy manually.
    }
  };

  return (
    <section
      role="alert"
      className="max-w-md w-full min-w-0 bg-(--workspace-surface) border border-(--workspace-border) rounded-2xl p-5 sm:p-6 space-y-5 overflow-hidden"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className="w-11 h-11 rounded-xl bg-(--workspace-subtle) border border-(--workspace-border) flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          {isUpdateOrDownloadIssue ? (
            <RefreshCw className="w-5 h-5 text-(--workspace-ink)" />
          ) : (
            <Database className="w-5 h-5 text-(--workspace-ink)" />
          )}
        </div>
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-display text-xl font-semibold leading-snug text-(--workspace-ink)">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-(--workspace-muted) break-words">
            {explanation}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-(--workspace-canvas) border border-(--workspace-border) px-3.5 py-3">
        <ShieldCheck
          className="w-5 h-5 text-(--workspace-sage) shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="text-sm font-medium leading-snug text-(--workspace-ink)">
          Your saved records on this device are safe. Nothing has been deleted.
        </p>
      </div>

      <div className="space-y-2.5">
        {isUpdateOrDownloadIssue ? (
          <>
            <button
              type="button"
              onClick={onReload}
              className="w-full min-h-12 px-4 py-3 rounded-xl bg-(--workspace-sage) text-(--workspace-on-sage) text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Reload App
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-(--workspace-border) bg-(--workspace-canvas) text-left hover:bg-(--workspace-subtle)"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-(--workspace-ink)">
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Try again
                </span>
                <span className="block text-xs text-(--workspace-muted) mt-0.5">
                  Retry without reloading
                </span>
              </button>
              <button
                type="button"
                disabled={isReconnecting}
                aria-busy={isReconnecting}
                onClick={onReconnect}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-(--workspace-border) bg-(--workspace-canvas) text-left hover:bg-(--workspace-subtle) disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-(--workspace-ink)">
                  <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {isReconnecting ? 'Reconnecting...' : 'Reset connection'}
                </span>
                <span className="block text-xs text-(--workspace-muted) mt-0.5">
                  Only if reload didn&apos;t help
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onRetry}
              className="w-full min-h-12 px-4 py-3 rounded-xl bg-(--workspace-sage) text-(--workspace-on-sage) text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Try again
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onReload}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-(--workspace-border) bg-(--workspace-canvas) text-left hover:bg-(--workspace-subtle)"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-(--workspace-ink)">
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Reload App
                </span>
                <span className="block text-xs text-(--workspace-muted) mt-0.5">
                  Fresh start after an update
                </span>
              </button>
              <button
                type="button"
                disabled={isReconnecting}
                aria-busy={isReconnecting}
                onClick={onReconnect}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-(--workspace-border) bg-(--workspace-canvas) text-left hover:bg-(--workspace-subtle) disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-(--workspace-ink)">
                  <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {isReconnecting ? 'Reconnecting...' : 'Reset connection'}
                </span>
                <span className="block text-xs text-(--workspace-muted) mt-0.5">
                  Keeps your records intact
                </span>
              </button>
            </div>
          </>
        )}
      </div>

      {technicalText && (
        <details className="group border-t border-(--workspace-border) pt-3 min-w-0">
          <summary className="min-h-10 cursor-pointer list-none flex items-center justify-between gap-2 text-xs font-medium text-(--workspace-muted) hover:text-(--workspace-ink)">
            <span>Technical details (for support)</span>
            <ChevronDown
              className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="mt-2 space-y-2 min-w-0">
            <p className="text-xs font-mono leading-relaxed text-(--workspace-muted) bg-(--workspace-canvas) border border-(--workspace-border) rounded-lg p-3 break-all">
              {technicalText}
            </p>
            <button
              type="button"
              onClick={() => void handleCopyDetails()}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-(--workspace-border) text-xs font-medium text-(--workspace-ink) inline-flex items-center gap-1.5 hover:bg-(--workspace-subtle)"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Copy details
                </>
              )}
            </button>
          </div>
        </details>
      )}
    </section>
  );
}
