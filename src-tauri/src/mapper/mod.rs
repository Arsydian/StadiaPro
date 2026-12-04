//! Button Remapping & Assistant Shift-Layer Engine.
//!
//! Resolves physical Stadia button states into:
//! 1. Virtual Xbox 360 gamepad button states (with full remapping support)
//! 2. One-shot edge-triggered events (macros, OS screenshots, key presses)
//!
//! Supports `Assistant + Button` chorded combos: while the Google Assistant button
//! is held, any button present in `assistant_combos` fires its combo action and is
//! suppressed from passing through to the underlying game.

pub mod actions;

use crate::hid::parser::{RawControllerState, StadiaButton};
use actions::{ButtonAction, VirtualGamepadButton};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Profile-level button mapping configuration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MappingConfig {
    /// Base 1:1 button mappings for every physical Stadia button.
    pub base_bindings: HashMap<StadiaButton, ButtonAction>,
    /// Shift-layer combos triggered by holding `Assistant` + pressing another button.
    pub assistant_combos: HashMap<StadiaButton, ButtonAction>,
}

impl Default for MappingConfig {
    /// Builds the default StadiaPro mapping:
    /// - All standard Xbox buttons pass through 1:1
    /// - `Capture` defaults to `TakeScreenshot` (user can remap to any macro/action)
    /// - `Assistant` acts as the shift modifier (and can also hold a standalone tap binding)
    /// - `Stadia` maps to `Guide` by default (remappable)
    fn default() -> Self {
        let mut base = HashMap::new();
        base.insert(StadiaButton::A, ButtonAction::GamepadButton { button: VirtualGamepadButton::A });
        base.insert(StadiaButton::B, ButtonAction::GamepadButton { button: VirtualGamepadButton::B });
        base.insert(StadiaButton::X, ButtonAction::GamepadButton { button: VirtualGamepadButton::X });
        base.insert(StadiaButton::Y, ButtonAction::GamepadButton { button: VirtualGamepadButton::Y });
        base.insert(StadiaButton::L1, ButtonAction::GamepadButton { button: VirtualGamepadButton::Lb });
        base.insert(StadiaButton::R1, ButtonAction::GamepadButton { button: VirtualGamepadButton::Rb });
        base.insert(StadiaButton::L2Digital, ButtonAction::GamepadButton { button: VirtualGamepadButton::Lt });
        base.insert(StadiaButton::R2Digital, ButtonAction::GamepadButton { button: VirtualGamepadButton::Rt });
        base.insert(StadiaButton::L3, ButtonAction::GamepadButton { button: VirtualGamepadButton::Ls });
        base.insert(StadiaButton::R3, ButtonAction::GamepadButton { button: VirtualGamepadButton::Rs });
        base.insert(StadiaButton::DpadUp, ButtonAction::GamepadButton { button: VirtualGamepadButton::DpadUp });
        base.insert(StadiaButton::DpadDown, ButtonAction::GamepadButton { button: VirtualGamepadButton::DpadDown });
        base.insert(StadiaButton::DpadLeft, ButtonAction::GamepadButton { button: VirtualGamepadButton::DpadLeft });
        base.insert(StadiaButton::DpadRight, ButtonAction::GamepadButton { button: VirtualGamepadButton::DpadRight });
        base.insert(StadiaButton::Options, ButtonAction::GamepadButton { button: VirtualGamepadButton::Back });
        base.insert(StadiaButton::Menu, ButtonAction::GamepadButton { button: VirtualGamepadButton::Start });
        base.insert(StadiaButton::Stadia, ButtonAction::GamepadButton { button: VirtualGamepadButton::Guide });
        // Default unused buttons: Capture takes a screenshot; Assistant is unassigned on tap (ready for combos or macro).
        base.insert(StadiaButton::Capture, ButtonAction::TakeScreenshot);
        base.insert(StadiaButton::Assistant, ButtonAction::Unbound);

        Self {
            base_bindings: base,
            assistant_combos: HashMap::new(),
        }
    }
}

/// Resolved output of a single controller frame after applying remapping and shift-layer logic.
#[derive(Debug, Clone, Default)]
pub struct ResolvedFrame {
    /// Virtual Xbox 360 buttons currently held down.
    pub virtual_buttons: HashSet<VirtualGamepadButton>,
    /// Keyboard keys currently held down (from `KeyPress` bindings).
    pub held_keys: HashSet<String>,
    /// Macro IDs newly triggered on a rising button edge this frame.
    pub triggered_macros: Vec<String>,
    /// True if a screenshot action was triggered on a rising edge this frame.
    pub trigger_screenshot: bool,
    /// True when the Assistant shift layer is currently active.
    pub shift_layer_active: bool,
}

/// Stateful edge-detector and shift-layer resolver.
#[derive(Debug, Default)]
pub struct MapperEngine {
    prev_pressed: HashSet<StadiaButton>,
    /// Tracks whether an `Assistant + Button` combo fired during the current Assistant hold,
    /// preventing a standalone Assistant tap action from also firing on release.
    assistant_consumed_by_combo: bool,
    /// Buttons currently suppressed because they were pressed while Assistant shift was active.
    suppressed_buttons: HashSet<StadiaButton>,
}

impl MapperEngine {
    /// Creates a new [`MapperEngine`] with empty edge state.
    pub fn new() -> Self {
        Self::default()
    }

