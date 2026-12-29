//! Thin Tauri v2 Windows shell for The Free Pedigree Project.
//!
//! The shell serves the existing built `dist/` (built with `npm run build -- --base=/`) from
//! Tauri's embedded asset protocol. It owns only window lifecycle, the tray and the bridge
//! commands named in `desktop-wrapper/BRIDGE_CONTRACT.md`.

use base64::Engine as _;
use serde_json::json;
use std::fs;
use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener, UdpSocket};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::UpdaterExt;

mod jumplist;
mod oauth_loopback;
mod sandboxes;
mod shell_backups;
mod shell_files;
mod shell_naming;
mod shell_phase3;
mod update_gate;

use oauth_loopback::{
    http_response_for_request, is_allowed_oauth_authorize_url, OAuthCallbackPayload,
    OAUTH_LOOPBACK_ADDR, OAUTH_LOOPBACK_REDIRECT_URI, OAUTH_LOOPBACK_TIMEOUT_SECS,
};
use sandboxes::{
    is_backup_destination, is_portable_build, is_valid_sandbox_id, legacy_ebwebview_source,
    migrate_legacy_ebwebview_if_needed, resolve_sandboxes_root, runtime_identifier,
    sanitize_sandbox_id, SandboxEntry, SandboxManifest, SANDBOX_MANIFEST_FILE,
};
use shell_naming::{next_print_window_label, safe_file_name, safe_storage_key};
use update_gate::{is_shell_busy_reason, is_trusted_update_metadata};

/// Static page in `dist/` that shows one document and calls the system print dialog.
/// It never starts the app, so a print never opens the PWA or its storage a second time.
const PRINT_WINDOW_PAGE: &str = "desktop-print.html";

/// One active loopback listener at a time; a new sign-in stops the old one first.
static OAUTH_LISTENER: Mutex<Option<OAuthListener>> = Mutex::new(None);

/// Native save dialogs currently blocking a bridge command (export or sandbox backup).
static NATIVE_DIALOGS_IN_FLIGHT: AtomicUsize = AtomicUsize::new(0);

/// File paths handed to the shell by Windows (file association, Jump List or drag-and-drop).
/// The main window drains them through `bridge_drain_open_files` once the import hub listens.
struct PendingOpenFiles(Mutex<Vec<PathBuf>>);
/// True while an update download/install command is running.
static UPDATE_APPLYING: AtomicBool = AtomicBool::new(false);
/// One local backup at a time (scheduled or on exit).
static BACKUP_IN_FLIGHT: AtomicBool = AtomicBool::new(false);
/// True once an exit backup has hidden the windows and started its worker.
static EXIT_BACKUP_STARTED: AtomicBool = AtomicBool::new(false);

struct NativeDialogGuard;

impl NativeDialogGuard {
    fn enter() -> Self {
        NATIVE_DIALOGS_IN_FLIGHT.fetch_add(1, Ordering::SeqCst);
        Self
    }
}

impl Drop for NativeDialogGuard {
    fn drop(&mut self) {
        NATIVE_DIALOGS_IN_FLIGHT.fetch_sub(1, Ordering::SeqCst);
    }
}

struct OAuthListener {
    stop: Arc<AtomicBool>,
    join: Option<JoinHandle<()>>,
}

fn stop_oauth_listener() {
    if let Ok(mut guard) = OAUTH_LISTENER.lock() {
        if let Some(mut listener) = guard.take() {
            listener.stop.store(true, Ordering::SeqCst);
            if let Some(join) = listener.join.take() {
                let _ = join.join();
            }
        }
    }
}

fn emit_oauth_result(app: &AppHandle, payload: OAuthCallbackPayload) {
    let _ = app.emit_to(
        "main",
        "app://oauth-callback",
        json!({
            "outcome": payload.outcome,
            "code": payload.code,
            "state": payload.state,
            "error": payload.error,
        }),
    );
}

fn run_oauth_listener(app: AppHandle, listener: TcpListener, stop: Arc<AtomicBool>) {
    let _ = listener.set_nonblocking(true);
    let started = Instant::now();
    loop {
        if stop.load(Ordering::SeqCst) {
            return;
        }
        if started.elapsed() > Duration::from_secs(OAUTH_LOOPBACK_TIMEOUT_SECS) {
            emit_oauth_result(
                &app,
                OAuthCallbackPayload {
                    outcome: "error",
                    code: None,
                    state: None,
                    error: Some("sign_in_expired".to_string()),
                },
            );
            return;
        }
        match listener.accept() {
            Ok((mut stream, _addr)) => {
                let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
                let mut buffer = [0u8; 16384];
                let mut read = 0usize;
                loop {
                    match stream.read(&mut buffer[read..]) {
                        Ok(0) => break,
                        Ok(count) => {
                            read += count;
                            if buffer[..read].windows(4).any(|window| window == b"\r\n\r\n")
                                || read == buffer.len()
                            {
                                break;
                            }
                        }
                        Err(_) => break,
                    }
                }
                let request = String::from_utf8_lossy(&buffer[..read]);
                let (response, payload) = http_response_for_request(&request);
                let _ = stream.write_all(response.as_bytes());
                let _ = stream.flush();
                let _ = stream.shutdown(Shutdown::Both);
                if let Some(payload) = payload {
                    if !stop.load(Ordering::SeqCst) {
                        emit_oauth_result(&app, payload);
                    }
                    return;
                }
            }
            Err(err) if err.kind() == std::io::ErrorKind::WouldBlock => {
                thread::sleep(Duration::from_millis(20));
            }
            Err(_) => return,
        }
    }
}

/// Starts desktop sign-in in the system browser and listens once on 127.0.0.1:45871.
///
/// The main webview never navigates to the provider. The listener captures `code` and `state`
/// (or an OAuth error), writes a plain HTML page for the browser, closes, and emits
/// `app://oauth-callback` to the `main` window. Result shape: `BRIDGE_CONTRACT.md` §2.
#[tauri::command]
async fn bridge_oauth_start(app: AppHandle, auth_url: String) -> Result<serde_json::Value, String> {
    if !is_allowed_oauth_authorize_url(&auth_url) {
        return Ok(json!({
            "ok": false,
            "status": "failed",
            "error": "Sign-in URL is not an allowed Google or Microsoft authorize address."
        }));
    }
    stop_oauth_listener();
    let listener = match TcpListener::bind(OAUTH_LOOPBACK_ADDR) {
        Ok(listener) => listener,
        Err(err) => {
            return Ok(json!({
                "ok": false,
                "status": "failed",
                "error": format!(
                    "Port 45871 is already in use or cannot be opened ({err}). Close the other program and try again, or paste an access token."
                )
            }));
        }
    };
    let stop = Arc::new(AtomicBool::new(false));
    let thread_stop = Arc::clone(&stop);
    let thread_app = app.clone();
    let join = thread::spawn(move || run_oauth_listener(thread_app, listener, thread_stop));
    if let Err(err) = app.opener().open_url(&auth_url, None::<&str>) {
        stop.store(true, Ordering::SeqCst);
        let _ = join.join();
        return Ok(json!({
            "ok": false,
            "status": "failed",
            "error": format!("Could not open the system browser ({err}).")
        }));
    }
    if let Ok(mut guard) = OAUTH_LISTENER.lock() {
        *guard = Some(OAuthListener {
            stop,
            join: Some(join),
        });
    }
    Ok(json!({ "ok": true, "status": "started" }))
}

