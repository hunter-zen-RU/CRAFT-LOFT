export type ResourceType =
  | 'celestialEssence'
  | 'aetherCrystals'
  | 'runicStone'
  | 'aetherWood'
  | 'pyriteOre'
  | 'voidShards'
  | 'blueprintInk';

export interface PlayerResources {
  celestialEssence: number;
  aetherCrystals: number;
  runicStone: number;
  aetherWood: number;
  pyriteOre: number;
  voidShards: number;
  blueprintInk: number;
}

export type BlockCategory = 'block' | 'utility' | 'extractor' | 'deco';

export interface BuildingBlockDef {
  id: string;
  name: string;
  category: BlockCategory;
  cost: Partial<PlayerResources>;
  description: string;
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  idleYield?: {
    resource: ResourceType;
    ratePerSec: number;
  };
  specialType?:
    | 'normal'
    | 'jumpPad'
    | 'speedGate'
    | 'beacon'
    | 'light'
    | 'extractor'
    | 'tradeKiosk'
    | 'molecularSynthesizer'
    | 'cosmicTransmuter';
  shape?: 'box' | 'pillar' | 'crystal' | 'orb' | 'pad' | 'extractor';
}

export interface PlacedStructure {
  id: string;
  typeId: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  color?: string;
  level?: number;
  placedAt: number;
}

export interface ToolPart {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'celestial' | 'cosmic';
  desc: string;
  color: string;
  cost: Partial<PlayerResources>;
}

export interface ToolCore extends ToolPart {
  type: 'core';
  bonusMiningSpeed: number;
  bonusReach: number;
  element: 'prism' | 'void' | 'terra' | 'pyro';
}

export interface ToolHandle extends ToolPart {
  type: 'handle';
  efficiencyMultiplier: number;
  durabilityStyle: 'light' | 'balanced' | 'heavy';
}

export interface ToolRune extends ToolPart {
  type: 'rune';
  specialPerk: 'multistrike' | 'gravityLightness' | 'matterMagnet' | 'doubleIdle';
  perkDescription: string;
}

export interface CraftedTool {
  id: string;
  name: string;
  coreId: string;
  handleId: string;
  runeId: string;
  miningPower: number;
  reachDistance: number;
  swingSpeed: number;
  craftedAt: number;
  element: 'prism' | 'void' | 'terra' | 'pyro';
  perk: string;
  perkDesc: string;
}

export type SkyTheme = 'aurora' | 'nebula' | 'solar' | 'void' | 'twilight';
export type WeatherType = 'calm' | 'crystalRain' | 'solarWind' | 'aetherStorm';
export type PlayerRole = 'traveler' | 'architect' | 'god';

export interface SkyboxCustomConfig {
  zenithColor: string;
  horizonColor: string;
  nebulaTint: string;
  starDensity: number; // 0.2 to 2.0
}

export interface TerrainCustomConfig {
  terrainAmplitude: number; // 0.3 to 2.2
  terrainScale: number; // 0.5 to 2.0
  floatingIslandCount: number; // 0 to 6
  resourceDensity: number; // 0.5 to 2.0
  primaryGroundColor?: string;
  secondaryGroundColor?: string;
}

export interface DimensionConfig {
  id: string;
  seed: number;
  name: string;
  tagline: string;
  role: PlayerRole;
  gravity: number; // e.g. -9.8 (normal), -3.0 (low g), -22.0 (heavy)
  jumpForce: number;
  playerSpeed: number;
  daySpeed: number; // 1 = 60s cycle, 0 = freeze, 3 = fast
  skyTheme: SkyTheme;
  weather: WeatherType;
  timeOfDay: number; // 0 to 1 (0 = noon, 0.5 = sunset, 0.75 = midnight)
  biomes: ('meadow' | 'crystalCrater' | 'ancientRuins' | 'volcano' | 'skyIslands')[];
  structures: PlacedStructure[];
  skyboxConfig?: SkyboxCustomConfig;
  terrainConfig?: TerrainCustomConfig;
  isCustom?: boolean;
}

