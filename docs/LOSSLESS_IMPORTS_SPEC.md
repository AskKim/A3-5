# Lossless Imports & Herd-Book Migration Specification

## PART 1 — FOR HUMANS

This guide captures how The Free Pedigree Project handles bringing records in from spreadsheets or other livestock apps—and eventually sending them back out—without ever trapping or losing what you already own.

### 1. Never Lose Unmapped Data
- **Attach Extras to Each Animal:** When an imported row maps to an animal, any extra columns that don't have a standard box yet are saved right on that animal's record so nothing is discarded and no messy custom-field builder is required.
- **Hold Unattached Rows Safely:** Imported rows that can't be tied to an animal yet are held safely rather than silently dropped.
- **Re-Map as the App Grows:** As new fields and features are added in future versions, users can take a fresh look at preserved unmapped fields and map them into standard fields.
- **Optional Raw File Retention (Never in Workspace Backups):** Users can choose whether to keep their original import file in local storage outside active memory—never forced, and never lumped into our own workspace backups so backups stay clean and lean.

### 2. Conflicts, Collisions & Merging
- **Never Silently Overwrite:** The app always asks the user to resolve collisions, duplicate matches, and ambiguous mappings (with optional user-chosen default rules later, such as always merge or always create a separate record).
- **Manual Two-Animal Merge:** Users can select two existing animals (for example, a rabbit entered early without an ear number and later imported with its ear number) and merge them cleanly.

### 3. Reference Ancestors (User's Call)
- Whether named sires/dams in an import that aren't in the active barn should become lightweight pedigree-only reference ancestors is herd- and species-dependent, so the user makes that call at import time.

### 4. Pre-Import Preview & Dual Safety Net
- **Plain-English Summary:** Before committing an import, show a clear summary of what will be added, what needs review, and what extra columns are preserved.
- **Dual Backup Protection:** Encourage the user to save their own manual backup *and* automatically snapshot an internal safety backup before importing so there is always a fallback.

### 5. Long-Term Vision: Cross-Platform Portability
- **Exporting to Other Formats:** Beyond importing *in*, the long-term goal is to use our knowledge of other herd-book file structures (such as HerdBoss or Evans) to export *out* into another tool's format—whether sending pedigrees to a buyer on another app or converting data between platforms, because your records belong to you even if you move elsewhere.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Importer Guardrails
- **Lossless Preservation:** Importers must persist unmapped per-animal columns on the animal record (for display and future schema remapping) and preserve unattached rows rather than dropping them.
- **Backup Isolation:** Never bundle raw user import files inside workspace backup snapshots; keep optional raw-file retention strictly separate from active memory and backup payloads.
- **Explicit Conflict Resolution:** Never silently overwrite existing records on import collision; surface conflicts for user resolution and support post-import two-animal merge.
- **Pre-Import Rollback:** Trigger an automatic internal safety snapshot before applying an import batch, alongside offering a manual export/backup prompt.
- **Format-Agnostic Registry:** Keep importer/exporter format adapters modular under the domain importer registry so future outbound format converters (e.g., HerdBoss/Evans) can plug in cleanly.