fn incoming_file_envelope(path: &Path) -> Result<serde_json::Value, String> {
    let metadata = fs::metadata(path).map_err(|err| err.to_string())?;
    if !metadata.is_file() {
        return Err("Incoming path is not a file.".to_string());
    }
    if metadata.len() > shell_files::MAX_INCOMING_FILE_BYTES {
        return Err("Incoming file is larger than the shell can hand to the app.".to_string());
    }
    let bytes = fs::read(path).map_err(|err| err.to_string())?;
    let filename = path
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("incoming-file")
        .to_string();
    let mime_type = shell_files::incoming_mime_for_name(&filename);
    let base64_data = base64::engine::general_purpose::STANDARD.encode(&bytes);
    Ok(json!({
        "ok": true,
        "file": {
            "filename": filename,
            "mimeType": mime_type,
            "source": "view",
            "sizeBytes": bytes.len(),
            "base64Data": base64_data,
        }
    }))
}

fn queue_open_files(app: &AppHandle, paths: Vec<PathBuf>) {
    if paths.is_empty() {
        return;
    }
    if let Some(state) = app.try_state::<PendingOpenFiles>() {
        if let Ok(mut guard) = state.0.lock() {
            guard.extend(paths);
        }
    }
    let _ = app.emit_to("main", "app://open-file-ready", ());
}

/// Returns the files the OS handed to the shell since the last drain, one envelope per file.
/// Result shape: `BRIDGE_CONTRACT.md` §2 `bridge_drain_open_files`.
#[tauri::command]
async fn bridge_drain_open_files(app: AppHandle) -> Result<Vec<serde_json::Value>, String> {
    let paths = {
        let state = app.state::<PendingOpenFiles>();
        let mut guard = state.0.lock().map_err(|err| err.to_string())?;
        std::mem::take(&mut *guard)
    };
    Ok(paths
        .iter()
        .map(|path| match incoming_file_envelope(path) {
            Ok(envelope) => envelope,
            Err(error) => json!({
                "ok": false,
                "status": "failed",
                "error": error,
                "filename": path.file_name().and_then(|name| name.to_str()).unwrap_or("incoming-file"),
            }),
        })
        .collect())
}

fn storage_root(app: &AppHandle) -> Result<PathBuf, String> {
    let manager = app.state::<SandboxManager>();
    let guard = manager.inner.lock().map_err(|err| err.to_string())?;
    Ok(guard
        .sandboxes_root
        .join(&guard.manifest.active_id)
        .join("bridge-storage"))
}

fn write_atomic(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_nanos())
        .unwrap_or(0);
    let tmp = path.with_extension(format!("tmp-{stamp}"));
    fs::write(&tmp, bytes).map_err(|err| err.to_string())?;
    fs::rename(&tmp, path).map_err(|err| {
        let _ = fs::remove_file(&tmp);
        err.to_string()
    })
}

/// Save As: validates the filename, decodes the bytes and writes them atomically.
///
/// Cancelling the Save dialog is a quiet no-op, the same as a browser download that is not
/// confirmed. Result shape: `BRIDGE_CONTRACT.md` §2 `bridge_export_binary`.
#[tauri::command]
async fn bridge_export_binary(
    app: AppHandle,
    filename: String,
    _mime_type: String,
    _mode: String,
    base64_data: String,
    byte_length: usize,
) -> Result<serde_json::Value, String> {
    let safe_name = safe_file_name(&filename);
    let bytes = match base64::engine::general_purpose::STANDARD.decode(base64_data.as_bytes()) {
        Ok(bytes) => bytes,
        Err(err) => {
            return Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() }));
        }
    };
    if bytes.len() != byte_length {
        return Ok(json!({
            "ok": false,
            "status": "failed",
            "error": "Export byte length mismatch"
        }));
    }
    let picked = {
        let _dialog_guard = NativeDialogGuard::enter();
        app.dialog()
            .file()
            .set_file_name(&safe_name)
            .blocking_save_file()
    };
    let Some(target) = picked else {
        return Ok(json!({ "ok": true, "status": "canceled" }));
    };
    let path = match target.into_path() {
        Ok(path) => path,
        Err(err) => {
            return Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() }));
        }
    };
    if let Err(err) = write_atomic(&path, &bytes) {
        return Ok(json!({ "ok": false, "status": "failed", "error": err }));
    }
    Ok(json!({ "ok": true, "status": "saved" }))
}

/// Print: opens a visible static print window showing the document and calls the system print dialog.
/// WebView2 does not print a hidden document silently; the keeper sees the print window.
///
/// The window loads `dist/desktop-print.html`, never `index.html`, so the PWA and its storage
/// (SQLite WASM on OPFS, IndexedDB) are not started a second time. The static page closes its own
/// window after the print dialog closes. Result shape: `BRIDGE_CONTRACT.md` §2 `bridge_print_document`.
#[tauri::command]
async fn bridge_print_document(
    app: AppHandle,
    title: Option<String>,
    html_content: String,
    orientation: Option<String>,
) -> Result<serde_json::Value, String> {
    let safe_title = title
        .unwrap_or_else(|| "Print".to_string())
        .replace(['\r', '\n', '\t'], " ")
        .trim()
        .chars()
        .take(160)
        .collect::<String>();
    let print_title = if safe_title.is_empty() {
        "Print".to_string()
    } else {
        safe_title
    };
    let now_millis = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0);
    let label = next_print_window_label(now_millis);

    let page_size = if orientation.as_deref() == Some("landscape") {
        "A4 landscape"
    } else {
        "A4 portrait"
    };
    let payload = json!({
        "title": print_title.clone(),
        "html": html_content,
        "pageSize": page_size,
        "label": label.clone(),
    });
    let payload_json = serde_json::to_string(&payload).map_err(|err| err.to_string())?;
    let script = format!(
        r#"if (typeof window.__pedigreePrint === 'function') {{ window.__pedigreePrint({payload_json}); }}"#
    );

    let script_for_load = script.clone();
    let mut builder = WebviewWindowBuilder::new(
        &app,
        &label,
        WebviewUrl::App(PRINT_WINDOW_PAGE.into()),
    )
    .title(print_title)
    .inner_size(900.0, 1100.0);
    if let Some(manager) = app.try_state::<SandboxManager>() {
        if let Ok(guard) = manager.inner.lock() {
            builder = builder.data_directory(guard.sandboxes_root.join("_print"));
        }
    }
    let window = match builder
    .on_page_load(move |webview, payload| {
        if payload.event() == PageLoadEvent::Finished {
            let _ = webview.eval(&script_for_load);
        }
    })
    .build()
    {
        Ok(window) => window,
        Err(err) => {
            return Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() }));
        }
    };
    let _ = window.show();
    let _ = window.set_focus();
    // "opened" is honest: the print window exists and was asked to print. The keeper still
    // presses Print in the WebView2 dialog, and the static page closes the window afterwards.
    Ok(json!({ "ok": true, "status": "opened", "label": label }))
}

