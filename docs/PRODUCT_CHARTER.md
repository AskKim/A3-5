# The Free Pedigree Project — Product Charter

## PART 1 — FOR HUMANS

### Why This Exists

Your barn records belong to you. Not to a software company, not to a subscription tier, and not to an app that might vanish from your phone next year.

The Free Pedigree Project started with a simple, frustrating experience: over a year of carefully kept rabbitry records trapped inside an unsupported app with no way to export them. When an app stops working or shuts down, breeders, homesteaders, and young exhibitors shouldn't lose their herd history.

This project is a personal gift back to the pedigreed livestock and rabbit community—built to make sure no one's records are ever held hostage again.

### Who It's For

- **4-H and FFA Youth:** Free, approachable record-keeping and show-ready pedigrees without paywalls or subscriptions.
- **Homesteaders and Small Breeders:** Practical herd management that respects both full-pedigree breeders and families raising meat, fiber, or backyard rabbits.
- **Non-Technical Users First:** Written in plain English, without computer jargon. If you can tap a form on your phone, you can use this app.

### Our Promises: Your Data, Forever

1. **Zero Lock-In:** Your records stay in plain, readable formats you can export, back up, or move anytime.
2. **Offline-First in the Barn:** Everything essential works without cell service or Wi-Fi. External connections—like syncing to your own calendar, saving to a cloud folder, or sharing a file—only happen when you explicitly ask for them.
3. **No Central Server, No Tracking:** There is no company server holding your herd book, no account required, no ads, and no background tracking. Even optional anonymous usage counts are off the table during early releases.
4. **Never Lose What You Already Own:** When you bring records in from a spreadsheet or another app, we map the fields we support, help you match your columns, and safely keep any extra notes or columns you brought with you—so data you already own is never thrown away just by switching to us.

### How We Build: Rabbitry-First & Real-World Standards

- **Rabbitry First:** We are building out the complete rabbitry experience first—breeding logs, kindling calendars, cage cards, genetics, and pedigrees—before expanding other species deeply. (Other species slots exist in the background so multi-species herd-book imports always have a safe place to land.)
- **Helpful Standards Without Gatekeeping:** Pedigree sheets follow familiar ARBA-style layouts and auto-fill registration fields when you have them, while never blocking homesteaders or 4-H members from printing clean, honest pedigrees with partial or simple records. *(Open design item: giving homesteaders a clear way to mark mixed-breed or unpedigreed stock.)*
- **US Standards First, International Next:** Initial releases use American English and US registry conventions (with easy unit toggles per species). International registries—such as BRC and European standards—and translations will follow once the core rabbitry experience is rock-solid.
- **Built for Real Phones and Barn Hands:** Designed to run smoothly on everyday mid-range phones without leaving older phones behind, balancing detailed management views with a future large-button **Barn Quick-Entry** mode made for cold weather and gloved hands.

### Ecosystem & Roadmap

As the project matures, it is growing toward a simple, modular family of tools:

1. **Full Pedigree:** Two-tier experience—a clean, welcoming **Getting Started** view for everyday breeding and pedigrees, plus opt-in power modules as your barn grows.
2. **Pedigree Mini / Express:** A lightweight, show-side companion for quick pedigree generation and sharing via QR code, PDF, or email, built on the same record format as Full Pedigree.
3. **Standalone Engine:** The underlying offline-first storage and sync toolkit, separated cleanly so other community tools can share the same reliable foundation.

**Key Milestones:**
- **Alpha (V3–V4):** Modularity baseline, real-world barn testing ("dogfooding"), and clean separation of the core engine.
- **Beta:** Locked, forward-compatible database structure—meaning your records will always carry forward safely through future updates.

### Open Source & Stewardship

- **Licensing:** Published under **AGPL-3.0-or-later**, with every contribution dual-licensed inbound so the project or its underlying engine can also ship under **Apache-2.0** — needed to work closely with Apache-2.0 public-interest tooling such as USDA's, and for mobile-store builds.
- **Stewardship:** Steered directly by the founder during Alpha to keep the vision focused and cohesive, opening up to broader community contributors around Beta.

---

## PART 2 — FOR AI / DEVELOPERS

### Product & Design Guardrails

- **Plain-English Public Copy:** Public-facing UI strings, help text, and charter prose must avoid technical jargon (no "PWA", "IndexedDB", "OPFS", "WASM", or CI/architecture terms in user-facing copy).
- **Rabbitry-First Positioning:** Do not lead public copy with "11 species". Multi-species definitions exist so herd-book imports never drop records; rabbitry is the primary, actively polished experience.
- **Zero Telemetry & Zero Central Server:** Do not add analytics, telemetry beacons, or remote server dependencies. External integrations (calendar, cloud folders, OS share) must be strictly user-initiated. Even an opt-in external-tool ID is deferred until post-`1.0`.
- **Lossless Import Principle:** Importers must map supported fields, assist with column/row mapping, and preserve unmapped fields/notes for viewing or future remapping rather than silently discarding user data.
- **Best-Effort Pedigree Generation (No Gatekeeping):** Auto-populate ARBA-inspired fields when present, but never block PDF/print pedigree generation when breeder registration numbers, ear numbers, or full ancestor chains are absent.
- **Two-Tier & Barn-Ready UI:** Keep default/Getting Started workflows uncluttered while allowing opt-in power modules; design mobile-first for mid-range devices and preserve room for a high-target-size **Barn Quick-Entry** mode.
- **Forward-Compatible Data at Beta:** Schema and migration contracts lock at Beta so user herd books always migrate forward cleanly across releases.
