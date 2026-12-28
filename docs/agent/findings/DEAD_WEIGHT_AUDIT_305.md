
## Final removal pass

No new dependency was added.

| Metric | Count |
|--------|-------|
| Export keywords removed | 119 |
| Files changed | 69 |
| Lines removed (net) | 0 (keyword-only edits) |
| Scripts touched | 0 (reverted to keep build green) |

Removed `export` from 119 declarations whose names had zero references outside their own file. Whole-file deletions: none (every non-test source file is referenced by at least one other file, including tests). Orphan adminDocs files left in place per Kim's instruction.

## Barrel cleanup pass (follow-up)

No exports or barrel lines removed. Every name re-exported by the three barrels (`src/app/index.ts`, `src/domain/batchPrint/index.ts`, `src/components/routes/index.tsx`) is imported by at least one test or route, including `alpha3ModularWiring.test.ts` against `@app`. Removing any line would break those references, so all barrel lines were kept. No new dependency was added.
