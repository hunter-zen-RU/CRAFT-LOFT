import React, { useState } from 'react';
import { X, Wand2, Sparkles, ShieldAlert, Code2, Package, Zap } from 'lucide-react';
import {
  CraftableItemDef,
  CraftedTool,
  PlayerResources,
  ToolCore,
  ToolHandle,
  ToolRune,
} from '../types/game';
import { CRAFTABLE_ITEMS, IdleManager } from '../game/idleManager';
import { RESOURCE_META } from '../game/dimensionTrade';
import {
  getEffectiveToolCores,
  getEffectiveToolHandles,
  getEffectiveToolRunes,
} from '../game/customRegistry';
import { sound } from '../game/audio';

interface CraftingModalProps {
  resources: PlayerResources;
  equippedTool: CraftedTool | null;
  onEquipTool: (tool: CraftedTool) => void;
  onCraftItem?: (item: CraftableItemDef) => void;
  onDeductResources: (cost: Partial<PlayerResources>) => void;
  onOpenCodeStudio?: () => void;
  onClose: () => void;
}

export const CraftingModal: React.FC<CraftingModalProps> = ({
  resources,
  equippedTool,
  onEquipTool,
  onCraftItem,
  onDeductResources,
  onOpenCodeStudio,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'forge' | 'items'>('forge');
  const toolCores = getEffectiveToolCores();
  const toolHandles = getEffectiveToolHandles();
  const toolRunes = getEffectiveToolRunes();

  const [selectedCore, setSelectedCore] = useState<ToolCore>(toolCores[0]);
  const [selectedHandle, setSelectedHandle] = useState<ToolHandle>(toolHandles[0]);
  const [selectedRune, setSelectedRune] = useState<ToolRune>(toolRunes[0]);

  // Combined total cost
  const totalCost: Partial<PlayerResources> = {};
  const addCost = (cost: Partial<PlayerResources>) => {
    for (const [k, v] of Object.entries(cost)) {
      const key = k as keyof PlayerResources;
      totalCost[key] = (totalCost[key] || 0) + (v || 0);
    }
  };
  addCost(selectedCore.cost);
  addCost(selectedHandle.cost);
  addCost(selectedRune.cost);

  // Check if affordable
  let canAfford = true;
  for (const [k, v] of Object.entries(totalCost)) {
    const key = k as keyof PlayerResources;
    if ((resources[key] || 0) < (v || 0)) {
      canAfford = false;
      break;
    }
  }

  // Preview crafted stats
  const previewTool = IdleManager.forgeTool(selectedCore, selectedHandle, selectedRune);

  const handleCraft = () => {
    if (!canAfford) return;
    onDeductResources(totalCost);
    const newTool = IdleManager.forgeTool(selectedCore, selectedHandle, selectedRune);
    onEquipTool(newTool);
    sound.playCraftSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-500/50 flex items-center justify-center text-purple-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Infinite Celestial Tool Forge
              </h2>
              <p className="text-xs text-slate-400">
                Synthesize elemental cores, ergonomic shafts, and cosmic runes into infinite custom tools.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenCodeStudio && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCodeStudio();
                }}
                className="px-3 py-1.5 rounded-xl bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Customize Parts</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <button
            onClick={() => setActiveTab('forge')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
              activeTab === 'forge'
                ? 'bg-purple-500/20 text-purple-200 border border-purple-400/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Infinite Tool Forge ({toolCores.length}×{toolHandles.length}×{toolRunes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('items')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
              activeTab === 'items'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Craftable Items & Relics ({CRAFTABLE_ITEMS.length})</span>
          </button>
        </div>

        {/* Tab 1: 3 Step Selection Grid */}
        {activeTab === 'forge' && (
        <>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Core Selection */}
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <span>1. Elemental Core</span>
            </span>
            <div className="flex flex-col gap-2">
              {toolCores.map((core) => {
                const isSelected = selectedCore.id === core.id;
                return (
                  <button
                    key={core.id}
                    onClick={() => setSelectedCore(core)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-cyan-950/40 border-cyan-400 text-white shadow-md'
                        : 'bg-slate-800/60 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{core.name}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: core.color }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{core.desc}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-cyan-300 font-mono-num">
                      <span>x{core.bonusMiningSpeed} Mining</span>
                      <span>•</span>
                      <span>+{core.bonusReach}m Reach</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Handle / Chassis Selection */}
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <span>2. Haft & Chassis</span>
            </span>
            <div className="flex flex-col gap-2">
              {toolHandles.map((handle) => {
                const isSelected = selectedHandle.id === handle.id;
                return (
                  <button
                    key={handle.id}
                    onClick={() => setSelectedHandle(handle)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-amber-950/40 border-amber-400 text-white shadow-md'
                        : 'bg-slate-800/60 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{handle.name}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: handle.color }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{handle.desc}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-amber-300 font-mono-num">
                      <span>x{handle.efficiencyMultiplier} Power</span>
                      <span>•</span>
                      <span className="capitalize">{handle.durabilityStyle}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Cosmic Rune Perk */}
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
              <span>3. Cosmic Rune</span>
            </span>
            <div className="flex flex-col gap-2">
              {toolRunes.map((rune) => {
                const isSelected = selectedRune.id === rune.id;
                return (
                  <button
                    key={rune.id}
                    onClick={() => setSelectedRune(rune)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-purple-950/40 border-purple-400 text-white shadow-md'
                        : 'bg-slate-800/60 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{rune.name}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: rune.color }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{rune.desc}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-purple-300 font-medium">
                      <span>{rune.perkDescription}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resulting Tool Preview Banner & Cost */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-950 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-indigo-300 uppercase font-semibold">
                Synthesized Outcome
              </div>
              <h3 className="font-cinzel text-base font-bold text-white">
                {previewTool.name}
              </h3>
              <div className="text-xs text-slate-300 flex items-center gap-3 mt-0.5">
                <span>Power: <b className="text-cyan-400">{previewTool.miningPower}</b></span>
                <span>Reach: <b className="text-cyan-400">{previewTool.reachDistance}m</b></span>
                <span>Speed: <b className="text-cyan-400">{previewTool.swingSpeed}x</b></span>
                <span className="text-purple-400">{previewTool.perkDesc}</span>
              </div>
            </div>
          </div>

          {/* Synthesis Cost & Button */}
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[11px] text-slate-400">Total Synthesis Cost</span>
              <div className="flex items-center gap-2 text-xs font-mono-num font-semibold">
                {Object.entries(totalCost).map(([res, cost]) => {
                  const hasEnough = (resources[res as keyof PlayerResources] || 0) >= (cost || 0);
                  return (
                    <span
                      key={res}
                      className={hasEnough ? 'text-slate-300' : 'text-rose-400 font-bold'}
                    >
                      {cost} {res.replace('celestial', '').replace('aether', '')}
                    </span>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleCraft}
              disabled={!canAfford}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow-lg transition ${
                canAfford
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              }`}
            >
              {canAfford ? (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Forge & Equip</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <span>Insufficient Resources</span>
                </>
              )}
            </button>
          </div>
        </div>
        </>
        )}

        {/* Tab 2: Craftable Items, Tonics & Relics */}
        {activeTab === 'items' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CRAFTABLE_ITEMS.map((item) => {
              let itemAffordable = true;
              for (const [k, v] of Object.entries(item.cost)) {
                if ((resources[k as keyof PlayerResources] || 0) < (v || 0)) {
                  itemAffordable = false;
                  break;
                }
              }

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.accentColor }}
                        />
                        <h3 className="font-cinzel text-sm font-bold text-white truncate">
                          {item.name}
                        </h3>
                      </div>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300 shrink-0">
                        {item.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed mb-3">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(item.cost).map(([resKey, costAmt]) => {
                        if (!costAmt) return null;
                        const key = resKey as keyof PlayerResources;
                        const owned = Math.floor(resources[key] || 0);
                        const ok = owned >= costAmt;
                        const meta = RESOURCE_META[key];
                        return (
                          <span
                            key={key}
                            className={`text-[11px] font-mono-num px-2 py-0.5 rounded bg-slate-950 border ${
                              ok
                                ? 'border-slate-700 text-slate-200'
                                : 'border-rose-500/40 text-rose-300'
                            }`}
                          >
                            {owned}/{costAmt} {meta?.label || key}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    disabled={!itemAffordable}
                    onClick={() => {
                      if (!itemAffordable) return;
                      onCraftItem?.(item);
                      sound.playCraftSuccess();
                    }}
                    className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      itemAffordable
                        ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-100 cursor-pointer'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {item.speedSurgeSeconds ? (
                      <Zap className="w-3.5 h-3.5" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {item.speedSurgeSeconds
                        ? 'Brew & Activate Surge'
                        : item.unlockStructureId
                        ? 'Assemble & Equip Blueprint'
                        : 'Craft Item'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
