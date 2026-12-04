/**
 * Interactive Stadia Controller Visualizer Canvas.
 * Renders the user's attached x-ray Google Stadia controller schematic with a
 * responsive 60fps SVG overlay showing real-time button presses, stick motion,
 * deadzones, trigger pressure, rumble motors, and optional circularity trails.
 */

import React from 'react';
import { Activity, Bluetooth, Usb, WifiOff, Layers } from 'lucide-react';
import blueprintImg from '../../assets/stadia-blueprint.jpg';
import { selectActiveProfile, useAppStore } from '../../store/useAppStore';
import { STADIA_BUTTON_LABELS } from '../../types/stadia';
import {
  BLUEPRINT_HEIGHT,
  BLUEPRINT_WIDTH,
  STICK_GEOMETRY,
} from './buttonMap';
import { ButtonHighlights } from './ButtonHighlights';
import { StickOverlay } from './StickOverlay';

export const ControllerCanvas: React.FC = () => {
  const telemetry = useAppStore((s) => s.telemetry);
  const selectedButton = useAppStore((s) => s.selectedButton);
  const setSelectedButton = useAppStore((s) => s.setSelectedButton);
  const showDiagnosticsOverlay = useAppStore((s) => s.showDiagnosticsOverlay);
  const setShowDiagnosticsOverlay = useAppStore((s) => s.setShowDiagnosticsOverlay);
  const profile = useAppStore(selectActiveProfile);

  const { raw, tuned, diagnostics, shift_layer_active, recording_macro } = telemetry;

  return (
    <div className="blueprint-card relative flex flex-col rounded-2xl p-4 overflow-hidden">
      {/* Top telemetry status bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {raw.connected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
              {raw.connection_mode === 'bluetooth' ? (
                <Bluetooth className="h-3.5 w-3.5" />
              ) : (
                <Usb className="h-3.5 w-3.5" />
              )}
              Stadia Connected ({raw.connection_mode === 'bluetooth' ? 'Bluetooth' : 'USB-C'})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              <WifiOff className="h-3.5 w-3.5" />
              Waiting for Stadia Controller (USB-C or Bluetooth)
            </span>
          )}

          {shift_layer_active && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/60 bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-300 orange-glow">
              <Layers className="h-3.5 w-3.5" />
              Assistant Shift Layer Active
            </span>
          )}

          {recording_macro && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/60 bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300 animate-pulse">
              ● Recording Macro...
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-sky-500/20 bg-slate-900/70 px-2.5 py-1 text-xs text-sky-300 font-mono">
            {Math.round(diagnostics.polling_hz)} Hz
          </span>
          <button
            type="button"
            onClick={() => setShowDiagnosticsOverlay(!showDiagnosticsOverlay)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
              showDiagnosticsOverlay
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200 cyan-glow'
                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-sky-500/50'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Diagnostics Overlay
          </button>
        </div>
      </div>

      {/* Responsive 1024x571 blueprint image + synchronized SVG overlay */}
      <div className="relative w-full overflow-hidden rounded-xl border border-sky-500/20 bg-[#040a15]">
        <img
          src={blueprintImg}
          alt="Google Stadia Controller X-Ray Blueprint"
          className="block w-full h-auto select-none pointer-events-none"
          draggable={false}
        />

        <svg
          viewBox={`0 0 ${BLUEPRINT_WIDTH} ${BLUEPRINT_HEIGHT}`}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="Real-time Stadia controller input visualizer"
        >
          <defs>
            <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="orangeGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <ButtonHighlights
            raw={raw}
            tuned={tuned}
            diagnostics={diagnostics}
            selectedButton={selectedButton}
            shiftLayerActive={shift_layer_active}
            onSelectButton={setSelectedButton}
          />

          <StickOverlay
            cx={STICK_GEOMETRY.left.cx}
            cy={STICK_GEOMETRY.left.cy}
            radius={STICK_GEOMETRY.left.radius}
            raw={raw.left_stick}
            tuned={tuned.left_stick}
            tuning={profile.tuning.left_stick}
            trail={diagnostics.left_trail}
            showDiagnostics={showDiagnosticsOverlay}
            label="Left"
          />

          <StickOverlay
            cx={STICK_GEOMETRY.right.cx}
            cy={STICK_GEOMETRY.right.cy}
            radius={STICK_GEOMETRY.right.radius}
            raw={raw.right_stick}
            tuned={tuned.right_stick}
            tuning={profile.tuning.right_stick}
            trail={diagnostics.right_trail}
            showDiagnostics={showDiagnosticsOverlay}
            label="Right"
          />
        </svg>
      </div>

      {/* Bottom hint bar showing selected hotspot */}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
        <span>
          Selected Control:{' '}
          <strong className="text-sky-300">{STADIA_BUTTON_LABELS[selectedButton]}</strong> — click
          any button on the schematic to inspect or remap.
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          LS ({tuned.left_stick.x.toFixed(2)}, {tuned.left_stick.y.toFixed(2)}) · RS (
          {tuned.right_stick.x.toFixed(2)}, {tuned.right_stick.y.toFixed(2)})
        </span>
      </div>
    </div>
  );
};
