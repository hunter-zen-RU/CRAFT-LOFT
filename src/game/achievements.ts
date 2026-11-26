import {
  AchievementDef,
  AchievementProgressState,
  AchievementStats,
  DimensionConfig,
  PlayerResources,
} from '../types/game';
import { INITIAL_RESOURCES } from './idleManager';

const STORAGE_KEY = 'craftloft_achievements_v1';

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  // Resource Milestones
  {
    id: 'res_essence_50',
    title: 'Essence Spark',
    description: 'Accumulate 50 Celestial Essence in your dimensional reserves.',
    category: 'resources',
    tier: 'bronze',
    badgeShape: 'orb',
    accentColor: '#38bdf8',
    targetValue: 50,
    unitLabel: 'Essence',
    rewardEssence: 10,
  },
  {
    id: 'res_essence_250',
    title: 'Astral Conduit',
    description: 'Reach a peak reserve of 250 Celestial Essence.',
    category: 'resources',
    tier: 'silver',
    badgeShape: 'orb',
    accentColor: '#06b6d4',
    targetValue: 250,
    unitLabel: 'Essence',
    rewardEssence: 35,
  },
  {
    id: 'res_essence_1000',
    title: 'Singularity Reservoir',
    description: 'Channel 1,000 Celestial Essence across your multiverse journey.',
    category: 'resources',
    tier: 'gold',
    badgeShape: 'nebula',
    accentColor: '#a855f7',
    targetValue: 1000,
    unitLabel: 'Essence',
    rewardEssence: 100,
  },
  {
    id: 'res_crystals_50',
    title: 'Prism Seeker',
    description: 'Harvest and hold 50 Aether Crystals.',
    category: 'resources',
    tier: 'bronze',
    badgeShape: 'prism',
    accentColor: '#3b82f6',
    targetValue: 50,
    unitLabel: 'Crystals',
    rewardEssence: 15,
  },
  {
    id: 'res_stone_100',
    title: 'Runic Quarryman',
    description: 'Accumulate 100 Runic Stone for grand architecture.',
    category: 'resources',
    tier: 'silver',
    badgeShape: 'spire',
    accentColor: '#94a3b8',
    targetValue: 100,
    unitLabel: 'Stone',
    rewardEssence: 20,
  },
  {
    id: 'res_wood_100',
    title: 'Grove Steward',
    description: 'Gather 100 Aether Wood from prism canopies.',
    category: 'resources',
    tier: 'silver',
    badgeShape: 'prism',
    accentColor: '#10b981',
    targetValue: 100,
    unitLabel: 'Wood',
    rewardEssence: 20,
  },
  {
    id: 'res_pyrite_50',
    title: 'Crucible Alchemist',
    description: 'Refine 50 Pyrite Ore from volcanic vents or forges.',
    category: 'resources',
    tier: 'gold',
    badgeShape: 'anvil',
    accentColor: '#f97316',
    targetValue: 50,
    unitLabel: 'Pyrite',
    rewardEssence: 45,
  },
  {
    id: 'res_hoard_600',
    title: 'Multiverse Hoarder',
    description: 'Hold 600 combined resources simultaneously.',
    category: 'resources',
    tier: 'cosmic',
    badgeShape: 'crown',
    accentColor: '#f59e0b',
    targetValue: 600,
    unitLabel: 'Total Units',
    rewardEssence: 120,
  },

  // Dimension Modifications & Exploration
  {
    id: 'dim_gravity_shift',
    title: 'Lawbreaker',
    description: 'Alter the planetary gravity constant inside a Loft.',
    category: 'dimensions',
    tier: 'bronze',
    badgeShape: 'nebula',
    accentColor: '#38bdf8',
    targetValue: 1,
    unitLabel: 'Shift',
    rewardEssence: 15,
  },
  {
    id: 'dim_sky_painter',
    title: 'Celestial Painter',
    description: 'Transform a dimension skybox theme or atmospheric weather.',
    category: 'dimensions',
    tier: 'bronze',
    badgeShape: 'orb',
    accentColor: '#818cf8',
    targetValue: 1,
    unitLabel: 'Shift',
    rewardEssence: 15,
  },
  {
    id: 'dim_custom_weaver',
    title: 'World Weaver',
    description: 'Synthesize a brand-new procedural Custom Loft dimension.',
    category: 'dimensions',
    tier: 'silver',
    badgeShape: 'nebula',
    accentColor: '#f59e0b',
    targetValue: 1,
    unitLabel: 'Loft',
    rewardEssence: 40,
  },
  {
    id: 'dim_multiverse_hopper',
    title: 'Dimension Hopper',
    description: 'Explore at least 3 distinct Lofts across the multiverse.',
    category: 'dimensions',
    tier: 'gold',
    badgeShape: 'spire',
    accentColor: '#06b6d4',
    targetValue: 3,
    unitLabel: 'Lofts',
    rewardEssence: 60,
  },
  {
    id: 'dim_god_ascension',
    title: 'Cosmic Deity',
    description: 'Ascend to God Mode in any dimension to unlock celestial flight.',
    category: 'dimensions',
    tier: 'gold',
    badgeShape: 'crown',
    accentColor: '#facc15',
    targetValue: 1,
    unitLabel: 'Ascension',
    rewardEssence: 75,
  },
  {
    id: 'dim_physics_sculptor',
    title: 'Reality Sculptor',
    description: 'Apply 5 environmental physics or atmosphere modifications.',
    category: 'dimensions',
    tier: 'cosmic',
    badgeShape: 'crown',
    accentColor: '#c084fc',
    targetValue: 5,
    unitLabel: 'Edits',
    rewardEssence: 110,
  },

  // Building & Crafting
  {
    id: 'bld_first_extractor',
    title: 'Perpetual Motion',
    description: 'Deploy an automated Extractor, Turbine, or Forge.',
    category: 'building',
    tier: 'bronze',
    badgeShape: 'spire',
    accentColor: '#10b981',
    targetValue: 1,
    unitLabel: 'Extractor',
    rewardEssence: 20,
  },
  {
    id: 'bld_architect_10',
    title: 'Skyline Architect',
    description: 'Construct 10 structures across your dimensions.',
    category: 'building',
    tier: 'silver',
    badgeShape: 'spire',
    accentColor: '#38bdf8',
    targetValue: 10,
    unitLabel: 'Structures',
    rewardEssence: 50,
  },
  {
    id: 'crf_first_tool',
    title: 'Cosmic Smith',
    description: 'Forge a custom multi-part tool in the Infinite Tool Forge.',
    category: 'crafting',
    tier: 'gold',
    badgeShape: 'anvil',
    accentColor: '#a855f7',
    targetValue: 1,
    unitLabel: 'Tool',
    rewardEssence: 50,
  },
  {
    id: 'trd_kiosk',
    title: 'Multiverse Emporium',
    description: 'Construct a Dimension Trade Kiosk to unlock local barter bonuses.',
    category: 'building',
    tier: 'silver',
    badgeShape: 'spire',
    accentColor: '#f59e0b',
    targetValue: 1,
    unitLabel: 'Kiosk',
    rewardEssence: 30,
  },
  {
    id: 'trd_merchant',
    title: 'Cosmic Barterer',
    description: 'Complete 3 exchanges through the Dimension Trade system.',
    category: 'resources',
    tier: 'gold',
    badgeShape: 'prism',
    accentColor: '#fbbf24',
    targetValue: 3,
    unitLabel: 'Trades',
    rewardEssence: 55,
  },
  {
    id: 'tw_chronomancer',
    title: 'Chronos Architect',
    description: 'Craft and activate a Time-Warp Artifact in your Loft.',
    category: 'crafting',
    tier: 'cosmic',
    badgeShape: 'nebula',
    accentColor: '#38bdf8',
    targetValue: 1,
    unitLabel: 'Artifact',
    rewardEssence: 80,
  },
  {
    id: 'crf_items_5',
    title: 'Master Artificer',
    description: 'Craft 5 custom tools, relics, or gadgets in the Forge.',
    category: 'crafting',
    tier: 'gold',
    badgeShape: 'anvil',
    accentColor: '#10b981',
    targetValue: 5,
    unitLabel: 'Items',
    rewardEssence: 65,
  },
  {
    id: 'rift_gambler',
    title: 'Void Gambler',
    description: 'Stabilize a Void Rift mini-game to unleash 3x idle generation.',
    category: 'dimensions',
    tier: 'cosmic',
    badgeShape: 'nebula',
    accentColor: '#a855f7',
    targetValue: 1,
    unitLabel: 'Rift',
    rewardEssence: 70,
  },
  {
    id: 'synth_alchemist',
    title: 'Molecular Alchemist',
    description: 'Convert 100 common materials into 10 rare resources using a Molecular Synthesizer.',
    category: 'crafting',
    tier: 'silver',
    badgeShape: 'prism',
    accentColor: '#14b8a6',
    targetValue: 1,
    unitLabel: 'Synthesis',
    rewardEssence: 45,
  },
  {
    id: 'echo_medium',
    title: 'Spectral Medium',
    description: 'Absorb a transient Dimension Echo to trigger a Haunted generation bonus.',
    category: 'dimensions',
    tier: 'gold',
    badgeShape: 'nebula',
    accentColor: '#2dd4bf',
    targetValue: 1,
    unitLabel: 'Echo',
    rewardEssence: 60,
  },
  {
    id: 'cosmic_gambler',
    title: 'Cosmic Gambler',
    description: 'Cycle 5 rare resources through a Cosmic Transmuter.',
    category: 'crafting',
    tier: 'cosmic',
    badgeShape: 'orb',
    accentColor: '#e879f9',
    targetValue: 1,
    unitLabel: 'Cycle',
    rewardEssence: 65,
  },
  {
    id: 'storm_defender',
    title: 'Storm Sentinel',
    description: 'Shield or repair structures during a Global Aether Storm.',
    category: 'building',
    tier: 'gold',
    badgeShape: 'spire',
    accentColor: '#38bdf8',
    targetValue: 1,
    unitLabel: 'Defense',
    rewardEssence: 55,
  },
  {
    id: 'streak_keeper',
    title: 'Solar Devotee',
    description: 'Claim a Daily Login Streak check-in to amplify Celestial Essence.',
    category: 'resources',
    tier: 'silver',
    badgeShape: 'crown',
    accentColor: '#fbbf24',
    targetValue: 1,
    unitLabel: 'Day',
    rewardEssence: 40,
  },
];

