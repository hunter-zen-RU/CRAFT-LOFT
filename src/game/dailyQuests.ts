import {
  DailyQuestDef,
  DailyQuestState,
  DimensionConfig,
  PlayerResources,
  QuestObjectiveType,
  ResourceType,
} from '../types/game';

const STORAGE_KEY = 'craftloft_daily_quests_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface QuestTemplate {
  key: string;
  build: (dim: DimensionConfig, rng: () => number) => Omit<DailyQuestDef, 'progress' | 'completed' | 'claimed'>;
}

const RESOURCE_LABEL: Record<ResourceType, string> = {
  celestialEssence: 'Celestial Essence',
  aetherCrystals: 'Aether Crystals',
  runicStone: 'Runic Stone',
  aetherWood: 'Aether Wood',
  pyriteOre: 'Pyrite Ore',
  voidShards: 'Void Shards',
  blueprintInk: 'Blueprint Ink',
};

const QUEST_POOL: QuestTemplate[] = [
  {
    key: 'harvest_loft_mineral',
    build: (dim, rng) => {
      const candidates: ResourceType[] = ['aetherCrystals', 'runicStone', 'aetherWood', 'celestialEssence'];
      if (dim.biomes.includes('volcano')) candidates.push('pyriteOre');
      const res = candidates[Math.floor(rng() * candidates.length)];
      const target = res === 'pyriteOre' ? 16 : 24 + Math.floor(rng() * 3) * 8;
      return {
        id: `q_harvest_${res}_${Math.floor(rng() * 9999)}`,
        title: `${RESOURCE_LABEL[res]} Survey`,
        description: `Gather ${target} ${RESOURCE_LABEL[res]} inside ${dim.name}.`,
        objectiveType: 'harvest_resource',
        targetResource: res,
        targetCount: target,
        rewardType: 'multiplier',
        rewardMultiplier: {
          factor: 1.75,
          durationMinutes: 12,
          label: '1.75x Harvest & Idle Surge',
        },
        rewardLabel: '1.75x All Yield Boost (12m)',
      };
    },
  },
  {
    key: 'mine_veins',
    build: (dim, rng) => {
      const target = 2 + Math.floor(rng() * 3);
      return {
        id: `q_mine_${Math.floor(rng() * 9999)}`,
        title: 'Resonant Excavation',
        description: `Mine or dig ${target} resource veins or earth patches in ${dim.name}.`,
        objectiveType: 'mine_nodes',
        targetCount: target,
        rewardType: 'material',
        rewardMaterials: { voidShards: 4, aetherCrystals: 12 },
        rewardLabel: '+4 Void Shards · +12 Crystals',
      };
    },
  },
  {
    key: 'architect_structures',
    build: (dim, rng) => {
      const target = 2 + Math.floor(rng() * 3);
      return {
        id: `q_build_${Math.floor(rng() * 9999)}`,
        title: `${dim.name} Outpost`,
        description: `Construct ${target} structures or idle machines in your current loft.`,
        objectiveType: 'place_structures',
        targetCount: target,
        rewardType: 'multiplier',
        rewardMultiplier: {
          factor: 2.0,
          durationMinutes: 10,
          label: '2.0x Quantum Loom Boost',
        },
        rewardLabel: '2.0x All Yield Boost (10m)',
      };
    },
  },
  {
    key: 'explore_biomes',
    build: (dim, rng) => {
      const target = 1 + Math.floor(rng() * 2);
      return {
        id: `q_explore_${Math.floor(rng() * 9999)}`,
        title: 'Cartographer Expedition',
        description: `Chart ${target} biome or landmark region${target > 1 ? 's' : ''} across ${dim.name}.`,
        objectiveType: 'explore_biomes',
        targetCount: target,
        rewardType: 'material',
        rewardMaterials: { blueprintInk: 4, celestialEssence: 18 },
        rewardLabel: '+4 Blueprint Ink · +18 Essence',
      };
    },
  },
  {
    key: 'social_emote',
    build: (_dim, rng) => {
      const target = 2;
      return {
        id: `q_emote_${Math.floor(rng() * 9999)}`,
        title: 'Multiverse Camaraderie',
        description: 'Express yourself using 2 animations from the Emote Wheel (G).',
        objectiveType: 'perform_emote',
        targetCount: target,
        rewardType: 'material',
        rewardMaterials: { voidShards: 3, blueprintInk: 3 },
        rewardLabel: '+3 Void Shards · +3 Blueprint Ink',
      };
    },
  },
  {
    key: 'forge_relic',
    build: (_dim, rng) => {
      return {
        id: `q_forge_${Math.floor(rng() * 9999)}`,
        title: 'Master Artificer',
        description: 'Forge 1 custom multi-part tool at the Infinite Tool Forge.',
        objectiveType: 'craft_tool',
        targetCount: 1,
        rewardType: 'multiplier',
        rewardMultiplier: {
          factor: 2.25,
          durationMinutes: 15,
          label: '2.25x Artificer Overdrive',
        },
        rewardLabel: '2.25x All Yield Boost (15m)',
      };
    },
  },
  {
    key: 'deploy_blueprint',
    build: (dim, rng) => {
      return {
        id: `q_blueprint_${Math.floor(rng() * 9999)}`,
        title: 'Instant Projection',
        description: `Deploy 1 saved architectural Blueprint into ${dim.name}.`,
        objectiveType: 'deploy_blueprint',
        targetCount: 1,
        rewardType: 'material',
        rewardMaterials: { pyriteOre: 12, voidShards: 5 },
        rewardLabel: '+12 Pyrite Ore · +5 Void Shards',
      };
    },
  },
];

