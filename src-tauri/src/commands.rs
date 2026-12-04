//! Tauri IPC Commands, Shared Engine State & Background HID Polling Loop.
//!
//! Bridges the low-latency Rust HID / tuning / remapping / macro engine with the
//! React frontend via Tauri commands and a throttled 60fps `controller-telemetry` event.

use crate::diagnostics::{DiagnosticsSnapshot, DiagnosticsTracker};
use crate::hid::parser::{ConnectionMode, RawControllerState};
use crate::hid::StadiaDevice;
use crate::macros::recorder::MacroRecorder;
use crate::macros::{compute_humanized_delay, MacroDefinition, MacroStep};
use crate::mapper::actions::MacroOutputMode;
use crate::mapper::MapperEngine;
use crate::output::{DriverStatus, VirtualOutputManager};
use crate::profiles::{
    export_profile_json, import_profile_json, load_store, save_store, AppSettings,
    ControllerProfile, PersistedStore,
};
use crate::tuning::apply_tuning;
use hidapi::HidApi;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State};
use tracing::{info, warn};

/// Real-time telemetry payload emitted to the frontend at ~60fps.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TelemetryPayload {
    pub raw: RawControllerState,
    pub tuned: RawControllerState,
    pub diagnostics: DiagnosticsSnapshot,
    pub shift_layer_active: bool,
    pub recording_macro: bool,
}

/// Request sent to the HID polling thread to pulse the controller's rumble motors.
#[derive(Debug, Clone, Copy)]
pub struct RumbleRequest {
    pub left: f32,
    pub right: f32,
    pub duration_ms: u64,
}

/// Central thread-safe application state shared between Tauri commands and the HID thread.
pub struct AppState {
    pub store: Mutex<PersistedStore>,
    pub raw_state: Mutex<RawControllerState>,
    pub diagnostics: Mutex<DiagnosticsTracker>,
    pub recorder: Mutex<MacroRecorder>,
    pub output: Arc<Mutex<VirtualOutputManager>>,
    pub pending_rumble: Mutex<Option<RumbleRequest>>,
}

impl AppState {
    /// Initializes application state by loading saved profiles/settings and virtual outputs.
    pub fn new() -> Self {
        Self {
            store: Mutex::new(load_store()),
            raw_state: Mutex::new(RawControllerState::default()),
            diagnostics: Mutex::new(DiagnosticsTracker::new()),
            recorder: Mutex::new(MacroRecorder::default()),
            output: Arc::new(Mutex::new(VirtualOutputManager::new())),
            pending_rumble: Mutex::new(None),
        }
    }

    /// Returns a clone of the currently selected [`ControllerProfile`].
    pub fn active_profile(&self) -> ControllerProfile {
        let guard = self.store.lock().unwrap();
        guard
            .profiles
            .iter()
            .find(|p| p.id == guard.active_profile_id)
            .cloned()
            .or_else(|| guard.profiles.first().cloned())
            .unwrap_or_else(crate::profiles::build_default_profile)
    }
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}

/// Executes a [`MacroDefinition`] asynchronously on a background Tokio task so
/// playback never blocks the HID polling thread.
pub fn spawn_macro_execution(
    macro_def: MacroDefinition,
    output: Arc<Mutex<VirtualOutputManager>>,
) {
    tauri::async_runtime::spawn(async move {
        for step in &macro_def.steps {
            match step {
                MacroStep::GamepadDown { button } => {
                    if macro_def.output_mode == MacroOutputMode::Gamepad {
                        if let Ok(mut out) = output.lock() {
                            out.set_macro_gamepad_button(*button, true);
                        }
                    }
                }
                MacroStep::GamepadUp { button } => {
                    if macro_def.output_mode == MacroOutputMode::Gamepad {
                        if let Ok(mut out) = output.lock() {
                            out.set_macro_gamepad_button(*button, false);
                        }
                    }
                }
                MacroStep::KeyDown { key } => {
                    if macro_def.output_mode == MacroOutputMode::KeyboardMouse {
                        if let Ok(mut out) = output.lock() {
                            out.send_macro_key(key, true);
                        }
                    }
                }
                MacroStep::KeyUp { key } => {
                    if macro_def.output_mode == MacroOutputMode::KeyboardMouse {
                        if let Ok(mut out) = output.lock() {
                            out.send_macro_key(key, false);
                        }
                    }
                }
                MacroStep::Delay { ms } => {
                    let wait = compute_humanized_delay(*ms, macro_def.jitter_ms);
                    tokio::time::sleep(Duration::from_millis(wait)).await;
                }
            }
        }
    });
}

