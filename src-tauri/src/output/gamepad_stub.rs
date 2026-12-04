//! Fallback Virtual Gamepad Stub (macOS / Unsupported Virtual Driver Platforms).
//!
//! macOS restricts unsigned virtual gamepad kernel/DriverKit extensions, so StadiaPro
//! gracefully falls back to native HID reading + Keyboard/Mouse macro output and
//! reports the capability cleanly to the UI.

#![cfg(not(any(target_os = "windows", target_os = "linux")))]

use crate::hid::parser::StickAxis;
use crate::mapper::actions::VirtualGamepadButton;
use std::collections::HashSet;

pub struct VirtualGamepad;

impl VirtualGamepad {
    pub fn try_new() -> Result<Self, String> {
        Err("Virtual Xbox 360 gamepad emulation is not natively available on macOS without a signed DriverKit extension; Keyboard/Mouse macro output and live tuning/diagnostics remain active.".into())
    }

    pub fn update(
        &mut self,
        _buttons: &HashSet<VirtualGamepadButton>,
        _left_stick: StickAxis,
        _right_stick: StickAxis,
        _l2: f32,
        _r2: f32,
    ) {
    }
}
