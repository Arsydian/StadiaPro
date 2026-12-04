//! Analog Stick Deadzone, Drift Calibration, and Response Curve Math.
//!
//! Processes raw normalized 2D stick inputs `[-1.0, 1.0]` through:
//! 1. Center drift offset subtraction (hardware calibration)
//! 2. Radial inner and outer deadzone rescaling
//! 3. Configurable response curve shaping (Linear, Exponential, S-Curve, Custom)

use crate::hid::parser::StickAxis;
use serde::{Deserialize, Serialize};

/// Supported analog stick response curve profiles.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ResponseCurve {
    /// 1:1 linear mapping after deadzone rescaling.
    Linear,
    /// Power curve (`m^exponent`) for finer micro-aiming near center.
    Exponential,
    /// Smooth S-curve (cubic Hermite / smoothstep blend) for precision near center and edge.
    SCurve,
    /// User-tunable 3-point curve using `custom_mid` at 50% physical deflection.
    Custom,
}

/// Complete tuning configuration for a single analog stick.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct StickTuning {
    /// Radial inner deadzone `[0.0, 0.5]`. Inputs below this magnitude snap to `0.0`.
    pub inner_deadzone: f32,
    /// Radial outer deadzone `[0.5, 1.0]`. Inputs above this magnitude saturate to `1.0`.
    pub outer_deadzone: f32,
    /// Center-point X drift calibration offset subtracted before deadzone evaluation.
    pub center_offset_x: f32,
    /// Center-point Y drift calibration offset subtracted before deadzone evaluation.
    pub center_offset_y: f32,
    /// Response curve shape applied to the rescaled radial magnitude.
    pub curve: ResponseCurve,
    /// Exponent used when `curve == ResponseCurve::Exponential` (typically `1.0..=3.5`).
    pub exponent: f32,
    /// Midpoint output value at 50% deflection when `curve == ResponseCurve::Custom` (`0.1..=0.9`).
    pub custom_mid: f32,
    /// Invert vertical Y axis.
    pub invert_y: bool,
}

impl Default for StickTuning {
    fn default() -> Self {
        Self {
            inner_deadzone: 0.06,
            outer_deadzone: 0.98,
            center_offset_x: 0.0,
            center_offset_y: 0.0,
            curve: ResponseCurve::Linear,
            exponent: 1.8,
            custom_mid: 0.35,
            invert_y: false,
        }
    }
}

/// Evaluates a 1D response curve over a normalized magnitude `t` in `[0.0, 1.0]`.
///
/// # Arguments
/// * `t` - Rescaled stick deflection magnitude in `[0.0, 1.0]`.
/// * `tuning` - Active [`StickTuning`] curve settings.
///
/// # Returns
/// Shaped output magnitude in `[0.0, 1.0]`.
pub fn evaluate_curve(t: f32, tuning: &StickTuning) -> f32 {
    let x = t.clamp(0.0, 1.0);
    match tuning.curve {
        ResponseCurve::Linear => x,
        ResponseCurve::Exponential => {
            let exp = tuning.exponent.clamp(0.4, 4.0);
            x.powf(exp)
        }
        ResponseCurve::SCurve => {
            // Smoothstep cubic S-curve: 3x^2 - 2x^3
            x * x * (3.0 - 2.0 * x)
        }
        ResponseCurve::Custom => {
            // Quadratic Bezier through (0,0), control point derived from `custom_mid`, and (1,1).
            // At t = 0.5, B(0.5) = 0.5 * P1_y + 0.25 => P1_y = 2 * custom_mid - 0.5.
            let mid = tuning.custom_mid.clamp(0.05, 0.95);
            let p1 = (2.0 * mid - 0.5).clamp(0.0, 1.0);
            let inv = 1.0 - x;
            (2.0 * inv * x * p1 + x * x).clamp(0.0, 1.0)
        }
    }
}

/// Applies drift calibration, radial deadzones, Y-inversion, and response curve shaping
/// to a raw analog stick reading.
pub fn process_stick(raw: StickAxis, tuning: &StickTuning) -> StickAxis {
    // Step 1: Subtract calibrated rest-center drift offset.
    let cx = (raw.x - tuning.center_offset_x).clamp(-1.0, 1.0);
    let cy_raw = (raw.y - tuning.center_offset_y).clamp(-1.0, 1.0);
    let cy = if tuning.invert_y { -cy_raw } else { cy_raw };

    // Step 2: Compute radial magnitude so diagonal inputs feel uniform.
    let mag = (cx * cx + cy * cy).sqrt();
    let inner = tuning.inner_deadzone.clamp(0.0, 0.6);
    let outer = tuning.outer_deadzone.clamp(inner + 0.05, 1.0);

    if mag <= inner || mag < 1e-6 {
        return StickAxis { x: 0.0, y: 0.0 };
    }

    // Step 3: Rescale magnitude smoothly from [inner, outer] into [0.0, 1.0].
    let normalized_mag = ((mag - inner) / (outer - inner)).clamp(0.0, 1.0);

    // Step 4: Shape magnitude through the chosen response curve.
    let shaped_mag = evaluate_curve(normalized_mag, tuning);

    // Preserve original stick angle while applying the new shaped magnitude.
    let dir_x = cx / mag;
    let dir_y = cy / mag;

    StickAxis {
        x: (dir_x * shaped_mag).clamp(-1.0, 1.0),
        y: (dir_y * shaped_mag).clamp(-1.0, 1.0),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deadzone_suppresses_small_drift() {
        let tuning = StickTuning {
            inner_deadzone: 0.10,
            ..Default::default()
        };
        let out = process_stick(StickAxis { x: 0.05, y: -0.04 }, &tuning);
        assert_eq!(out.x, 0.0);
        assert_eq!(out.y, 0.0);
    }

    #[test]
    fn center_offset_eliminates_static_drift() {
        let tuning = StickTuning {
            inner_deadzone: 0.05,
            center_offset_x: 0.12,
            center_offset_y: -0.08,
            ..Default::default()
        };
        let out = process_stick(StickAxis { x: 0.13, y: -0.07 }, &tuning);
        assert_eq!(out.x, 0.0);
        assert_eq!(out.y, 0.0);
    }

    #[test]
    fn exponential_curve_softens_midrange() {
        let tuning = StickTuning {
            inner_deadzone: 0.0,
            outer_deadzone: 1.0,
            curve: ResponseCurve::Exponential,
            exponent: 2.0,
            ..Default::default()
        };
        let out = process_stick(StickAxis { x: 0.5, y: 0.0 }, &tuning);
        assert!((out.x - 0.25).abs() < 1e-4);
    }

    #[test]
    fn custom_curve_hits_midpoint_target() {
        let tuning = StickTuning {
            curve: ResponseCurve::Custom,
            custom_mid: 0.4,
            ..Default::default()
        };
        let mid_val = evaluate_curve(0.5, &tuning);
        assert!((mid_val - 0.4).abs() < 1e-4);
    }
}
