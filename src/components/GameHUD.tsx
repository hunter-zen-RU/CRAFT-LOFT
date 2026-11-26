import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Gem,
  Pickaxe,
  Volume2,
  VolumeX,
  Compass,
  Radio,
  Sliders,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Hammer,
  Layers,
  Wand2,
  MessageSquare,
  Zap,
  Award,
  BookOpen,
  Droplet,
  Scroll,
  Music,
  Eye,
  X,
  Smile,
  Target,
  Trophy,
  Code2,
  Navigation,
  ArrowLeftRight,
  Clock,
  Atom,
  Dices,
  CloudLightning,
  Shield,
  Wrench,
  Flame,
  Info,
} from 'lucide-react';
import {
  ActiveResourceMultiplier,
  BiomeId,
  BlueprintItem,
  BuildingBlockDef,
  CameraViewMode,
  CraftedTool,
  DailyStreakState,
  DimensionConfig,
  GlobalWeatherEventState,
  HauntedEchoBuff,
  PlayerResources,
  ResourceHistoryPoint,
  TimeWarpState,
  VoidRiftBuff,
} from '../types/game';
import { formatRemainingSeconds } from '../game/globalWeather';
import { BiomeTrackMeta } from '../game/ambientSoundscape';
import { getEffectiveBuildingCatalog } from '../game/customRegistry';
import { BIOME_CODEX } from '../game/discoveryJournal';
import { ResourceTrendsPanel } from './ResourceTrendsPanel';

interface GameHUDProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  resourceHistory: ResourceHistoryPoint[];
  idleRates: Partial<PlayerResources>;
  equippedTool: CraftedTool | null;
  activeBlock: BuildingBlockDef | null;
  onSelectBlock: (block: BuildingBlockDef | null) => void;
  activeBlueprint: BlueprintItem | null;
  onClearBlueprint: () => void;
  onOpenBlueprints: () => void;
  cameraViewMode: CameraViewMode;
  onCycleViewMode: () => void;
  currentTrack: BiomeTrackMeta;
  onOpenEmoteWheel: () => void;
  onOpenDailyQuests: () => void;
  dailyQuestsCompletedCount: number;
  dailyQuestsTotalCount: number;
  hasClaimableQuests: boolean;
  activeMultiplier: ActiveResourceMultiplier | null;
  targetInfo: { name: string; health?: number; maxHealth?: number; canBuild?: boolean } | null;
  isMuted: boolean;
  onToggleMute: () => void;
  isOnline: boolean;
  onToggleOnline: () => void;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  onOpenAchievements: () => void;
  discoveredBiomesCount: number;
  totalBiomesCount: number;
  onOpenJournal: () => void;
  onOpenCrafting: () => void;
  onOpenLoftTerminal: () => void;
  onOpenPhysicsSettings: () => void;
  onOpenLeaderboard: () => void;
  onOpenCodeStudio: () => void;
  onOpenTrade: () => void;
  onOpenSynthesizer: () => void;
  onOpenCosmicTransmuter: () => void;
  onOpenTimeWarp: () => void;
  timeWarpState: TimeWarpState;
  voidRiftBuff: VoidRiftBuff | null;
  hauntedEchoBuff: HauntedEchoBuff | null;
  onOpenMessages: () => void;
  onOpenControls: () => void;
  onOpenAbout: () => void;
  onOpenDailyStreak: () => void;
  dailyStreakState: DailyStreakState;
  dailyStreakClaimable: boolean;
  dailyEssenceMultiplier: number;
  globalWeatherEvent: GlobalWeatherEventState;
  stormShieldActive: boolean;
  damagedStructuresCount: number;
  offlineStructuresCount: number;
  onActivateStormShield: () => void;
  onRepairAllStructures: () => void;
  onTriggerGlobalStorm: () => void;
  playerPos: { x: number; y: number; z: number };
  headingDegrees: number;
  currentBiomeId: BiomeId;
  registryVersion: number;
}

function getCardinalLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg % 360) / 45)) % 8;
  return dirs[idx];
}

