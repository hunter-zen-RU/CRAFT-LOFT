import React from 'react';
import { Sparkles, Compass, Layers, Shield, X } from 'lucide-react';

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950/60 to-cyan-950/50 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white">About CRAFT LOFT</h2>
              <p className="text-xs text-cyan-300/90">made with curiosity at HUNRUTECH</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Attached HUNRUTECH Curiosity Banner */}
          <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-xl">
            <img
              src="./assets/aistudio/Made_with_Curiosity_at_HUNRUTECH_a3534e16.png"
              alt="made with curiosity at HUNRUTECH"
              className="w-full h-auto object-cover block"
            />
          </div>

          <div className="text-center py-1">
            <span className="inline-block px-4 py-1.5 rounded-xl bg-indigo-950/80 border border-indigo-400/40 text-sm font-semibold tracking-wide text-cyan-200">
              made with curiosity at HUNRUTECH
            </span>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            <strong className="text-white font-cinzel">CRAFT LOFT</strong> is an open-world 3D
            multiverse sandbox and idle realm built with Three.js, React, and TypeScript. Shape
            bespoke dimensions with custom gravity and skymaps, forge procedural tools, automate
            resource synthesis, defend against global Aether Storms, and explore past echoes across
            every Loft.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/70 space-y-1">
              <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                <Compass className="w-3.5 h-3.5" />
                <span>Custom Lofts</span>
              </div>
              <p className="text-slate-400">
                Code-driven dimensions, custom skymaps, blueprints, and spectral Dimension Echoes.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/70 space-y-1">
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold">
                <Layers className="w-3.5 h-3.5" />
                <span>Forge & Alchemy</span>
              </div>
              <p className="text-slate-400">
                Molecular Synthesizers, Cosmic Transmuters, Time-Warp artifacts, and Void Rifts.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/70 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <Shield className="w-3.5 h-3.5" />
                <span>Global Events</span>
              </div>
              <p className="text-slate-400">
                Synchronized Aether Storms and escalating Daily Login Streak Essence multipliers.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
            <span>made with curiosity at HUNRUTECH</span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
