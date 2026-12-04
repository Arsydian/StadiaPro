/**
 * Shared TypeScript Domain Types for StadiaPro.
 * Mirrors the Rust backend Serde models 1:1 so Tauri IPC calls are strictly typed.
 */

export type ConnectionMode = 'usb' | 'bluetooth' | 'disconnected';

export type StadiaButton =
  | 'a'
  | 'b'
  | 'x'
  | 'y'
  | 'l1'
  | 'r1'
  | 'l2_digital'
  | 'r2_digital'
  | 'l3'
  | 'r3'
  | 'dpad_up'
  | 'dpad_down'
  | 'dpad_left'
  | 'dpad_right'
  | 'options'
  | 'menu'
  | 'stadia'
  | 'assistant'
  | 'capture';

export type VirtualGamepadButton =
  | 'a'
  | 'b'
  | 'x'
  | 'y'
  | 'lb'
  | 'rb'
  | 'lt'
  | 'rt'
  | 'ls'
  | 'rs'
  | 'dpad_up'
  | 'dpad_down'
  | 'dpad_left'
  | 'dpad_right'
  | 'back'
  | 'start'
  | 'guide';

export type MacroOutputMode = 'gamepad' | 'keyboard_mouse';

export type ResponseCurve = 'linear' | 'exponential' | 's_curve' | 'custom';

export interface StickAxis {
  x: number;
  y: number;
}

export interface RawControllerState {
  connected: boolean;
  connection_mode: ConnectionMode;
  a: boolean;
  b: boolean;
  x: boolean;
  y: boolean;
  l1: boolean;
  r1: boolean;
  l2_digital: boolean;
  r2_digital: boolean;
  l3: boolean;
  r3: boolean;
  dpad_up: boolean;
  dpad_down: boolean;
  dpad_left: boolean;
  dpad_right: boolean;
  options: boolean;
  menu: boolean;
  stadia: boolean;
  assistant: boolean;
  capture: boolean;
  left_stick: StickAxis;
  right_stick: StickAxis;
  l2: number;
  r2: number;
}

export interface DiagnosticsSnapshot {
  polling_hz: number;
  left_circularity_error_pct: number;
  right_circularity_error_pct: number;
  left_magnitude: number;
  right_magnitude: number;
  left_trail: StickAxis[];
  right_trail: StickAxis[];
  rumble_left_active: number;
  rumble_right_active: number;
}

export interface TelemetryPayload {
  raw: RawControllerState;
  tuned: RawControllerState;
  diagnostics: DiagnosticsSnapshot;
  shift_layer_active: boolean;
  recording_macro: boolean;
}

export interface StickTuning {
  inner_deadzone: number;
  outer_deadzone: number;
  center_offset_x: number;
  center_offset_y: number;
  curve: ResponseCurve;
  exponent: number;
  custom_mid: number;
  invert_y: boolean;
}

export interface TriggerTuning {
  inner_deadzone: number;
  outer_deadzone: number;
  hair_trigger: boolean;
  hair_trigger_threshold: number;
}

export interface TuningConfig {
  left_stick: StickTuning;
  right_stick: StickTuning;
  left_trigger: TriggerTuning;
  right_trigger: TriggerTuning;
  rumble_intensity: number;
}

export type ButtonAction =
  | { type: 'gamepad_button'; button: VirtualGamepadButton }
  | { type: 'key_press'; key: string }
  | { type: 'take_screenshot' }
  | { type: 'run_macro'; macro_id: string }
  | { type: 'unbound' };

export interface MappingConfig {
  base_bindings: Partial<Record<StadiaButton, ButtonAction>>;
  assistant_combos: Partial<Record<StadiaButton, ButtonAction>>;
}

export type MacroStep =
  | { kind: 'gamepad_down'; button: VirtualGamepadButton }
  | { kind: 'gamepad_up'; button: VirtualGamepadButton }
  | { kind: 'key_down'; key: string }
  | { kind: 'key_up'; key: string }
  | { kind: 'delay'; ms: number };

export interface MacroDefinition {
  id: string;
  name: string;
  description: string;
  output_mode: MacroOutputMode;
  jitter_ms: number;
  steps: MacroStep[];
}

export interface ControllerProfile {
  id: string;
  name: string;
  description: string;
  tuning: TuningConfig;
  mapping: MappingConfig;
  macros: MacroDefinition[];
}

export interface AppSettings {
  minimize_to_tray: boolean;
  launch_on_startup: boolean;
}

export interface PersistedStore {
  active_profile_id: string;
  profiles: ControllerProfile[];
  settings: AppSettings;
}

export interface DriverStatus {
  os: string;
  virtual_gamepad_available: boolean;
  virtual_gamepad_message: string;
  kbm_available: boolean;
}

/** Human-readable display labels for every physical Stadia controller button. */
export const STADIA_BUTTON_LABELS: Record<StadiaButton, string> = {
  a: 'A',
  b: 'B',
  x: 'X',
  y: 'Y',
  l1: 'L1',
  r1: 'R1',
  l2_digital: 'L2',
  r2_digital: 'R2',
  l3: 'L3 (Left Stick)',
  r3: 'R3 (Right Stick)',
  dpad_up: 'D-Pad Up',
  dpad_down: 'D-Pad Down',
  dpad_left: 'D-Pad Left',
  dpad_right: 'D-Pad Right',
  options: 'Options (⋯)',
  menu: 'Menu (≡)',
  stadia: 'Stadia Home',
  assistant: 'Google Assistant',
  capture: 'Capture',
};

/** Human-readable display labels for virtual Xbox 360 output buttons. */
export const VIRTUAL_BUTTON_LABELS: Record<VirtualGamepadButton, string> = {
  a: 'Xbox A',
  b: 'Xbox B',
  x: 'Xbox X',
  y: 'Xbox Y',
  lb: 'LB (L1)',
  rb: 'RB (R1)',
  lt: 'LT (L2)',
  rt: 'RT (R2)',
  ls: 'LS (L3)',
  rs: 'RS (R3)',
  dpad_up: 'D-Pad Up',
  dpad_down: 'D-Pad Down',
  dpad_left: 'D-Pad Left',
  dpad_right: 'D-Pad Right',
  back: 'Back / View',
  start: 'Start / Menu',
  guide: 'Xbox Guide',
};