/// Native storage bridge: atomic read/write/delete/list in the app-data directory.
#[tauri::command]
async fn bridge_storage_op(
    app: AppHandle,
    action: String,
    key: Option<String>,
    data: Option<String>,
    _options: Option<serde_json::Value>,
) -> Result<serde_json::Value, String> {
    let root = storage_root(&app)?;
    match action.as_str() {
        "list" | "vaultSnapshot" => {
            fs::create_dir_all(&root).map_err(|err| err.to_string())?;
            let mut names: Vec<String> = fs::read_dir(&root)
                .map_err(|err| err.to_string())?
                .filter_map(|entry| entry.ok())
                .filter(|entry| entry.file_type().map(|kind| kind.is_file()).unwrap_or(false))
                .filter_map(|entry| entry.file_name().into_string().ok())
                .collect();
            names.sort();
            Ok(json!({ "ok": true, "data": names }))
        }
        "read" => {
            let safe_key = safe_storage_key(key.as_deref().unwrap_or(""))?;
            let path = root.join(safe_key);
            if !path.exists() {
                return Ok(json!({ "ok": true, "data": null }));
            }
            let contents = fs::read_to_string(&path).map_err(|err| err.to_string())?;
            Ok(json!({ "ok": true, "data": contents }))
        }
        "write" => {
            let safe_key = safe_storage_key(key.as_deref().unwrap_or(""))?;
            let value = data.unwrap_or_default();
            write_atomic(&root.join(safe_key), value.as_bytes())?;
            Ok(json!({ "ok": true }))
        }
        "delete" => {
            let safe_key = safe_storage_key(key.as_deref().unwrap_or(""))?;
            let path = root.join(safe_key);
            if path.exists() {
                fs::remove_file(&path).map_err(|err| err.to_string())?;
            }
            Ok(json!({ "ok": true }))
        }
        other => Ok(json!({ "ok": false, "error": format!("Unknown storage action: {other}") })),
    }
}

/// Opens an allowlisted external URL (`https:` or `mailto:` only) in the system handler.
#[tauri::command]
async fn bridge_open_external(app: AppHandle, url: String) -> Result<bool, String> {
    let lowered = url.to_ascii_lowercase();
    if !(lowered.starts_with("https://") || lowered.starts_with("mailto:")) {
        return Ok(false);
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|err| err.to_string())?;
    Ok(true)
}

fn is_portable_shell(app: &AppHandle) -> bool {
    if let Some(manager) = app.try_state::<SandboxManager>() {
        if let Ok(guard) = manager.inner.lock() {
            return guard.is_portable;
        }
    }
    false
}

fn open_print_window_count(app: &AppHandle) -> usize {
    app.webview_windows()
        .keys()
        .filter(|label| shell_naming::is_print_window_label(label.as_str()))
        .count()
}

fn shell_interrupt_reason(app: &AppHandle) -> Option<&'static str> {
    is_shell_busy_reason(
        false,
        open_print_window_count(app),
        NATIVE_DIALOGS_IN_FLIGHT.load(Ordering::SeqCst),
    )
}

fn shell_busy_reason(app: &AppHandle) -> Option<&'static str> {
    is_shell_busy_reason(
        UPDATE_APPLYING.load(Ordering::SeqCst),
        open_print_window_count(app),
        NATIVE_DIALOGS_IN_FLIGHT.load(Ordering::SeqCst),
    )
}

fn updater_for(app: &AppHandle, timeout_secs: u64) -> Result<tauri_plugin_updater::Updater, String> {
    app.updater_builder()
        .timeout(Duration::from_secs(timeout_secs))
        .build()
        .map_err(|err| err.to_string())
}

/// Quiet update check. Returns available metadata only when Tauri reports a signature and an
/// HTTPS download URL; otherwise none, portable, or a failed status. Result shape:
/// `BRIDGE_CONTRACT.md` §2 `bridge_update_check`.
#[tauri::command]
async fn bridge_update_check(app: AppHandle) -> Result<serde_json::Value, String> {
    if is_portable_shell(&app) {
        return Ok(json!({ "ok": true, "status": "portable" }));
    }
    let updater = match updater_for(&app, 20) {
        Ok(updater) => updater,
        Err(error) => return Ok(json!({ "ok": false, "status": "failed", "error": error })),
    };
    match updater.check().await {
        Ok(Some(update)) => {
            if !is_trusted_update_metadata(&update.signature, update.download_url.as_str()) {
                return Ok(json!({
                    "ok": false,
                    "status": "failed",
                    "error": "Update metadata is unsigned or not from a secure address."
                }));
            }
            let date = update
                .raw_json
                .get("pub_date")
                .and_then(|value| value.as_str())
                .map(|value| value.to_string());
            Ok(json!({
                "ok": true,
                "status": "available",
                "signed": true,
                "version": update.version,
                "notes": update.body,
                "date": date
            }))
        }
        Ok(None) => Ok(json!({ "ok": true, "status": "none" })),
        Err(error) => Ok(json!({ "ok": false, "status": "failed", "error": error.to_string() })),
    }
}

/// Reports whether the shell must hold an update restart right now: an install already running,
/// an open print window, or a native Save dialog. Result shape: `BRIDGE_CONTRACT.md` §2.
#[tauri::command]
async fn bridge_update_busy(app: AppHandle) -> Result<serde_json::Value, String> {
    Ok(json!({ "ok": true, "busy": shell_busy_reason(&app) }))
}

/// Downloads the signed update, verifies it again after the download, checks that no print window
/// or native dialog opened meanwhile, then installs. The app itself must already be idle: the
/// keeper's renderer checks saves, imports and dialogs before it calls this command.
/// Result shape: `BRIDGE_CONTRACT.md` §2 `bridge_update_apply`.
#[tauri::command]
async fn bridge_update_apply(app: AppHandle) -> Result<serde_json::Value, String> {
    if is_portable_shell(&app) {
        return Ok(json!({ "ok": false, "status": "portable" }));
    }
    if let Some(reason) = shell_busy_reason(&app) {
        return Ok(json!({ "ok": false, "status": "busy", "reason": reason }));
    }
    if UPDATE_APPLYING
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Ok(json!({ "ok": false, "status": "busy", "reason": "applying" }));
    }

    let outcome = async {
        let updater = updater_for(&app, 60)?;
        let Some(update) = updater.check().await.map_err(|err| err.to_string())? else {
            return Ok::<serde_json::Value, String>(json!({ "ok": true, "status": "none" }));
        };
        if !is_trusted_update_metadata(&update.signature, update.download_url.as_str()) {
            return Ok(json!({
                "ok": false,
                "status": "failed",
                "error": "Update metadata is unsigned or not from a secure address."
            }));
        }
        // Download verifies the signature and the signed version before any installer runs.
        let bytes = update
            .download(|_chunk, _total| {}, || {})
            .await
            .map_err(|err| err.to_string())?;
        // Re-check shell busy state after the download delay: a print window or Save dialog may
        // have opened while the bytes were arriving. Never restart during either.
        if let Some(reason) = shell_interrupt_reason(&app) {
            return Ok(json!({ "ok": false, "status": "busy", "reason": reason }));
        }
        update.install(&bytes).map_err(|err| err.to_string())?;
        #[cfg(not(windows))]
        app.request_restart();
        Ok(json!({ "ok": true, "status": "installed" }))
    }
    .await;

    UPDATE_APPLYING.store(false, Ordering::SeqCst);
    match outcome {
        Ok(value) => Ok(value),
        Err(error) => Ok(json!({ "ok": false, "status": "failed", "error": error })),
    }
}

const CHOOSER_WINDOW_PAGE: &str = "desktop-sandbox-chooser.html";
const SKIP_CHOOSER_ONCE_FILE: &str = "_skip_chooser_once";

struct SandboxManagerInner {
    sandboxes_root: PathBuf,
    is_portable: bool,
    is_admin_test: bool,
    product_name: String,
    manifest: SandboxManifest,
    init_script: String,
}

struct SandboxManager {
    inner: Mutex<SandboxManagerInner>,
}

