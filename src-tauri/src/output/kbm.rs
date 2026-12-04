//! Cross-Platform Keyboard/Mouse Injection & OS Screenshot Trigger.
//!
//! Powered by `enigo`, this module handles:
//! - Keyboard/mouse macro steps when a macro's output mode is toggled to `KeyboardMouse`
//! - Held key remappings (`ButtonAction::KeyPress`)
//! - Default OS screenshot capture for the Stadia Capture button

use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use tracing::warn;

/// Cross-platform keyboard/mouse injector wrapper.
pub struct KbmOutput {
    enigo: Option<Enigo>,
}

impl Default for KbmOutput {
    fn default() -> Self {
        Self::new()
    }
}

impl KbmOutput {
    /// Initializes an `Enigo` handle. Falls back gracefully (no panic) on headless
    /// or restricted environments (e.g., macOS before Accessibility permission is granted).
    pub fn new() -> Self {
        let enigo = Enigo::new(&Settings::default()).ok();
        if enigo.is_none() {
            warn!("Enigo keyboard/mouse backend unavailable (check OS accessibility/display permissions)");
        }
        Self { enigo }
    }

    /// Returns true if keyboard/mouse injection is currently available.
    pub fn is_available(&self) -> bool {
        self.enigo.is_some()
    }

    /// Parses a human-readable key name (e.g., `"Ctrl"`, `"Shift"`, `"Space"`, `"W"`, `"F12"`, `"Up"`)
    /// into an `enigo::Key`.
    pub fn parse_key(name: &str) -> Option<Key> {
        let lower = name.trim().to_ascii_lowercase();
        match lower.as_str() {
            "ctrl" | "control" | "lctrl" => Some(Key::Control),
            "shift" | "lshift" => Some(Key::Shift),
            "alt" | "lalt" => Some(Key::Alt),
            "meta" | "win" | "cmd" | "super" => Some(Key::Meta),
            "space" => Some(Key::Space),
            "enter" | "return" => Some(Key::Return),
            "esc" | "escape" => Some(Key::Escape),
            "tab" => Some(Key::Tab),
            "backspace" => Some(Key::Backspace),
            "up" | "arrowup" => Some(Key::UpArrow),
            "down" | "arrowdown" => Some(Key::DownArrow),
            "left" | "arrowleft" => Some(Key::LeftArrow),
            "right" | "arrowright" => Some(Key::RightArrow),
            "f1" => Some(Key::F1),
            "f2" => Some(Key::F2),
            "f3" => Some(Key::F3),
            "f4" => Some(Key::F4),
            "f5" => Some(Key::F5),
            "f6" => Some(Key::F6),
            "f7" => Some(Key::F7),
            "f8" => Some(Key::F8),
            "f9" => Some(Key::F9),
            "f10" => Some(Key::F10),
            "f11" => Some(Key::F11),
            "f12" => Some(Key::F12),
            s if s.chars().count() == 1 => s.chars().next().map(Key::Unicode),
            _ => None,
        }
    }

    /// Sends a key-down or key-up event for the given key name.
    pub fn send_key(&mut self, key_name: &str, down: bool) {
        let Some(enigo) = self.enigo.as_mut() else {
            return;
        };
        if let Some(key) = Self::parse_key(key_name) {
            let dir = if down {
                Direction::Press
            } else {
                Direction::Release
            };
            let _ = enigo.key(key, dir);
        }
    }

    /// Triggers the native OS screenshot shortcut for the Stadia Capture button.
    ///
    /// - **Windows:** `F12` / `Win + PrintScreen` (via `Meta + Shift + S` snip or Steam/OS capture)
    /// - **macOS:** `Cmd + Shift + 3` (saves full-screen screenshot to Desktop)
    /// - **Linux:** `F12` / `Print` key
    pub fn trigger_screenshot(&mut self) {
        let Some(enigo) = self.enigo.as_mut() else {
            return;
        };

        #[cfg(target_os = "macos")]
        {
            let _ = enigo.key(Key::Meta, Direction::Press);
            let _ = enigo.key(Key::Shift, Direction::Press);
            let _ = enigo.key(Key::Unicode('3'), Direction::Click);
            let _ = enigo.key(Key::Shift, Direction::Release);
            let _ = enigo.key(Key::Meta, Direction::Release);
        }

        #[cfg(target_os = "windows")]
        {
            let _ = enigo.key(Key::Meta, Direction::Press);
            let _ = enigo.key(Key::Shift, Direction::Press);
            let _ = enigo.key(Key::Unicode('s'), Direction::Click);
            let _ = enigo.key(Key::Shift, Direction::Release);
            let _ = enigo.key(Key::Meta, Direction::Release);
        }

        #[cfg(target_os = "linux")]
        {
            let _ = enigo.key(Key::F12, Direction::Click);
        }
    }
}
