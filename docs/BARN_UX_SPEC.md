# Barn & Breeder UX Specification

## PART 1 — FOR HUMANS

This guide captures how The Free Pedigree Project is meant to feel for everyday 4-H youth, homesteaders, and small breeders—especially when standing in the barn with a phone in hand.

### 0. Cold-Start Welcome & Tire-Kicker Shortcut
- **10-Second Welcome First:** Users opening the app cold (without reading a website first) see the plain-English promises up front (*Free forever · Works offline in the barn · No account or tracking · Export anytime*).
- **Two Clear Paths:** A primary **"Set Up My Barn"** flow (Name, Species, Empty/Sample/Import) and a one-tap **"Just Exploring? Open with Sample Rabbits"** shortcut right below it so curious visitors can kick the tires immediately without stepping through setup forms.

### 1. Day-One Simplicity vs. Optional Power Modules
- **Always On (Every Species):** Core herd records, breeding & kindling logs, tasks/calendar, pedigrees, import/export, backups, recovery, and app stability tools are always available.
- **Opt-In Modules:** Advanced tools—such as Show Results & Judge Mode, Money & Mileage, Client Waitlist & CRM, Feed/Processing/Wool tracking, and Youth Project Books—stay tucked behind simple toggles until a user turns them on.
- **Consistent Pattern:** Every species follows this same "simple first, opt-in power later" structure.

### 2. Barn Quick-Entry & Gloved-Hand Use
When standing in front of cages in cold weather or wearing gloves, breeders need big tap targets and almost zero typing.
- **Top Four Quick-Entry Actions:**
  1. **Log a Breeding** (who was bred to who)
  2. **Record Kindling & Kit Count**
  3. **Log a Weight** (weigh an animal and add it to its record)
  4. **Foster Kits** (move kits from a birth mother to a foster doe)
- **Input Progression:** Start with large tap-to-pick lists and `+`/`-` steppers. Later, pilot voice-to-text inside the persistent species notepad, grow it into a multi-input journal, and link it back to Quick-Entry.
- **Finding Animals Fast:** Tie animal display and lookup to the existing preference (full name, common/barn/short name, or ear number). Cage numbers and group/pen moves (such as moving weaned kits to grow-out cages or cattle to holding pens) are planned as post-launch additions.
- **Future Cage / Pen Tag QR (Exploratory Idea):** Once cage cards exist, an optional fixed **Cage / Pen Tag QR** (e.g., on Cage 6 or a holding pen) could scan straight into a batch Quick-Entry view for all animals currently in that cage (such as weighing 5 weaned kits with gloves on), complementing per-animal QR tags.

### 3. Fostering Without Breaking Pedigrees
- **Genetic vs. Foster Dam:** The birth mother always stays the **genetic dam** on the pedigree, while the foster doe is tracked for nursing and litter care.
- **Rollout:** Start with moving `X` kits from one birth doe to one foster doe, while keeping the data model ready for rare split-foster cases (e.g., 3 kits to Doe B and 2 kits to Doe C).

### 4. Mixed-Breed, Homestead & Outcross Stock (Open Design)
- Rigid "mixed breed" labels are intentionally left open for now so they don't fight real-world breeding-up rules—such as ARBA allowing an outcross (e.g., Satin into New Zealand) to be bred back for three generations until the outcross drops off the 3-generation pedigree. Provisional size/class options may be added later once this flow is designed cleanly.

### 5. Pedigree Printing & Non-Blocking Guidance
- **Practical Print Flow:** Pedigrees open via Print/HTML so the user can print or save a PDF through their device's own print dialog.
- **Supportive, Never Bossy:** Missing optional fields (such as an ARBA number, weight, or ancestor detail) never block printing. Instead, the app stays encouraging and educational—offering gentle hints and an easy jump back to the animal's profile if the user wants to fill them in.

### 6. Herd Lifecycle: Active, Cull & Archive
- **Active by Default:** The herd list shows active animals by default.
- **Soft Cull vs. Hard (Terminal) Cull:** Two-step tracking distinguishes animals flagged for sale (*soft cull* → sold) from animals flagged for freezer/butcher (*hard/terminal cull* → processed).
- **OPFS Archiving:** Archived animals can be offloaded into local archive storage to free active memory without breaking descendant pedigrees.

### 7. Reminders & Two-Way Calendar Sync
- Breeding entries offer automatic default and species-specific tasks surfaced on Home and Species views, with `.ics` export and planned two-way Google Calendar OAuth sync (both pushing barn tasks out and pulling quick notes back in).

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & UX Guardrails
- **Cold-Start Onboarding:** Lead `GettingStartedScreen` with a brief plain-English value summary plus a one-tap sample-rabbits explore shortcut alongside full barn setup, without requiring users to complete multiple steps just to preview the app.
- **Core vs. Module Gating:** Never hide import/export, backups, `WipedStorageRecoveryModal`, or stability controls behind optional module toggles. Keep `GettingStartedScreen` and core herd/breeding/task/pedigree flows accessible by default.
- **Fostering Data Integrity:** Separate `geneticDamId` (pedigree lineage) from foster/nursing assignment; design foster records so 1-to-1 doe kit counts can extend to multi-doe splits without schema breakage.
- **Pedigree Print/HTML:** Keep `Print / HTML` non-blocking for incomplete records; surface missing optional fields as gentle, actionable links back to the animal editor.
- **Cull & Archive States:** Preserve soft-cull (`sell` intent → sold) vs. terminal-cull (`butcher` intent → processed) semantics and ensure OPFS-archived ancestors remain resolvable for pedigree trees.
- **Lookup Consistency:** Reuse the existing task animal-display preference (`full name` / `short name` / `ear number`) rather than inventing a separate naming preference for Quick-Entry.