export function generateDailyQuests(
  dimension: DimensionConfig,
  dateKey: string = getTodayDateKey(),
  salt: number = 0
): DailyQuestDef[] {
  const seed = hashSeed(`${dateKey}::${dimension.id}::${dimension.seed}::${salt}`);
  const rng = mulberry32(seed);

  // Shuffle pool deterministically and pick 3 distinct quests (ensuring mix of multiplier + material)
  const indices = QUEST_POOL.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const chosen: DailyQuestDef[] = [];
  for (const idx of indices) {
    if (chosen.length >= 3) break;
    const raw = QUEST_POOL[idx].build(dimension, rng);
    chosen.push({
      ...raw,
      progress: 0,
      completed: false,
      claimed: false,
    });
  }

  return chosen;
}

export function loadDailyQuestState(dimension: DimensionConfig): DailyQuestState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyQuestState;
      if (parsed && parsed.dateKey === today && Array.isArray(parsed.quests) && parsed.quests.length > 0) {
        // Clear expired multiplier
        const activeMult =
          parsed.activeMultiplier && parsed.activeMultiplier.expiresAt > Date.now()
            ? parsed.activeMultiplier
            : null;
        return {
          ...parsed,
          activeMultiplier: activeMult,
        };
      }
    }
  } catch {
    // Regenerate on parse error
  }

  const fresh: DailyQuestState = {
    dateKey: today,
    loftId: dimension.id,
    quests: generateDailyQuests(dimension, today, 0),
    activeMultiplier: null,
    completedTotalCount: 0,
  };
  saveDailyQuestState(fresh);
  return fresh;
}

export function saveDailyQuestState(state: DailyQuestState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota issues
  }
}

export function getActiveMultiplierFactor(state: DailyQuestState, now: number = Date.now()): number {
  if (state.activeMultiplier && state.activeMultiplier.expiresAt > now) {
    return state.activeMultiplier.factor;
  }
  return 1.0;
}

export function advanceDailyQuestProgress(
  state: DailyQuestState,
  event: {
    type: QuestObjectiveType;
    resource?: ResourceType;
    amount?: number;
  }
): { nextState: DailyQuestState; newlyCompleted: DailyQuestDef[] } {
  const increment = Math.max(1, Math.floor(event.amount ?? 1));
  let changed = false;
  const newlyCompleted: DailyQuestDef[] = [];

  const updatedQuests = state.quests.map((q) => {
    if (q.completed || q.objectiveType !== event.type) return q;
    if (q.targetResource && q.targetResource !== event.resource) return q;

    const nextProgress = Math.min(q.targetCount, q.progress + increment);
    const nowDone = nextProgress >= q.targetCount;
    changed = true;

    const nextQuest: DailyQuestDef = {
      ...q,
      progress: nextProgress,
      completed: nowDone,
    };

    if (nowDone) {
      newlyCompleted.push(nextQuest);
    }

    return nextQuest;
  });

  if (!changed) {
    return { nextState: state, newlyCompleted: [] };
  }

  const nextState: DailyQuestState = {
    ...state,
    quests: updatedQuests,
  };
  saveDailyQuestState(nextState);
  return { nextState, newlyCompleted };
}

export function claimDailyQuestReward(
  state: DailyQuestState,
  questId: string
): {
  nextState: DailyQuestState;
  claimedQuest: DailyQuestDef | null;
  grantedMaterials: Partial<PlayerResources> | null;
} {
  const target = state.quests.find((q) => q.id === questId);
  if (!target || !target.completed || target.claimed) {
    return { nextState: state, claimedQuest: null, grantedMaterials: null };
  }

  const now = Date.now();
  let nextMultiplier = state.activeMultiplier && state.activeMultiplier.expiresAt > now
    ? state.activeMultiplier
    : null;

  if (target.rewardType === 'multiplier' && target.rewardMultiplier) {
    const durationMs = target.rewardMultiplier.durationMinutes * 60 * 1000;
    const baseTime = nextMultiplier ? Math.max(now, nextMultiplier.expiresAt) : now;
    const factor = nextMultiplier
      ? Math.max(nextMultiplier.factor, target.rewardMultiplier.factor)
      : target.rewardMultiplier.factor;
    nextMultiplier = {
      factor,
      label: target.rewardMultiplier.label,
      expiresAt: baseTime + durationMs,
    };
  }

  const nextState: DailyQuestState = {
    ...state,
    quests: state.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
    activeMultiplier: nextMultiplier,
    completedTotalCount: state.completedTotalCount + 1,
  };

  saveDailyQuestState(nextState);
  return {
    nextState,
    claimedQuest: target,
    grantedMaterials: target.rewardMaterials || null,
  };
}
