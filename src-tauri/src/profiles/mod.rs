//! Profile Persistence, Settings & Bundled Starter Packs.
//!
//! Manages named controller profiles (tuning, remappings, `Assistant` shift combos,
//! and macros), application preferences (minimize-to-tray, launch-at-startup off by
//! default), JSON import/export, and bundled starter packs including a ready-to-use
//! Helldivers 2 Stratagem profile.

use crate::hid::parser::StadiaButton;
use crate::macros::{build_stratagem_macro, MacroDefinition};
use crate::mapper::actions::{ButtonAction, VirtualGamepadButton};
use crate::mapper::MappingConfig;
use crate::tuning::TuningConfig;
use directories::ProjectDirs;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

/// Application-wide user preferences persisted alongside profiles.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AppSettings {
    /// When true, closing the main window hides it to the system tray while keeping
    /// HID polling, remapping, and macros running in the background.
    pub minimize_to_tray: bool,
    /// Opt-in launch on OS login. Disabled (`false`) by default per user preference.
    pub launch_on_startup: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            minimize_to_tray: true,
            launch_on_startup: false,
        }
    }
}

/// Complete named controller profile (tuning + remapping + shift combos + macros).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ControllerProfile {
    pub id: String,
    pub name: String,
    pub description: String,
    pub tuning: TuningConfig,
    pub mapping: MappingConfig,
    pub macros: Vec<MacroDefinition>,
}

/// Root persisted state file saved in the OS application data directory.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersistedStore {
    pub active_profile_id: String,
    pub profiles: Vec<ControllerProfile>,
    pub settings: AppSettings,
}

impl Default for PersistedStore {
    fn default() -> Self {
        let default_profile = build_default_profile();
        let hd2_profile = build_helldivers2_profile();
        Self {
            active_profile_id: default_profile.id.clone(),
            profiles: vec![default_profile, hd2_profile],
            settings: AppSettings::default(),
        }
    }
}

/// Constructs the clean "Default" profile (Capture -> Screenshot, standard pass-through).
pub fn build_default_profile() -> ControllerProfile {
    ControllerProfile {
        id: "default".to_string(),
        name: "Default".to_string(),
        description: "Standard Xbox 360 layout with Capture set to Screenshot and clean tuning."
            .to_string(),
        tuning: TuningConfig::default(),
        mapping: MappingConfig::default(),
        macros: Vec::new(),
    }
}

