# `src/components/external-importer/importReview/` — Import Review Parts

The review sections shown before an external import is committed, split out of the importer's review
section. Behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `ActiveArchivedSection.tsx` | The active and archived animal lifecycle list. |
| `ConflictsSection.tsx` | The conflict resolver for preexisting animals and per-field contradictions. |
| `LikelyMatchesSection.tsx` | The likely same-name rows choice list. |
| `MatchedExistingNotice.tsx` | The matched existing animal summary. |
| `NewSpeciesSection.tsx` | The new custom livestock species schedule card. |
| `ReviewWarningsSection.tsx` | The warning list. |
| `StagedPhotosSection.tsx` | The staged photo optimisation notice and progress. |
| `DeferredMediaSection.tsx` | The deferred media notice. |
| `shared.ts` | Shared label classes and the `ReviewPreview` type. |

## Data and module owner

The host holds the data and passes a slice of `ExternalImporterBindings` to each section; no file
here opens storage or imports `sql.js`. The `csv-importer` module owns the review's buttons and
text. The `genetics` module owns the Color Genetics Notice inside `ConflictsSection.tsx`.
