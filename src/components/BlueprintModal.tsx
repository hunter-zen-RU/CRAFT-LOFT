import React, { useState } from 'react';
import {
  X,
  Scroll,
  Plus,
  Layers,
  Trash2,
  Droplet,
  Sparkles,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  BlueprintItem,
  DimensionConfig,
  PlayerResources,
} from '../types/game';
import {
  INK_SYNTHESIS_COST,
  INK_SYNTHESIS_YIELD,
  createBlueprintFromLoft,
} from '../game/blueprints';
import { sound } from '../game/audio';

interface BlueprintModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  blueprints: BlueprintItem[];
  activeBlueprint: BlueprintItem | null;
  onSaveBlueprint: (bp: BlueprintItem) => void;
  onDeleteBlueprint: (id: string) => void;
  onSelectBlueprintForDeploy: (bp: BlueprintItem | null) => void;
  onSynthesizeInk: () => void;
  onClose: () => void;
}

export const BlueprintModal: React.FC<BlueprintModalProps> = ({
  dimension,
  resources,
  blueprints,
  activeBlueprint,
  onSaveBlueprint,
  onDeleteBlueprint,
  onSelectBlueprintForDeploy,
  onSynthesizeInk,
  onClose,
}) => {
  const [bpName, setBpName] = useState(`${dimension.name} Citadel`);
  const [bpDesc, setBpDesc] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const canSynthesizeInk =
    resources.celestialEssence >= INK_SYNTHESIS_COST.celestialEssence &&
    resources.aetherCrystals >= INK_SYNTHESIS_COST.aetherCrystals;

  const structureCount = dimension.structures.length;

  const handleSaveCurrent = () => {
    const bp = createBlueprintFromLoft(bpName, bpDesc, dimension);
    if (!bp) return;
    onSaveBlueprint(bp);
    sound.playCraftSuccess();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleDeploy = (bp: BlueprintItem) => {
    const isAlreadyActive = activeBlueprint?.id === bp.id;
    onSelectBlueprintForDeploy(isAlreadyActive ? null : bp);
    if (!isAlreadyActive) {
      sound.playPlaceBlock();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-950/80 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
              <Scroll className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Architectural Blueprints
              </h2>
              <p className="text-xs text-slate-400">
                Save entire structure layouts from your current Loft and deploy them across any dimension using Blueprint Ink.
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

        {/* Blueprint Ink Synthesis Bar */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-950 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
              <Droplet className="w-4 h-4 fill-indigo-400/30" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Blueprint Ink Reserve:</span>
                <span className="font-mono-num text-indigo-300 text-sm">
                  {Math.floor(resources.blueprintInk)} Ink
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Distill {INK_SYNTHESIS_COST.celestialEssence} Essence +{' '}
                {INK_SYNTHESIS_COST.aetherCrystals} Crystals into +{INK_SYNTHESIS_YIELD} Ink
              </div>
            </div>
          </div>

          <button
            onClick={onSynthesizeInk}
            disabled={!canSynthesizeInk}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shrink-0 ${
              canSynthesizeInk
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Distill +{INK_SYNTHESIS_YIELD} Ink</span>
          </button>
        </div>

        {/* Save Current Loft Layout */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Capture Current Loft Layout ({structureCount} Structures)
            </span>
            {structureCount > 0 && (
              <span className="text-[11px] font-mono-num text-indigo-300">
                Deploy Cost: {Math.max(1, Math.ceil(structureCount / 3))} Ink
              </span>
            )}
          </div>

          {structureCount === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Place at least 1 structure in {dimension.name} to capture a custom Blueprint.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={bpName}
                onChange={(e) => setBpName(e.target.value)}
                placeholder="Blueprint Name"
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                value={bpDesc}
                onChange={(e) => setBpDesc(e.target.value)}
                placeholder="Optional notes..."
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                onClick={handleSaveCurrent}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Saved Blueprint!</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Save Layout</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Saved Blueprints Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {blueprints.map((bp) => {
            const isSelected = activeBlueprint?.id === bp.id;
            const canAfford = resources.blueprintInk >= bp.inkCost;

            return (
              <div
                key={bp.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                  isSelected
                    ? 'bg-indigo-950/35 border-indigo-400 shadow-lg'
                    : 'bg-slate-800/65 border-slate-700/80 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-cinzel text-sm font-bold text-white truncate">
                      {bp.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono-num font-semibold px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/60 flex items-center gap-1">
                        <Droplet className="w-2.5 h-2.5" />
                        {bp.inkCost} Ink
                      </span>
                      {!bp.isStarter && (
                        <button
                          onClick={() => onDeleteBlueprint(bp.id)}
                          title="Delete blueprint"
                          className="p-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400">{bp.description}</p>

                  <div className="flex items-center gap-2.5 mt-2 text-[11px] text-slate-300 font-mono-num">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-cyan-400" />
                      {bp.blocks.length} structures
                    </span>
                    <span>•</span>
                    <span className="text-slate-400 truncate">From {bp.sourceLoftName}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeploy(bp)}
                  disabled={!canAfford && !isSelected}
                  className={`w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                    isSelected
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : canAfford
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <Scroll className="w-3.5 h-3.5" />
                  <span>
                    {isSelected
                      ? 'Cancel Deployment'
                      : canAfford
                      ? 'Deploy Blueprint'
                      : `Need ${bp.inkCost} Ink`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
