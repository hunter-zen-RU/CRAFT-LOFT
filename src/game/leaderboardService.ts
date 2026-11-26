import {
  LeaderboardEntry,
  LeaderboardSortKey,
  PlayerResources,
  PlayerRole,
} from '../types/game';

const PLAYER_NAME_STORAGE_KEY = 'craftloft_traveler_name_v1';

export function getSavedTravelerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim();
  } catch {
    // Fallback
  }
  return 'Aether Architect';
}

export function saveTravelerName(name: string): string {
  const clean = name.trim().slice(0, 24) || 'Aether Architect';
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, clean);
  } catch {
    // Ignore storage errors
  }
  return clean;
}

const MOCK_MULTIVERSE_COMPETITORS: Omit<LeaderboardEntry, 'rank'>[] = [
  {
    id: 'lb_lyra',
    playerName: 'Lyra-9',
    title: 'Celestial Sovereign',
    favoriteLoft: 'Prime Aetheria',
    role: 'god',
    totalResources: 14820,
    celestialEssence: 4650,
    aetherCrystals: 3420,
    structuresBuilt: 184,
  },
  {
    id: 'lb_kael',
    playerName: 'Kaelen Vex',
    title: 'Starforge Warden',
    favoriteLoft: 'Crucible of Vulcan',
    role: 'architect',
    totalResources: 11240,
    celestialEssence: 3180,
    aetherCrystals: 2690,
    structuresBuilt: 142,
  },
  {
    id: 'lb_nova',
    playerName: 'Nova-7',
    title: 'Void Cartographer',
    favoriteLoft: 'The Low-G Celestial Ruins',
    role: 'traveler',
    totalResources: 8940,
    celestialEssence: 2910,
    aetherCrystals: 2340,
    structuresBuilt: 97,
  },
  {
    id: 'lb_solaris',
    playerName: 'Solaris Prime',
    title: 'Beacon Weaver',
    favoriteLoft: "Architect's God Dimension",
    role: 'god',
    totalResources: 6410,
    celestialEssence: 2150,
    aetherCrystals: 1490,
    structuresBuilt: 118,
  },
  {
    id: 'lb_orion',
    playerName: 'Orion Drift',
    title: 'Prism Harvester',
    favoriteLoft: 'Prime Aetheria',
    role: 'architect',
    totalResources: 4320,
    celestialEssence: 1420,
    aetherCrystals: 1180,
    structuresBuilt: 74,
  },
  {
    id: 'lb_vesper',
    playerName: 'Vespera Rune',
    title: 'Monolith Mason',
    favoriteLoft: 'The Low-G Celestial Ruins',
    role: 'traveler',
    totalResources: 2890,
    celestialEssence: 960,
    aetherCrystals: 720,
    structuresBuilt: 63,
  },
  {
    id: 'lb_zephyr',
    playerName: 'Zephyr Coil',
    title: 'Turbine Tinkerer',
    favoriteLoft: 'Prime Aetheria',
    role: 'architect',
    totalResources: 1760,
    celestialEssence: 540,
    aetherCrystals: 410,
    structuresBuilt: 41,
  },
  {
    id: 'lb_aria',
    playerName: 'Aria Flux',
    title: 'Crystal Seeker',
    favoriteLoft: 'Crucible of Vulcan',
    role: 'traveler',
    totalResources: 980,
    celestialEssence: 310,
    aetherCrystals: 255,
    structuresBuilt: 24,
  },
  {
    id: 'lb_echo',
    playerName: 'Echo-3',
    title: 'Rift Wanderer',
    favoriteLoft: 'Prime Aetheria',
    role: 'traveler',
    totalResources: 410,
    celestialEssence: 145,
    aetherCrystals: 95,
    structuresBuilt: 12,
  },
];

export function computeTotalResources(resources: PlayerResources): number {
  return Math.round(
    (resources.celestialEssence || 0) +
      (resources.aetherCrystals || 0) +
      (resources.runicStone || 0) +
      (resources.aetherWood || 0) +
      (resources.pyriteOre || 0) +
      (resources.voidShards || 0) +
      (resources.blueprintInk || 0)
  );
}

export async function fetchMultiverseLeaderboard(params: {
  currentUserName: string;
  currentDimensionName: string;
  currentRole: PlayerRole;
  resources: PlayerResources;
  structuresBuilt: number;
  sortBy: LeaderboardSortKey;
}): Promise<LeaderboardEntry[]> {
  // Subtle async delay simulating multiverse relay query
  await new Promise((resolve) => setTimeout(resolve, 140));

  const userTotal = computeTotalResources(params.resources);
  const userEntry: Omit<LeaderboardEntry, 'rank'> = {
    id: 'lb_current_player',
    playerName: params.currentUserName || 'Aether Architect',
    title:
      params.currentRole === 'god'
        ? 'Ascended Architect'
        : userTotal >= 5000
        ? 'Multiverse Luminary'
        : 'Loft Explorer',
    favoriteLoft: params.currentDimensionName,
    role: params.currentRole,
    totalResources: userTotal,
    celestialEssence: Math.round(params.resources.celestialEssence || 0),
    aetherCrystals: Math.round(params.resources.aetherCrystals || 0),
    structuresBuilt: params.structuresBuilt,
    isCurrentUser: true,
  };

  const combined = [...MOCK_MULTIVERSE_COMPETITORS, userEntry];
  combined.sort((a, b) => {
    const diff = b[params.sortBy] - a[params.sortBy];
    if (diff !== 0) return diff;
    return b.totalResources - a.totalResources;
  });

  return combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
