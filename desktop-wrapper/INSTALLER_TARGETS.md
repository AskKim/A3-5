# Desktop Wrapper Installer Targets

Packaging blueprint for wrapping the compiled React + Vite + TypeScript PWA (`dist/`) into offline desktop installers without adding desktop runtime dependencies to the core web repository.

| Platform | Target Format(s) | Preferred Runtime | Storage Directory |
| :--- | :--- | :--- | :--- |
| **Windows 10/11 (x64, arm64)** | `.msi` / NSIS `.exe` | Tauri (WebView2) or Electron | `%LOCALAPPDATA%\org.askkim.pedigree\` (admin-test: `%LOCALAPPDATA%\org.askkim.pedigree.admintest\`; portable: `sandboxes\` beside the exe) |
| **macOS 12+ (Universal)** | Signed & notarized `.dmg` / `.app` | Tauri (`WKWebView`) or Electron | `~/Library/Application Support/<AppId>/` |
| **Linux (x64, arm64)** | `.AppImage`, `.deb` | Tauri (WebKitGTK) or Electron | `$XDG_DATA_HOME/<AppId>/` |

## Packaging Guardrails
1. Bundle the static Vite build (`npm run build -- --base=/`) directly into desktop app resources for 100% offline launch.
2. Keep all UI, state, and business logic inside the React PWA; desktop wrapper code is strictly limited to window lifecycle, native printing, OS file dialogs, and atomic local storage IPC.
3. Keep `package.json` in the core web repository free of `electron` or `@tauri-apps/*` dependencies.
4. **Admin-test debug build (test-only):** `.github/workflows/build-windows-admin-test.yml` is a manual, test-only caller of the shared `.github/workflows/reusable-windows-installer.yml` workflow with `dev-pages-repo: AskKim/A3-5` and the admin-test config, so Admin is always active and the build is `noindex`. Start it from Actions on `AskKim/A3-5` → **Build Windows Admin-Test Portable** → Run workflow; download the `windows-admin-test-portable` artifact. It never publishes a release, tag or deploy. The three artifact names start with `windows-admin-test-` so they cannot be mixed with the keeper installer. The keeper caller keeps Admin hidden and never sets `DEV_PAGES_REPO`.
5. **Uninstall leaves app data in place (keeper-facing):** uninstalling removes the app only. Records stay in `%LOCALAPPDATA%\org.askkim.pedigree\` (or `sandboxes\` beside the exe for a portable copy) for a reinstall. To remove them, use the erase-everything box at the bottom of Settings before uninstalling, or close the app and delete that folder by hand. The uninstaller does not delete app data.
6. **Unsigned installer warning (keeper-facing):** the Windows NSIS `.exe` and `.msi` are not code-signed yet. Windows SmartScreen says "Windows protected your PC" with "Unknown publisher"; choose **More info**, then **Run anyway**. The build workflow has no signing step and adds no checksum to its artifacts; both stay open until a certificate and a signing step exist.
