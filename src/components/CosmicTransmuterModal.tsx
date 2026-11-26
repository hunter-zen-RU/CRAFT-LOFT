import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Dices, Flame, Sparkles, Wand2, X } from 'lucide-react';
import { CraftableItemDef, DimensionConfig, PlayerResources, ResourceType } from '../types/game';
import { RESOURCE_META } from '../game/dimensionTrade';
import { CRAFTABLE_ITEMS } from '../game/idleManager';

interface CosmicTransmuterModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  isTransmuterUnlocked: boolean;
  onCraftTransmuter: (item: CraftableItemDef) => void;
  onBuildTransmuter?: () => void;
  onTransmute: (result: {
    fromResource: ResourceType;
    fromAmount: number;
    toResource: ResourceType;
    toAmount: number;
    tierLabel: string;
    consolationEssence: number;
  }) => void;
  onClose: () => void;
}

const RARE_RESOURCES: ResourceType[] = [
  'aetherCrystals',
  'pyriteOre',
  'blueprintInk',
  'voidShards',
];

interface RollHistoryItem {
  id: number;
  fromLabel: string;
  fromAmount: number;
  toLabel: string;
  toAmount: number;
  tierLabel: string;
  isJackpot: boolean;
  isFizz: boolean;
}

export const CosmicTransmuterModal: React.FC<CosmicTransmuterModalProps> = ({
  dimension,
  resources,
  isTransmuterUnlocked,
  onCraftTransmuter,
  onBuildTransmuter,
  onTransmute,
  onClose,
}) => {
  const defaultInput =
    RARE_RESOURCES.find((r) => (resources[r] || 0) >= 5) || 'aetherCrystals';

  const [inputRes, setInputRes] = useState<ResourceType>(defaultInput);
  const [cycles, setCycles] = useState<1 | 3>(1);
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedCandidate, setHighlightedCandidate] = useState<ResourceType | null>(null);
  const [history, setHistory] = useState<RollHistoryItem[]>([]);
  const spinTimerRef = useRef<number | null>(null);

  const hasPlacedInLoft = dimension.structures.some(
    (s) => s.typeId === 'cosmic_transmuter'
  );
  const unlocked = isTransmuterUnlocked || hasPlacedInLoft;

  const transmuterCraftDef = CRAFTABLE_ITEMS.find(
    (i) => i.id === 'item_cosmic_transmuter'
  );

  const canCraftTransmuter = Boolean(
    transmuterCraftDef &&
      Object.entries(transmuterCraftDef.cost).every(
        ([k, v]) => (resources[k as keyof PlayerResources] || 0) >= (v || 0)
      )
  );

  const candidates = RARE_RESOURCES.filter((r) => r !== inputRes);
  const inputCost = 5 * cycles;
  const ownedInput = Math.floor(resources[inputRes] || 0);
  const canRoll = unlocked && !isSpinning && ownedInput >= inputCost;

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) {
        clearInterval(spinTimerRef.current);
      }
    };
  }, []);

  const handleCycleSpin = () => {
    if (!canRoll) return;
    setIsSpinning(true);

    let step = 0;
    const totalSteps = 9;
    spinTimerRef.current = window.setInterval(() => {
      setHighlightedCandidate(candidates[step % candidates.length]);
      step++;
      if (step >= totalSteps) {
        if (spinTimerRef.current) clearInterval(spinTimerRef.current);
        spinTimerRef.current = null;

        // High-variance 5:1 outcome resolution
        let totalYield = 0;
        let consolationEssence = 0;
        let jackpotHits = 0;
        let surgeHits = 0;
        let fizzHits = 0;
        const chosenTarget = candidates[Math.floor(Math.random() * candidates.length)];

        for (let i = 0; i < cycles; i++) {
          const r = Math.random();
          if (r < 0.1) {
            // 10% Cosmic Jackpot (3x rare yield)
            totalYield += 3;
            jackpotHits++;
          } else if (r < 0.35) {
            // 25% Resonant Surge (2x rare yield)
            totalYield += 2;
            surgeHits++;
          } else if (r < 0.9) {
            // 55% Standard 5:1 Cycle (+1 rare)
            totalYield += 1;
          } else {
            // 10% Entropic Fizz (+4 Celestial Essence dust)
            consolationEssence += 4;
            fizzHits++;
          }
        }

        const tierLabel =
          jackpotHits > 0
            ? 'Cosmic Jackpot'
            : surgeHits > 0
            ? 'Resonant Surge'
            : totalYield > 0
            ? '5:1 Transmutation'
            : 'Entropic Fizz';

        setHighlightedCandidate(chosenTarget);
        setIsSpinning(false);

        onTransmute({
          fromResource: inputRes,
          fromAmount: inputCost,
          toResource: chosenTarget,
          toAmount: totalYield,
          tierLabel,
          consolationEssence,
        });

        setHistory((prev) => [
          {
            id: Date.now(),
            fromLabel: RESOURCE_META[inputRes].label,
            fromAmount: inputCost,
            toLabel:
              totalYield > 0 ? RESOURCE_META[chosenTarget].label : 'Celestial Essence',
            toAmount: totalYield > 0 ? totalYield : consolationEssence,
            tierLabel,
            isJackpot: jackpotHits > 0,
            isFizz: totalYield === 0 && fizzHits > 0,
          },
          ...prev.slice(0, 4),
        ]);
      }
    }, 55);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-fuchsia-500/45 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-fuchsia-950/85 border border-fuchsia-500/50 flex items-center justify-center text-fuchsia-300">
              <Dices className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Cosmic Transmuter
              </h2>
              <p className="text-xs text-slate-400">
                High-variance 5:1 cosmic cycle converting one rare resource into another random rare resource.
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

        {/* Craft / Unlock Gate */}
        {!unlocked && transmuterCraftDef ? (
          <div className="p-4 rounded-xl bg-fuchsia-950/35 border border-fuchsia-500/45 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-sm font-bold text-fuchsia-200">
                  Craft Cosmic Transmuter Relic to Unlock
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Assemble once to enable high-variance 5:1 rare resource cycling and 3D altar placement.
                </div>
              </div>
              <button
                disabled={!canCraftTransmuter}
                onClick={() => onCraftTransmuter(transmuterCraftDef)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                  canCraftTransmuter
                    ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white shadow cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Craft Cosmic Transmuter</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(transmuterCraftDef.cost).map(([k, amt]) => {
                if (!amt) return null;
                const key = k as keyof PlayerResources;
                const owned = Math.floor(resources[key] || 0);
                const ok = owned >= amt;
                return (
                  <span
                    key={key}
                    className={`text-[11px] font-mono-num px-2.5 py-0.5 rounded bg-slate-950 border ${
                      ok ? 'border-slate-700 text-slate-200' : 'border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {owned}/{amt} {RESOURCE_META[key].label}
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-fuchsia-950/30 border border-fuchsia-500/35 text-xs text-fuchsia-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-fuchsia-400 shrink-0" />
              <span>
                {hasPlacedInLoft
                  ? `Cosmic Transmuter Altar Online in ${dimension.name}`
                  : 'Cosmic Transmuter Unlocked — Place Altar in Loft for 3D Interaction'}
              </span>
            </span>
            {!hasPlacedInLoft && onBuildTransmuter && (
              <button
                onClick={() => {
                  onClose();
                  onBuildTransmuter();
                }}
                className="px-3 py-1 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 hover:bg-fuchsia-500/30 font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Place Altar
              </button>
            )}
          </div>
        )}

        {/* 1. Select Input Rare Resource */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              1. Stake Rare Resource (5 units per spin)
            </span>
            <div className="flex items-center gap-1.5">
              {([1, 3] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCycles(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono-num font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                    cycles === c
                      ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {c}x Spin ({5 * c} → {c}+)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {RARE_RESOURCES.map((resKey) => {
              const meta = RESOURCE_META[resKey];
              const bal = Math.floor(resources[resKey] || 0);
              const active = inputRes === resKey;
              return (
                <button
                  key={resKey}
                  disabled={isSpinning}
                  onClick={() => {
                    setInputRes(resKey);
                    setHighlightedCandidate(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white'
                      : 'bg-slate-800/75 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold truncate" style={{ color: meta.color }}>
                    {meta.label}
                  </div>
                  <div className="text-sm font-mono-num font-bold text-white mt-1">
                    {bal.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {bal >= inputCost ? `Stake ${inputCost}` : `Need ${inputCost}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Random Target Roulette Pool */}
        <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 uppercase tracking-wider">
              2. Possible Random Outputs (Excluding Input)
            </span>
            <span className="text-[11px] font-mono-num text-fuchsia-300">
              55% +1 · 25% +2 · 10% +3 Jackpot · 10% Fizz
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {candidates.map((cand) => {
              const meta = RESOURCE_META[cand];
              const isHit = highlightedCandidate === cand;
              return (
                <div
                  key={cand}
                  className={`p-3 rounded-xl border text-center transition ${
                    isHit
                      ? 'bg-fuchsia-500/25 border-fuchsia-400 shadow-lg scale-[1.02]'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold" style={{ color: meta.color }}>
                    {meta.label}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-400 mt-1">
                    Owned: {Math.floor(resources[cand] || 0)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Roll History */}
        {history.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Recent Quantum Cycles
            </span>
            <div className="flex flex-col gap-1">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs font-mono-num"
                >
                  <span className="text-slate-300">
                    -{h.fromAmount} {h.fromLabel} →{' '}
                    <span
                      className={
                        h.isJackpot
                          ? 'text-amber-300 font-bold'
                          : h.isFizz
                          ? 'text-rose-300'
                          : 'text-emerald-300 font-semibold'
                      }
                    >
                      +{h.toAmount} {h.toLabel}
                    </span>
                  </span>
                  <span
                    className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded ${
                      h.isJackpot
                        ? 'bg-amber-500/20 text-amber-300'
                        : h.isFizz
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-fuchsia-500/20 text-fuchsia-300'
                    }`}
                  >
                    {h.tierLabel}
                  </span>
                </div>
              ))}
            </div>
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
            disabled={!canRoll}
            onClick={handleCycleSpin}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              canRoll
                ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white shadow-lg cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isSpinning ? (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Cycling Matter...</span>
              </>
            ) : (
              <>
                <Flame className="w-4 h-4" />
                <span>
                  Transmute {inputCost} {RESOURCE_META[inputRes].label} (5:1)
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
