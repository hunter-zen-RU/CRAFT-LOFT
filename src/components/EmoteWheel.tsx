import React, { useEffect } from 'react';
import {
  Hand,
  Music,
  ArrowUpRight,
  Sparkles,
  Orbit,
  Shield,
  X,
} from 'lucide-react';
import { EmoteId } from '../types/game';
import { EMOTE_CATALOG } from '../game/emotes';

interface EmoteWheelProps {
  onSelectEmote: (emote: EmoteId) => void;
  onClose: () => void;
}

const EMOTE_ICON: Record<EmoteId, React.ReactNode> = {
  wave: <Hand className="w-5 h-5" />,
  dance: <Music className="w-5 h-5" />,
  point: <ArrowUpRight className="w-5 h-5" />,
  cheer: <Sparkles className="w-5 h-5" />,
  meditate: <Orbit className="w-5 h-5" />,
  salute: <Shield className="w-5 h-5" />,
};

export const EmoteWheel: React.FC<EmoteWheelProps> = ({
  onSelectEmote,
  onClose,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyG') {
        e.preventDefault();
        onClose();
        return;
      }
      const match = EMOTE_CATALOG.find((em) => e.key === em.hotkey);
      if (match) {
        e.preventDefault();
        onSelectEmote(match.id);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onSelectEmote, onClose]);

  const radius = 136;

  return (
    <div
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[360px] h-[360px] flex items-center justify-center"
      >
        {/* Outer Guide Ring */}
        <div
          className="absolute rounded-full border border-slate-700/70 bg-slate-950/55 pointer-events-none"
          style={{ width: 320, height: 320 }}
        />

        {/* Center Hub */}
        <div className="relative z-10 w-32 h-32 rounded-full bg-slate-900/95 border border-slate-700 shadow-2xl flex flex-col items-center justify-center text-center p-3">
          <span className="font-cinzel text-xs font-bold text-white tracking-wide">
            Emote Wheel
          </span>
          <span className="text-[11px] text-slate-400 mt-1">
            Click or Press 1–6
          </span>
          <button
            onClick={onClose}
            className="mt-2 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Close Emote Wheel (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Radial Emote Nodes */}
        {EMOTE_CATALOG.map((emote, idx) => {
          const angleRad = ((idx * 60 - 90) * Math.PI) / 180;
          const x = Math.cos(angleRad) * radius;
          const y = Math.sin(angleRad) * radius;

          return (
            <button
              key={emote.id}
              onClick={() => {
                onSelectEmote(emote.id);
                onClose();
              }}
              title={emote.description}
              style={{
                transform: `translate(${x}px, ${y}px)`,
              }}
              className="absolute z-20 w-24 h-24 rounded-2xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 shadow-xl flex flex-col items-center justify-center gap-1 text-white transition-colors cursor-pointer group"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/10"
                style={{
                  backgroundColor: `${emote.accentColor}22`,
                  color: emote.accentColor,
                }}
              >
                {EMOTE_ICON[emote.id]}
              </div>
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                {emote.label}
              </span>
              <span className="text-[10px] font-mono-num text-slate-400">
                [{emote.hotkey}]
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
