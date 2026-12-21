//! Pure-std helpers for local shell backups (scheduled and on-exit).
//!
//! Kept `std`-only so its unit tests run with `rustc --edition 2021 --test` on any host.

use std::path::{Path, PathBuf};

/// Folder name under the active sandbox for local backup zips.
pub const BACKUPS_DIR_NAME: &str = "backups";
/// Folder name under the active sandbox for shell logs.
pub const LOGS_DIR_NAME: &str = "logs";
/// Marker file at the sandboxes root that records the last failed local backup.
pub const BACKUP_FAILURE_FILE: &str = "_last_backup_failure.txt";
/// Marker file inside the backups folder that records the last successful scheduled day.
pub const LAST_SCHEDULE_DAY_FILE: &str = "_last_scheduled_backup_day.txt";

/// True for the two folder kinds `bridge_shell_open_folder` accepts.
pub fn is_valid_folder_kind(kind: &str) -> bool {
    kind == BACKUPS_DIR_NAME || kind == LOGS_DIR_NAME
}

/// True when `schedule` is a supported schedule value.
pub fn is_valid_backup_schedule(schedule: &str) -> bool {
    schedule == "off" || schedule == "daily"
}

/// True when a scheduled local backup is due for the active sandbox.
pub fn is_backup_due(schedule: &str, last_success_day: Option<&str>, today: &str) -> bool {
    if schedule != "daily" {
        return false;
    }
    match last_success_day {
        Some(day) => day.trim() != today,
        None => true,
    }
}

/// UTC day string (`YYYY-MM-DD`) from Unix seconds.
pub fn utc_day_string(unix_secs: u64) -> String {
    let (year, month, day) = civil_from_days((unix_secs / 86_400) as i64);
    format!("{year:04}-{month:02}-{day:02}")
}

/// UTC stamp safe for a Windows file name (`YYYYMMDD-HHMMSSZ`) from Unix seconds.
pub fn backup_stamp(unix_secs: u64) -> String {
    let days = (unix_secs / 86_400) as i64;
    let rem = unix_secs % 86_400;
    let (year, month, day) = civil_from_days(days);
    let hour = rem / 3_600;
    let minute = (rem % 3_600) / 60;
    let second = rem % 60;
    format!("{year:04}{month:02}{day:02}-{hour:02}{minute:02}{second:02}Z")
}

/// File name for one local backup zip.
pub fn local_backup_filename(stamp: &str) -> String {
    format!("pedigree-local-backup-{stamp}.zip")
}

/// Resolves the backups or logs folder for one active sandbox.
pub fn folder_under_sandbox(sandbox_dir: &Path, kind: &str) -> Option<PathBuf> {
    if !is_valid_folder_kind(kind) {
        return None;
    }
    Some(sandbox_dir.join(kind))
}

/// Howard Hinnant's civil-from-days algorithm (days since 1970-01-01 -> year, month, day).
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (if m <= 2 { y + 1 } else { y }, m as u32, d as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn folder_kinds_and_schedules_are_allowlisted() {
        assert!(is_valid_folder_kind("backups"));
        assert!(is_valid_folder_kind("logs"));
        assert!(!is_valid_folder_kind("../records"));
        assert!(is_valid_backup_schedule("off"));
        assert!(is_valid_backup_schedule("daily"));
        assert!(!is_valid_backup_schedule("hourly"));
    }

    #[test]
    fn daily_schedule_runs_once_per_utc_day() {
        assert!(!is_backup_due("off", None, "2026-12-21"));
        assert!(is_backup_due("daily", None, "2026-12-21"));
        assert!(!is_backup_due("daily", Some("2026-12-21"), "2026-12-21"));
        assert!(is_backup_due("daily", Some("2026-12-20"), "2026-12-21"));
    }

    #[test]
    fn unix_time_formats_to_utc_day_and_windows_safe_stamp() {
        // 2026-12-21T04:35:47Z
        let secs = 1_797_827_747;
        assert_eq!(utc_day_string(secs), "2026-12-21");
        assert_eq!(backup_stamp(secs), "20261221-043547Z");
        assert_eq!(
            local_backup_filename(&backup_stamp(secs)),
            "pedigree-local-backup-20261221-043547Z.zip"
        );
    }

    #[test]
    fn folder_paths_stay_under_the_sandbox() {
        let root = Path::new("C:/records/sandboxes/main");
        assert_eq!(
            folder_under_sandbox(root, "backups"),
            Some(root.join("backups"))
        );
        assert_eq!(folder_under_sandbox(root, "logs"), Some(root.join("logs")));
        assert_eq!(folder_under_sandbox(root, ".."), None);
    }
}
