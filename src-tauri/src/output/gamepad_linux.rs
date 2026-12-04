//! Linux Virtual Xbox 360 Gamepad Backend (`uinput`).
//!
//! Creates a virtual Xbox 360 controller device via `/dev/uinput` using `evdev`
//! so tuned sticks, triggers, remapped buttons, and gamepad macros are visible
//! to all native and Proton/Steam games on Linux.

#![cfg(target_os = "linux")]

use crate::hid::parser::StickAxis;
use crate::mapper::actions::VirtualGamepadButton;
use evdev::{
    uinput::{VirtualDevice, VirtualDeviceBuilder},
    AbsInfo, AbsoluteAxisType, AttributeSet, BusType, EventType, InputEvent, InputId, Key,
    UinputAbsSetup,
};
use std::collections::HashSet;

/// Linux `uinput` virtual Xbox 360 controller.
pub struct VirtualGamepad {
    device: VirtualDevice,
}

impl VirtualGamepad {
    /// Attempts to register a new virtual Xbox 360 controller with `/dev/uinput`.
    pub fn try_new() -> Result<Self, String> {
        let mut keys = AttributeSet::<Key>::new();
        for key in [
            Key::BTN_SOUTH,
            Key::BTN_EAST,
            Key::BTN_WEST,
            Key::BTN_NORTH,
            Key::BTN_TL,
            Key::BTN_TR,
            Key::BTN_THUMBL,
            Key::BTN_THUMBR,
            Key::BTN_SELECT,
            Key::BTN_START,
            Key::BTN_MODE,
            Key::BTN_DPAD_UP,
            Key::BTN_DPAD_DOWN,
            Key::BTN_DPAD_LEFT,
            Key::BTN_DPAD_RIGHT,
        ] {
            keys.insert(key);
        }

        let stick_info = AbsInfo::new(0, -32768, 32767, 16, 128, 0);
        let trigger_info = AbsInfo::new(0, 0, 255, 0, 0, 0);

        // Identify as a standard Microsoft Xbox 360 Controller (VID 0x045E, PID 0x028E)
        // for maximum compatibility with SDL2, Steam Input, and Proton.
        let input_id = InputId::new(BusType::BUS_USB, 0x045E, 0x028E, 0x0110);

        let device = VirtualDeviceBuilder::new()
            .map_err(|e| format!("Failed to open /dev/uinput (check udev permissions): {e}"))?
            .name("StadiaPro Virtual Xbox 360 Controller")
            .input_id(input_id)
            .with_keys(&keys)
            .map_err(|e| format!("uinput key setup failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_X, stick_info))
            .map_err(|e| format!("uinput ABS_X failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_Y, stick_info))
            .map_err(|e| format!("uinput ABS_Y failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_RX, stick_info))
            .map_err(|e| format!("uinput ABS_RX failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_RY, stick_info))
            .map_err(|e| format!("uinput ABS_RY failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_Z, trigger_info))
            .map_err(|e| format!("uinput ABS_Z failed: {e}"))?
            .with_absolute_axis(&UinputAbsSetup::new(AbsoluteAxisType::ABS_RZ, trigger_info))
            .map_err(|e| format!("uinput ABS_RZ failed: {e}"))?
            .build()
            .map_err(|e| format!("uinput virtual device creation failed: {e}"))?;

        Ok(Self { device })
    }

    /// Emits a full virtual Xbox 360 controller state frame to `/dev/uinput`.
    pub fn update(
        &mut self,
        buttons: &HashSet<VirtualGamepadButton>,
        left_stick: StickAxis,
        right_stick: StickAxis,
        l2: f32,
        r2: f32,
    ) {
        let mut events = Vec::with_capacity(24);

        let mappings = [
            (VirtualGamepadButton::A, Key::BTN_SOUTH),
            (VirtualGamepadButton::B, Key::BTN_EAST),
            (VirtualGamepadButton::X, Key::BTN_WEST),
            (VirtualGamepadButton::Y, Key::BTN_NORTH),
            (VirtualGamepadButton::Lb, Key::BTN_TL),
            (VirtualGamepadButton::Rb, Key::BTN_TR),
            (VirtualGamepadButton::Ls, Key::BTN_THUMBL),
            (VirtualGamepadButton::Rs, Key::BTN_THUMBR),
            (VirtualGamepadButton::Back, Key::BTN_SELECT),
            (VirtualGamepadButton::Start, Key::BTN_START),
            (VirtualGamepadButton::Guide, Key::BTN_MODE),
            (VirtualGamepadButton::DpadUp, Key::BTN_DPAD_UP),
            (VirtualGamepadButton::DpadDown, Key::BTN_DPAD_DOWN),
            (VirtualGamepadButton::DpadLeft, Key::BTN_DPAD_LEFT),
            (VirtualGamepadButton::DpadRight, Key::BTN_DPAD_RIGHT),
        ];

        for (vbtn, key) in mappings {
            let val = if buttons.contains(&vbtn) { 1 } else { 0 };
            events.push(InputEvent::new(EventType::KEY, key.code(), val));
        }

        let to_i16 = |v: f32| (v.clamp(-1.0, 1.0) * 32767.0).round() as i32;
        let l2_final = if buttons.contains(&VirtualGamepadButton::Lt) {
            255
        } else {
            (l2.clamp(0.0, 1.0) * 255.0).round() as i32
        };
        let r2_final = if buttons.contains(&VirtualGamepadButton::Rt) {
            255
        } else {
            (r2.clamp(0.0, 1.0) * 255.0).round() as i32
        };

        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_X.0, to_i16(left_stick.x)));
        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_Y.0, to_i16(left_stick.y)));
        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_RX.0, to_i16(right_stick.x)));
        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_RY.0, to_i16(right_stick.y)));
        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_Z.0, l2_final));
        events.push(InputEvent::new(EventType::ABSOLUTE, AbsoluteAxisType::ABS_RZ.0, r2_final));

        let _ = self.device.emit(&events);
    }
}
