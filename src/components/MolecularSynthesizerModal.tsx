import React, { useState } from 'react';
import { ArrowRight, Atom, CheckCircle2, Sparkles, X } from 'lucide-react';
import { DimensionConfig, PlayerResources, ResourceType } from '../types/game';
import { RESOURCE_META } from '../game/dimensionTrade';

interface MolecularSynthesizerModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  onSynthesize: (
    fromResource: ResourceType,
    fromAmount: number,
    toResource: ResourceType,
    toAmount: number
  ) => void;
  onBuildStation?: () => void;
  onClose: () => void;
}

const COMMON_SOURCES: ResourceType[] = ['aetherWood', 'runicStone', 'celestialEssence'];
const RARE_TARGETS: ResourceType[] = ['aetherCrystals', 'pyriteOre', 'voidShards', 'blueprintInk'];
const BATCH_MULTIPLIERS = [1, 2, 5];

export const MolecularSynthesizerModal: React.FC<MolecularSynthesizerModalProps> = ({
  dimension,
  resources,
  onSynthesize,
  onBuildStation,
  onClose,
}) => {
  const [sourceRes, setSourceRes] = useState<ResourceType>('aetherWood');
  const [targetRes, setTargetRes] = useState<ResourceType>('aetherCrystals');
  const [batch, setBatch] = useState<number>(1);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const hasPlacedStation = dimension.structures.some(
    (s) => s.typeId === 'molecular_synthesizer'
  );

  const inputAmount = 100 * batch;
  const outputAmount = 10 * batch;
  const sourceBalance = Math.floor(resources[sourceRes] || 0);
  const targetBalance = Math.floor(resources[targetRes] || 0);
  const canSynthesize = sourceBalance >= inputAmount;

  const handleConfirm = () => {
    if (!canSynthesize) return;
    onSynthesize(sourceRes, inputAmount, targetRes, outputAmount);
    setLastResult(
      `Converted ${inputAmount} ${RESOURCE_META[sourceRes].label} into +${outputAmount} ${RESOURCE_META[targetRes].label}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-teal-500/45 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-950/80 border border-teal-500/50 flex items-center justify-center text-teal-300">
              <Atom className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Molecular Synthesizer
              </h2>
              <p className="text-xs text-slate-400">
                Compress abundant common matter into pure rare elements at a 100 : 10 ratio.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Station Presence Banner */}
        <div
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
            hasPlacedStation
              ? 'bg-teal-950/40 border-teal-500/40 text-teal-200'
              : 'bg-slate-800/80 border-slate-700 text-slate-300'
          }`}
        >
          <span>
            {hasPlacedStation
              ? `Molecular Synthesizer Active in ${dimension.name}`
              : 'Portable Synthesis Relay — Place a Molecular Synthesizer in your Loft for quick 3D access.'}
          </span>
          {!hasPlacedStation && onBuildStation && (
            <button
              onClick={() => {
                onClose();
                onBuildStation();
              }}
              className="px-3 py-1 rounded-lg bg-teal-500/20 border border-teal-400/50 text-teal-200 hover:bg-teal-500/30 font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Equip Station
            </button>
          )}
        </div>

        {/* Common Source Selector */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            1. Select Abundant Common Input (100 per cycle)
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {COMMON_SOURCES.map((resKey) => {
              const meta = RESOURCE_META[resKey];
              const bal = Math.floor(resources[resKey] || 0);
              const active = sourceRes === resKey;
              return (
                <button
                  key={resKey}
                  onClick={() => setSourceRes(resKey)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-teal-500/20 border-teal-400 text-white'
                      : 'bg-slate-800/75 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold" style={{ color: meta.color }}>
                    {meta.label}
                  </div>
                  <div className="text-sm font-mono-num font-bold text-white mt-1">
                    {bal.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {bal >= inputAmount ? 'Ready to compress' : `Need ${inputAmount - bal} more`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rare Output Selector */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            2. Select Rare Output Material (10 per cycle)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {RARE_TARGETS.map((resKey) => {
              const meta = RESOURCE_META[resKey];
              const bal = Math.floor(resources[resKey] || 0);
              const active = targetRes === resKey;
              return (
                <button
                  key={resKey}
                  onClick={() => setTargetRes(resKey)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-800/75 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold truncate" style={{ color: meta.color }}>
                    {meta.label}
                  </div>
                  <div className="text-sm font-mono-num font-bold text-white mt-1">
                    {bal.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Owned</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Batch Selector & Preview */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-300">Conversion Scale</span>
            <div className="flex items-center gap-1.5">
              {BATCH_MULTIPLIERS.map((m) => (
                <button
                  key={m}
                  onClick={() => setBatch(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono-num font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                    batch === m
                      ? 'bg-teal-500/25 border-teal-400 text-teal-200'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {m}x ({100 * m} → {10 * m})
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase text-slate-400">Input Consumed</span>
              <span className="text-sm font-mono-num font-bold text-rose-300">
                -{inputAmount.toLocaleString()} {RESOURCE_META[sourceRes].label}
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                Remaining: {Math.max(0, sourceBalance - inputAmount).toLocaleString()}
              </span>
            </div>

            <ArrowRight className="w-5 h-5 text-teal-400 shrink-0" />

            <div className="flex flex-col text-right">
              <span className="text-[10px] uppercase text-slate-400">Synthesized Output</span>
              <span className="text-sm font-mono-num font-bold text-emerald-300">
                +{outputAmount.toLocaleString()} {RESOURCE_META[targetRes].label}
              </span>
              <span className="text-[11px] font-mono-num text-slate-500">
                New Total: {(targetBalance + outputAmount).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {lastResult && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-mono-num">{lastResult}</span>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            Close
          </button>
          <button
            disabled={!canSynthesize}
            onClick={handleConfirm}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              canSynthesize
                ? 'bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              Synthesize {inputAmount} → {outputAmount}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
