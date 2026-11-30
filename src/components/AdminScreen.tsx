/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The admin room. The tools that are not breeding work, listed in one place so the owner's toolkit leaves together.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Screen (`AdminScreen`).
 *
 * A read-only operator surface, reached from the Quick Launchers at the top of Settings:
 * - Admin tools it hosts today: the Prompts Directory, the Suggestion Backlog and the Module
 *   reference, each an existing screen opened as its own route so their back behaviour and lazy
 *   chunks are unchanged. They follow the `admin` module (`MODULE_OWNERS`), so this page is only a
 *   list of doors.
 * - The module chart itself lives on `ModuleReferenceScreen`, which keeps this page short enough
 *   to read as a tool list.
 *
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/ModuleHider.ts`, which is what the release flow reviews. This screen must never write.
 */

import { ArrowLeft, FileCode2, Layers, LayoutGrid, Lightbulb } from 'lucide-react';
import React from 'react';

interface AdminScreenProps {
  onBackToSettings: () => void;
  onOpenPrompts: () => void;
  onOpenSuggestions: () => void;
  onOpenModules: () => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

export function AdminScreen({
  onBackToSettings,
  onOpenPrompts,
  onOpenSuggestions,
  onOpenModules,
}: AdminScreenProps) {
  return (
    <section className="space-y-5" aria-labelledby="admin-screen-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <LayoutGrid
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="admin-screen-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Admin
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            The owner's toolkit: the Prompts Directory, the Suggestion Backlog and the Module
            reference live here now. This whole cluster follows one switch — hiding the{' '}
            <span className="font-mono">admin</span> module takes this page, all three screens and their shortcuts together. Nothing here changes your records, and nothing here switches a
            module off: the Module Hider stays a one-word edit in{' '}
            <span className="font-mono">src/app/ModuleHider.ts</span> so every release reviews it as
            code.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToSettings}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Settings</span>
        </button>
      </header>

      <section className="space-y-3" aria-labelledby="admin-tools-title">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="admin-tools-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Admin tools
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={onOpenPrompts}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Prompts directory
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The system instructions and prompts this project keeps, with their status and purpose.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenSuggestions}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Suggestion backlog
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The owner's scratch pad of ideas, worked one entry at a time between releases. Moves
              with this page when the admin module is hidden.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenModules}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Module reference
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Every framework and content module in this build, what hiding each one actually
              removes, and the suite that drives it.
            </p>
          </button>
        </div>
      </section>
    </section>
  );
}