fn records_folder_label(is_portable: bool) -> &'static str {
    if is_portable {
        "Beside the app (portable)"
    } else {
        "App data folder (installed)"
    }
}

fn manifest_to_json(inner: &SandboxManagerInner) -> serde_json::Value {
    let entries: Vec<serde_json::Value> = inner
        .manifest
        .sandboxes
        .iter()
        .map(|entry| {
            json!({
                "id": entry.id,
                "name": entry.name,
                "createdAt": entry.created_at,
            })
        })
        .collect();
    json!({
        "ok": true,
        "isPortable": inner.is_portable,
        "isAdminTest": inner.is_admin_test,
        "productName": inner.product_name,
        "recordsFolderLabel": records_folder_label(inner.is_portable),
        "activeId": inner.manifest.active_id,
        "askOnLaunch": inner.manifest.ask_on_launch,
        "startMinimized": inner.manifest.start_minimized,
        "backupOnExit": inner.manifest.backup_on_exit,
        "backupSchedule": inner.manifest.backup_schedule,
        "sandboxes": entries,
    })
}

fn save_sandbox_manifest(inner: &SandboxManagerInner) -> Result<(), String> {
    let entries: Vec<serde_json::Value> = inner
        .manifest
        .sandboxes
        .iter()
        .map(|entry| {
            json!({
                "id": entry.id,
                "name": entry.name,
                "createdAt": entry.created_at,
            })
        })
        .collect();
    let payload = json!({
        "activeId": inner.manifest.active_id,
        "askOnLaunch": inner.manifest.ask_on_launch,
        "startMinimized": inner.manifest.start_minimized,
        "backupOnExit": inner.manifest.backup_on_exit,
        "backupSchedule": inner.manifest.backup_schedule,
        "sandboxes": entries,
    });
    let bytes = serde_json::to_vec_pretty(&payload).map_err(|err| err.to_string())?;
    write_atomic(&inner.sandboxes_root.join(SANDBOX_MANIFEST_FILE), &bytes)
}

fn load_manifest_from_disk(path: &Path) -> Option<SandboxManifest> {
    let raw = fs::read_to_string(path).ok()?;
    let value: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let active_id = value.get("activeId")?.as_str()?.to_string();
    let ask_on_launch = value
        .get("askOnLaunch")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let start_minimized = value
        .get("startMinimized")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let backup_on_exit = value
        .get("backupOnExit")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let backup_schedule = match value
        .get("backupSchedule")
        .and_then(|v| v.as_str())
        .unwrap_or("off")
    {
        "daily" => "daily".to_string(),
        _ => "off".to_string(),
    };
    let arr = value.get("sandboxes")?.as_array()?;
    let mut sandboxes = Vec::new();
    for item in arr {
        let id = item.get("id")?.as_str()?.to_string();
        if !is_valid_sandbox_id(&id) {
            continue;
        }
        let name = item.get("name")?.as_str()?.to_string();
        let created_at = item
            .get("createdAt")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        sandboxes.push(SandboxEntry {
            id,
            name,
            created_at,
        });
    }
    if sandboxes.is_empty() {
        return None;
    }
    let resolved_active = if sandboxes.iter().any(|s| s.id == active_id) {
        active_id
    } else {
        sandboxes[0].id.clone()
    };
    Some(SandboxManifest {
        active_id: resolved_active,
        ask_on_launch,
        start_minimized,
        backup_on_exit,
        backup_schedule,
        sandboxes,
    })
}

fn now_epoch_secs_string() -> String {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs().to_string())
        .unwrap_or_else(|_| "0".to_string())
}

fn record_backup_failure(app: &AppHandle, label: &str, error: &str) {
    if let Some(manager) = app.try_state::<SandboxManager>() {
        if let Ok(guard) = manager.inner.lock() {
            let message = format!("{label} failed: {error}");
            let _ = write_atomic(
                &guard
                    .sandboxes_root
                    .join(shell_backups::BACKUP_FAILURE_FILE),
                message.as_bytes(),
            );
        }
    }
}

fn unique_backup_destination(backups_dir: &Path, filename: &str) -> PathBuf {
    let first = backups_dir.join(filename);
    if !first.exists() {
        return first;
    }
    let stem = filename.strip_suffix(".zip").unwrap_or(filename);
    let mut counter = 2usize;
    loop {
        let candidate = backups_dir.join(format!("{stem}-{counter}.zip"));
        if !candidate.exists() {
            return candidate;
        }
        counter += 1;
    }
}

fn create_local_backup(app: &AppHandle) -> Result<PathBuf, String> {
    let (src_dir, backups_dir) = {
        let manager = app.state::<SandboxManager>();
        let guard = manager.inner.lock().map_err(|err| err.to_string())?;
        if !is_valid_sandbox_id(&guard.manifest.active_id) {
            return Err("Active sandbox id is invalid.".to_string());
        }
        let sandbox_dir = guard.sandboxes_root.join(&guard.manifest.active_id);
        (
            sandbox_dir.clone(),
            sandbox_dir.join(shell_backups::BACKUPS_DIR_NAME),
        )
    };
    if !src_dir.is_dir() {
        return Err("Sandbox folder does not exist.".to_string());
    }
    fs::create_dir_all(&backups_dir).map_err(|err| err.to_string())?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let filename = shell_backups::local_backup_filename(&shell_backups::backup_stamp(now));
    let dest = unique_backup_destination(&backups_dir, &filename);
    zip_directory(&src_dir, &dest, Some(&backups_dir))?;
    Ok(dest)
}

fn perform_local_backup(app: &AppHandle, label: &str) -> Result<Option<PathBuf>, String> {
    if BACKUP_IN_FLIGHT
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Ok(None);
    }
    let result = create_local_backup(app);
    BACKUP_IN_FLIGHT.store(false, Ordering::SeqCst);
    match result {
        Ok(path) => Ok(Some(path)),
        Err(error) => {
            record_backup_failure(app, label, &error);
            Err(error)
        }
    }
}

fn spawn_backup_scheduler(app: AppHandle) {
    thread::spawn(move || {
        loop {
            thread::sleep(Duration::from_secs(60));
            let Some(manager) = app.try_state::<SandboxManager>() else {
                continue;
            };
            let (schedule, backups_dir) = {
                let Ok(guard) = manager.inner.lock() else {
                    continue;
                };
                (
                    guard.manifest.backup_schedule.clone(),
                    guard
                        .sandboxes_root
                        .join(&guard.manifest.active_id)
                        .join(shell_backups::BACKUPS_DIR_NAME),
                )
            };
            if schedule != "daily" {
                continue;
            }
            let now = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_secs())
                .unwrap_or(0);
            let today = shell_backups::utc_day_string(now);
            let last = fs::read_to_string(
                backups_dir.join(shell_backups::LAST_SCHEDULE_DAY_FILE),
            )
            .ok();
            if !shell_backups::is_backup_due(&schedule, last.as_deref(), &today) {
                continue;
            }
            match perform_local_backup(&app, "Scheduled local backup") {
                Ok(Some(_)) => {
                    let _ = fs::create_dir_all(&backups_dir);
                    let _ = write_atomic(
                        &backups_dir.join(shell_backups::LAST_SCHEDULE_DAY_FILE),
                        today.as_bytes(),
                    );
                }
                Ok(None) => {}
                Err(_) => {}
            }
        }
    });
}

