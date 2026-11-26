import React, { useState } from 'react';
import { X, Compass, Globe, Sparkles, Copy, Download, Upload, Check, Star, Trash2, Code2 } from 'lucide-react';
import { DimensionConfig, PlayerRole } from '../types/game';
import { getEffectiveLofts, saveCustomLoft } from '../game/customRegistry';
import { sound } from '../game/audio';

const FAVORITES_STORAGE_KEY = 'craftloft_favorite_lofts_v1';

function loadFavoriteLofts(): DimensionConfig[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((d) => d && typeof d.id === 'string' && typeof d.name === 'string');
      }
    }
  } catch {
    // Fallback
  }
  return [];
}

function saveFavoriteLofts(lofts: DimensionConfig[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(lofts));
  } catch {
    // Ignore storage quota errors
  }
}

interface LoftTerminalModalProps {
  currentDimension: DimensionConfig;
  onSelectDimension: (dimension: DimensionConfig) => void;
  onOpenCodeStudio?: () => void;
  onClose: () => void;
}

export const LoftTerminalModal: React.FC<LoftTerminalModalProps> = ({
  currentDimension,
  onSelectDimension,
  onOpenCodeStudio,
  onClose,
}) => {
  const effectiveLofts = getEffectiveLofts();
  const [activeTab, setActiveTab] = useState<'presets' | 'favorites' | 'create' | 'import'>('presets');
  const [copied, setCopied] = useState(false);
  const [favorites, setFavorites] = useState<DimensionConfig[]>(() => loadFavoriteLofts());

  // New dimension state
  const [customName, setCustomName] = useState('Nebula Sanctum');
  const [customSeed, setCustomSeed] = useState(Math.floor(1000 + Math.random() * 9000));
  const [customRole, setCustomRole] = useState<PlayerRole>('traveler');
  const [customGravity, setCustomGravity] = useState(-9.8);
  const [saveCustomToFavorites, setSaveCustomToFavorites] = useState(true);

  // Import code state
  const [importCode, setImportCode] = useState('');
  const [importError, setImportError] = useState('');

  const isFavorited = (loftId: string) => favorites.some((f) => f.id === loftId);

  const toggleFavorite = (loft: DimensionConfig) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === loft.id);
      const next = exists
        ? prev.filter((f) => f.id !== loft.id)
        : [loft, ...prev];
      saveFavoriteLofts(next);
      return next;
    });
  };

  const handleWarpToPreset = (loft: DimensionConfig) => {
    sound.playWarp();
    onSelectDimension(loft);
    onClose();
  };

  const handleCreateCustom = () => {
    const newLoft: DimensionConfig = {
      id: `custom_loft_${Date.now()}`,
      seed: customSeed,
      name: customName,
      tagline: `A custom realm woven into the cosmic fabric. Seed: ${customSeed}`,
      role: customRole,
      gravity: customGravity,
      jumpForce: customGravity > -5 ? 16 : 13,
      playerSpeed: customRole === 'god' ? 14 : 10,
      daySpeed: 0.8,
      skyTheme: customRole === 'god' ? 'twilight' : 'aurora',
      weather: 'calm',
      timeOfDay: 0.1,
      biomes: ['meadow', 'crystalCrater', 'ancientRuins'],
      structures: [],
      isCustom: true,
    };
    saveCustomLoft(newLoft);
    if (saveCustomToFavorites) {
      setFavorites((prev) => {
        const next = [newLoft, ...prev];
        saveFavoriteLofts(next);
        return next;
      });
    }
    sound.playWarp();
    onSelectDimension(newLoft);
    onClose();
  };

  const handleExport = () => {
    const exportData = JSON.stringify(currentDimension);
    navigator.clipboard.writeText(exportData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = () => {
    try {
      setImportError('');
      const parsed = JSON.parse(importCode);
      if (!parsed.name || parsed.seed === undefined) {
        throw new Error('Invalid dimension structure');
      }
      sound.playWarp();
      onSelectDimension(parsed);
      onClose();
    } catch {
      setImportError('Invalid Loft code format. Please verify the copied string.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Multiverse Loft Terminal
              </h2>
              <p className="text-xs text-slate-400">
                Warp between infinite dimensions or weave a custom reality with custom environmental physics.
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

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setActiveTab('presets')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'presets'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Known Lofts</span>
            </button>

            <button
              onClick={() => setActiveTab('favorites')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'favorites'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favorites.length > 0 ? 'text-amber-400 fill-amber-400' : ''}`} />
              <span>Favorites ({favorites.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('create')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'create'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Create Custom</span>
            </button>

            <button
              onClick={() => setActiveTab('import')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'import'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => toggleFavorite(currentDimension)}
              title={isFavorited(currentDimension.id) ? 'Remove current loft from favorites' : 'Save current loft to favorites'}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition ${
                isFavorited(currentDimension.id)
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isFavorited(currentDimension.id) ? 'text-amber-400 fill-amber-400' : 'text-slate-400'
                }`}
              />
              <span>{isFavorited(currentDimension.id) ? 'Favorited' : 'Favorite Current'}</span>
            </button>

            {onOpenCodeStudio && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCodeStudio();
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-950/70 border border-cyan-500/40 text-xs font-medium text-cyan-300 hover:text-white flex items-center gap-1.5 transition"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Edit Code</span>
              </button>
            )}

            <button
              onClick={handleExport}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Known Lofts */}
        {activeTab === 'presets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {effectiveLofts.map((loft) => {
              const isCurrent = currentDimension.id === loft.id;
              const fav = isFavorited(loft.id);
              return (
                <div
                  key={loft.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                    isCurrent
                      ? 'bg-amber-950/20 border-amber-400/80 shadow-md'
                      : 'bg-slate-800/60 border-slate-700/70 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-cinzel text-sm font-bold text-white truncate">
                        {loft.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-800/60">
                          {loft.role}
                        </span>
                        <button
                          onClick={() => toggleFavorite(loft)}
                          title={fav ? 'Remove from favorites' : 'Save to favorites'}
                          className={`p-1 rounded-lg border transition ${
                            fav
                              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${fav ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">{loft.tagline}</p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-300 font-mono-num">
                      <span>Gravity: {loft.gravity} m/s²</span>
                      <span>•</span>
                      <span className="capitalize">{loft.skyTheme} Sky</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleWarpToPreset(loft)}
                    disabled={isCurrent}
                    className={`w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                      isCurrent
                        ? 'bg-slate-800 text-slate-500 cursor-default'
                        : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white shadow'
                    }`}
                  >
                    <Compass className="w-4 h-4" />
                    <span>{isCurrent ? 'Currently Exploring' : 'Warp to Loft'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Favorite Dimensions */}
        {activeTab === 'favorites' && (
          favorites.length === 0 ? (
            <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center flex flex-col items-center gap-2">
              <Star className="w-8 h-8 text-slate-600" />
              <h3 className="text-sm font-bold text-slate-200">No Favorite Dimensions Saved Yet</h3>
              <p className="text-xs text-slate-400 max-w-md">
                Click the star icon on any dimension or use "Favorite Current" above to bookmark your favorite Lofts for instant quick travel.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {favorites.map((loft) => {
                const isCurrent = currentDimension.id === loft.id;
                return (
                  <div
                    key={loft.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                      isCurrent
                        ? 'bg-amber-950/20 border-amber-400/80 shadow-md'
                        : 'bg-slate-800/60 border-slate-700/70 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-cinzel text-sm font-bold text-white truncate">
                          {loft.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-800/60">
                            {loft.role}
                          </span>
                          <button
                            onClick={() => toggleFavorite(loft)}
                            title="Remove from favorites"
                            className="p-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-400 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">{loft.tagline}</p>
                      <div className="flex items-center gap-2.5 mt-2 text-[11px] text-slate-300 font-mono-num flex-wrap">
                        <span>Seed: {loft.seed}</span>
                        <span>•</span>
                        <span>{loft.gravity} m/s²</span>
                        <span>•</span>
                        <span className="capitalize">{loft.skyTheme}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleWarpToPreset(loft)}
                      disabled={isCurrent}
                      className={`w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                        isCurrent
                          ? 'bg-slate-800 text-slate-500 cursor-default'
                          : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white shadow'
                      }`}
                    >
                      <Compass className="w-4 h-4" />
                      <span>{isCurrent ? 'Currently Exploring' : 'Quick Warp'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Tab 2: Create Custom */}
        {activeTab === 'create' && (
          <div className="flex flex-col gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">
                  Dimension Name
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">
                  Cosmic Seed (Procedural Landscape)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={customSeed}
                    onChange={(e) => setCustomSeed(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => setCustomSeed(Math.floor(1000 + Math.random() * 9000))}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                  >
                    Random
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">
                  Dimensional Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['traveler', 'architect', 'god'] as PlayerRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setCustomRole(r)}
                      className={`py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                        customRole === r
                          ? 'bg-amber-500/25 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-400 font-semibold">
                    Gravity Constant
                  </label>
                  <span className="text-xs font-mono-num text-amber-400">
                    {customGravity} m/s²
                  </span>
                </div>
                <input
                  type="range"
                  min="-25"
                  max="-2"
                  step="0.5"
                  value={customGravity}
                  onChange={(e) => setCustomGravity(parseFloat(e.target.value))}
                  className="w-full accent-amber-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>-25 (Heavy Jupiter)</span>
                  <span>-9.8 (Earth)</span>
                  <span>-2 (Cosmic Float)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSaveCustomToFavorites(!saveCustomToFavorites)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                  saveCustomToFavorites
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${saveCustomToFavorites ? 'fill-amber-400 text-amber-400' : ''}`} />
                <span>Save to Favorites</span>
              </button>

              <button
                onClick={handleCreateCustom}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>Weave Dimension & Warp In</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Import Code */}
        {activeTab === 'import' && (
          <div className="flex flex-col gap-3 bg-slate-950 p-5 rounded-xl border border-slate-800">
            <label className="text-xs text-slate-400 font-semibold">
              Paste Multiverse Loft Seed JSON
            </label>
            <textarea
              rows={4}
              value={importCode}
              onChange={(e) => setImportCode(e.target.value)}
              placeholder='{"id":"loft_custom","seed":4209,"name":"My Celestial Haven"...}'
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
            />
            {importError && (
              <span className="text-xs text-rose-400">{importError}</span>
            )}
            <button
              onClick={handleImport}
              className="py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              <span>Load & Warp to Shared Dimension</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
