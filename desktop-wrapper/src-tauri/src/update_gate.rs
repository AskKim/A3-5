//! Pure-std safety rules for the Windows shell updater.
//!
//! Kept `std`-only so its unit tests run with `rustc --edition 2021 --test` on any host.
//! The Tauri command layer calls these before it reports an update or asks the installer to run.

/// True only for update metadata that carries a non-empty signature and an HTTPS download URL.
/// Tauri's updater verifies the signature bytes and the signed app version on download/install;
/// this guard refuses to even offer an unsigned or plaintext update.
pub fn is_trusted_update_metadata(signature: &str, download_url: &str) -> bool {
    let trimmed = signature.trim();
    !trimmed.is_empty()
        && trimmed.len() >= 16
        && !trimmed.chars().any(|ch| ch.is_whitespace())
        && download_url.starts_with("https://")
}

/// Why the shell must not restart for an update right now, in priority order.
/// `applying` covers an install already running, then an open print window, then a native dialog.
pub fn is_shell_busy_reason(
    applying: bool,
    open_print_windows: usize,
    native_dialogs: usize,
) -> Option<&'static str> {
    if applying {
        Some("applying")
    } else if open_print_windows > 0 {
        Some("print")
    } else if native_dialogs > 0 {
        Some("dialog")
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::{is_shell_busy_reason, is_trusted_update_metadata};

    #[test]
    fn accepts_signed_https_metadata() {
        assert!(is_trusted_update_metadata(
            "dW50cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzAwMDAwMDAw",
            "https://github.com/AskKim/A3-5/releases/download/v0.1.0/setup.exe"
        ));
    }

    #[test]
    fn rejects_unsigned_or_blank_signature() {
        assert!(!is_trusted_update_metadata("", "https://example.com/setup.exe"));
        assert!(!is_trusted_update_metadata("   ", "https://example.com/setup.exe"));
        assert!(!is_trusted_update_metadata("short", "https://example.com/setup.exe"));
        assert!(!is_trusted_update_metadata(
            "not a base64 signature value",
            "https://example.com/setup.exe"
        ));
    }

    #[test]
    fn rejects_non_https_download_url() {
        assert!(!is_trusted_update_metadata(
            "dW50cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzAwMDAwMDAw",
            "http://example.com/setup.exe"
        ));
        assert!(!is_trusted_update_metadata(
            "dW50cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzAwMDAwMDAw",
            "file:///C:/setup.exe"
        ));
    }

    #[test]
    fn busy_reason_priority_order() {
        assert_eq!(is_shell_busy_reason(false, 0, 0), None);
        assert_eq!(is_shell_busy_reason(false, 0, 1), Some("dialog"));
        assert_eq!(is_shell_busy_reason(false, 1, 1), Some("print"));
        assert_eq!(is_shell_busy_reason(true, 1, 1), Some("applying"));
    }
}
