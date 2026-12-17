//! Thin Tauri v2 Windows shell for The Free Pedigree Project.
//!
//! The shell serves the existing built `dist/` (built with `npm run build -- --base=/`) from
//! Tauri's embedded asset protocol. It owns only window lifecycle, the tray and the bridge
//! commands named in `desktop-wrapper/BRIDGE_CONTRACT.md`.

use base64::Engine as _;
use serde_json::json;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

mod shell_naming;

use shell_naming::next_print_window_label;

/// Static page in `dist/` that shows one document and calls the system print dialog.
/// It never starts the app, so a print never opens the PWA or its storage a second time.
const PRINT_WINDOW_PAGE: &str = "desktop-print.html";

/// Loopback OAuth redirect URI injected into the app as desktop configuration.
/// The owner must register this exact URI on the existing Google OAuth client.
const OAUTH_LOOPBACK_REDIRECT_URI: &str = "http://127.0.0.1:45871/oauth/callback";

fn safe_file_name(filename: &str) -> String {
    let base = Path::new(filename)
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("export.bin");
    let cleaned: String = base
        .chars()
        .filter(|ch| !matches!(ch, '/' | '\\' | '\0'))
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        "export.bin".to_string()
    } else {
        trimmed.to_string()
    }
}

fn safe_storage_key(key: &str) -> Result<String, String> {
    if key.is_empty()
        || key.len() > 200
        || key.contains('/')
        || key.contains('\\')
        || key.contains("..")
        || key.chars().any(|ch| ch.is_control())
    {
        return Err("Invalid storage key".to_string());
    }
    Ok(key.to_string())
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
                "window.__PEDIGREE_DESKTOP_CONFIG__ = Object.freeze({{ oauthLoopbackRedirectUri: {:?} }});",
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
            bridge_open_external
        ])
        .run(tauri::generate_context!())
        .expect("error while running the Pedigree desktop shell");
}
