import { BiomeId, PlayerResources, ResourceType, TradeRouteDef } from '../types/game';

export const RESOURCE_META: Record<
  ResourceType,
  { label: string; rarityWeight: number; color: string }
> = {
  aetherWood: { label: 'Aether Wood', rarityWeight: 1.0, color: '#fbbf24' },
  runicStone: { label: 'Runic Stone', rarityWeight: 1.0, color: '#94a3b8' },
  celestialEssence: { label: 'Celestial Essence', rarityWeight: 1.8, color: '#38bdf8' },
  aetherCrystals: { label: 'Aether Crystals', rarityWeight: 2.2, color: '#06b6d4' },
  pyriteOre: { label: 'Pyrite Ore', rarityWeight: 2.6, color: '#f97316' },
  blueprintInk: { label: 'Blueprint Ink', rarityWeight: 3.2, color: '#818cf8' },
  voidShards: { label: 'Void Shards', rarityWeight: 5.2, color: '#c084fc' },
};

export const TRADE_ROUTES: TradeRouteDef[] = [
  {
    id: 'route_meadow_essence',
    name: 'Harmonic Grove Conduit',
    originBiome: 'meadow',
    fromResource: 'aetherWood',
    fromAmount: 10,
    toResource: 'celestialEssence',
    baseToAmount: 6,
    description: 'Condenses surplus Aether Wood timber into pure Celestial Essence.',
  },
  {
    id: 'route_crater_crystals',
    name: 'Prismatic Crater Exchange',
    originBiome: 'crystalCrater',
    fromResource: 'runicStone',
    fromAmount: 12,
    toResource: 'aetherCrystals',
    baseToAmount: 5,
    description: 'Refines carved Runic Stone into refracted Aether Crystals.',
  },
  {
    id: 'route_volcano_pyrite',
    name: 'Vulcan Smelter Caravan',
    originBiome: 'volcano',
    fromResource: 'aetherWood',
    fromAmount: 14,
    toResource: 'pyriteOre',
    baseToAmount: 5,
    description: 'Trades dense celestial timber to volcanic smelters for molten Pyrite Ore.',
  },
  {
    id: 'route_ruins_ink',
    name: 'Ancient Archive Scribe',
    originBiome: 'ancientRuins',
    fromResource: 'aetherCrystals',
    fromAmount: 8,
    toResource: 'blueprintInk',
    baseToAmount: 3,
    description: 'Distills Aether Crystals into luminous Blueprint Ink for deployments.',
  },
  {
    id: 'route_sky_void',
    name: 'Astral Spire Void Broker',
    originBiome: 'skyIslands',
    fromResource: 'pyriteOre',
    fromAmount: 10,
    toResource: 'voidShards',
    baseToAmount: 2,
    description: 'Exchanges refined Pyrite Ore with sky island brokers for rare Void Shards.',
  },
  {
    id: 'route_stone_void',
    name: 'Deep Rift Transmutation',
    originBiome: 'ancientRuins',
    fromResource: 'celestialEssence',
    fromAmount: 20,
    toResource: 'voidShards',
    baseToAmount: 3,
    description: 'Compresses concentrated Essence reserves into stable Void Shards.',
  },
];

export interface TradeScalingInfo {
  discoveredCount: number;
  biomeMultiplier: number;
  kioskMultiplier: number;
  totalMultiplier: number;
  hasKiosk: boolean;
  kioskMaxLevel: number;
}

export function computeTradeScaling(
  unlockedBiomes: BiomeId[],
  hasKiosk: boolean,
  kioskMaxLevel: number = 1
): TradeScalingInfo {
  const discoveredCount = Math.max(1, unlockedBiomes.length);
  const biomeMultiplier = 1 + (discoveredCount - 1) * 0.25; // 1.0x -> 2.0x across 5 biomes
  const kioskMultiplier = hasKiosk ? 1.2 + Math.max(0, kioskMaxLevel - 1) * 0.15 : 1.0;
  const totalMultiplier = Math.round(biomeMultiplier * kioskMultiplier * 100) / 100;

  return {
    discoveredCount,
    biomeMultiplier,
    kioskMultiplier,
    totalMultiplier,
    hasKiosk,
    kioskMaxLevel,
  };
}

export function calculateRouteOutput(
  baseAmount: number,
  batchCount: number,
  totalMultiplier: number
): number {
  return Math.max(1, Math.round(baseAmount * batchCount * totalMultiplier));
}

export function calculateCustomBarterOutput(
  fromResource: ResourceType,
  toResource: ResourceType,
  fromAmount: number,
  totalMultiplier: number
): number {
  if (fromResource === toResource || fromAmount <= 0) return 0;
  const fromWeight = RESOURCE_META[fromResource].rarityWeight;
  const toWeight = RESOURCE_META[toResource].rarityWeight;
  const raw = (fromAmount * fromWeight * 0.85 * totalMultiplier) / toWeight;
  return Math.max(0, Math.floor(raw));
}

export function canAffordTrade(
  resources: PlayerResources,
  fromResource: ResourceType,
  amount: number
): boolean {
  return (resources[fromResource] || 0) >= amount && amount > 0;
}
