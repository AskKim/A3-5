/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The outside storage tools row type and a parser that shows no rows for a broken content file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the page hook parses the raw sites text and the panel prints the rows.
 */

/** One outside storage tool, as the content file lists it. */
export interface OutsideTool {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly does: string;
  readonly tidiesUp: string;
}

/** Parses the plain content file; a broken file shows no rows instead of breaking the page. */
export function readOutsideTools(raw: string): { notice: string; tools: readonly OutsideTool[] } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { notice: '', tools: [] };
    const source = parsed as { notice?: unknown; sites?: unknown };
    const notice = typeof source.notice === 'string' ? source.notice : '';
    const list = Array.isArray(source.sites) ? source.sites : [];
    const tools: OutsideTool[] = [];
    for (const entry of list) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.name !== 'string') continue;
      if (typeof row.url !== 'string' || !/^https:\/\//.test(row.url)) continue;
      tools.push({
        id: row.id,
        name: row.name,
        url: row.url,
        does: typeof row.does === 'string' ? row.does : '',
        tidiesUp: typeof row.tidiesUp === 'string' ? row.tidiesUp : '',
      });
    }
    return { notice, tools };
  } catch {
    // A broken content file shows no rows; the section still says nothing here is ours.
    return { notice: '', tools: [] };
  }
}
