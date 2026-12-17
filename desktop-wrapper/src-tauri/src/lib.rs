//! Thin Tauri v2 Windows shell for The Free Pedigree Project.
//!
//! The shell serves the existing built `dist/` (built with `npm run build -- --base=/`) from
//! Tauri's embedded asset protocol. It owns only window lifecycle, the tray and the bridge
//! commands named in `desktop-wrapper/BRIDGE_CONTRACT.md`.

use base64::Engine as _;
use serde_json::json;
use std::fs;
use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

mod oauth_loopback;
mod shell_naming;

use oauth_loopback::{
    http_response_for_request, is_allowed_oauth_authorize_url, OAuthCallbackPayload,
    OAUTH_LOOPBACK_ADDR, OAUTH_LOOPBACK_REDIRECT_URI, OAUTH_LOOPBACK_TIMEOUT_SECS,
};
use shell_naming::{next_print_window_label, safe_file_name, safe_storage_key};

/// Static page in `dist/` that shows one document and calls the system print dialog.
/// It never starts the app, so a print never opens the PWA or its storage a second time.
const PRINT_WINDOW_PAGE: &str = "desktop-print.html";

/// One active loopback listener at a time; a new sign-in stops the old one first.
static OAUTH_LISTENER: Mutex<Option<OAuthListener>> = Mutex::new(None);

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

fn storage_root(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|dir| dir.join("bridge-storage"))
        .map_err(|err| err.to_string())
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
    let picked = app
        .dialog()
        .file()
        .set_file_name(&safe_name)
        .blocking_save_file();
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
    let window = match WebviewWindowBuilder::new(
        &app,
        &label,
        WebviewUrl::App(PRINT_WINDOW_PAGE.into()),
    )
    .title(print_title)
    .inner_size(900.0, 1100.0)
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                // Print windows are short-lived and have a new label each time. Without this rule
                // the plugin saves every `print-*` label in the window-state file.
                .with_filter(|label| !shell_naming::is_print_window_label(label))
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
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
}};"#,
                OAUTH_LOOPBACK_REDIRECT_URI
            );
            let _main_window = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::App("index.html".into()),
            )
            .title("The Free Pedigree Project")
            .inner_size(1280.0, 860.0)
            .min_inner_size(960.0, 640.0)
            .resizable(true)
            .initialization_script(init_script)
            .build()?;

            let show_item = MenuItem::with_id(app, "show", "Show Pedigree", true, None::<&str>)?;
            let back_item = MenuItem::with_id(app, "back", "Back", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &back_item, &quit_item])?;

            if let Some(icon) = app.default_window_icon().cloned() {
                TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("The Free Pedigree Project")
                    .menu(&menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.unminimize();
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "back" => {
                            let _ = app.emit_to("main", "app://back-press", ());
                        }
                        "quit" => {
                            app.exit(0);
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
                            }
                        }
                    })
                    .build(app)?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bridge_export_binary,
            bridge_print_document,
            bridge_storage_op,
            bridge_open_external,
            bridge_oauth_start
        ])
        .run(tauri::generate_context!())
        .expect("error while running the Pedigree desktop shell");
}
