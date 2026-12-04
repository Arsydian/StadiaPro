/**
 * StadiaPro Root Application Component.
 * Initializes the Zustand store, subscribes to real-time 60fps HID telemetry from
 * the Rust backend, and orchestrates the split-view layout: Controller Visualizer
 * on the left and Tabbed Control Studio (Remap, Macros, Tuning, Diagnostics) on the right.
 */

import React, { useEffect } from 'react';
import { Activity, Layers, Sliders, Zap } from 'lucide-react';
import { useAppStore, type ActiveTab } from './store/useAppStore';
import { tauriBridge } from './services/tauriBridge';
import { ProfileBar } from './components/ProfileBar/ProfileBar';
import { ControllerCanvas } from './components/ControllerVisualizer/ControllerCanvas';
import { RemapPanel } from './components/RemapPanel/RemapPanel';
import { MacroEditor } from './components/MacroEditor/MacroEditor';
import { TuningPanel } from './components/TuningPanel/TuningPanel';
import { DiagnosticsPanel } from './components/DiagnosticsPanel/DiagnosticsPanel';
import { SettingsModal } from './components/SettingsModal/SettingsModal';

const NAV_TABS: { id: ActiveTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'remap', label: 'Remap & Shift', Icon: Layers },
  { id: 'macros', label: 'Macros', Icon: Zap },
  { id: 'tuning', label: 'Tuning', Icon: Sliders },
  { id: 'diagnostics', label: 'Diagnostics', Icon: Activity },
];

export const App: React.FC = () => {
  const init = useAppStore((s) => s.init);
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setTelemetry = useAppStore((s) => s.setTelemetry);
  const statusBanner = useAppStore((s) => s.statusBanner);
  const clearBanner = useAppStore((s) => s.clearBanner);

  useEffect(() => {
    void init();
    let unlisten: (() => void) | undefined;

    tauriBridge
      .subscribeTelemetry((payload) => {
        setTelemetry(payload);
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, [init, setTelemetry]);

  useEffect(() => {
    if (!statusBanner) return;
    const timer = setTimeout(clearBanner, 3500);
    return () => clearTimeout(timer);
  }, [statusBanner, clearBanner]);

  return (
    <div className="flex h-screen flex-col gap-4 bg-[#050d1a] p-4 text-slate-100">
      <ProfileBar />

      {statusBanner && (
        <div className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-medium text-cyan-200">
          {statusBanner}
        </div>
      )}

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Live Stadia Controller X-Ray Visualizer */}
        <section className="flex flex-col lg:col-span-7 min-h-0">
          <ControllerCanvas />
        </section>

        {/* Right: Tabbed Tuning, Remapping, Macro & Diagnostics Studio */}
        <section className="flex min-h-0 flex-col gap-3 lg:col-span-5">
          <nav className="blueprint-card grid grid-cols-4 gap-1 rounded-xl p-1">
            {NAV_TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition cursor-pointer ${
                  activeTab === id
                    ? 'border border-sky-400/50 bg-sky-500/20 text-sky-100 cyan-glow'
                    : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {activeTab === 'remap' && <RemapPanel />}
            {activeTab === 'macros' && <MacroEditor />}
            {activeTab === 'tuning' && <TuningPanel />}
            {activeTab === 'diagnostics' && <DiagnosticsPanel />}
          </div>
        </section>
      </main>

      <SettingsModal />
    </div>
  );
};

export default App;
