import React from 'react';
import {
  Pickaxe,
  Hammer,
  Sparkles,
  Copy,
  Eye,
  Wand2,
  Scroll,
  X,
  Shovel,
  ArrowUpCircle,
  Trash2,
  Store,
  Atom,
  Zap,
  Dices,
  Ghost,
  Wrench,
} from 'lucide-react';
import { QuickActionContext } from '../types/game';

export type QuickActionType =
  | 'mine'
  | 'harvest'
  | 'dig'
  | 'pick'
  | 'upgradeStructure'
  | 'repairStructure'
  | 'dismantleStructure'
  | 'equipMineTool'
  | 'cycleView'
  | 'openForge'
  | 'openBlueprints'
  | 'openTradeKiosk'
  | 'openMolecularSynthesizer'
  | 'openCosmicTransmuter'
  | 'enterVoidRift'
  | 'absorbDimensionEcho'
  | 'clearPlacement';

interface QuickActionMenuProps {
  context: QuickActionContext;
  hasActivePlacement: boolean;
  onAction: (action: QuickActionType) => void;
  onClose: () => void;
}

export const QuickActionMenu: React.FC<QuickActionMenuProps> = ({
  context,
  hasActivePlacement,
  onAction,
  onClose,
}) => {
  const menuWidth = 236;
  const menuHeight = 290;
  const left = Math.min(Math.max(12, context.screenX), window.innerWidth - menuWidth - 12);
  const top = Math.min(Math.max(12, context.screenY), window.innerHeight - menuHeight - 12);

  const run = (action: QuickActionType) => {
    onAction(action);
    onClose();
  };

  const currentLevel = context.structureLevel || 1;

  return (
    <div
      className="fixed inset-0 z-40"
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ left, top, width: menuWidth }}
        className="fixed bg-slate-900/95 border border-cyan-500/40 rounded-xl shadow-2xl p-2 flex flex-col gap-1 text-white"
      >
        <div className="flex items-center justify-between px-2 py-1 border-b border-slate-800 mb-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            Quick Actions · {context.targetType}
          </span>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {context.targetType === 'node' && (
          <>
            <button
              onClick={() => run('mine')}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/20 text-left text-xs flex items-center gap-2 text-cyan-200 transition"
            >
              <Pickaxe className="w-3.5 h-3.5 text-cyan-400" />
              <span>Mine Target</span>
            </button>
            <button
              onClick={() => run('harvest')}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/20 text-left text-xs flex items-center gap-2 text-emerald-200 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Quick Harvest</span>
            </button>
          </>
        )}

        {context.targetType === 'dimensionEcho' && (
          <button
            onClick={() => run('absorbDimensionEcho')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-teal-500/25 text-left text-xs font-semibold flex items-center gap-2 text-teal-200 transition"
          >
            <Ghost className="w-3.5 h-3.5 text-teal-400" />
            <span className="truncate">
              Absorb Echo ({context.echoLoftName || 'Past Loft'})
            </span>
          </button>
        )}

        {context.targetType === 'voidRift' && (
          <button
            onClick={() => run('enterVoidRift')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-500/25 text-left text-xs font-semibold flex items-center gap-2 text-purple-200 transition"
          >
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span>Enter Void Rift (3x Risk)</span>
          </button>
        )}

        {context.targetType === 'structure' && (
          <>
            {context.structureTypeId === 'trade_kiosk' && (
              <button
                onClick={() => run('openTradeKiosk')}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-amber-500/20 text-left text-xs font-semibold flex items-center gap-2 text-amber-200 transition"
              >
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span>Open Dimension Trade</span>
              </button>
            )}
            {context.structureTypeId === 'molecular_synthesizer' && (
              <button
                onClick={() => run('openMolecularSynthesizer')}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-teal-500/20 text-left text-xs font-semibold flex items-center gap-2 text-teal-200 transition"
              >
                <Atom className="w-3.5 h-3.5 text-teal-400" />
                <span>Open Molecular Synthesizer</span>
              </button>
            )}
            {context.structureTypeId === 'cosmic_transmuter' && (
              <button
                onClick={() => run('openCosmicTransmuter')}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-fuchsia-500/20 text-left text-xs font-semibold flex items-center gap-2 text-fuchsia-200 transition"
              >
                <Dices className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Open Cosmic Transmuter</span>
              </button>
            )}
            {context.structureIntegrity !== undefined && context.structureIntegrity < 100 && (
              <button
                onClick={() => run('repairStructure')}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/20 text-left text-xs font-semibold flex items-center gap-2 text-emerald-200 transition"
              >
                <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                <span>Repair Lightning Damage ({context.structureIntegrity}%)</span>
              </button>
            )}
            <button
              onClick={() => run('pick')}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-amber-500/20 text-left text-xs flex items-center gap-2 text-amber-200 transition"
            >
              <Copy className="w-3.5 h-3.5 text-amber-400" />
              <span className="truncate">Pick {context.structureName || 'Block'}</span>
            </button>
            {currentLevel < 5 && (
              <button
                onClick={() => run('upgradeStructure')}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/20 text-left text-xs flex items-center gap-2 text-emerald-200 transition"
              >
                <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>Upgrade (Lv.{currentLevel} → Lv.{currentLevel + 1})</span>
              </button>
            )}
            <button
              onClick={() => run('dismantleStructure')}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-500/20 text-left text-xs flex items-center gap-2 text-rose-200 transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Dismantle (50% Salvage)</span>
            </button>
          </>
        )}

        {context.targetType === 'ground' && (
          <button
            onClick={() => run('dig')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/20 text-left text-xs flex items-center gap-2 text-emerald-200 transition"
          >
            <Shovel className="w-3.5 h-3.5 text-emerald-400" />
            <span>Dig Earth & Stone</span>
          </button>
        )}

        {hasActivePlacement ? (
          <button
            onClick={() => run('clearPlacement')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left text-xs flex items-center gap-2 text-slate-200 transition"
          >
            <Hammer className="w-3.5 h-3.5 text-cyan-400" />
            <span>Equip Mine Tool</span>
          </button>
        ) : (
          <button
            onClick={() => run('equipMineTool')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left text-xs flex items-center gap-2 text-slate-200 transition"
          >
            <Pickaxe className="w-3.5 h-3.5 text-cyan-400" />
            <span>Ready Equipped Tool</span>
          </button>
        )}

        <button
          onClick={() => run('openForge')}
          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left text-xs flex items-center gap-2 text-purple-200 transition"
        >
          <Wand2 className="w-3.5 h-3.5 text-purple-400" />
          <span>Equip / Forge Tool...</span>
        </button>

        <button
          onClick={() => run('openBlueprints')}
          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left text-xs flex items-center gap-2 text-indigo-200 transition"
        >
          <Scroll className="w-3.5 h-3.5 text-indigo-400" />
          <span>Blueprints Library...</span>
        </button>

        <div className="border-t border-slate-800 mt-0.5 pt-1">
          <button
            onClick={() => run('cycleView')}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left text-xs flex items-center gap-2 text-slate-300 transition"
          >
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            <span>Change View (Middle Click)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
