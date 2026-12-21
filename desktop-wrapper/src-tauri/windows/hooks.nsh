; SPDX-FileCopyrightText: 2024-2026 AskKim
; SPDX-License-Identifier: AGPL-3.0-or-later
;
; PART 1 — FOR HUMANS: Adds a private/domain-network firewall rule for the app so local sync can
;   reach this PC, and removes the rule when the app is uninstalled.
; PART 2 — FOR AI / DEVELOPERS: Tauri NSIS installer hooks for the Windows shell. The rule allows
;   inbound traffic for pedigree-desktop.exe on private and domain networks only (never Public);
;   the Public profile is deliberately excluded.

!macro NSIS_HOOK_POSTINSTALL
  DetailPrint "Adding local-sync firewall rule (private and domain networks only)"
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="Free Pedigree Project Local Sync" dir=in action=allow program="$INSTDIR\pedigree-desktop.exe" profile=private,domain enable=yes'
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DetailPrint "Removing local-sync firewall rule"
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="Free Pedigree Project Local Sync"'
!macroend
