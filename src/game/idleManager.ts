import {
  CraftableItemDef,
  DimensionConfig,
  IdleHarvestStats,
  PlayerResources,
  ToolCore,
  ToolHandle,
  ToolRune,
  CraftedTool,
} from '../types/game';
import { getEffectiveBuildingCatalog } from './customRegistry';

export const INITIAL_RESOURCES: PlayerResources = {
  celestialEssence: 25,
  aetherCrystals: 15,
  runicStone: 30,
  aetherWood: 20,
  pyriteOre: 5,
  voidShards: 2,
  blueprintInk: 5,
};

export const TOOL_CORES: ToolCore[] = [
  {
    id: 'core_prism',
    name: 'Celestial Prism Core',
    type: 'core',
    rarity: 'common',
    desc: 'Crystalline resonator that fractures matter effortlessly.',
    color: '#06b6d4',
    bonusMiningSpeed: 1.4,
    bonusReach: 2,
    element: 'prism',
    cost: { aetherCrystals: 6, celestialEssence: 4 },
  },
  {
    id: 'core_graviton',
    name: 'Graviton Singularity Core',
    type: 'core',
    rarity: 'rare',
    desc: 'Bends local spacetime to disintegrate dense minerals.',
    color: '#a855f7',
    bonusMiningSpeed: 2.2,
    bonusReach: 4,
    element: 'void',
    cost: { voidShards: 5, celestialEssence: 12 },
  },
  {
    id: 'core_pyro',
    name: 'Pyroclastic Magma Core',
    type: 'core',
    rarity: 'rare',
    desc: 'Forged in volcanic depths, melts bedrock with intense heat.',
    color: '#f97316',
    bonusMiningSpeed: 2.8,
    bonusReach: 1.5,
    element: 'pyro',
    cost: { pyriteOre: 8, runicStone: 15 },
  },
  {
    id: 'core_terra',
    name: 'Terra Harmonic Core',
    type: 'core',
    rarity: 'celestial',
    desc: 'Ancient earth relic tuned to planetary ley lines.',
    color: '#10b981',
    bonusMiningSpeed: 3.5,
    bonusReach: 5,
    element: 'terra',
    cost: { celestialEssence: 20, aetherCrystals: 15, aetherWood: 25 },
  },
  {
    id: 'core_aether_storm',
    name: 'Tempest Storm Core',
    type: 'core',
    rarity: 'celestial',
    desc: 'Channels chained lightning arcs across crystalline deposits.',
    color: '#22d3ee',
    bonusMiningSpeed: 3.1,
    bonusReach: 4.5,
    element: 'prism',
    cost: { aetherCrystals: 14, voidShards: 3, celestialEssence: 18 },
  },
  {
    id: 'core_astral_nova',
    name: 'Astral Supernova Core',
    type: 'core',
    rarity: 'cosmic',
    desc: 'White-hot miniature star granting supreme mining force and reach.',
    color: '#fbbf24',
    bonusMiningSpeed: 4.2,
    bonusReach: 6,
    element: 'pyro',
    cost: { pyriteOre: 16, voidShards: 6, celestialEssence: 30 },
  },
];

