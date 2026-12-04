/**
 * Global Zustand Application Store for StadiaPro.
 * Coordinates persisted profiles, active tab navigation, live HID telemetry,
 * diagnostics overlay state, driver readiness, and settings.
 */

import { create } from 'zustand';
import type {
  AppSettings,
  ControllerProfile,
  DriverStatus,
  StadiaButton,
  TelemetryPayload,
} from '../types/stadia';
import {
  buildFallbackStore,
  createBlankProfile,
  EMPTY_CONTROLLER_STATE,
} from '../presets/starterPacks';
import { isTauriRuntime, tauriBridge } from '../services/tauriBridge';

export type ActiveTab = 'tuning' | 'remap' | 'macros' | 'diagnostics';

interface AppStoreState {
  initialized: boolean;
  activeTab: ActiveTab;
  showDiagnosticsOverlay: boolean;
  settingsOpen: boolean;
  selectedButton: StadiaButton;
  activeProfileId: string;
  profiles: ControllerProfile[];
  settings: AppSettings;
  driverStatus: DriverStatus | null;
  telemetry: TelemetryPayload;
  statusBanner: string | null;

  // Actions
  init: () => Promise<void>;
  setActiveTab: (tab: ActiveTab) => void;
  setShowDiagnosticsOverlay: (show: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setSelectedButton: (btn: StadiaButton) => void;
  setTelemetry: (payload: TelemetryPayload) => void;
  clearBanner: () => void;

  selectProfile: (profileId: string) => Promise<void>;
  updateActiveProfile: (updater: (profile: ControllerProfile) => ControllerProfile) => Promise<void>;
  createNewProfile: (name: string) => Promise<void>;
  deleteProfile: (profileId: string) => Promise<void>;
  importProfileJson: (json: string) => Promise<void>;
  exportActiveProfileJson: () => Promise<string>;
  updateSettings: (settings: AppSettings) => Promise<void>;
  calibrateStick: (stick: 'left' | 'right') => Promise<void>;
}

const initialFallback = buildFallbackStore();

export const useAppStore = create<AppStoreState>((set, get) => ({
  initialized: false,
  activeTab: 'remap',
  showDiagnosticsOverlay: false,
  settingsOpen: false,
  selectedButton: 'assistant',
  activeProfileId: initialFallback.active_profile_id,
  profiles: initialFallback.profiles,
  settings: initialFallback.settings,
  driverStatus: null,
  statusBanner: null,
  telemetry: {
    raw: EMPTY_CONTROLLER_STATE,
    tuned: EMPTY_CONTROLLER_STATE,
    diagnostics: {
      polling_hz: 0,
      left_circularity_error_pct: 0,
      right_circularity_error_pct: 0,
      left_magnitude: 0,
      right_magnitude: 0,
      left_trail: [],
      right_trail: [],
      rumble_left_active: 0,
      rumble_right_active: 0,
    },
    shift_layer_active: false,
    recording_macro: false,
  },

  init: async () => {
    const [store, driverStatus] = await Promise.all([
      tauriBridge.getAppStore(),
      tauriBridge.getDriverStatus(),
    ]);
    set({
      initialized: true,
      activeProfileId: store.active_profile_id,
      profiles: store.profiles,
      settings: store.settings,
      driverStatus,
    });
  },

  setActiveTab: (tab) =>
    set({
      activeTab: tab,
      // Automatically turn on the circularity overlay when inspecting Diagnostics.
      showDiagnosticsOverlay: tab === 'diagnostics' ? true : get().showDiagnosticsOverlay,
    }),

  setShowDiagnosticsOverlay: (show) => set({ showDiagnosticsOverlay: show }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setSelectedButton: (btn) => set({ selectedButton: btn }),
  setTelemetry: (payload) => set({ telemetry: payload }),
  clearBanner: () => set({ statusBanner: null }),

  selectProfile: async (profileId) => {
    if (!isTauriRuntime()) {
      set({ activeProfileId: profileId });
      return;
    }
    const store = await tauriBridge.selectProfile(profileId);
    set({
      activeProfileId: store.active_profile_id,
      profiles: store.profiles,
    });
  },

  updateActiveProfile: async (updater) => {
    const { profiles, activeProfileId } = get();
    const current = profiles.find((p) => p.id === activeProfileId);
    if (!current) return;
    const updated = updater(structuredClone(current));
    // Optimistically update UI immediately for 60fps slider responsiveness.
    set({
      profiles: profiles.map((p) => (p.id === updated.id ? updated : p)),
    });
    if (isTauriRuntime()) {
      await tauriBridge.saveProfile(updated);
    }
  },

  createNewProfile: async (name) => {
    const id = `profile-${Date.now()}`;
    const profile = createBlankProfile(id, name.trim() || 'Untitled Profile');
    if (!isTauriRuntime()) {
      set((s) => ({
        profiles: [...s.profiles, profile],
        activeProfileId: profile.id,
      }));
      return;
    }
    const store = await tauriBridge.saveProfile(profile);
    set({
      activeProfileId: store.active_profile_id,
      profiles: store.profiles,
      statusBanner: `Created profile "${profile.name}"`,
    });
  },

  deleteProfile: async (profileId) => {
    if (get().profiles.length <= 1) return;
    if (!isTauriRuntime()) {
      set((s) => {
        const remaining = s.profiles.filter((p) => p.id !== profileId);
        return {
          profiles: remaining,
          activeProfileId: remaining[0].id,
        };
      });
      return;
    }
    const store = await tauriBridge.deleteProfile(profileId);
    set({
      activeProfileId: store.active_profile_id,
      profiles: store.profiles,
    });
  },

  importProfileJson: async (json) => {
    if (!isTauriRuntime()) {
      const parsed = JSON.parse(json) as ControllerProfile;
      parsed.id = `imported-${Date.now()}`;
      set((s) => ({
        profiles: [...s.profiles, parsed],
        activeProfileId: parsed.id,
        statusBanner: `Imported "${parsed.name}"`,
      }));
      return;
    }
    const store = await tauriBridge.importProfile(json);
    set({
      activeProfileId: store.active_profile_id,
      profiles: store.profiles,
      statusBanner: 'Profile imported successfully',
    });
  },

  exportActiveProfileJson: async () => {
    const { activeProfileId, profiles } = get();
    if (!isTauriRuntime()) {
      const current = profiles.find((p) => p.id === activeProfileId);
      return JSON.stringify(current, null, 2);
    }
    return tauriBridge.exportProfile(activeProfileId);
  },

  updateSettings: async (settings) => {
    set({ settings });
    if (isTauriRuntime()) {
      await tauriBridge.updateSettings(settings);
    }
  },

  calibrateStick: async (stick) => {
    if (!isTauriRuntime()) return;
    const updated = await tauriBridge.calibrateStickCenter(stick);
    set((s) => ({
      profiles: s.profiles.map((p) => (p.id === updated.id ? updated : p)),
      statusBanner: `Calibrated ${stick} stick center point`,
    }));
  },
}));

/** Selector helper returning the currently active ControllerProfile. */
export function selectActiveProfile(state: AppStoreState): ControllerProfile {
  return (
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0]
  );
}
