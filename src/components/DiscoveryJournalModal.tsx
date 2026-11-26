import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Lock,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  Navigation,
  X,
} from 'lucide-react';
import {
  DimensionConfig,
  LoftDiscoveryRecord,
} from '../types/game';
import {
  BIOME_CODEX,
  LANDMARK_CATALOG,
  detectBiomeAtPosition,
} from '../game/discoveryJournal';

interface DiscoveryJournalModalProps {
  dimension: DimensionConfig;
  record: LoftDiscoveryRecord;
  playerPos: { x: number; y: number; z: number };
  onWarpToCoordinates?: (x: number, z: number) => void;
  onClose: () => void;
}

function getCardinalHint(dx: number, dz: number): string {
  const angle = Math.atan2(dx, -dz) * (180 / Math.PI);
  const normalized = (angle + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'North';
  if (normalized < 67.5) return 'Northeast';
  if (normalized < 112.5) return 'East';
  if (normalized < 157.5) return 'Southeast';
  if (normalized < 202.5) return 'South';
  if (normalized < 247.5) return 'Southwest';
  if (normalized < 292.5) return 'West';
  return 'Northwest';
}

export const DiscoveryJournalModal: React.FC<DiscoveryJournalModalProps> = ({
  dimension,
  record,
  playerPos,
  onWarpToCoordinates,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'biomes' | 'landmarks'>('biomes');

  const currentBiomeId = detectBiomeAtPosition(playerPos.x, playerPos.y, playerPos.z);
  const currentBiomeMeta = BIOME_CODEX.find((b) => b.id === currentBiomeId);

  const unlockedBiomesCount = record.unlockedBiomes.length;
  const discoveredLandmarksCount = record.landmarkHistory.length;

  const undiscoveredLandmarks = LANDMARK_CATALOG.filter(
    (lm) => !record.landmarkHistory.some((entry) => entry.landmarkId === lm.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                  Discovery Journal
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                  {dimension.name}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Track unlocked celestial biomes and chronicle discovered landmarks across this Loft.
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

        {/* Current Location & Summary Strip */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-400">Current Region:</span>
            <span
              className="font-semibold"
              style={{ color: currentBiomeMeta?.accentColor || '#38bdf8' }}
            >
              {currentBiomeMeta?.name || 'Aether Meadow'}
            </span>
            <span className="text-slate-500 font-mono-num">
              ({Math.round(playerPos.x)}, {Math.round(playerPos.y)}, {Math.round(playerPos.z)})
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono-num">
            <span className="text-emerald-300 font-semibold">
              {unlockedBiomesCount}/{BIOME_CODEX.length} Biomes
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-cyan-300 font-semibold">
              {discoveredLandmarksCount}/{LANDMARK_CATALOG.length} Landmarks
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('biomes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
              activeTab === 'biomes'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Celestial Biomes ({unlockedBiomesCount}/{BIOME_CODEX.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('landmarks')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
              activeTab === 'landmarks'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Landmark History ({discoveredLandmarksCount})</span>
          </button>
        </div>

        {/* Tab 1: Biomes */}
        {activeTab === 'biomes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {BIOME_CODEX.map((biome) => {
              const unlocked = record.unlockedBiomes.includes(biome.id);
              const isHere = currentBiomeId === biome.id;

              return (
                <div
                  key={biome.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                    unlocked
                      ? 'bg-slate-800/70 border-slate-700/80 shadow-md'
                      : 'bg-slate-950/90 border-slate-800/70 opacity-80'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            backgroundColor: unlocked ? biome.accentColor : '#334155',
                          }}
                        />
                        <h3 className="font-cinzel text-sm font-bold text-white">
                          {unlocked ? biome.name : 'Uncharted Biome'}
                        </h3>
                      </div>

                      {isHere ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                          Exploring
                        </span>
                      ) : unlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </div>

                    <div className="text-[11px] font-medium text-slate-300 mb-1">
                      {unlocked ? biome.subtitle : 'Venture beyond your current horizon to chart.'}
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {unlocked
                        ? biome.description
                        : 'Telemetry sensors detect distinct geological signatures in this sector.'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-700/40 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {unlocked ? `Primary: ${biome.primaryResource}` : 'Resource: Unknown'}
                    </span>
                    <span className="font-mono-num text-cyan-300">{biome.regionHint}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Landmarks History & Radar */}
        {activeTab === 'landmarks' && (
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            {/* Discovered History */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Chronological Landmark Log
              </span>

              {record.landmarkHistory.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-500">
                  No landmarks charted yet in this Loft. Explore the terrain to log discoveries!
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {record.landmarkHistory.map((entry) => {
                    const lmMeta = LANDMARK_CATALOG.find((l) => l.id === entry.landmarkId);
                    const biomeMeta = BIOME_CODEX.find((b) => b.id === entry.biome);
                    return (
                      <div
                        key={entry.landmarkId}
                        className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="font-cinzel text-sm font-bold text-white">
                              {entry.name}
                            </span>
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-700"
                              style={{ color: biomeMeta?.accentColor || '#38bdf8' }}
                            >
                              {biomeMeta?.name || entry.biome}
                            </span>
                          </div>

                          <span className="text-[11px] font-mono-num text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(entry.discoveredAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        {lmMeta && (
                          <p className="text-xs text-slate-300 pl-6">{lmMeta.description}</p>
                        )}

                        <div className="pl-6 flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-mono-num text-slate-400">
                            Coordinates: ({entry.x}, {entry.y}, {entry.z})
                          </span>
                          {onWarpToCoordinates && (
                            <button
                              onClick={() => {
                                onWarpToCoordinates(entry.x, entry.z);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                            >
                              <Navigation className="w-3 h-3 text-cyan-400" />
                              <span>Warp</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Undiscovered Radar */}
            {undiscoveredLandmarks.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Uncharted Signals ({undiscoveredLandmarks.length} Remaining)
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {undiscoveredLandmarks.map((lm) => {
                    const dx = lm.x - playerPos.x;
                    const dz = lm.z - playerPos.z;
                    const dist = Math.round(Math.hypot(dx, dz));
                    const dir = getCardinalHint(dx, dz);
                    return (
                      <div
                        key={lm.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-300 truncate">
                              Unknown Signal
                            </div>
                            <div className="text-[10px] text-slate-500 capitalize">
                              {lm.biome === 'skyIslands' ? 'High Altitude Island' : `${dir} Sector`}
                            </div>
                          </div>
                        </div>

                        <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
                          {dist}m {dir}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
