/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Renders inline memo tokens such as species names, links and checkboxes for the memo preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import React from 'react';
import type { MemoInlineToken } from '../../domain/speciesMemo';
export function renderInlineTokens(tokens: MemoInlineToken[]) {
  const seen = new Map<string, number>();
  return tokens.map((tok) => {
    const baseKey = `${tok.type}:${tok.text}`;
    const occurrence = seen.get(baseKey) ?? 0;
    seen.set(baseKey, occurrence + 1);
    const key = `${baseKey}:${occurrence}`;
    if (tok.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-[var(--workspace-ink)]">
          {tok.text}
        </strong>
      );
    }
    if (tok.type === 'italic') {
      return (
        <em key={key} className="italic">
          {tok.text}
        </em>
      );
    }
    return <React.Fragment key={key}>{tok.text}</React.Fragment>;
  });
}
