//! Windows Virtual Xbox 360 Gamepad Backend (`ViGEmBus`).
//!
//! Connects to the open-source ViGEmBus kernel driver via `vigem-client` and
//! exposes a standard XInput Xbox 360 controller to Windows games.

#![cfg(target_os = "windows")]

use crate::hid::parser::StickAxis;
use crate::mapper::actions::VirtualGamepadButton;
use std::collections::HashSet;
use vigem_client::{Client, TargetId, XButtons, XGamepad, Xbox360Wired};

/// Windows ViGEmBus virtual Xbox 360 controller.
pub struct VirtualGamepad {
    target: Xbox360Wired<Client>,
}

impl VirtualGamepad {
    /// Connects to ViGEmBus and plugs in a virtual Xbox 360 controller.
    pub fn try_new() -> Result<Self, String> {
        let client = Client::connect()
            .map_err(|e| format!("ViGEmBus driver not detected (install ViGEmBus): {e:?}"))?;
        let mut target = Xbox360Wired::new(client, TargetId::XBOX360_WIRED);
        target
            .plugin()
            .map_err(|e| format!("Failed to plug in virtual Xbox 360 controller: {e:?}"))?;
        target
            .wait_ready()
            .map_err(|e| format!("Virtual Xbox 360 controller not ready: {e:?}"))?;
        Ok(Self { target })
    }

    /// Emits a full virtual Xbox 360 gamepad report via ViGEmBus.
    pub fn update(
        &mut self,
        buttons: &HashSet<VirtualGamepadButton>,
        left_stick: StickAxis,
        right_stick: StickAxis,
        l2: f32,
        r2: f32,
    ) {
        let mut raw_buttons: u16 = 0;
        let map = [
            (VirtualGamepadButton::A, XButtons::A),
            (VirtualGamepadButton::B, XButtons::B),
            (VirtualGamepadButton::X, XButtons::X),
            (VirtualGamepadButton::Y, XButtons::Y),
            (VirtualGamepadButton::Lb, XButtons::LB),
            (VirtualGamepadButton::Rb, XButtons::RB),
            (VirtualGamepadButton::Ls, XButtons::LTHUMB),
            (VirtualGamepadButton::Rs, XButtons::RTHUMB),
            (VirtualGamepadButton::Back, XButtons::BACK),
            (VirtualGamepadButton::Start, XButtons::START),
            (VirtualGamepadButton::Guide, XButtons::GUIDE),
            (VirtualGamepadButton::DpadUp, XButtons::UP),
            (VirtualGamepadButton::DpadDown, XButtons::DOWN),
            (VirtualGamepadButton::DpadLeft, XButtons::LEFT),
            (VirtualGamepadButton::DpadRight, XButtons::RIGHT),
        ];

        for (vbtn, flag) in map {
            if buttons.contains(&vbtn) {
                raw_buttons |= flag;
            }
        }

        // XInput Y axis is +up, whereas HID/screen coordinates are +down, so invert Y here.
        let to_i16 = |v: f32| (v.clamp(-1.0, 1.0) * 32767.0).round() as i16;
        let lt = if buttons.contains(&VirtualGamepadButton::Lt) {
            255
        } else {
            (l2.clamp(0.0, 1.0) * 255.0).round() as u8
        };
        let rt = if buttons.contains(&VirtualGamepadButton::Rt) {
            255
        } else {
            (r2.clamp(0.0, 1.0) * 255.0).round() as u8
        };

        let gamepad = XGamepad {
            buttons: XButtons { raw: raw_buttons },
            left_trigger: lt,
            right_trigger: rt,
            thumb_lx: to_i16(left_stick.x),
            thumb_ly: to_i16(-left_stick.y),
            thumb_rx: to_i16(right_stick.x),
            thumb_ry: to_i16(-right_stick.y),
        };

        let _ = self.target.update(&gamepad);
    }
}
