import React, { useEffect, useState } from 'react';
import {
  X,
  Target,
  Check,
  Sparkles,
  Zap,
  RefreshCw,
  Clock,
} from 'lucide-react';
import {
  DailyQuestState,
  DimensionConfig,
  PlayerResources,
} from '../types/game';

interface DailyQuestModalProps {
  dimension: DimensionConfig;
  questState: DailyQuestState;
  resources: PlayerResources;
  onClaimQuest: (questId: string) => void;
  onRefreshQuests: () => void;
  onClose: () => void;
}

const REFRESH_COST_ESSENCE = 15;

export const DailyQuestModal: React.FC<DailyQuestModalProps> = ({
  dimension,
  questState,
  resources,
  onClaimQuest,
  onRefreshQuests,
  onClose,
}) => {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeMult =
    questState.activeMultiplier && questState.activeMultiplier.expiresAt > now
      ? questState.activeMultiplier
      : null;

  const remainingSeconds = activeMult
    ? Math.max(0, Math.floor((activeMult.expiresAt - now) / 1000))
    : 0;
  const remMin = Math.floor(remainingSeconds / 60);
  const remSec = String(remainingSeconds % 60).padStart(2, '0');

  const canRefresh = resources.celestialEssence >= REFRESH_COST_ESSENCE;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Daily Loft Quests
              </h2>
              <p className="text-xs text-slate-400">
                {questState.dateKey} · {dimension.name} · Completed Total:{' '}
                <span className="font-mono-num text-slate-200">
                  {questState.completedTotalCount}
                </span>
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

        {/* Active Multiplier Banner */}
        <div
          className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
            activeMult
              ? 'bg-emerald-950/40 border-emerald-500/50'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <Zap
              className={`w-5 h-5 ${
                activeMult ? 'text-emerald-400' : 'text-slate-500'
              }`}
            />
            <div>
              <div className="text-xs font-bold text-white">
                {activeMult
                  ? `${activeMult.label} (${activeMult.factor}x Active)`
                  : 'No Resource Multiplier Active'}
              </div>
              <div className="text-[11px] text-slate-400">
                {activeMult
                  ? 'All manual harvests and idle synthesizers are currently multiplied.'
                  : 'Complete multiplier quests below to boost all yields in your loft.'}
              </div>
            </div>
          </div>

          {activeMult && (
            <div className="flex items-center gap-1.5 text-xs font-mono-num font-semibold text-emerald-300 shrink-0">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {remMin}:{remSec}
              </span>
            </div>
          )}
        </div>

        {/* Quest Cards List */}
        <div className="flex flex-col gap-3 overflow-y-auto pr-1">
          {questState.quests.map((quest) => {
            const pct = Math.min(
              100,
              Math.round((quest.progress / quest.targetCount) * 100)
            );
            return (
              <div
                key={quest.id}
                className={`p-4 rounded-xl border flex flex-col gap-3 transition ${
                  quest.claimed
                    ? 'bg-slate-950/70 border-slate-800 opacity-75'
                    : quest.completed
                    ? 'bg-amber-950/25 border-amber-500/60'
                    : 'bg-slate-800/65 border-slate-700/80'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-cinzel text-sm font-bold text-white">
                        {quest.title}
                      </span>
                      <span className="text-[11px] text-slate-400">·</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          quest.rewardType === 'multiplier'
                            ? 'text-emerald-300'
                            : 'text-purple-300'
                        }`}
                      >
                        {quest.rewardLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{quest.description}</p>
                  </div>

                  {quest.claimed ? (
                    <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold flex items-center gap-1.5 shrink-0">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Claimed</span>
                    </span>
                  ) : quest.completed ? (
                    <button
                      onClick={() => onClaimQuest(quest.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 shadow transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Claim Reward</span>
                    </button>
                  ) : (
                    <span className="text-xs font-mono-num font-semibold text-slate-300 shrink-0">
                      {quest.progress} / {quest.targetCount}
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      quest.completed ? 'bg-amber-400' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <span className="text-[11px] text-slate-400">
            Tasks regenerate automatically every day for your current loft.
          </span>
          <button
            onClick={onRefreshQuests}
            disabled={!canRefresh}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shrink-0 ${
              canRefresh
                ? 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white cursor-pointer'
                : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
            <span>New Tasks ({REFRESH_COST_ESSENCE} Essence)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
