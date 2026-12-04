/**
 * Real-Time Button Press, Trigger Pressure & Rumble Motor SVG Overlay.
 * Highlights every pressed Stadia button in real time, supports clicking any
 * button to inspect/remap it, and illuminates the internal x-ray grip motors
 * during haptic tests.
 */

import React from 'react';
import type {
  DiagnosticsSnapshot,
  RawControllerState,
  StadiaButton,
} from '../../types/stadia';
import { BUTTON_HOTSPOTS, RUMBLE_MOTORS, TRIGGER_BARS } from './buttonMap';

interface ButtonHighlightsProps {
  raw: RawControllerState;
  tuned: RawControllerState;
  diagnostics: DiagnosticsSnapshot;
  selectedButton: StadiaButton;
  shiftLayerActive: boolean;
  onSelectButton: (btn: StadiaButton) => void;
}

/** Reads the boolean pressed state of a specific StadiaButton from RawControllerState. */
function isButtonPressed(state: RawControllerState, btn: StadiaButton): boolean {
  return Boolean(state[btn]);
}

export const ButtonHighlights: React.FC<ButtonHighlightsProps> = ({
  raw,
  tuned,
  diagnostics,
  selectedButton,
  shiftLayerActive,
  onSelectButton,
}) => {
  return (
    <g>
      {/* Internal x-ray grip rumble motor glow */}
      {diagnostics.rumble_left_active > 0.01 && (
        <ellipse
          cx={RUMBLE_MOTORS.left.cx}
          cy={RUMBLE_MOTORS.left.cy}
          rx={RUMBLE_MOTORS.left.rx}
          ry={RUMBLE_MOTORS.left.ry}
          transform={`rotate(${RUMBLE_MOTORS.left.rotate} ${RUMBLE_MOTORS.left.cx} ${RUMBLE_MOTORS.left.cy})`}
          fill="rgba(251, 146, 60, 0.45)"
          stroke="#fb923c"
          strokeWidth="3"
          filter="url(#orangeGlow)"
        />
      )}
      {diagnostics.rumble_right_active > 0.01 && (
        <ellipse
          cx={RUMBLE_MOTORS.right.cx}
          cy={RUMBLE_MOTORS.right.cy}
          rx={RUMBLE_MOTORS.right.rx}
          ry={RUMBLE_MOTORS.right.ry}
          transform={`rotate(${RUMBLE_MOTORS.right.rotate} ${RUMBLE_MOTORS.right.cx} ${RUMBLE_MOTORS.right.cy})`}
          fill="rgba(251, 146, 60, 0.45)"
          stroke="#fb923c"
          strokeWidth="3"
          filter="url(#orangeGlow)"
        />
      )}

      {/* Analog L2 / R2 pressure bars above shoulder bumpers */}
      {[
        { key: 'L2', bar: TRIGGER_BARS.l2, value: tuned.l2, btn: 'l2_digital' as StadiaButton },
        { key: 'R2', bar: TRIGGER_BARS.r2, value: tuned.r2, btn: 'r2_digital' as StadiaButton },
      ].map(({ key, bar, value, btn }) => (
        <g key={key} className="cursor-pointer" onClick={() => onSelectButton(btn)}>
          <rect
            x={bar.x}
            y={bar.y}
            width={bar.width}
            height={bar.height}
            rx={5}
            fill="rgba(15, 23, 42, 0.85)"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.2"
          />
          <rect
            x={bar.x + 1}
            y={bar.y + 1}
            width={Math.max(0, (bar.width - 2) * Math.min(1, value))}
            height={bar.height - 2}
            rx={4}
            fill={value > 0.9 ? '#fb923c' : '#38bdf8'}
            filter={value > 0.05 ? 'url(#cyanGlow)' : undefined}
          />
          <text
            x={bar.x + bar.width / 2}
            y={bar.y - 6}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="11"
            fontWeight="600"
          >
            {key} {Math.round(value * 100)}%
          </text>
        </g>
      ))}

      {/* Interactive digital button hotspots */}
      {BUTTON_HOTSPOTS.map((spot) => {
        const pressed = isButtonPressed(raw, spot.button);
        const selected = selectedButton === spot.button;
        const isAssistantActive = spot.button === 'assistant' && shiftLayerActive;

        const strokeColor = pressed
          ? spot.isExtraButton
            ? '#fb923c'
            : '#38bdf8'
          : selected
            ? '#f8fafc'
            : spot.isExtraButton
              ? 'rgba(251, 146, 60, 0.45)'
              : 'rgba(56, 189, 248, 0.0)';

        const fillColor = pressed
          ? spot.isExtraButton
            ? 'rgba(251, 146, 60, 0.55)'
            : 'rgba(56, 189, 248, 0.55)'
          : selected
            ? 'rgba(56, 189, 248, 0.16)'
            : 'rgba(56, 189, 248, 0.01)';

        const filter = pressed
          ? spot.isExtraButton
            ? 'url(#orangeGlow)'
            : 'url(#cyanGlow)'
          : undefined;

        return (
          <g
            key={spot.button}
            className="cursor-pointer transition-opacity"
            onClick={() => onSelectButton(spot.button)}
          >
            {spot.shape === 'pill' ? (
              <rect
                x={spot.x - (spot.rx ?? 20)}
                y={spot.y - (spot.ry ?? 10)}
                width={(spot.rx ?? 20) * 2}
                height={(spot.ry ?? 10) * 2}
                rx={spot.ry ?? 10}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={pressed || selected ? 2.5 : 1.2}
                filter={filter}
              />
            ) : (
              <circle
                cx={spot.x}
                cy={spot.y}
                r={spot.r}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={pressed || selected || isAssistantActive ? 2.5 : 1.2}
                strokeDasharray={selected && !pressed ? '4 3' : undefined}
                filter={filter}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};
