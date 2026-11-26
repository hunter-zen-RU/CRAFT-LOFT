import { PlayerResources, TimeWarpArtifactDef, TimeWarpState } from '../types/game';

const STORAGE_KEY_PREFIX = 'craftloft_timewarp_v1_';

export const TIME_WARP_ARTIFACTS: TimeWarpArtifactDef[] = [
  {
    id: 'tw_surge_3x',
    name: 'Chrono-Surge Prism',
    tier: 'rare',
    mode: 'accelerated',
    speedMultiplier: 3,
    durationSeconds: 90,
    description: 'Triples all passive Extractor & Turbine generation inside this Loft for 90s.',
    accentColor: '#38bdf8',
    cost: { aetherCrystals: 8, celestialEssence: 15 },
  },
  {
    id: 'tw_solaris_6x',
    name: 'Solaris Overclock Core',
    tier: 'celestial',
    mode: 'accelerated',
    speedMultiplier: 6,
    durationSeconds: 120,
    description: 'Accelerates Loft temporal flow to 6x speed for 2 minutes.',
    accentColor: '#f59e0b',
    cost: { pyriteOre: 8, aetherCrystals: 12, celestialEssence: 25 },
  },
  {
    id: 'tw_singularity_12x',
    name: 'Singularity Time-Dilator',
    tier: 'cosmic',
    mode: 'accelerated',
    speedMultiplier: 12,
    durationSeconds: 60,
    description: 'Extreme 12x temporal dilation for explosive idle accumulation over 60s.',
    accentColor: '#c084fc',
    cost: { voidShards: 4, pyriteOre: 10, celestialEssence: 40 },
  },
  {
    id: 'tw_stasis_pause',
    name: 'Temporal Stasis Anchor',
    tier: 'stasis',
    mode: 'paused',
    speedMultiplier: 0,
    durationSeconds: 300,
    description: 'Freezes idle generation & atmospheric particles in zero-flux stasis until resumed.',
    accentColor: '#64748b',
    cost: { voidShards: 1, runicStone: 10 },
  },
  {
    id: 'tw_chrono_burst',
    name: 'Chronos Resonance Burst',
    tier: 'cosmic',
    mode: 'normal',
    speedMultiplier: 1,
    durationSeconds: 0,
    instantBurstSeconds: 60,
    description: 'Immediately condenses 60 seconds of current idle resource output in one pulse.',
    accentColor: '#10b981',
    cost: { voidShards: 2, celestialEssence: 20 },
  },
];

export function createDefaultTimeWarpState(loftId: string): TimeWarpState {
  return {
    loftId,
    mode: 'normal',
    speedMultiplier: 1,
    activeArtifactId: null,
    activeArtifactName: null,
    expiresAt: null,
    remainingPausedMs: null,
  };
}

export function loadTimeWarpState(loftId: string): TimeWarpState {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${loftId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as TimeWarpState;
      if (parsed && parsed.loftId === loftId) {
        if (parsed.expiresAt && parsed.expiresAt <= Date.now()) {
          const reset = createDefaultTimeWarpState(loftId);
          saveTimeWarpState(reset);
          return reset;
        }
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return createDefaultTimeWarpState(loftId);
}

export function saveTimeWarpState(state: TimeWarpState): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${state.loftId}`, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getEffectiveTimeWarpMultiplier(state: TimeWarpState): number {
  if (state.mode === 'paused') return 0;
  if (state.mode === 'accelerated') {
    if (state.expiresAt && state.expiresAt <= Date.now()) return 1;
    return state.speedMultiplier;
  }
  return 1;
}

export function canAffordArtifact(
  resources: PlayerResources,
  artifact: TimeWarpArtifactDef
): boolean {
  for (const [key, amount] of Object.entries(artifact.cost)) {
    if ((resources[key as keyof PlayerResources] || 0) < (amount || 0)) {
      return false;
    }
  }
  return true;
}
