/**
 * Button Remapping & Assistant Shift-Layer Panel.
 * Allows remapping any physical Stadia button (including the Capture button which
 * defaults to OS Screenshot and can be reassigned as a second macro trigger) and
 * managing `Google Assistant + Button` shift-layer macro combos.
 */

import React, { useState } from 'react';
import { Camera, Layers, Sparkles, Trash2 } from 'lucide-react';
import { selectActiveProfile, useAppStore } from '../../store/useAppStore';
import {
  STADIA_BUTTON_LABELS,
  VIRTUAL_BUTTON_LABELS,
  type ButtonAction,
  type StadiaButton,
  type VirtualGamepadButton,
} from '../../types/stadia';

const COMBO_TARGET_BUTTONS: StadiaButton[] = [
  'dpad_up',
  'dpad_right',
  'dpad_down',
  'dpad_left',
  'a',
  'b',
  'x',
  'y',
  'l1',
  'r1',
  'options',
  'menu',
];

/** Reusable action picker for both base button bindings and Assistant shift combos. */
const ActionEditor: React.FC<{
  action: ButtonAction;
  macros: { id: string; name: string }[];
  onChange: (next: ButtonAction) => void;
}> = ({ action, macros, onChange }) => {
  return (
    <div className="space-y-2">
      <select
        value={action.type}
        onChange={(e) => {
          const type = e.target.value as ButtonAction['type'];
          if (type === 'gamepad_button') onChange({ type: 'gamepad_button', button: 'a' });
          else if (type === 'key_press') onChange({ type: 'key_press', key: 'F12' });
          else if (type === 'take_screenshot') onChange({ type: 'take_screenshot' });
          else if (type === 'run_macro')
            onChange({ type: 'run_macro', macro_id: macros[0]?.id ?? '' });
          else onChange({ type: 'unbound' });
        }}
        className="w-full rounded-lg border border-sky-500/30 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
      >
        <option value="gamepad_button">Virtual Gamepad Button</option>
        <option value="run_macro">Run Macro</option>
        <option value="take_screenshot">Capture Screenshot (OS)</option>
        <option value="key_press">Keyboard Key</option>
        <option value="unbound">Unbound / Disabled</option>
      </select>

      {action.type === 'gamepad_button' && (
        <select
          value={action.button}
          onChange={(e) =>
            onChange({ type: 'gamepad_button', button: e.target.value as VirtualGamepadButton })
          }
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-sky-200"
        >
          {(Object.keys(VIRTUAL_BUTTON_LABELS) as VirtualGamepadButton[]).map((vb) => (
            <option key={vb} value={vb}>
              {VIRTUAL_BUTTON_LABELS[vb]}
            </option>
          ))}
        </select>
      )}

      {action.type === 'run_macro' && (
        <select
          value={action.macro_id}
          onChange={(e) => onChange({ type: 'run_macro', macro_id: e.target.value })}
          className="w-full rounded-lg border border-orange-500/40 bg-slate-950 px-2.5 py-1.5 text-xs text-orange-200"
        >
          {macros.length === 0 ? (
            <option value="">No macros created yet (open Macros tab)</option>
          ) : (
            macros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))
          )}
        </select>
      )}

      {action.type === 'key_press' && (
        <input
          type="text"
          value={action.key}
          onChange={(e) => onChange({ type: 'key_press', key: e.target.value })}
          placeholder="e.g. F12, Space, Ctrl, W"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
        />
      )}
    </div>
  );
};

