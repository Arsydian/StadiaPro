/**
 * Controller Analog Tuning Panel.
 * Provides live stick inner/outer deadzone sliders, response curve selector
 * (Linear, Exponential, S-Curve, Custom) with an interactive SVG curve graph,
 * one-click center drift calibration, L2/R2 trigger deadzone & hair-trigger
 * controls, and master rumble intensity scaling with quick motor test.
 */

import React, { useState } from 'react';
import { Crosshair, RotateCcw, Vibrate } from 'lucide-react';
import { selectActiveProfile, useAppStore } from '../../store/useAppStore';
import { tauriBridge } from '../../services/tauriBridge';
import type { ResponseCurve, StickTuning } from '../../types/stadia';

/** Evaluates the active response curve in JS to preview the exact Rust DSP curve. */
function previewCurve(t: number, tuning: StickTuning): number {
  const x = Math.max(0, Math.min(1, t));
  if (tuning.curve === 'linear') return x;
  if (tuning.curve === 'exponential') return Math.pow(x, tuning.exponent);
  if (tuning.curve === 's_curve') return x * x * (3 - 2 * x);
  const p1 = Math.max(0, Math.min(1, 2 * tuning.custom_mid - 0.5));
  const inv = 1 - x;
  return Math.max(0, Math.min(1, 2 * inv * x * p1 + x * x));
}

