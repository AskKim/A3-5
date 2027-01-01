/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Species Memo list and preview: checklist blocks and inline token rendering.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { CheckSquare, Square } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { parseMemoBlocks } from '../../domain/speciesMemo';
import { renderInlineTokens } from './inlineTokens';
import { CLASSES } from './shared';
import type { SpeciesMemoScreenState } from './useSpeciesMemoScreen';
const ReadAloudControl = lazy(() => import('../ReadAloudControl'));
export function SpeciesMemoList(targetName: string, draft: string, handleTogglePreviewChecklist: SpeciesMemoScreenState[29]) {
  const blocks = parseMemoBlocks(draft);
  return (
    <div className="min-h-[340px]">
      <Suspense fallback={null}>
        <ReadAloudControl text={draft} />
      </Suspense>
      <div className="p-4 sm:p-6">
      {blocks.length === 0 ? (
        <p className="text-sm text-[var(--workspace-muted)] italic">
          Nothing written in {targetName} Memo Pad yet. Switch to Write to add an entry.
        </p>
      ) : (
        <div className={`space-y-2 text-sm leading-relaxed ${CLASSES.f} break-words`}>
          {blocks.map((block) => {
            if (block.type === 'blank') {
              return <div key={block.lineIndex} className="h-2" aria-hidden="true" />;
            }
            if (block.type === 'heading') {
              return (
                <h2
                  key={block.lineIndex}
                  className={`font-display text-lg font-semibold pt-2 first:pt-0 ${CLASSES.f}`}
                >
                  {renderInlineTokens(block.tokens)}
                </h2>
              );
            }
            if (block.type === 'checklist') {
              return (
                <div key={block.lineIndex} className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePreviewChecklist(block.lineIndex)}
                    aria-label={
                      block.checked ? 'Mark checklist item incomplete' : 'Mark checklist item done'
                    }
                    className="mt-0.5 text-[var(--workspace-sage)] hover:opacity-80 shrink-0"
                  >
                    {block.checked ? (
                      <CheckSquare className={CLASSES.m} />
                    ) : (
                      <Square className={CLASSES.m} />
                    )}
                  </button>
                  <span
                    className={
                      block.checked ? 'line-through text-[var(--workspace-muted)]' : undefined
                    }
                  >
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
      )}
      </div>
    </div>
  );
}
