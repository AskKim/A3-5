//! Pure naming helpers for the Windows shell.
//!
//! This module uses only `std`, so its unit tests can run with `rustc --test` on any host
//! without compiling Tauri or WebView2.

use std::sync::atomic::{AtomicU64, Ordering};

/// Monotonic part of a print window label, so two prints in the same millisecond never share one.
static PRINT_WINDOW_SEQUENCE: AtomicU64 = AtomicU64::new(1);

/// Windows reserved device names. A file or key with one of these stems is refused or renamed.
const RESERVED_DEVICE_NAMES: [&str; 22] = [
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

/// Builds a unique label for a print window: `print-<millis>-<sequence>`.
///
/// The old label was `print-<millis>`, so two prints in the same millisecond collided and the
/// second closed the first. The sequence number makes the label unique even with the same millis.
pub fn next_print_window_label(now_millis: u128) -> String {
    let sequence = PRINT_WINDOW_SEQUENCE.fetch_add(1, Ordering::Relaxed);
    format!("print-{now_millis}-{sequence}")
}

/// True when a window label belongs to a print window (the window-state plugin skips these).
pub fn is_print_window_label(label: &str) -> bool {
    label.starts_with("print-")
}

/// True when the part before the first dot is a Windows reserved device name.
fn is_reserved_device_name(name: &str) -> bool {
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    RESERVED_DEVICE_NAMES.contains(&stem.as_str())
}

/// Turns an app export filename into a name Windows accepts.
///
/// Keeps only the last path part, replaces `: * ? " < > |` and path separators with `-`, drops
/// control characters, removes trailing dots and spaces, prefixes reserved device names with `_`
/// (`CON.txt` becomes `_CON.txt`), and falls back to `export.bin` when nothing is left.
pub fn safe_file_name(filename: &str) -> String {
    let base = filename.rsplit(['/', '\\']).next().unwrap_or("");
    let replaced: String = base
        .chars()
        .filter(|ch| !ch.is_control())
        .map(|ch| {
            if matches!(ch, ':' | '*' | '?' | '"' | '<' | '>' | '|' | '/' | '\\') {
                '-'
            } else {
                ch
            }
        })
        .collect();
    let trimmed = replaced.trim().trim_end_matches(['.', ' ']).trim();
    if trimmed.is_empty() {
        return "export.bin".to_string();
    }
    if is_reserved_device_name(trimmed) {
        return format!("_{trimmed}");
    }
    trimmed.to_string()
}

/// Accepts only a plain storage key: ASCII letters, digits, `.`, `_` and `-`, at most 200 chars,
/// no leading or trailing dot, no `..`, and no Windows reserved device name (`CON`, `CON.json`,
/// `COM1`, `NUL`, ...).
///
/// The storage bridge uses the key as a file name under the app-data storage folder, so the key
/// obeys the same Windows file rules. Measured app keys: the store contract's 207 keys are all
/// plain (`activeSpeciesData`, `backupStatus`, ...), and the backup vault id is `manual_<millis>`.
/// `NativeBridgeStorageAdapter` scopes keys as `kv__<namespace>__<key>`: each part keeps ASCII
/// letters and digits, and every other UTF-16 code unit becomes `_<lowercase hex>_` (`:` is
/// `_3a_`, `.` is `_2e_`, `_` is `_5f_`). Those scoped keys use only letters, digits and `_`, so
/// they pass this rule; a raw colon key such as `app_core:activeSpeciesData` is still refused.
pub fn safe_storage_key(key: &str) -> Result<String, String> {
    if key.is_empty()
        || key.len() > 200
        || key.starts_with('.')
        || key.ends_with('.')
        || key.contains("..")
        || is_reserved_device_name(key)
        || !key
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '-'))
    {
        return Err("Invalid storage key".to_string());
    }
    Ok(key.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn win_print_boots_app_1_print_labels_do_not_collide_in_the_same_millisecond() {
        let first = next_print_window_label(1_700_000_000_000);
        let second = next_print_window_label(1_700_000_000_000);
        assert_ne!(first, second, "two prints in one millisecond must get different labels");
        assert!(first.starts_with("print-1700000000000-"));
        assert!(second.starts_with("print-1700000000000-"));
    }

    #[test]
    fn win_print_boots_app_1_window_state_skips_print_labels() {
        assert!(is_print_window_label(&next_print_window_label(0)));
        assert!(!is_print_window_label("main"));
    }

    #[test]
    fn win_filenames_1_replaces_windows_invalid_characters() {
        assert_eq!(safe_file_name(r#"a:b*c?d"e<f>g|h.htm"#), "a-b-c-d-e-f-g-h.htm");
    }

    #[test]
    fn win_filenames_1_strips_path_components_and_separators() {
        assert_eq!(safe_file_name(r"C:\Users\tester\exports\pedigree.htm"), "pedigree.htm");
        assert_eq!(safe_file_name("../../etc/passwd"), "passwd");
        assert_eq!(safe_file_name(r"folder\report.zip"), "report.zip");
    }

    #[test]
    fn win_filenames_1_trims_trailing_dot_and_space() {
        assert_eq!(safe_file_name("report. . "), "report");
        assert_eq!(safe_file_name("pedigree.htm."), "pedigree.htm");
        assert_eq!(safe_file_name("  padded name  "), "padded name");
    }

    #[test]
    fn win_filenames_1_prefixes_reserved_device_names() {
        assert_eq!(safe_file_name("CON"), "_CON");
        assert_eq!(safe_file_name("NUL"), "_NUL");
        assert_eq!(safe_file_name("CON.txt"), "_CON.txt");
        assert_eq!(safe_file_name("com1"), "_com1");
        assert_eq!(safe_file_name("LPT9.log"), "_LPT9.log");
    }

    #[test]
    fn win_filenames_1_empty_or_control_only_falls_back() {
        assert_eq!(safe_file_name(""), "export.bin");
        assert_eq!(safe_file_name("..."), "export.bin");
        assert_eq!(safe_file_name("a\u{0000}b"), "ab");
        assert_eq!(safe_file_name("   "), "export.bin");
    }

    #[test]
    fn win_filenames_1_keeps_real_app_export_names() {
        for name in [
            "meadowbrook-rabbitry-rabbit-task-list-2026-12-17.htm",
            "meadowbrook-rabbitry-rabbit-stock-sheet-2026-12-17.htm",
            "meadowbrook-rabbitry-rabbit-breeding-tick-sheet-2026-12-17.htm",
            "entry-form-spring-show-2026-12-17.htm",
            "pedigree-error-logs-2026-12-17.zip",
            "pedigree-card-willow.html",
            "pedigree-nyr201-3gen-2026-12-17.htm",
            "meadowbrook-rabbitry-rabbit-export-2026-12-17.csv",
            "delta_local.json",
        ] {
            assert_eq!(safe_file_name(name), name, "{name} must pass through unchanged");
        }
    }

    #[test]
    fn win_filenames_1_plain_storage_keys_are_accepted() {
        for key in [
            "activeSpeciesData",
            "appConfig",
            "backupStatus",
            "coldStoreBundles",
            "manual_1734000000000",
            "pre_reset-1734000000000",
            "workspace.v2",
        ] {
            assert_eq!(safe_storage_key(key), Ok(key.to_string()), "{key} must be accepted");
        }
    }

    #[test]
    fn win_filenames_1_scoped_bridge_keys_are_accepted() {
        for key in [
            "kv__app_5f_core__activeSpeciesData",
            "kv__app_5f_core__backupStatus",
            "kv__app_5f_core__rt_3a_text",
            "kv__app_5f_core__a_2e_b",
            "kv__a3_5_2d_5_3a_app_5f_db__a_5f_b",
            "kv__app_5f_core__manual_5f_1734000000000",
        ] {
            assert_eq!(safe_storage_key(key), Ok(key.to_string()), "{key} must be accepted");
        }
    }

    #[test]
    fn win_filenames_1_storage_key_refuses_colon_and_invalid_characters() {
        for key in [
            "app_core:activeSpeciesData",
            "C:key",
            "a*b",
            "a?b",
            "a\"b",
            "a<b",
            "a>b",
            "a|b",
            "a/b",
            r"a\b",
            "a\u{0000}b",
            "a\nb",
        ] {
            assert!(safe_storage_key(key).is_err(), "{key} must be refused");
        }
    }

    #[test]
    fn win_filenames_1_storage_key_refuses_reserved_names_and_trailing_dot() {
        for key in ["CON", "con.json", "NUL", "PRN", "AUX", "COM1", "lpt9.txt", "key.", ".hidden", "..", "a..b"] {
            assert!(safe_storage_key(key).is_err(), "{key} must be refused");
        }
    }

    #[test]
    fn win_filenames_1_storage_key_refuses_empty_and_overlong_keys() {
        assert!(safe_storage_key("").is_err());
        assert!(safe_storage_key(&"a".repeat(201)).is_err());
        assert!(safe_storage_key(&"a".repeat(200)).is_ok());
    }
}