/// Spawns the dedicated background HID polling thread (USB-C + Bluetooth hot-plug).
pub fn start_hid_loop(app: AppHandle, state: Arc<AppState>) {
    std::thread::spawn(move || {
        let mut api = match HidApi::new() {
            Ok(a) => a,
            Err(e) => {
                warn!("Failed to initialize HidApi: {e}");
                return;
            }
        };

        let mut device: Option<StadiaDevice> = None;
        let mut mapper = MapperEngine::new();
        let mut last_emit = Instant::now();
        let mut rumble_stop_at: Option<Instant> = None;
        let mut current_raw = RawControllerState::default();

        loop {
            // Hot-plug discovery when no controller is currently attached.
            if device.is_none() {
                match StadiaDevice::open_first(&mut api) {
                    Ok(Some(dev)) => {
                        info!("Connected Google Stadia controller via {:?}", dev.mode());
                        current_raw.connected = true;
                        current_raw.connection_mode = dev.mode();
                        device = Some(dev);
                    }
                    Ok(None) => {
                        current_raw = RawControllerState {
                            connected: false,
                            connection_mode: ConnectionMode::Disconnected,
                            ..Default::default()
                        };
                    }
                    Err(e) => {
                        warn!("HID discovery warning: {e}");
                    }
                }
            }

            // Read next HID input report if connected.
            let mut disconnected = false;
            if let Some(ref dev) = device {
                match dev.read_state(4) {
                    Ok(Some(raw)) => {
                        current_raw = raw;
                        if let Ok(mut diag) = state.diagnostics.lock() {
                            diag.record_frame(&current_raw);
                        }
                    }
                    Ok(None) => {}
                    Err(e) => {
                        warn!("Stadia controller disconnected: {e}");
                        disconnected = true;
                        current_raw = RawControllerState::default();
                    }
                }

                if !disconnected {
                    // Handle pending rumble test pulse requests from the UI.
                    if let Ok(mut pending) = state.pending_rumble.lock() {
                        if let Some(req) = pending.take() {
                            let scale = state.active_profile().tuning.rumble_intensity;
                            let _ = dev.send_rumble(req.left, req.right, scale);
                            if let Ok(mut diag) = state.diagnostics.lock() {
                                diag.rumble_left_active = req.left * scale;
                                diag.rumble_right_active = req.right * scale;
                            }
                            rumble_stop_at =
                                Some(Instant::now() + Duration::from_millis(req.duration_ms));
                        }
                    }

                    // Stop active rumble pulse once its duration elapses.
                    if let Some(stop_time) = rumble_stop_at {
                        if Instant::now() >= stop_time {
                            let _ = dev.send_rumble(0.0, 0.0, 0.0);
                            if let Ok(mut diag) = state.diagnostics.lock() {
                                diag.rumble_left_active = 0.0;
                                diag.rumble_right_active = 0.0;
                            }
                            rumble_stop_at = None;
                        }
                    }
                }
            }
            if disconnected {
                device = None;
            }

            // Save latest raw state for calibration commands.
            if let Ok(mut slot) = state.raw_state.lock() {
                *slot = current_raw.clone();
            }

            // Feed macro recorder if active.
            let recording_macro = if let Ok(mut rec) = state.recorder.lock() {
                if rec.is_active() {
                    rec.feed_frame(&current_raw);
                    true
                } else {
                    false
                }
            } else {
                false
            };

            // Apply active profile tuning & remapping.
            let profile = state.active_profile();
            let tuned = apply_tuning(&current_raw, &profile.tuning);
            let resolved = mapper.process_frame(&tuned, &profile.mapping);

            // Dispatch virtual gamepad & keyboard/mouse outputs.
            if let Ok(mut out) = state.output.lock() {
                if resolved.trigger_screenshot {
                    out.trigger_screenshot();
                }
                out.flush_frame(
                    &resolved.virtual_buttons,
                    &resolved.held_keys,
                    tuned.left_stick,
                    tuned.right_stick,
                    tuned.l2,
                    tuned.r2,
                );
            }

            // Launch any newly triggered macros asynchronously.
            for macro_id in resolved.triggered_macros {
                if let Some(m) = profile.macros.iter().find(|m| m.id == macro_id).cloned() {
                    spawn_macro_execution(m, Arc::clone(&state.output));
                }
            }

            // Emit throttled telemetry (~60fps) to the frontend visualizer.
            if last_emit.elapsed() >= Duration::from_millis(16) {
                let diag_snap = state
                    .diagnostics
                    .lock()
                    .map(|d| d.snapshot(&current_raw))
                    .unwrap_or_default();

                let payload = TelemetryPayload {
                    raw: current_raw.clone(),
                    tuned,
                    diagnostics: diag_snap,
                    shift_layer_active: resolved.shift_layer_active,
                    recording_macro,
                };
                let _ = app.emit("controller-telemetry", payload);
                last_emit = Instant::now();
            }

            if device.is_none() {
                // Poll gently when disconnected to keep CPU usage near 0%.
                std::thread::sleep(Duration::from_millis(350));
            }
        }
    });
}

