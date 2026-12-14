# V4 Concept 4 — The Android Shell Anyone Can Adopt

**Status:** a proposal for V4, not a commitment, and concept only. Row `X3` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run, and
`android-wrapper/` stays in this repository. The rules this page proposes are listed on
[`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

The Android app is a thin shell around the website: it shows our page and adds the few things a phone can
do that a browser cannot — print, save a file, open a file someone shared, keep a reminder, go back, and
use the phone's own database.

**One page that lists the whole deal.** Today those abilities are spread across the Kotlin code. A
person adopting the shell should read one page: every action the page can ask the phone for, the
arguments it sends, and what it gets back. That page is the contract. If the contract and the code
disagree, the check fails.

**One settings file.** Names, ids, the link format, the smallest Android version, the address the page
is loaded from — all of it is written once, in a settings file, and the build reads it. Today a change
means editing several files and hoping they agree.

**Setting it up for a different app is a copy and a settings edit**, not a rewrite.

**Honest placeholders.** The desktop and Apple shells are not built. Each says so in its own file and
imports nothing it does not use.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X3` — standalone bridge contract and one wrapper config, a green slice in one run. It edits
this repository only: `M5` does not extract `android-wrapper/`, so the Kotlin source and the APK
workflow stay here.

**Paths.** Write `android-wrapper/BRIDGE_CONTRACT.md`: the bridge object name and every method with its
arguments and return envelope — Google OAuth through Chrome Custom Tabs (`OAuthBridge`), `FileProvider`
export and save (`FileAndExportBridge`), share and open-with ingress (`IncomingFileBridge`), print
(`PrintBridge`), reminders, back navigation, and native SQLite routing through `IStorageAdapter`. State
the two rules that make it standalone: transport is plain `window.<bridgeObject>` messaging carrying a
JSON envelope, and a host web app may implement only the subset it names.

Move every build-time choice into `android-wrapper/wrapper.properties`, documented as a table in
`android-wrapper/README.md`: app name, application ID and namespace, deep-link scheme, OAuth redirect
URI, `minSdk`, asset host, bridge object name, debug Pages host and path prefix. Keep Pedigree's current
values as the committed defaults so the APK workflow stays repeatable. Keep `desktop-wrapper/`,
`ios-wrapper/` and `apple-wrapper/` as honestly marked placeholders, each with its `BRIDGE_CONTRACT.md`
stub and no dead import.

**The checks.** `scripts/verify-bridge-contract.ts` sits beside the existing `scripts/verify-android.ts`,
whose `BRIDGE_CONFORMANCE_SPEC` already names the methods, and proves both sides name the same methods.
`scripts/verify-wrapper-config.ts` proves `app/build.gradle.kts`, `AndroidManifest.xml` and
`res/values/strings.xml` cannot hardcode a value the properties file owns, including the `OPEN_ROUTE`
shortcut action and the theme style name. Acceptance also requires `scripts/verify-android.ts` to stay
green.

**Deploy facts, restated because this row reads deploy plumbing.** The dev deploy can never reach the
live repo: `deploy-pages.yml` fails its first step when the repository is `AskKim/Pedigree`. The live
deploy stays manual — the owner presses it, and no agent dispatches, retargets or edits it. This row
touches no `.github/workflows/` file and no `release` branch, and it changes neither deploy script's
behaviour.

**Out of scope.** Any `.github/workflows/` edit; the `release` branch; a new bridge method; deleting or
retargeting `configure-pages`, `upload-pages-artifact` or `deploy-pages`; a real iOS or desktop shell.