export function createInitialAchievementState(
  initialDimension: DimensionConfig,
  initialResources: PlayerResources
): AchievementProgressState {
  return {
    unlockedAt: {},
    stats: {
      peakResources: { ...initialResources },
      dimensionsVisited: [initialDimension.id],
      customDimensionsCreated: initialDimension.isCustom ? 1 : 0,
      physicsModificationsCount: 0,
      gravityModified: false,
      atmosphereModified: false,
      godAscensionsCount: initialDimension.role === 'god' ? 1 : 0,
      toolsForgedCount: 0,
      structuresBuiltCount: 0,
      extractorsBuiltCount: 0,
      tradesCompletedCount: 0,
      tradeKiosksBuiltCount: 0,
      timeWarpsCraftedCount: 0,
      itemsCraftedCount: 0,
      voidRiftsClearedCount: 0,
      molecularSynthesesCount: 0,
      echoesAbsorbedCount: 0,
      cosmicTransmutationsCount: 0,
      stormsDefendedCount: 0,
      dailyStreakBest: 0,
    },
  };
}

export function loadAchievementState(
  initialDimension: DimensionConfig,
  initialResources: PlayerResources
): AchievementProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AchievementProgressState;
      if (parsed && parsed.stats && parsed.unlockedAt) {
        return {
          unlockedAt: parsed.unlockedAt,
          stats: {
            ...createInitialAchievementState(initialDimension, initialResources).stats,
            ...parsed.stats,
            peakResources: {
              ...INITIAL_RESOURCES,
              ...parsed.stats.peakResources,
            },
          },
        };
      }
    }
  } catch {
    // Fallback to clean state
  }
  return createInitialAchievementState(initialDimension, initialResources);
}