// ============================================================================
// Tauri IPC Commands
// ============================================================================

/// Returns all saved profiles, the active profile ID, and app settings.
#[tauri::command]
pub fn get_app_store(state: State<'_, Arc<AppState>>) -> PersistedStore {
    state.store.lock().unwrap().clone()
}

/// Switches the active profile by ID and persists the selection.
#[tauri::command]
pub fn select_profile(
    profile_id: String,
    state: State<'_, Arc<AppState>>,
) -> Result<PersistedStore, String> {
    let mut store = state.store.lock().unwrap();
    if !store.profiles.iter().any(|p| p.id == profile_id) {
        return Err(format!("Profile '{profile_id}' not found"));
    }
    store.active_profile_id = profile_id;
    save_store(&store)?;
    Ok(store.clone())
}

/// Creates or updates a profile and persists it to disk.
#[tauri::command]
pub fn save_profile(
    profile: ControllerProfile,
    state: State<'_, Arc<AppState>>,
) -> Result<PersistedStore, String> {
    let mut store = state.store.lock().unwrap();
    if let Some(existing) = store.profiles.iter_mut().find(|p| p.id == profile.id) {
        *existing = profile;
    } else {
        store.active_profile_id = profile.id.clone();
        store.profiles.push(profile);
    }
    save_store(&store)?;
    Ok(store.clone())
}

/// Deletes a profile (preventing deletion of the last remaining profile).
#[tauri::command]
pub fn delete_profile(
    profile_id: String,
    state: State<'_, Arc<AppState>>,
) -> Result<PersistedStore, String> {
    let mut store = state.store.lock().unwrap();
    if store.profiles.len() <= 1 {
        return Err("Cannot delete the last remaining profile".into());
    }
    store.profiles.retain(|p| p.id != profile_id);
    if store.active_profile_id == profile_id {
        store.active_profile_id = store.profiles[0].id.clone();
    }
    save_store(&store)?;
    Ok(store.clone())
}

/// Exports a profile by ID as a shareable JSON string.
#[tauri::command]
pub fn export_profile(
    profile_id: String,
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    let store = state.store.lock().unwrap();
    let profile = store
        .profiles
        .iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| format!("Profile '{profile_id}' not found"))?;
    export_profile_json(profile)
}

