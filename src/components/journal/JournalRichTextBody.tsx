/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Safe rich-text body renderer for a Journal entry, with checklist toggles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `JournalRichTextBody` moved verbatim from `JournalScreen.tsx`.
 */
import { CheckSquare, Square } from 'lucide-react';
import { useMemo } from 'react';
import { parseMemoBlocks } from '../../domain/speciesMemo';
import { renderInlineTokens } from '../SpeciesMemoScreen';

export function JournalRichTextBody({
  body,
  onToggleChecklist,
}: {
  body: string;
  onToggleChecklist?: (lineIndex: number) => void;
}) {
  const blocks = useMemo(() => parseMemoBlocks(body), [body]);
  if (blocks.length === 0) {
    return <p className="text-xs text-[var(--workspace-muted)] italic">No body text recorded.</p>;
  }
  return (
    <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[var(--workspace-ink)] break-words">
      {blocks.map((block) => {
        if (block.type === 'blank') {
          return <div key={block.lineIndex} className="h-1.5" aria-hidden="true" />;
        }
        if (block.type === 'heading') {
          return (
            <h4
              key={block.lineIndex}
              className="font-display text-sm sm:text-base font-semibold pt-1 first:pt-0"
            >
              {renderInlineTokens(block.tokens)}
            </h4>
          );
        }
        if (block.type === 'checklist') {
          return (
            <div key={block.lineIndex} className="flex items-start gap-2">
              <button
                type="button"
                disabled={!onToggleChecklist}
                onClick={() => onToggleChecklist?.(block.lineIndex)}
                aria-label={
                  block.checked ? 'Mark checklist item incomplete' : 'Mark checklist item done'
                }
                className="mt-0.5 text-[var(--workspace-sage)] hover:opacity-80 shrink-0 disabled:opacity-60"
              >
                {block.checked ? (
                  <CheckSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
              </button>
              <span className={block.checked ? 'line-through text-[var(--workspace-muted)]' : undefined}>
                {renderInlineTokens(block.tokens)}
              </span>
            </div>
          );
        }
        if (block.type === 'bullet') {
          return (
            <div key={block.lineIndex} className="flex items-start gap-2 pl-1">
              <span aria-hidden="true" className="text-[var(--workspace-sage)] font-bold">
                •
              </span>
              <span>{renderInlineTokens(block.tokens)}</span>
            </div>
          );
        }
        return <p key={block.lineIndex}>{renderInlineTokens(block.tokens)}</p>;
      })}
    </div>
  );
}
