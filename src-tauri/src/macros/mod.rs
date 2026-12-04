//! Async Macro Execution Engine with Humanized Timing Jitter.
//!
//! Executes user-defined macro timelines (press, release, delay steps) against either
//! the virtual Xbox 360 gamepad (default) or keyboard/mouse output, applying optional
//! bounded random jitter (±ms) so games with strict input-rate limits never drop inputs.

pub mod recorder;

use crate::mapper::actions::{MacroOutputMode, VirtualGamepadButton};
use rand::Rng;
use serde::{Deserialize, Serialize};

/// A single atomic step inside a macro timeline.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum MacroStep {
    /// Press and hold a virtual gamepad button.
    GamepadDown { button: VirtualGamepadButton },
    /// Release a previously held virtual gamepad button.
    GamepadUp { button: VirtualGamepadButton },
    /// Press and hold a keyboard key (used when output mode is `KeyboardMouse`).
    KeyDown { key: String },
    /// Release a keyboard key.
    KeyUp { key: String },
    /// Pause for `ms` milliseconds before the next step.
    Delay { ms: u64 },
}

/// Complete user-configurable macro definition stored inside a profile.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MacroDefinition {
    pub id: String,
    pub name: String,
    pub description: String,
    /// Output target toggle: defaults to `Gamepad`, toggleable to `KeyboardMouse`.
    #[serde(default)]
    pub output_mode: MacroOutputMode,
    /// Optional ±ms humanized timing jitter applied to every `Delay` step (`0` = exact).
    #[serde(default = "default_jitter_ms")]
    pub jitter_ms: u64,
    /// Ordered sequence of steps executed from top to bottom.
    pub steps: Vec<MacroStep>,
}

fn default_jitter_ms() -> u64 {
    8
}

/// Computes a humanized delay duration by applying symmetric random jitter in
/// `[-jitter_ms, +jitter_ms]`, clamped to a safe minimum of `5ms` so games reliably
/// register distinct input frames.
pub fn compute_humanized_delay(base_ms: u64, jitter_ms: u64) -> u64 {
    if jitter_ms == 0 {
        return base_ms;
    }
    let mut rng = rand::thread_rng();
    let offset = rng.gen_range(-(jitter_ms as i64)..=(jitter_ms as i64));
    let adjusted = (base_ms as i64 + offset).max(5);
    adjusted as u64
}

/// Helper for building a clean "press + hold + release + gap" sequence of gamepad steps,
/// ideal for stratagem-style directional sequences (e.g., Helldivers 2).
pub fn build_stratagem_macro(
    id: &str,
    name: &str,
    description: &str,
    directions: &[VirtualGamepadButton],
    hold_button: VirtualGamepadButton,
    key_down_ms: u64,
    gap_ms: u64,
) -> MacroDefinition {
    let mut steps = Vec::new();
    // Hold Stratagem menu button (LB / L1)
    steps.push(MacroStep::GamepadDown {
        button: hold_button,
    });
    steps.push(MacroStep::Delay { ms: 60 });

    for &dir in directions {
        steps.push(MacroStep::GamepadDown { button: dir });
        steps.push(MacroStep::Delay { ms: key_down_ms });
        steps.push(MacroStep::GamepadUp { button: dir });
        steps.push(MacroStep::Delay { ms: gap_ms });
    }

    // Release Stratagem menu button
    steps.push(MacroStep::GamepadUp {
        button: hold_button,
    });

    MacroDefinition {
        id: id.to_string(),
        name: name.to_string(),
        description: description.to_string(),
        output_mode: MacroOutputMode::Gamepad,
        jitter_ms: 8,
        steps,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn humanized_delay_stays_within_jitter_bounds_and_minimum() {
        for _ in 0..100 {
            let d = compute_humanized_delay(45, 10);
            assert!((35..=55).contains(&d), "delay {d} out of [35, 55]");

            let tiny = compute_humanized_delay(6, 20);
            assert!(tiny >= 5, "delay {tiny} dropped below 5ms safety floor");
        }
        assert_eq!(compute_humanized_delay(50, 0), 50);
    }

    #[test]
    fn builds_helldivers_orbital_precision_strike_macro() {
        let m = build_stratagem_macro(
            "hd2_orbital_precision",
            "Orbital Precision Strike",
            "Hold L1, then Right, Right, Up",
            &[
                VirtualGamepadButton::DpadRight,
                VirtualGamepadButton::DpadRight,
                VirtualGamepadButton::DpadUp,
            ],
            VirtualGamepadButton::Lb,
            40,
            40,
        );
        assert_eq!(m.output_mode, MacroOutputMode::Gamepad);
        // L1 down + 60ms delay + 3*(down+delay+up+delay) + L1 up = 15 steps
        assert_eq!(m.steps.len(), 15);
    }
}
