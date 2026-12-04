//! Stadia Controller HID Input Report Parser.
//!
//! Decodes raw HID packets from the Google Stadia Controller (VID `0x18D1`, PID `0x9400`)
//! over both USB-C wired and Bluetooth Low Energy (BLE) connections into a normalized
//! [`RawControllerState`] structure that includes standard gamepad inputs as well as
//! the Stadia-specific Assistant, Capture, and Stadia Home buttons.

use serde::{Deserialize, Serialize};

/// Google LLC USB/Bluetooth Vendor ID.
pub const STADIA_VID: u16 = 0x18D1;

/// Google Stadia Controller (Rev. A) Product ID.
pub const STADIA_PID: u16 = 0x9400;

/// Standard HID Input Report ID used by the Stadia controller over USB and BLE.
pub const STADIA_INPUT_REPORT_ID: u8 = 0x03;

/// Active physical transport used by a connected Stadia controller.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ConnectionMode {
    Usb,
    Bluetooth,
    Disconnected,
}

/// Every digital button on the Google Stadia controller, including the three
/// center buttons that do not map to standard XInput/PlayStation layouts.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StadiaButton {
    A,
    B,
    X,
    Y,
    L1,
    R1,
    L2Digital,
    R2Digital,
    L3,
    R3,
    DpadUp,
    DpadDown,
    DpadLeft,
    DpadRight,
    Options,
    Menu,
    Stadia,
    Assistant,
    Capture,
}

impl StadiaButton {
    /// Returns all digital buttons in a canonical display/serialization order.
    pub const ALL: [StadiaButton; 19] = [
        StadiaButton::A,
        StadiaButton::B,
        StadiaButton::X,
        StadiaButton::Y,
        StadiaButton::L1,
        StadiaButton::R1,
        StadiaButton::L2Digital,
        StadiaButton::R2Digital,
        StadiaButton::L3,
        StadiaButton::R3,
        StadiaButton::DpadUp,
        StadiaButton::DpadDown,
        StadiaButton::DpadLeft,
        StadiaButton::DpadRight,
        StadiaButton::Options,
        StadiaButton::Menu,
        StadiaButton::Stadia,
        StadiaButton::Assistant,
        StadiaButton::Capture,
    ];
}

/// Normalized 2D analog stick reading in the range `[-1.0, 1.0]`.
/// `+x` is right, `+y` is down (matching standard HID/screen coordinates).
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
pub struct StickAxis {
    pub x: f32,
    pub y: f32,
}

/// Complete decoded state of a Stadia controller from a single HID input report.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RawControllerState {
    pub connected: bool,
    pub connection_mode: ConnectionMode,
    pub a: bool,
    pub b: bool,
    pub x: bool,
    pub y: bool,
    pub l1: bool,
    pub r1: bool,
    pub l2_digital: bool,
    pub r2_digital: bool,
    pub l3: bool,
    pub r3: bool,
    pub dpad_up: bool,
    pub dpad_down: bool,
    pub dpad_left: bool,
    pub dpad_right: bool,
    pub options: bool,
    pub menu: bool,
    pub stadia: bool,
    pub assistant: bool,
    pub capture: bool,
    pub left_stick: StickAxis,
    pub right_stick: StickAxis,
    /// Analog L2 trigger travel in `[0.0, 1.0]`.
    pub l2: f32,
    /// Analog R2 trigger travel in `[0.0, 1.0]`.
    pub r2: f32,
}

impl Default for RawControllerState {
    fn default() -> Self {
        Self {
            connected: false,
            connection_mode: ConnectionMode::Disconnected,
            a: false,
            b: false,
            x: false,
            y: false,
            l1: false,
            r1: false,
            l2_digital: false,
            r2_digital: false,
            l3: false,
            r3: false,
            dpad_up: false,
            dpad_down: false,
            dpad_left: false,
            dpad_right: false,
            options: false,
            menu: false,
            stadia: false,
            assistant: false,
            capture: false,
            left_stick: StickAxis::default(),
            right_stick: StickAxis::default(),
            l2: 0.0,
            r2: 0.0,
        }
    }
}

impl RawControllerState {
    /// Queries whether a specific [`StadiaButton`] is currently pressed.
    pub fn is_pressed(&self, button: StadiaButton) -> bool {
        match button {
            StadiaButton::A => self.a,
            StadiaButton::B => self.b,
            StadiaButton::X => self.x,
            StadiaButton::Y => self.y,
            StadiaButton::L1 => self.l1,
            StadiaButton::R1 => self.r1,
            StadiaButton::L2Digital => self.l2_digital,
            StadiaButton::R2Digital => self.r2_digital,
            StadiaButton::L3 => self.l3,
            StadiaButton::R3 => self.r3,
            StadiaButton::DpadUp => self.dpad_up,
            StadiaButton::DpadDown => self.dpad_down,
            StadiaButton::DpadLeft => self.dpad_left,
            StadiaButton::DpadRight => self.dpad_right,
            StadiaButton::Options => self.options,
            StadiaButton::Menu => self.menu,
            StadiaButton::Stadia => self.stadia,
            StadiaButton::Assistant => self.assistant,
            StadiaButton::Capture => self.capture,
        }
    }

