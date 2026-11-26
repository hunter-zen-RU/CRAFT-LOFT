import { DailyStreakState, DailyStreakTier } from '../types/game';

const STORAGE_KEY = 'craftloft_daily_streak_v1';

export const DAILY_STREAK_TIERS: DailyStreakTier[] = [
  { day: 1, essenceMultiplier: 1.15, bonusEssence: 15, bonusVoidShards: 0, title: 'Spark of Curiosity' },
  { day: 2, essenceMultiplier: 1.3, bonusEssence: 25, bonusVoidShards: 0, title: 'Astral Momentum' },
  { day: 3, essenceMultiplier: 1.5, bonusEssence: 40, bonusVoidShards: 1, title: 'Harmonic Resonance' },
  { day: 4, essenceMultiplier: 1.75, bonusEssence: 60, bonusVoidShards: 1, title: 'Nebula Conduit' },
  { day: 5, essenceMultiplier: 2.0, bonusEssence: 85, bonusVoidShards: 2, title: 'Starlight Ascendant' },
  { day: 6, essenceMultiplier: 2.25, bonusEssence: 115, bonusVoidShards: 2, title: 'Prism Sovereign' },
  { day: 7, essenceMultiplier: 2.5, bonusEssence: 150, bonusVoidShards: 4, title: 'Eternal Multiverse Keep' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now: Date = new Date()): string {
  const prev = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getLocalDateKey(prev);
}

export function getTierForStreakDay(streakDays: number): DailyStreakTier {
  if (streakDays <= 0) return DAILY_STREAK_TIERS[0];
  const idx = Math.min(streakDays - 1, DAILY_STREAK_TIERS.length - 1);
  return DAILY_STREAK_TIERS[idx];
}

export function getActiveEssenceMultiplier(state: DailyStreakState): number {
  if (state.streakDays <= 0) return 1.0;
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  // Keep multiplier active if checked in today or continuing from yesterday
  if (state.lastClaimDate === today || state.lastClaimDate === yesterday) {
    return state.essenceMultiplier;
  }
  return 1.0;
}

export function canClaimDailyCheckIn(state: DailyStreakState): boolean {
  const today = getLocalDateKey();
  return state.lastClaimDate !== today;
}

export function getNextStreakDayPreview(state: DailyStreakState): number {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  if (state.lastClaimDate === today) return Math.max(1, state.streakDays);
  if (state.lastClaimDate === yesterday) return state.streakDays + 1;
  return 1;
}

export function loadDailyStreakState(): DailyStreakState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyStreakState;
      if (parsed && typeof parsed.streakDays === 'number') {
        return {
          streakDays: parsed.streakDays,
          bestStreak: parsed.bestStreak || parsed.streakDays,
          lastClaimDate: parsed.lastClaimDate || null,
          totalCheckIns: parsed.totalCheckIns || parsed.streakDays,
          essenceMultiplier: parsed.essenceMultiplier || 1.0,
        };
      }
    }
  } catch {
    // Fallback to initial state
  }

  return {
    streakDays: 0,
    bestStreak: 0,
    lastClaimDate: null,
    totalCheckIns: 0,
    essenceMultiplier: 1.0,
  };
}

export function saveDailyStreakState(state: DailyStreakState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function claimDailyStreakCheckIn(state: DailyStreakState): {
  nextState: DailyStreakState;
  claimedTier: DailyStreakTier | null;
} {
  const today = getLocalDateKey();
  if (state.lastClaimDate === today) {
    return { nextState: state, claimedTier: null };
  }

  const yesterday = getYesterdayDateKey();
  const nextStreak = state.lastClaimDate === yesterday ? state.streakDays + 1 : 1;
  const tier = getTierForStreakDay(nextStreak);

  const nextState: DailyStreakState = {
    streakDays: nextStreak,
    bestStreak: Math.max(state.bestStreak || 0, nextStreak),
    lastClaimDate: today,
    totalCheckIns: (state.totalCheckIns || 0) + 1,
    essenceMultiplier: tier.essenceMultiplier,
  };

  saveDailyStreakState(nextState);
  return { nextState, claimedTier: tier };
}
