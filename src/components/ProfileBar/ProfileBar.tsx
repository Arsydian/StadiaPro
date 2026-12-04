/**
 * Top Profile Switcher & Import/Export Bar.
 * Lets users switch between manually selected named profiles (no auto-switching),
 * create or delete profiles, share profiles as JSON files, and open Settings.
 */

import React, { useRef, useState } from 'react';
import { Download, Gamepad2, Plus, Settings, Trash2, Upload } from 'lucide-react';
import { selectActiveProfile, useAppStore } from '../../store/useAppStore';

export const ProfileBar: React.FC = () => {
  const profiles = useAppStore((s) => s.profiles);
  const activeProfile = useAppStore(selectActiveProfile);
  const selectProfile = useAppStore((s) => s.selectProfile);
  const createNewProfile = useAppStore((s) => s.createNewProfile);
  const deleteProfile = useAppStore((s) => s.deleteProfile);
  const importProfileJson = useAppStore((s) => s.importProfileJson);
  const exportActiveProfileJson = useAppStore((s) => s.exportActiveProfileJson);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const json = await exportActiveProfileJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.stadiapro.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importProfileJson(text);
    e.target.value = '';
  };

  return (
    <header className="blueprint-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
      {/* Brand identity */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300 cyan-glow">
          <Gamepad2 className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-100">StadiaPro</h1>
            <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
              v0.1.0
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Google Stadia Controller Tuning, Remapping &amp; Macro Studio
          </p>
        </div>
      </div>

      {/* Profile selector & JSON import/export */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Active profile"
          value={activeProfile.id}
          onChange={(e) => selectProfile(e.target.value)}
          className="rounded-lg border border-sky-500/35 bg-slate-950 px-3 py-1.5 text-xs font-medium text-sky-100"
        >
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              Profile: {p.name}
            </option>
          ))}
        </select>

        {creating ? (
          <form
            className="flex items-center gap-1.5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (newName.trim()) {
                await createNewProfile(newName.trim());
                setNewName('');
                setCreating(false);
              }
            }}
          >
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Profile name..."
              className="w-36 rounded-lg border border-sky-400/50 bg-slate-950 px-2.5 py-1 text-xs text-slate-100"
            />
            <button
              type="submit"
              className="rounded-lg bg-sky-500/25 border border-sky-400/50 px-2.5 py-1 text-xs text-sky-200 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs text-sky-200 hover:bg-sky-500/20 cursor-pointer"
            title="Create new profile"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        )}

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-500/40 cursor-pointer"
          title="Export profile as JSON"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-500/40 cursor-pointer"
          title="Import profile JSON"
        >
          <Upload className="h-3.5 w-3.5" />
          Import
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleImportFile}
        />

        {profiles.length > 1 && (
          <button
            type="button"
            onClick={() => deleteProfile(activeProfile.id)}
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            title="Delete active profile"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="rounded-lg border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:border-sky-400/50 hover:text-sky-200 cursor-pointer"
          title="Settings & Driver Status"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
