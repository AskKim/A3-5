
## Final removal pass

No new dependency was added.

| Metric | Count |
|--------|-------|
| Export keywords removed | 119 |
| Files changed | 69 |
| Lines removed (net) | 0 (keyword-only edits) |
| Scripts touched | 0 (reverted to keep build green) |

Removed `export` from 119 declarations whose names had zero references outside their own file. Whole-file deletions: none (every non-test source file is referenced by at least one other file, including tests). Orphan adminDocs files left in place per Kim's instruction.