/// Imports a shareable JSON profile, assigning a fresh unique ID if needed, and activates it.
#[tauri::command]
pub fn import_profile(
    json: String,
    state: State<'_, Arc<AppState>>,
) -> Result<PersistedStore, String> {
    let mut profile = import_profile_json(&json)?;
    let mut store = state.store.lock().unwrap();
    if store.profiles.iter().any(|p| p.id == profile.id) {
        profile.id = uuid::Uuid::new_v4().to_string();
    }
    store.active_profile_id = profile.id.clone();
    store.profiles.push(profile);
    save_store(&store)?;
    Ok(store.clone())
}

/// Updates application settings (minimize-to-tray, launch-on-startup).
#[tauri::command]
pub fn update_settings(
    settings: AppSettings,
    state: State<'_, Arc<AppState>>,
) -> Result<AppSettings, String> {
    let mut store = state.store.lock().unwrap();
    store.settings = settings.clone();
    save_store(&store)?;
    Ok(settings)
}

/// Captures the current resting stick reading as the center drift calibration offset.
#[tauri::command]
pub fn calibrate_stick_center(
    stick: String,
    state: State<'_, Arc<AppState>>,
) -> Result<ControllerProfile, String> {
    let raw = state.raw_state.lock().unwrap().clone();
    let mut store = state.store.lock().unwrap();
    let active_id = store.active_profile_id.clone();
    let profile = store
        .profiles
        .iter_mut()
        .find(|p| p.id == active_id)
        .ok_or_else(|| "Active profile not found".to_string())?;

    match stick.as_str() {
        "left" => {
            profile.tuning.left_stick.center_offset_x = raw.left_stick.x;
            profile.tuning.left_stick.center_offset_y = raw.left_stick.y;
        }
        "right" => {
            profile.tuning.right_stick.center_offset_x = raw.right_stick.x;
            profile.tuning.right_stick.center_offset_y = raw.right_stick.y;
        }
        _ => return Err("Stick must be 'left' or 'right'".into()),
    }

    let updated = profile.clone();
    save_store(&store)?;
    Ok(updated)
}

/// Triggers a timed rumble motor pulse for hardware testing in the UI.
#[tauri::command]
pub fn test_rumble(
    left: f32,
    right: f32,
    duration_ms: u64,
    state: State<'_, Arc<AppState>>,
) -> Result<(), String> {
    let mut pending = state.pending_rumble.lock().unwrap();
    *pending = Some(RumbleRequest {
        left: left.clamp(0.0, 1.0),
        right: right.clamp(0.0, 1.0),
        duration_ms: duration_ms.clamp(50, 2000),
    });
    Ok(())
}

/// Resets stick circularity buckets and live trails in the diagnostics tracker.
#[tauri::command]
pub fn reset_diagnostics(state: State<'_, Arc<AppState>>) {
    if let Ok(mut diag) = state.diagnostics.lock() {
        diag.reset_trails();
    }
}

/// Begins live macro recording from physical Stadia controller inputs.
#[tauri::command]
pub fn start_macro_recording(state: State<'_, Arc<AppState>>) {
    if let Ok(mut rec) = state.recorder.lock() {
        rec.start();
    }
}

/// Stops live macro recording and returns the captured [`MacroStep`] timeline.
#[tauri::command]
pub fn stop_macro_recording(state: State<'_, Arc<AppState>>) -> Vec<MacroStep> {
    state
        .recorder
        .lock()
        .map(|mut rec| rec.stop())
        .unwrap_or_default()
}

/// Immediately executes a macro by ID (used by the "Test Macro" button in the editor).
#[tauri::command]
pub fn run_macro_now(macro_id: String, state: State<'_, Arc<AppState>>) -> Result<(), String> {
    let profile = state.active_profile();
    let m = profile
        .macros
        .into_iter()
        .find(|m| m.id == macro_id)
        .ok_or_else(|| format!("Macro '{macro_id}' not found"))?;
    spawn_macro_execution(m, Arc::clone(&state.output));
    Ok(())
}

/// Returns current OS virtual gamepad and keyboard/mouse driver readiness.
#[tauri::command]
pub fn get_driver_status(state: State<'_, Arc<AppState>>) -> DriverStatus {
    state.output.lock().unwrap().driver_status()
}
