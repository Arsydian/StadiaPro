/**
 * Unit Tests for Starter Packs & Helldivers 2 Stratagem Templates.
 * Verifies default Capture -> Screenshot binding, launch_on_startup = false default,
 * Gamepad default macro output mode, and valid stratagem step sequences.
 */

import { describe, expect, it } from 'vitest';
import {
  buildFallbackStore,
  createBlankProfile,
  HELLDIVERS_2_TEMPLATES,
} from './starterPacks';

describe('starterPacks', () => {
  it('defaults Capture button to take_screenshot and launch_on_startup to false', () => {
    const store = buildFallbackStore();
    expect(store.settings.launch_on_startup).toBe(false);
    expect(store.settings.minimize_to_tray).toBe(true);

    const def = store.profiles.find((p) => p.id === 'default');
    expect(def?.mapping.base_bindings.capture).toEqual({ type: 'take_screenshot' });
  });

  it('configures Helldivers 2 starter macros with Gamepad output mode by default', () => {
    expect(HELLDIVERS_2_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const macro of HELLDIVERS_2_TEMPLATES) {
      expect(macro.output_mode).toBe('gamepad');
      expect(macro.steps[0]).toEqual({ kind: 'gamepad_down', button: 'lb' });
      expect(macro.steps[macro.steps.length - 1]).toEqual({ kind: 'gamepad_up', button: 'lb' });
    }
  });

  it('creates valid blank profiles with Assistant shift combos map initialized', () => {
    const profile = createBlankProfile('test-id', 'Test Profile');
    expect(profile.id).toBe('test-id');
    expect(profile.mapping.assistant_combos).toEqual({});
    expect(profile.tuning.left_stick.curve).toBe('linear');
  });
});