    /// Sets the pressed state of a specific [`StadiaButton`].
    pub fn set_pressed(&mut self, button: StadiaButton, pressed: bool) {
        match button {
            StadiaButton::A => self.a = pressed,
            StadiaButton::B => self.b = pressed,
            StadiaButton::X => self.x = pressed,
            StadiaButton::Y => self.y = pressed,
            StadiaButton::L1 => self.l1 = pressed,
            StadiaButton::R1 => self.r1 = pressed,
            StadiaButton::L2Digital => self.l2_digital = pressed,
            StadiaButton::R2Digital => self.r2_digital = pressed,
            StadiaButton::L3 => self.l3 = pressed,
            StadiaButton::R3 => self.r3 = pressed,
            StadiaButton::DpadUp => self.dpad_up = pressed,
            StadiaButton::DpadDown => self.dpad_down = pressed,
            StadiaButton::DpadLeft => self.dpad_left = pressed,
            StadiaButton::DpadRight => self.dpad_right = pressed,
            StadiaButton::Options => self.options = pressed,
            StadiaButton::Menu => self.menu = pressed,
            StadiaButton::Stadia => self.stadia = pressed,
            StadiaButton::Assistant => self.assistant = pressed,
            StadiaButton::Capture => self.capture = pressed,
        }
    }
}

/// Converts an unsigned 8-bit stick axis (`0..=255`, center `128`) into `[-1.0, 1.0]`.
///
/// The Stadia firmware reports `0x80` (128) at rest, `0x00` at full negative deflection,
/// and `0xFF` at full positive deflection. We normalize asymmetrically around `128.0` so
/// rest maps to exact `0.0` while full extremes reach `-1.0` and `+1.0`.
#[inline]
pub fn normalize_stick_u8(raw: u8) -> f32 {
    if raw == 128 {
        0.0
    } else if raw < 128 {
        ((raw as f32) - 128.0) / 128.0
    } else {
        ((raw as f32) - 128.0) / 127.0
    }
}

/// Converts an unsigned 8-bit trigger reading (`0..=255`) into `[0.0, 1.0]`.
#[inline]
pub fn normalize_trigger_u8(raw: u8) -> f32 {
    (raw as f32) / 255.0
}

/// Decodes a 4-bit HID hat-switch value (`0..=7` clockwise from North, `8` neutral)
/// into `(up, down, left, right)` booleans.
#[inline]
pub fn decode_hat_switch(hat: u8) -> (bool, bool, bool, bool) {
    match hat & 0x0F {
        0 => (true, false, false, false),  // N
        1 => (true, false, false, true),   // NE
        2 => (false, false, false, true),  // E
        3 => (false, true, false, true),   // SE
        4 => (false, true, false, false),  // S
        5 => (false, true, true, false),   // SW
        6 => (false, false, true, false),  // W
        7 => (true, false, true, false),   // NW
        _ => (false, false, false, false), // Neutral (8 or 15)
    }
}

