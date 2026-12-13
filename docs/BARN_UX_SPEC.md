# Barn & Breeder UX Specification

## PART 1 — FOR HUMANS

How The Free Pedigree Project feels in the barn on a phone:
- **Cold-Start Welcome:** Lead with plain-English promises (*Free forever · Works offline in the barn · No account or tracking · Export anytime*), then two paths: **"Set Up My Barn"** (Name, Species, Empty/Sample/Import) and one-tap **"Just Exploring? Open with Sample Rabbits"**.
- **Day-One vs. Opt-In:** Always on: core herd, breeding/kindling logs, tasks/calendar, pedigrees, import/export, backups, recovery, stability tools. Opt-in toggles: Show/Judge, Money/Mileage, CRM, Feed/Processing/Wool, Youth Project Books.
- **Barn Quick-Entry (Gloved Hands):** Big tap targets, minimal typing, tap-to-pick lists and `+`/`-` steppers for: (1) Log a Breeding, (2) Record Kindling & Kit Count, (3) Log a Weight, (4) Foster Kits. Later: voice-to-text in the species notepad → multi-input journal → Quick-Entry; post-launch cage/pen moves and optional **Cage / Pen Tag QR** for batch cage Quick-Entry. Animal lookup follows the existing display preference (full name, short name, ear number).
- **Fostering:** Birth mother stays **genetic dam** on the pedigree; foster doe tracks nursing/litter care. Starts 1-to-1 doe, schema ready for multi-doe split fosters.
- **Mixed-Breed / Outcross (Open):** Left open so rigid labels do not fight 3-generation breeding-up rules (e.g., Satin into New Zealand).
- **Pedigree Print:** Opens via Print/HTML for device print/PDF. Missing optional fields (ARBA #, weight, ancestors) never block printing—show gentle hints with a jump back to the editor.
- **Herd Lifecycle:** Active by default; **soft cull** (`sell` → sold) vs. **hard/terminal cull** (`butcher` → processed); offloading to the cold store frees active memory without breaking descendant pedigrees.
- **Reminders & Calendar:** Breeding entries auto-generate species tasks on Home/Species views, with `.ics` export and planned two-way Google Calendar OAuth sync.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & UX Guardrails
- **Onboarding:** `GettingStartedScreen` leads with plain-English summary + one-tap sample-rabbits shortcut alongside barn setup.
- **Core vs. Module Gating:** Never hide `GettingStartedScreen`, core herd/breeding/tasks/pedigree, import/export, backups, `WipedStorageRecoveryModal`, or stability controls behind optional module toggles.
- **Fostering Integrity:** Separate `geneticDamId` (pedigree lineage) from foster/nursing assignment; keep foster model extensible from 1-to-1 to multi-doe splits.
- **Print/HTML:** Keep `Print / HTML` non-blocking on incomplete records; link missing optional fields back to the animal editor.
- **Cull & Archive:** Preserve `sell` → sold vs. `butcher` → processed semantics; keep OPFS cold-stored ancestors resolvable for pedigree trees.
- **Lookup Consistency:** Reuse existing animal-display preference (`full name` / `short name` / `ear number`) in Quick-Entry.
