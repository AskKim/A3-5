//! Pure-std sandbox folder management, naming, and non-destructive legacy migration
//! for the Windows desktop shell.
//!
//! Kept `std`-only so its unit tests run with `rustc --edition 2021 --test` on any host.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};

/// Marker file placed next to `pedigree-desktop.exe` in portable zip builds.
pub const PORTABLE_MARKER_FILE: &str = "portable.marker";

/// Manifest file stored at the root of the sandboxes directory.
pub const SANDBOX_MANIFEST_FILE: &str = "sandboxes.json";

/// Windows reserved device names that cannot be used as sandbox folder names.
const RESERVED_DEVICE_NAMES: [&str; 22] = [
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SandboxEntry {
    pub id: String,
    pub name: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SandboxManifest {
    pub active_id: String,
    pub ask_on_launch: bool,
    pub sandboxes: Vec<SandboxEntry>,
}

/// Resolves whether the shell is running as a portable build (`portable.marker` beside the exe)
/// and returns `(sandboxes_root, is_portable)`.
///
/// - Portable: `<exe_dir>/sandboxes`
/// - Installed: `<app_local_data_dir>/sandboxes`
pub fn resolve_sandboxes_root(exe_dir: &Path, app_local_data_dir: &Path) -> (PathBuf, bool) {
    let is_portable = exe_dir.join(PORTABLE_MARKER_FILE).is_file();
    if is_portable {
        (exe_dir.join("sandboxes"), true)
    } else {
        (app_local_data_dir.join("sandboxes"), false)
    }
}

/// Produces a safe ASCII folder id from a user-provided sandbox name.
/// Guarantees no path separators, no `..`, no reserved Windows device names, and non-empty output.
pub fn sanitize_sandbox_id(name: &str, existing_ids: &[String]) -> String {
    let mut slug = String::new();
    let mut prev_dash = false;
    for ch in name.trim().chars() {
        if ch.is_ascii_alphanumeric() {
            slug.push(ch.to_ascii_lowercase());
            prev_dash = false;
        } else if !prev_dash && !slug.is_empty() {
            slug.push('-');
            prev_dash = true;
        }
    }
    let slug = slug.trim_matches('-').to_string();
    let mut base = if slug.is_empty() {
        "sandbox".to_string()
    } else {
        slug.chars().take(40).collect()
    };
    if RESERVED_DEVICE_NAMES.contains(&base.to_ascii_uppercase().as_str()) {
        base = format!("s-{base}");
    }
    if !existing_ids.iter().any(|id| id == &base) {
        return base;
    }
    let mut counter = 2usize;
    loop {
        let candidate = format!("{base}-{counter}");
        if !existing_ids.iter().any(|id| id == &candidate) {
            return candidate;
        }
        counter += 1;
    }
}

/// True when `entry_path` is the backup zip being written, so the archive never reads itself
/// back while walking the sandbox folder.
pub fn is_backup_destination(entry_path: &Path, dest_zip: &Path) -> bool {
    if entry_path == dest_zip {
        return true;
    }
    match (fs::canonicalize(entry_path), fs::canonicalize(dest_zip)) {
        (Ok(entry), Ok(dest)) => entry == dest,
        _ => false,
    }
}

/// Validates that a sandbox id is safe to join onto `sandboxes_root`.
pub fn is_valid_sandbox_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 64
        && !id.starts_with('.')
        && !id.ends_with('.')
        && !id.contains("..")
        && !RESERVED_DEVICE_NAMES.contains(&id.to_ascii_uppercase().as_str())
        && id
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_'))
}

/// Recursively copies `src` to `dst` without modifying or deleting `src`.
pub fn copy_dir_recursive(src: &Path, dst: &Path) -> io::Result<()> {
    if !src.is_dir() {
        return Err(io::Error::new(
            io::ErrorKind::NotFound,
            "Source directory does not exist",
        ));
    }
    fs::create_dir_all(dst)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let file_type = entry.file_type()?;
        let src_path = entry.path();
        let dst_path = dst.join(entry.file_name());
        if file_type.is_dir() {
            copy_dir_recursive(&src_path, &dst_path)?;
        } else if file_type.is_file() {
            fs::copy(&src_path, &dst_path)?;
        }
    }
    Ok(())
}

