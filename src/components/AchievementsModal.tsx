import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import {
  AchievementCategory,
  AchievementProgressState,
  PlayerResources,
} from '../types/game';
import {
  ACHIEVEMENT_CATALOG,
  getAchievementCurrentValue,
} from '../game/achievements';
import { AchievementBadge } from './AchievementBadge';

interface AchievementsModalProps {
  achievementState: AchievementProgressState;
  resources: PlayerResources;
  onClose: () => void;
}

const TIER_STYLES: Record<string, string> = {
  bronze: 'bg-amber-950/70 text-amber-300 border-amber-700/60',
  silver: 'bg-slate-800 text-slate-200 border-slate-600',
  gold: 'bg-yellow-950/70 text-yellow-300 border-yellow-600/60',
  cosmic: 'bg-purple-950/70 text-purple-300 border-purple-500/60',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievementState,
  resources,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | AchievementCategory>('all');

  const unlockedCount = Object.keys(achievementState.unlockedAt).length;
  const totalCount = ACHIEVEMENT_CATALOG.length;
  const completionPct = Math.round((unlockedCount / totalCount) * 100);

  const filtered =
    filter === 'all'
      ? ACHIEVEMENT_CATALOG
      : ACHIEVEMENT_CATALOG.filter((a) => a.category === filter);

  // Sort unlocked first, then by progress ratio descending
  const sorted = [...filtered].sort((a, b) => {
    const aUnlocked = Boolean(achievementState.unlockedAt[a.id]);
    const bUnlocked = Boolean(achievementState.unlockedAt[b.id]);
    if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
    const aPct =
      getAchievementCurrentValue(a, achievementState.stats, resources) / a.targetValue;
    const bPct =
      getAchievementCurrentValue(b, achievementState.stats, resources) / b.targetValue;
    return bPct - aPct;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Multiverse Achievements & Badges
              </h2>
              <p className="text-xs text-slate-400">
                Earn unique dimensional crests for resource milestones, physics sculpting, and architecture.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center gap-2">
              <span className="text-slate-400">Progress:</span>
              <span className="font-mono-num font-bold text-amber-300">
                {unlockedCount}/{totalCount}
              </span>
              <span className="text-cyan-400 font-mono-num">({completionPct}%)</span>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Badges' },
                { id: 'resources', label: 'Resource Milestones' },
                { id: 'dimensions', label: 'Dimension Physics & Lofts' },
                { id: 'building', label: 'Architecture' },
                { id: 'crafting', label: 'Tool Forge' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  filter === tab.id
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-44 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {sorted.map((ach) => {
            const unlockedTimestamp = achievementState.unlockedAt[ach.id];
            const unlocked = Boolean(unlockedTimestamp);
            const currentVal = Math.min(
              ach.targetValue,
              Math.floor(
                getAchievementCurrentValue(ach, achievementState.stats, resources)
              )
            );
            const pct = Math.min(100, Math.round((currentVal / ach.targetValue) * 100));

            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border flex items-center gap-3.5 transition ${
                  unlocked
                    ? 'bg-slate-800/75 border-amber-500/40 shadow-md'
                    : 'bg-slate-950/80 border-slate-800/80'
                }`}
              >
                <AchievementBadge
                  shape={ach.badgeShape}
                  tier={ach.tier}
                  accentColor={ach.accentColor}
                  unlocked={unlocked}
                  size={54}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3
                        className={`text-sm font-bold truncate ${
                          unlocked ? 'text-white' : 'text-slate-300'
                        }`}
                      >
                        {ach.title}
                      </h3>
                      <span
                        className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded border ${
                          TIER_STYLES[ach.tier]
                        }`}
                      >
                        {ach.tier}
                      </span>
                    </div>

                    {unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                    {ach.description}
                  </p>

                  {/* Progress / Reward Row */}
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${unlocked ? 100 : pct}%`,
                          backgroundColor: unlocked ? '#10b981' : ach.accentColor,
                        }}
                      />
                    </div>

                    <span className="text-[11px] font-mono-num text-slate-300 shrink-0">
                      {unlocked ? ach.targetValue : currentVal}/{ach.targetValue}{' '}
                      {ach.unitLabel}
                    </span>

                    <span className="text-[10px] font-mono-num text-cyan-300 flex items-center gap-0.5 shrink-0">
                      <Sparkles className="w-3 h-3" />+{ach.rewardEssence}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
