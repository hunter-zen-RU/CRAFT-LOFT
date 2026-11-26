import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AchievementDef,
  AchievementProgressState,
  BlueprintItem,
  BuildingBlockDef,
  CameraViewMode,
  CraftableItemDef,
  CraftedTool,
  DailyQuestState,
  DailyStreakState,
  DimensionConfig,
  DimensionEchoLayout,
  EmoteId,
  GlobalWeatherEventState,
  HauntedEchoBuff,
  IdleHarvestStats,
  PlacedStructure,
  PlayerResources,
  QuestObjectiveType,
  QuickActionContext,
  ResourceHistoryPoint,
  ResourceType,
  TimeWarpArtifactDef,
  TimeWarpState,
  VoidRiftBuff,
} from './types/game';
import { CraftLoftEngine } from './game/CraftLoftEngine';
import {
  DEFAULT_LOFTS,
  IdleManager,
  INITIAL_RESOURCES,
} from './game/idleManager';
import { sound } from './game/audio';
import { ambientSoundscape, BiomeTrackMeta } from './game/ambientSoundscape';
import { multiverseSync } from './game/multiplayerSync';
import {
  ACHIEVEMENT_CATALOG,
  evaluateAchievements,
  loadAchievementState,
  saveAchievementState,
} from './game/achievements';
import {
  BIOME_CODEX,
  DiscoveryJournalStore,
  createInitialLoftRecord,
  detectBiomeAtPosition,
  evaluateDiscoveryAtPosition,
  loadDiscoveryJournal,
  saveDiscoveryJournal,
} from './game/discoveryJournal';
import {
  INK_SYNTHESIS_COST,
  INK_SYNTHESIS_YIELD,
  loadBlueprints,
  saveBlueprints,
} from './game/blueprints';
import {
  advanceDailyQuestProgress,
  claimDailyQuestReward,
  generateDailyQuests,
  getActiveMultiplierFactor,
  getTodayDateKey,
  loadDailyQuestState,
  saveDailyQuestState,
} from './game/dailyQuests';
import { EMOTE_CATALOG } from './game/emotes';
import { getEffectiveBuildingCatalog } from './game/customRegistry';
import { RESOURCE_META } from './game/dimensionTrade';
import {
  canAffordArtifact,
  createDefaultTimeWarpState,
  getEffectiveTimeWarpMultiplier,
  loadTimeWarpState,
  saveTimeWarpState,
} from './game/timeWarp';
import { GameHUD } from './components/GameHUD';
import { CraftingModal } from './components/CraftingModal';
import { LoftTerminalModal } from './components/LoftTerminalModal';
import { DimensionPhysicsModal } from './components/DimensionPhysicsModal';
import { MultiverseMessageModal } from './components/MultiverseMessageModal';
import { OfflineWelcomeModal } from './components/OfflineWelcomeModal';
import { ControlsModal } from './components/ControlsModal';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { DiscoveryJournalModal } from './components/DiscoveryJournalModal';
import { BlueprintModal } from './components/BlueprintModal';
import { QuickActionMenu, QuickActionType } from './components/QuickActionMenu';
import { EmoteWheel } from './components/EmoteWheel';
import { DailyQuestModal } from './components/DailyQuestModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { CodeStudioModal } from './components/CodeStudioModal';
import { DimensionTradeModal } from './components/DimensionTradeModal';
import { TimeWarpModal } from './components/TimeWarpModal';
import { VoidRiftModal } from './components/VoidRiftModal';
import { MolecularSynthesizerModal } from './components/MolecularSynthesizerModal';
import { CosmicTransmuterModal } from './components/CosmicTransmuterModal';
import { DailyStreakModal } from './components/DailyStreakModal';
import { AboutModal } from './components/AboutModal';
import { recordLoftLayoutSnapshot } from './game/dimensionEchoes';
import {
  canClaimDailyCheckIn,
  claimDailyStreakCheckIn,
  getActiveEssenceMultiplier,
  loadDailyStreakState,
} from './game/dailyStreak';
import {
  getCurrentGlobalWeatherEvent,
  subscribeGlobalWeatherBroadcast,
  triggerManualGlobalAetherStorm,
} from './game/globalWeather';
import { TitleScreen } from './components/TitleScreen';

const HISTORY_STORAGE_KEY = 'craftloft_resource_history_v1';
const TEN_MINUTES_MS = 10 * 60 * 1000;