export const TOOL_HANDLES: ToolHandle[] = [
  {
    id: 'handle_wood',
    name: 'Aetherwood Haft',
    type: 'handle',
    rarity: 'common',
    desc: 'Lightweight celestial wood offering rapid swing velocity.',
    color: '#78350f',
    efficiencyMultiplier: 1.25,
    durabilityStyle: 'light',
    cost: { aetherWood: 8 },
  },
  {
    id: 'handle_obsidian',
    name: 'Forged Obsidian Shaft',
    type: 'handle',
    rarity: 'rare',
    desc: 'Indestructible volcanic glass with vibration damping.',
    color: '#334155',
    efficiencyMultiplier: 1.6,
    durabilityStyle: 'balanced',
    cost: { runicStone: 12, pyriteOre: 4 },
  },
  {
    id: 'handle_chrono',
    name: 'Chrono-Steel Frame',
    type: 'handle',
    rarity: 'celestial',
    desc: 'Temporal alloy that amplifies idle resonance by +40%.',
    color: '#38bdf8',
    efficiencyMultiplier: 2.2,
    durabilityStyle: 'heavy',
    cost: { celestialEssence: 15, aetherCrystals: 10 },
  },
  {
    id: 'handle_void_lattice',
    name: 'Void-Weave Lattice',
    type: 'handle',
    rarity: 'cosmic',
    desc: 'Featherweight dark-matter frame engineered for hyper-fast swings.',
    color: '#c084fc',
    efficiencyMultiplier: 2.6,
    durabilityStyle: 'light',
    cost: { voidShards: 5, aetherWood: 18, blueprintInk: 3 },
  },
  {
    id: 'handle_star_forged',
    name: 'Star-Forged Bastion Haft',
    type: 'handle',
    rarity: 'celestial',
    desc: 'Heavy ceremonial chassis built to shatter planetary bedrock.',
    color: '#f59e0b',
    efficiencyMultiplier: 2.9,
    durabilityStyle: 'heavy',
    cost: { runicStone: 25, pyriteOre: 12, aetherCrystals: 10 },
  },
];

export const TOOL_RUNES: ToolRune[] = [
  {
    id: 'rune_multistrike',
    name: 'Rune of Multi-Resonance',
    type: 'rune',
    rarity: 'rare',
    desc: 'Unleashes sonic mining waves affecting surrounding nodes.',
    color: '#38bdf8',
    specialPerk: 'multistrike',
    perkDescription: 'Pulses energy in a 4m radius per strike.',
    cost: { celestialEssence: 8, aetherCrystals: 5 },
  },
  {
    id: 'rune_gravity',
    name: 'Rune of Feathered Graviton',
    type: 'rune',
    rarity: 'common',
    desc: 'Reduces wielder weight by 40%, enhancing jump altitude.',
    color: '#a855f7',
    specialPerk: 'gravityLightness',
    perkDescription: '+40% jump boost & glide slowdown.',
    cost: { voidShards: 2, celestialEssence: 5 },
  },
  {
    id: 'rune_magnet',
    name: 'Rune of Matter Attraction',
    type: 'rune',
    rarity: 'rare',
    desc: 'Draws harvested essence and items directly to your soul.',
    color: '#10b981',
    specialPerk: 'matterMagnet',
    perkDescription: 'Doubles item collection range.',
    cost: { aetherCrystals: 6, runicStone: 10 },
  },
  {
    id: 'rune_idle',
    name: 'Rune of Eternal Loom',
    type: 'rune',
    rarity: 'cosmic',
    desc: 'Overclocks all dimensional extractors and turbines by +50%.',
    color: '#f59e0b',
    specialPerk: 'doubleIdle',
    perkDescription: '+50% Idle extractor generation speed.',
    cost: { celestialEssence: 25, voidShards: 6 },
  },
  {
    id: 'rune_chrono_harvest',
    name: 'Rune of Temporal Yield',
    type: 'rune',
    rarity: 'cosmic',
    desc: 'Harmonizes tool strikes with Loft extractors for sustained idle surge.',
    color: '#ec4899',
    specialPerk: 'doubleIdle',
    perkDescription: '+50% Idle extractor generation speed.',
    cost: { voidShards: 4, pyriteOre: 8, celestialEssence: 22 },
  },
  {
    id: 'rune_sky_weaver',
    name: 'Rune of Aetherial Surge',
    type: 'rune',
    rarity: 'celestial',
    desc: 'Infuses kinetic boots with buoyant sky-island currents.',
    color: '#6366f1',
    specialPerk: 'gravityLightness',
    perkDescription: '+40% jump boost & agile sky-island traversal.',
    cost: { aetherCrystals: 10, aetherWood: 14, blueprintInk: 2 },
  },
];

