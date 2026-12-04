//! Stadia Controller Rumble (Haptics) Output Report Builder.
//!
//! Constructs HID Output Report `0x05` packets to drive the left (low-frequency)
//! and right (high-frequency) eccentric rotating mass (ERM) motors inside the
//! Stadia controller grips.

/// HID Output Report ID for Stadia controller rumble commands.
pub const STADIA_RUMBLE_REPORT_ID: u8 = 0x05;

/// Builds a 5-byte Stadia HID rumble output packet.
///
/// # Arguments
/// * `left_motor` - Normalized low-frequency (left grip) intensity in `[0.0, 1.0]`.
/// * `right_motor` - Normalized high-frequency (right grip) intensity in `[0.0, 1.0]`.
/// * `scale` - User-configured master rumble intensity multiplier in `[0.0, 1.0]`.
///
/// # Returns
/// A 5-byte array `[0x05, left_lsb, left_msb, right_lsb, right_msb]` ready to pass
/// to `HidDevice::write`.
pub fn build_rumble_report(left_motor: f32, right_motor: f32, scale: f32) -> [u8; 5] {
    let clamped_scale = scale.clamp(0.0, 1.0);
    let left_val = ((left_motor.clamp(0.0, 1.0) * clamped_scale) * (u16::MAX as f32)).round() as u16;
    let right_val =
        ((right_motor.clamp(0.0, 1.0) * clamped_scale) * (u16::MAX as f32)).round() as u16;

    let [l_lsb, l_msb] = left_val.to_le_bytes();
    let [r_lsb, r_msb] = right_val.to_le_bytes();

    [STADIA_RUMBLE_REPORT_ID, l_lsb, l_msb, r_lsb, r_msb]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_full_and_zero_rumble_reports() {
        assert_eq!(build_rumble_report(0.0, 0.0, 1.0), [0x05, 0, 0, 0, 0]);
        assert_eq!(
            build_rumble_report(1.0, 1.0, 1.0),
            [0x05, 0xFF, 0xFF, 0xFF, 0xFF]
        );
    }

    #[test]
    fn respects_master_scale_and_clamping() {
        let packet = build_rumble_report(2.0, 0.5, 0.5);
        let left = u16::from_le_bytes([packet[1], packet[2]]);
        let right = u16::from_le_bytes([packet[3], packet[4]]);
        assert!((left as i32 - 32768).abs() <= 1);
        assert!((right as i32 - 16384).abs() <= 1);
    }
}
