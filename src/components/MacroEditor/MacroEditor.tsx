/**
 * Visual Macro Timeline Editor & Live Recorder.
 * Lets users create, record live from the Stadia controller, edit step-by-step
 * timings with humanized ±ms jitter, toggle output mode (Gamepad default vs.
 * Keyboard/Mouse), test macros immediately, or insert Helldivers 2 Stratagem presets.
 */

import React, { useMemo, useState } from 'react';
import {
  Circle,
  Clock,
  Gamepad2,
  Keyboard,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { selectActiveProfile, useAppStore } from '../../store/useAppStore';
import {
  HELLDIVERS_2_STRATAGEMS,
  STRATAGEM_CATEGORIES,
  type StratagemCategory,
} from '../../presets/starterPacks';
import { tauriBridge } from '../../services/tauriBridge';
import {
  VIRTUAL_BUTTON_LABELS,
  type MacroDefinition,
  type MacroOutputMode,
  type MacroStep,
  type VirtualGamepadButton,
} from '../../types/stadia';

export const MacroEditor: React.FC = () => {
  const profile = useAppStore(selectActiveProfile);
  const updateActiveProfile = useAppStore((s) => s.updateActiveProfile);
  const recordingMacro = useAppStore((s) => s.telemetry.recording_macro);

  const [selectedMacroId, setSelectedMacroId] = useState<string>(profile.macros[0]?.id ?? '');
  const [stratagemQuery, setStratagemQuery] = useState('');
  const [stratagemCategory, setStratagemCategory] = useState<StratagemCategory | 'All'>('All');

  const filteredStratagems = useMemo(() => {
    const q = stratagemQuery.trim().toLowerCase();
    return HELLDIVERS_2_STRATAGEMS.filter((item) => {
      if (stratagemCategory !== 'All' && item.category !== stratagemCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.arrows.includes(q)
      );
    });
  }, [stratagemQuery, stratagemCategory]);

  const activeMacro =
    profile.macros.find((m) => m.id === selectedMacroId) ?? profile.macros[0] ?? null;

  const updateMacro = (updater: (m: MacroDefinition) => MacroDefinition) => {
    if (!activeMacro) return;
    updateActiveProfile((p) => ({
      ...p,
      macros: p.macros.map((m) => (m.id === activeMacro.id ? updater(m) : m)),
    }));
  };

  const createMacro = (template?: MacroDefinition) => {
    const id = template ? `${template.id}-${Date.now()}` : `macro-${Date.now()}`;
    const created: MacroDefinition = template
      ? { ...structuredClone(template), id }
      : {
          id,
          name: 'New Macro',
          description: 'Custom StadiaPro macro sequence',
          output_mode: 'gamepad',
          jitter_ms: 8,
          steps: [
            { kind: 'gamepad_down', button: 'lb' },
            { kind: 'delay', ms: 50 },
            { kind: 'gamepad_down', button: 'dpad_up' },
            { kind: 'delay', ms: 45 },
            { kind: 'gamepad_up', button: 'dpad_up' },
            { kind: 'delay', ms: 45 },
            { kind: 'gamepad_up', button: 'lb' },
          ],
        };

    updateActiveProfile((p) => ({
      ...p,
      macros: [...p.macros, created],
    }));
    setSelectedMacroId(created.id);
  };

  const deleteMacro = (id: string) => {
    updateActiveProfile((p) => ({
      ...p,
      macros: p.macros.filter((m) => m.id !== id),
    }));
    if (selectedMacroId === id) {
      setSelectedMacroId('');
    }
  };

  const toggleRecording = async () => {
    if (!activeMacro) return;
    if (recordingMacro) {
      const captured = await tauriBridge.stopMacroRecording();
      if (captured.length > 0) {
        updateMacro((m) => ({ ...m, steps: captured }));
      }
    } else {
      await tauriBridge.startMacroRecording();
    }
  };

  const addStep = (kind: MacroStep['kind']) => {
    if (!activeMacro) return;
    const step: MacroStep =
      kind === 'delay'
        ? { kind: 'delay', ms: 45 }
        : kind === 'gamepad_down'
          ? { kind: 'gamepad_down', button: 'dpad_up' }
          : kind === 'gamepad_up'
            ? { kind: 'gamepad_up', button: 'dpad_up' }
            : kind === 'key_down'
              ? { kind: 'key_down', key: 'W' }
              : { kind: 'key_up', key: 'W' };

    updateMacro((m) => ({ ...m, steps: [...m.steps, step] }));
  };

  return (
    <div className="space-y-4 overflow-y-auto pr-1">
      {/* Macro list & starter preset quick-add */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Saved Macros ({profile.macros.length})
          </h3>
          <button
            type="button"
            onClick={() => createMacro()}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/30 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Macro
          </button>
        </div>

        {profile.macros.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {profile.macros.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMacroId(m.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  activeMacro?.id === m.id
                    ? 'border-orange-400/70 bg-orange-500/20 text-orange-100'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-sky-500/40'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}

        {/* Searchable Helldivers 2 Stratagem Catalog (all 113 stratagems) */}
        <div className="pt-2 border-t border-sky-500/15 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Zap className="h-3.5 w-3.5 text-orange-400" />
              Helldivers 2 Stratagem Library ({filteredStratagems.length}/
              {HELLDIVERS_2_STRATAGEMS.length})
            </div>
            <div className="relative w-44">
              <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={stratagemQuery}
                onChange={(e) => setStratagemQuery(e.target.value)}
                placeholder="Search stratagems..."
                className="w-full rounded-md border border-sky-500/25 bg-slate-950 pl-7 pr-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {(['All', ...STRATAGEM_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setStratagemCategory(cat)}
                className={`rounded px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                  stratagemCategory === cat
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                    : 'bg-slate-950/70 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
            {filteredStratagems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => createMacro(item.macro)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-sky-500/20 bg-slate-950/70 px-2.5 py-1.5 text-left transition hover:border-sky-400/50 hover:bg-sky-500/10 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-slate-100">{item.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {item.category} · <span className="font-mono text-orange-300">{item.arrows}</span>
                  </div>
                </div>
                <span className="shrink-0 rounded border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                  + Add
                </span>
              </button>
            ))}
            {filteredStratagems.length === 0 && (
              <p className="py-3 text-center text-[11px] text-slate-500">
                No stratagems match &ldquo;{stratagemQuery}&rdquo;.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Active macro timeline editor */}
      {activeMacro ? (
        <div className="blueprint-card rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 space-y-1.5">
              <input
                type="text"
                value={activeMacro.name}
                onChange={(e) => updateMacro((m) => ({ ...m, name: e.target.value }))}
                className="w-full rounded-lg border border-sky-500/30 bg-slate-950 px-2.5 py-1.5 text-sm font-semibold text-slate-100"
              />
              <input
                type="text"
                value={activeMacro.description}
                onChange={(e) => updateMacro((m) => ({ ...m, description: e.target.value }))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={() => deleteMacro(activeMacro.id)}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              title="Delete macro"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {/* Output mode toggle (Gamepad default vs. Keyboard/Mouse) & Humanized Jitter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-sky-500/20 bg-slate-950/60 p-3 text-xs">
            <div className="space-y-1.5">
              <span className="text-slate-400">Output Mode (Default: Gamepad)</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { mode: 'gamepad', label: 'Gamepad', Icon: Gamepad2 },
                    { mode: 'keyboard_mouse', label: 'Keyboard', Icon: Keyboard },
                  ] as const
                ).map(({ mode, label, Icon }) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      updateMacro((m) => ({ ...m, output_mode: mode as MacroOutputMode }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 font-medium cursor-pointer ${
                      activeMacro.output_mode === mode
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-400">
                <span>Humanized Timing Jitter</span>
                <span className="font-mono text-orange-300">±{activeMacro.jitter_ms} ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                step={1}
                value={activeMacro.jitter_ms}
                onChange={(e) => updateMacro((m) => ({ ...m, jitter_ms: Number(e.target.value) }))}
                className="w-full accent-orange-400"
              />
            </label>
          </div>

          {/* Recorder & Test Playback toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  recordingMacro
                    ? 'border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                {recordingMacro ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    Stop Recording
                  </>
                ) : (
                  <>
                    <Circle className="h-3.5 w-3.5 fill-current" />
                    Record Live
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => tauriBridge.runMacroNow(activeMacro.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Test Macro
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  addStep(activeMacro.output_mode === 'gamepad' ? 'gamepad_down' : 'key_down')
                }
                className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] text-sky-200 cursor-pointer"
              >
                + Down
              </button>
              <button
                type="button"
                onClick={() =>
                  addStep(activeMacro.output_mode === 'gamepad' ? 'gamepad_up' : 'key_up')
                }
                className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] text-sky-200 cursor-pointer"
              >
                + Up
              </button>
              <button
                type="button"
                onClick={() => addStep('delay')}
                className="inline-flex items-center gap-1 rounded-md border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-[11px] text-orange-200 cursor-pointer"
              >
                <Clock className="h-3 w-3" />
                + Delay
              </button>
            </div>
          </div>

          {/* Step timeline list */}
          <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
            {activeMacro.steps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs"
              >
                <span className="w-5 font-mono text-[10px] text-slate-500">{idx + 1}</span>
                <span
                  className={`w-24 rounded px-1.5 py-0.5 text-center text-[10px] font-semibold uppercase ${
                    step.kind === 'delay'
                      ? 'bg-orange-500/20 text-orange-300'
                      : step.kind.endsWith('down')
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-slate-700/60 text-slate-300'
                  }`}
                >
                  {step.kind.replace('_', ' ')}
                </span>

                {step.kind === 'delay' && (
                  <div className="flex flex-1 items-center gap-1.5">
                    <input
                      type="number"
                      min={5}
                      max={5000}
                      value={step.ms}
                      onChange={(e) => {
                        const ms = Math.max(5, Number(e.target.value) || 5);
                        updateMacro((m) => ({
                          ...m,
                          steps: m.steps.map((s, i) => (i === idx ? { kind: 'delay', ms } : s)),
                        }));
                      }}
                      className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-xs text-slate-100"
                    />
                    <span className="text-slate-400">ms</span>
                  </div>
                )}

                {(step.kind === 'gamepad_down' || step.kind === 'gamepad_up') && (
                  <select
                    value={step.button}
                    onChange={(e) => {
                      const button = e.target.value as VirtualGamepadButton;
                      updateMacro((m) => ({
                        ...m,
                        steps: m.steps.map((s, i) =>
                          i === idx ? { kind: step.kind, button } : s,
                        ),
                      }));
                    }}
                    className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs text-sky-200"
                  >
                    {(Object.keys(VIRTUAL_BUTTON_LABELS) as VirtualGamepadButton[]).map((vb) => (
                      <option key={vb} value={vb}>
                        {VIRTUAL_BUTTON_LABELS[vb]}
                      </option>
                    ))}
                  </select>
                )}

                {(step.kind === 'key_down' || step.kind === 'key_up') && (
                  <input
                    type="text"
                    value={step.key}
                    onChange={(e) => {
                      const key = e.target.value;
                      updateMacro((m) => ({
                        ...m,
                        steps: m.steps.map((s, i) => (i === idx ? { kind: step.kind, key } : s)),
                      }));
                    }}
                    className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs text-slate-100"
                  />
                )}

                <button
                  type="button"
                  onClick={() =>
                    updateMacro((m) => ({
                      ...m,
                      steps: m.steps.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  title="Remove step"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="blueprint-card rounded-xl p-6 text-center text-xs text-slate-400">
          Create a new macro or click one of the Helldivers 2 Stratagem presets above to start
          editing.
        </div>
      )}
    </div>
  );
};
