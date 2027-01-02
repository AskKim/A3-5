# `src/components/herd/animalProfile/` — Animal Profile Parts

The sections, dialogs and helpers of the animal profile, moved out of `AnimalProfileView.tsx`. The
view keeps its props and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `AnimalProfileHeader.tsx`, `AnimalProfileTop.tsx` | The profile identity, core facts and action bar; the top action row, status banners and offloaded-animal block. |
| `AnimalProfileBreeding.tsx`, `AnimalProfileCare.tsx`, `AnimalProfileGallery.tsx` | The doe breeding and litter door; the weight sparkline, care journal, wool harvests and notes; the multi-photo gallery. |
| `AnimalProfileGenetics.tsx`, `AnimalProfileLineage.tsx`, `AnimalProfileShows.tsx` | The coat genotype, carrier disclosures and allele inference panel; parents and offspring links; show honors, Grand Champion progress and e-leg certificates. |
| `AnimalProfileMemorial.tsx`, `AnimalExitDialog.tsx`, `WeightRangeBadge.tsx` | The Memorial Keepsake card; the Sold/Deceased/Culled/Rehomed exit dialog; the breed weight range badge and its editor. |
| `classes.ts`, `helpers.ts`, `types.ts` | Shared class strings, small pure helpers and the public prop and dependency types. |

## Data and module owner

No data is owned here and no file opens storage; `AnimalProfileView.tsx` passes the profile deps and
handlers down. The `herd` module owns the profile's buttons and text. Module gates inside the
sections include `genetics`, `wool`, `e-legs`, `breeding`, `cages`, `pedigree`, `cage-cards`,
`qr-codes` and `pedigree-cards`.
