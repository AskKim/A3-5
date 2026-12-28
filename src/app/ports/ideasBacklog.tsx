/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the ideas screen keep notes on the device, with the saving handled outside the screen.
 * PART 2 — FOR AI / DEVELOPERS:
 * Offline captured-ideas capability port.
 *
 * The suggestions screen reads and writes the offline idea list straight out of
 * `src/storage/capturedIdeasStore.ts`, which made a screen depend on the storage layer. This port owns
 * that edge: the browser implementation is the default, and a test can inject its own through the
 * provider.
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { CapturedIdeaEntry } from '../../domain/suggestionsBacklog';
import {
  clearCapturedIdeas,
  deleteCapturedIdea,
  loadCapturedIdeas,
  saveCapturedIdea,
} from '../../storage/capturedIdeasStore';

interface SavedIdeaResult {
  entry: CapturedIdeaEntry;
  ideas: CapturedIdeaEntry[];
  truncated: boolean;
}

/** Everything the suggestions screen needs to persist captured ideas offline. */
export interface IdeasBacklogPort {
  load: () => Promise<CapturedIdeaEntry[]>;
  save: (rawText: string) => Promise<SavedIdeaResult>;
  remove: (id: string) => Promise<CapturedIdeaEntry[]>;
  clear: () => Promise<CapturedIdeaEntry[]>;
}

/** The browser-backed port the host app passes into the Suggestions Backlog screen. */
export const browserIdeasBacklogPort: IdeasBacklogPort = {
  load: loadCapturedIdeas,
  save: saveCapturedIdea,
  remove: deleteCapturedIdea,
  clear: clearCapturedIdeas,
};

const IdeasBacklogContext = createContext<IdeasBacklogPort>(browserIdeasBacklogPort);

/** Reads the port; the injected provider wins, otherwise the offline browser store is used. */
export function useIdeasBacklogPort(): IdeasBacklogPort {
  return useContext(IdeasBacklogContext);
}

/** Injects a different captured-ideas backlog (tests, alternate host shells). */
export function IdeasBacklogPortProvider({
  value,
  children,
}: {
  value: IdeasBacklogPort;
  children: ReactNode;
}) {
  return <IdeasBacklogContext.Provider value={value}>{children}</IdeasBacklogContext.Provider>;
}