/// Parses a raw HID input report from a Google Stadia controller (USB-C or Bluetooth BLE).
///
/// # Arguments
/// * `report` - Raw byte slice read from `hidapi`. Standard reports begin with Report ID `0x03`
///   and have at least 10 bytes (`[0x03, hat, btn1, btn2, lx, ly, rx, ry, l2, r2]`).
///   On some BLE stacks that strip the Report ID byte, a 9-byte payload without the leading
///   `0x03` is also accepted cleanly.
/// * `mode` - The detected physical transport (`Usb` or `Bluetooth`).
///
/// # Returns
/// `Some(RawControllerState)` when the report is valid, or `None` for non-input or malformed packets.
pub fn parse_stadia_report(report: &[u8], mode: ConnectionMode) -> Option<RawControllerState> {
    // Determine byte offset depending on whether the OS HID stack included Report ID 0x03.
    let payload = if report.len() >= 10 && report[0] == STADIA_INPUT_REPORT_ID {
        &report[1..10]
    } else if report.len() == 9 {
        // Some macOS/BLE drivers omit the leading report ID byte when reading single-report endpoints.
        &report[0..9]
    } else {
        return None;
    };

    let hat = payload[0];
    let btn1 = payload[1];
    let btn2 = payload[2];

    let (dpad_up, dpad_down, dpad_left, dpad_right) = decode_hat_switch(hat);

    // Byte 1 (btn1) bit layout verified against Google Stadia USB & Bluetooth HID descriptors:
    //   bit 0: Capture
    //   bit 1: Google Assistant
    //   bit 2: L2 digital switch
    //   bit 3: R2 digital switch
    //   bit 4: Stadia Home
    //   bit 5: Menu (≡)
    //   bit 6: Options (...)
    //   bit 7: R3 (Right stick click)
    let capture = (btn1 & 0x01) != 0;
    let assistant = (btn1 & 0x02) != 0;
    let l2_digital = (btn1 & 0x04) != 0;
    let r2_digital = (btn1 & 0x08) != 0;
    let stadia = (btn1 & 0x10) != 0;
    let menu = (btn1 & 0x20) != 0;
    let options = (btn1 & 0x40) != 0;
    let r3 = (btn1 & 0x80) != 0;

    // Byte 2 (btn2) bit layout:
    //   bit 0: L3 (Left stick click)
    //   bit 1: R1
    //   bit 2: L1
    //   bit 3: Y
    //   bit 4: X
    //   bit 5: B
    //   bit 6: A
    let l3 = (btn2 & 0x01) != 0;
    let r1 = (btn2 & 0x02) != 0;
    let l1 = (btn2 & 0x04) != 0;
    let y = (btn2 & 0x08) != 0;
    let x = (btn2 & 0x10) != 0;
    let b = (btn2 & 0x20) != 0;
    let a = (btn2 & 0x40) != 0;

    let left_stick = StickAxis {
        x: normalize_stick_u8(payload[3]),
        y: normalize_stick_u8(payload[4]),
    };
    let right_stick = StickAxis {
        x: normalize_stick_u8(payload[5]),
        y: normalize_stick_u8(payload[6]),
    };

    let l2 = normalize_trigger_u8(payload[7]);
    let r2 = normalize_trigger_u8(payload[8]);

    Some(RawControllerState {
        connected: true,
        connection_mode: mode,
        a,
        b,
        x,
        y,
        l1,
        r1,
        l2_digital,
        r2_digital,
        l3,
        r3,
        dpad_up,
        dpad_down,
        dpad_left,
        dpad_right,
        options,
        menu,
        stadia,
        assistant,
        capture,
        left_stick,
        right_stick,
        l2,
        r2,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_neutral_usb_report() {
        let report = [0x03, 0x08, 0x00, 0x00, 0x80, 0x80, 0x80, 0x80, 0x00, 0x00];
        let state = parse_stadia_report(&report, ConnectionMode::Usb).expect("valid report");
        assert!(state.connected);
        assert_eq!(state.connection_mode, ConnectionMode::Usb);
        assert_eq!(state.left_stick.x, 0.0);
        assert_eq!(state.left_stick.y, 0.0);
        assert_eq!(state.l2, 0.0);
        assert_eq!(state.r2, 0.0);
        assert!(!state.assistant && !state.capture && !state.stadia);
    }

    #[test]
    fn parses_unused_stadia_buttons_and_dpad_diagonals() {
        // Hat = 1 (NE -> up + right), btn1 = Capture | Assistant | Stadia (0x13), btn2 = A | L1 (0x44)
        let report = [0x03, 0x01, 0x13, 0x44, 0x00, 0xFF, 0xFF, 0x00, 0xFF, 0x80];
        let state =
            parse_stadia_report(&report, ConnectionMode::Bluetooth).expect("valid BLE report");
        assert!(state.dpad_up && state.dpad_right && !state.dpad_down && !state.dpad_left);
        assert!(state.capture);
        assert!(state.assistant);
        assert!(state.stadia);
        assert!(state.a);
        assert!(state.l1);
        assert!(!state.b);
        assert!((state.left_stick.x - (-1.0)).abs() < 1e-5);
        assert!((state.left_stick.y - 1.0).abs() < 1e-5);
        assert!((state.l2 - 1.0).abs() < 1e-5);
        assert!((state.r2 - (128.0 / 255.0)).abs() < 1e-4);
    }

    #[test]
    fn accepts_9_byte_report_without_report_id_prefix() {
        let report = [0x04, 0x02, 0x08, 0x80, 0x80, 0x80, 0x80, 0x00, 0x00];
        let state = parse_stadia_report(&report, ConnectionMode::Bluetooth).expect("9-byte BLE");
        assert!(state.dpad_down);
        assert!(state.assistant);
        assert!(state.y);
    }

    #[test]
    fn rejects_invalid_report_id_or_short_packet() {
        assert!(parse_stadia_report(&[0x01, 0x08, 0, 0, 0, 0, 0, 0, 0, 0], ConnectionMode::Usb)
            .is_none());
        assert!(parse_stadia_report(&[0x03, 0x08, 0], ConnectionMode::Usb).is_none());
    }
}
