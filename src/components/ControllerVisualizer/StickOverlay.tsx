/**
 * Analog Stick & Circularity Diagnostic SVG Overlay.
 * Draws real-time stick position vectors, configured inner/outer deadzone rings,
 * and (when Diagnostics mode is enabled) the live circularity sweep trail directly
 * over the glowing orange analog stick rings of the Stadia blueprint.
 */

import React from 'react';
import type { StickAxis, StickTuning } from '../../types/stadia';

interface StickOverlayProps {
  cx: number;
  cy: number;
  radius: number;
  raw: StickAxis;
  tuned: StickAxis;
  tuning: StickTuning;
  trail: StickAxis[];
  showDiagnostics: boolean;
  label: string;
}

export const StickOverlay: React.FC<StickOverlayProps> = ({
  cx,
  cy,
  radius,
  raw,
  tuned,
  tuning,
  trail,
  showDiagnostics,
  label,
}) => {
  const rawX = cx + raw.x * radius;
  const rawY = cy + raw.y * radius;
  const tunedX = cx + tuned.x * radius;
  const tunedY = cy + tuned.y * radius;

  const innerR = Math.max(2, tuning.inner_deadzone * radius);
  const outerR = Math.max(innerR + 2, tuning.outer_deadzone * radius);

  // Build SVG polyline points for the live circularity diagnostic trail.
  const trailPoints =
    showDiagnostics && trail.length > 1
      ? trail.map((pt) => `${(cx + pt.x * radius).toFixed(1)},${(cy + pt.y * radius).toFixed(1)}`).join(' ')
      : '';

  const isMoved = Math.hypot(tuned.x, tuned.y) > 0.01 || Math.hypot(raw.x, raw.y) > 0.05;

  return (
    <g aria-label={`${label} stick overlay`}>
      {/* Outer & inner deadzone reference rings */}
      <circle
        cx={cx}
        cy={cy}
        r={outerR}
        fill="none"
        stroke="rgba(56, 189, 248, 0.35)"
        strokeWidth="1.25"
        strokeDasharray="4 3"
      />
      <circle
        cx={cx}
        cy={cy}
        r={innerR}
        fill="rgba(56, 189, 248, 0.08)"
        stroke="rgba(251, 146, 60, 0.65)"
        strokeWidth="1.25"
      />

      {/* Circularity diagnostic trail */}
      {showDiagnostics && trailPoints && (
        <polyline
          points={trailPoints}
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
      )}

      {/* Raw input ghost dot (helpful when comparing raw vs. deadzone/curve tuned output) */}
      {isMoved && (
        <circle
          cx={rawX}
          cy={rawY}
          r={4}
          fill="rgba(251, 146, 60, 0.45)"
          stroke="#fb923c"
          strokeWidth="1"
        />
      )}

      {/* Live vector line from center to tuned stick position */}
      {isMoved && (
        <line
          x1={cx}
          y1={cy}
          x2={tunedX}
          y2={tunedY}
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}

      {/* Tuned stick position reticle */}
      <circle
        cx={tunedX}
        cy={tunedY}
        r={isMoved ? 7 : 4.5}
        fill={isMoved ? '#38bdf8' : 'rgba(56, 189, 248, 0.4)'}
        stroke="#e0f2fe"
        strokeWidth={isMoved ? 2 : 1}
        filter={isMoved ? 'url(#cyanGlow)' : undefined}
      />
    </g>
  );
};
