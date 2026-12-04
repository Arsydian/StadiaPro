//! StadiaPro Tauri Application Library Root.
//!
//! Wires together HID hardware I/O, analog tuning, button remapping, macro playback,
//! diagnostics, profile storage, system tray background execution, and IPC commands.

pub mod commands;
pub mod diagnostics;
pub mod hid;
pub mod macros;
pub mod mapper;
pub mod output;
pub mod profiles;
pub mod tray;
pub mod tuning;

use commands::{
    calibrate_stick_center, delete_profile, export_profile, get_app_store, get_driver_status,
    import_profile, reset_diagnostics, run_macro_now, save_profile, select_profile,
    start_hid_loop, start_macro_recording, stop_macro_recording, test_rumble, update_settings,
    AppState,
};
use std::sync::Arc;
use tauri::WindowEvent;
use tauri_plugin_autostart::MacosLauncher;

/// Launches the Tauri desktop application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "stadiapro=info".into()),
        )
        .init();

    let app_state = Arc::new(AppState::new());
    let state_for_setup = Arc::clone(&app_state);
    let state_for_close = Arc::clone(&app_state);

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .manage(app_state)
        .setup(move |app| {
            let handle = app.handle().clone();
            let _ = tray::setup_tray(&handle);
            start_hid_loop(handle, Arc::clone(&state_for_setup));
            Ok(())
        })
        .on_window_event(move |window, event| {
            // Minimize to system tray instead of exiting when `minimize_to_tray` is enabled.
            if let WindowEvent::CloseRequested { api, .. } = event {
                let minimize = state_for_close
                    .store
                    .lock()
                    .map(|s| s.settings.minimize_to_tray)
                    .unwrap_or(true);
                if minimize {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_app_store,
            select_profile,
            save_profile,
            delete_profile,
            export_profile,
            import_profile,
            update_settings,
            calibrate_stick_center,
            test_rumble,
            reset_diagnostics,
            start_macro_recording,
            stop_macro_recording,
            run_macro_now,
            get_driver_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running StadiaPro");
}
