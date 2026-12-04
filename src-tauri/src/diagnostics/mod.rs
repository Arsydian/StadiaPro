//! Live Hardware Diagnostics & Stick Circularity Engine.
//!
//! Tracks real-time HID polling rate (Hz), computes radial stick circularity
//! error percentage across 36 angular sectors, records recent stick trails for
//! live visualization on the controller blueprint, and reports resting drift.

use crate::hid::parser::{RawControllerState, StickAxis};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::time::{Duration, Instant};

/// Number of angular buckets (10 degrees each) used to measure stick circularity.
const CIRCULARITY_SECTORS: usize = 36;

/// Maximum number of trail points retained per stick for the live SVG overlay.
const MAX_TRAIL_POINTS: usize = 90;

/// Snapshot of live diagnostic metrics streamed to the frontend UI.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct DiagnosticsSnapshot {
    /// Measured HID report polling frequency in Hertz (Hz).
    pub polling_hz: f32,
    /// Average circularity error percentage for the left stick (lower is better).
    pub left_circularity_error_pct: f32,
    /// Average circularity error percentage for the right stick (lower is better).
    pub right_circularity_error_pct: f32,
    /// Current resting/instantaneous magnitude of left stick deflection.
    pub left_magnitude: f32,
    /// Current resting/instantaneous magnitude of right stick deflection.
    pub right_magnitude: f32,
    /// Recent left stick raw positions for drawing the circularity trail overlay.
    pub left_trail: Vec<StickAxis>,
    /// Recent right stick raw positions for drawing the circularity trail overlay.
    pub right_trail: Vec<StickAxis>,
    /// Active left grip rumble motor intensity `[0.0, 1.0]` for UI motor glow.
    pub rumble_left_active: f32,
    /// Active right grip rumble motor intensity `[0.0, 1.0]` for UI motor glow.
    pub rumble_right_active: f32,
}

/// Stateful tracker updated on every incoming HID report.
pub struct DiagnosticsTracker {
    timestamps: VecDeque<Instant>,
    left_sector_max: [f32; CIRCULARITY_SECTORS],
    right_sector_max: [f32; CIRCULARITY_SECTORS],
    left_trail: VecDeque<StickAxis>,
    right_trail: VecDeque<StickAxis>,
    pub rumble_left_active: f32,
    pub rumble_right_active: f32,
}

impl Default for DiagnosticsTracker {
    fn default() -> Self {
        Self::new()
    }
}

impl DiagnosticsTracker {
    /// Creates a fresh diagnostics tracker with empty trails and zeroed circularity buckets.
    pub fn new() -> Self {
        Self {
            timestamps: VecDeque::with_capacity(256),
            left_sector_max: [0.0; CIRCULARITY_SECTORS],
            right_sector_max: [0.0; CIRCULARITY_SECTORS],
            left_trail: VecDeque::with_capacity(MAX_TRAIL_POINTS),
            right_trail: VecDeque::with_capacity(MAX_TRAIL_POINTS),
            rumble_left_active: 0.0,
            rumble_right_active: 0.0,
        }
    }

    /// Clears recorded circularity buckets and visual trails (called by the UI Reset button).
    pub fn reset_trails(&mut self) {
        self.left_sector_max = [0.0; CIRCULARITY_SECTORS];
        self.right_sector_max = [0.0; CIRCULARITY_SECTORS];
        self.left_trail.clear();
        self.right_trail.clear();
    }

    /// Records a single raw HID frame and updates polling Hz, trails, and circularity buckets.
    pub fn record_frame(&mut self, raw: &RawControllerState) {
        let now = Instant::now();
        self.timestamps.push_back(now);

        // Retain a rolling 1-second window of timestamps for responsive Hz calculation.
        let cutoff = now.checked_sub(Duration::from_secs(1)).unwrap_or(now);
        while let Some(&front) = self.timestamps.front() {
            if front < cutoff {
                self.timestamps.pop_front();
            } else {
                break;
            }
        }

        Self::update_stick_samples(
            raw.left_stick,
            &mut self.left_sector_max,
            &mut self.left_trail,
        );
        Self::update_stick_samples(
            raw.right_stick,
            &mut self.right_sector_max,
            &mut self.right_trail,
        );
    }

    /// Updates a stick's angular sector maximums and bounded visual trail buffer.
    fn update_stick_samples(
        axis: StickAxis,
        sectors: &mut [f32; CIRCULARITY_SECTORS],
        trail: &mut VecDeque<StickAxis>,
    ) {
        let mag = (axis.x * axis.x + axis.y * axis.y).sqrt();

        // Only record outer-ring sweep samples (> 0.65 magnitude) into circularity sectors
        // so normal centered rest does not skew the circularity test.
        if mag > 0.65 {
            let angle = axis.y.atan2(axis.x); // [-PI, PI]
            let normalized = (angle + std::f32::consts::PI) / (2.0 * std::f32::consts::PI);
            let idx = ((normalized * CIRCULARITY_SECTORS as f32) as usize)
                .min(CIRCULARITY_SECTORS - 1);
            if mag > sectors[idx] {
                sectors[idx] = mag;
            }
        }

        if trail.len() >= MAX_TRAIL_POINTS {
            trail.pop_front();
        }
        trail.push_back(axis);
    }

    /// Computes average radial error percentage `|max_radius - 1.0| * 100` across populated sectors.
    fn compute_circularity_error(sectors: &[f32; CIRCULARITY_SECTORS]) -> f32 {
        let mut sum_err = 0.0;
        let mut count = 0usize;
        for &r in sectors {
            if r > 0.65 {
                sum_err += (r - 1.0).abs();
                count += 1;
            }
        }
        if count == 0 {
            0.0
        } else {
            (sum_err / count as f32) * 100.0
        }
    }

    /// Produces a serializable [`DiagnosticsSnapshot`] for the frontend UI.
    pub fn snapshot(&self, raw: &RawControllerState) -> DiagnosticsSnapshot {
        let left_mag = (raw.left_stick.x.powi(2) + raw.left_stick.y.powi(2)).sqrt();
        let right_mag = (raw.right_stick.x.powi(2) + raw.right_stick.y.powi(2)).sqrt();

        DiagnosticsSnapshot {
            polling_hz: self.timestamps.len() as f32,
            left_circularity_error_pct: Self::compute_circularity_error(&self.left_sector_max),
            right_circularity_error_pct: Self::compute_circularity_error(&self.right_sector_max),
            left_magnitude: left_mag,
            right_magnitude: right_mag,
            left_trail: self.left_trail.iter().copied().collect(),
            right_trail: self.right_trail.iter().copied().collect(),
            rumble_left_active: self.rumble_left_active,
            rumble_right_active: self.rumble_right_active,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn perfect_unit_circle_yields_zero_circularity_error() {
        let mut tracker = DiagnosticsTracker::new();
        for i in 0..36 {
            let angle = (i as f32 / 36.0) * std::f32::consts::TAU;
            let mut state = RawControllerState::default();
            state.left_stick = StickAxis {
                x: angle.cos(),
                y: angle.sin(),
            };
            tracker.record_frame(&state);
        }
        let snap = tracker.snapshot(&RawControllerState::default());
        assert!(snap.left_circularity_error_pct < 0.01);
        assert_eq!(snap.left_trail.len(), 36);
    }
}