export interface MultiverseMessage {
  id: string;
  dimensionId: string;
  authorName: string;
  authorRole: string;
  x: number;
  y: number;
  z: number;
  text: string;
  upvotes: number;
  timestamp: number;
}

export interface SimulatedTraveler {
  id: string;
  name: string;
  title: string;
  originLoft: string;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetZ: number;
  color: string;
  action: 'mining' | 'inspecting' | 'wandering' | 'meditating';
  actionTimer: number;
}

export interface IdleHarvestStats {
  secondsOffline: number;
  harvested: Partial<PlayerResources>;
  essencePerSec: number;
  totalExtractorsCount: number;
}

export interface ResourceNode {
  id: string;
  type: ResourceType;
  x: number;
  y: number;
  z: number;
  maxHealth: number;
  currentHealth: number;
  respawnTime: number;
  scale: number;
}

export type AchievementCategory = 'resources' | 'dimensions' | 'building' | 'crafting';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'cosmic';
export type AchievementBadgeShape = 'prism' | 'orb' | 'crown' | 'anvil' | 'nebula' | 'spire';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  badgeShape: AchievementBadgeShape;
  accentColor: string;
  targetValue: number;
  unitLabel: string;
  rewardEssence: number;
}

export interface AchievementStats {
  peakResources: PlayerResources;
  dimensionsVisited: string[];
  customDimensionsCreated: number;
  physicsModificationsCount: number;
  gravityModified: boolean;
  atmosphereModified: boolean;
  godAscensionsCount: number;
  toolsForgedCount: number;
  structuresBuiltCount: number;
  extractorsBuiltCount: number;
  tradesCompletedCount?: number;
  tradeKiosksBuiltCount?: number;
  timeWarpsCraftedCount?: number;
  itemsCraftedCount?: number;
  voidRiftsClearedCount?: number;
  molecularSynthesesCount?: number;
  echoesAbsorbedCount?: number;
  cosmicTransmutationsCount?: number;
  stormsDefendedCount?: number;
  dailyStreakBest?: number;
}

export interface AchievementProgressState {
  unlockedAt: Record<string, number>;
  stats: AchievementStats;
}

export interface ResourceHistoryPoint {
  timestamp: number;
  timeLabel: string;
  celestialEssence: number;
  aetherCrystals: number;
  runicStone: number;
  aetherWood: number;
  pyriteOre: number;
  voidShards: number;
  total: number;
}

export type BiomeId = 'meadow' | 'crystalCrater' | 'ancientRuins' | 'volcano' | 'skyIslands';

export interface BiomeCodexEntry {
  id: BiomeId;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  primaryResource: string;
  regionHint: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  biome: BiomeId;
  x: number;
  y?: number;
  z: number;
  radius: number;
  description: string;
}

export interface DiscoveredLandmarkEntry {
  landmarkId: string;
  name: string;
  biome: BiomeId;
  loftId: string;
  loftName: string;
  x: number;
  y: number;
  z: number;
  discoveredAt: number;
}

export interface LoftDiscoveryRecord {
  unlockedBiomes: BiomeId[];
  landmarkHistory: DiscoveredLandmarkEntry[];
}

export interface BlueprintBlock {
  typeId: string;
  dx: number;
  dy: number;
  dz: number;
  rotationY: number;
}

export interface BlueprintItem {
  id: string;
  name: string;
  description: string;
  inkCost: number;
  sourceLoftName: string;
  createdAt: number;
  blocks: BlueprintBlock[];
  isStarter?: boolean;
}

export type CameraViewMode = 'thirdPerson' | 'firstPerson' | 'aerialOrbit';

export interface QuickActionContext {
  screenX: number;
  screenY: number;
  targetType: 'node' | 'structure' | 'ground' | 'voidRift' | 'dimensionEcho';
  nodeType?: ResourceType;
  structureId?: string;
  structureTypeId?: string;
  structureName?: string;
  structureLevel?: number;
  structureIntegrity?: number;
  voidRiftId?: string;
  echoId?: string;
  echoLoftName?: string;
  hitPoint?: { x: number; y: number; z: number };
}

