import React, { useEffect, useRef, useState } from 'react';
import { Flame, ShieldAlert, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { PlayerResources, ResourceType } from '../types/game';
import { RESOURCE_META } from '../game/dimensionTrade';

interface VoidRiftModalProps {
  riftId: string;
  resources: PlayerResources;
  idleRates: Partial<PlayerResources>;
  onResolve: (result: {
    riftId: string;
    won: boolean;
    wagerResource: ResourceType;
    wagerAmount: number;
    bonusVoidShards: number;
  }) => void;
  onClose: () => void;
}

const WAGERABLE_RESOURCES: ResourceType[] = [
  'aetherWood',
  'runicStone',
  'celestialEssence',
  'aetherCrystals',
  'pyriteOre',
];

interface StakeTier {
  id: 'low' | 'mid' | 'high';
  label: string;
  amount: number;
  zoneWidthPct: number;
  speed: number;
  bonusShards: number;
  riskLabel: string;
}

const STAKE_TIERS: StakeTier[] = [
  {
    id: 'low',
    label: 'Stabilized Stake',
    amount: 25,
    zoneWidthPct: 38,
    speed: 1.45,
    bonusShards: 2,
    riskLabel: 'Moderate',
  },
  {
    id: 'mid',
    label: 'Volatile Surge',
    amount: 50,
    zoneWidthPct: 30,
    speed: 1.85,
    bonusShards: 4,
    riskLabel: 'High',
  },
  {
    id: 'high',
    label: 'Abyssal All-In',
    amount: 100,
    zoneWidthPct: 22,
    speed: 2.25,
    bonusShards: 8,
    riskLabel: 'Extreme',
  },
];

export const VoidRiftModal: React.FC<VoidRiftModalProps> = ({
  riftId,
  resources,
  idleRates,
  onResolve,
  onClose,
}) => {
  const defaultRes =
    WAGERABLE_RESOURCES.find((r) => (resources[r] || 0) >= 25) || 'celestialEssence';

  const [wagerResource, setWagerResource] = useState<ResourceType>(defaultRes);
  const [selectedTierId, setSelectedTierId] = useState<'low' | 'mid' | 'high'>('low');
  const [phase, setPhase] = useState<'setup' | 'aligning' | 'resolved'>('setup');
  const [needlePct, setNeedlePct] = useState<number>(50);
  const [zoneCenterPct, setZoneCenterPct] = useState<number>(50);
  const [outcome, setOutcome] = useState<{
    won: boolean;
    lockedAt: number;
    wagerAmount: number;
    bonusShards: number;
  } | null>(null);

  const needleRef = useRef<number>(50);
  const animRef = useRef<number>(0);

  const tier = STAKE_TIERS.find((t) => t.id === selectedTierId) || STAKE_TIERS[0];
  const ownedAmount = Math.floor(resources[wagerResource] || 0);
  const effectiveWager = ownedAmount >= tier.amount ? tier.amount : ownedAmount >= 10 ? 10 : 0;
  const canPlay = effectiveWager > 0 && ownedAmount >= effectiveWager;

  const totalIdlePerSec =
    (idleRates.celestialEssence || 0) +
    (idleRates.aetherWood || 0) +
    (idleRates.pyriteOre || 0) +
    (idleRates.aetherCrystals || 0) +
    (idleRates.voidShards || 0) +
    (idleRates.blueprintInk || 0);

  const zoneHalf = tier.zoneWidthPct / 2;
  const zoneStart = Math.max(5, zoneCenterPct - zoneHalf);
  const zoneEnd = Math.min(95, zoneCenterPct + zoneHalf);

  useEffect(() => {
    if (phase !== 'aligning') return;

    const startTime = performance.now();
    const randomOffset = Math.random() * Math.PI * 2;
    const centerShift = 35 + Math.random() * 30;
    setZoneCenterPct(centerShift);

    const step = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const pct = 50 + 47 * Math.sin(elapsed * tier.speed * Math.PI + randomOffset);
      needleRef.current = pct;
      setNeedlePct(pct);
      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [phase, tier.speed]);

  const handleLockPhase = () => {
    if (phase !== 'aligning') return;
    cancelAnimationFrame(animRef.current);
    const locked = needleRef.current;
    const won = locked >= zoneStart && locked <= zoneEnd;
    const bonusShards = won ? tier.bonusShards : 0;

    setOutcome({
      won,
      lockedAt: locked,
      wagerAmount: effectiveWager,
      bonusShards,
    });
    setPhase('resolved');

    onResolve({
      riftId,
      won,
      wagerResource,
      wagerAmount: effectiveWager,
      bonusVoidShards: bonusShards,
    });
  };

  useEffect(() => {
    if (phase !== 'aligning') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleLockPhase();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-purple-500/50 rounded-2xl max-w-xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/90 border border-purple-500/50 flex items-center justify-center text-purple-300">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Unstable Void Rift
              </h2>
              <p className="text-xs text-slate-400">
                Wager reserves & lock the harmonic phase for 3x idle rates for 60 seconds.
              </p>
            </div>
          </div>
          {phase !== 'aligning' && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Reward vs Risk Banner */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
              Success Jackpot
            </div>
            <div className="text-sm font-bold text-white font-mono-num">
              3.0x Idle Output (60s)
            </div>
            <div className="text-[11px] text-emerald-300/90 font-mono-num mt-0.5">
              {(totalIdlePerSec * 3).toFixed(1)}/s surge + {tier.bonusShards} Void Shards
            </div>
          </div>
          <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/40">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400 mb-1">
              Failure Penalty
            </div>
            <div className="text-sm font-bold text-white font-mono-num">
              Lose {effectiveWager} {RESOURCE_META[wagerResource].label}
            </div>
            <div className="text-[11px] text-rose-300/90 mt-0.5">
              Rift collapses immediately on miss
            </div>
          </div>
        </div>

        {phase === 'setup' && (
          <>
            {/* Wager Resource Selector */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                1. Choose Resource to Risk
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {WAGERABLE_RESOURCES.map((resKey) => {
                  const meta = RESOURCE_META[resKey];
                  const amt = Math.floor(resources[resKey] || 0);
                  const active = wagerResource === resKey;
                  return (
                    <button
                      key={resKey}
                      onClick={() => setWagerResource(resKey)}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-purple-500/20 border-purple-400 text-white'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{meta.label}</div>
                      <div className="text-xs font-mono-num text-slate-400 mt-0.5">
                        {amt.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stake Tier Selector */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                2. Select Harmonic Stake Tier
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {STAKE_TIERS.map((t) => {
                  const active = selectedTierId === t.id;
                  const affordable = ownedAmount >= t.amount;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTierId(t.id)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-purple-950/60 border-purple-400 text-white shadow-lg'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold">{t.label}</span>
                      </div>
                      <div className="text-sm font-mono-num font-bold text-purple-300 mt-1">
                        {affordable ? t.amount : Math.min(ownedAmount, 10)} staked
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                        +{t.bonusShards} Void Shards · {t.zoneWidthPct}% band
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {!canPlay && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  You need at least 10 {RESOURCE_META[wagerResource].label} to enter this Void Rift.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Step Back
              </button>
              <button
                disabled={!canPlay}
                onClick={() => setPhase('aligning')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                  canPlay
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-lg cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>Initiate Rift Alignment ({effectiveWager} Risk)</span>
              </button>
            </div>
          </>
        )}

        {phase === 'aligning' && (
          <div className="flex flex-col gap-5 py-3">
            <div className="text-center">
              <div className="text-sm font-bold text-purple-200">
                Lock the Harmonic Needle inside the Violet Resonance Band!
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Press <span className="font-mono-num text-white">SPACE</span> or click Stabilize Now
              </div>
            </div>

            {/* Interactive Timing Bar */}
            <div className="relative h-12 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden shadow-inner">
              {/* Target Resonance Band */}
              <div
                className="absolute top-0 bottom-0 bg-gradient-to-r from-purple-500/35 via-emerald-400/45 to-purple-500/35 border-x-2 border-emerald-400"
                style={{
                  left: `${zoneStart}%`,
                  width: `${zoneEnd - zoneStart}%`,
                }}
              />
              {/* Oscillating Needle */}
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.95)]"
                style={{ left: `calc(${needlePct}% - 3px)` }}
              />
            </div>

            <button
              onClick={handleLockPhase}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold text-sm tracking-wide shadow-lg transition cursor-pointer"
            >
              Lock Harmonic Phase
            </button>
          </div>
        )}

        {phase === 'resolved' && outcome && (
          <div className="flex flex-col gap-4 py-2">
            {/* Frozen Result Bar */}
            <div className="relative h-9 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-emerald-400/30 border-x-2 border-emerald-400"
                style={{
                  left: `${zoneStart}%`,
                  width: `${zoneEnd - zoneStart}%`,
                }}
              />
              <div
                className={`absolute top-0 bottom-0 w-1.5 ${
                  outcome.won ? 'bg-emerald-300' : 'bg-rose-400'
                }`}
                style={{ left: `calc(${outcome.lockedAt}% - 3px)` }}
              />
            </div>

            {outcome.won ? (
              <div className="p-4 rounded-xl bg-emerald-950/45 border border-emerald-500/50 flex items-center gap-3">
                <Trophy className="w-7 h-7 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-cinzel text-base font-bold text-emerald-200">
                    Void Resonance Stabilized!
                  </div>
                  <div className="text-xs text-emerald-100/90 mt-0.5 font-mono-num">
                    Idle generation tripled (3.0x) for 60 seconds and gained +{outcome.bonusShards} Void Shards!
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-rose-950/45 border border-rose-500/50 flex items-center gap-3">
                <Sparkles className="w-7 h-7 text-rose-400 shrink-0" />
                <div>
                  <div className="font-cinzel text-base font-bold text-rose-200">
                    Rift Collapsed!
                  </div>
                  <div className="text-xs text-rose-100/90 mt-0.5 font-mono-num">
                    Harmonic phase missed. Lost {outcome.wagerAmount} {RESOURCE_META[wagerResource].label}.
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Return to Loft
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
