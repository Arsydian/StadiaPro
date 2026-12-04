/**
 * Normalized Blueprint Coordinate Map for the Attached Stadia Controller Image.
 * Matches the exact 1024 x 571 pixel geometry of `src/assets/stadia-blueprint.jpg`
 * so real-time button highlights, stick vectors, trigger bars, and grip rumble
 * animations align seamlessly over the x-ray schematic at any window size.
 */

import type { StadiaButton } from '../../types/stadia';

export const BLUEPRINT_WIDTH = 1024;
export const BLUEPRINT_HEIGHT = 571;

export interface ButtonHotspot {
  button: StadiaButton;
  x: number;
  y: number;
  shape: 'circle' | 'pill' | 'dpad';
  r: number;
  rx?: number;
  ry?: number;
  /** True for the three Stadia-specific extra buttons (Assistant, Capture, Stadia). */
  isExtraButton?: boolean;
}

/** Exact pixel coordinates of every digital button on the 1024x571 schematic. */
export const BUTTON_HOTSPOTS: ButtonHotspot[] = [
  // D-Pad arms (centered around 345, 175)
  { button: 'dpad_up', x: 345, y: 145, shape: 'dpad', r: 17 },
  { button: 'dpad_down', x: 345, y: 205, shape: 'dpad', r: 17 },
  { button: 'dpad_left', x: 315, y: 175, shape: 'dpad', r: 17 },
  { button: 'dpad_right', x: 375, y: 175, shape: 'dpad', r: 17 },

  // Top center pill buttons: Options (...) and Menu (≡)
  { button: 'options', x: 443, y: 132, shape: 'pill', r: 16, rx: 22, ry: 11 },
  { button: 'menu', x: 581, y: 132, shape: 'pill', r: 16, rx: 22, ry: 11 },

  // Unused Stadia center buttons (highlighted as macro / screenshot targets)
  { button: 'assistant', x: 468, y: 174, shape: 'circle', r: 16, isExtraButton: true },
  { button: 'capture', x: 555, y: 174, shape: 'circle', r: 16, isExtraButton: true },
  { button: 'stadia', x: 512, y: 254, shape: 'circle', r: 22, isExtraButton: true },

  // Face buttons (A, B, X, Y)
  { button: 'y', x: 674, y: 135, shape: 'circle', r: 21 },
  { button: 'x', x: 635, y: 174, shape: 'circle', r: 21 },
  { button: 'b', x: 713, y: 174, shape: 'circle', r: 21 },
  { button: 'a', x: 674, y: 213, shape: 'circle', r: 21 },

  // Stick clicks (L3 / R3)
  { button: 'l3', x: 418, y: 252, shape: 'circle', r: 26 },
  { button: 'r3', x: 606, y: 252, shape: 'circle', r: 26 },

  // Shoulder bumpers (L1 / R1)
  { button: 'l1', x: 342, y: 84, shape: 'pill', r: 16, rx: 46, ry: 10 },
  { button: 'r1', x: 682, y: 84, shape: 'pill', r: 16, rx: 46, ry: 10 },
];

/** Analog stick ring centers and deflection radius matching the glowing orange rings. */
export const STICK_GEOMETRY = {
  left: { cx: 418, cy: 252, radius: 42 },
  right: { cx: 606, cy: 252, radius: 42 },
} as const;

/** Analog trigger pressure bar locations floating just above L1/R1. */
export const TRIGGER_BARS = {
  l2: { x: 288, y: 54, width: 108, height: 10 },
  r2: { x: 628, y: 54, width: 108, height: 10 },
} as const;

/** Internal grip rumble motor coordinates visible in the x-ray schematic. */
export const RUMBLE_MOTORS = {
  left: { cx: 300, cy: 356, rx: 38, ry: 22, rotate: 22 },
  right: { cx: 724, cy: 356, rx: 38, ry: 22, rotate: -22 },
} as const;
