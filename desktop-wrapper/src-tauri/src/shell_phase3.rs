//! Pure-std helpers for the Windows Phase 3 extras: LAN discovery datagrams and removable-drive
//! detection. The Windows-only drive calls compile behind `cfg(windows)`; the helpers and tests
//! run on any host with `rustc --edition 2021 --test`.

/// UDP port used by the shell's LAN discovery request/reply.
pub const LAN_DISCOVERY_PORT: u16 = 45872;
/// Request line sent to the LAN broadcast address.
pub const LAN_DISCOVERY_REQUEST: &str = "PEDIGREE_DISCOVER_V1";
/// Reply line prefix for a discovered Pedigree shell.
pub const LAN_PEER_PREFIX: &str = "PEDIGREE_PEER_V1";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LanPeer {
    pub app: String,
    pub name: String,
    pub port: u16,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RemovableDrive {
    pub path: String,
    pub label: String,
    pub free_bytes: u64,
    pub total_bytes: u64,
}

/// True when a received datagram is the discovery request (surrounding whitespace ignored).
pub fn is_discovery_request(text: &str) -> bool {
    text.trim() == LAN_DISCOVERY_REQUEST
}

/// One-line reply that never contains tabs or newlines from the product name.
pub fn discovery_reply(app_id: &str, name: &str, port: u16) -> String {
    format!(
        "{LAN_PEER_PREFIX}\t{}\t{}\t{}",
        sanitize_field(app_id),
        sanitize_field(name),
        port
    )
}

/// Parses one reply line; malformed lines and non-shell ports return `None`.
pub fn parse_discovery_reply(line: &str) -> Option<LanPeer> {
    let trimmed = line.trim();
    let mut parts = trimmed.split('\t');
    if parts.next()? != LAN_PEER_PREFIX {
        return None;
    }
    let app = parts.next()?.to_string();
    let name = parts.next()?.to_string();
    let port: u16 = parts.next()?.parse().ok()?;
    if parts.next().is_some() || app.is_empty() || name.is_empty() || port == 0 {
        return None;
    }
    Some(LanPeer { app, name, port })
}

fn sanitize_field(value: &str) -> String {
    value
        .chars()
        .filter(|ch| *ch != '\t' && *ch != '\r' && *ch != '\n')
        .take(80)
        .collect()
}

/// Drive root for a zero-based bit index (`0 -> "A:\\"`), or `None` outside `A`–`Z`.
pub fn drive_root_for_index(index: u32) -> Option<String> {
    if index >= 26 {
        return None;
    }
    let letter = (b'A' + index as u8) as char;
    Some(format!("{letter}:\\"))
}

#[cfg(windows)]
pub fn list_removable_drives() -> Result<Vec<RemovableDrive>, String> {
    use windows::core::PCWSTR;
    use windows::Win32::Storage::FileSystem::{
        GetDiskFreeSpaceExW, GetDriveTypeW, GetLogicalDrives, GetVolumeInformationW,
    };

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain(std::iter::once(0)).collect()
    }

    let mask = unsafe { GetLogicalDrives() };
    if mask == 0 {
        return Err("Windows did not return any logical drives.".to_string());
    }
    let mut drives = Vec::new();
    for index in 0..26u32 {
        if mask & (1 << index) == 0 {
            continue;
        }
        let Some(root) = drive_root_for_index(index) else {
            continue;
        };
        let wide_root = wide(&root);
        // 2 = DRIVE_REMOVABLE (USB flash drive or card reader).
        let kind = unsafe { GetDriveTypeW(PCWSTR(wide_root.as_ptr())) };
        if kind != 2 {
            continue;
        }
        let mut label_buf = [0u16; 261];
        let mut fs_buf = [0u16; 261];
        let mut label = String::new();
        if unsafe {
            GetVolumeInformationW(
                PCWSTR(wide_root.as_ptr()),
                Some(&mut label_buf),
                None,
                None,
                None,
                Some(&mut fs_buf),
            )
        }
        .is_ok()
        {
            let len = label_buf.iter().position(|&c| c == 0).unwrap_or(0);
            label = String::from_utf16_lossy(&label_buf[..len]);
        }
        let mut free = 0u64;
        let mut total = 0u64;
        let has_space = unsafe {
            GetDiskFreeSpaceExW(
                PCWSTR(wide_root.as_ptr()),
                Some(&mut free),
                Some(&mut total),
                None,
            )
        }
        .is_ok();
        drives.push(RemovableDrive {
            path: root,
            label,
            free_bytes: if has_space { free } else { 0 },
            total_bytes: if has_space { total } else { 0 },
        });
    }
    Ok(drives)
}

#[cfg(not(windows))]
pub fn list_removable_drives() -> Result<Vec<RemovableDrive>, String> {
    Err("USB drive detection is available on Windows only.".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovery_round_trips_and_sanitizes_fields() {
        assert!(is_discovery_request("  PEDIGREE_DISCOVER_V1\r\n"));
        assert!(!is_discovery_request("PEDIGREE_DISCOVER_V2"));
        let line = discovery_reply("org.askkim.pedigree", "Kim's\tHerd\n", 45872);
        assert!(!line.contains('\n'));
        assert_eq!(line.matches('\t').count(), 3);
        let peer = parse_discovery_reply(&line).expect("valid peer");
        assert_eq!(peer.app, "org.askkim.pedigree");
        assert_eq!(peer.name, "Kim'sHerd");
        assert_eq!(peer.port, 45872);
    }

    #[test]
    fn malformed_discovery_replies_are_rejected() {
        assert_eq!(parse_discovery_reply("hello"), None);
        assert_eq!(parse_discovery_reply("PEDIGREE_PEER_V1\ta\tb\t0"), None);
        assert_eq!(parse_discovery_reply("PEDIGREE_PEER_V1\ta\tb\t123\textra"), None);
        assert_eq!(parse_discovery_reply("PEDIGREE_PEER_V1\t\tb\t123"), None);
    }

    #[test]
    fn drive_roots_cover_a_to_z_only() {
        assert_eq!(drive_root_for_index(0).as_deref(), Some("A:\\"));
        assert_eq!(drive_root_for_index(4).as_deref(), Some("E:\\"));
        assert_eq!(drive_root_for_index(25).as_deref(), Some("Z:\\"));
        assert_eq!(drive_root_for_index(26), None);
    }
}
