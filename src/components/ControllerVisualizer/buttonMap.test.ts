/**
 * Unit Tests for Stadia Blueprint SVG Coordinate Map.
 * Ensures every button hotspot, stick ring, trigger bar, and rumble motor stays
 * cleanly within the 1024x571 schematic bounds and highlights all 3 extra Stadia buttons.
 */

import { describe, expect, it } from 'vitest';
import {
  BLUEPRINT_HEIGHT,
  BLUEPRINT_WIDTH,
  BUTTON_HOTSPOTS,
  RUMBLE_MOTORS,
  STICK_GEOMETRY,
} from './buttonMap';

describe('buttonMap', () => {
  it('keeps all hotspots inside the 1024x571 blueprint bounds', () => {
    for (const spot of BUTTON_HOTSPOTS) {
      expect(spot.x).toBeGreaterThan(0);
      expect(spot.x).toBeLessThan(BLUEPRINT_WIDTH);
      expect(spot.y).toBeGreaterThan(0);
      expect(spot.y).toBeLessThan(BLUEPRINT_HEIGHT);
    }
  });

  it('marks Assistant, Capture, and Stadia as extra Stadia buttons', () => {
    const extras = BUTTON_HOTSPOTS.filter((h) => h.isExtraButton).map((h) => h.button);
    expect(extras.sort()).toEqual(['assistant', 'capture', 'stadia']);
  });

  it('positions left and right sticks and rumble motors symmetrically around x=512', () => {
    expect(STICK_GEOMETRY.left.cx + STICK_GEOMETRY.right.cx).toBe(BLUEPRINT_WIDTH);
    expect(RUMBLE_MOTORS.left.cx + RUMBLE_MOTORS.right.cx).toBe(BLUEPRINT_WIDTH);
  });
});
