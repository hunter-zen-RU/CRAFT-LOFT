import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { AchievementDef } from '../types/game';
import { AchievementBadge } from './AchievementBadge';

interface AchievementToastProps {
  achievement: AchievementDef;
  onClickOpen: () => void;
  onDismiss: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({
  achievement,
  onClickOpen,
  onDismiss,
}) => {
  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
      <div className="bg-slate-900 border border-amber-400/70 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3.5 min-w-[320px] max-w-md">
        <div
          onClick={onClickOpen}
          className="flex items-center gap-3.5 flex-1 cursor-pointer"
        >
          <AchievementBadge
            shape={achievement.badgeShape}
            tier={achievement.tier}
            accentColor={achievement.accentColor}
            unlocked={true}
            size={44}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-300">
                Badge Unlocked
              </span>
              <span className="text-[10px] font-mono-num text-cyan-300 flex items-center gap-0.5">
                <Sparkles className="w-3 h-3" />+{achievement.rewardEssence} Essence
              </span>
            </div>
            <div className="font-cinzel text-sm font-bold text-white truncate">
              {achievement.title}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {achievement.description}
            </div>
          </div>
        </div>

        <button
          onClick={onDismiss}
          aria-label="Dismiss achievement notification"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