export type EmoteId = 'wave' | 'dance' | 'point' | 'cheer' | 'meditate' | 'salute';

export interface EmoteDef {
  id: EmoteId;
  label: string;
  description: string;
  hotkey: string;
  duration: number;
  accentColor: string;
}

export type QuestObjectiveType =
  | 'mine_nodes'
  | 'place_structures'
  | 'harvest_resource'
  | 'explore_biomes'
  | 'craft_tool'
  | 'perform_emote'
  | 'deploy_blueprint';

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  objectiveType: QuestObjectiveType;
  targetResource?: ResourceType;
  targetCount: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  rewardType: 'multiplier' | 'material';
  rewardMultiplier?: {
    factor: number;
    durationMinutes: number;
    label: string;
  };
  rewardMaterials?: Partial<PlayerResources>;
  rewardLabel: string;
}

export interface ActiveResourceMultiplier {
  factor: number;
  label: string;
  expiresAt: number;
}

export interface DailyQuestState {
  dateKey: string;
  loftId: string;
  quests: DailyQuestDef[];
  activeMultiplier: ActiveResourceMultiplier | null;
  completedTotalCount: number;
}

export type LeaderboardSortKey = 'totalResources' | 'celestialEssence' | 'aetherCrystals' | 'structuresBuilt';

export interface LeaderboardEntry {
  id: string;
  rank: number;
  playerName: string;
  title: string;
  favoriteLoft: string;
  role: PlayerRole;
  totalResources: number;
  celestialEssence: number;
  aetherCrystals: number;
  structuresBuilt: number;
  isCurrentUser?: boolean;
}

export interface TradeRouteDef {
  id: string;
  name: string;
  originBiome: BiomeId;
  fromResource: ResourceType;
  fromAmount: number;
  toResource: ResourceType;
  baseToAmount: number;
  description: string;
}

export type TimeWarpMode = 'normal' | 'accelerated' | 'paused';

export interface TimeWarpArtifactDef {
  id: string;
  name: string;
  tier: 'rare' | 'celestial' | 'cosmic' | 'stasis';
  mode: TimeWarpMode;
  speedMultiplier: number;
  durationSeconds: number;
  instantBurstSeconds?: number;
  description: string;
  accentColor: string;
  cost: Partial<PlayerResources>;
}

export interface TimeWarpState {
  loftId: string;
  mode: TimeWarpMode;
  speedMultiplier: number;
  activeArtifactId: string | null;
  activeArtifactName: string | null;
  expiresAt: number | null;
  remainingPausedMs: number | null;
}

export interface CraftableItemDef {
  id: string;
  name: string;
  category: 'consumable' | 'transmutation' | 'gadget';
  rarity: 'common' | 'rare' | 'celestial' | 'cosmic';
  description: string;
  accentColor: string;
  cost: Partial<PlayerResources>;
  rewards?: Partial<PlayerResources>;
  speedSurgeSeconds?: number;
  unlockStructureId?: string;
}

export interface VoidRiftBuff {
  multiplier: number;
  expiresAt: number;
}

export interface DimensionEchoLayout {
  id: string;
  sourceLoftId: string;
  sourceLoftName: string;
  blocks: BlueprintBlock[];
  expiresAt: number;
}

export interface HauntedEchoBuff {
  sourceLoftName: string;
  multiplier: number;
  expiresAt: number;
}

export type GlobalWeatherEventType = 'calm' | 'aetherStorm';

export interface GlobalWeatherEventState {
  id: string;
  type: GlobalWeatherEventType;
  name: string;
  description: string;
  startedAt: number;
  endsAt: number;
  harvestMultiplier: number;
  isActive: boolean;
}

export interface DailyStreakTier {
  day: number;
  essenceMultiplier: number;
  bonusEssence: number;
  bonusVoidShards: number;
  title: string;
}

export interface DailyStreakState {
  streakDays: number;
  bestStreak: number;
  lastClaimDate: string | null;
  totalCheckIns: number;
  essenceMultiplier: number;
}