/// Starts an exit backup without holding the window close. Returns true when it took over the
/// close (the window is hidden at once and the process exits when the backup worker finishes).
fn begin_exit_with_backup(app: &AppHandle) -> bool {
    let backup_on_exit = {
        let manager = app.state::<SandboxManager>();
        manager
            .inner
            .lock()
            .map(|guard| guard.manifest.backup_on_exit)
            .unwrap_or(false)
    };
    if !backup_on_exit {
        return false;
    }
    if EXIT_BACKUP_STARTED.swap(true, Ordering::SeqCst) {
        return true;
    }
    for window in app.webview_windows().values() {
        let _ = window.hide();
    }
    let app_handle = app.clone();
    thread::spawn(move || {
        let _ = perform_local_backup(&app_handle, "Exit local backup");
        app_handle.exit(0);
    });
    true
}

/// Opens the active sandbox's Backups or Logs folder in the system file manager.
#[tauri::command]
async fn bridge_shell_open_folder(app: AppHandle, kind: String) -> Result<serde_json::Value, String> {
    if !shell_backups::is_valid_folder_kind(&kind) {
        return Ok(json!({
            "ok": false,
            "status": "failed",
            "error": "Unknown folder kind."
        }));
    }
    let folder = {
        let manager = app.state::<SandboxManager>();
        let guard = manager.inner.lock().map_err(|err| err.to_string())?;
        let sandbox_dir = guard.sandboxes_root.join(&guard.manifest.active_id);
        shell_backups::folder_under_sandbox(&sandbox_dir, &kind)
    };
    let Some(folder) = folder else {
        return Ok(json!({ "ok": false, "status": "failed", "error": "Unknown folder kind." }));
    };
    if let Err(err) = fs::create_dir_all(&folder) {
        return Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() }));
    }
    match app.opener().open_path(folder.clone(), None::<&str>) {
        Ok(()) => Ok(json!({ "ok": true, "status": "opened", "folder": kind })),
        Err(err) => Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() })),
    }
}

/// Bounds one discovery reply set so a flood of datagrams cannot grow memory without limit.
const MAX_LAN_DISCOVERY_PEERS: usize = 64;

/// One active LAN discovery responder, stopped when its discovery command returns.
static LAN_RESPONDER: Mutex<Option<LanResponder>> = Mutex::new(None);

struct LanResponder {
    stop: Arc<AtomicBool>,
    join: Option<JoinHandle<()>>,
}

fn stop_lan_responder() {
    if let Ok(mut guard) = LAN_RESPONDER.lock() {
        if let Some(mut responder) = guard.take() {
            responder.stop.store(true, Ordering::SeqCst);
            if let Some(join) = responder.join.take() {
                let _ = join.join();
            }
        }
    }
}

/// Stops the responder when the owning discovery command returns or is cancelled.
struct LanResponderGuard;

impl Drop for LanResponderGuard {
    fn drop(&mut self) {
        stop_lan_responder();
    }
}

fn spawn_lan_responder(app_id: String, product_name: String) {
    stop_lan_responder();
    let stop = Arc::new(AtomicBool::new(false));
    let thread_stop = Arc::clone(&stop);
    let join = thread::spawn(move || {
        let Ok(socket) = UdpSocket::bind(("0.0.0.0", shell_phase3::LAN_DISCOVERY_PORT)) else {
            return;
        };
        let _ = socket.set_read_timeout(Some(Duration::from_millis(150)));
        let mut buf = [0u8; 512];
        while !thread_stop.load(Ordering::SeqCst) {
            match socket.recv_from(&mut buf) {
                Ok((n, addr)) => {
                    let text = String::from_utf8_lossy(&buf[..n]);
                    if shell_phase3::is_discovery_request(&text) {
                        let reply = shell_phase3::discovery_reply(
                            &app_id,
                            &product_name,
                            shell_phase3::LAN_DISCOVERY_PORT,
                        );
                        let _ = socket.send_to(reply.as_bytes(), addr);
                    }
                }
                Err(err)
                    if err.kind() == std::io::ErrorKind::WouldBlock
                        || err.kind() == std::io::ErrorKind::TimedOut =>
                {
                    continue;
                }
                Err(_) => break,
            }
        }
    });
    if let Ok(mut guard) = LAN_RESPONDER.lock() {
        *guard = Some(LanResponder {
            stop,
            join: Some(join),
        });
    }
}

/// Broadcasts one LAN discovery request and returns the shell peers that reply.
#[tauri::command]
async fn bridge_lan_discover_peers(
    app: AppHandle,
    timeout_ms: Option<u64>,
) -> Result<serde_json::Value, String> {
    let timeout = timeout_ms.unwrap_or(800).clamp(100, 3000);
    let socket = UdpSocket::bind("0.0.0.0:0").map_err(|err| err.to_string())?;
    socket.set_broadcast(true).map_err(|err| err.to_string())?;
    socket
        .set_read_timeout(Some(Duration::from_millis(150)))
        .map_err(|err| err.to_string())?;
    let product_name = {
        let fallback = app
            .config()
            .product_name
            .clone()
            .unwrap_or_else(|| "Free Pedigree Project".to_string());
        match app.try_state::<SandboxManager>() {
            Some(manager) => match manager.inner.lock() {
                Ok(guard) => guard.product_name.clone(),
                Err(_) => fallback,
            },
            None => fallback,
        }
    };
    spawn_lan_responder(app.config().identifier.clone(), product_name);
    let _responder_guard = LanResponderGuard;
    socket
        .send_to(
            shell_phase3::LAN_DISCOVERY_REQUEST.as_bytes(),
            ("255.255.255.255", shell_phase3::LAN_DISCOVERY_PORT),
        )
        .map_err(|err| err.to_string())?;
    let deadline = Instant::now() + Duration::from_millis(timeout);
    let mut peers: Vec<serde_json::Value> = Vec::new();
    let mut seen = std::collections::HashSet::new();
    let mut buf = [0u8; 512];
    while Instant::now() < deadline {
        match socket.recv_from(&mut buf) {
            Ok((n, addr)) => {
                if n == 0 {
                    continue;
                }
                let text = String::from_utf8_lossy(&buf[..n]);
                if let Some(peer) = shell_phase3::parse_discovery_reply(&text) {
                    let key = format!("{}:{}", addr.ip(), peer.port);
                    if seen.insert(key) {
                        peers.push(json!({
                            "address": addr.ip().to_string(),
                            "port": peer.port,
                            "name": peer.name,
                            "app": peer.app,
                        }));
                        if peers.len() >= MAX_LAN_DISCOVERY_PEERS {
                            break;
                        }
                    }
                }
            }
            Err(err)
                if err.kind() == std::io::ErrorKind::WouldBlock
                    || err.kind() == std::io::ErrorKind::TimedOut =>
            {
                continue;
            }
            Err(_) => break,
        }
    }
    Ok(json!({ "ok": true, "peers": peers }))
}

/// Lists removable drives (USB backup candidates) on Windows.
#[tauri::command]
async fn bridge_usb_drives_list() -> Result<serde_json::Value, String> {
    match shell_phase3::list_removable_drives() {
        Ok(drives) => Ok(json!({
            "ok": true,
            "drives": drives
                .iter()
                .map(|drive| json!({
                    "path": drive.path,
                    "label": drive.label,
                    "freeBytes": drive.free_bytes,
                    "totalBytes": drive.total_bytes,
                }))
                .collect::<Vec<_>>(),
        })),
        Err(error) => Ok(json!({ "ok": false, "status": "failed", "error": error })),
    }
}

