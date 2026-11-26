import React, { useEffect, useState } from 'react';
import {
  X,
  Trophy,
  Sparkles,
  Gem,
  Hammer,
  Layers,
  RefreshCw,
  Edit3,
  Check,
  Crown,
} from 'lucide-react';
import {
  DimensionConfig,
  LeaderboardEntry,
  LeaderboardSortKey,
  PlayerResources,
} from '../types/game';
import {
  fetchMultiverseLeaderboard,
  getSavedTravelerName,
  saveTravelerName,
} from '../game/leaderboardService';

interface LeaderboardModalProps {
  dimension: DimensionConfig;
  resources: PlayerResources;
  structuresBuiltCount: number;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  dimension,
  resources,
  structuresBuiltCount,
  onClose,
}) => {
  const [sortBy, setSortBy] = useState<LeaderboardSortKey>('totalResources');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [travelerName, setTravelerName] = useState(() => getSavedTravelerName());
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(travelerName);

  const loadLeaderboard = async (nameToUse: string, metric: LeaderboardSortKey) => {
    setIsLoading(true);
    const data = await fetchMultiverseLeaderboard({
      currentUserName: nameToUse,
      currentDimensionName: dimension.name,
      currentRole: dimension.role,
      resources,
      structuresBuilt: Math.max(structuresBuiltCount, dimension.structures.length),
      sortBy: metric,
    });
    setEntries(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadLeaderboard(travelerName, sortBy);
  }, [sortBy, travelerName, resources.celestialEssence, resources.aetherCrystals, structuresBuiltCount]);

  const handleSaveName = () => {
    const saved = saveTravelerName(draftName);
    setTravelerName(saved);
    setDraftName(saved);
    setIsEditingName(false);
  };

  const currentUserEntry = entries.find((e) => e.isCurrentUser);

  const sortOptions: { key: LeaderboardSortKey; label: string; icon: React.ReactNode }[] = [
    { key: 'totalResources', label: 'Total Accumulation', icon: <Layers className="w-3.5 h-3.5" /> },
    { key: 'celestialEssence', label: 'Essence', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { key: 'aetherCrystals', label: 'Crystals', icon: <Gem className="w-3.5 h-3.5" /> },
    { key: 'structuresBuilt', label: 'Structures', icon: <Hammer className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Multiverse Leaderboard
              </h2>
              <p className="text-xs text-slate-400">
                Global resource accumulation and architectural milestones across all explored Lofts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadLeaderboard(travelerName, sortBy)}
              title="Refresh rankings"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Player Standing & Editable Callsign */}
        <div className="bg-slate-950 border border-cyan-500/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-950 border border-cyan-500/50 flex flex-col items-center justify-center">
              <span className="text-[10px] text-cyan-400 uppercase font-bold">Rank</span>
              <span className="text-sm font-mono-num font-bold text-white">
                #{currentUserEntry?.rank ?? '-'}
              </span>
            </div>
            <div>
              {isEditingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    maxLength={24}
                    className="bg-slate-900 border border-cyan-400 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    className="p-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{travelerName}</span>
                  <button
                    onClick={() => {
                      setDraftName(travelerName);
                      setIsEditingName(true);
                    }}
                    className="text-slate-400 hover:text-cyan-300 transition"
                    title="Edit Traveler Callsign"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="text-[11px] text-slate-400">
                Exploring <span className="text-cyan-300">{dimension.name}</span> ·{' '}
                <span className="font-mono-num text-emerald-400">
                  {currentUserEntry?.totalResources.toLocaleString() ?? 0} total resources
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {sortOptions.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setSortBy(opt.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition ${
                  sortBy === opt.key
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Rankings Table */}
        <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950">
          <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <div className="col-span-1">Rank</div>
            <div className="col-span-4">Traveler & Loft</div>
            <div className="col-span-2 text-right">Total</div>
            <div className="col-span-2 text-right">Essence</div>
            <div className="col-span-2 text-right">Crystals</div>
            <div className="col-span-1 text-right">Built</div>
          </div>

          <div className="divide-y divide-slate-800/70">
            {entries.map((entry) => {
              const isTop3 = entry.rank <= 3;
              const rankColor =
                entry.rank === 1
                  ? 'text-amber-300'
                  : entry.rank === 2
                  ? 'text-slate-200'
                  : entry.rank === 3
                  ? 'text-orange-400'
                  : 'text-slate-400';

              return (
                <div
                  key={entry.id}
                  className={`grid grid-cols-12 gap-2 px-4 py-2.5 items-center text-xs transition ${
                    entry.isCurrentUser
                      ? 'bg-cyan-950/35 border-l-2 border-l-cyan-400'
                      : 'hover:bg-slate-900/60'
                  }`}
                >
                  <div className={`col-span-1 font-mono-num font-bold flex items-center gap-1 ${rankColor}`}>
                    {entry.rank === 1 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                    <span>#{entry.rank}</span>
                  </div>

                  <div className="col-span-4 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-semibold truncate ${
                          entry.isCurrentUser ? 'text-cyan-200' : isTop3 ? 'text-white' : 'text-slate-200'
                        }`}
                      >
                        {entry.playerName}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {entry.title} · {entry.favoriteLoft}
                    </div>
                  </div>

                  <div className="col-span-2 text-right font-mono-num font-bold text-emerald-400">
                    {entry.totalResources.toLocaleString()}
                  </div>

                  <div className="col-span-2 text-right font-mono-num text-cyan-300">
                    {entry.celestialEssence.toLocaleString()}
                  </div>

                  <div className="col-span-2 text-right font-mono-num text-blue-300">
                    {entry.aetherCrystals.toLocaleString()}
                  </div>

                  <div className="col-span-1 text-right font-mono-num text-slate-300">
                    {entry.structuresBuilt}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
