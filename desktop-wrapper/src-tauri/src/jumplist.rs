//! Windows taskbar and Start-menu Jump List tasks for the desktop shell.
//!
//! The Windows implementation uses `ICustomDestinationList`; other hosts compile a no-op so
//! the Linux static tests still build. The Jump List code itself needs a Windows host to compile.

/// Command-line flag a Jump List task passes back to the shell.
pub const TASK_ARG: &str = "--task";

/// User tasks shown when a keeper right-clicks the app on the Windows taskbar or Start menu.
pub const TASKS: [(&str, &str, &str); 2] = [
    ("open", "Open Pedigree", "Open the herd workspace"),
    (
        "import",
        "Import Backup or Transfer File",
        "Open the Import / Export hub",
    ),
];

/// Builds the command-line arguments for one Jump List task.
pub fn task_arguments(action: &str) -> String {
    format!("{TASK_ARG} {action}")
}

/// Registers the app's Jump List tasks when running on Windows. Other hosts do nothing.
#[cfg(windows)]
pub fn register(app_id: &str) -> Result<(), String> {
    use std::path::Path;
    use windows::core::{HSTRING, Interface};
    use windows::Win32::Storage::EnhancedStorage::PKEY_Title;
    use windows::Win32::System::Com::StructuredStorage::PROPVARIANT;
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_INPROC_SERVER,
        COINIT_APARTMENTTHREADED,
    };
    use windows::Win32::UI::Shell::Common::{IObjectArray, IObjectCollection};
    use windows::Win32::UI::Shell::PropertiesSystem::IPropertyStore;
    use windows::Win32::UI::Shell::{
        DestinationList, EnumerableObjectCollection, ICustomDestinationList, IShellLinkW,
        ShellLink,
    };

    fn try_register(app_id: &str, exe: &Path) -> windows::core::Result<()> {
        let initialized = unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.is_ok();
        let result = (|| unsafe {
            let dest_list: ICustomDestinationList =
                CoCreateInstance(&DestinationList, None, CLSCTX_INPROC_SERVER)?;
            dest_list.SetAppID(&HSTRING::from(app_id))?;
            let mut min_slots = 0u32;
            let _removed: IObjectArray = dest_list.BeginList(&mut min_slots)?;
            let collection: IObjectCollection =
                CoCreateInstance(&EnumerableObjectCollection, None, CLSCTX_INPROC_SERVER)?;
            let exe_h = HSTRING::from(exe.as_os_str());
            for (action, title, description) in TASKS {
                let link: IShellLinkW =
                    CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)?;
                link.SetPath(&exe_h)?;
                link.SetArguments(&HSTRING::from(task_arguments(action).as_str()))?;
                link.SetDescription(&HSTRING::from(description))?;
                link.SetIconLocation(&exe_h, 0)?;
                let store: IPropertyStore = link.cast()?;
                store.SetValue(&PKEY_Title, &PROPVARIANT::from(title))?;
                store.Commit()?;
                collection.AddObject(&link)?;
            }
            let tasks_array: IObjectArray = collection.cast()?;
            dest_list.AddUserTasks(&tasks_array)?;
            dest_list.CommitList()
        })();
        if initialized {
            unsafe { CoUninitialize() };
        }
        result
    }

    let exe = std::env::current_exe().map_err(|err| err.to_string())?;
    try_register(app_id, &exe).map_err(|err| err.to_string())
}

/// Registers the app's Jump List tasks when running on Windows. Other hosts do nothing.
#[cfg(not(windows))]
pub fn register(_app_id: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn task_arguments_match_the_launch_parser() {
        assert_eq!(task_arguments("open"), "--task open");
        assert_eq!(task_arguments("import"), "--task import");
        let import = TASKS.iter().any(|(action, _, _)| *action == "import");
        let open = TASKS.iter().any(|(action, _, _)| *action == "open");
        assert!(open && import);
    }
}
