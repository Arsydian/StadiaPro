/**
 * Settings & Virtual Driver Status Modal.
 * Exposes system tray background mode, opt-in launch-at-startup (disabled by default),
 * and live diagnostics for OS virtual gamepad (ViGEmBus / uinput) and keyboard/mouse readiness.
 */

import React from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const SettingsModal: React.FC = () => {
  const open = useAppStore((s) => s.settingsOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const driverStatus = useAppStore((s) => s.driverStatus);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="blueprint-card w-full max-w-lg rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">Settings &amp; Driver Status</h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Background & Startup preferences */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Background &amp; System Tray
          </h3>

          <label className="flex items-start justify-between gap-3 rounded-xl border border-sky-500/20 bg-slate-950/60 p-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-100">Minimize to System Tray</div>
              <div className="text-[11px] text-slate-400">
                Keep StadiaPro tuning, remapping, and macros running silently in the background when
                you close the window.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.minimize_to_tray}
              onChange={(e) =>
                updateSettings({ ...settings, minimize_to_tray: e.target.checked })
              }
              className="mt-1 accent-sky-400"
            />
          </label>

          <label className="flex items-start justify-between gap-3 rounded-xl border border-sky-500/20 bg-slate-950/60 p-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-100">Launch on OS Startup</div>
              <div className="text-[11px] text-slate-400">
                Disabled by default. Enable if you want StadiaPro to start automatically when you
                sign in.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.launch_on_startup}
              onChange={(e) =>
                updateSettings({ ...settings, launch_on_startup: e.target.checked })
              }
              className="mt-1 accent-sky-400"
            />
          </label>
        </div>

        {/* Virtual Driver Readiness */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Virtual Output Drivers ({driverStatus?.os ?? 'unknown'})
          </h3>

          <div className="rounded-xl border border-sky-500/20 bg-slate-950/60 p-3 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              {driverStatus?.virtual_gamepad_available ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              )}
              <span className="font-medium text-slate-100">Virtual Xbox 360 Controller</span>
            </div>
            <p className="text-[11px] text-slate-400 pl-6">
              {driverStatus?.virtual_gamepad_message ?? 'Checking driver status...'}
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/20 bg-slate-950/60 p-3 flex items-center gap-2 text-xs">
            {driverStatus?.kbm_available ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            )}
            <span className="font-medium text-slate-100">
              Keyboard / Mouse &amp; Screenshot Engine
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