export const GameHUD: React.FC<GameHUDProps> = ({
  dimension,
  resources,
  resourceHistory,
  idleRates,
  equippedTool,
  activeBlock,
  onSelectBlock,
  activeBlueprint,
  onClearBlueprint,
  onOpenBlueprints,
  cameraViewMode,
  onCycleViewMode,
  currentTrack,
  onOpenEmoteWheel,
  onOpenDailyQuests,
  dailyQuestsCompletedCount,
  dailyQuestsTotalCount,
  hasClaimableQuests,
  activeMultiplier,
  targetInfo,
  isMuted,
  onToggleMute,
  isOnline,
  onToggleOnline,
  unlockedAchievementsCount,
  totalAchievementsCount,
  onOpenAchievements,
  discoveredBiomesCount,
  totalBiomesCount,
  onOpenJournal,
  onOpenCrafting,
  onOpenLoftTerminal,
  onOpenPhysicsSettings,
  onOpenLeaderboard,
  onOpenCodeStudio,
  onOpenTrade,
  onOpenSynthesizer,
  onOpenCosmicTransmuter,
  onOpenTimeWarp,
  timeWarpState,
  voidRiftBuff,
  hauntedEchoBuff,
  onOpenMessages,
  onOpenControls,
  onOpenAbout,
  onOpenDailyStreak,
  dailyStreakState,
  dailyStreakClaimable,
  dailyEssenceMultiplier,
  globalWeatherEvent,
  stormShieldActive,
  damagedStructuresCount,
  offlineStructuresCount,
  onActivateStormShield,
  onRepairAllStructures,
  onTriggerGlobalStorm,
  playerPos,
  headingDegrees,
  currentBiomeId,
  registryVersion,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'tools' | 'blocks' | 'tech'>('blocks');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'KeyH') {
        setIsDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Resolve dynamic building & extractor catalog (including code-created custom items)
  void registryVersion;
  const effectiveCatalog = getEffectiveBuildingCatalog();
  const blockItems = effectiveCatalog.filter((b) => b.category === 'block' || b.category === 'deco');
  const techItems = effectiveCatalog.filter((b) => b.category === 'extractor' || b.category === 'utility');

  const totalIdleYieldPerSec =
    (idleRates.celestialEssence || 0) +
    (idleRates.aetherWood || 0) +
    (idleRates.pyriteOre || 0) +
    (idleRates.aetherCrystals || 0) +
    (idleRates.voidShards || 0) +
    (idleRates.blueprintInk || 0);
  const biomeEntry = BIOME_CODEX.find((b) => b.id === currentBiomeId);
  const cardinal = getCardinalLabel(headingDegrees);

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4 overflow-hidden">
      {/* Top Bar: Minimal Status & Spec Badge (Unobstructed Viewport) */}
      <div className="flex justify-between items-start w-full gap-3">
        {/* Top-Left: Dimension Specs & Idle Rates */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          {/* Dimension Title Card */}
          <div className="bg-slate-900/90 border border-slate-700/80 px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-3">
            <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-cinzel text-sm font-bold tracking-wider text-white">
                  {dimension.name}
                </span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                  {dimension.role}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                <span>Gravity: {dimension.gravity}m/s²</span>
                <span>•</span>
                <span className="text-emerald-400 font-mono-num">
                  +{totalIdleYieldPerSec.toFixed(1)}/s idle
                </span>
                {activeMultiplier && activeMultiplier.expiresAt > Date.now() && (
                  <>
                    <span>•</span>
                    <span className="text-amber-300 font-mono-num font-semibold">
                      {activeMultiplier.factor}x Quest Boost
                    </span>
                  </>
                )}
                {timeWarpState.mode === 'paused' && (
                  <>
                    <span>•</span>
                    <span className="text-slate-300 font-semibold">Temporal Stasis</span>
                  </>
                )}
                {timeWarpState.mode === 'accelerated' &&
                  timeWarpState.expiresAt &&
                  timeWarpState.expiresAt > Date.now() && (
                    <>
                      <span>•</span>
                      <span className="text-purple-300 font-mono-num font-semibold">
                        {timeWarpState.speedMultiplier}x Chrono-Warp (
                        {Math.max(1, Math.ceil((timeWarpState.expiresAt - Date.now()) / 1000))}s)
                      </span>
                    </>
                  )}
                {voidRiftBuff && voidRiftBuff.expiresAt > Date.now() && (
                  <>
                    <span>•</span>
                    <span className="text-fuchsia-300 font-mono-num font-semibold">
                      {voidRiftBuff.multiplier}x Void Surge (
                      {Math.max(1, Math.ceil((voidRiftBuff.expiresAt - Date.now()) / 1000))}s)
                    </span>
                  </>
                )}
                {hauntedEchoBuff && hauntedEchoBuff.expiresAt > Date.now() && (
                  <>
                    <span>•</span>
                    <span
                      title={`Echo from ${hauntedEchoBuff.sourceLoftName}`}
                      className="text-teal-300 font-mono-num font-semibold"
                    >
                      Haunted {hauntedEchoBuff.multiplier}x (
                      {Math.max(1, Math.ceil((hauntedEchoBuff.expiresAt - Date.now()) / 1000))}s)
                    </span>
                  </>
                )}
                <span>•</span>
                <span className="text-indigo-300 flex items-center gap-1" title={currentTrack.subtitle}>
                  <Music className="w-3 h-3 text-indigo-400" />
                  <span>{currentTrack.title}</span>
                </span>
                <span>•</span>
                <button
                  onClick={onCycleViewMode}
                  title="Middle-click canvas or click to switch 3D view"
                  className="text-sky-300 hover:text-white flex items-center gap-1 transition"
                >
                  <Eye className="w-3 h-3 text-sky-400" />
                  <span>
                    {cameraViewMode === 'firstPerson'
                      ? '1st-Person'
                      : cameraViewMode === 'aerialOrbit'
                      ? 'Aerial'
                      : '3rd-Person'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Resources Status Grid */}
          <div className="bg-slate-900/90 border border-slate-700/80 p-2.5 rounded-xl shadow-lg flex items-center gap-3 flex-wrap max-w-xl">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.celestialEssence)}
              </span>
              <span className="text-[10px] text-slate-400">Essence</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-blue-300">
              <Gem className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.aetherCrystals)}
              </span>
              <span className="text-[10px] text-slate-400">Crystals</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-slate-300">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.runicStone)}
              </span>
              <span className="text-[10px] text-slate-400">Stone</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-amber-300">
              <Hammer className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.aetherWood)}
              </span>
              <span className="text-[10px] text-slate-400">Wood</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-orange-300">
              <Zap className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.pyriteOre)}
              </span>
              <span className="text-[10px] text-slate-400">Pyrite</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-indigo-300">
              <Droplet className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.blueprintInk)}
              </span>
              <span className="text-[10px] text-slate-400">Ink</span>
            </div>

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-mono-num font-semibold">
                {Math.floor(resources.voidShards)}
              </span>
              <span className="text-[10px] text-slate-400">Void</span>
            </div>
          </div>

          {/* Resource Trends (10-Minute Recharts Accumulation Graph) */}
          <ResourceTrendsPanel history={resourceHistory} />

          {/* Synchronized Global Weather Event Status & Defense Strip */}
          <div
            className={`px-3 py-2 rounded-xl border shadow-lg flex items-center justify-between gap-2.5 max-w-xl ${
              globalWeatherEvent.isActive
                ? 'bg-purple-950/95 border-purple-400/70 text-purple-100'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CloudLightning
                className={`w-4 h-4 shrink-0 ${
                  globalWeatherEvent.isActive ? 'text-fuchsia-300' : 'text-sky-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold flex items-center gap-1.5 truncate">
                  <span>{globalWeatherEvent.name}</span>
                  {globalWeatherEvent.isActive && (
                    <span className="text-emerald-300 font-mono-num">2x Harvest</span>
                  )}
                  <span className="text-slate-400 font-mono-num">
                    ({formatRemainingSeconds(globalWeatherEvent.endsAt - Date.now())})
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {globalWeatherEvent.isActive
                    ? damagedStructuresCount > 0
                      ? `${damagedStructuresCount} struck (${offlineStructuresCount} offline) — Defend or Repair!`
                      : stormShieldActive
                      ? 'Aether Shield Active — Deflecting lightning into Essence!'
                      : 'Lightning targeting Loft structures across all realms'
                    : 'Next synchronized Global Aether Storm incoming'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {globalWeatherEvent.isActive ? (
                <button
                  onClick={onActivateStormShield}
                  disabled={stormShieldActive}
                  title="Deploy 25s Aether Storm Shield (Costs 10 Essence, deflects lightning into +3 Essence)"
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    stormShieldActive
                      ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 cursor-default'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  <span>{stormShieldActive ? 'Shielded' : 'Shield (10)'}</span>
                </button>
              ) : (
                <button
                  onClick={onTriggerGlobalStorm}
                  title="Summon a synchronized Global Aether Storm across all Lofts now"
                  className="px-2.5 py-1 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  <CloudLightning className="w-3 h-3" />
                  <span>Summon Storm</span>
                </button>
              )}

              {damagedStructuresCount > 0 && (
                <button
                  onClick={onRepairAllStructures}
                  title="Repair all lightning-damaged structures (5 Runic Stone)"
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Repair ({damagedStructuresCount})</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Top-Center: Compact Compass & Spatial Coordinates */}
        <div className="hidden xl:flex items-center gap-2.5 bg-slate-900/90 border border-slate-700/80 px-3 py-1.5 rounded-xl shadow-lg text-[11px] text-slate-200 pointer-events-auto">
          <div className="flex items-center gap-1 font-mono-num font-bold text-cyan-300">
            <Navigation className="w-3 h-3 text-cyan-400" />
            <span>{cardinal}</span>
            <span className="text-slate-400">{Math.round(headingDegrees)}°</span>
          </div>
          <span className="text-slate-600">|</span>
          <span className="font-semibold text-emerald-300">
            {biomeEntry?.name || 'Celestial Expanse'}
          </span>
          <span className="text-slate-600">|</span>
          <span className="font-mono-num text-slate-300">
            {Math.round(playerPos.x)}, {Math.round(playerPos.y)}, {Math.round(playerPos.z)}
          </span>
        </div>

        {/* Top-Right: Multiverse Utilities */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end pointer-events-auto">
          {/* Online status toggle */}
          <button
            onClick={onToggleOnline}
            title={isOnline ? 'Multiverse Online (Syncing with other explorers)' : 'Offline Sandbox Mode'}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
              isOnline
                ? 'bg-slate-900/90 border-emerald-500/50 text-emerald-300 hover:bg-slate-800'
                : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-400 animate-none' : 'text-slate-500'}`} />
            <span>{isOnline ? 'Multiverse Live' : 'Offline'}</span>
          </button>

          {/* Emote Wheel (G) */}
          <button
            onClick={onOpenEmoteWheel}
            title="Emote Wheel (Press G)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/40 text-cyan-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Smile className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline">Emotes</span>
          </button>

          {/* Daily Login Streak */}
          <button
            onClick={onOpenDailyStreak}
            title="Daily Login Streak (Increasing Celestial Essence Multipliers)"
            className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              dailyStreakClaimable
                ? 'border-amber-400 text-amber-200 hover:bg-slate-800'
                : 'border-amber-500/40 text-amber-200 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Flame className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num">
              {dailyStreakState.streakDays}d · {dailyEssenceMultiplier.toFixed(2)}x
            </span>
          </button>

          {/* Daily Quests */}
          <button
            onClick={onOpenDailyQuests}
            title="Daily Loft Quests (Earn Multipliers & Rare Materials)"
            className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              hasClaimableQuests
                ? 'border-amber-400 text-amber-200 hover:bg-slate-800'
                : 'border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Target className={`w-4 h-4 ${hasClaimableQuests ? 'text-amber-400' : 'text-sky-400'}`} />
            <span className="font-mono-num">
              {dailyQuestsCompletedCount}/{dailyQuestsTotalCount}
            </span>
          </button>

          {/* Blueprints Library */}
          <button
            onClick={onOpenBlueprints}
            title="Architectural Blueprints (Save & Deploy Structures)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-indigo-500/40 text-indigo-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold"
          >
            <Scroll className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Blueprints</span>
          </button>

          {/* Discovery Journal */}
          <button
            onClick={onOpenJournal}
            title="Discovery Journal (Biomes & Landmark History)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-emerald-500/40 text-emerald-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold"
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span className="font-mono-num">
              {discoveredBiomesCount}/{totalBiomesCount}
            </span>
          </button>

          {/* Achievements & Badges */}
          <button
            onClick={onOpenAchievements}
            title="Achievements & Visual Badges"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/40 text-amber-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num">
              {unlockedAchievementsCount}/{totalAchievementsCount}
            </span>
          </button>

          {/* Multiverse Leaderboard */}
          <button
            onClick={onOpenLeaderboard}
            title="Multiverse Leaderboard (Global Resource Rankings)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/40 text-amber-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="hidden lg:inline">Ranks</span>
          </button>

          {/* Dimension Trade Exchange */}
          <button
            onClick={onOpenTrade}
            title="Dimension Trade Exchange (Biome-Scaled Resource Barter)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/40 text-amber-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-amber-400" />
            <span className="hidden lg:inline">Trade</span>
          </button>

          {/* Molecular Synthesizer */}
          <button
            onClick={onOpenSynthesizer}
            title="Molecular Synthesizer (Convert 100 Common → 10 Rare)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-teal-500/40 text-teal-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Atom className="w-4 h-4 text-teal-400" />
            <span className="hidden lg:inline">Synth</span>
          </button>

          {/* Cosmic Transmuter */}
          <button
            onClick={onOpenCosmicTransmuter}
            title="Cosmic Transmuter (5:1 High-Variance Rare Cycle)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-fuchsia-500/40 text-fuchsia-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Dices className="w-4 h-4 text-fuchsia-400" />
            <span className="hidden lg:inline">Transmute</span>
          </button>

          {/* Time-Warp Artifact Forge */}
          <button
            onClick={onOpenTimeWarp}
            title="Time-Warp Artifacts (Accelerate, Burst, or Pause Idle Flow)"
            className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border transition shadow flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              timeWarpState.mode !== 'normal'
                ? 'border-purple-400 text-purple-200 hover:bg-slate-800'
                : 'border-purple-500/40 text-purple-200 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Clock className="w-4 h-4 text-purple-400" />
            <span className="hidden lg:inline">
              {timeWarpState.mode === 'paused'
                ? 'Stasis'
                : timeWarpState.mode === 'accelerated'
                ? `${timeWarpState.speedMultiplier}x Warp`
                : 'Warp'}
            </span>
          </button>

          {/* Code Studio (Lofts & Items Customization) */}
          <button
            onClick={onOpenCodeStudio}
            title="Code Studio (Customize Lofts, Items & Tool Parts)"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/40 text-cyan-200 hover:text-white hover:bg-slate-800 transition shadow flex items-center gap-1.5 text-xs font-semibold"
          >
            <Code2 className="w-4 h-4 text-cyan-400" />
            <span className="hidden lg:inline">Code</span>
          </button>

          {/* Message Runes */}
          <button
            onClick={onOpenMessages}
            title="Multiverse Message Runes"
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow"
          >
            <MessageSquare className="w-4 h-4 text-cyan-400" />
          </button>

          {/* Dimension Physics / Sandbox */}
          <button
            onClick={onOpenPhysicsSettings}
            title="Loft Physics, Skybox Visualizer & Sandbox"
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow"
          >
            <Sliders className="w-4 h-4 text-purple-400" />
          </button>

          {/* Multiverse Terminal */}
          <button
            onClick={onOpenLoftTerminal}
            title="Multiverse Terminal (Switch Lofts & Dimensions)"
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow"
          >
            <Compass className="w-4 h-4 text-amber-400" />
          </button>

          {/* Audio toggle */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Unmute procedural soundscape' : 'Mute audio'}
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          {/* Controls Modal */}
          <button
            onClick={onOpenControls}
            title="Controls & Shortcuts"
            className="p-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-slate-300" />
          </button>

          {/* About Modal */}
          <button
            onClick={onOpenAbout}
            title="About CRAFT LOFT — made with curiosity at HUNRUTECH"
            className="p-2 rounded-xl bg-slate-900/90 border border-indigo-500/40 text-indigo-200 hover:text-white hover:bg-slate-800 transition shadow cursor-pointer"
          >
            <Info className="w-4 h-4 text-indigo-400" />
          </button>
        </div>
      </div>

      {/* Center Reticle & Target Info */}
      <div className="flex flex-col items-center justify-center pointer-events-none">
        {targetInfo ? (
          <div className="bg-slate-900/90 border border-cyan-500/40 px-3.5 py-1.5 rounded-full shadow-xl flex items-center gap-2.5">
            <span className="text-xs font-medium text-cyan-200 capitalize">
              {targetInfo.name.replace('aether', '').replace('celestial', '')}
            </span>
            {targetInfo.maxHealth && targetInfo.health !== undefined && (
              <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-cyan-400 rounded-full transition-all"
                  style={{ width: `${(targetInfo.health / targetInfo.maxHealth) * 100}%` }}
                />
              </div>
            )}
            {targetInfo.canBuild !== undefined && (
              <span className={`text-[10px] font-semibold ${targetInfo.canBuild ? 'text-emerald-400' : 'text-rose-400'}`}>
                {targetInfo.canBuild ? 'Click to Place' : 'Out of Reach'}
              </span>
            )}
          </div>
        ) : (
          <div className="w-2 h-2 rounded-full border border-white/40 bg-white/20" />
        )}
      </div>

      {/* Unified Bottom Dock (Pinned Bottom-Center, Collapsible) */}
      <div className="flex flex-col items-center w-full pointer-events-auto">
        {activeBlueprint && (
          <div className="mb-2 px-3.5 py-1.5 rounded-xl bg-indigo-950/95 border border-indigo-400/70 shadow-xl flex items-center gap-3 text-xs text-indigo-100">
            <Scroll className="w-4 h-4 text-indigo-300" />
            <span>
              Blueprint Armed: <strong className="text-white">{activeBlueprint.name}</strong> ({activeBlueprint.inkCost} Ink) · Left-Click to Deploy · Q/E Rotate
            </span>
            <button
              onClick={onClearBlueprint}
              className="p-1 rounded-lg bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 hover:text-white transition"
              title="Cancel Blueprint"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-slate-900/90 border-t border-x border-slate-700 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 transition shadow"
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Dock</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Dock (H)</span>
            </>
          )}
        </button>

        {/* Dock Content */}
        {!isDockCollapsed && (
          <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-2.5 shadow-2xl flex flex-col gap-2 max-w-[940px] w-full">
            {/* Dock Category Selector Tabs */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 px-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('tools')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    activeTab === 'tools'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Pickaxe className="w-3.5 h-3.5" />
                  <span>Equipped Tool</span>
                </button>

                <button
                  onClick={() => setActiveTab('blocks')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    activeTab === 'blocks'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Architecture ({blockItems.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('tech')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    activeTab === 'tech'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Idle Tech & Spores ({techItems.length})</span>
                </button>
              </div>

              {/* Action: Open Infinite Tool Forge */}
              <button
                onClick={onOpenCrafting}
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow transition"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Tool Forge</span>
              </button>
            </div>

            {/* Hotbar Items */}
            <div className="flex items-center gap-2 overflow-x-auto py-1 px-1">
              {/* Tool tab content */}
              {activeTab === 'tools' && (
                <div className="flex items-center justify-between w-full p-2 bg-slate-800/70 rounded-xl border border-slate-700/60">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                      <Pickaxe className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">
                        {equippedTool ? equippedTool.name : 'Standard Aether Mattock'}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2">
                        <span>Mining Power: {equippedTool ? equippedTool.miningPower : 20}</span>
                        <span>•</span>
                        <span>Reach: {equippedTool ? equippedTool.reachDistance : 6}m</span>
                        {equippedTool && (
                          <>
                            <span>•</span>
                            <span className="text-purple-400 font-medium">{equippedTool.perkDesc}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectBlock(null)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/30 transition"
                  >
                    Equipped in Hand
                  </button>
                </div>
              )}

              {/* Architecture blocks */}
              {activeTab === 'blocks' && (
                <>
                  <button
                    onClick={() => onSelectBlock(null)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 flex-shrink-0 transition ${
                      activeBlock === null
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                        : 'bg-slate-800/70 border-slate-700/80 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Pickaxe className="w-4 h-4" />
                    <span>Mine Tool</span>
                  </button>

                  {blockItems.map((block, idx) => {
                    const isSelected = activeBlock?.id === block.id;
                    return (
                      <button
                        key={block.id}
                        onClick={() => onSelectBlock(isSelected ? null : block)}
                        className={`flex flex-col items-center justify-center min-w-[90px] px-3 py-2 rounded-xl border transition flex-shrink-0 ${
                          isSelected
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-lg'
                            : 'bg-slate-800/70 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div
                          className="w-5 h-5 rounded-md mb-1 border border-white/20"
                          style={{ backgroundColor: block.color }}
                        />
                        <span className="text-[11px] font-semibold truncate max-w-[85px]">
                          {block.name}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono-num">
                          [{idx + 1}]
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {/* Idle Tech items */}
              {activeTab === 'tech' && (
                <>
                  <button
                    onClick={() => onSelectBlock(null)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 flex-shrink-0 transition ${
                      activeBlock === null
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                        : 'bg-slate-800/70 border-slate-700/80 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Pickaxe className="w-4 h-4" />
                    <span>Mine Tool</span>
                  </button>

                  {techItems.map((tech) => {
                    const isSelected = activeBlock?.id === tech.id;
                    return (
                      <button
                        key={tech.id}
                        onClick={() => onSelectBlock(isSelected ? null : tech)}
                        className={`flex flex-col items-start min-w-[150px] p-2 rounded-xl border transition flex-shrink-0 ${
                          isSelected
                            ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-lg'
                            : 'bg-slate-800/70 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 w-full mb-1">
                          <div
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ backgroundColor: tech.color }}
                          />
                          <span className="text-xs font-semibold truncate text-white">
                            {tech.name}
                          </span>
                        </div>
                        {tech.idleYield && (
                          <span className="text-[10px] text-emerald-400 font-mono-num">
                            +{tech.idleYield.ratePerSec}/s {tech.idleYield.resource}
                          </span>
                        )}
                        {tech.specialType === 'jumpPad' && (
                          <span className="text-[10px] text-purple-400">Launches Skyward</span>
                        )}
                        {tech.specialType === 'speedGate' && (
                          <span className="text-[10px] text-cyan-400">+80% Speed Gate</span>
                        )}
                        {tech.specialType === 'beacon' && (
                          <span className="text-[10px] text-amber-400">+25% All Idle Rates</span>
                        )}
                        {tech.specialType === 'tradeKiosk' && (
                          <span className="text-[10px] text-amber-300">+20% Biome Trade Bonus</span>
                        )}
                        {tech.specialType === 'molecularSynthesizer' && (
                          <span className="text-[10px] text-teal-300">100 Common → 10 Rare</span>
                        )}
                        {tech.specialType === 'cosmicTransmuter' && (
                          <span className="text-[10px] text-fuchsia-300">5:1 Random Rare Cycle</span>
                        )}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
