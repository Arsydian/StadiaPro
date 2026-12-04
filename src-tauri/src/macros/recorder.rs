//! Live Macro Recorder.
//!
//! Captures real-time Stadia button transitions (presses and releases) with
//! millisecond-accurate inter-event delays so users can record a combo directly
//! on their controller and edit it on the visual timeline.

use crate::hid::parser::{RawControllerState, StadiaButton};
use crate::macros::MacroStep;
use crate::mapper::actions::VirtualGamepadButton;
use std::collections::HashSet;
use std::time::Instant;

/// Stateful live recorder fed by the HID polling loop while recording is active.
#[derive(Debug, Default)]
pub struct MacroRecorder {
    active: bool,
    last_event_time: Option<Instant>,
    prev_pressed: HashSet<StadiaButton>,
    steps: Vec<MacroStep>,
}

impl MacroRecorder {
    /// Starts a new recording session, clearing any previous captured steps.
    pub fn start(&mut self) {
        self.active = true;
        self.last_event_time = None;
        self.prev_pressed.clear();
        self.steps.clear();
    }

    /// Stops recording and returns the captured [`MacroStep`] timeline.
    pub fn stop(&mut self) -> Vec<MacroStep> {
        self.active = false;
        self.last_event_time = None;
        std::mem::take(&mut self.steps)
    }

    /// Returns true if the recorder is currently capturing controller events.
    pub fn is_active(&self) -> bool {
        self.active
    }

    /// Maps a physical Stadia button to its default virtual gamepad button for recording.
    fn to_virtual_button(btn: StadiaButton) -> Option<VirtualGamepadButton> {
        match btn {
            StadiaButton::A => Some(VirtualGamepadButton::A),
            StadiaButton::B => Some(VirtualGamepadButton::B),
            StadiaButton::X => Some(VirtualGamepadButton::X),
            StadiaButton::Y => Some(VirtualGamepadButton::Y),
            StadiaButton::L1 => Some(VirtualGamepadButton::Lb),
            StadiaButton::R1 => Some(VirtualGamepadButton::Rb),
            StadiaButton::L2Digital => Some(VirtualGamepadButton::Lt),
            StadiaButton::R2Digital => Some(VirtualGamepadButton::Rt),
            StadiaButton::L3 => Some(VirtualGamepadButton::Ls),
            StadiaButton::R3 => Some(VirtualGamepadButton::Rs),
            StadiaButton::DpadUp => Some(VirtualGamepadButton::DpadUp),
            StadiaButton::DpadDown => Some(VirtualGamepadButton::DpadDown),
            StadiaButton::DpadLeft => Some(VirtualGamepadButton::DpadLeft),
            StadiaButton::DpadRight => Some(VirtualGamepadButton::DpadRight),
            StadiaButton::Options => Some(VirtualGamepadButton::Back),
            StadiaButton::Menu => Some(VirtualGamepadButton::Start),
            StadiaButton::Stadia => Some(VirtualGamepadButton::Guide),
            StadiaButton::Assistant | StadiaButton::Capture => None,
        }
    }

    /// Inspects a live controller frame and appends any newly pressed/released buttons
    /// along with the elapsed millisecond delay since the previous event.
    pub fn feed_frame(&mut self, state: &RawControllerState) {
        if !self.active {
            return;
        }

        let now = Instant::now();
        let mut curr = HashSet::new();
        for btn in StadiaButton::ALL {
            if state.is_pressed(btn) {
                curr.insert(btn);
            }
        }

        for btn in StadiaButton::ALL {
            let Some(vbtn) = Self::to_virtual_button(btn) else {
                continue;
            };
            let is_down = curr.contains(&btn);
            let was_down = self.prev_pressed.contains(&btn);

            if is_down != was_down {
                if let Some(prev_t) = self.last_event_time {
                    let elapsed = now.duration_since(prev_t).as_millis() as u64;
                    if elapsed >= 5 {
                        self.steps.push(MacroStep::Delay {
                            ms: elapsed.min(2000),
                        });
                    }
                }
                self.last_event_time = Some(now);
                if is_down {
                    self.steps.push(MacroStep::GamepadDown { button: vbtn });
                } else {
                    self.steps.push(MacroStep::GamepadUp { button: vbtn });
                }
            }
        }

        self.prev_pressed = curr;
    }
}
