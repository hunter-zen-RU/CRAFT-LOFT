import React, { useEffect, useState } from 'react';
import {
  Clock,
  FastForward,
  PauseCircle,
  PlayCircle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  DimensionConfig,
  PlayerResources,
  TimeWarpArtifactDef,
  TimeWarpState,
} from '../types/game';
import { RESOURCE_META } from '../game/dimensionTrade';
import { canAffordArtifact, TIME_WARP_ARTIFACTS } from '../game/timeWarp';

interface TimeWarpModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  idleRates: Partial<PlayerResources>;
  timeWarpState: TimeWarpState;
  onActivateArtifact: (artifact: TimeWarpArtifactDef) => void;
  onResumeNormalFlow: () => void;
  onClose: () => void;
}

function formatSeconds(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}

export const TimeWarpModal: React.FC<TimeWarpModalProps> = ({
  dimension,
  resources,
  idleRates,
  timeWarpState,
  onActivateArtifact,
  onResumeNormalFlow,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const remainingSec =
    timeWarpState.expiresAt && timeWarpState.expiresAt > now
      ? (timeWarpState.expiresAt - now) / 1000
      : 0;

  const isAccelerated = timeWarpState.mode === 'accelerated' && remainingSec > 0;
  const isPaused = timeWarpState.mode === 'paused';

  const currentTotalIdle =
    (idleRates.celestialEssence || 0) +
    (idleRates.aetherWood || 0) +
    (idleRates.pyriteOre || 0) +
    (idleRates.aetherCrystals || 0) +
    (idleRates.runicStone || 0) +
    (idleRates.voidShards || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-500/50 flex items-center justify-center text-purple-300 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                  Time-Warp Artifact Forge
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-purple-300 border border-slate-700">
                  {dimension.name}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Consume rare celestial materials to accelerate, burst, or freeze idle generation inside this Loft.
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

        {/* Active Temporal Flow Banner */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            {isPaused ? (
              <PauseCircle className="w-5 h-5 text-slate-400 shrink-0" />
            ) : isAccelerated ? (
              <FastForward className="w-5 h-5 text-purple-400 shrink-0" />
            ) : (
              <Clock className="w-5 h-5 text-cyan-400 shrink-0" />
            )}
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>
                  {isPaused
                    ? 'Temporal Stasis Active (0.0x Paused)'
                    : isAccelerated
                    ? `${timeWarpState.activeArtifactName || 'Time-Warp'} (${timeWarpState.speedMultiplier}x Flow)`
                    : 'Standard Temporal Flow (1.0x)'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                {isPaused
                  ? `Idle generation & atmospheric motion paused${
                      remainingSec > 0 ? ` · ${formatSeconds(remainingSec)} remaining` : ''
                    }`
                  : isAccelerated
                  ? `Accelerated idle yield: +${currentTotalIdle.toFixed(1)}/s · ${formatSeconds(
                      remainingSec
                    )} left`
                  : `Current passive idle yield: +${currentTotalIdle.toFixed(1)}/s`}
              </div>
            </div>
          </div>

          {(isPaused || isAccelerated) && (
            <button
              onClick={onResumeNormalFlow}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <PlayCircle className="w-4 h-4 text-cyan-400" />
              <span>Resume Normal Flow</span>
            </button>
          )}
        </div>

        {/* Artifact Catalog */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {TIME_WARP_ARTIFACTS.map((artifact) => {
            const affordable = canAffordArtifact(resources, artifact);
            const isCurrent =
              (isAccelerated || isPaused) && timeWarpState.activeArtifactId === artifact.id;

            return (
              <div
                key={artifact.id}
                className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: artifact.accentColor }}
                      />
                      <h3 className="font-cinzel text-sm font-bold text-white truncate">
                        {artifact.name}
                      </h3>
                    </div>

                    <span
                      className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-700 shrink-0"
                      style={{ color: artifact.accentColor }}
                    >
                      {artifact.instantBurstSeconds
                        ? `+${artifact.instantBurstSeconds}s Burst`
                        : artifact.mode === 'paused'
                        ? '0x Pause'
                        : `${artifact.speedMultiplier}x · ${artifact.durationSeconds}s`}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    {artifact.description}
                  </p>

                  {artifact.instantBurstSeconds && (
                    <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-700/50 text-[11px] text-emerald-300 font-mono-num flex items-center justify-between">
                      <span>Estimated Pulse Yield:</span>
                      <span className="font-bold">
                        +{Math.round(currentTotalIdle * artifact.instantBurstSeconds)} Resources
                      </span>
                    </div>
                  )}

                  {/* Material Costs */}
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(artifact.cost).map(([resKey, costAmt]) => {
                      if (!costAmt) return null;
                      const key = resKey as keyof PlayerResources;
                      const owned = Math.floor(resources[key] || 0);
                      const ok = owned >= costAmt;
                      const meta = RESOURCE_META[key];
                      return (
                        <span
                          key={key}
                          className={`text-[11px] font-mono-num px-2 py-0.5 rounded bg-slate-950 border ${
                            ok
                              ? 'border-slate-700 text-slate-200'
                              : 'border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {owned}/{costAmt} {meta?.label || key}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  disabled={!affordable}
                  onClick={() => onActivateArtifact(artifact)}
                  className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    affordable
                      ? 'bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-100 cursor-pointer'
                      : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {artifact.mode === 'paused' ? (
                    <PauseCircle className="w-3.5 h-3.5" />
                  ) : artifact.instantBurstSeconds ? (
                    <Sparkles className="w-3.5 h-3.5" />
                  ) : (
                    <Zap className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isCurrent
                      ? 'Extend / Reactivate Artifact'
                      : artifact.instantBurstSeconds
                      ? 'Forge & Condense Now'
                      : 'Forge & Activate'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
