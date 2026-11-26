import React, { useState } from 'react';
import {
  X,
  Code2,
  Globe,
  Layers,
  Pickaxe,
  Play,
  RotateCcw,
  Plus,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { BuildingBlockDef, DimensionConfig } from '../types/game';
import {
  getEffectiveBuildingCatalog,
  getEffectiveToolCores,
  getEffectiveToolHandles,
  getEffectiveToolRunes,
  resetCustomBlocks,
  resetCustomToolParts,
  saveCustomBlocks,
  saveCustomLoft,
  saveCustomToolParts,
  validateCustomBlockList,
  validateCustomLoftCode,
  validateCustomToolBundle,
} from '../game/customRegistry';
import { sound } from '../game/audio';

interface CodeStudioModalProps {
  currentDimension: DimensionConfig;
  onApplyLoftCode: (loft: DimensionConfig) => void;
  onCatalogUpdated: () => void;
  onClose: () => void;
}

const SAMPLE_CUSTOM_BLOCK: BuildingBlockDef = {
  id: 'quantum_condenser',
  name: 'Quantum Shard Condenser',
  category: 'extractor',
  cost: { runicStone: 8, aetherCrystals: 6 },
  description: 'Code-authored extractor weaving Void Shards & Essence passively.',
  color: '#d946ef',
  emissive: '#a21caf',
  emissiveIntensity: 0.75,
  shape: 'extractor',
  idleYield: {
    resource: 'voidShards',
    ratePerSec: 1.2,
  },
  specialType: 'extractor',
};

const SAMPLE_CUSTOM_LOFT: DimensionConfig = {
  id: 'loft_emerald_archipelago',
  seed: 9182,
  name: 'Emerald Sky Archipelago',
  tagline: 'Code-woven high-altitude island chain with steep emerald peaks.',
  role: 'architect',
  gravity: -5.4,
  jumpForce: 15,
  playerSpeed: 12,
  daySpeed: 0.7,
  skyTheme: 'aurora',
  weather: 'crystalRain',
  timeOfDay: 0.25,
  biomes: ['meadow', 'skyIslands', 'crystalCrater'],
  terrainConfig: {
    terrainAmplitude: 1.35,
    terrainScale: 1.15,
    floatingIslandCount: 6,
    resourceDensity: 1.4,
    primaryGroundColor: '#2dd4bf',
    secondaryGroundColor: '#10b981',
  },
  skyboxConfig: {
    zenithColor: '#021c2b',
    horizonColor: '#0f766e',
    nebulaTint: '#5eead4',
    starDensity: 1.4,
  },
  structures: [],
  isCustom: true,
};

export const CodeStudioModal: React.FC<CodeStudioModalProps> = ({
  currentDimension,
  onApplyLoftCode,
  onCatalogUpdated,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'loft' | 'items' | 'tools'>('loft');

  const [loftCode, setLoftCode] = useState<string>(() =>
    JSON.stringify(
      {
        ...currentDimension,
        terrainConfig: currentDimension.terrainConfig || {
          terrainAmplitude: 1.0,
          terrainScale: 1.0,
          floatingIslandCount: 3,
          resourceDensity: 1.0,
          primaryGroundColor: '#38bdf8',
          secondaryGroundColor: '#10b981',
        },
      },
      null,
      2
    )
  );

  const [itemsCode, setItemsCode] = useState<string>(() =>
    JSON.stringify(getEffectiveBuildingCatalog(), null, 2)
  );

  const [toolsCode, setToolsCode] = useState<string>(() =>
    JSON.stringify(
      {
        cores: getEffectiveToolCores(),
        handles: getEffectiveToolHandles(),
        runes: getEffectiveToolRunes(),
      },
      null,
      2
    )
  );

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleApplyLoft = () => {
    const { loft, error } = validateCustomLoftCode(loftCode);
    if (error || !loft) {
      setStatusMessage({ type: 'error', text: error || 'Invalid Loft JSON' });
      return;
    }
    saveCustomLoft(loft);
    onApplyLoftCode(loft);
    onCatalogUpdated();
    sound.playWarp();
    setStatusMessage({
      type: 'success',
      text: `Loft "${loft.name}" compiled & applied live to the 3D scene.`,
    });
  };

  const handleApplyItems = () => {
    const { blocks, error } = validateCustomBlockList(itemsCode);
    if (error || !blocks) {
      setStatusMessage({ type: 'error', text: error || 'Invalid Items JSON' });
      return;
    }
    saveCustomBlocks(blocks);
    onCatalogUpdated();
    sound.playCraftSuccess();
    setStatusMessage({
      type: 'success',
      text: `Compiled ${blocks.length} building & extractor item definitions.`,
    });
  };

  const handleApplyTools = () => {
    const { bundle, error } = validateCustomToolBundle(toolsCode);
    if (error || !bundle) {
      setStatusMessage({ type: 'error', text: error || 'Invalid Tool Parts JSON' });
      return;
    }
    saveCustomToolParts(bundle);
    onCatalogUpdated();
    sound.playCraftSuccess();
    setStatusMessage({
      type: 'success',
      text: `Compiled ${bundle.cores.length} cores, ${bundle.handles.length} handles, and ${bundle.runes.length} runes.`,
    });
  };

  const handleAppendSampleItem = () => {
    const parsed = validateCustomBlockList(itemsCode);
    const list = parsed.blocks || getEffectiveBuildingCatalog();
    const uniqueId = `custom_block_${Date.now().toString().slice(-4)}`;
    const nextItem: BuildingBlockDef = {
      ...SAMPLE_CUSTOM_BLOCK,
      id: uniqueId,
      name: `Custom Condenser ${uniqueId.slice(-4)}`,
    };
    setItemsCode(JSON.stringify([...list, nextItem], null, 2));
    setStatusMessage({
      type: 'success',
      text: `Added template "${nextItem.name}". Edit properties and click Compile & Apply.`,
    });
  };

  const handleAppendSampleCore = () => {
    const parsed = validateCustomToolBundle(toolsCode);
    const bundle = parsed.bundle || {
      cores: getEffectiveToolCores(),
      handles: getEffectiveToolHandles(),
      runes: getEffectiveToolRunes(),
    };
    const suffix = Date.now().toString().slice(-4);
    const nextCore = {
      id: `core_custom_${suffix}`,
      name: `Astral Nova Core ${suffix}`,
      type: 'core' as const,
      rarity: 'cosmic' as const,
      desc: 'Code-forged stellar core with extreme harvest resonance.',
      color: '#f43f5e',
      bonusMiningSpeed: 4.2,
      bonusReach: 6,
      element: 'pyro' as const,
      cost: { celestialEssence: 10, aetherCrystals: 8 },
    };
    setToolsCode(
      JSON.stringify(
        {
          ...bundle,
          cores: [...bundle.cores, nextCore],
        },
        null,
        2
      )
    );
    setStatusMessage({
      type: 'success',
      text: `Inserted "${nextCore.name}" into cores array. Click Compile & Apply.`,
    });
  };

  const handleResetTab = () => {
    if (activeTab === 'items') {
      resetCustomBlocks();
      setItemsCode(JSON.stringify(getEffectiveBuildingCatalog(), null, 2));
      onCatalogUpdated();
      setStatusMessage({ type: 'success', text: 'Restored default building & extractor catalog.' });
    } else if (activeTab === 'tools') {
      resetCustomToolParts();
      setToolsCode(
        JSON.stringify(
          {
            cores: getEffectiveToolCores(),
            handles: getEffectiveToolHandles(),
            runes: getEffectiveToolRunes(),
          },
          null,
          2
        )
      );
      onCatalogUpdated();
      setStatusMessage({ type: 'success', text: 'Restored default Tool Forge parts.' });
    } else {
      setLoftCode(JSON.stringify(currentDimension, null, 2));
      setStatusMessage({ type: 'success', text: 'Reloaded active Loft JSON.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full p-6 shadow-2xl flex flex-col gap-4 text-white max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Multiverse Code Studio
              </h2>
              <p className="text-xs text-slate-400">
                Author and customize Lofts, terrain generators, building blocks, extractors, and Tool Forge parts as live JSON code.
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

        {/* Category Tabs */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setActiveTab('loft');
                setStatusMessage(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'loft'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Loft & Terrain Code</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('items');
                setStatusMessage(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'items'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Blocks & Items Code</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('tools');
                setStatusMessage(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'tools'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Pickaxe className="w-3.5 h-3.5" />
              <span>Tool Forge Parts Code</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'loft' && (
              <button
                onClick={() => {
                  setLoftCode(
                    JSON.stringify(
                      { ...SAMPLE_CUSTOM_LOFT, id: `loft_code_${Date.now().toString().slice(-4)}` },
                      null,
                      2
                    )
                  );
                  setStatusMessage({
                    type: 'success',
                    text: 'Loaded Archipelago template. Click Compile & Apply Loft to warp.',
                  });
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Load Loft Template</span>
              </button>
            )}
            {activeTab === 'items' && (
              <button
                onClick={handleAppendSampleItem}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Extractor</span>
              </button>
            )}
            {activeTab === 'tools' && (
              <button
                onClick={handleAppendSampleCore}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-purple-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Core</span>
              </button>
            )}
          </div>
        </div>

        {/* Helper Schema Hint */}
        <div className="text-[11px] text-slate-400 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2">
          {activeTab === 'loft' &&
            'Configure seed, gravity (-25..-2), skyTheme (aurora|nebula|solar|void|twilight), weather, skyboxConfig, and terrainConfig (terrainAmplitude, terrainScale, floatingIslandCount, resourceDensity, primaryGroundColor, secondaryGroundColor).'}
          {activeTab === 'items' &&
            'Define blocks, deco, utilities, or extractors. Custom shapes supported: "box" | "pillar" | "crystal" | "orb" | "pad" | "extractor". Add "idleYield": { "resource": "voidShards", "ratePerSec": 1.2 } for passive income.'}
          {activeTab === 'tools' &&
            'Customize or add "cores" (bonusMiningSpeed, bonusReach, element), "handles" (efficiencyMultiplier, durabilityStyle), and "runes" (specialPerk: multistrike|gravityLightness|matterMagnet|doubleIdle).'}
        </div>

        {/* Code Editor Textarea */}
        <textarea
          value={
            activeTab === 'loft'
              ? loftCode
              : activeTab === 'items'
              ? itemsCode
              : toolsCode
          }
          onChange={(e) => {
            if (activeTab === 'loft') setLoftCode(e.target.value);
            else if (activeTab === 'items') setItemsCode(e.target.value);
            else setToolsCode(e.target.value);
          }}
          spellCheck={false}
          className="w-full h-[330px] bg-slate-950 border border-slate-700/80 rounded-xl p-3.5 font-mono text-xs text-cyan-100 leading-relaxed focus:outline-none focus:border-cyan-400 resize-none"
        />

        {/* Validation / Compile Banner */}
        {statusMessage && (
          <div
            className={`px-3.5 py-2 rounded-xl border text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <button
            onClick={handleResetTab}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{activeTab === 'loft' ? 'Reload Active Loft' : 'Reset to Defaults'}</span>
          </button>

          <button
            onClick={
              activeTab === 'loft'
                ? handleApplyLoft
                : activeTab === 'items'
                ? handleApplyItems
                : handleApplyTools
            }
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg transition"
          >
            <Play className="w-4 h-4" />
            <span>
              {activeTab === 'loft'
                ? 'Compile & Apply Loft Live'
                : activeTab === 'items'
                ? 'Compile & Save Items'
                : 'Compile & Save Tool Parts'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
