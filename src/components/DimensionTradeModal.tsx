import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Lock,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  BiomeId,
  DimensionConfig,
  PlayerResources,
  ResourceType,
} from '../types/game';
import { BIOME_CODEX } from '../game/discoveryJournal';
import {
  calculateCustomBarterOutput,
  calculateRouteOutput,
  canAffordTrade,
  computeTradeScaling,
  RESOURCE_META,
  TRADE_ROUTES,
} from '../game/dimensionTrade';

interface DimensionTradeModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  unlockedBiomes: BiomeId[];
  onExecuteTrade: (
    fromResource: ResourceType,
    fromAmount: number,
    toResource: ResourceType,
    toAmount: number,
    label: string
  ) => void;
  onClose: () => void;
}

const RESOURCE_KEYS: ResourceType[] = [
  'aetherWood',
  'runicStone',
  'celestialEssence',
  'aetherCrystals',
  'pyriteOre',
  'blueprintInk',
  'voidShards',
];

export const DimensionTradeModal: React.FC<DimensionTradeModalProps> = ({
  dimension,
  resources,
  unlockedBiomes,
  onExecuteTrade,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'routes' | 'custom'>('routes');
  const [batchSize, setBatchSize] = useState<1 | 5 | 10>(1);

  // Custom Surplus Converter state
  const [fromResource, setFromResource] = useState<ResourceType>('aetherWood');
  const [toResource, setToResource] = useState<ResourceType>('voidShards');
  const [customFromAmount, setCustomFromAmount] = useState<number>(20);

  // Check if current Loft has a placed Trade Kiosk (and max level)
  const kiosks = useMemo(
    () => dimension.structures.filter((s) => s.typeId === 'trade_kiosk'),
    [dimension.structures]
  );
  const hasKiosk = kiosks.length > 0;
  const kioskMaxLevel = kiosks.reduce((max, k) => Math.max(max, k.level || 1), 1);

  const scaling = useMemo(
    () => computeTradeScaling(unlockedBiomes, hasKiosk, kioskMaxLevel),
    [unlockedBiomes, hasKiosk, kioskMaxLevel]
  );

  const customOutAmount = calculateCustomBarterOutput(
    fromResource,
    toResource,
    customFromAmount,
    scaling.totalMultiplier
  );
  const canExecuteCustom =
    fromResource !== toResource &&
    customOutAmount > 0 &&
    canAffordTrade(resources, fromResource, customFromAmount);

  const setSurplusRatio = (ratio: number) => {
    const owned = Math.floor(resources[fromResource] || 0);
    setCustomFromAmount(Math.max(1, Math.floor(owned * ratio)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                  Dimension Trade Exchange
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">
                  {dimension.name}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Exchange surplus local resources for rare celestial materials. Rates scale with discovered biomes & Kiosk level.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Biome & Kiosk Scaling Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Biome Discovery Bonus
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                {scaling.discoveredCount}/{BIOME_CODEX.length} Biomes Charted
              </div>
            </div>
            <span className="font-mono-num text-sm font-bold text-emerald-300">
              {scaling.biomeMultiplier.toFixed(2)}x
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Trade Kiosk Resonance
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                {hasKiosk ? `Active Kiosk (Lv.${kioskMaxLevel})` : 'Build Kiosk for +20%'}
              </div>
            </div>
            <span
              className={`font-mono-num text-sm font-bold ${
                hasKiosk ? 'text-amber-300' : 'text-slate-500'
              }`}
            >
              {scaling.kioskMultiplier.toFixed(2)}x
            </span>
          </div>

          <div className="bg-slate-950 border border-amber-500/40 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                Total Exchange Yield
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Combined Trade Rate
              </div>
            </div>
            <span className="font-mono-num text-base font-bold text-amber-300">
              {scaling.totalMultiplier.toFixed(2)}x
            </span>
          </div>
        </div>

        {/* Navigation Tabs + Batch Controls */}
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('routes')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
                activeTab === 'routes'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Biome Caravan Routes</span>
            </button>

            <button
              onClick={() => setActiveTab('custom')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
                activeTab === 'custom'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Custom Surplus Converter</span>
            </button>
          </div>

          {activeTab === 'routes' && (
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs">
              <span className="text-[10px] text-slate-400 px-1.5 uppercase font-semibold">
                Batch:
              </span>
              {([1, 5, 10] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setBatchSize(b)}
                  className={`px-2 py-0.5 rounded font-mono-num font-semibold transition ${
                    batchSize === b
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {b}x
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab 1: Cross-Biome Trade Routes */}
        {activeTab === 'routes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {TRADE_ROUTES.map((route) => {
              const biomeMeta = BIOME_CODEX.find((b) => b.id === route.originBiome);
              const biomeUnlocked = unlockedBiomes.includes(route.originBiome);
              const fromMeta = RESOURCE_META[route.fromResource];
              const toMeta = RESOURCE_META[route.toResource];

              const totalCost = route.fromAmount * batchSize;
              // Routes whose origin biome is discovered grant an extra +20% native alignment
              const routeMultiplier = scaling.totalMultiplier * (biomeUnlocked ? 1.2 : 1.0);
              const totalOutput = calculateRouteOutput(
                route.baseToAmount,
                batchSize,
                routeMultiplier
              );
              const owned = Math.floor(resources[route.fromResource] || 0);
              const affordable = canAffordTrade(resources, route.fromResource, totalCost);

              return (
                <div
                  key={route.id}
                  className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-cinzel text-sm font-bold text-white truncate">
                        {route.name}
                      </h3>
                      <span
                        className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-950 border border-slate-700 flex items-center gap-1 shrink-0"
                        style={{ color: biomeMeta?.accentColor || '#38bdf8' }}
                      >
                        {biomeUnlocked ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-500" />
                        )}
                        <span>{biomeMeta?.name || route.originBiome}</span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed mb-3">
                      {route.description}
                    </p>

                    <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase text-slate-500 font-semibold">
                          Give ({owned} owned)
                        </span>
                        <span
                          className="font-mono-num font-bold"
                          style={{ color: fromMeta.color }}
                        >
                          {totalCost} {fromMeta.label}
                        </span>
                      </div>

                      <ArrowLeftRight className="w-4 h-4 text-slate-500 shrink-0" />

                      <div className="flex flex-col text-right">
                        <span className="text-[10px] uppercase text-slate-500 font-semibold">
                          Receive {biomeUnlocked ? '(+20% Biome Link)' : ''}
                        </span>
                        <span
                          className="font-mono-num font-bold"
                          style={{ color: toMeta.color }}
                        >
                          +{totalOutput} {toMeta.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!affordable}
                    onClick={() =>
                      onExecuteTrade(
                        route.fromResource,
                        totalCost,
                        route.toResource,
                        totalOutput,
                        route.name
                      )
                    }
                    className={`w-full py-2 rounded-lg text-xs font-semibold transition ${
                      affordable
                        ? 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 cursor-pointer'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {affordable ? 'Execute Trade' : `Need ${totalCost - owned} More ${fromMeta.label}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Custom Surplus Converter */}
        {activeTab === 'custom' && (
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Source Resource */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Surplus Material to Offer
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {RESOURCE_KEYS.map((key) => {
                    const meta = RESOURCE_META[key];
                    const selected = fromResource === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setFromResource(key)}
                        className={`px-2.5 py-2 rounded-lg border text-left text-xs transition ${
                          selected
                            ? 'bg-cyan-500/20 border-cyan-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="font-semibold truncate" style={{ color: meta.color }}>
                          {meta.label}
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-400">
                          Owned: {Math.floor(resources[key] || 0)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Resource */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Target Material to Receive
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {RESOURCE_KEYS.map((key) => {
                    const meta = RESOURCE_META[key];
                    const selected = toResource === key;
                    const disabled = key === fromResource;
                    return (
                      <button
                        key={key}
                        disabled={disabled}
                        onClick={() => setToResource(key)}
                        className={`px-2.5 py-2 rounded-lg border text-left text-xs transition ${
                          disabled
                            ? 'bg-slate-900/40 border-slate-800/50 text-slate-600 cursor-not-allowed'
                            : selected
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="font-semibold truncate" style={{ color: disabled ? '#475569' : meta.color }}>
                          {meta.label}
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-400">
                          Rarity: {meta.rarityWeight.toFixed(1)}x
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Amount Controls & Execution */}
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300 font-semibold">Offer Amount:</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Math.floor(resources[fromResource] || 0))}
                    value={customFromAmount}
                    onChange={(e) => setCustomFromAmount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-24 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono-num text-xs focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {[0.1, 0.25, 0.5, 1.0].map((r) => (
                    <button
                      key={r}
                      onClick={() => setSurplusRatio(r)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono-num text-slate-200 transition"
                    >
                      {Math.round(r * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-4 py-3">
                <div className="text-xs">
                  <span className="text-slate-400">Converting </span>
                  <span
                    className="font-mono-num font-bold"
                    style={{ color: RESOURCE_META[fromResource].color }}
                  >
                    {customFromAmount} {RESOURCE_META[fromResource].label}
                  </span>
                  <span className="text-slate-400"> → </span>
                  <span
                    className="font-mono-num font-bold"
                    style={{ color: RESOURCE_META[toResource].color }}
                  >
                    +{customOutAmount} {RESOURCE_META[toResource].label}
                  </span>
                </div>

                <button
                  disabled={!canExecuteCustom}
                  onClick={() =>
                    onExecuteTrade(
                      fromResource,
                      customFromAmount,
                      toResource,
                      customOutAmount,
                      'Custom Surplus Exchange'
                    )
                  }
                  className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                    canExecuteCustom
                      ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 cursor-pointer'
                      : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Convert Resources</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
