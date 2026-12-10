# Multi-Species Rollout & Buyer Handoff Specification

## PART 1 — FOR HUMANS

- **Real-Breeder Data Rule:** Never guess schemas for new species or specialized modules (**Wool**, **Commercial Production**) without real breeder data, sample pedigrees, and an active tester. Likely order after Rabbits: (1) **Goats** (HerdBoss samples/photos), (2) **Cavies** (ARBA-adjacent).
- **Offline Show QR:** At shows without signal, scan an essential animal + standard **3-generation ARBA-class pedigree**; prioritize **known/suspected carrier flags** (lethal mutations, outcross coat genes) over a 4th generation when space is tight.
- **Carrier Tracking on Printed Pedigrees:** Never force carrier/genetic-defect flags onto printed registration pedigrees—keep data safe in-app and let the breeder choose what prints.
- **Full Animal Export:** Single-animal transfer exports the complete record with an **include/omit photos** toggle for email size limits.
- **View-Only Cage Card QR (Future):** For-sale/show-coop cards print a **view-only QR** (never triggers import) with user-selected details and optional **breeder-prefix pedigree view**.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Sharing Guardrails
- **Real-Data Gate:** Do not invent schemas/workflows for unchampioned species or specialized modules (Wool, Commercial Production) without real breeder sample records.
- **QR Modes & Budget:** Support (1) importable 3-generation standard pedigree QR (carrier/genetic-risk flags prioritized over 4th-generation expansion), and (2) view-only cage-card QR (user-selected attributes + optional breeder-prefix summary; never triggers import).
- **Non-Forced Carrier Printing:** Store carrier/defect flags on the animal record; never force them onto printed/registration pedigrees.
- **Single-Animal Export:** Export complete single-animal record with an explicit `includePhotos` toggle.