export const CRAFTABLE_ITEMS: CraftableItemDef[] = [
  {
    id: 'item_aether_tonic',
    name: 'Aetherial Surge Tonic',
    category: 'consumable',
    rarity: 'rare',
    description: 'Infuses your traveler with +80% movement sprint speed for 30 seconds.',
    accentColor: '#10b981',
    cost: { aetherWood: 10, celestialEssence: 8 },
    speedSurgeSeconds: 30,
  },
  {
    id: 'item_ink_vial',
    name: 'Luminescent Blueprint Ink Vial',
    category: 'transmutation',
    rarity: 'rare',
    description: 'Distills essence & crystal shards into +6 Blueprint Ink for structure deployments.',
    accentColor: '#818cf8',
    cost: { celestialEssence: 14, aetherCrystals: 6 },
    rewards: { blueprintInk: 6 },
  },
  {
    id: 'item_starlight_pack',
    name: 'Condensed Starlight Satchel',
    category: 'transmutation',
    rarity: 'celestial',
    description: 'Compresses raw timber & stone into +12 Aether Crystals and +5 Pyrite Ore.',
    accentColor: '#06b6d4',
    cost: { runicStone: 16, aetherWood: 14 },
    rewards: { aetherCrystals: 12, pyriteOre: 5 },
  },
  {
    id: 'item_void_catalyst',
    name: 'Void Prism Catalyst',
    category: 'transmutation',
    rarity: 'cosmic',
    description: 'Fuses high-density essence & crystal lattices into +4 rare Void Shards.',
    accentColor: '#c084fc',
    cost: { aetherCrystals: 18, celestialEssence: 22 },
    rewards: { voidShards: 4 },
  },
  {
    id: 'item_builder_kit',
    name: "Architect's Supply Crate",
    category: 'consumable',
    rarity: 'common',
    description: 'Synthesizes +24 Runic Stone and +24 Aether Wood for rapid base expansion.',
    accentColor: '#f59e0b',
    cost: { celestialEssence: 12 },
    rewards: { runicStone: 24, aetherWood: 24 },
  },
  {
    id: 'item_void_resonator_blueprint',
    name: 'Void Resonator Core Module',
    category: 'gadget',
    rarity: 'cosmic',
    description: 'Pre-assembles a Void Shard Resonator ready to place in your current Loft.',
    accentColor: '#a855f7',
    cost: { runicStone: 14, aetherCrystals: 10, pyriteOre: 6 },
    unlockStructureId: 'void_resonator',
  },
  {
    id: 'item_molecular_synthesizer',
    name: 'Molecular Synthesizer Station',
    category: 'gadget',
    rarity: 'celestial',
    description: 'Builds a Molecular Synthesizer capable of converting 100 common units into 10 rare units.',
    accentColor: '#14b8a6',
    cost: { runicStone: 18, aetherWood: 14, aetherCrystals: 6 },
    unlockStructureId: 'molecular_synthesizer',
  },
  {
    id: 'item_cosmic_transmuter',
    name: 'Cosmic Transmuter',
    category: 'gadget',
    rarity: 'cosmic',
    description: 'High-variance relic cycling 5 of a rare resource into 1 random other rare resource (+jackpot variance).',
    accentColor: '#e879f9',
    cost: { aetherCrystals: 10, pyriteOre: 6, celestialEssence: 15 },
    unlockStructureId: 'cosmic_transmuter',
  },
];