export const RemapPanel: React.FC = () => {
  const profile = useAppStore(selectActiveProfile);
  const selectedButton = useAppStore((s) => s.selectedButton);
  const setSelectedButton = useAppStore((s) => s.setSelectedButton);
  const updateActiveProfile = useAppStore((s) => s.updateActiveProfile);
  const [newComboBtn, setNewComboBtn] = useState<StadiaButton>('dpad_up');

  const currentBaseAction: ButtonAction = profile.mapping.base_bindings[selectedButton] ?? {
    type: 'unbound',
  };

  const setBaseBinding = (btn: StadiaButton, action: ButtonAction) => {
    updateActiveProfile((p) => ({
      ...p,
      mapping: {
        ...p.mapping,
        base_bindings: { ...p.mapping.base_bindings, [btn]: action },
      },
    }));
  };

  const setAssistantCombo = (btn: StadiaButton, action: ButtonAction) => {
    updateActiveProfile((p) => ({
      ...p,
      mapping: {
        ...p.mapping,
        assistant_combos: { ...p.mapping.assistant_combos, [btn]: action },
      },
    }));
  };

  const removeAssistantCombo = (btn: StadiaButton) => {
    updateActiveProfile((p) => {
      const nextCombos = { ...p.mapping.assistant_combos };
      delete nextCombos[btn];
      return {
        ...p,
        mapping: { ...p.mapping, assistant_combos: nextCombos },
      };
    });
  };

  const comboEntries = Object.entries(profile.mapping.assistant_combos) as [
    StadiaButton,
    ButtonAction,
  ][];

  return (
    <div className="space-y-4 overflow-y-auto pr-1">
      {/* Quick-select cards for the 3 unused Stadia buttons */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-300">
          <Sparkles className="h-4 w-4" />
          Stadia Extra Buttons (Unused in Standard Games)
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { btn: 'assistant', subtitle: 'Shift / Macro' },
              { btn: 'capture', subtitle: 'Screenshot / Macro' },
              { btn: 'stadia', subtitle: 'Home / Macro' },
            ] as const
          ).map(({ btn, subtitle }) => (
            <button
              key={btn}
              type="button"
              onClick={() => setSelectedButton(btn)}
              className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                selectedButton === btn
                  ? 'border-orange-400/70 bg-orange-500/20 text-orange-100 orange-glow'
                  : 'border-sky-500/20 bg-slate-950/60 text-slate-300 hover:border-sky-400/40'
              }`}
            >
              <div className="text-xs font-semibold">{STADIA_BUTTON_LABELS[btn]}</div>
              <div className="text-[11px] text-slate-400">{subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Selected button base binding editor */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Selected Button: {STADIA_BUTTON_LABELS[selectedButton]}
          </h3>
          {selectedButton === 'capture' && (
            <button
              type="button"
              onClick={() => setBaseBinding('capture', { type: 'take_screenshot' })}
              className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-sky-500/20 cursor-pointer"
            >
              <Camera className="h-3 w-3" />
              Reset to Screenshot
            </button>
          )}
        </div>

        <ActionEditor
          action={currentBaseAction}
          macros={profile.macros}
          onChange={(action) => setBaseBinding(selectedButton, action)}
        />
      </div>

      {/* Assistant + Button Shift-Layer Combos */}
      <div className="blueprint-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Layers className="h-4 w-4 text-orange-400" />
            Assistant Shift-Layer Combos
          </div>
          <span className="text-[11px] text-slate-400">Hold Assistant + Button</span>
        </div>

        <div className="flex gap-2">
          <select
            value={newComboBtn}
            onChange={(e) => setNewComboBtn(e.target.value as StadiaButton)}
            className="flex-1 rounded-lg border border-sky-500/30 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
          >
            {COMBO_TARGET_BUTTONS.map((btn) => (
              <option key={btn} value={btn}>
                Assistant + {STADIA_BUTTON_LABELS[btn]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setAssistantCombo(
                newComboBtn,
                profile.macros[0]
                  ? { type: 'run_macro', macro_id: profile.macros[0].id }
                  : { type: 'key_press', key: 'F12' },
              )
            }
            className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/30 cursor-pointer"
          >
            + Add Combo
          </button>
        </div>

        {comboEntries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-3 text-center text-xs text-slate-500">
            No Assistant combos yet. Add one above (or switch to the Helldivers 2 starter profile).
          </p>
        ) : (
          <div className="space-y-2.5">
            {comboEntries.map(([btn, action]) => (
              <div
                key={btn}
                className="rounded-lg border border-orange-500/25 bg-slate-950/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-orange-200">
                    Assistant + {STADIA_BUTTON_LABELS[btn]}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAssistantCombo(btn)}
                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Remove combo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <ActionEditor
                  action={action}
                  macros={profile.macros}
                  onChange={(next) => setAssistantCombo(btn, next)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
