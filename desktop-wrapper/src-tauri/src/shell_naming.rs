//! Pure naming helpers for the Windows shell.
//!
//! This module uses only `std`, so its unit tests can run with `rustc --test` on any host
//! without compiling Tauri or WebView2.

use std::sync::atomic::{AtomicU64, Ordering};

/// Monotonic part of a print window label, so two prints in the same millisecond never share one.
static PRINT_WINDOW_SEQUENCE: AtomicU64 = AtomicU64::new(1);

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
}
