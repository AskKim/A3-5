# Windows shell updater — release signing and real-Windows checks

The Windows shell checks for updates on launch and installs one only when the keeper presses
**Install Update & Restart** and the app is idle: no save in flight, no open dialog, no print job
and no running import.

## Keys

- The **public key** lives in `desktop-wrapper/src-tauri/tauri.conf.json` (`plugins.updater.pubkey`).
  It is minisign public key text, base64-encoded as Tauri expects.
- The **private key** must never be committed and never be pasted in chat. The key pair for the
  public key in `tauri.conf.json` was generated with the Tauri CLI:

  ```sh
  npx @tauri-apps/cli@2.13.1 signer generate -w ~/.tauri/pedigree-updater.key
  ```

  The generated private key is held outside the repository. The development copy was placed at
  `desktop-wrapper/updater-signing.key` (git-ignored). Move it into a safe place and delete that
  working copy. Store its contents as the GitHub Actions secret `TAURI_SIGNING_PRIVATE_KEY` (and
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has a password) in `AskKim/A3-5`.
  The same key must be passed to the manual signing command below as
  `TAURI_SIGNING_PRIVATE_KEY_PATH` (or loaded into `TAURI_SIGNING_PRIVATE_KEY`).
- If the key is lost, no installed copy can receive another update; generate a new pair only with
  Kim's word and publish a new installer that carries the new public key.

## Signing one release

The installer workflow keeps uploading unsigned build artifacts and never publishes. A release
signs the NSIS installer by hand and publishes a signed `latest.json` beside the installer. The
endpoint in `tauri.conf.json` is:

```
https://github.com/AskKim/A3-5/releases/latest/download/latest.json
```

1. Build the NSIS installer (`.github/workflows/build-windows-installer.yml` or
   `cargo tauri build --bundles nsis` from `desktop-wrapper/`).
2. Sign the NSIS setup `.exe` with the app version embedded in the signature. `--app-version` is
   required because `requireSignedVersion: true` is set in `tauri.conf.json`:

   ```sh
   export TAURI_SIGNING_PRIVATE_KEY_PATH="$HOME/.tauri/pedigree-updater.key"
   export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""   # if the key has a password
   npx @tauri-apps/cli@2.13.1 signer sign \
     --app-version 0.1.0-alpha.4 \
     "Free Pedigree Project_0.1.0-alpha.4_x64-setup.exe"
   ```

   That writes `Free Pedigree Project_0.1.0-alpha.4_x64-setup.exe.sig`. The `.sig` file is the
   base64 signature string, not a path.
3. Publish a GitHub Release (or any HTTPS host serving the same files) with the NSIS installer and
   `latest.json`:

   ```json
   {
     "version": "0.1.0-alpha.4",
     "notes": "What changed in this build.",
     "pub_date": "2026-12-18T12:00:00Z",
     "platforms": {
       "windows-x86_64": {
         "signature": "<contents of the .sig file>",
         "url": "https://github.com/AskKim/A3-5/releases/download/v0.1.0-alpha.4/Free%20Pedigree%20Project_0.1.0-alpha.4_x64-setup.exe"
       }
     }
   }
   ```

   The signature covers the installer bytes and the signed app version. An unsigned manifest, a
   missing signature, a different installer or a version that does not match the signed version is
   refused by the shell and the updater plugin; nothing is installed. The portable zip cannot
   update in place and reports `portable`; a keeper using the portable copy replaces the zip.

## Safety gate before install

The main-window updater script (`desktop-wrapper/src-tauri/src/desktop_update.js`, embedded in the
shell's initialization script so it adds no Vite chunk or precache entry) holds the install while
any of these is true:

- the Web Lock `pedigree_db_write_v1` is held or pending (a database save or migration is in
  flight; the check fails closed as `saving` if the Locks API is unavailable),
- the importer's DOM marker `data-pedigree-importing="1"` is set (an import is running),
- an open `[role="dialog"]` exists,
- a print job or print window is open,
- the shell reports `print`, `dialog` or `applying` busy from `bridge_update_busy`.

The shell also refuses `bridge_update_apply` when a `print-*` window or native Save dialog is open,
and re-checks after the download before it starts the installer. The script starts on launch,
stays silent on `none`, `portable`, `offline` or a failed check, and only calls
`bridge_update_apply` after the keeper presses the enabled **Install Update & Restart** button.

## Real-Windows checklist

Kim has done real Windows runs of the shell, and more are coming. Work through this checklist on
each run; it covers what is checked on real Windows and what comes next for the updater. Record
each result and the installer/`latest.json` checksums in the state page
(`agent/archive/state/windows-shell-updater-1-2026-12-18.md` in `AskKim/buffy`):

1. **Build two installers on a Windows runner:** an older build (for example the current
   `0.1.0-alpha.3`) and a newer one with the version raised in `package.json` and `Cargo.toml`
   (for example `0.1.0-alpha.4`, WiX `0.1.0.4` if the MSI is used). Keep the older NSIS installer.
2. **Install the older build** on Windows 11 with the bundled WebView2. Open the app and confirm
   that with no update published it shows no update line and the Admin build stamp shows
   "Windows app updates are checked on launch. A signed update shows an update line in the app."
3. **Reject tampering first:** publish `latest.json` with a missing signature, then with a
   signature copied from a different file. Confirm the app shows no update line (or logs a failed
   check) and never installs.
4. **Publish the signed newer release:** sign the newer NSIS `.exe` with
   `signer sign --app-version 0.1.0-alpha.4`, put the `.sig` contents in `latest.json`, publish it
   at the configured HTTPS endpoint (a local HTTPS server or a release asset works for the proof;
   the URL must match `latest.json` and be HTTPS).
5. **Check on launch:** close and reopen the older installed app. It must show one line:
   `Update 0.1.0-alpha.4 is ready`, with an enabled **Install Update & Restart** button.
6. **Idle gate:** with the update line visible, open a dialog, start an import, start a print job or
   trigger a save. Confirm the line says it is waiting for that activity and the button is disabled.
   Close or finish it and confirm the button enables without a restart.
7. **Apply:** press **Install Update & Restart** while idle. Confirm the installer runs, the app
   restarts on `0.1.0-alpha.4`, and the build stamp shows the new version. Confirm the keeper's
   records (sandbox) survived.
8. **Offline:** disconnect the network, reopen the app, and confirm there is no error and the Admin
   build stamp keeps the no-waiting-update text.
9. **Record each result:** write the result and the installer/`latest.json` checksums in the state
   page.
