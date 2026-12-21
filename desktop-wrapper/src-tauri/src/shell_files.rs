//! Pure-std helpers for files handed to the Windows shell by the OS:
//! file associations, Jump List tasks and drag-and-drop onto the main window.
//!
//! Kept `std`-only so its unit tests run with `rustc --edition 2021 --test` on any host.

use std::path::{Path, PathBuf};

/// Largest incoming file the shell will read into memory for the app's import hub.
/// The app's own bridge ceiling is the second guard after this one.
pub const MAX_INCOMING_FILE_BYTES: u64 = 150 * 1024 * 1024;

const SUPPORTED_EXTENSIONS: [&str; 5] = ["json", "zip", "sqlite", "sqlite3", "db"];

/// True when the file name ends in an extension the import hub accepts.
pub fn is_supported_incoming_name(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    let Some(ext) = lower.rsplit_once('.').map(|(_, ext)| ext) else {
        return false;
    };
    SUPPORTED_EXTENSIONS.contains(&ext)
}

/// True when `path` names an existing file with a supported import extension.
pub fn is_supported_incoming_path(path: &Path) -> bool {
    let Some(name) = path.file_name().and_then(|value| value.to_str()) else {
        return false;
    };
    is_supported_incoming_name(name) && path.is_file()
}

/// MIME type passed to the app for one supported extension.
pub fn incoming_mime_for_name(name: &str) -> &'static str {
    let lower = name.to_ascii_lowercase();
    if lower.ends_with(".json") {
        "application/json"
    } else if lower.ends_with(".zip") {
        "application/zip"
    } else if lower.ends_with(".sqlite") || lower.ends_with(".sqlite3") || lower.ends_with(".db") {
        "application/vnd.sqlite3"
    } else {
        "application/octet-stream"
    }
}

/// Extracts file arguments from an OS command line, resolving relative paths against `cwd`.
/// Flags and unrelated arguments are ignored, and only supported existing files are returned.
pub fn collect_launch_file_paths(args: &[String], cwd: &Path) -> Vec<PathBuf> {
    let mut files = Vec::new();
    for arg in args {
        if arg.is_empty() || arg.starts_with('-') {
            continue;
        }
        let path = PathBuf::from(arg);
        let resolved = if path.is_absolute() { path } else { cwd.join(path) };
        if is_supported_incoming_path(&resolved) {
            files.push(resolved);
        }
    }
    files
}

/// True when a Jump List task (`--task import`) or a supported file argument asks the shell
/// to open the Import / Export hub on launch.
pub fn wants_import_route(args: &[String], cwd: &Path) -> bool {
    let has_import_task = args.windows(2).any(|pair| {
        pair[0] == "--task" && pair[1].eq_ignore_ascii_case("import")
    }) || args
        .iter()
        .any(|arg| arg.eq_ignore_ascii_case("--task=import"));
    has_import_task || !collect_launch_file_paths(args, cwd).is_empty()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("pedigree-shell-files-{label}-{nanos}"));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    #[test]
    fn supported_extensions_cover_backup_transfer_and_database_files() {
        assert!(is_supported_incoming_name("herd-backup.json"));
        assert!(is_supported_incoming_name("rabbit-transfer.JSON"));
        assert!(is_supported_incoming_name("workspace.zip"));
        assert!(is_supported_incoming_name("records.sqlite"));
        assert!(is_supported_incoming_name("records.sqlite3"));
        assert!(is_supported_incoming_name("records.db"));
        assert!(!is_supported_incoming_name("notes.txt"));
        assert!(!is_supported_incoming_name("no-extension"));
        assert!(!is_supported_incoming_name(".json"));
    }

    #[test]
    fn mime_types_match_the_import_hub_accept_list() {
        assert_eq!(incoming_mime_for_name("backup.json"), "application/json");
        assert_eq!(incoming_mime_for_name("bundle.zip"), "application/zip");
        assert_eq!(incoming_mime_for_name("herd.sqlite3"), "application/vnd.sqlite3");
        assert_eq!(incoming_mime_for_name("unknown.bin"), "application/octet-stream");
    }

    #[test]
    fn launch_args_keep_only_supported_existing_files_and_resolve_relative_paths() {
        let root = temp_dir("launch");
        let nested = root.join("nested");
        fs::create_dir_all(&nested).unwrap();
        fs::write(nested.join("transfer.json"), b"{}").unwrap();
        fs::write(root.join("notes.txt"), b"hello").unwrap();
        let args = vec![
            "C:/Program Files/Pedigree/pedigree-desktop.exe".to_string(),
            "--task".to_string(),
            "open".to_string(),
            "nested/transfer.json".to_string(),
            "notes.txt".to_string(),
            "missing.json".to_string(),
        ];

        let files = collect_launch_file_paths(&args, &root);
        assert_eq!(files, vec![nested.join("transfer.json")]);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn import_route_follows_the_jump_list_task_or_a_supported_file() {
        let root = temp_dir("route");
        fs::write(root.join("backup.json"), b"{}").unwrap();
        assert!(wants_import_route(
            &["--task".to_string(), "import".to_string()],
            &root
        ));
        assert!(wants_import_route(&["--task=import".to_string()], &root));
        assert!(wants_import_route(&["backup.json".to_string()], &root));
        assert!(!wants_import_route(
            &["--task".to_string(), "open".to_string()],
            &root
        ));
        assert!(!wants_import_route(&[], &root));

        let _ = fs::remove_dir_all(&root);
    }
}