export const DEFAULT_LOFTS: DimensionConfig[] = [
  {
    id: 'loft_prime',
    seed: 7041,
    name: 'Prime Aetheria',
    tagline: 'The harmonic origin dimension with fertile prism forests and ancient monoliths.',
    role: 'traveler',
    gravity: -9.8,
    jumpForce: 13,
    playerSpeed: 10,
    daySpeed: 0.8,
    skyTheme: 'aurora',
    weather: 'calm',
    timeOfDay: 0.15,
    biomes: ['meadow', 'crystalCrater', 'ancientRuins'],
    structures: [
      {
        id: 'init_ext_1',
        typeId: 'essence_extractor',
        x: 4,
        y: 2,
        z: -4,
        rotationY: 0,
        placedAt: Date.now(),
      },
      {
        id: 'init_kiosk_1',
        typeId: 'trade_kiosk',
        x: -6,
        y: 2,
        z: -5,
        rotationY: 0.45,
        placedAt: Date.now(),
      },
    ],
  },
  {
    id: 'loft_ruins_zero_g',
    seed: 4209,
    name: 'The Low-G Celestial Ruins',
    tagline: 'Forgotten temples floating in ethereal low gravity. Leap between the stars.',
    role: 'traveler',
    gravity: -3.2,
    jumpForce: 16,
    playerSpeed: 11,
    daySpeed: 0.5,
    skyTheme: 'nebula',
    weather: 'crystalRain',
    timeOfDay: 0.7,
    biomes: ['ancientRuins', 'skyIslands', 'crystalCrater'],
    structures: [
      {
        id: 'init_beacon',
        typeId: 'multiverse_beacon',
        x: 0,
        y: 4,
        z: -6,
        rotationY: 0,
        placedAt: Date.now(),
      },
    ],
  },
  {
    id: 'loft_vulcan',
    seed: 1083,
    name: 'Crucible of Vulcan',
    tagline: 'High-density volcanic rift rich with molten pyrite and dark matter basalt.',
    role: 'traveler',
    gravity: -16.5,
    jumpForce: 11,
    playerSpeed: 9,
    daySpeed: 1.2,
    skyTheme: 'solar',
    weather: 'solarWind',
    timeOfDay: 0.45,
    biomes: ['volcano', 'crystalCrater'],
    structures: [
      {
        id: 'init_forge',
        typeId: 'solar_forge',
        x: -5,
        y: 3,
        z: 3,
        rotationY: 0.4,
        placedAt: Date.now(),
      },
    ],
  },
  {
    id: 'loft_gods_sandbox',
    seed: 7777,
    name: "Architect's God Dimension",
    tagline: 'Infinite creative freedom, zero limits, celestial flight, and instant synthesis.',
    role: 'god',
    gravity: -6.0,
    jumpForce: 18,
    playerSpeed: 14,
    daySpeed: 0.2,
    skyTheme: 'twilight',
    weather: 'calm',
    timeOfDay: 0.0,
    biomes: ['meadow', 'skyIslands', 'crystalCrater', 'ancientRuins', 'volcano'],
    structures: [],
  },
];

export class IdleManager {
  public static calculateIdleRates(
    dimension: DimensionConfig,
    equippedTool: CraftedTool | null,
    questMultiplier: number = 1.0,
    timeWarpMultiplier: number = 1.0,
    essenceMultiplier: number = 1.0,
    structureIntegrity?: Record<string, number>
  ) {
    if (timeWarpMultiplier === 0) {
      return {
        rates: {
          celestialEssence: 0,
          runicStone: 0,
          aetherWood: 0,
          pyriteOre: 0,
          voidShards: 0,
          aetherCrystals: 0,
          blueprintInk: 0,
        } as Partial<PlayerResources>,
        extractorCount: dimension.structures.filter((s) => {
          const def = getEffectiveBuildingCatalog().find((b) => b.id === s.typeId);
          return Boolean(def?.idleYield);
        }).length,
      };
    }

    const safeQuestMult = questMultiplier > 0 ? questMultiplier : 1.0;
    const safeTimeMult = timeWarpMultiplier > 0 ? timeWarpMultiplier : 1.0;
    const safeEssenceMult = essenceMultiplier > 0 ? essenceMultiplier : 1.0;
    const rates: Partial<PlayerResources> = {
      celestialEssence: 0.1 * safeQuestMult * safeTimeMult * safeEssenceMult, // natural passive aura
      runicStone: 0,
      aetherWood: 0,
      pyriteOre: 0,
      voidShards: 0,
      aetherCrystals: 0,
      blueprintInk: 0,
    };

    let beaconMultiplier = 1.0;
    let extractorCount = 0;

    const catalog = getEffectiveBuildingCatalog();

    // Check for beacon spire (must not be overloaded/offline at 0 integrity)
    dimension.structures.forEach((st) => {
      const integrity = structureIntegrity?.[st.id] ?? 100;
      if (integrity > 0 && st.typeId === 'multiverse_beacon') {
        beaconMultiplier += 0.25 * (st.level || 1);
      }
    });

    if (equippedTool?.perk === 'doubleIdle') {
      beaconMultiplier += 0.5;
    }

    const totalMultiplier = beaconMultiplier * safeQuestMult * safeTimeMult;

    dimension.structures.forEach((st) => {
      const integrity = structureIntegrity?.[st.id] ?? 100;
      const def = catalog.find((b) => b.id === st.typeId);
      if (def?.idleYield && integrity > 0) {
        extractorCount++;
        const levelMult = 1 + ((st.level || 1) - 1) * 0.75;
        const res = def.idleYield.resource;
        const streakBonus = res === 'celestialEssence' ? safeEssenceMult : 1.0;
        rates[res] =
          (rates[res] || 0) + def.idleYield.ratePerSec * levelMult * totalMultiplier * streakBonus;
      }
    });

    return { rates, extractorCount };
  }

