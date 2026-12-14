# Lossless Imports & Herd-Book Migration Specification

## PART 1 — FOR HUMANS

- **Keep Unmapped Data:** Extra columns on matched animals are saved on the record (no custom-field builder needed), unattached rows are held safely, and users can re-map preserved fields in future versions. Optional raw import file retention stays outside active memory and workspace backups.
- **Conflicts & Merging:** Never silently overwrite—always ask the user on collisions/duplicates (user-chosen defaults optional later), plus manual two-animal merge (e.g., an animal entered without an ear number and later imported with one).
- **Reference Ancestors:** User decides at import time whether named sires/dams absent from the active barn become lightweight pedigree-only reference ancestors.
- **Preview & Dual Safety Net:** Show a plain-English summary (added, needs review, preserved extras) before committing; prompt for a manual backup *and* take an automatic internal snapshot before importing.
- **Outbound Portability (Long-Term):** Export into other herd-book formats (e.g., HerdBoss, Evans) so records stay portable.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Importer Guardrails
- **Lossless Preservation:** Persist unmapped per-animal columns on the animal record for display/remapping and hold unattached rows rather than dropping them.
- **Backup Isolation:** Never bundle raw user import files in workspace backup snapshots; keep optional raw retention separate from active memory and backups.
- **Conflict & Merge:** Never silently overwrite on collision; surface conflicts for user resolution and support post-import two-animal merge.
- **Pre-Import Rollback:** Take an automatic internal safety snapshot before applying an import batch, alongside a manual backup prompt.
- **Modular Registry:** Keep format adapters under the domain importer/exporter registries so outbound converters (HerdBoss/Evans) plug in cleanly.