/// On first run (when `sandboxes_root` has no manifest yet), copies any existing legacy
/// `EBWebView` folder into `<sandboxes_root>/<first_id>/EBWebView` without modifying the original.
/// Skipped for admin-test builds so testing never touches keeper records.
pub fn migrate_legacy_ebwebview_if_needed(
    sandboxes_root: &Path,
    legacy_ebwebview_dir: Option<&Path>,
    is_admin_test: bool,
    first_id: &str,
) -> Result<bool, String> {
    if is_admin_test || !is_valid_sandbox_id(first_id) {
        return Ok(false);
    }
    let Some(legacy_dir) = legacy_ebwebview_dir else {
        return Ok(false);
    };
    if !legacy_dir.is_dir() {
        return Ok(false);
    }
    let target_ebwebview = sandboxes_root.join(first_id).join("EBWebView");
    if target_ebwebview.exists() {
        return Ok(false);
    }
    copy_dir_recursive(legacy_dir, &target_ebwebview)
        .map_err(|err| format!("Could not copy existing records into first sandbox: {err}"))?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("pedigree-sandbox-test-{label}-{nanos}"));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    #[test]
    fn portable_marker_selects_exe_sandboxes_folder() {
        let root = temp_dir("portable");
        let exe_dir = root.join("portable-app");
        let local_app_data = root.join("local-app-data");
        fs::create_dir_all(&exe_dir).unwrap();
        fs::create_dir_all(&local_app_data).unwrap();

        let (installed_path, is_portable) = resolve_sandboxes_root(&exe_dir, &local_app_data);
        assert!(!is_portable);
        assert_eq!(installed_path, local_app_data.join("sandboxes"));

        fs::write(exe_dir.join(PORTABLE_MARKER_FILE), "portable\n").unwrap();
        let (portable_path, is_portable) = resolve_sandboxes_root(&exe_dir, &local_app_data);
        assert!(is_portable);
        assert_eq!(portable_path, exe_dir.join("sandboxes"));

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn sanitize_sandbox_id_handles_unicode_reserved_and_duplicates() {
        assert_eq!(sanitize_sandbox_id("Kim's Herd", &[]), "kim-s-herd");
        assert_eq!(sanitize_sandbox_id("CON", &[]), "s-con");
        assert_eq!(sanitize_sandbox_id("...", &[]), "sandbox");
        let existing = vec!["main".to_string(), "main-2".to_string()];
        assert_eq!(sanitize_sandbox_id("Main", &existing), "main-3");
    }

    #[test]
    fn backup_saved_inside_sandbox_is_never_zipped_into_itself() {
        let root = temp_dir("backup-self");
        let src = root.join("sandbox");
        fs::create_dir_all(&src).unwrap();
        fs::write(src.join("data.txt"), b"keeper-records").unwrap();
        let dest = src.join("backup.zip");
        fs::write(&dest, b"partial-zip").unwrap();

        assert!(is_backup_destination(&dest, &dest));
        assert!(!is_backup_destination(&src.join("data.txt"), &dest));

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn legacy_ebwebview_is_copied_without_modifying_source_and_skipped_for_admin_test() {
        let root = temp_dir("migrate");
        let legacy = root.join("legacy").join("EBWebView");
        fs::create_dir_all(legacy.join("Default")).unwrap();
        fs::write(legacy.join("Default").join("data.bin"), b"keeper-records").unwrap();

        let admin_sandboxes = root.join("admin-sandboxes");
        let migrated_admin =
            migrate_legacy_ebwebview_if_needed(&admin_sandboxes, Some(&legacy), true, "main")
                .unwrap();
        assert!(!migrated_admin);
        assert!(!admin_sandboxes.join("main").exists());

        let keeper_sandboxes = root.join("keeper-sandboxes");
        let migrated_keeper =
            migrate_legacy_ebwebview_if_needed(&keeper_sandboxes, Some(&legacy), false, "main")
                .unwrap();
        assert!(migrated_keeper);
        assert_eq!(
            fs::read(keeper_sandboxes.join("main/EBWebView/Default/data.bin")).unwrap(),
            b"keeper-records"
        );
        // Original legacy data must remain untouched in place.
        assert_eq!(
            fs::read(legacy.join("Default/data.bin")).unwrap(),
            b"keeper-records"
        );

        let _ = fs::remove_dir_all(&root);
    }
}
