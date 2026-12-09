# The Free Pedigree Project — Product Charter

## PART 1 — FOR HUMANS

Your barn records belong to you—never to a company, subscription, or server. Built for **4-H/FFA youth**, **homesteaders**, and **small breeders** in plain English, this project ensures no one's herd history is ever trapped in an unsupported app again.

### Promises
1. **Zero Lock-In:** Export, back up, or move records anytime in plain, readable formats.
2. **Offline-First:** Everything essential works without cell/Wi-Fi. External actions (calendar, cloud folder, share) run only when you ask.
3. **No Central Server, No Tracking:** No accounts, ads, or background tracking (even opt-in usage counts are off before `1.0`).
4. **Never Lose Imported Data:** Map supported fields, help match columns, and keep extra notes/columns on the record.

### How We Build
- **Rabbitry-First:** Polish the full rabbitry workflow first; other species slots exist quietly so multi-species imports always land safely.
- **Helpful Standards, No Gatekeeping:** ARBA-style pedigree layouts auto-fill registration fields when present, but never block printing partial/homestead records (mixed-breed marking stays an open design item).
- **US First, International Next:** American English and US registry conventions first (with per-species unit toggles); BRC/European standards and translations follow.
- **Real Phones & Barn Hands:** Fast on everyday mid-range phones, balancing full views with a planned large-button **Barn Quick-Entry** mode for gloved hands.

### Ecosystem & Stewardship
- **Tools:** (1) **Full Pedigree** (welcoming **Getting Started** view + opt-in power modules), (2) **Pedigree Mini / Express** (lightweight show-side QR/PDF/email companion on the same record format), (3) **Standalone Engine** (shared offline-first storage/sync toolkit).
- **Milestones:** **Alpha (V3–V4)** modularity, dogfooding, engine extraction → **Beta** forward-compatible schema lock.
- **License & Governance:** **AGPL-3.0-or-later** with inbound **Apache-2.0** dual-licensing (for USDA/public-interest interop and mobile-store builds). Founder-steered in Alpha; opens to community contributors around Beta.

---

## PART 2 — FOR AI / DEVELOPERS

### Product & Design Guardrails
- **Plain-English Copy:** Zero technical jargon (`PWA`, `IndexedDB`, `OPFS`, `WASM`, CI/architecture terms) in user-facing UI or help text.
- **Rabbitry-First Positioning:** Never lead public copy with "11 species"; multi-species defs exist so imports never drop records.
- **Zero Telemetry / Central Server:** No analytics, beacons, or remote server dependencies; external integrations (calendar, cloud folders, OS share) must be strictly user-initiated; opt-in external-tool ID deferred past `1.0`.
- **Lossless Imports:** Map supported fields, assist column/row mapping, and preserve unmapped fields/notes for viewing/remapping.
- **Best-Effort Pedigrees:** Auto-fill ARBA fields when present; never block PDF/print when registration/ear/ancestor fields are missing.
- **Two-Tier & Barn-Ready UI:** Keep default/Getting Started uncluttered behind opt-in power modules; mobile-first for mid-range devices; preserve room for high-target **Barn Quick-Entry**.
- **Beta Schema Lock:** Freeze schema and forward-migration contracts at Beta.