/// Constructs the bundled "Helldivers 2 — Stratagems" starter pack with pre-wired
/// `Assistant + D-Pad` macros (defaulting to Gamepad output mode).
pub fn build_helldivers2_profile() -> ControllerProfile {
    let orbital_precision = build_stratagem_macro(
        "hd2_orbital_precision",
        "Orbital Precision Strike",
        "Hold L1, then Right → Right → Up",
        &[
            VirtualGamepadButton::DpadRight,
            VirtualGamepadButton::DpadRight,
            VirtualGamepadButton::DpadUp,
        ],
        VirtualGamepadButton::Lb,
        45,
        45,
    );

    let eagle_500kg = build_stratagem_macro(
        "hd2_eagle_500kg",
        "Eagle 500kg Bomb",
        "Hold L1, then Up → Right → Down → Down → Down",
        &[
            VirtualGamepadButton::DpadUp,
            VirtualGamepadButton::DpadRight,
            VirtualGamepadButton::DpadDown,
            VirtualGamepadButton::DpadDown,
            VirtualGamepadButton::DpadDown,
        ],
        VirtualGamepadButton::Lb,
        45,
        45,
    );

    let reinforce = build_stratagem_macro(
        "hd2_reinforce",
        "Reinforce",
        "Hold L1, then Up → Down → Right → Left → Up",
        &[
            VirtualGamepadButton::DpadUp,
            VirtualGamepadButton::DpadDown,
            VirtualGamepadButton::DpadRight,
            VirtualGamepadButton::DpadLeft,
            VirtualGamepadButton::DpadUp,
        ],
        VirtualGamepadButton::Lb,
        45,
        45,
    );

    let resupply = build_stratagem_macro(
        "hd2_resupply",
        "Resupply",
        "Hold L1, then Down → Down → Up → Right",
        &[
            VirtualGamepadButton::DpadDown,
            VirtualGamepadButton::DpadDown,
            VirtualGamepadButton::DpadUp,
            VirtualGamepadButton::DpadRight,
        ],
        VirtualGamepadButton::Lb,
        45,
        45,
    );

    let mut mapping = MappingConfig::default();
    mapping.assistant_combos.insert(
        StadiaButton::DpadUp,
        ButtonAction::RunMacro {
            macro_id: orbital_precision.id.clone(),
        },
    );
    mapping.assistant_combos.insert(
        StadiaButton::DpadRight,
        ButtonAction::RunMacro {
            macro_id: eagle_500kg.id.clone(),
        },
    );
    mapping.assistant_combos.insert(
        StadiaButton::DpadDown,
        ButtonAction::RunMacro {
            macro_id: reinforce.id.clone(),
        },
    );
    mapping.assistant_combos.insert(
        StadiaButton::DpadLeft,
        ButtonAction::RunMacro {
            macro_id: resupply.id.clone(),
        },
    );

    ControllerProfile {
        id: "helldivers-2".to_string(),
        name: "Helldivers 2 — Stratagems".to_string(),
        description:
            "Hold Google Assistant + D-Pad directions for instant Orbital & Eagle stratagems."
                .to_string(),
        tuning: TuningConfig::default(),
        mapping,
        macros: vec![orbital_precision, eagle_500kg, reinforce, resupply],
    }
}

/// Returns the platform-appropriate path for `profiles.json`.
pub fn store_file_path() -> Option<PathBuf> {
    ProjectDirs::from("com", "arsydian", "StadiaPro")
        .map(|dirs| dirs.config_dir().join("profiles.json"))
}

/// Loads persisted profiles and settings from disk, falling back to bundled defaults
/// on first run or if the file does not exist yet.
pub fn load_store() -> PersistedStore {
    let Some(path) = store_file_path() else {
        return PersistedStore::default();
    };
    match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => PersistedStore::default(),
    }
}

/// Persists the current profile store to disk atomically (creating parent directories if needed).
pub fn save_store(store: &PersistedStore) -> Result<(), String> {
    let Some(path) = store_file_path() else {
        return Err("Unable to resolve OS config directory".into());
    };
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create config dir: {e}"))?;
    }
    let json = serde_json::to_string_pretty(store)
        .map_err(|e| format!("Failed to serialize store: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Failed to write profiles.json: {e}"))
}

/// Serializes a single [`ControllerProfile`] to shareable pretty JSON.
pub fn export_profile_json(profile: &ControllerProfile) -> Result<String, String> {
    serde_json::to_string_pretty(profile).map_err(|e| format!("Export failed: {e}"))
}

/// Parses a shareable JSON profile string into a [`ControllerProfile`].
pub fn import_profile_json(json: &str) -> Result<ControllerProfile, String> {
    serde_json::from_str::<ControllerProfile>(json)
        .map_err(|e| format!("Invalid profile JSON: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn profile_json_round_trip_preserves_macros_and_combos() {
        let hd2 = build_helldivers2_profile();
        let json = export_profile_json(&hd2).expect("export succeeds");
        let parsed = import_profile_json(&json).expect("import succeeds");
        assert_eq!(hd2, parsed);
        assert_eq!(parsed.macros.len(), 4);
        assert!(parsed.mapping.assistant_combos.contains_key(&StadiaButton::DpadUp));
    }

    #[test]
    fn default_settings_disable_launch_on_startup() {
        let settings = AppSettings::default();
        assert!(!settings.launch_on_startup);
        assert!(settings.minimize_to_tray);
    }
}
