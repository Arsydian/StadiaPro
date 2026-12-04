//! Button Action & Macro Output Target Definitions.
//!
//! Defines every action that can be bound to a Stadia button or `Assistant + Button`
//! shift-layer combo, including standard virtual Xbox 360 gamepad outputs, keyboard/mouse
//! inputs, user-defined macros, and the default OS screenshot action for the Capture button.

use serde::{Deserialize, Serialize};

/// Standard virtual Xbox 360 / XInput digital button targets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VirtualGamepadButton {
    A,
    B,
    X,
    Y,
    Lb,
    Rb,
    Lt,
    Rt,
    Ls,
    Rs,
    DpadUp,
    DpadDown,
    DpadLeft,
    DpadRight,
    Back,
    Start,
    Guide,
}

/// Output transport mode used when executing a macro.
/// Defaults to `Gamepad` per user preference, with a per-macro toggle to `KeyboardMouse`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MacroOutputMode {
    #[default]
    Gamepad,
    KeyboardMouse,
}

/// Action assigned to a physical Stadia button or an `Assistant + Button` shift combo.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ButtonAction {
    /// Pass through or remap to a standard virtual Xbox 360 gamepad button.
    GamepadButton { button: VirtualGamepadButton },
    /// Inject a keyboard key press (e.g., `"F12"`, `"Space"`, `"Ctrl"`, `"W"`).
    KeyPress { key: String },
    /// Trigger an OS-level screenshot (default binding for the Stadia Capture button).
    TakeScreenshot,
    /// Execute a saved user macro by its unique `macro_id`.
    RunMacro { macro_id: String },
    /// Suppress / disable this button.
    Unbound,
}
