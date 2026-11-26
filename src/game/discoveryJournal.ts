import {
  BiomeCodexEntry,
  BiomeId,
  DimensionConfig,
  DiscoveredLandmarkEntry,
  LandmarkDef,
  LoftDiscoveryRecord,
} from '../types/game';

const STORAGE_KEY = 'craftloft_discovery_journal_v1';

export const BIOME_CODEX: BiomeCodexEntry[] = [
  {
    id: 'meadow',
    name: 'Aether Meadow',
    subtitle: 'Fertile Prism Woodlands',
    description:
      'Rolling cyan-emerald glades dotted with glowing Aetherwood groves and tranquil essence shrines.',
    accentColor: '#10b981',
    primaryResource: 'Aether Wood & Essence',
    regionHint: 'Central Basin (0, 0)',
  },
  {
    id: 'crystalCrater',
    name: 'Prismatic Crater',
    subtitle: 'Resonant Gemstone Basin',
    description:
      'An ancient impact depression shimmering with violet earth and towering crystalline spires.',
    accentColor: '#a855f7',
    primaryResource: 'Aether Crystals',
    regionHint: 'Southeast (+45, +45)',
  },
  {
    id: 'volcano',
    name: 'Obsidian Crucible',
    subtitle: 'Molten Pyrite Ridge',
    description:
      'Jagged basalt slopes forged by geothermal rifts, glowing with amber magma veins and pyrite vents.',
    accentColor: '#f97316',
    primaryResource: 'Pyrite Ore',
    regionHint: 'Southwest (-35, +30)',
  },
  {
    id: 'ancientRuins',
    name: 'Forgotten Colonnade',
    subtitle: 'Celestial Monolith Fields',
    description:
      'Weathered stone pillars crowned with levitating rune rings from a vanished architect civilization.',
    accentColor: '#38bdf8',
    primaryResource: 'Runic Stone',
    regionHint: 'Northern Expanse (0, -35)',
  },
  {
    id: 'skyIslands',
    name: 'Celestial Sky Islands',
    subtitle: 'Suspended Ruin Sanctums',
    description:
      'Levitation-locked stone plateaus drifting high above the terrain, reachable via Jump Pads or God Flight.',
    accentColor: '#facc15',
    primaryResource: 'Celestial Essence',
    regionHint: 'High Altitude (Y > 15)',
  },
];

export const LANDMARK_CATALOG: LandmarkDef[] = [
  {
    id: 'lm_origin_nexus',
    name: 'Origin Nexus Glade',
    biome: 'meadow',
    x: 0,
    y: 0,
    z: 0,
    radius: 14,
    description: 'The harmonic arrival point where multiverse travelers materialize.',
  },
  {
    id: 'lm_prism_basin',
    name: 'Prism Resonator Basin',
    biome: 'crystalCrater',
    x: 45,
    y: 0,
    z: 45,
    radius: 22,
    description: 'Deep amethyst crater echoing with crystalline harmonics.',
  },
  {
    id: 'lm_obsidian_ridge',
    name: 'Pyrite Forge Ridge',
    biome: 'volcano',
    x: -35,
    y: 2,
    z: 30,
    radius: 20,
    description: 'Smoldering volcanic ridge rich with golden pyrite ore vents.',
  },
  {
    id: 'lm_monolith_court',
    name: 'Monolith Colonnade',
    biome: 'ancientRuins',
    x: 0,
    y: 2,
    z: -35,
    radius: 22,
    description: 'Ceremonial avenue of rune-banded obelisks and floating halos.',
  },
  {
    id: 'lm_west_sanctum',
    name: 'Zephyr Sky Sanctum',
    biome: 'skyIslands',
    x: -28,
    y: 18,
    z: -25,
    radius: 16,
    description: 'Western suspended island housing a four-pillar crystal altar.',
  },
  {
    id: 'lm_east_citadel',
    name: 'Amethyst Sky Citadel',
    biome: 'skyIslands',
    x: 35,
    y: 24,
    z: -30,
    radius: 18,
    description: 'Highest drifting plateau overlooking the northern horizon.',
  },
  {
    id: 'lm_south_spire',
    name: 'Starlight Sky Spire',
    biome: 'skyIslands',
    x: 0,
    y: 22,
    z: 35,
    radius: 15,
    description: 'Southern floating ruin suspended above the twilight frontier.',
  },
];

