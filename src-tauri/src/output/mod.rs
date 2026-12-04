//! Cross-Platform Virtual Output Orchestrator.
//!
//! Unifies the platform-specific virtual Xbox 360 gamepad (`ViGEmBus` on Windows,
//! `uinput` on Linux, graceful stub on macOS) with the cross-platform keyboard/mouse
//! and screenshot backend (`enigo`), and reports live driver readiness to the UI.

pub mod kbm;

#[cfg(target_os = "windows")]
mod gamepad_win;
#[cfg(target_os = "windows")]
use gamepad_win::VirtualGamepad;

#[cfg(target_os = "linux")]
mod gamepad_linux;
#[cfg(target_os = "linux")]
use gamepad_linux::VirtualGamepad;

#[cfg(not(any(target_os = "windows", target_os = "linux")))]
mod gamepad_stub;
#[cfg(not(any(target_os = "windows", target_os = "linux")))]
use gamepad_stub::VirtualGamepad;

use crate::hid::parser::StickAxis;
use crate::mapper::actions::VirtualGamepadButton;
use kbm::KbmOutput;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use tracing::{info, warn};

/// Driver readiness metadata exposed to the Settings modal and top status bar.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverStatus {
    pub os: String,
    pub virtual_gamepad_available: bool,
    pub virtual_gamepad_message: String,
    pub kbm_available: bool,
}

/// Manages active virtual gamepad and keyboard/mouse output channels.
pub struct VirtualOutputManager {
    gamepad: Option<VirtualGamepad>,
    gamepad_message: String,
    kbm: KbmOutput,
    /// Additional virtual gamepad buttons currently held by running macros.
    macro_buttons: HashSet<VirtualGamepadButton>,
    /// Keyboard keys held by base/shift bindings in the previous frame (for clean release).
    prev_held_keys: HashSet<String>,
}

impl VirtualOutputManager {
    /// Initializes virtual output backends, degrading gracefully if optional OS
    /// virtual gamepad drivers (`ViGEmBus` / `/dev/uinput`) are unavailable.
    pub fn new() -> Self {
        let (gamepad, gamepad_message) = match VirtualGamepad::try_new() {
            Ok(gp) => {
                info!("Virtual Xbox 360 gamepad backend initialized");
                (Some(gp), "Virtual Xbox 360 Controller active".to_string())
            }
            Err(msg) => {
                warn!("Virtual gamepad unavailable: {msg}");
                (None, msg)
            }
        };

        Self {
            gamepad,
            gamepad_message,
            kbm: KbmOutput::new(),
            macro_buttons: HashSet::new(),
            prev_held_keys: HashSet::new(),
        }
    }

    /// Returns current OS driver availability for display in the UI.
    pub fn driver_status(&self) -> DriverStatus {
        DriverStatus {
            os: std::env::consts::OS.to_string(),
            virtual_gamepad_available: self.gamepad.is_some(),
            virtual_gamepad_message: self.gamepad_message.clone(),
            kbm_available: self.kbm.is_available(),
        }
    }

    /// Presses or releases a virtual gamepad button on behalf of an active macro.
    pub fn set_macro_gamepad_button(&mut self, button: VirtualGamepadButton, down: bool) {
        if down {
            self.macro_buttons.insert(button);
        } else {
            self.macro_buttons.remove(&button);
        }
    }

    /// Injects a keyboard key event on behalf of an active macro.
    pub fn send_macro_key(&mut self, key: &str, down: bool) {
        self.kbm.send_key(key, down);
    }

    /// Triggers an OS screenshot (default Capture button action).
    pub fn trigger_screenshot(&mut self) {
        self.kbm.trigger_screenshot();
    }

    /// Flushes the combined physical + macro virtual controller state and held key diffs.
    pub fn flush_frame(
        &mut self,
        buttons: &HashSet<VirtualGamepadButton>,
        held_keys: &HashSet<String>,
        left_stick: StickAxis,
        right_stick: StickAxis,
        l2: f32,
        r2: f32,
    ) {
        // Union physical remapped buttons with any buttons currently held by an active macro.
        let mut combined = buttons.clone();
        combined.extend(self.macro_buttons.iter().copied());

        if let Some(gp) = self.gamepad.as_mut() {
            gp.update(&combined, left_stick, right_stick, l2, r2);
        }

        // Release keys no longer held.
        for key in self.prev_held_keys.difference(held_keys) {
            self.kbm.send_key(key, false);
        }
        // Press newly held keys.
        for key in held_keys.difference(&self.prev_held_keys) {
            self.kbm.send_key(key, true);
        }
        self.prev_held_keys = held_keys.clone();
    }
}

impl Default for VirtualOutputManager {
    fn default() -> Self {
        Self::new()
    }
}