  public static checkOfflineProgression(
    dimension: DimensionConfig,
    equippedTool: CraftedTool | null
  ): IdleHarvestStats | null {
    const lastActiveKey = `craftloft_last_active_${dimension.id}`;
    const rawTime = localStorage.getItem(lastActiveKey);
    const now = Date.now();

    // Update active key
    localStorage.setItem(lastActiveKey, String(now));

    if (!rawTime) return null;

    const lastTime = parseInt(rawTime, 10);
    const diffSeconds = Math.floor((now - lastTime) / 1000);

    // Only reward if away for at least 15 seconds
    if (diffSeconds < 15) return null;

    // Cap at 24 hours (86400 seconds)
    const cappedSeconds = Math.min(diffSeconds, 86400);
    const { rates, extractorCount } = this.calculateIdleRates(dimension, equippedTool);

    const harvested: Partial<PlayerResources> = {};
    for (const [key, rate] of Object.entries(rates)) {
      if (rate && rate > 0) {
        harvested[key as keyof PlayerResources] = Math.floor(rate * cappedSeconds);
      }
    }

    return {
      secondsOffline: diffSeconds,
      harvested,
      essencePerSec: rates.celestialEssence || 0.1,
      totalExtractorsCount: extractorCount,
    };
  }

  public static forgeTool(core: ToolCore, handle: ToolHandle, rune: ToolRune): CraftedTool {
    const power = Math.round(15 * core.bonusMiningSpeed * handle.efficiencyMultiplier);
    const reach = Math.round((5 + core.bonusReach) * 10) / 10;
    const speed = Math.round((1.0 + (handle.durabilityStyle === 'light' ? 0.35 : 0.1)) * 10) / 10;

    // Generate bespoke celestial tool name
    const adjectives = {
      prism: 'Prismatic',
      void: 'Cosmic Void',
      pyro: 'Infernal Sun',
      terra: 'Earthshaper',
    };

    const nouns = {
      light: 'Scythe',
      balanced: 'Mattock',
      heavy: 'War-Pick',
    };

    const name = `${adjectives[core.element]} ${nouns[handle.durabilityStyle]} of ${rune.name.replace('Rune of ', '')}`;

    return {
      id: `tool_${Date.now()}`,
      name,
      coreId: core.id,
      handleId: handle.id,
      runeId: rune.id,
      miningPower: power,
      reachDistance: reach,
      swingSpeed: speed,
      craftedAt: Date.now(),
      element: core.element,
      perk: rune.specialPerk,
      perkDesc: rune.perkDescription,
    };
  }
}