/// Returns and clears shell notices saved for the next launch (currently a failed local backup).
#[tauri::command]
async fn bridge_take_shell_notices(app: AppHandle) -> Result<serde_json::Value, String> {
    let path = {
        let manager = app.state::<SandboxManager>();
        let guard = manager.inner.lock().map_err(|err| err.to_string())?;
        guard
            .sandboxes_root
            .join(shell_backups::BACKUP_FAILURE_FILE)
    };
    if path.is_file() {
        if let Ok(message) = fs::read_to_string(&path) {
            let _ = fs::remove_file(&path);
            let trimmed = message.trim();
            if !trimmed.is_empty() {
                return Ok(json!({ "ok": true, "backupError": trimmed }));
            }
        }
    }
    Ok(json!({ "ok": true }))
}

fn init_sandbox_manager(app: &AppHandle, init_script: String) -> Result<SandboxManager, String> {
    let exe_path = std::env::current_exe().map_err(|err| err.to_string())?;
    let exe_dir = exe_path
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));
    let app_local_data_dir = app.path().app_local_data_dir().map_err(|err| err.to_string())?;
    let (sandboxes_root, is_portable) = resolve_sandboxes_root(&exe_dir, &app_local_data_dir);
    fs::create_dir_all(&sandboxes_root).map_err(|err| err.to_string())?;

    let identifier = app.config().identifier.clone();
    let is_admin_test = identifier.ends_with(".admintest");
    let product_name = app
        .config()
        .product_name
        .clone()
        .unwrap_or_else(|| "Free Pedigree Project".to_string());

    let manifest_path = sandboxes_root.join(SANDBOX_MANIFEST_FILE);
    let manifest = if let Some(loaded) = load_manifest_from_disk(&manifest_path) {
        loaded
    } else {
        let first_id = "default".to_string();
        // Legacy EBWebView data belongs to the installed build only; a portable copy must
        // never seed itself from %LOCALAPPDATA% or the installed records folder.
        let legacy_source = legacy_ebwebview_source(is_portable, &app_local_data_dir);
        let _ = migrate_legacy_ebwebview_if_needed(
            &sandboxes_root,
            legacy_source.as_deref(),
            is_admin_test,
            &first_id,
        );
        let first_dir = sandboxes_root.join(&first_id);
        fs::create_dir_all(&first_dir).map_err(|err| err.to_string())?;
        let created = SandboxManifest {
            active_id: first_id.clone(),
            ask_on_launch: false,
            start_minimized: false,
            backup_on_exit: false,
            backup_schedule: "off".to_string(),
            sandboxes: vec![SandboxEntry {
                id: first_id,
                name: "Default".to_string(),
                created_at: now_epoch_secs_string(),
            }],
        };
        let tmp_inner = SandboxManagerInner {
            sandboxes_root: sandboxes_root.clone(),
            is_portable,
            is_admin_test,
            product_name: product_name.clone(),
            manifest: created.clone(),
            init_script: init_script.clone(),
        };
        save_sandbox_manifest(&tmp_inner)?;
        created
    };

    let active_dir = sandboxes_root.join(&manifest.active_id);
    fs::create_dir_all(&active_dir).map_err(|err| err.to_string())?;

    Ok(SandboxManager {
        inner: Mutex::new(SandboxManagerInner {
            sandboxes_root,
            is_portable,
            is_admin_test,
            product_name,
            manifest,
            init_script,
        }),
    })
}

fn open_main_window(
    app: &AppHandle,
    inner: &SandboxManagerInner,
    show: bool,
    route: Option<&str>,
) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("main") {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }
    let data_dir = inner.sandboxes_root.join(&inner.manifest.active_id);
    fs::create_dir_all(&data_dir).map_err(|err| err.to_string())?;
    let url = match route {
        Some(value) if !value.is_empty() => format!("index.html?route={value}"),
        _ => "index.html".to_string(),
    };
    WebviewWindowBuilder::new(app, "main", WebviewUrl::App(url.into()))
        .title(&inner.product_name)
        .inner_size(1280.0, 860.0)
        .min_inner_size(960.0, 640.0)
        .resizable(true)
        .visible(show)
        .data_directory(data_dir)
        .initialization_script(inner.init_script.clone())
        .build()
        .map_err(|err| err.to_string())?;
    Ok(())
}

fn open_chooser_window(app: &AppHandle, inner: &SandboxManagerInner) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("chooser") {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }
    let chooser_dir = inner.sandboxes_root.join("_chooser");
    fs::create_dir_all(&chooser_dir).map_err(|err| err.to_string())?;
    WebviewWindowBuilder::new(
        app,
        "chooser",
        WebviewUrl::App(CHOOSER_WINDOW_PAGE.into()),
    )
    .title(format!("{} — Choose Sandbox", inner.product_name))
    .inner_size(640.0, 620.0)
    .min_inner_size(460.0, 480.0)
    .resizable(true)
    .data_directory(chooser_dir)
    .build()
    .map_err(|err| err.to_string())?;
    Ok(())
}

fn zip_directory(src_dir: &Path, dest_zip: &Path, skip_dir: Option<&Path>) -> Result<(), String> {
    let file = fs::File::create(dest_zip).map_err(|err| err.to_string())?;
    let mut writer = zip::ZipWriter::new(file);
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);
    fn add_dir_entries(
        base: &Path,
        current: &Path,
        dest_zip: &Path,
        skip_dir: Option<&Path>,
        writer: &mut zip::ZipWriter<fs::File>,
        options: zip::write::SimpleFileOptions,
    ) -> Result<(), String> {
        let entries = fs::read_dir(current).map_err(|err| err.to_string())?;
        for entry in entries {
            let entry = entry.map_err(|err| err.to_string())?;
            let path = entry.path();
            if is_backup_destination(&path, dest_zip) {
                continue;
            }
            if let Some(skip) = skip_dir {
                if path == skip {
                    continue;
                }
            }
            let rel = path
                .strip_prefix(base)
                .map_err(|err| err.to_string())?
                .to_string_lossy()
                .replace('\\', "/");
            if path.is_dir() {
                writer
                    .add_directory(format!("{rel}/"), options)
                    .map_err(|err| err.to_string())?;
                add_dir_entries(base, &path, dest_zip, skip_dir, writer, options)?;
            } else if path.is_file() {
                writer
                    .start_file(&rel, options)
                    .map_err(|err| err.to_string())?;
                let mut f = fs::File::open(&path).map_err(|err| err.to_string())?;
                std::io::copy(&mut f, writer).map_err(|err| err.to_string())?;
            }
        }
        Ok(())
    }
    add_dir_entries(src_dir, src_dir, dest_zip, skip_dir, &mut writer, options)?;
    writer.finish().map_err(|err| err.to_string())?;
    Ok(())
}