export type DiscoveryJournalStore = Record<string, LoftDiscoveryRecord>;

export function createInitialLoftRecord(dimension: DimensionConfig): LoftDiscoveryRecord {
  const originLandmark = LANDMARK_CATALOG[0];
  return {
    unlockedBiomes: ['meadow'],
    landmarkHistory: [
      {
        landmarkId: originLandmark.id,
        name: originLandmark.name,
        biome: originLandmark.biome,
        loftId: dimension.id,
        loftName: dimension.name,
        x: originLandmark.x,
        y: originLandmark.y ?? 0,
        z: originLandmark.z,
        discoveredAt: Date.now(),
      },
    ],
  };
}

export function loadDiscoveryJournal(): DiscoveryJournalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DiscoveryJournalStore;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return {};
}

export function saveDiscoveryJournal(store: DiscoveryJournalStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function detectBiomeAtPosition(x: number, y: number, z: number): BiomeId {
  if (y > 14.5) {
    return 'skyIslands';
  }
  if (x > 20 && z > 20) {
    return 'crystalCrater';
  }
  if (x < -20 && z > 15) {
    return 'volcano';
  }
  if (z < -20) {
    return 'ancientRuins';
  }
  return 'meadow';
}

export function evaluateDiscoveryAtPosition(
  record: LoftDiscoveryRecord,
  dimension: DimensionConfig,
  x: number,
  y: number,
  z: number
): {
  nextRecord: LoftDiscoveryRecord;
  newlyDiscoveredBiome: BiomeCodexEntry | null;
  newlyDiscoveredLandmark: DiscoveredLandmarkEntry | null;
} {
  let changed = false;
  let newlyDiscoveredBiome: BiomeCodexEntry | null = null;
  let newlyDiscoveredLandmark: DiscoveredLandmarkEntry | null = null;

  const unlockedBiomes = [...record.unlockedBiomes];
  const landmarkHistory = [...record.landmarkHistory];

  // 1. Check current biome
  const currentBiome = detectBiomeAtPosition(x, y, z);
  const allowedBiomes = dimension.biomes?.length ? dimension.biomes : ['meadow'];
  const effectiveBiome: BiomeId = allowedBiomes.includes(currentBiome)
    ? currentBiome
    : currentBiome;

  if (!unlockedBiomes.includes(effectiveBiome)) {
    unlockedBiomes.push(effectiveBiome);
    newlyDiscoveredBiome = BIOME_CODEX.find((b) => b.id === effectiveBiome) || null;
    changed = true;
  }

  // 2. Check proximity to landmarks
  for (const lm of LANDMARK_CATALOG) {
    const alreadyFound = landmarkHistory.some((entry) => entry.landmarkId === lm.id);
    if (alreadyFound) continue;

    const dx = x - lm.x;
    const dz = z - lm.z;
    const horizontalDist = Math.hypot(dx, dz);
    const verticalOk = lm.biome === 'skyIslands' ? Math.abs(y - (lm.y ?? 20)) < 10 : true;

    if (horizontalDist <= lm.radius && verticalOk) {
      const entry: DiscoveredLandmarkEntry = {
        landmarkId: lm.id,
        name: lm.name,
        biome: lm.biome,
        loftId: dimension.id,
        loftName: dimension.name,
        x: Math.round(x),
        y: Math.round(y),
        z: Math.round(z),
        discoveredAt: Date.now(),
      };
      landmarkHistory.unshift(entry);
      newlyDiscoveredLandmark = entry;
      if (!unlockedBiomes.includes(lm.biome)) {
        unlockedBiomes.push(lm.biome);
      }
      changed = true;
      break;
    }
  }

  if (!changed) {
    return {
      nextRecord: record,
      newlyDiscoveredBiome: null,
      newlyDiscoveredLandmark: null,
    };
  }

  return {
    nextRecord: {
      unlockedBiomes,
      landmarkHistory,
    },
    newlyDiscoveredBiome,
    newlyDiscoveredLandmark,
  };
}