export function saveAchievementState(state: AchievementProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function syncPeakResources(
  stats: AchievementStats,
  resources: PlayerResources
): AchievementStats {
  const peak = stats.peakResources;
  let changed = false;
  const nextPeak: PlayerResources = { ...peak };

  (Object.keys(resources) as (keyof PlayerResources)[]).forEach((key) => {
    const val = Number(resources[key] || 0);
    const prevPeak = Number(nextPeak[key] || 0);
    if (Number.isFinite(val) && val > (Number.isFinite(prevPeak) ? prevPeak : 0)) {
      nextPeak[key] = val;
      changed = true;
    }
  });

  if (!changed) return stats;
  return {
    ...stats,
    peakResources: nextPeak,
  };
}

export function getAchievementCurrentValue(
  def: AchievementDef,
  stats: AchievementStats,
  resources: PlayerResources
): number {
  const totalCurrentResources =
    resources.celestialEssence +
    resources.aetherCrystals +
    resources.runicStone +
    resources.aetherWood +
    resources.pyriteOre +
    resources.voidShards;

  switch (def.id) {
    case 'res_essence_50':
    case 'res_essence_250':
    case 'res_essence_1000':
      return Math.max(resources.celestialEssence, stats.peakResources.celestialEssence);
    case 'res_crystals_50':
      return Math.max(resources.aetherCrystals, stats.peakResources.aetherCrystals);
    case 'res_stone_100':
      return Math.max(resources.runicStone, stats.peakResources.runicStone);
    case 'res_wood_100':
      return Math.max(resources.aetherWood, stats.peakResources.aetherWood);
    case 'res_pyrite_50':
      return Math.max(resources.pyriteOre, stats.peakResources.pyriteOre);
    case 'res_hoard_600':
      return totalCurrentResources;
    case 'dim_gravity_shift':
      return stats.gravityModified ? 1 : 0;
    case 'dim_sky_painter':
      return stats.atmosphereModified ? 1 : 0;
    case 'dim_custom_weaver':
      return stats.customDimensionsCreated;
    case 'dim_multiverse_hopper':
      return stats.dimensionsVisited.length;
    case 'dim_god_ascension':
      return stats.godAscensionsCount;
    case 'dim_physics_sculptor':
      return stats.physicsModificationsCount;
    case 'bld_first_extractor':
      return stats.extractorsBuiltCount;
    case 'bld_architect_10':
      return stats.structuresBuiltCount;
    case 'crf_first_tool':
      return stats.toolsForgedCount;
    case 'trd_kiosk':
      return stats.tradeKiosksBuiltCount || 0;
    case 'trd_merchant':
      return stats.tradesCompletedCount || 0;
    case 'tw_chronomancer':
      return stats.timeWarpsCraftedCount || 0;
    case 'crf_items_5':
      return (stats.toolsForgedCount || 0) + (stats.itemsCraftedCount || 0);
    case 'rift_gambler':
      return stats.voidRiftsClearedCount || 0;
    case 'synth_alchemist':
      return stats.molecularSynthesesCount || 0;
    case 'echo_medium':
      return stats.echoesAbsorbedCount || 0;
    case 'cosmic_gambler':
      return stats.cosmicTransmutationsCount || 0;
    case 'storm_defender':
      return stats.stormsDefendedCount || 0;
    case 'streak_keeper':
      return stats.dailyStreakBest || 0;
    default:
      return 0;
  }
}

export function evaluateAchievements(
  state: AchievementProgressState,
  resources: PlayerResources
): {
  nextState: AchievementProgressState;
  newlyUnlocked: AchievementDef[];
} {
  const updatedStats = syncPeakResources(state.stats, resources);
  const nextUnlockedAt = { ...state.unlockedAt };
  const newlyUnlocked: AchievementDef[] = [];
  const now = Date.now();

  for (const def of ACHIEVEMENT_CATALOG) {
    if (nextUnlockedAt[def.id]) continue;
    const current = getAchievementCurrentValue(def, updatedStats, resources);
    if (current >= def.targetValue) {
      nextUnlockedAt[def.id] = now;
      newlyUnlocked.push(def);
    }
  }

  const nextState: AchievementProgressState = {
    unlockedAt: nextUnlockedAt,
    stats: updatedStats,
  };

  return { nextState, newlyUnlocked };
}
