# `fastlane/` — Play Store Listing

Plain text that fastlane uploads with the Android release. Nothing here is read by the web app or the
build; it is the storefront copy for the APK in `android-wrapper/`. The upload tooling lives outside
this folder — the repo carries the listing metadata, not a `Fastfile`.

| Path | Contains |
| --- | --- |
| `metadata/android/en-US/title.txt` | The store title. |
| `metadata/android/en-US/short_description.txt` | The one-line summary (Play limit: 80 characters). |
| `metadata/android/en-US/full_description.txt` | The full listing description. |
| `metadata/android/en-US/changelogs/1.txt`, `2.txt` | Release notes, one file per version code. |
| `metadata/android/en-US/images/` | The store listing's artwork: `icon.png`, `featureGraphic.png` and `phoneScreenshots/`. |

## Rules

- **No app code here.** Nothing in this folder is bundled or imported; it ships to the store, not to
  the user's device.
- **Version notes match the release.** A new changelog file is added when `versionCode` in
  `android-wrapper/app/build.gradle.kts` moves; `npm run verify:android` checks the version pair.
