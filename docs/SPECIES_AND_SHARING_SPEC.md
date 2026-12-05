# Multi-Species Rollout & Buyer Handoff Specification

## PART 1 — FOR HUMANS

This guide captures two core principles: how new species and specialized modules are added responsibly, and what leaves your barn when you sell or transfer an animal.

### 1. The Real-Breeder Data Rule (Species & Specialized Modules)
- **No Guessing:** We do not build or pretend to support a new species—or even a specialized module inside a species—without real breeder data, real sample pedigrees, and a real breeder willing to test and guide it.
- **Likely Order After Rabbits:**
  1. **Goats:** Backed by real HerdBoss records, photos, and sample pedigrees from an active tester.
  2. **Cavies (Guinea Pigs):** Close fit under the ARBA umbrella alongside rabbits.
- **Applies to Specialized Modules Too:** Features like **Wool** (fiber harvest/grading) or **Commercial Production** rabbitries wait until an active breeder who already collects that data shares what they track and provides sample records.

### 2. Buyer Handoff: Offline QR, Printed Pedigrees & Full Transfers
- **Offline QR Code (Show Barn Workaround):** At fairgrounds and shows with no Wi-Fi or cell service, a QR code lets the buyer scan the essential animal + standard **3-generation ARBA-class pedigree** on the spot so they never leave empty-handed. Where space allows, **known/suspected carrier flags** (such as lethal mutations or outcross coat genes like Satin/Rex in a New Zealand) take priority over squeezing in a 4th generation.
- **Honest Genetic Tracking on Printed Pedigrees:** Do **not** force carrier/genetic-defect flags onto printed registration pedigrees—otherwise breeders will avoid entering honest genetic data into their own records. Keep the data safe in the app and let the user choose what prints.
- **Full Animal Export File (Evans-Style):** When sending a full single-animal export file (paired with email or direct transfer), include the full animal record so another user of the app receives everything—with a **toggle to include or omit photos** so email attachments stay within size limits.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Sharing Guardrails
- **Real-Data Gate for Species & Modules:** Do not invent schemas or workflows for unchampioned species (or specialized modules like Wool / Commercial Production) without real breeder sample records.
- **QR Payload Budget:** Target a compact 3-generation standard pedigree payload for offline show-barn QR codes; prioritize carrier/genetic-risk flags ahead of 4th-generation expansion if space permits.
- **Non-Forced Pedigree Carrier Printing:** Store genetic carrier/defect flags on the animal record, but never force them onto printed/registration pedigrees.
- **Single-Animal Transfer & Photo Toggle:** Support full single-animal record export (modeled on Evans-style completeness) with an explicit `includePhotos` toggle to keep email payloads manageable.
