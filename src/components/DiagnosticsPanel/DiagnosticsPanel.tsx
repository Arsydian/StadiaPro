/**
 * Hardware Diagnostics & Stick Circularity Panel.
 * Displays live HID polling rate (Hz), left/right stick circularity error %
 * and resting drift magnitude, and provides independent left/right grip rumble
 * motor test buttons that illuminate the internal motors on the x-ray schematic.
 */

import React from 'react';
import { Activity, RotateCcw, Vibrate } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { tauriBridge } from '../../services/tauriBridge';

export const DiagnosticsPanel: React.FC = () => {
  const { diagnostics, raw } = useAppStore((s) => s.telemetry);
  const showDiagnosticsOverlay = useAppStore((s) => s.showDiagnosticsOverlay);
  const setShowDiagnosticsOverlay = useAppStore((s) => s.setShowDiagnosticsOverlay);

  return (
    <div className="space-y-4 overflow-y-auto pr-1">
      {/* Live telemetry readout cards */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Activity className="h-4 w-4" />
            Hardware Diagnostics
          </div>
          <button
            type="button"
            onClick={() => tauriBridge.resetDiagnostics()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-500/40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Trails
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border border-sky-500/20 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Polling Rate</div>
            <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
              {Math.round(diagnostics.polling_hz)} Hz
            </div>
          </div>

          <div className="rounded-lg border border-sky-500/20 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Left Circularity Err</div>
            <div className="mt-1 font-mono text-lg font-bold text-orange-300">
              {diagnostics.left_circularity_error_pct.toFixed(1)}%
            </div>
          </div>

          <div className="rounded-lg border border-sky-500/20 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Right Circularity Err</div>
            <div className="mt-1 font-mono text-lg font-bold text-orange-300">
              {diagnostics.right_circularity_error_pct.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1 font-mono">
            <div className="text-slate-400 font-sans font-medium">Left Stick Raw</div>
            <div className="text-sky-200">
              X: {raw.left_stick.x.toFixed(3)} · Y: {raw.left_stick.y.toFixed(3)}
            </div>
            <div className="text-[11px] text-slate-400">
              Magnitude: {(diagnostics.left_magnitude * 100).toFixed(1)}%
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1 font-mono">
            <div className="text-slate-400 font-sans font-medium">Right Stick Raw</div>
            <div className="text-sky-200">
              X: {raw.right_stick.x.toFixed(3)} · Y: {raw.right_stick.y.toFixed(3)}
            </div>
            <div className="text-[11px] text-slate-400">
              Magnitude: {(diagnostics.right_magnitude * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={showDiagnosticsOverlay}
            onChange={(e) => setShowDiagnosticsOverlay(e.target.checked)}
            className="accent-cyan-400"
          />
          Show live circularity trail overlay on controller schematic
        </label>
        <p className="text-[11px] text-slate-400">
          Tip: Slowly rotate both thumbsticks around their outer rims to measure circularity error.
        </p>
      </div>

      {/* Rumble Motor Tester */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-300">
          <Vibrate className="h-4 w-4" />
          Grip Rumble Motor Tester
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => tauriBridge.testRumble(1.0, 0.0, 450)}
            className="rounded-lg border border-orange-400/40 bg-orange-500/15 py-2 text-xs font-medium text-orange-200 hover:bg-orange-500/25 cursor-pointer"
          >
            Test Left Motor
          </button>
          <button
            type="button"
            onClick={() => tauriBridge.testRumble(0.0, 1.0, 450)}
            className="rounded-lg border border-orange-400/40 bg-orange-500/15 py-2 text-xs font-medium text-orange-200 hover:bg-orange-500/25 cursor-pointer"
          >
            Test Right Motor
          </button>
          <button
            type="button"
            onClick={() => tauriBridge.testRumble(1.0, 1.0, 600)}
            className="rounded-lg border border-sky-400/40 bg-sky-500/15 py-2 text-xs font-medium text-sky-200 hover:bg-sky-500/25 cursor-pointer"
          >
            Test Both
          </button>
        </div>
      </div>
    </div>
  );
};