export const TuningPanel: React.FC = () => {
  const profile = useAppStore(selectActiveProfile);
  const updateActiveProfile = useAppStore((s) => s.updateActiveProfile);
  const calibrateStick = useAppStore((s) => s.calibrateStick);
  const [activeStick, setActiveStick] = useState<'left' | 'right'>('left');

  const stickKey = activeStick === 'left' ? 'left_stick' : 'right_stick';
  const stickTuning = profile.tuning[stickKey];

  const updateStick = (patch: Partial<StickTuning>) => {
    updateActiveProfile((p) => ({
      ...p,
      tuning: {
        ...p.tuning,
        [stickKey]: { ...p.tuning[stickKey], ...patch },
      },
    }));
  };

  // Build SVG polyline points for the live response curve preview graph.
  const curvePath = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const y = previewCurve(t, stickTuning);
    return `${(12 + t * 176).toFixed(1)},${(112 - y * 100).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="space-y-4 overflow-y-auto pr-1">
      {/* Stick selector & drift calibration */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex rounded-lg border border-sky-500/25 bg-slate-950/70 p-0.5">
            {(['left', 'right'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => setActiveStick(side)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                  activeStick === side
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {side} Stick
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => calibrateStick(activeStick)}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-400/40 bg-orange-500/15 px-2.5 py-1 text-xs font-medium text-orange-200 hover:bg-orange-500/25 cursor-pointer"
              title="Capture current resting stick position as zero center"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Calibrate Center
            </button>
            <button
              type="button"
              onClick={() => updateStick({ center_offset_x: 0, center_offset_y: 0 })}
              className="rounded-lg border border-slate-700 bg-slate-900/70 p-1.5 text-slate-400 hover:text-slate-200 cursor-pointer"
              title="Reset drift offset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Live response curve SVG graph */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <svg
            viewBox="0 0 200 124"
            className="w-full h-32 rounded-lg border border-sky-500/20 bg-slate-950/80"
          >
            {/* Reference linear diagonal */}
            <line
              x1="12"
              y1="112"
              x2="188"
              y2="12"
              stroke="rgba(148, 163, 184, 0.25)"
              strokeDasharray="3 3"
            />
            <polyline
              points={curvePath}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <text x="16" y="22" fill="#64748b" fontSize="9">
              Output
            </text>
            <text x="150" y="118" fill="#64748b" fontSize="9">
              Input
            </text>
          </svg>

          <div className="space-y-2.5 text-xs">
            <label className="block">
              <div className="mb-1 flex justify-between text-slate-300">
                <span>Response Curve</span>
              </div>
              <select
                value={stickTuning.curve}
                onChange={(e) => updateStick({ curve: e.target.value as ResponseCurve })}
                className="w-full rounded-lg border border-sky-500/30 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="linear">Linear (1:1)</option>
                <option value="exponential">Exponential (Fine Aim)</option>
                <option value="s_curve">S-Curve (Smooth)</option>
                <option value="custom">Custom Midpoint</option>
              </select>
            </label>

            {stickTuning.curve === 'exponential' && (
              <label className="block">
                <div className="flex justify-between text-slate-300">
                  <span>Curve Exponent</span>
                  <span className="font-mono text-sky-300">{stickTuning.exponent.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3.5}
                  step={0.05}
                  value={stickTuning.exponent}
                  onChange={(e) => updateStick({ exponent: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>
            )}

            {stickTuning.curve === 'custom' && (
              <label className="block">
                <div className="flex justify-between text-slate-300">
                  <span>50% Deflection Output</span>
                  <span className="font-mono text-sky-300">
                    {Math.round(stickTuning.custom_mid * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.02}
                  value={stickTuning.custom_mid}
                  onChange={(e) => updateStick({ custom_mid: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>
            )}

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={stickTuning.invert_y}
                onChange={(e) => updateStick({ invert_y: e.target.checked })}
                className="accent-sky-400"
              />
              Invert Y-Axis
            </label>
          </div>
        </div>

        {/* Inner & outer deadzones */}
        <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
          <label className="block">
            <div className="flex justify-between text-slate-300">
              <span>Inner Deadzone</span>
              <span className="font-mono text-orange-300">
                {Math.round(stickTuning.inner_deadzone * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.01}
              value={stickTuning.inner_deadzone}
              onChange={(e) => updateStick({ inner_deadzone: Number(e.target.value) })}
              className="w-full accent-orange-400"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-slate-300">
              <span>Outer Deadzone</span>
              <span className="font-mono text-sky-300">
                {Math.round(stickTuning.outer_deadzone * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.0}
              step={0.01}
              value={stickTuning.outer_deadzone}
              onChange={(e) => updateStick({ outer_deadzone: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </label>
        </div>

        <p className="text-[11px] font-mono text-slate-400">
          Drift Offset: X {stickTuning.center_offset_x.toFixed(3)}, Y{' '}
          {stickTuning.center_offset_y.toFixed(3)}
        </p>
      </div>

      {/* L2 / R2 Trigger Tuning */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
          Triggers (L2 / R2) &amp; Hair-Trigger
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {(
            [
              { key: 'left_trigger', label: 'L2 Trigger' },
              { key: 'right_trigger', label: 'R2 Trigger' },
            ] as const
          ).map(({ key, label }) => {
            const trig = profile.tuning[key];
            return (
              <div
                key={key}
                className="rounded-lg border border-sky-500/20 bg-slate-950/60 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{label}</span>
                  <label className="flex items-center gap-1.5 text-[11px] text-orange-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trig.hair_trigger}
                      onChange={(e) =>
                        updateActiveProfile((p) => ({
                          ...p,
                          tuning: {
                            ...p.tuning,
                            [key]: { ...p.tuning[key], hair_trigger: e.target.checked },
                          },
                        }))
                      }
                      className="accent-orange-400"
                    />
                    Hair-Trigger
                  </label>
                </div>

                <label className="block">
                  <div className="flex justify-between text-slate-400">
                    <span>Deadzone</span>
                    <span className="font-mono">{Math.round(trig.inner_deadzone * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.4}
                    step={0.01}
                    value={trig.inner_deadzone}
                    onChange={(e) =>
                      updateActiveProfile((p) => ({
                        ...p,
                        tuning: {
                          ...p.tuning,
                          [key]: { ...p.tuning[key], inner_deadzone: Number(e.target.value) },
                        },
                      }))
                    }
                    className="w-full accent-sky-400"
                  />
                </label>

                {trig.hair_trigger && (
                  <label className="block">
                    <div className="flex justify-between text-orange-300">
                      <span>Actuation Point</span>
                      <span className="font-mono">
                        {Math.round(trig.hair_trigger_threshold * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.08}
                      max={0.85}
                      step={0.01}
                      value={trig.hair_trigger_threshold}
                      onChange={(e) =>
                        updateActiveProfile((p) => ({
                          ...p,
                          tuning: {
                            ...p.tuning,
                            [key]: {
                              ...p.tuning[key],
                              hair_trigger_threshold: Number(e.target.value),
                            },
                          },
                        }))
                      }
                      className="w-full accent-orange-400"
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Rumble intensity & quick pulse */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Rumble / Haptics Scaling
          </h3>
          <button
            type="button"
            onClick={() => tauriBridge.testRumble(0.8, 0.8, 350)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-400/40 bg-orange-500/15 px-2.5 py-1 text-xs font-medium text-orange-200 hover:bg-orange-500/25 cursor-pointer"
          >
            <Vibrate className="h-3.5 w-3.5" />
            Pulse Motors
          </button>
        </div>

        <label className="block text-xs">
          <div className="flex justify-between text-slate-300">
            <span>Master Haptic Intensity</span>
            <span className="font-mono text-orange-300">
              {Math.round(profile.tuning.rumble_intensity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={profile.tuning.rumble_intensity}
            onChange={(e) =>
              updateActiveProfile((p) => ({
                ...p,
                tuning: { ...p.tuning, rumble_intensity: Number(e.target.value) },
              }))
            }
            className="w-full accent-orange-400"
          />
        </label>
      </div>
    </div>
  );
};
