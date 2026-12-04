//! Analog Trigger (L2 / R2) Deadzone and Hair-Trigger Processing.
//!
//! Applies inner/outer deadzones and an optional hair-trigger mode that snaps
//! trigger output to 100% as soon as physical travel crosses a configurable threshold.

use serde::{Deserialize, Serialize};

/// Tuning configuration for a single analog trigger (L2 or R2).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TriggerTuning {
    /// Minimum travel `[0.0, 0.5]` before trigger registers input.
    pub inner_deadzone: f32,
    /// Travel `[0.5, 1.0]` at which trigger reaches full 1.0 output.
    pub outer_deadzone: f32,
    /// When enabled, crossing `hair_trigger_threshold` immediately outputs `1.0`.
    pub hair_trigger: bool,
    /// Actuation point `[0.05, 0.95]` used when `hair_trigger` is enabled.
    pub hair_trigger_threshold: f32,
}

impl Default for TriggerTuning {
    fn default() -> Self {
        Self {
            inner_deadzone: 0.04,
            outer_deadzone: 0.96,
            hair_trigger: false,
            hair_trigger_threshold: 0.25,
        }
    }
}

/// Processes a raw trigger reading `[0.0, 1.0]` according to [`TriggerTuning`].
pub fn process_trigger(raw: f32, tuning: &TriggerTuning) -> f32 {
    let val = raw.clamp(0.0, 1.0);
    let inner = tuning.inner_deadzone.clamp(0.0, 0.6);
    let outer = tuning.outer_deadzone.clamp(inner + 0.05, 1.0);

    if val <= inner {
        return 0.0;
    }

    if tuning.hair_trigger {
        let threshold = tuning.hair_trigger_threshold.clamp(inner, 0.95);
        return if val >= threshold { 1.0 } else { 0.0 };
    }

    ((val - inner) / (outer - inner)).clamp(0.0, 1.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hair_trigger_snaps_to_full_output() {
        let tuning = TriggerTuning {
            inner_deadzone: 0.05,
            outer_deadzone: 0.95,
            hair_trigger: true,
            hair_trigger_threshold: 0.20,
        };
        assert_eq!(process_trigger(0.15, &tuning), 0.0);
        assert_eq!(process_trigger(0.21, &tuning), 1.0);
    }

    #[test]
    fn analog_trigger_rescales_linearly_between_deadzones() {
        let tuning = TriggerTuning {
            inner_deadzone: 0.1,
            outer_deadzone: 0.9,
            hair_trigger: false,
            hair_trigger_threshold: 0.25,
        };
        assert_eq!(process_trigger(0.05, &tuning), 0.0);
        assert!((process_trigger(0.5, &tuning) - 0.5).abs() < 1e-4);
        assert_eq!(process_trigger(0.95, &tuning), 1.0);
    }
}
