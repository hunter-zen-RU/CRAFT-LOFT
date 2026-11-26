import React from 'react';
import { Play, Sparkles, Compass, Wand2, Radio, Info } from 'lucide-react';
import { sound } from '../game/audio';

interface TitleScreenProps {
  onStartGame: () => void;
  onOpenControls: () => void;
  onOpenAbout: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  onOpenControls,
  onOpenAbout,
}) => {
  const handleStart = () => {
    sound.startAmbient();
    sound.playResourceHarvested();
    onStartGame();
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-between items-center p-8 bg-gradient-to-b from-[#06080d]/80 via-[#0a0f1d]/90 to-[#04060a] text-white overflow-hidden select-none">
      {/* Background celestial glow effects */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-cyan-600/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 left-1/4 w-[500px] h-[300px] bg-purple-600/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Spec / Lore Tag */}
      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 shadow-lg text-xs text-slate-300">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <span className="tracking-widest uppercase font-semibold text-[11px] text-cyan-200">
          Multiverse Open World Sandbox & Idle Realm
        </span>
      </div>

      {/* Center Hero Lockup with bespoke SVG title emblem */}
      <div className="flex flex-col items-center text-center max-w-2xl z-10 my-auto">
        {/* Bespoke SVG Title Lockup */}
        <div className="mb-4 relative">
          <svg
            className="w-20 h-20 text-cyan-400 filter drop-shadow-[0_0_20px_rgba(56,189,248,0.5)]"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Outer Diamond */}
            <polygon
              points="50,5 95,50 50,95 5,50"
              stroke="currentColor"
              strokeWidth="2.5"
              fill="rgba(8, 145, 178, 0.15)"
            />
            {/* Inner Floating Cube / Loft Motif */}
            <polygon
              points="50,22 78,38 78,68 50,84 22,68 22,38"
              stroke="#a855f7"
              strokeWidth="2"
              fill="rgba(168, 85, 247, 0.2)"
            />
            <line x1="50" y1="52" x2="50" y2="84" stroke="#a855f7" strokeWidth="2" />
            <line x1="50" y1="52" x2="78" y2="38" stroke="#a855f7" strokeWidth="2" />
            <line x1="50" y1="52" x2="22" y2="38" stroke="#a855f7" strokeWidth="2" />
            {/* Core Gem Star */}
            <circle cx="50" cy="52" r="4" fill="#38bdf8" />
          </svg>
        </div>

        <h1 className="font-cinzel text-5xl md:text-6xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-purple-200 drop-shadow-lg">
          CRAFT LOFT
        </h1>

        <p className="font-outfit text-sm md:text-base text-slate-300 max-w-lg mt-3 leading-relaxed">
          Each loft is a possibility from the multiverse. Personalize private dimensions with custom
          environmental physics—ascend as a celestial god or explore forgotten ruins as a lone traveler.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5 mt-8 w-full justify-center">
          <button
            onClick={handleStart}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold text-sm tracking-wide shadow-[0_0_25px_rgba(99,102,241,0.5)] transition hover:scale-105 active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Enter the Multiverse</span>
          </button>

          <button
            onClick={onOpenControls}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>Controls & Codex</span>
          </button>

          <button
            onClick={onOpenAbout}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-indigo-500/40 text-indigo-200 hover:text-white font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Info className="w-4 h-4 text-indigo-400" />
            <span>About</span>
          </button>
        </div>

        {/* Feature Pills */}
        <div className="flex items-center gap-4 mt-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Infinite Tool Crafting</span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Offline Idle Synthesizers</span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            <span>Live Multiverse Sync</span>
          </span>
        </div>
      </div>

      {/* Flat Control-Hint Line + HUNRUTECH Tag */}
      <div className="z-10 text-center space-y-1.5">
        <p className="text-xs text-slate-400 font-mono-num tracking-wide">
          <span className="text-cyan-400">WASD</span> Move · <span className="text-cyan-400">Space</span> Jump · <span className="text-cyan-400">Right-Drag</span> Orbit Camera · <span className="text-cyan-400">Left-Click</span> Mine / Place · <span className="text-cyan-400">Q / E</span> Rotate Block
        </p>
        <p className="text-[11px] text-indigo-300/80 tracking-wide">
          made with curiosity at HUNRUTECH
        </p>
      </div>
    </div>
  );
};
