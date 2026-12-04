/**
 * Unit Tests for Starter Packs & Complete Helldivers 2 Stratagem Catalog.
 * Verifies default Capture -> Screenshot binding, launch_on_startup = false default,
 * Gamepad default macro output mode, and integrity of all 113 stratagem macros.
 */

import { describe, expect, it } from 'vitest';
import {
  buildFallbackStore,
  createBlankProfile,
  HELLDIVERS_2_STRATAGEMS,
  HELLDIVERS_2_TEMPLATES,
  STRATAGEM_CATEGORIES,
} from './starterPacks';

describe('starterPacks', () => {
  it('defaults Capture button to take_screenshot and launch_on_startup to false', () => {
    const store = buildFallbackStore();
    expect(store.settings.launch_on_startup).toBe(false);
    expect(store.settings.minimize_to_tray).toBe(true);

    const def = store.profiles.find((p) => p.id === 'default');
    expect(def?.mapping.base_bindings.capture).toEqual({ type: 'take_screenshot' });

    const hd2 = store.profiles.find((p) => p.id === 'helldivers-2');
    expect(hd2?.macros.length).toBe(4);
    expect(hd2?.mapping.assistant_combos.dpad_up).toEqual({
      type: 'run_macro',
      macro_id: 'hd2_orbital_precision_strike',
    });
  });

  it('includes the full Helldivers 2 stratagem library defaulting to Gamepad output', () => {
    expect(HELLDIVERS_2_TEMPLATES.length).toBe(113);
    expect(HELLDIVERS_2_STRATAGEMS.length).toBe(113);

    const ids = new Set<string>();
    for (const item of HELLDIVERS_2_STRATAGEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(STRATAGEM_CATEGORIES).toContain(item.category);
      expect(item.code.length).toBeGreaterThanOrEqual(3);
      expect(item.macro.output_mode).toBe('gamepad');
      expect(item.macro.steps[0]).toEqual({ kind: 'gamepad_down', button: 'lb' });
      expect(item.macro.steps[item.macro.steps.length - 1]).toEqual({
        kind: 'gamepad_up',
        button: 'lb',
      });
    }
  });

  it('creates valid blank profiles with Assistant shift combos map initialized', () => {
    const profile = createBlankProfile('test-id', 'Test Profile');
    expect(profile.id).toBe('test-id');
    expect(profile.mapping.assistant_combos).toEqual({});
    expect(profile.tuning.left_stick.curve).toBe('linear');
  });
});
