/**
 * Tauri IPC Bridge Service.
 * Wraps all Rust backend commands, event listeners, and autostart plugin calls
 * with strict TypeScript types and safe fallbacks when running in browser-only Vite dev.
 */

import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { disable as disableAutostart, enable as enableAutostart } from '@tauri-apps/plugin-autostart';
import type {
  AppSettings,
  ControllerProfile,
  DriverStatus,
  MacroStep,
  PersistedStore,
  TelemetryPayload,
} from '../types/stadia';
import { buildFallbackStore } from '../presets/starterPacks';

/** Detects whether the app is running inside the native Tauri WebView runtime. */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export const tauriBridge = {
  /** Loads all profiles, active profile ID, and app settings from Rust storage. */
  async getAppStore(): Promise<PersistedStore> {
    if (!isTauriRuntime()) return buildFallbackStore();
    return invoke<PersistedStore>('get_app_store');
  },

  /** Switches the active profile on the backend. */
  async selectProfile(profileId: string): Promise<PersistedStore> {
    return invoke<PersistedStore>('select_profile', { profileId });
  },

  /** Saves or creates a profile on disk and activates it in the HID loop. */
  async saveProfile(profile: ControllerProfile): Promise<PersistedStore> {
    return invoke<PersistedStore>('save_profile', { profile });
  },

  /** Deletes a profile by ID. */
  async deleteProfile(profileId: string): Promise<PersistedStore> {
    return invoke<PersistedStore>('delete_profile', { profileId });
  },

  /** Exports a profile to a shareable JSON string. */
  async exportProfile(profileId: string): Promise<string> {
    return invoke<string>('export_profile', { profileId });
  },

  /** Imports a shareable JSON profile string and persists it. */
  async importProfile(json: string): Promise<PersistedStore> {
    return invoke<PersistedStore>('import_profile', { json });
  },

  /** Persists app settings and synchronizes OS launch-at-startup registration. */
  async updateSettings(settings: AppSettings): Promise<AppSettings> {
    if (isTauriRuntime()) {
      try {
        if (settings.launch_on_startup) {
          await enableAutostart();
        } else {
          await disableAutostart();
        }
      } catch {
        // Autostart registration may be unavailable in portable/sandboxed builds.
      }
    }
    return invoke<AppSettings>('update_settings', { settings });
  },

  /** Captures the resting stick offset as the new center calibration point. */
  async calibrateStickCenter(stick: 'left' | 'right'): Promise<ControllerProfile> {
    return invoke<ControllerProfile>('calibrate_stick_center', { stick });
  },

  /** Pulses the left/right grip rumble motors for `durationMs` milliseconds. */
  async testRumble(left: number, right: number, durationMs: number): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('test_rumble', { left, right, durationMs });
  },

  /** Clears recorded circularity sectors and live trails. */
  async resetDiagnostics(): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('reset_diagnostics');
  },

  /** Starts recording live controller button presses into a macro timeline. */
  async startMacroRecording(): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('start_macro_recording');
  },

  /** Stops live macro recording and returns the captured steps. */
  async stopMacroRecording(): Promise<MacroStep[]> {
    if (!isTauriRuntime()) return [];
    return invoke<MacroStep[]>('stop_macro_recording');
  },

  /** Immediately executes a saved macro by ID (for testing). */
  async runMacroNow(macroId: string): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('run_macro_now', { macroId });
  },

  /** Queries OS virtual gamepad (ViGEmBus / uinput) and keyboard/mouse readiness. */
  async getDriverStatus(): Promise<DriverStatus> {
    if (!isTauriRuntime()) {
      return {
        os: 'web-preview',
        virtual_gamepad_available: false,
        virtual_gamepad_message: 'Running in browser preview (launch Tauri desktop app for HID & virtual controller)',
        kbm_available: false,
      };
    }
    return invoke<DriverStatus>('get_driver_status');
  },

  /** Subscribes to the ~60fps `controller-telemetry` event stream from Rust. */
  async subscribeTelemetry(
    handler: (payload: TelemetryPayload) => void,
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => {};
    }
    return listen<TelemetryPayload>('controller-telemetry', (event) => {
      handler(event.payload);
    });
  },
};
