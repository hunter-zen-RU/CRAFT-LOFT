import React from 'react';
import { Sparkles, Check, Clock, TrendingUp } from 'lucide-react';
import { IdleHarvestStats } from '../types/game';

interface OfflineWelcomeModalProps {
  stats: IdleHarvestStats;
  onClaim: () => void;
}

export const OfflineWelcomeModal: React.FC<OfflineWelcomeModalProps> = ({
  stats,
  onClaim,
}) => {
  const minutes = Math.floor(stats.secondsOffline / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;

  const timeString =
    hours > 0 ? `${hours}h ${remainingMins}m` : `${Math.max(1, minutes)} minutes`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-cyan-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-5 text-white animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-950 border border-cyan-500/60 flex items-center justify-center text-cyan-400">
            <Sparkles className="w-6 h-6 animate-none" />
          </div>
          <div>
            <span className="text-[11px] text-cyan-300 uppercase font-semibold tracking-wider">
              Multiverse Resonance
            </span>
            <h2 className="font-cinzel text-lg font-bold text-white">
              While You Were Away
            </h2>
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Dimension Time Elapsed</span>
            </div>
            <span className="font-mono-num font-semibold text-white">{timeString}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Active Extractors & Turbines</span>
            </div>
            <span className="font-mono-num font-semibold text-emerald-400">
              {stats.totalExtractorsCount} Active
            </span>
          </div>

          {/* Harvested Items */}
          <div className="flex flex-col gap-1.5 pt-1">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Idle Yield Condensed:
            </span>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {Object.entries(stats.harvested).map(([key, val]) => (
                <div
                  key={key}
                  className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between"
                >
                  <span className="text-xs text-slate-300 capitalize">
                    {key.replace('celestial', '').replace('aether', '')}
                  </span>
                  <span className="text-xs font-mono-num font-bold text-cyan-300">
                    +{val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={onClaim}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition"
        >
          <Check className="w-4 h-4" />
          <span>Claim Celestial Harvest</span>
        </button>
      </div>
    </div>
  );
};
