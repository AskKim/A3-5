# Backup, Recovery & Peace of Mind Specification

## PART 1 — FOR HUMANS

Because The Free Pedigree Project stores your herd book on your own device with no central server or support desk, protecting your records has to be simple, dependable, and built for real life.

### 1. "Two Is One, and One Is None"
- **More Than One Place:** Saving a backup only to your phone's local storage leaves your records at risk if the phone is lost or broken.
- **Gentle Online Nudges:** Once a user is online, gently encourage them to keep a second copy somewhere off-device—such as emailing a copy to themselves or saving it to their own Google Drive or cloud folder.

### 2. Multiple Backup Formats for Real-World Recovery
- **Complete Archive + JSON + SQLite:** Keep all three export options available. If a full bundle ever fails to restore in a pinch, having JSON or SQLite means users can still rescue their core herd records ("something is better than nothing").

### 3. Moving to a New Device
- **Clear Onboarding Path:** On the Getting Started screen, make importing/restoring a backup obvious for anyone moving from another phone or tablet, bridging the gap until future optional cloud-folder sync exists.

### 4. Calm Recovery & Self-Rescue Tools
- **Gentle First, Never Blaming:** When browser storage is cleared or damaged, attempt automatic recovery calmly in plain English—without technical jargon.
- **Self-Rescue Panel:** Because there is no paid support team, if automatic recovery fails, give the user a clear link to the Settings self-rescue and diagnostics tools so they have another avenue to recover and get back to work.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Recovery Guardrails
- **Multi-Format Exports:** Preserve Complete Archive (ZIP), JSON, and SQLite export/restore paths; never remove a fallback format in the name of UI simplification.
- **Off-Device Guidance:** Surface "Two is one, one is none" backup reminders that encourage off-device copies (email/cloud) without violating offline-first or adding telemetry.
- **Plain-English Recovery & Self-Rescue Link:** Keep `WipedStorageRecoveryModal` free of storage jargon (`IndexedDB`/`OPFS`) in user-facing copy, and include a clear escape hatch to Settings self-rescue tools when automated recovery fails.
- **Device Transfer Entry:** Keep `GettingStartedScreen`'s import flow clearly positioned for device migration as well as initial herd-book onboarding.