#[tauri::command]
async fn bridge_sandbox_state(app: AppHandle) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let guard = manager.inner.lock().map_err(|err| err.to_string())?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_create(
    app: AppHandle,
    name: String,
    switch_to: Option<bool>,
) -> Result<serde_json::Value, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Ok(json!({ "ok": false, "error": "Sandbox name cannot be empty." }));
    }
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    let existing_ids: Vec<String> = guard.manifest.sandboxes.iter().map(|s| s.id.clone()).collect();
    let id = sanitize_sandbox_id(trimmed, &existing_ids);
    let dir = guard.sandboxes_root.join(&id);
    fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    guard.manifest.sandboxes.push(SandboxEntry {
        id: id.clone(),
        name: trimmed.chars().take(60).collect(),
        created_at: now_epoch_secs_string(),
    });
    let should_switch = switch_to.unwrap_or(false);
    if should_switch {
        guard.manifest.active_id = id.clone();
    }
    save_sandbox_manifest(&guard)?;
    let should_restart = should_switch && app.get_webview_window("main").is_some();
    if should_restart {
        let _ = fs::write(guard.sandboxes_root.join(SKIP_CHOOSER_ONCE_FILE), "1");
    }
    let mut out = manifest_to_json(&guard);
    if let Some(obj) = out.as_object_mut() {
        obj.insert("createdId".to_string(), json!(id));
    }
    drop(guard);
    if should_restart {
        let app = app.clone();
        thread::spawn(move || {
            // Give the IPC reply time to reach the page before the process restarts.
            thread::sleep(Duration::from_millis(250));
            app.request_restart();
        });
    }
    Ok(out)
}

#[tauri::command]
async fn bridge_sandbox_switch(app: AppHandle, id: String) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    if !guard.manifest.sandboxes.iter().any(|s| s.id == id) {
        return Ok(json!({ "ok": false, "error": "Sandbox not found." }));
    }
    guard.manifest.active_id = id;
    save_sandbox_manifest(&guard)?;
    let should_restart = app.get_webview_window("main").is_some();
    if should_restart {
        let _ = fs::write(guard.sandboxes_root.join(SKIP_CHOOSER_ONCE_FILE), "1");
    }
    let out = manifest_to_json(&guard);
    drop(guard);
    if should_restart {
        let app = app.clone();
        thread::spawn(move || {
            // Give the IPC reply time to reach the page before the process restarts.
            thread::sleep(Duration::from_millis(250));
            app.request_restart();
        });
    }
    Ok(out)
}

#[tauri::command]
async fn bridge_sandbox_rename(
    app: AppHandle,
    id: String,
    name: String,
) -> Result<serde_json::Value, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Ok(json!({ "ok": false, "error": "Sandbox name cannot be empty." }));
    }
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    let Some(entry) = guard.manifest.sandboxes.iter_mut().find(|s| s.id == id) else {
        return Ok(json!({ "ok": false, "error": "Sandbox not found." }));
    };
    entry.name = trimmed.chars().take(60).collect();
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_delete(app: AppHandle, id: String) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    if guard.manifest.sandboxes.len() <= 1 {
        return Ok(json!({ "ok": false, "error": "Cannot delete the last remaining sandbox." }));
    }
    if !guard.manifest.sandboxes.iter().any(|s| s.id == id) {
        return Ok(json!({ "ok": false, "error": "Sandbox not found." }));
    }
    if app.get_webview_window("main").is_some() && guard.manifest.active_id == id {
        return Ok(json!({
            "ok": false,
            "error": "Switch to another sandbox first before deleting the active sandbox."
        }));
    }
    if !is_valid_sandbox_id(&id) {
        return Ok(json!({ "ok": false, "error": "Invalid sandbox id." }));
    }
    let target_dir = guard.sandboxes_root.join(&id);
    if target_dir.exists() {
        fs::remove_dir_all(&target_dir).map_err(|err| err.to_string())?;
    }
    guard.manifest.sandboxes.retain(|s| s.id != id);
    if guard.manifest.active_id == id {
        guard.manifest.active_id = guard.manifest.sandboxes[0].id.clone();
    }
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_backup(app: AppHandle, id: String) -> Result<serde_json::Value, String> {
    let (src_dir, safe_name) = {
        let manager = app.state::<SandboxManager>();
        let guard = manager.inner.lock().map_err(|err| err.to_string())?;
        let Some(entry) = guard.manifest.sandboxes.iter().find(|s| s.id == id) else {
            return Ok(json!({ "ok": false, "status": "failed", "error": "Sandbox not found." }));
        };
        if !is_valid_sandbox_id(&entry.id) {
            return Ok(json!({ "ok": false, "status": "failed", "error": "Invalid sandbox id." }));
        }
        let dir = guard.sandboxes_root.join(&entry.id);
        let file_name = safe_file_name(&format!("pedigree-sandbox-{}-backup.zip", entry.id));
        (dir, file_name)
    };
    if !src_dir.is_dir() {
        return Ok(json!({ "ok": false, "status": "failed", "error": "Sandbox folder does not exist." }));
    }
    let picked = {
        let _dialog_guard = NativeDialogGuard::enter();
        app.dialog()
            .file()
            .set_file_name(&safe_name)
            .blocking_save_file()
    };
    let Some(target) = picked else {
        return Ok(json!({ "ok": true, "status": "canceled" }));
    };
    let path = match target.into_path() {
        Ok(p) => p,
        Err(err) => {
            return Ok(json!({ "ok": false, "status": "failed", "error": err.to_string() }));
        }
    };
    if let Err(err) = zip_directory(&src_dir, &path, None) {
        return Ok(json!({ "ok": false, "status": "failed", "error": err }));
    }
    Ok(json!({ "ok": true, "status": "saved" }))
}

#[tauri::command]
async fn bridge_sandbox_set_ask_on_launch(
    app: AppHandle,
    ask_on_launch: bool,
) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    guard.manifest.ask_on_launch = ask_on_launch;
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_set_start_minimized(
    app: AppHandle,
    start_minimized: bool,
) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    guard.manifest.start_minimized = start_minimized;
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_set_backup_on_exit(
    app: AppHandle,
    backup_on_exit: bool,
) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    guard.manifest.backup_on_exit = backup_on_exit;
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_set_backup_schedule(
    app: AppHandle,
    backup_schedule: String,
) -> Result<serde_json::Value, String> {
    if !shell_backups::is_valid_backup_schedule(&backup_schedule) {
        return Ok(json!({ "ok": false, "error": "Unknown backup schedule." }));
    }
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    guard.manifest.backup_schedule = backup_schedule;
    save_sandbox_manifest(&guard)?;
    Ok(manifest_to_json(&guard))
}

