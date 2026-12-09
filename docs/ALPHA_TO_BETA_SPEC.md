# Alpha-to-Beta Readiness & Rollout Specification

## PART 1 — FOR HUMANS

1. **V4 (Engine Cleanup & Personal Barn):** Run your real herd in an isolated personal copy with 4 day-one must-haves: (1) **Calendar Import** from Google Calendar, (2) **Basic Tasks** (breeding, due dates, nest-box-in 3 days before due), (3) **Quick Animal Skeletons** (`Name + Ear Number`), and (4) **Reliable Export** (full backup + CSV).
2. **V5 / V6 (Open Public Alpha):** Hide unfinished modules/tables at build time so testers only use proven core tools (identity/lineage, basic breeding/tasks, import/export, backups, recovery); prioritize stability and older-device compatibility before Settings/visual polish.
3. **Alpha Preview Import (Everbreed / Hutch & Evans):** Let rabbit breeders import core fields (`Name`, `Ear #`, `Breed/Variety`, `Sex`, `DOB`, `Sire`, `Dam`, `Notes`) during Public Alpha, with an unmissable plain-English notice that unmapped fields are left behind until Beta (keep original export safe).
4. **Beta (Database Lock):** Freeze the core database schema for forward-compatible migrations and unlock full lossless import preservation.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Release Guardrails
- **Build-Time Module Hiding:** Keep build-time module hiding intact so Public Alpha omits unfinished modules and their storage tables.
- **Alpha Preview Importer Guardrail:** Public Alpha Everbreed/Hutch or Evans core-only imports must display a non-dismissable-by-accident notice that only core fields are imported and unmapped fields are not yet retained (`LOSSLESS_IMPORTS_SPEC.md`).
- **V4 Personal-Barn Priority:** Prioritize Google Calendar import, basic breeding/nest-box tasks, minimal animal creation (`name` + `earNumber`), and CSV/backup export.
