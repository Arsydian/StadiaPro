/**
 * Bundled Starter Packs & Quick-Add Macro Templates.
 * Provides default profiles (including a Helldivers 2 Stratagem pack) for instant
 * onboarding, testing, and one-click macro creation.
 */

import type {
  ControllerProfile,
  MacroDefinition,
  MacroStep,
  PersistedStore,
  RawControllerState,
  VirtualGamepadButton,
} from '../types/stadia';

/** Builds a clean press-delay-release directional stratagem macro defaulting to Gamepad output. */
export function buildStratagemTemplate(
  id: string,
  name: string,
  description: string,
  directions: VirtualGamepadButton[],
  holdButton: VirtualGamepadButton = 'lb',
  pressMs = 45,
  gapMs = 45,
): MacroDefinition {
  const steps: MacroStep[] = [
    { kind: 'gamepad_down', button: holdButton },
    { kind: 'delay', ms: 60 },
  ];

  for (const dir of directions) {
    steps.push({ kind: 'gamepad_down', button: dir });
    steps.push({ kind: 'delay', ms: pressMs });
    steps.push({ kind: 'gamepad_up', button: dir });
    steps.push({ kind: 'delay', ms: gapMs });
  }

  steps.push({ kind: 'gamepad_up', button: holdButton });

  return {
    id,
    name,
    description,
    output_mode: 'gamepad',
    jitter_ms: 8,
    steps,
  };
}

/** Curated Helldivers 2 Stratagem macro templates users can insert with one click. */
export const HELLDIVERS_2_TEMPLATES: MacroDefinition[] = [
  buildStratagemTemplate(
    'hd2_orbital_precision',
    'Orbital Precision Strike',
    'Hold L1 → Right, Right, Up',
    ['dpad_right', 'dpad_right', 'dpad_up'],
  ),
  buildStratagemTemplate(
    'hd2_eagle_500kg',
    'Eagle 500kg Bomb',
    'Hold L1 → Up, Right, Down, Down, Down',
    ['dpad_up', 'dpad_right', 'dpad_down', 'dpad_down', 'dpad_down'],
  ),
  buildStratagemTemplate(
    'hd2_orbital_laser',
    'Orbital Laser',
    'Hold L1 → Right, Down, Up, Right, Down',
    ['dpad_right', 'dpad_down', 'dpad_up', 'dpad_right', 'dpad_down'],
  ),
  buildStratagemTemplate(
    'hd2_reinforce',
    'Reinforce',
    'Hold L1 → Up, Down, Right, Left, Up',
    ['dpad_up', 'dpad_down', 'dpad_right', 'dpad_left', 'dpad_up'],
  ),
  buildStratagemTemplate(
    'hd2_resupply',
    'Resupply',
    'Hold L1 → Down, Down, Up, Right',
    ['dpad_down', 'dpad_down', 'dpad_up', 'dpad_right'],
  ),
];

/** Neutral disconnected controller state used before the first HID telemetry frame arrives. */
export const EMPTY_CONTROLLER_STATE: RawControllerState = {
  connected: false,
  connection_mode: 'disconnected',
  a: false,
  b: false,
  x: false,
  y: false,
  l1: false,
  r1: false,
  l2_digital: false,
  r2_digital: false,
  l3: false,
  r3: false,
  dpad_up: false,
  dpad_down: false,
  dpad_left: false,
  dpad_right: false,
  options: false,
  menu: false,
  stadia: false,
  assistant: false,
  capture: false,
  left_stick: { x: 0, y: 0 },
  right_stick: { x: 0, y: 0 },
  l2: 0,
  r2: 0,
};

/** Default fallback profile used when initializing or creating a new blank profile. */
export function createBlankProfile(id: string, name: string): ControllerProfile {
  return {
    id,
    name,
    description: 'Custom StadiaPro profile',
    tuning: {
      left_stick: {
        inner_deadzone: 0.06,
        outer_deadzone: 0.98,
        center_offset_x: 0,
        center_offset_y: 0,
        curve: 'linear',
        exponent: 1.8,
        custom_mid: 0.35,
        invert_y: false,
      },
      right_stick: {
        inner_deadzone: 0.06,
        outer_deadzone: 0.98,
        center_offset_x: 0,
        center_offset_y: 0,
        curve: 'linear',
        exponent: 1.8,
        custom_mid: 0.35,
        invert_y: false,
      },
      left_trigger: {
        inner_deadzone: 0.04,
        outer_deadzone: 0.96,
        hair_trigger: false,
        hair_trigger_threshold: 0.25,
      },
      right_trigger: {
        inner_deadzone: 0.04,
        outer_deadzone: 0.96,
        hair_trigger: false,
        hair_trigger_threshold: 0.25,
      },
      rumble_intensity: 0.85,
    },
    mapping: {
      base_bindings: {
        a: { type: 'gamepad_button', button: 'a' },
        b: { type: 'gamepad_button', button: 'b' },
        x: { type: 'gamepad_button', button: 'x' },
        y: { type: 'gamepad_button', button: 'y' },
        l1: { type: 'gamepad_button', button: 'lb' },
        r1: { type: 'gamepad_button', button: 'rb' },
        l2_digital: { type: 'gamepad_button', button: 'lt' },
        r2_digital: { type: 'gamepad_button', button: 'rt' },
        l3: { type: 'gamepad_button', button: 'ls' },
        r3: { type: 'gamepad_button', button: 'rs' },
        dpad_up: { type: 'gamepad_button', button: 'dpad_up' },
        dpad_down: { type: 'gamepad_button', button: 'dpad_down' },
        dpad_left: { type: 'gamepad_button', button: 'dpad_left' },
        dpad_right: { type: 'gamepad_button', button: 'dpad_right' },
        options: { type: 'gamepad_button', button: 'back' },
        menu: { type: 'gamepad_button', button: 'start' },
        stadia: { type: 'gamepad_button', button: 'guide' },
        capture: { type: 'take_screenshot' },
        assistant: { type: 'unbound' },
      },
      assistant_combos: {},
    },
    macros: [],
  };
}

/** Fallback initial store used only when running outside the Tauri native runtime. */
export function buildFallbackStore(): PersistedStore {
  const def = createBlankProfile('default', 'Default');
  const hd2 = createBlankProfile('helldivers-2', 'Helldivers 2 — Stratagems');
  hd2.description = 'Hold Google Assistant + D-Pad directions for instant Orbital & Eagle stratagems.';
  hd2.macros = HELLDIVERS_2_TEMPLATES.slice(0, 4);
  hd2.mapping.assistant_combos = {
    dpad_up: { type: 'run_macro', macro_id: 'hd2_orbital_precision' },
    dpad_right: { type: 'run_macro', macro_id: 'hd2_eagle_500kg' },
    dpad_down: { type: 'run_macro', macro_id: 'hd2_reinforce' },
    dpad_left: { type: 'run_macro', macro_id: 'hd2_resupply' },
  };
  return {
    active_profile_id: def.id,
    profiles: [def, hd2],
    settings: {
      minimize_to_tray: true,
      launch_on_startup: false,
    },
  };
}