    /// Resolves one frame of controller input against the active [`MappingConfig`].
    pub fn process_frame(
        &mut self,
        state: &RawControllerState,
        config: &MappingConfig,
    ) -> ResolvedFrame {
        let mut frame = ResolvedFrame {
            shift_layer_active: state.assistant,
            ..Default::default()
        };

        let mut curr_pressed = HashSet::new();
        for btn in StadiaButton::ALL {
            if state.is_pressed(btn) {
                curr_pressed.insert(btn);
            }
        }

        // Release suppression for any button that has been physically released.
        self.suppressed_buttons.retain(|b| curr_pressed.contains(b));

        let assistant_down = curr_pressed.contains(&StadiaButton::Assistant);
        let assistant_was_down = self.prev_pressed.contains(&StadiaButton::Assistant);

        // Process all non-Assistant buttons first so we know if Assistant was used as a shift key.
        for btn in StadiaButton::ALL {
            if btn == StadiaButton::Assistant {
                continue;
            }

            let is_down = curr_pressed.contains(&btn);
            let was_down = self.prev_pressed.contains(&btn);
            let rising_edge = is_down && !was_down;

            if !is_down {
                continue;
            }

            // Check Assistant shift-layer combo first when Assistant is held.
            if assistant_down {
                if let Some(combo_action) = config.assistant_combos.get(&btn) {
                    self.assistant_consumed_by_combo = true;
                    self.suppressed_buttons.insert(btn);
                    Self::apply_action(combo_action, rising_edge, &mut frame);
                    continue;
                }
            }

            // If this button was pressed as part of a combo and Assistant was released first,
            // keep suppressing its base binding until the user releases the button.
            if self.suppressed_buttons.contains(&btn) {
                continue;
            }

            if let Some(action) = config.base_bindings.get(&btn) {
                Self::apply_action(action, rising_edge, &mut frame);
            }
        }

        // Handle standalone Assistant button tap/hold:
        // If Assistant has a base binding AND there are no combos, it fires immediately on rising edge.
        // If combos exist, fire the standalone Assistant action on release ONLY if no combo fired.
        if let Some(assistant_action) = config.base_bindings.get(&StadiaButton::Assistant) {
            if !matches!(assistant_action, ButtonAction::Unbound) {
                if config.assistant_combos.is_empty() {
                    if assistant_down {
                        Self::apply_action(assistant_action, !assistant_was_down, &mut frame);
                    }
                } else if !assistant_down && assistant_was_down && !self.assistant_consumed_by_combo
                {
                    // Fire standalone tap on clean release without any chorded combo.
                    Self::apply_action(assistant_action, true, &mut frame);
                }
            }
        }

        if !assistant_down {
            self.assistant_consumed_by_combo = false;
        }

        self.prev_pressed = curr_pressed;
        frame
    }

    /// Applies a single [`ButtonAction`] into the current [`ResolvedFrame`].
    fn apply_action(action: &ButtonAction, rising_edge: bool, frame: &mut ResolvedFrame) {
        match action {
            ButtonAction::GamepadButton { button } => {
                frame.virtual_buttons.insert(*button);
            }
            ButtonAction::KeyPress { key } => {
                frame.held_keys.insert(key.clone());
            }
            ButtonAction::TakeScreenshot => {
                if rising_edge {
                    frame.trigger_screenshot = true;
                }
            }
            ButtonAction::RunMacro { macro_id } => {
                if rising_edge {
                    frame.triggered_macros.push(macro_id.clone());
                }
            }
            ButtonAction::Unbound => {}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn capture_button_triggers_screenshot_on_rising_edge_by_default() {
        let config = MappingConfig::default();
        let mut engine = MapperEngine::new();

        let mut pressed = RawControllerState::default();
        pressed.capture = true;

        // First frame (rising edge) triggers screenshot.
        let f1 = engine.process_frame(&pressed, &config);
        assert!(f1.trigger_screenshot);

        // Holding capture on next frame does NOT spam screenshots.
        let f2 = engine.process_frame(&pressed, &config);
        assert!(!f2.trigger_screenshot);
    }

    #[test]
    fn assistant_shift_combo_fires_macro_and_suppresses_base_button() {
        let mut config = MappingConfig::default();
        config.assistant_combos.insert(
            StadiaButton::DpadUp,
            ButtonAction::RunMacro {
                macro_id: "orbital_precision_strike".into(),
            },
        );
        config.base_bindings.insert(
            StadiaButton::Assistant,
            ButtonAction::RunMacro {
                macro_id: "standalone_assistant".into(),
            },
        );

        let mut engine = MapperEngine::new();

        // Hold Assistant
        let mut s1 = RawControllerState::default();
        s1.assistant = true;
        let f1 = engine.process_frame(&s1, &config);
        assert!(f1.shift_layer_active);
        assert!(f1.triggered_macros.is_empty());

        // Press DpadUp while holding Assistant
        let mut s2 = s1.clone();
        s2.dpad_up = true;
        let f2 = engine.process_frame(&s2, &config);
        assert_eq!(f2.triggered_macros, vec!["orbital_precision_strike"]);
        // Base DpadUp must be suppressed from virtual gamepad!
        assert!(!f2.virtual_buttons.contains(&VirtualGamepadButton::DpadUp));

        // Release both -> standalone_assistant must NOT fire because combo consumed Assistant.
        let f3 = engine.process_frame(&RawControllerState::default(), &config);
        assert!(f3.triggered_macros.is_empty());
    }

    #[test]
    fn capture_can_be_remapped_to_second_macro_trigger() {
        let mut config = MappingConfig::default();
        config.base_bindings.insert(
            StadiaButton::Capture,
            ButtonAction::RunMacro {
                macro_id: "reinforce".into(),
            },
        );
        let mut engine = MapperEngine::new();
        let mut s = RawControllerState::default();
        s.capture = true;

        let frame = engine.process_frame(&s, &config);
        assert!(!frame.trigger_screenshot);
        assert_eq!(frame.triggered_macros, vec!["reinforce"]);
    }
}
