//! Controller Analog Tuning Pipeline.
//!
//! Combines left/right stick tuning, L2/R2 trigger tuning, and master rumble
//! intensity scaling into a single [`TuningConfig`] applied to every HID frame.

pub mod curves;
pub mod triggers;

use crate::hid::parser::RawControllerState;
use curves::{process_stick, StickTuning};
use serde::{Deserialize, Serialize};
use triggers::{process_trigger, TriggerTuning};

/// Master tuning settings stored per profile.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TuningConfig {
    pub left_stick: StickTuning,
    pub right_stick: StickTuning,
    pub left_trigger: TriggerTuning,
    pub right_trigger: TriggerTuning,
    /// Global rumble intensity multiplier `[0.0, 1.0]`.
    pub rumble_intensity: f32,
}

impl Default for TuningConfig {
    fn default() -> Self {
        Self {
            left_stick: StickTuning::default(),
            right_stick: StickTuning::default(),
            left_trigger: TriggerTuning::default(),
            right_trigger: TriggerTuning::default(),
            rumble_intensity: 0.85,
        }
    }
}

/// Applies all stick and trigger tuning transforms to a [`RawControllerState`],
/// returning a new tuned state while preserving digital buttons and connection status.
pub fn apply_tuning(raw: &RawControllerState, config: &TuningConfig) -> RawControllerState {
    let mut tuned = raw.clone();
    tuned.left_stick = process_stick(raw.left_stick, &config.left_stick);
    tuned.right_stick = process_stick(raw.right_stick, &config.right_stick);
    tuned.l2 = process_trigger(raw.l2, &config.left_trigger);
    tuned.r2 = process_trigger(raw.r2, &config.right_trigger);
    tuned
}
