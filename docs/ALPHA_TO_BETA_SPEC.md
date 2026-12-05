# Alpha-to-Beta Readiness & Rollout Specification

## PART 1 — FOR HUMANS

This guide captures the practical steps between internal testing, running your own barn on the app, opening a safe Public Alpha, and locking the database structure for Beta.

### 1. V4: Engine Cleanup & Personal Barn Use
- **Isolated Personal Repo:** After extracting the shared engine and cleaning up V4, run your own live herd in an isolated personal copy so real barn records never collide with phone test installs.
- **Four Day-One Must-Haves for Personal Barn Use:**
  1. **Calendar Import Working:** Pull live barn events from Google Calendar.
  2. **Basic Tasks Working:** Surface pulled breeding dates, due dates, and nest-box-in reminders (3 days before due).
  3. **Quick Animal Skeletons:** Fast entry of animals with at least **Name + Ear Number** so breedings have real stock to link against.
  4. **Reliable Export Out:** Full backup and CSV export working cleanly so your data can always leave with you.

### 2. V5 / V6: Safe Open Public Alpha
- **Locked-Down Core Only:** Use build-time module hiding so Public Alpha users only see rock-solid core tables (core animal identity/lineage, basic breeding & due-date tasks, import/export, backups, and recovery). Unfinished modules stay hidden so testers cannot accidentally write data into tables that may change later.
- **Reliability Before Polish:** Under-the-hood stability, older-device/browser compatibility, and working core tools come first; Settings cleanup and visual decluttering follow once the tools are proven.

### 3. Everbreed / Hutch & Evans "Alpha Preview Import"
- **Let Breeders Test With Familiar Rabbits:** Rabbit breeders coming from Everbreed/Hutch or Evans should be able to import core animal and pedigree fields (Name, Ear #, Breed/Variety, Sex, DOB, Sire, Dam, Notes) during Public Alpha so they aren't forced to type a herd by hand just to try the app.
- **Honest, Unmissable Notice:** Make it crystal clear in plain English that this Alpha Preview import only pulls those core fields and **leaves the rest of their file behind** for now—so they should keep their original export file safe until full lossless import arrives in Beta.

### 4. Beta: Forward-Compatible Database Lock
- **No Data Left Behind:** Beta freezes the core database structure so user herd books migrate forward cleanly across all future updates, and unlocks full lossless preservation of imported fields.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Release Guardrails
- **Build-Time Module Hiding:** Keep the build-time module-hiding mechanism intact so Public Alpha builds can safely exclude unfinished modules and their storage tables.
- **Alpha Preview Importer Guardrail:** When running in Public Alpha mode, any Everbreed/Hutch or Evans core-only import path must display a clear, non-dismissable-by-accident notice stating that only core fields are imported and unmapped fields are not yet retained—preserving the `LOSSLESS_IMPORTS_SPEC.md` contract honestly until full lossless storage is enabled.
- **Calendar Import & Tasks First:** Prioritize Google Calendar import, basic breeding/nest-box task surfacing, minimal animal creation (`name` + `earNumber`), and CSV/backup export for the V4 personal-use milestone.
