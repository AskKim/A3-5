/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The segmented four-workspace switcher, with its conflict count beside the icon.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { Dispatch, SetStateAction } from 'react';
import { DEVELOPER_CONSOLE_TABS, DeveloperConsoleTabId } from '../../domain/developmentGuardrails';

export interface ConsoleWorkspaceTabsProps {
  /** Prefix for the tab and panel ids, so each tab names the panel it opens. */
  baseId: string;
  activeTab: DeveloperConsoleTabId;
  setActiveTab: Dispatch<SetStateAction<DeveloperConsoleTabId>>;
  setLastSingleTab: Dispatch<SetStateAction<Exclude<DeveloperConsoleTabId, 'all'>>>;
  unresolvedConflictCount: number | null;
}

export function ConsoleWorkspaceTabs({ baseId, activeTab, setActiveTab, setLastSingleTab, unresolvedConflictCount }: ConsoleWorkspaceTabsProps) {
  return (
      <nav
        aria-label="Developer tool sections"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-2"
      >
        <div
          role="tablist"
          aria-label="Developer tool sections"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {DEVELOPER_CONSOLE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const showOutboxDot =
              tab.id === 'runtime' &&
              unresolvedConflictCount !== null &&
              unresolvedConflictCount > 0;
            return (
              <button
                key={tab.id}
                id={`${baseId}-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                // The panel names its tab through `aria-labelledby`; the tab names its panel here, so
                // assistive tech can pair them. The `all` view is every panel at once, not one, and
                // has nothing to point at.
                aria-controls={tab.id === 'all' ? undefined : `${baseId}-panel-${tab.id}`}
                onClick={() => {
                  if (tab.id !== 'all') {
                    setLastSingleTab(tab.id);
                  }
                  setActiveTab(tab.id);
                }}
                className={`min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl text-left transition-colors ${
                  isActive
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'bg-transparent text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                  <span className="truncate">{tab.label}</span>
                  {showOutboxDot && (
                    <span className="font-mono text-[10px] shrink-0">
                      ({unresolvedConflictCount})
                    </span>
                  )}
                </div>
                <div
                  className={`text-[10px] break-words whitespace-normal mt-0.5 ${
                    isActive ? 'text-[var(--workspace-on-sage)]/85' : 'text-[var(--workspace-muted)]'
                  }`}
                >
                  {tab.shortDescription}
                </div>
              </button>
            );
          })}
        </div>
      </nav>
  );
}