#[tauri::command]
async fn bridge_sandbox_launch_main(app: AppHandle, id: String) -> Result<serde_json::Value, String> {
    let manager = app.state::<SandboxManager>();
    let mut guard = manager.inner.lock().map_err(|err| err.to_string())?;
    if !guard.manifest.sandboxes.iter().any(|s| s.id == id) {
        return Ok(json!({ "ok": false, "error": "Sandbox not found." }));
    }
    guard.manifest.active_id = id;
    save_sandbox_manifest(&guard)?;
    open_main_window(&app, &guard, true, None)?;
    if let Some(chooser) = app.get_webview_window("chooser") {
        let _ = chooser.close();
    }
    Ok(json!({ "ok": true }))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // A portable copy gets its own runtime identifier per sandboxes root, so the
    // single-instance lock and Tauri app directories never collide with the installed app
    // (or with another portable folder). The installed EXE keeps its bundled identifier.
    let mut context = tauri::generate_context!();
    if let Some(exe_dir) = std::env::current_exe()
        .ok()
        .and_then(|path| path.parent().map(|dir| dir.to_path_buf()))
    {
        if is_portable_build(&exe_dir) {
            let base_id = context.config().identifier.clone();
            let root = exe_dir.join("sandboxes");
            context.config_mut().identifier = runtime_identifier(&base_id, true, &root);
        }
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            let cwd_path = PathBuf::from(cwd);
            let launch_args: Vec<String> = args.into_iter().skip(1).collect();
            let files = shell_files::collect_launch_file_paths(&launch_args, &cwd_path);
            let wants_import = shell_files::wants_import_route(&launch_args, &cwd_path);
            queue_open_files(app, files);
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
                if wants_import {
                    let _ = app.emit_to("main", "app://navigate-route", "importExport");
                }
            } else if let Some(chooser) = app.get_webview_window("chooser") {
                let _ = chooser.unminimize();
                let _ = chooser.show();
                let _ = chooser.set_focus();
            }
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                // Print windows and the launch chooser are short-lived and should not pollute
                // main window geometry state.
                .with_filter(|label| !shell_naming::is_print_window_label(label) && label != "chooser")
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let init_script = format!(
                r#"window.__PEDIGREE_DESKTOP_CONFIG__ = Object.freeze({{ oauthLoopbackRedirectUri: {:?} }});
window.__pOAuth = function (authUrl, pendingKey) {{
  function fail(message) {{
    try {{ if (pendingKey) window.sessionStorage.removeItem(pendingKey); }} catch (e) {{}}
    return Promise.reject(new Error(message));
  }}
  var tauri = window.__TAURI__;
  var core = tauri && tauri.core;
  var invoke = core && typeof core.invoke === 'function' ? core.invoke.bind(core) : (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === 'function' ? window.__TAURI_INTERNALS__.invoke.bind(window.__TAURI_INTERNALS__) : null);
  if (!invoke) return fail('Desktop shell bridge is unavailable.');
  if (!window.__pOAuthListening && tauri && tauri.event && typeof tauri.event.listen === 'function') {{
    window.__pOAuthListening = true;
    tauri.event.listen('app://oauth-callback', function (event) {{
      var payload = event && event.payload ? event.payload : event;
      if (typeof window.__pedigreeBridgeReceive === 'function') window.__pedigreeBridgeReceive({{ type: 'OAUTH_RESULT', payload: payload }});
    }});
  }}
  return Promise.resolve().then(function () {{ return invoke('bridge_oauth_start', {{ authUrl: authUrl }}); }}).then(function (result) {{
    if (result && result.ok === true) return true;
    throw new Error((result && result.error) || 'Could not start sign-in in the system browser.');
  }}).catch(function (err) {{
    try {{ if (pendingKey) window.sessionStorage.removeItem(pendingKey); }} catch (e) {{}}
    throw err instanceof Error ? err : new Error('Could not start sign-in in the system browser.');
  }});
}};
window.__pedigreeDesktopUpdateAutoStart = true;
if (window.__TAURI__ && window.__TAURI__.event && typeof window.__TAURI__.event.listen === 'function') {{
  window.__TAURI__.event.listen('app://navigate-route', function (event) {{
    var route = event && event.payload ? event.payload : event;
    if (typeof route === 'string' && route) window.location.assign('./?route=' + encodeURIComponent(route));
  }});
}}
{}
{}
{}"#,
                OAUTH_LOOPBACK_REDIRECT_URI,
                include_str!("desktop_update.js"),
                include_str!("desktop_shell_notices.js"),
                include_str!("desktop_incoming.js")
            );
            let manager = init_sandbox_manager(app.handle(), init_script)
                .map_err(|err| std::io::Error::new(std::io::ErrorKind::Other, err))?;
            app.manage(manager);
            let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
            let launch_args: Vec<String> = std::env::args().skip(1).collect();
            let launch_files = shell_files::collect_launch_file_paths(&launch_args, &cwd);
            let launch_import = shell_files::wants_import_route(&launch_args, &cwd);
            let launch_has_files = !launch_files.is_empty();
            app.manage(PendingOpenFiles(Mutex::new(launch_files)));
            let state = app.state::<SandboxManager>();
            let product_name;
            let show_chooser;
            {
                let guard = state
                    .inner
                    .lock()
                    .map_err(|err| std::io::Error::new(std::io::ErrorKind::Other, err.to_string()))?;
                product_name = guard.product_name.clone();
                let skip_flag = guard.sandboxes_root.join(SKIP_CHOOSER_ONCE_FILE);
                let skip_once = skip_flag.is_file();
                if skip_once {
                    let _ = fs::remove_file(&skip_flag);
                }
                show_chooser = guard.manifest.ask_on_launch && !skip_once;
                if show_chooser {
                    open_chooser_window(app.handle(), &guard)
                        .map_err(|err| std::io::Error::new(std::io::ErrorKind::Other, err))?;
                } else {
                    let start_minimized = guard.manifest.start_minimized
                        && !launch_has_files
                        && !launch_import;
                    let route = if launch_import || launch_has_files {
                        Some("importExport")
                    } else {
                        None
                    };
                    open_main_window(app.handle(), &guard, !start_minimized, route)
                        .map_err(|err| std::io::Error::new(std::io::ErrorKind::Other, err))?;
                }
                let _ = jumplist::register(&app.config().identifier);
            }
            spawn_backup_scheduler(app.handle().clone());

            let show_item = MenuItem::with_id(app, "show", "Show App", true, None::<&str>)?;
            let back_item = MenuItem::with_id(app, "back", "Back", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &back_item, &quit_item])?;

            if let Some(icon) = app.default_window_icon().cloned() {
                TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip(&product_name)
                    .menu(&menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.unminimize();
                                let _ = window.show();
                                let _ = window.set_focus();
                            } else if let Some(chooser) = app.get_webview_window("chooser") {
                                let _ = chooser.unminimize();
                                let _ = chooser.show();
                                let _ = chooser.set_focus();
                            }
                        }
                        "back" => {
                            let _ = app.emit_to("main", "app://back-press", ());
                        }
                        "quit" => {
                            if !begin_exit_with_backup(app) {
                                app.exit(0);
                            }
                        }
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.unminimize();
                                let _ = window.show();
                                let _ = window.set_focus();
                            } else if let Some(chooser) = app.get_webview_window("chooser") {
                                let _ = chooser.unminimize();
                                let _ = chooser.show();
                                let _ = chooser.set_focus();
                            }
                        }
                    })
                    .build(app)?;
            }
            Ok(())
        })
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::DragDrop(tauri::DragDropEvent::Drop { paths, .. }) => {
                if window.label() == "main" {
                    let accepted: Vec<PathBuf> = paths
                        .iter()
                        .filter(|path| shell_files::is_supported_incoming_path(path))
                        .cloned()
                        .collect();
                    if !accepted.is_empty() {
                        queue_open_files(window.app_handle(), accepted);
                    }
                }
            }
            tauri::WindowEvent::CloseRequested { api, .. } => {
                if window.label() == "main" && begin_exit_with_backup(window.app_handle()) {
                    api.prevent_close();
                }
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            bridge_export_binary,
            bridge_print_document,
            bridge_storage_op,
            bridge_open_external,
            bridge_update_check,
            bridge_update_busy,
            bridge_update_apply,
            bridge_oauth_start,
            bridge_sandbox_state,
            bridge_sandbox_create,
            bridge_sandbox_switch,
            bridge_sandbox_rename,
            bridge_sandbox_delete,
            bridge_sandbox_backup,
            bridge_sandbox_set_ask_on_launch,
            bridge_sandbox_set_start_minimized,
            bridge_sandbox_set_backup_on_exit,
            bridge_sandbox_set_backup_schedule,
            bridge_sandbox_launch_main,
            bridge_drain_open_files,
            bridge_shell_open_folder,
            bridge_take_shell_notices,
            bridge_lan_discover_peers,
            bridge_usb_drives_list
        ])
        .run(context)
        .expect("error while running the Pedigree desktop shell");
}
