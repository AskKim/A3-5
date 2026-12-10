# Backup, Recovery & Peace of Mind Specification

## PART 1 — FOR HUMANS

- **"Two Is One, One Is None":** Local phone backups can be lost with the phone—when online, gently nudge users to keep a second copy off-device (email or Google Drive).
- **Multi-Format Safety Net:** Keep **Complete Archive (ZIP)**, **JSON**, and **SQLite** exports available so core records can always be rescued if one format fails.
- **Device Transfer:** Keep backup import/restore obvious on Getting Started for moving to a new phone/tablet (bridging until optional cloud-folder sync).
- **Calm Recovery & Self-Rescue:** Attempt automatic recovery in plain English without blaming or tech jargon; if it fails, link directly to Settings self-rescue and diagnostics tools.

---

## PART 2 — FOR AI / DEVELOPERS

### Implementation & Recovery Guardrails
- **Multi-Format Exports:** Preserve Complete Archive (ZIP), JSON, and SQLite export/restore paths; never remove a fallback format.
- **Off-Device Guidance:** Surface "two is one, one is none" reminders (email/cloud) without telemetry or violating offline-first.
- **Jargon-Free Recovery:** Keep `WipedStorageRecoveryModal` free of `IndexedDB`/`OPFS` jargon and link to Settings self-rescue when auto-recovery fails.
- **Device Transfer Entry:** Keep `GettingStartedScreen` import positioned for device migration as well as initial onboarding.
