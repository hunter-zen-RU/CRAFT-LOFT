import React from 'react';
import { X, HelpCircle, MousePointer, Keyboard } from 'lucide-react';

interface ControlsModalProps {
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({ onClose }) => {
  const keyboardControls = [
    { key: 'W / A / S / D', action: 'Move Traveler' },
    { key: 'Space (Mid-Air)', action: 'Jump / Double-Jump Thruster Boost' },
    { key: 'Shift', action: 'Sprint (On Foot) / Descend (God Flight)' },
    { key: '1–9 / 0', action: 'Quick-Select Hotbar Blocks or Ready Mine Tool' },
    { key: 'F', action: 'Toggle God Flight (in God Mode)' },
    { key: 'Q / E', action: 'Rotate Block / Blueprint 90° before placement' },
    { key: 'C', action: 'Cycle 3D Camera View (3rd-Person / 1st-Person / Aerial)' },
    { key: 'G', action: 'Open Emote Wheel (Press 1–6 to Animate)' },
    { key: 'R', action: 'Harmonic Teleport to Dimension Center' },
    { key: 'H', action: 'Toggle Bottom Dock Visibility' },
  ];

  const mouseControls = [
    { button: 'Left Click', action: 'Mine, Dig Earth, Open Trade Kiosk, or Place Block/Blueprint' },
    { button: 'Right Click', action: 'Open Context Quick Actions (Upgrade, Dismantle, Trade, Pick)' },
    { button: 'Right Click + Drag', action: 'Orbit & Rotate Camera View' },
    { button: 'Middle Click', action: 'Change 3D Camera View (3rd-Person / 1st-Person / Aerial)' },
    { button: 'Scroll Wheel', action: 'Zoom Camera In / Out' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Traveler's Controls Codex
              </h2>
              <p className="text-xs text-slate-400">
                Intuitive controls for exploring, mining, crafting, and sandbox building.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Keyboard Controls */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Keyboard className="w-4 h-4" />
            <span>Keyboard Shortcuts</span>
          </span>
          <div className="grid grid-cols-1 gap-1.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
            {keyboardControls.map((c) => (
              <div key={c.key} className="flex items-center justify-between py-1 text-xs">
                <span className="font-mono bg-slate-900 border border-slate-700 px-2 py-0.5 rounded text-cyan-300 font-semibold">
                  {c.key}
                </span>
                <span className="text-slate-300">{c.action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mouse Controls */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
            <MousePointer className="w-4 h-4" />
            <span>Mouse & Cursor</span>
          </span>
          <div className="grid grid-cols-1 gap-1.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
            {mouseControls.map((m) => (
              <div key={m.button} className="flex items-center justify-between py-1 text-xs">
                <span className="font-mono bg-slate-900 border border-slate-700 px-2 py-0.5 rounded text-purple-300 font-semibold">
                  {m.button}
                </span>
                <span className="text-slate-300">{m.action}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition"
        >
          Got It
        </button>
      </div>
    </div>
  );
};
