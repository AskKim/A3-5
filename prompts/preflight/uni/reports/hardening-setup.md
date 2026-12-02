# One-Time Hardening Baseline | 2026-12-02 | freebuff

## Verdict
FLAG (flagged=3 unresolved=3) — `docs/THREAT_MODEL.md` exists, all nine required sections are present
and the CSP, parser and fixture facts check out; three wording gaps make the baseline claim more than
it measured. It was verified in place, not regenerated.

## Inventory

**Method:** every number below comes from a command run in this sweep (grep over `src/`, plus file
reads). No browser or dev server was needed.

| Question | Command | Result |
| --- | --- | --- |
| Egress hosts | `grep -rhoE "https://[a-z0-9.-]+" --include=*.ts --include=*.tsx src/ \| sort -u` | 65 distinct hosts, of which 19 are the synthetic fixtures §4 names (`example.org/.com/.test`, `workspace.local`, `app.test`, `evil.example`, `*.example`, …) |
| HTML sinks | `grep -rn "innerHTML\|dangerouslySetInnerHTML\|document.write\|outerHTML" --include=*.ts --include=*.tsx src/ \| grep -v __tests__` | 2 live sink assignments, both `src/components/PrintPreviewModal.tsx` (read at :674, write at :723 through `sanitizePrintStageHtml`); no `dangerouslySetInnerHTML`, no `document.write` |
| Dynamic code | `grep -rn "\beval(\|new Function(" … src/` | 0 |
| ZIP readers | `grep -rln "unzipSync\|zipSync" --include=*.ts src/` | 8 non-test files (see Unresolved) |
| Importer inventory | `ls src/domain/importers/` | 8 modules, matching §6, plus `README.md` |
| CSP | `grep -rn "Content-Security-Policy" index.html public/ src/` + `vite.config.ts` | shipped from the build only: `cspMetaPlugin` imported at `vite.config.ts:17`, applied at :569 — §8 is accurate |
| Share-target parser | `grep -n "share-target\|share_target" src/sw.ts` | `manifest` declares `share_target` with `POST`; handler documented at `src/sw.ts:9-14` — §6's row is real |

**Sections verified in `docs/THREAT_MODEL.md` (181 lines):** 1 assets, 2 adversaries, 3 trust
boundaries, 4 egress allowlist, 5 HTML-sink budget, 6 untrusted parsers, 7 advisory pointer, 8 CSP
posture, 9 must-hold properties, plus the owner-settings table. The file still declares itself durable
and outside the finished-plan deletion rule, as the step requires.

## Unresolved

| Finding | Severity | Owner action that closes it |
| --- | --- | --- |
| §5 says "6 `innerHTML` / `dangerouslySetInnerHTML` occurrences across 4 non-test files (`PrintPreviewModal.tsx` ×2, `MarkdownLite.tsx`, `suggestionsBacklog.ts`)". Measured: 2 live sink assignments, both `PrintPreviewModal.tsx`; the `MarkdownLite.tsx:11` and `suggestionsBacklog.ts:348` hits are comments saying those files deliberately have no such sink. The budget therefore overstates its own measurement, which weakens it as a ratchet | LOW | Restate §5 as "2 live sinks in 1 file + 2 comment mentions", so a real third sink is visible as growth |
| §6 names three ZIP readers, but 8 non-test files call `zipSync`/`unzipSync`: `backupArchive.ts`, `backupVault.ts`, `supportBundle.ts`, `exporters/registry.ts`, `promptRegistry.ts`, `engine/primitives/crypto.ts`, `engine/primitives/sanitization.ts`, `features/backup-vault/portableVault.ts`. §6 is a reader list, not every call site | LOW | Either extend §6 to every call site, or add one line saying the primitives are covered through their callers, so a later sweep does not read the list as exhaustive |
| §4's catch-all row reads "manufacturer and retailer sites", but the measured reference-link set also includes university and extension pages (`uoguelph.ca`, `www.uoguelph.ca`, `extension.psu.edu`, `agrilifeextension.tamu.edu`, `www.rvc.ac.uk`, `www.wur.nl`, `www.vet.cornell.edu`, `www.sydney.edu.au`) | LOW | Widen the row to "manufacturer, retailer, veterinary, university and government reference pages" so must-hold property 1 can be checked literally |

No critical, high or medium finding: the egress set still contains no font, analytics or third-party
script origin, and no new untrusted parser appeared unlisted.

## Files Changed
None — report-only sweep; the baseline was verified in place, not rewritten.

SEVERITY: crit=0 high=0 med=0 low=3 info=0