function formatTimeLabel(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function makeHistoryPoint(res: PlayerResources, ts: number = Date.now()): ResourceHistoryPoint {
  const celestialEssence = Math.round(res.celestialEssence * 10) / 10;
  const aetherCrystals = Math.round(res.aetherCrystals * 10) / 10;
  const runicStone = Math.round(res.runicStone * 10) / 10;
  const aetherWood = Math.round(res.aetherWood * 10) / 10;
  const pyriteOre = Math.round(res.pyriteOre * 10) / 10;
  const voidShards = Math.round(res.voidShards * 10) / 10;

  return {
    timestamp: ts,
    timeLabel: formatTimeLabel(ts),
    celestialEssence,
    aetherCrystals,
    runicStone,
    aetherWood,
    pyriteOre,
    voidShards,
    total:
      celestialEssence +
      aetherCrystals +
      runicStone +
      aetherWood +
      pyriteOre +
      voidShards,
  };
}

function loadInitialHistory(res: PlayerResources): ResourceHistoryPoint[] {
  const now = Date.now();
  const cutoff = now - TEN_MINUTES_MS;
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ResourceHistoryPoint[];
      if (Array.isArray(parsed)) {
        const recent = parsed.filter((p) => p && typeof p.timestamp === 'number' && p.timestamp >= cutoff);
        if (recent.length > 0) {
          const last = recent[recent.length - 1];
          if (now - last.timestamp >= 4000) {
            return [...recent, makeHistoryPoint(res, now)];
          }
          return recent;
        }
      }
    }
  } catch {
    // Fallback
  }
  return [makeHistoryPoint(res, now)];
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CraftLoftEngine | null>(null);

  // Game Flow State
  const [gameState, setGameState] = useState<'title' | 'playing'>('title');

  // Dimension State
  const [dimension, setDimension] = useState<DimensionConfig>(() => {
    const saved = localStorage.getItem('craftloft_current_dimension');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fallback
      }
    }
    return DEFAULT_LOFTS[0];
  });

  // Resources State (merged with INITIAL_RESOURCES for backwards compatibility with new resource types)
  const [resources, setResources] = useState<PlayerResources>(() => {
    const saved = localStorage.getItem('craftloft_resources');
    if (saved) {
      try {
        return { ...INITIAL_RESOURCES, ...JSON.parse(saved) };
      } catch {
        // Fallback
      }
    }
    return INITIAL_RESOURCES;
  });

  // Equipped Tool State
  const [equippedTool, setEquippedTool] = useState<CraftedTool | null>(() => {
    const saved = localStorage.getItem('craftloft_equipped_tool');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fallback
      }
    }
    return null;
  });

  // Active Building Block & Blueprints State
  const [activeBlock, setActiveBlock] = useState<BuildingBlockDef | null>(null);
  const [blueprints, setBlueprints] = useState<BlueprintItem[]>(() => loadBlueprints());
  const [activeBlueprint, setActiveBlueprint] = useState<BlueprintItem | null>(null);
  const [showBlueprints, setShowBlueprints] = useState(false);

  // Quick Actions & Camera View & Soundscape State
  const [quickActionContext, setQuickActionContext] = useState<QuickActionContext | null>(null);
  const [cameraViewMode, setCameraViewMode] = useState<CameraViewMode>('thirdPerson');
  const [currentTrack, setCurrentTrack] = useState<BiomeTrackMeta>(() =>
    ambientSoundscape.getCurrentTrack()
  );

  // Reticle target info
  const [targetInfo, setTargetInfo] = useState<{
    name: string;
    health?: number;
    maxHealth?: number;
    canBuild?: boolean;
  } | null>(null);

  // Audio & Online States
  const [isMuted, setIsMuted] = useState<boolean>(() => sound.getMuted());
  const [isOnline, setIsOnline] = useState<boolean>(() => multiverseSync.getIsOnline());

  // Modal Dialogs & Emote / Quest State
  const [showCrafting, setShowCrafting] = useState(false);
  const [showLoftTerminal, setShowLoftTerminal] = useState(false);
  const [showPhysicsSettings, setShowPhysicsSettings] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showEmoteWheel, setShowEmoteWheel] = useState(false);
  const [showDailyQuests, setShowDailyQuests] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showCodeStudio, setShowCodeStudio] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showTimeWarpModal, setShowTimeWarpModal] = useState(false);
  const [showSynthesizerModal, setShowSynthesizerModal] = useState(false);
  const [showCosmicTransmuterModal, setShowCosmicTransmuterModal] = useState(false);
  const [showDailyStreak, setShowDailyStreak] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [isTransmuterUnlocked, setIsTransmuterUnlocked] = useState<boolean>(
    () => localStorage.getItem('craftloft_transmuter_unlocked') === '1'
  );
  const [activeVoidRiftId, setActiveVoidRiftId] = useState<string | null>(null);
  const [voidRiftBuff, setVoidRiftBuff] = useState<VoidRiftBuff | null>(null);
  const [hauntedEchoBuff, setHauntedEchoBuff] = useState<HauntedEchoBuff | null>(null);
  const [dailyStreakState, setDailyStreakState] = useState<DailyStreakState>(() =>
    loadDailyStreakState()
  );
  const [globalWeatherEvent, setGlobalWeatherEvent] = useState<GlobalWeatherEventState>(() =>
    getCurrentGlobalWeatherEvent()
  );
  const [stormShieldExpiresAt, setStormShieldExpiresAt] = useState<number>(0);
  const [structureIntegrity, setStructureIntegrity] = useState<Record<string, number>>({});
  const [timeWarpState, setTimeWarpState] = useState<TimeWarpState>(() =>
    loadTimeWarpState(dimension.id)
  );
  const [registryVersion, setRegistryVersion] = useState(0);
  const [offlineStats, setOfflineStats] = useState<IdleHarvestStats | null>(null);

  const [dailyQuestState, setDailyQuestState] = useState<DailyQuestState>(() =>
    loadDailyQuestState(dimension)
  );
  const [questRefreshSalt, setQuestRefreshSalt] = useState(1);
  const [socialNotice, setSocialNotice] = useState<{
    title: string;
    subtitle: string;
    action?: 'quests';
  } | null>(null);

  // Achievements & 10-Minute Resource History
  const [achievementState, setAchievementState] = useState<AchievementProgressState>(() =>
    loadAchievementState(dimension, resources)
  );
  const [toastQueue, setToastQueue] = useState<AchievementDef[]>([]);
  const [resourceHistory, setResourceHistory] = useState<ResourceHistoryPoint[]>(() =>
    loadInitialHistory(resources)
  );

  // Discovery Journal State (Per-Loft Biomes & Landmarks)
  const [discoveryStore, setDiscoveryStore] = useState<DiscoveryJournalStore>(() => {
    const loaded = loadDiscoveryJournal();
    if (!loaded[dimension.id]) {
      return {
        ...loaded,
        [dimension.id]: createInitialLoftRecord(dimension),
      };
    }
    return loaded;
  });
  const [discoveryBanner, setDiscoveryBanner] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);

  // Ref for latest resources & active multiplier so intervals and callbacks always read fresh state
  const resourcesRef = useRef<PlayerResources>(resources);
  useEffect(() => {
    resourcesRef.current = resources;
  }, [resources]);

  const activeQuestMultiplier = getActiveMultiplierFactor(dailyQuestState);
  const hauntedActiveMultiplier =
    hauntedEchoBuff && hauntedEchoBuff.expiresAt > Date.now() ? hauntedEchoBuff.multiplier : 1;
  const dailyEssenceMultiplier = getActiveEssenceMultiplier(dailyStreakState);
  const dailyStreakClaimable = canClaimDailyCheckIn(dailyStreakState);
  const globalHarvestMultiplier = globalWeatherEvent.isActive
    ? globalWeatherEvent.harvestMultiplier
    : 1.0;

  const questMultiplierRef = useRef<number>(activeQuestMultiplier * hauntedActiveMultiplier);
  const globalHarvestMultRef = useRef<number>(globalHarvestMultiplier);
  const dailyEssenceMultRef = useRef<number>(dailyEssenceMultiplier);
  const structureIntegrityRef = useRef<Record<string, number>>(structureIntegrity);

  useEffect(() => {
    questMultiplierRef.current = activeQuestMultiplier * hauntedActiveMultiplier;
  }, [activeQuestMultiplier, hauntedActiveMultiplier]);

  useEffect(() => {
    globalHarvestMultRef.current = globalHarvestMultiplier;
  }, [globalHarvestMultiplier]);

  useEffect(() => {
    dailyEssenceMultRef.current = dailyEssenceMultiplier;
  }, [dailyEssenceMultiplier]);

  useEffect(() => {
    structureIntegrityRef.current = structureIntegrity;
  }, [structureIntegrity]);

  const advanceQuestRef = useRef(
    (event: { type: QuestObjectiveType; resource?: ResourceType; amount?: number }) => {
      setDailyQuestState((prev) => {
        const { nextState, newlyCompleted } = advanceDailyQuestProgress(prev, event);
        if (newlyCompleted.length > 0) {
          sound.playResourceHarvested();
          setSocialNotice({
            title: `Quest Complete: ${newlyCompleted[0].title}`,
            subtitle: `Claim ${newlyCompleted[0].rewardLabel} in Daily Quests`,
            action: 'quests',
          });
        }
        return nextState;
      });
    }
  );

  // Player position & heading tracker
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 0,
  });
  const [headingDegrees, setHeadingDegrees] = useState<number>(0);

  // Keep references to callbacks to prevent engine recreations
  const callbacksRef = useRef({
    onHarvestResource: (type: ResourceType, amount: number) => {
      const baseMult = questMultiplierRef.current || 1.0;
      const stormMult = globalHarvestMultRef.current || 1.0;
      const streakMult = type === 'celestialEssence' ? dailyEssenceMultRef.current || 1.0 : 1.0;
      const scaledAmount = Math.max(1, Math.round(amount * baseMult * stormMult * streakMult));
      setResources((prev) => {
        const updated = {
          ...prev,
          [type]: (prev[type] || 0) + scaledAmount,
        };
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
      advanceQuestRef.current({ type: 'mine_nodes', amount: 1 });
      advanceQuestRef.current({
        type: 'harvest_resource',
        resource: type,
        amount: scaledAmount,
      });
    },
    onStructurePlaced: (structure: PlacedStructure, cost: Partial<PlayerResources>) => {
      setResources((prev) => {
        const updated = { ...prev };
        for (const [res, amt] of Object.entries(cost)) {
          const key = res as keyof PlayerResources;
          updated[key] = Math.max(0, (updated[key] || 0) - (amt || 0));
        }
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });

      // Update dimension structures list in state & local storage
      setDimension((prev) => {
        const updated = {
          ...prev,
          structures: [...prev.structures, structure],
        };
        localStorage.setItem('craftloft_current_dimension', JSON.stringify(updated));
        return updated;
      });

      // Track building achievement stats & daily quests
      const blockDef = getEffectiveBuildingCatalog().find((b) => b.id === structure.typeId);
      const isExtractor = blockDef?.category === 'extractor';
      const isTradeKiosk =
        blockDef?.specialType === 'tradeKiosk' || structure.typeId === 'trade_kiosk';
      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          structuresBuiltCount: prev.stats.structuresBuiltCount + 1,
          extractorsBuiltCount: prev.stats.extractorsBuiltCount + (isExtractor ? 1 : 0),
          tradeKiosksBuiltCount:
            (prev.stats.tradeKiosksBuiltCount || 0) + (isTradeKiosk ? 1 : 0),
        },
      }));
      advanceQuestRef.current({ type: 'place_structures', amount: 1 });
    },
    onStructureUpgraded: (
      structureId: string,
      newLevel: number,
      cost: Partial<PlayerResources>
    ) => {
      setResources((prev) => {
        const updated = { ...prev };
        for (const [res, amt] of Object.entries(cost)) {
          const key = res as keyof PlayerResources;
          updated[key] = Math.max(0, (updated[key] || 0) - (amt || 0));
        }
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
      setDimension((prev) => {
        const updated = {
          ...prev,
          structures: prev.structures.map((s) =>
            s.id === structureId ? { ...s, level: newLevel } : s
          ),
        };
        localStorage.setItem('craftloft_current_dimension', JSON.stringify(updated));
        return updated;
      });
      setSocialNotice({
        title: `Structure Upgraded to Lv.${newLevel}`,
        subtitle: '+75% extractor output resonance',
      });
    },
    onStructureDismantled: (structureId: string, refund: Partial<PlayerResources>) => {
      setResources((prev) => {
        const updated = { ...prev };
        for (const [res, amt] of Object.entries(refund)) {
          const key = res as keyof PlayerResources;
          updated[key] = (updated[key] || 0) + (amt || 0);
        }
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
      setDimension((prev) => {
        const updated = {
          ...prev,
          structures: prev.structures.filter((s) => s.id !== structureId),
        };
        localStorage.setItem('craftloft_current_dimension', JSON.stringify(updated));
        return updated;
      });
    },
    onBlueprintDeployed: (structures: PlacedStructure[], blueprint: BlueprintItem) => {
      let remainingInk = 0;
      setResources((prev) => {
        remainingInk = Math.max(0, (prev.blueprintInk || 0) - blueprint.inkCost);
        const updated = {
          ...prev,
          blueprintInk: remainingInk,
        };
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });

      if (remainingInk < blueprint.inkCost) {
        setActiveBlueprint(null);
      }

      setDimension((prev) => {
        const updated = {
          ...prev,
          structures: [...prev.structures, ...structures],
        };
        localStorage.setItem('craftloft_current_dimension', JSON.stringify(updated));
        return updated;
      });

      const catalog = getEffectiveBuildingCatalog();
      const extractorsCount = structures.filter((s) => {
        const def = catalog.find((b) => b.id === s.typeId);
        return def?.category === 'extractor';
      }).length;

      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          structuresBuiltCount: prev.stats.structuresBuiltCount + structures.length,
          extractorsBuiltCount: prev.stats.extractorsBuiltCount + extractorsCount,
        },
      }));
      advanceQuestRef.current({ type: 'deploy_blueprint', amount: 1 });
      advanceQuestRef.current({ type: 'place_structures', amount: structures.length });
    },
    onRightClickQuickAction: (context: QuickActionContext) => {
      if (context.targetType === 'structure' && context.structureId) {
        setQuickActionContext({
          ...context,
          structureIntegrity: structureIntegrityRef.current[context.structureId] ?? 100,
        });
      } else {
        setQuickActionContext(context);
      }
    },
    onViewModeChanged: (mode: CameraViewMode) => {
      setCameraViewMode(mode);
    },
    onQuickPickBlock: (typeId: string) => {
      const found = getEffectiveBuildingCatalog().find((b) => b.id === typeId);
      if (found) {
        setActiveBlueprint(null);
        setActiveBlock(found);
        sound.playPlaceBlock();
      }
    },
    onToggleEmoteWheel: () => {
      setShowEmoteWheel((prev) => !prev);
    },
    onPeerEmoteReceived: (peerName: string, emote: EmoteId) => {
      const def = EMOTE_CATALOG.find((e) => e.id === emote);
      setSocialNotice({
        title: `${peerName} performed ${def?.label || emote}`,
        subtitle: 'Multiverse Social Interaction',
      });
    },
    onTargetChanged: (info: {
      name: string;
      health?: number;
      maxHealth?: number;
      canBuild?: boolean;
    } | null) => {
      setTargetInfo(info);
    },
    onPlayerPositionChanged: (x: number, y: number, z: number) => {
      setPlayerPos({ x, y, z });
    },
    onHeadingChanged: (deg: number) => {
      setHeadingDegrees(deg);
    },
    onOpenTradeKiosk: () => {
      setShowTradeModal(true);
    },
    onOpenMolecularSynthesizer: () => {
      setShowSynthesizerModal(true);
    },
    onOpenCosmicTransmuter: () => {
      setShowCosmicTransmuterModal(true);
    },
    onInteractVoidRift: (riftId: string) => {
      setActiveVoidRiftId(riftId);
    },
    onAbsorbDimensionEcho: (echo: DimensionEchoLayout) => {
      setHauntedEchoBuff({
        sourceLoftName: echo.sourceLoftName,
        multiplier: 1.75,
        expiresAt: Date.now() + 45000,
      });
      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          echoesAbsorbedCount: (prev.stats.echoesAbsorbedCount || 0) + 1,
        },
      }));
      setSocialNotice({
        title: `Haunted Echo: ${echo.sourceLoftName}`,
        subtitle: '+75% Haunted resource generation active for 45s',
      });
    },
    onStructureLightningHit: (
      structureId: string,
      structureName: string,
      blockedByShield: boolean
    ) => {
      if (blockedByShield) {
        setResources((prev) => {
          const updated = {
            ...prev,
            celestialEssence: (prev.celestialEssence || 0) + 3,
          };
          localStorage.setItem('craftloft_resources', JSON.stringify(updated));
          return updated;
        });
        setAchievementState((prev) => ({
          ...prev,
          stats: {
            ...prev.stats,
            stormsDefendedCount: (prev.stats.stormsDefendedCount || 0) + 1,
          },
        }));
        setSocialNotice({
          title: `Shield Deflected Storm Strike!`,
          subtitle: `${structureName} protected · +3 Celestial Essence absorbed`,
        });
      } else {
        setStructureIntegrity((prev) => {
          const currentHp = prev[structureId] ?? 100;
          const nextHp = Math.max(0, currentHp - 35);
          return { ...prev, [structureId]: nextHp };
        });
        setSocialNotice({
          title: `Lightning Struck ${structureName}!`,
          subtitle: 'Deploy Aether Shield or Repair damaged structures',
        });
      }
    },
    onRepairStructure: (structureId: string) => {
      setStructureIntegrity((prev) => {
        const next = { ...prev };
        delete next[structureId];
        return next;
      });
      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          stormsDefendedCount: (prev.stats.stormsDefendedCount || 0) + 1,
        },
      }));
      setSocialNotice({
        title: 'Structure Repaired',
        subtitle: 'Integrity restored to 100%',
      });
    },
  });

  // Calculate current idle rates (memoized to prevent interval & effect churn)
  const timeWarpMultiplier = getEffectiveTimeWarpMultiplier(timeWarpState);
  const voidRiftActiveMultiplier =
    voidRiftBuff && voidRiftBuff.expiresAt > Date.now() ? voidRiftBuff.multiplier : 1;
  const effectiveIdleMultiplier =
    activeQuestMultiplier * voidRiftActiveMultiplier * hauntedActiveMultiplier;

  const { rates: idleRates } = useMemo(
    () =>
      IdleManager.calculateIdleRates(
        dimension,
        equippedTool,
        effectiveIdleMultiplier,
        timeWarpMultiplier,
        dailyEssenceMultiplier,
        structureIntegrity
      ),
    [
      dimension,
      equippedTool,
      effectiveIdleMultiplier,
      timeWarpMultiplier,
      dailyEssenceMultiplier,
      structureIntegrity,
    ]
  );

  const idleRatesRef = useRef(idleRates);
  useEffect(() => {
    idleRatesRef.current = idleRates;
  }, [idleRates]);

  const achievementStateRef = useRef(achievementState);
  useEffect(() => {
    achievementStateRef.current = achievementState;
  }, [achievementState]);

  const discoveryStoreRef = useRef(discoveryStore);
  useEffect(() => {
    discoveryStoreRef.current = discoveryStore;
  }, [discoveryStore]);

  // Check offline progression on mount
  useEffect(() => {
    const stats = IdleManager.checkOfflineProgression(dimension, equippedTool);
    if (stats && Object.keys(stats.harvested).length > 0) {
      setOfflineStats(stats);
    }
  }, []);

  // Initialize Three.js Engine once
  useEffect(() => {
    if (!canvasMountRef.current) return;

    const engine = new CraftLoftEngine(
      canvasMountRef.current,
      dimension,
      {
        onHarvestResource: (type, amt) => callbacksRef.current.onHarvestResource(type, amt),
        onStructurePlaced: (struct, cost) => callbacksRef.current.onStructurePlaced(struct, cost),
        onStructureUpgraded: (id, lvl, cost) =>
          callbacksRef.current.onStructureUpgraded(id, lvl, cost),
        onStructureDismantled: (id, refund) =>
          callbacksRef.current.onStructureDismantled(id, refund),
        onBlueprintDeployed: (structs, bp) => callbacksRef.current.onBlueprintDeployed(structs, bp),
        onRightClickQuickAction: (ctx) => callbacksRef.current.onRightClickQuickAction(ctx),
        onViewModeChanged: (mode) => callbacksRef.current.onViewModeChanged(mode),
        onQuickPickBlock: (typeId) => callbacksRef.current.onQuickPickBlock(typeId),
        onToggleEmoteWheel: () => callbacksRef.current.onToggleEmoteWheel(),
        onPeerEmoteReceived: (name, emote) => callbacksRef.current.onPeerEmoteReceived(name, emote),
        onTargetChanged: (info) => callbacksRef.current.onTargetChanged(info),
        onPlayerPositionChanged: (x, y, z) =>
          callbacksRef.current.onPlayerPositionChanged(x, y, z),
        onHeadingChanged: (deg) => callbacksRef.current.onHeadingChanged(deg),
        onOpenTradeKiosk: () => callbacksRef.current.onOpenTradeKiosk(),
        onOpenMolecularSynthesizer: () =>
          callbacksRef.current.onOpenMolecularSynthesizer(),
        onOpenCosmicTransmuter: () => callbacksRef.current.onOpenCosmicTransmuter(),
        onInteractVoidRift: (riftId) => callbacksRef.current.onInteractVoidRift(riftId),
        onAbsorbDimensionEcho: (echo) => callbacksRef.current.onAbsorbDimensionEcho(echo),
        onStructureLightningHit: (id, name, blocked) =>
          callbacksRef.current.onStructureLightningHit(id, name, blocked),
        onRepairStructure: (id) => callbacksRef.current.onRepairStructure(id),
      },
      equippedTool
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Real-time idle resource collection ticker (reads latest idleRatesRef without resetting interval)
  useEffect(() => {
    const interval = setInterval(() => {
      const currentRates = idleRatesRef.current;
      setResources((prev) => {
        let changed = false;
        const next = { ...prev };

        for (const [k, rate] of Object.entries(currentRates)) {
          if (rate && rate > 0) {
            const key = k as keyof PlayerResources;
            next[key] = (next[key] || 0) + rate;
            changed = true;
          }
        }

        if (changed) {
          localStorage.setItem('craftloft_resources', JSON.stringify(next));
          return next;
        }
        return prev;
      });

      // Update timestamp for offline tracking
      localStorage.setItem(`craftloft_last_active_${dimension.id}`, String(Date.now()));
    }, 1000);

    return () => clearInterval(interval);
  }, [dimension.id]);

  // Sample resource accumulation history every 5 seconds (10-minute rolling window)
  useEffect(() => {
    const sampleInterval = setInterval(() => {
      const now = Date.now();
      const cutoff = now - TEN_MINUTES_MS;
      const point = makeHistoryPoint(resourcesRef.current, now);
      setResourceHistory((prev) => {
        const next = [...prev.filter((p) => p.timestamp >= cutoff), point];
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    }, 5000);

    return () => clearInterval(sampleInterval);
  }, []);

  // Evaluate achievements cleanly without cyclic dependency on full achievementState object
  useEffect(() => {
    const current = achievementStateRef.current;
    const { nextState, newlyUnlocked } = evaluateAchievements(current, resources);
    const hasStatsChange = nextState.stats !== current.stats;
    if (newlyUnlocked.length > 0 || hasStatsChange) {
      saveAchievementState(nextState);
      achievementStateRef.current = nextState;
      setAchievementState(nextState);

      if (newlyUnlocked.length > 0) {
        const bonusEssence = newlyUnlocked.reduce((acc, a) => acc + a.rewardEssence, 0);
        if (bonusEssence > 0) {
          setResources((prev) => {
            const updated = {
              ...prev,
              celestialEssence: prev.celestialEssence + bonusEssence,
            };
            localStorage.setItem('craftloft_resources', JSON.stringify(updated));
            return updated;
          });
        }
        sound.playResourceHarvested();
        setToastQueue((prev) => [...prev, ...newlyUnlocked]);
      }
    }
  }, [
    resources,
    achievementState.stats.structuresBuiltCount,
    achievementState.stats.extractorsBuiltCount,
    achievementState.stats.toolsForgedCount,
    achievementState.stats.itemsCraftedCount,
    achievementState.stats.tradesCompletedCount,
    achievementState.stats.tradeKiosksBuiltCount,
    achievementState.stats.timeWarpsCraftedCount,
    achievementState.stats.voidRiftsClearedCount,
    achievementState.stats.molecularSynthesesCount,
    achievementState.stats.echoesAbsorbedCount,
    achievementState.stats.cosmicTransmutationsCount,
    achievementState.stats.stormsDefendedCount,
    achievementState.stats.dailyStreakBest,
    achievementState.stats.physicsModificationsCount,
    achievementState.stats.customDimensionsCreated,
    achievementState.stats.godAscensionsCount,
    achievementState.stats.dimensionsVisited.length,
  ]);

  // Auto-dismiss top achievement toast after 4.5 seconds
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 4500);
    return () => clearTimeout(timer);
  }, [toastQueue]);

  // Evaluate biome & landmark discoveries cleanly (never calling setState inside another setState updater)
  useEffect(() => {
    if (gameState !== 'playing') return;
    const prevStore = discoveryStoreRef.current;
    const currentRecord = prevStore[dimension.id] || createInitialLoftRecord(dimension);
    const { nextRecord, newlyDiscoveredBiome, newlyDiscoveredLandmark } =
      evaluateDiscoveryAtPosition(
        currentRecord,
        dimension,
        playerPos.x,
        playerPos.y,
        playerPos.z
      );

    if (nextRecord === currentRecord && prevStore[dimension.id]) {
      return;
    }

    const updatedStore: DiscoveryJournalStore = {
      ...prevStore,
      [dimension.id]: nextRecord,
    };
    discoveryStoreRef.current = updatedStore;
    saveDiscoveryJournal(updatedStore);
    setDiscoveryStore(updatedStore);

    if (newlyDiscoveredLandmark) {
      sound.playResourceHarvested();
      setDiscoveryBanner({
        title: `Landmark Charted: ${newlyDiscoveredLandmark.name}`,
        subtitle: `${dimension.name} · Discovery Journal Updated`,
      });
      advanceQuestRef.current({ type: 'explore_biomes', amount: 1 });
    } else if (newlyDiscoveredBiome) {
      sound.playResourceHarvested();
      setDiscoveryBanner({
        title: `Biome Unlocked: ${newlyDiscoveredBiome.name}`,
        subtitle: newlyDiscoveredBiome.subtitle,
      });
      advanceQuestRef.current({ type: 'explore_biomes', amount: 1 });
    }
  }, [gameState, dimension, playerPos.x, playerPos.y, playerPos.z]);

  // Periodically expire active Daily Quest resource multiplier when timer runs out
  useEffect(() => {
    if (!dailyQuestState.activeMultiplier) return;
    const msLeft = dailyQuestState.activeMultiplier.expiresAt - Date.now();
    if (msLeft <= 0) {
      setDailyQuestState((prev) => {
        const next = { ...prev, activeMultiplier: null };
        saveDailyQuestState(next);
        return next;
      });
      return;
    }
    const timer = setTimeout(() => {
      setDailyQuestState((prev) => {
        const next = { ...prev, activeMultiplier: null };
        saveDailyQuestState(next);
        return next;
      });
    }, msLeft + 100);
    return () => clearTimeout(timer);
  }, [dailyQuestState.activeMultiplier]);

  // Auto-dismiss social/quest notice
  useEffect(() => {
    if (!socialNotice) return;
    const timer = setTimeout(() => setSocialNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [socialNotice]);

  // Subscribe to ambient soundscape track changes
  useEffect(() => {
    ambientSoundscape.onTrackChanged((meta) => setCurrentTrack(meta));
  }, []);

  // Dynamically crossfade biome ambient soundscape as player explores
  useEffect(() => {
    if (gameState !== 'playing') return;
    const biome = detectBiomeAtPosition(playerPos.x, playerPos.y, playerPos.z);
    ambientSoundscape.setBiome(biome);
  }, [gameState, playerPos.x, playerPos.y, playerPos.z]);

  // Auto-dismiss discovery banner
  useEffect(() => {
    if (!discoveryBanner) return;
    const timer = setTimeout(() => setDiscoveryBanner(null), 4000);
    return () => clearTimeout(timer);
  }, [discoveryBanner]);

  // Sync active block & blueprint selection to engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setActiveBlock(activeBlock);
    }
  }, [activeBlock]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setActiveBlueprint(activeBlueprint);
    }
  }, [activeBlueprint]);

  // Sync Time-Warp visual speed to 3D engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setTimeWarpVisual(timeWarpState.mode, timeWarpState.speedMultiplier);
    }
  }, [timeWarpState.mode, timeWarpState.speedMultiplier]);

  // Auto-expire timed Time-Warp effects
  useEffect(() => {
    if (timeWarpState.mode === 'normal' || !timeWarpState.expiresAt) return;

    const msLeft = timeWarpState.expiresAt - Date.now();
    if (msLeft <= 0) {
      const reset = createDefaultTimeWarpState(dimension.id);
      saveTimeWarpState(reset);
      setTimeWarpState(reset);
      return;
    }

    const timer = setTimeout(() => {
      const reset = createDefaultTimeWarpState(dimension.id);
      saveTimeWarpState(reset);
      setTimeWarpState(reset);
      setSocialNotice({
        title: 'Temporal Flow Restored',
        subtitle: `${dimension.name} returned to 1.0x standard time`,
      });
    }, msLeft + 100);
    return () => clearTimeout(timer);
  }, [timeWarpState.mode, timeWarpState.expiresAt, dimension.id, dimension.name]);

  // Auto-expire Void Rift 3x idle surge after 60 seconds
  useEffect(() => {
    if (!voidRiftBuff) return;
    const msLeft = voidRiftBuff.expiresAt - Date.now();
    if (msLeft <= 0) {
      setVoidRiftBuff(null);
      return;
    }
    const timer = setTimeout(() => {
      setVoidRiftBuff(null);
      setSocialNotice({
        title: 'Void Surge Dissipated',
        subtitle: 'Idle generation returned to standard harmonic output',
      });
    }, msLeft + 100);
    return () => clearTimeout(timer);
  }, [voidRiftBuff]);

  // Auto-expire Haunted Dimension Echo buff after 45 seconds
  useEffect(() => {
    if (!hauntedEchoBuff) return;
    const msLeft = hauntedEchoBuff.expiresAt - Date.now();
    if (msLeft <= 0) {
      setHauntedEchoBuff(null);
      return;
    }
    const timer = setTimeout(() => {
      setHauntedEchoBuff(null);
      setSocialNotice({
        title: 'Spectral Echo Faded',
        subtitle: 'Haunted resource generation bonus ended',
      });
    }, msLeft + 100);
    return () => clearTimeout(timer);
  }, [hauntedEchoBuff]);

  // Record per-loft structure snapshots for cross-loft Dimension Echoes
  useEffect(() => {
    recordLoftLayoutSnapshot(dimension);
  }, [dimension.id, dimension.name, dimension.structures]);

  // Synchronized Global Weather Event ticker + BroadcastChannel sync
  useEffect(() => {
    const syncWeather = () => {
      const current = getCurrentGlobalWeatherEvent();
      setGlobalWeatherEvent(current);
      engineRef.current?.setGlobalStormActive(current.isActive);
    };
    syncWeather();
    const interval = setInterval(syncWeather, 1000);
    const unsubscribe = subscribeGlobalWeatherBroadcast(syncWeather);
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // Expire Storm Shield when its duration ends
  useEffect(() => {
    if (stormShieldExpiresAt <= Date.now()) return;
    const msLeft = stormShieldExpiresAt - Date.now();
    const timer = setTimeout(() => {
      setStormShieldExpiresAt(0);
    }, msLeft + 50);
    return () => clearTimeout(timer);
  }, [stormShieldExpiresAt]);

  // Number key 1-9 & 0 quick-select hotbar shortcuts (disabled while Emote Wheel or modals are open)
  useEffect(() => {
    if (gameState !== 'playing') return;
    const anyModalOpen =
      showEmoteWheel ||
      showCrafting ||
      showLoftTerminal ||
      showPhysicsSettings ||
      showMessages ||
      showControls ||
      showAbout ||
      showDailyStreak ||
      showAchievements ||
      showJournal ||
      showDailyQuests ||
      showLeaderboard ||
      showCodeStudio ||
      showTradeModal ||
      showTimeWarpModal ||
      showSynthesizerModal ||
      showCosmicTransmuterModal ||
      Boolean(activeVoidRiftId) ||
      showBlueprints;
    if (anyModalOpen) return;

    const handleDigitHotbar = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (e.code === 'Digit0') {
        setActiveBlueprint(null);
        setActiveBlock(null);
        return;
      }

      const match = /^Digit([1-9])$/.exec(e.code);
      if (!match) return;

      const idx = Number(match[1]) - 1;
      const blockItems = getEffectiveBuildingCatalog().filter(
        (b) => b.category === 'block' || b.category === 'deco'
      );
      const selected = blockItems[idx];
      if (selected) {
        setActiveBlueprint(null);
        setActiveBlock((prev) => (prev?.id === selected.id ? null : selected));
        sound.playPlaceBlock();
      }
    };

    window.addEventListener('keydown', handleDigitHotbar);
    return () => window.removeEventListener('keydown', handleDigitHotbar);
  }, [
    gameState,
    showEmoteWheel,
    showCrafting,
    showLoftTerminal,
    showPhysicsSettings,
    showMessages,
    showControls,
    showAbout,
    showDailyStreak,
    showAchievements,
    showJournal,
    showDailyQuests,
    showLeaderboard,
    showCodeStudio,
    showTradeModal,
    showTimeWarpModal,
    showSynthesizerModal,
    showCosmicTransmuterModal,
    activeVoidRiftId,
    showBlueprints,
    registryVersion,
  ]);

  // Sync equipped tool to engine & persistence
  const handleEquipTool = (tool: CraftedTool) => {
    setEquippedTool(tool);
    localStorage.setItem('craftloft_equipped_tool', JSON.stringify(tool));
    if (engineRef.current) {
      engineRef.current.setEquippedTool(tool);
    }
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        toolsForgedCount: prev.stats.toolsForgedCount + 1,
      },
    }));
    advanceQuestRef.current({ type: 'craft_tool', amount: 1 });
  };

  // Warp or create dimension from Loft Terminal
  const handleSelectDimension = (newDim: DimensionConfig) => {
    setDimension(newDim);
    localStorage.setItem('craftloft_current_dimension', JSON.stringify(newDim));
    setTimeWarpState(loadTimeWarpState(newDim.id));
    if (engineRef.current) {
      engineRef.current.setDimension(newDim);
    }

    setAchievementState((prev) => {
      const visited = prev.stats.dimensionsVisited.includes(newDim.id)
        ? prev.stats.dimensionsVisited
        : [...prev.stats.dimensionsVisited, newDim.id];
      return {
        ...prev,
        stats: {
          ...prev.stats,
          dimensionsVisited: visited,
          customDimensionsCreated:
            prev.stats.customDimensionsCreated + (newDim.isCustom ? 1 : 0),
          godAscensionsCount:
            prev.stats.godAscensionsCount + (newDim.role === 'god' ? 1 : 0),
        },
      };
    });
  };

  // Modify environmental physics or skybox in current dimension
  const handleUpdateDimensionPhysics = (updatedDim: DimensionConfig) => {
    const prevDim = dimension;
    const gravityChanged = prevDim.gravity !== updatedDim.gravity;
    const atmosphereChanged =
      prevDim.skyTheme !== updatedDim.skyTheme ||
      prevDim.weather !== updatedDim.weather ||
      JSON.stringify(prevDim.skyboxConfig || {}) !== JSON.stringify(updatedDim.skyboxConfig || {});
    const ascendedToGod = prevDim.role !== 'god' && updatedDim.role === 'god';
    const anyModification =
      gravityChanged ||
      atmosphereChanged ||
      ascendedToGod ||
      prevDim.jumpForce !== updatedDim.jumpForce ||
      prevDim.playerSpeed !== updatedDim.playerSpeed;

    setDimension(updatedDim);
    localStorage.setItem('craftloft_current_dimension', JSON.stringify(updatedDim));
    if (engineRef.current) {
      engineRef.current.setDimension(updatedDim);
    }

    if (anyModification) {
      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          physicsModificationsCount: prev.stats.physicsModificationsCount + 1,
          gravityModified: prev.stats.gravityModified || gravityChanged,
          atmosphereModified: prev.stats.atmosphereModified || atmosphereChanged,
          godAscensionsCount: prev.stats.godAscensionsCount + (ascendedToGod ? 1 : 0),
        },
      }));
    }
  };

  // Claim offline rewards
  const handleClaimOffline = () => {
    if (!offlineStats) return;
    setResources((prev) => {
      const updated = { ...prev };
      for (const [k, v] of Object.entries(offlineStats.harvested)) {
        const key = k as keyof PlayerResources;
        updated[key] = (updated[key] || 0) + (v || 0);
      }
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    sound.playResourceHarvested();
    setOfflineStats(null);
  };

  const handleToggleMute = () => {
    const next = sound.toggleMute();
    setIsMuted(next);
  };

  const handleToggleOnline = () => {
    const next = !isOnline;
    setIsOnline(next);
    multiverseSync.setOnline(next);
  };

  const handleSaveBlueprint = (bp: BlueprintItem) => {
    setBlueprints((prev) => {
      const next = [bp, ...prev];
      saveBlueprints(next);
      return next;
    });
  };

  const handleDeleteBlueprint = (id: string) => {
    setBlueprints((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBlueprints(next);
      return next;
    });
    if (activeBlueprint?.id === id) {
      setActiveBlueprint(null);
    }
  };

  const handleSynthesizeInk = () => {
    if (
      resources.celestialEssence < INK_SYNTHESIS_COST.celestialEssence ||
      resources.aetherCrystals < INK_SYNTHESIS_COST.aetherCrystals
    ) {
      return;
    }
    setResources((prev) => {
      const updated: PlayerResources = {
        ...prev,
        celestialEssence: prev.celestialEssence - INK_SYNTHESIS_COST.celestialEssence,
        aetherCrystals: prev.aetherCrystals - INK_SYNTHESIS_COST.aetherCrystals,
        blueprintInk: (prev.blueprintInk || 0) + INK_SYNTHESIS_YIELD,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    sound.playCraftSuccess();
  };

  const handleQuickAction = (action: QuickActionType) => {
    if (
      action === 'mine' ||
      action === 'harvest' ||
      action === 'dig' ||
      action === 'pick' ||
      action === 'cycleView' ||
      action === 'upgradeStructure' ||
      action === 'repairStructure' ||
      action === 'dismantleStructure' ||
      action === 'enterVoidRift' ||
      action === 'absorbDimensionEcho'
    ) {
      engineRef.current?.executeQuickAction(action);
    } else if (action === 'clearPlacement' || action === 'equipMineTool') {
      setActiveBlock(null);
      setActiveBlueprint(null);
    } else if (action === 'openForge') {
      setShowCrafting(true);
    } else if (action === 'openBlueprints') {
      setShowBlueprints(true);
    } else if (action === 'openTradeKiosk') {
      setShowTradeModal(true);
    } else if (action === 'openMolecularSynthesizer') {
      setShowSynthesizerModal(true);
    } else if (action === 'openCosmicTransmuter') {
      setShowCosmicTransmuterModal(true);
    }
  };

  const handleResolveVoidRift = (result: {
    riftId: string;
    won: boolean;
    wagerResource: ResourceType;
    wagerAmount: number;
    bonusVoidShards: number;
  }) => {
    engineRef.current?.consumeVoidRift(result.riftId);

    if (result.won) {
      if (result.bonusVoidShards > 0) {
        setResources((prev) => {
          const updated: PlayerResources = {
            ...prev,
            voidShards: (prev.voidShards || 0) + result.bonusVoidShards,
          };
          localStorage.setItem('craftloft_resources', JSON.stringify(updated));
          return updated;
        });
      }
      setVoidRiftBuff({
        multiplier: 3,
        expiresAt: Date.now() + 60000,
      });
      setAchievementState((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          voidRiftsClearedCount: (prev.stats.voidRiftsClearedCount || 0) + 1,
        },
      }));
      sound.playCraftSuccess();
      setSocialNotice({
        title: '3x Void Surge Activated (60s)',
        subtitle: `All idle accumulation rates tripled + ${result.bonusVoidShards} Void Shards`,
      });
    } else {
      setResources((prev) => {
        const updated: PlayerResources = {
          ...prev,
          [result.wagerResource]: Math.max(0, (prev[result.wagerResource] || 0) - result.wagerAmount),
        };
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
      sound.playMiningHit('stone');
      setSocialNotice({
        title: 'Void Rift Collapsed',
        subtitle: `Lost ${result.wagerAmount} ${RESOURCE_META[result.wagerResource].label}`,
      });
    }
  };

  const handleMolecularSynthesize = (
    fromResource: ResourceType,
    fromAmount: number,
    toResource: ResourceType,
    toAmount: number
  ) => {
    if ((resources[fromResource] || 0) < fromAmount || toAmount <= 0) return;
    setResources((prev) => {
      const updated: PlayerResources = {
        ...prev,
        [fromResource]: Math.max(0, (prev[fromResource] || 0) - fromAmount),
        [toResource]: (prev[toResource] || 0) + toAmount,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        molecularSynthesesCount: (prev.stats.molecularSynthesesCount || 0) + 1,
      },
    }));
    sound.playCraftSuccess();
    setSocialNotice({
      title: 'Molecular Synthesis Complete',
      subtitle: `+${toAmount} ${RESOURCE_META[toResource].label} synthesized`,
    });
  };

  const handleCosmicTransmute = (result: {
    fromResource: ResourceType;
    fromAmount: number;
    toResource: ResourceType;
    toAmount: number;
    tierLabel: string;
    consolationEssence: number;
  }) => {
    if ((resources[result.fromResource] || 0) < result.fromAmount) return;
    setResources((prev) => {
      const updated: PlayerResources = {
        ...prev,
        [result.fromResource]: Math.max(
          0,
          (prev[result.fromResource] || 0) - result.fromAmount
        ),
        [result.toResource]: (prev[result.toResource] || 0) + result.toAmount,
        celestialEssence: (prev.celestialEssence || 0) + result.consolationEssence,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        cosmicTransmutationsCount: (prev.stats.cosmicTransmutationsCount || 0) + 1,
      },
    }));
    if (result.toAmount > 0) {
      sound.playCraftSuccess();
    } else {
      sound.playMiningHit('stone');
    }
    setSocialNotice({
      title: `Cosmic Transmuter: ${result.tierLabel}`,
      subtitle:
        result.toAmount > 0
          ? `Cycled ${result.fromAmount} ${RESOURCE_META[result.fromResource].label} → +${result.toAmount} ${RESOURCE_META[result.toResource].label}`
          : `Fizzled into +${result.consolationEssence} Celestial Essence dust`,
    });
  };

  const handleExecuteTrade = (
    fromResource: ResourceType,
    fromAmount: number,
    toResource: ResourceType,
    toAmount: number,
    label: string
  ) => {
    if ((resources[fromResource] || 0) < fromAmount || toAmount <= 0) return;
    setResources((prev) => {
      const updated: PlayerResources = {
        ...prev,
        [fromResource]: Math.max(0, (prev[fromResource] || 0) - fromAmount),
        [toResource]: (prev[toResource] || 0) + toAmount,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        tradesCompletedCount: (prev.stats.tradesCompletedCount || 0) + 1,
      },
    }));
    sound.playCraftSuccess();
    setSocialNotice({
      title: `Trade Complete: ${label}`,
      subtitle: `Received +${toAmount} ${RESOURCE_META[toResource].label}`,
    });
  };

  const handleActivateTimeWarp = (artifact: TimeWarpArtifactDef) => {
    if (!canAffordArtifact(resources, artifact)) return;

    // Calculate unwarped rates before applying burst so bursts work even during stasis
    const { rates: baseRates } = IdleManager.calculateIdleRates(
      dimension,
      equippedTool,
      activeQuestMultiplier,
      1
    );

    setResources((prev) => {
      const updated: PlayerResources = { ...prev };
      for (const [k, amt] of Object.entries(artifact.cost)) {
        if (!amt) continue;
        const key = k as keyof PlayerResources;
        updated[key] = Math.max(0, (updated[key] || 0) - amt);
      }

      if (artifact.instantBurstSeconds && artifact.instantBurstSeconds > 0) {
        for (const [k, rate] of Object.entries(baseRates)) {
          if (rate && rate > 0) {
            const key = k as keyof PlayerResources;
            updated[key] = (updated[key] || 0) + rate * artifact.instantBurstSeconds;
          }
        }
      }

      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });

    if (!artifact.instantBurstSeconds) {
      const nextState: TimeWarpState = {
        loftId: dimension.id,
        mode: artifact.mode,
        speedMultiplier: artifact.speedMultiplier,
        activeArtifactId: artifact.id,
        activeArtifactName: artifact.name,
        expiresAt:
          artifact.durationSeconds > 0
            ? Date.now() + artifact.durationSeconds * 1000
            : null,
        remainingPausedMs: null,
      };
      saveTimeWarpState(nextState);
      setTimeWarpState(nextState);
    }

    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        timeWarpsCraftedCount: (prev.stats.timeWarpsCraftedCount || 0) + 1,
      },
    }));
    sound.playCraftSuccess();
    setSocialNotice({
      title: `${artifact.name} Activated`,
      subtitle: artifact.instantBurstSeconds
        ? `Condensed +${artifact.instantBurstSeconds}s of idle output`
        : artifact.mode === 'paused'
        ? `${dimension.name} frozen in Temporal Stasis`
        : `${dimension.name} idle flow set to ${artifact.speedMultiplier}x`,
    });
  };

  const handleResumeNormalFlow = () => {
    const reset = createDefaultTimeWarpState(dimension.id);
    saveTimeWarpState(reset);
    setTimeWarpState(reset);
    sound.playPlaceBlock();
  };

  const handleCraftItem = (item: CraftableItemDef) => {
    for (const [k, amt] of Object.entries(item.cost)) {
      if ((resources[k as keyof PlayerResources] || 0) < (amt || 0)) {
        return;
      }
    }

    setResources((prev) => {
      const updated: PlayerResources = { ...prev };
      for (const [k, amt] of Object.entries(item.cost)) {
        if (!amt) continue;
        const key = k as keyof PlayerResources;
        updated[key] = Math.max(0, (updated[key] || 0) - amt);
      }
      if (item.rewards) {
        for (const [k, amt] of Object.entries(item.rewards)) {
          if (!amt) continue;
          const key = k as keyof PlayerResources;
          updated[key] = (updated[key] || 0) + amt;
        }
      }
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });

    if (item.speedSurgeSeconds) {
      engineRef.current?.grantSpeedSurge(item.speedSurgeSeconds);
    }

    if (item.unlockStructureId === 'cosmic_transmuter') {
      setIsTransmuterUnlocked(true);
      localStorage.setItem('craftloft_transmuter_unlocked', '1');
    }

    if (item.unlockStructureId) {
      const found = getEffectiveBuildingCatalog().find((b) => b.id === item.unlockStructureId);
      if (found) {
        setActiveBlueprint(null);
        setActiveBlock(found);
        setShowCrafting(false);
      }
    }

    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        itemsCraftedCount: (prev.stats.itemsCraftedCount || 0) + 1,
      },
    }));

    setSocialNotice({
      title: `Crafted: ${item.name}`,
      subtitle: item.speedSurgeSeconds
        ? `+80% movement surge active for ${item.speedSurgeSeconds}s`
        : item.unlockStructureId
        ? 'Blueprint armed in hand — Left-Click in world to place'
        : 'Added crafted yield to your dimensional reserves',
    });
  };

  const handleTriggerEmote = (emote: EmoteId) => {
    engineRef.current?.triggerEmote(emote);
    const def = EMOTE_CATALOG.find((e) => e.id === emote);
    setSocialNotice({
      title: `Emote: ${def?.label || emote}`,
      subtitle: isOnline ? 'Broadcasted to nearby travelers' : 'Performed in local loft',
    });
    advanceQuestRef.current({ type: 'perform_emote', amount: 1 });
  };

  const handleClaimDailyQuest = (questId: string) => {
    const { nextState, claimedQuest, grantedMaterials } = claimDailyQuestReward(
      dailyQuestState,
      questId
    );
    if (!claimedQuest) return;
    setDailyQuestState(nextState);
    sound.playCraftSuccess();

    if (grantedMaterials) {
      setResources((prev) => {
        const updated = { ...prev };
        for (const [k, v] of Object.entries(grantedMaterials)) {
          const key = k as keyof PlayerResources;
          updated[key] = (updated[key] || 0) + (v || 0);
        }
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const handleRefreshDailyQuests = () => {
    if (resources.celestialEssence < 15) return;
    setResources((prev) => {
      const updated = {
        ...prev,
        celestialEssence: prev.celestialEssence - 15,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    const nextSalt = questRefreshSalt + 1;
    setQuestRefreshSalt(nextSalt);
    const today = getTodayDateKey();
    const freshQuests = generateDailyQuests(dimension, today, nextSalt);
    const nextState: DailyQuestState = {
      ...dailyQuestState,
      dateKey: today,
      loftId: dimension.id,
      quests: freshQuests,
    };
    saveDailyQuestState(nextState);
    setDailyQuestState(nextState);
    sound.playPlaceBlock();
  };

  const handleActivateStormShield = () => {
    const isGod = dimension.role === 'god';
    if (!isGod && resources.celestialEssence < 10) {
      setSocialNotice({
        title: 'Insufficient Essence',
        subtitle: 'Need 10 Celestial Essence to deploy the Aether Storm Shield',
      });
      return;
    }
    if (!isGod) {
      setResources((prev) => {
        const updated = {
          ...prev,
          celestialEssence: Math.max(0, prev.celestialEssence - 10),
        };
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
    }
    const durationMs = 25_000;
    setStormShieldExpiresAt(Date.now() + durationMs);
    engineRef.current?.activateStormShield(durationMs);
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        stormsDefendedCount: (prev.stats.stormsDefendedCount || 0) + 1,
      },
    }));
    setSocialNotice({
      title: 'Aether Storm Shield Deployed (25s)',
      subtitle: 'Deflects lightning into +3 Celestial Essence surges!',
    });
  };

  const handleRepairAllStructures = () => {
    const damagedIds = Object.keys(structureIntegrity).filter(
      (id) => (structureIntegrity[id] ?? 100) < 100
    );
    if (damagedIds.length === 0) return;

    const stoneCost = resources.runicStone >= 5 && dimension.role !== 'god' ? 5 : 0;
    if (stoneCost > 0) {
      setResources((prev) => {
        const updated = {
          ...prev,
          runicStone: Math.max(0, prev.runicStone - stoneCost),
        };
        localStorage.setItem('craftloft_resources', JSON.stringify(updated));
        return updated;
      });
    }

    const repairedStructs = dimension.structures.filter((s) => damagedIds.includes(s.id));
    engineRef.current?.flashRepairEffect(repairedStructs);
    setStructureIntegrity({});
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        stormsDefendedCount: (prev.stats.stormsDefendedCount || 0) + 1,
      },
    }));
    setSocialNotice({
      title: `Repaired ${damagedIds.length} Structure${damagedIds.length > 1 ? 's' : ''}`,
      subtitle: 'All Loft extractors restored to 100% integrity',
    });
  };

  const handleTriggerGlobalStorm = () => {
    const ev = triggerManualGlobalAetherStorm(60_000);
    setGlobalWeatherEvent(ev);
    engineRef.current?.setGlobalStormActive(true);
    sound.playWarp();
    setSocialNotice({
      title: 'Global Aether Storm Summoned!',
      subtitle: '2x Harvest Rates across all Lofts — Defend structures from lightning!',
    });
  };

  const handleClaimDailyStreak = () => {
    const { nextState, claimedTier } = claimDailyStreakCheckIn(dailyStreakState);
    if (!claimedTier) return;
    setDailyStreakState(nextState);
    setResources((prev) => {
      const updated = {
        ...prev,
        celestialEssence: (prev.celestialEssence || 0) + claimedTier.bonusEssence,
        voidShards: (prev.voidShards || 0) + claimedTier.bonusVoidShards,
      };
      localStorage.setItem('craftloft_resources', JSON.stringify(updated));
      return updated;
    });
    setAchievementState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        dailyStreakBest: Math.max(prev.stats.dailyStreakBest || 0, nextState.streakDays),
      },
    }));
    sound.playCraftSuccess();
    setSocialNotice({
      title: `Day ${nextState.streakDays} Streak Claimed!`,
      subtitle: `${claimedTier.essenceMultiplier.toFixed(2)}x Celestial Essence Multiplier Active (+${claimedTier.bonusEssence} Essence)`,
    });
  };

  const damagedStructuresCount = dimension.structures.filter(
    (s) => (structureIntegrity[s.id] ?? 100) < 100
  ).length;
  const offlineStructuresCount = dimension.structures.filter(
    (s) => (structureIntegrity[s.id] ?? 100) <= 0
  ).length;
  const stormShieldActive = stormShieldExpiresAt > Date.now();

  const dailyQuestsCompletedCount = dailyQuestState.quests.filter((q) => q.completed).length;
  const hasClaimableQuests = dailyQuestState.quests.some((q) => q.completed && !q.claimed);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#06080d]">
      {/* Isolated WebGL Canvas Container (No React state ever tears this down) */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

      {/* Title Screen Shell */}
      {gameState === 'title' && (
        <TitleScreen
          onStartGame={() => {
            ambientSoundscape.start(detectBiomeAtPosition(playerPos.x, playerPos.y, playerPos.z));
            setGameState('playing');
          }}
          onOpenControls={() => setShowControls(true)}
          onOpenAbout={() => setShowAbout(true)}
        />
      )}

      {/* In-Game HUD (Zero-occlusion layout) */}
      {gameState === 'playing' && (
        <GameHUD
          dimension={dimension}
          resources={resources}
          resourceHistory={resourceHistory}
          idleRates={idleRates}
          equippedTool={equippedTool}
          activeBlock={activeBlock}
          onSelectBlock={(b) => {
            if (b) setActiveBlueprint(null);
            setActiveBlock(b);
          }}
          activeBlueprint={activeBlueprint}
          onClearBlueprint={() => setActiveBlueprint(null)}
          onOpenBlueprints={() => setShowBlueprints(true)}
          cameraViewMode={cameraViewMode}
          onCycleViewMode={() => engineRef.current?.cycleCameraView()}
          currentTrack={currentTrack}
          onOpenEmoteWheel={() => setShowEmoteWheel((prev) => !prev)}
          onOpenDailyQuests={() => setShowDailyQuests(true)}
          dailyQuestsCompletedCount={dailyQuestsCompletedCount}
          dailyQuestsTotalCount={dailyQuestState.quests.length}
          hasClaimableQuests={hasClaimableQuests}
          activeMultiplier={dailyQuestState.activeMultiplier}
          targetInfo={targetInfo}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          isOnline={isOnline}
          onToggleOnline={handleToggleOnline}
          unlockedAchievementsCount={Object.keys(achievementState.unlockedAt).length}
          totalAchievementsCount={ACHIEVEMENT_CATALOG.length}
          onOpenAchievements={() => setShowAchievements(true)}
          discoveredBiomesCount={
            (discoveryStore[dimension.id] || createInitialLoftRecord(dimension))
              .unlockedBiomes.length
          }
          totalBiomesCount={BIOME_CODEX.length}
          onOpenJournal={() => setShowJournal(true)}
          onOpenCrafting={() => setShowCrafting(true)}
          onOpenLoftTerminal={() => setShowLoftTerminal(true)}
          onOpenPhysicsSettings={() => setShowPhysicsSettings(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenCodeStudio={() => setShowCodeStudio(true)}
          onOpenTrade={() => setShowTradeModal(true)}
          onOpenSynthesizer={() => setShowSynthesizerModal(true)}
          onOpenCosmicTransmuter={() => setShowCosmicTransmuterModal(true)}
          onOpenTimeWarp={() => setShowTimeWarpModal(true)}
          timeWarpState={timeWarpState}
          voidRiftBuff={voidRiftBuff}
          hauntedEchoBuff={hauntedEchoBuff}
          onOpenMessages={() => setShowMessages(true)}
          onOpenControls={() => setShowControls(true)}
          onOpenAbout={() => setShowAbout(true)}
          onOpenDailyStreak={() => setShowDailyStreak(true)}
          dailyStreakState={dailyStreakState}
          dailyStreakClaimable={dailyStreakClaimable}
          dailyEssenceMultiplier={dailyEssenceMultiplier}
          globalWeatherEvent={globalWeatherEvent}
          stormShieldActive={stormShieldActive}
          damagedStructuresCount={damagedStructuresCount}
          offlineStructuresCount={offlineStructuresCount}
          onActivateStormShield={handleActivateStormShield}
          onRepairAllStructures={handleRepairAllStructures}
          onTriggerGlobalStorm={handleTriggerGlobalStorm}
          playerPos={playerPos}
          headingDegrees={headingDegrees}
          currentBiomeId={detectBiomeAtPosition(playerPos.x, playerPos.y, playerPos.z)}
          registryVersion={registryVersion}
        />
      )}

      {/* Infinite Tool Crafter & Items Modal */}
      {showCrafting && (
        <CraftingModal
          resources={resources}
          equippedTool={equippedTool}
          onEquipTool={handleEquipTool}
          onCraftItem={handleCraftItem}
          onDeductResources={(cost) => {
            setResources((prev) => {
              const updated = { ...prev };
              for (const [res, amt] of Object.entries(cost)) {
                const key = res as keyof PlayerResources;
                updated[key] = Math.max(0, (updated[key] || 0) - (amt || 0));
              }
              localStorage.setItem('craftloft_resources', JSON.stringify(updated));
              return updated;
            });
          }}
          onOpenCodeStudio={() => setShowCodeStudio(true)}
          onClose={() => setShowCrafting(false)}
        />
      )}

      {/* Multiverse Loft Terminal Modal */}
      {showLoftTerminal && (
        <LoftTerminalModal
          currentDimension={dimension}
          onSelectDimension={handleSelectDimension}
          onOpenCodeStudio={() => setShowCodeStudio(true)}
          onClose={() => setShowLoftTerminal(false)}
        />
      )}

      {/* Environmental Physics & Skybox Visualizer Modal */}
      {showPhysicsSettings && (
        <DimensionPhysicsModal
          dimension={dimension}
          onUpdateDimension={handleUpdateDimensionPhysics}
          onClose={() => setShowPhysicsSettings(false)}
        />
      )}

      {/* Multiverse Leaderboard Modal */}
      {showLeaderboard && (
        <LeaderboardModal
          dimension={dimension}
          resources={resources}
          structuresBuiltCount={achievementState.stats.structuresBuiltCount}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {/* Code-Based Lofts, Items & Tools Studio */}
      {showCodeStudio && (
        <CodeStudioModal
          currentDimension={dimension}
          onApplyLoftCode={handleSelectDimension}
          onCatalogUpdated={() => {
            setRegistryVersion((v) => v + 1);
            engineRef.current?.rebuildPlacedStructures();
          }}
          onClose={() => setShowCodeStudio(false)}
        />
      )}

      {/* Multiverse Message Runes Modal */}
      {showMessages && (
        <MultiverseMessageModal
          dimension={dimension}
          playerPos={playerPos}
          onRewardEssence={(amt) => {
            setResources((prev) => ({
              ...prev,
              celestialEssence: prev.celestialEssence + amt,
            }));
          }}
          onClose={() => setShowMessages(false)}
        />
      )}

      {/* Offline Idle Welcome Modal */}
      {offlineStats && (
        <OfflineWelcomeModal stats={offlineStats} onClaim={handleClaimOffline} />
      )}

      {/* Achievements & Visual Badges Modal */}
      {showAchievements && (
        <AchievementsModal
          achievementState={achievementState}
          resources={resources}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {/* Discovery Journal Modal */}
      {showJournal && (
        <DiscoveryJournalModal
          dimension={dimension}
          record={discoveryStore[dimension.id] || createInitialLoftRecord(dimension)}
          playerPos={playerPos}
          onWarpToCoordinates={(x, z) => engineRef.current?.teleportTo(x, z)}
          onClose={() => setShowJournal(false)}
        />
      )}

      {/* Newly Unlocked Badge Notification */}
      {gameState === 'playing' && toastQueue.length > 0 && (
        <AchievementToast
          achievement={toastQueue[0]}
          onClickOpen={() => {
            setToastQueue((prev) => prev.slice(1));
            setShowAchievements(true);
          }}
          onDismiss={() => setToastQueue((prev) => prev.slice(1))}
        />
      )}

      {/* Discovery Journal Banner (when no achievement toast is occupying top-center) */}
      {gameState === 'playing' && toastQueue.length === 0 && discoveryBanner && (
        <div
          onClick={() => {
            setDiscoveryBanner(null);
            setShowJournal(true);
          }}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto cursor-pointer bg-slate-900 border border-emerald-500/60 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <div>
            <div className="font-cinzel text-xs font-bold text-white">
              {discoveryBanner.title}
            </div>
            <div className="text-[11px] text-emerald-300">
              {discoveryBanner.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Blueprints Library Modal */}
      {showBlueprints && (
        <BlueprintModal
          dimension={dimension}
          resources={resources}
          blueprints={blueprints}
          activeBlueprint={activeBlueprint}
          onSaveBlueprint={handleSaveBlueprint}
          onDeleteBlueprint={handleDeleteBlueprint}
          onSelectBlueprintForDeploy={(bp) => {
            if (bp) setActiveBlock(null);
            setActiveBlueprint(bp);
          }}
          onSynthesizeInk={handleSynthesizeInk}
          onClose={() => setShowBlueprints(false)}
        />
      )}

      {/* Social Emote & Quest Completion Toast */}
      {gameState === 'playing' && toastQueue.length === 0 && !discoveryBanner && socialNotice && (
        <div
          onClick={() => {
            if (socialNotice.action === 'quests') {
              setShowDailyQuests(true);
            }
            setSocialNotice(null);
          }}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto cursor-pointer bg-slate-900 border border-cyan-500/60 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3"
        >
          <div>
            <div className="font-cinzel text-xs font-bold text-white">
              {socialNotice.title}
            </div>
            <div className="text-[11px] text-cyan-300">
              {socialNotice.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Emote Wheel Overlay */}
      {gameState === 'playing' && showEmoteWheel && (
        <EmoteWheel
          onSelectEmote={handleTriggerEmote}
          onClose={() => setShowEmoteWheel(false)}
        />
      )}

      {/* Daily Loft Quests Modal */}
      {showDailyQuests && (
        <DailyQuestModal
          dimension={dimension}
          questState={dailyQuestState}
          resources={resources}
          onClaimQuest={handleClaimDailyQuest}
          onRefreshQuests={handleRefreshDailyQuests}
          onClose={() => setShowDailyQuests(false)}
        />
      )}

      {/* Right-Click Context Quick Actions Menu */}
      {gameState === 'playing' && quickActionContext && (
        <QuickActionMenu
          context={quickActionContext}
          hasActivePlacement={Boolean(activeBlock || activeBlueprint)}
          onAction={handleQuickAction}
          onClose={() => setQuickActionContext(null)}
        />
      )}

      {/* Dimension Trade Kiosk Modal */}
      {showTradeModal && (
        <DimensionTradeModal
          dimension={dimension}
          resources={resources}
          unlockedBiomes={
            (discoveryStore[dimension.id] || createInitialLoftRecord(dimension)).unlockedBiomes
          }
          onExecuteTrade={handleExecuteTrade}
          onClose={() => setShowTradeModal(false)}
        />
      )}

      {/* Time-Warp Artifact Crafting Modal */}
      {showTimeWarpModal && (
        <TimeWarpModal
          dimension={dimension}
          resources={resources}
          idleRates={idleRates}
          timeWarpState={timeWarpState}
          onActivateArtifact={handleActivateTimeWarp}
          onResumeNormalFlow={handleResumeNormalFlow}
          onClose={() => setShowTimeWarpModal(false)}
        />
      )}

      {/* Unstable Void Rift High-Stakes Mini-Game */}
      {activeVoidRiftId && (
        <VoidRiftModal
          riftId={activeVoidRiftId}
          resources={resources}
          idleRates={idleRates}
          onResolve={handleResolveVoidRift}
          onClose={() => setActiveVoidRiftId(null)}
        />
      )}

      {/* Molecular Synthesizer Conversion Modal */}
      {showSynthesizerModal && (
        <MolecularSynthesizerModal
          dimension={dimension}
          resources={resources}
          onSynthesize={handleMolecularSynthesize}
          onBuildStation={() => {
            const found = getEffectiveBuildingCatalog().find(
              (b) => b.id === 'molecular_synthesizer'
            );
            if (found) {
              setActiveBlueprint(null);
              setActiveBlock(found);
            }
          }}
          onClose={() => setShowSynthesizerModal(false)}
        />
      )}

      {/* Cosmic Transmuter 5:1 High-Variance Modal */}
      {showCosmicTransmuterModal && (
        <CosmicTransmuterModal
          dimension={dimension}
          resources={resources}
          isTransmuterUnlocked={isTransmuterUnlocked}
          onCraftTransmuter={(item) => {
            handleCraftItem(item);
            setIsTransmuterUnlocked(true);
            localStorage.setItem('craftloft_transmuter_unlocked', '1');
          }}
          onBuildTransmuter={() => {
            const found = getEffectiveBuildingCatalog().find(
              (b) => b.id === 'cosmic_transmuter'
            );
            if (found) {
              setActiveBlueprint(null);
              setActiveBlock(found);
            }
          }}
          onTransmute={handleCosmicTransmute}
          onClose={() => setShowCosmicTransmuterModal(false)}
        />
      )}

      {/* Daily Login Streak Modal */}
      {showDailyStreak && (
        <DailyStreakModal
          streakState={dailyStreakState}
          onClaimCheckIn={handleClaimDailyStreak}
          onClose={() => setShowDailyStreak(false)}
        />
      )}

      {/* About CRAFT LOFT Modal */}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}

      {/* Controls & Codex Modal */}
      {showControls && <ControlsModal onClose={() => setShowControls(false)} />}
    </div>
  );
}
