import React from 'react';
import { Flame, Sparkles, CheckCircle2, CalendarCheck, X } from 'lucide-react';
import { DailyStreakState } from '../types/game';
import {
  DAILY_STREAK_TIERS,
  canClaimDailyCheckIn,
  getActiveEssenceMultiplier,
  getNextStreakDayPreview,
} from '../game/dailyStreak';

interface DailyStreakModalProps {
  streakState: DailyStreakState;
  onClaimCheckIn: () => void;
  onClose: () => void;
}

export const DailyStreakModal: React.FC<DailyStreakModalProps> = ({
  streakState,
  onClaimCheckIn,
  onClose,
}) => {
  const claimable = canClaimDailyCheckIn(streakState);
  const activeMult = getActiveEssenceMultiplier(streakState);
  const nextDayPreview = getNextStreakDayPreview(streakState);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-950/60 via-slate-900 to-cyan-950/50 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
              <Flame className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white">
                Daily Login Streak
              </h2>
              <p className="text-xs text-amber-200/80">
                Consecutive daily check-ins amplify your Celestial Essence generation across all Lofts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Current Streak
              </div>
              <div className="text-xl font-bold font-mono-num text-amber-300 mt-1">
                {streakState.streakDays} {streakState.streakDays === 1 ? 'Day' : 'Days'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-cyan-500/30">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Essence Multiplier
              </div>
              <div className="text-xl font-bold font-mono-num text-cyan-300 mt-1">
                {activeMult.toFixed(2)}x
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Best Streak
              </div>
              <div className="text-xl font-bold font-mono-num text-emerald-300 mt-1">
                {streakState.bestStreak} {streakState.bestStreak === 1 ? 'Day' : 'Days'}
              </div>
            </div>
          </div>

          {/* 7-Day Escalating Ladder */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                7-Day Celestial Essence Resonance Ladder
              </span>
              <span className="text-[11px] text-slate-400 font-mono-num">
                Total Check-Ins: {streakState.totalCheckIns}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DAILY_STREAK_TIERS.map((tier) => {
                const isCompleted =
                  streakState.streakDays >= tier.day &&
                  (!claimable || nextDayPreview > tier.day);
                const isNext = claimable && Math.min(nextDayPreview, 7) === tier.day;

                return (
                  <div
                    key={tier.day}
                    className={`p-3 rounded-xl border transition flex flex-col justify-between ${
                      isNext
                        ? 'bg-amber-500/15 border-amber-400 shadow-lg'
                        : isCompleted
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-slate-800/50 border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Day {tier.day}{tier.day === 7 ? '+' : ''}
                      </span>
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>

                    <div className="text-xs font-semibold text-white truncate" title={tier.title}>
                      {tier.title}
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-700/60 space-y-0.5 text-[11px] font-mono-num">
                      <div className="text-cyan-300 font-bold">
                        {tier.essenceMultiplier.toFixed(2)}x Essence
                      </div>
                      <div className="text-amber-300">
                        +{tier.bonusEssence} Essence
                        {tier.bonusVoidShards > 0 ? ` · +${tier.bonusVoidShards} Void` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              {claimable ? (
                <span>
                  Day <strong className="text-amber-300 font-mono-num">{nextDayPreview}</strong>{' '}
                  check-in is ready! Claim to lock in your Celestial Essence multiplier for today.
                </span>
              ) : (
                <span className="text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Today&apos;s check-in claimed! Return tomorrow to advance to Day{' '}
                    {streakState.streakDays + 1}.
                  </span>
                </span>
              )}
            </div>

            {claimable ? (
              <button
                onClick={onClaimCheckIn}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Claim Day {nextDayPreview} Bonus</span>
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold text-xs transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                Continue Exploring
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
