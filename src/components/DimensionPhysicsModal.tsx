import React from 'react';
import { X, Sliders, Wind, Crown, RotateCcw } from 'lucide-react';
import { DimensionConfig, SkyTheme, SkyboxCustomConfig, WeatherType } from '../types/game';
import { SkyboxVisualizer } from './SkyboxVisualizer';

interface DimensionPhysicsModalProps {
  dimension: DimensionConfig;
  onUpdateDimension: (updated: DimensionConfig) => void;
  onClose: () => void;
}

export const DimensionPhysicsModal: React.FC<DimensionPhysicsModalProps> = ({
  dimension,
  onUpdateDimension,
  onClose,
}) => {
  const updateProp = <K extends keyof DimensionConfig>(key: K, value: DimensionConfig[K]) => {
    onUpdateDimension({
      ...dimension,
      [key]: value,
    });
  };

  const weatherTypes: { id: WeatherType; label: string }[] = [
    { id: 'calm', label: 'Calm Ether' },
    { id: 'crystalRain', label: 'Crystal Dust' },
    { id: 'solarWind', label: 'Solar Wind' },
    { id: 'aetherStorm', label: 'Aether Surge' },
  ];

  const handleChangeSkyTheme = (theme: SkyTheme, clearCustom?: boolean) => {
    onUpdateDimension({
      ...dimension,
      skyTheme: theme,
      skyboxConfig: clearCustom ? undefined : dimension.skyboxConfig,
    });
  };

  const handleChangeSkyboxConfig = (cfg: SkyboxCustomConfig | undefined) => {
    onUpdateDimension({
      ...dimension,
      skyboxConfig: cfg,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-500/50 flex items-center justify-center text-purple-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Loft Environmental Physics
              </h2>
              <p className="text-xs text-slate-400">
                Personalize dimension gravity, celestial skybox visualizer, atmospheric weather, and role.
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

        {/* Sliders Container */}
        <div className="flex flex-col gap-4">
          {/* God Mode / Role */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="w-5 h-5 text-amber-400" />
              <div>
                <span className="text-xs font-bold text-white block">
                  Ascend to God Mode
                </span>
                <span className="text-[11px] text-slate-400">
                  Grants unlimited flight (F key), instant break, and celestial halo.
                </span>
              </div>
            </div>
            <button
              onClick={() => updateProp('role', dimension.role === 'god' ? 'traveler' : 'god')}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition border ${
                dimension.role === 'god'
                  ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {dimension.role === 'god' ? 'God Enabled' : 'Become God'}
            </button>
          </div>

          {/* Interactive Skybox Visualizer */}
          <SkyboxVisualizer
            skyTheme={dimension.skyTheme}
            skyboxConfig={dimension.skyboxConfig}
            onChangeSkyTheme={handleChangeSkyTheme}
            onChangeSkyboxConfig={handleChangeSkyboxConfig}
          />

          {/* Gravity Slider */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Planetary Gravity
              </span>
              <span className="text-xs font-mono-num text-cyan-400">
                {dimension.gravity} m/s²
              </span>
            </div>
            <input
              type="range"
              min="-25"
              max="-2"
              step="0.5"
              value={dimension.gravity}
              onChange={(e) => updateProp('gravity', parseFloat(e.target.value))}
              className="w-full accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>-25 (Heavy Jupiter)</span>
              <span>-9.8 (Earth Standard)</span>
              <span>-2 (Cosmic Low-G)</span>
            </div>
          </div>

          {/* Jump Force & Velocity Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Jump Impulse
                </span>
                <span className="text-xs font-mono-num text-purple-400">
                  {dimension.jumpForce} m/s
                </span>
              </div>
              <input
                type="range"
                min="8"
                max="28"
                step="1"
                value={dimension.jumpForce}
                onChange={(e) => updateProp('jumpForce', parseFloat(e.target.value))}
                className="w-full accent-purple-400"
              />
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Traveler Velocity
                </span>
                <span className="text-xs font-mono-num text-emerald-400">
                  {dimension.playerSpeed} m/s
                </span>
              </div>
              <input
                type="range"
                min="6"
                max="24"
                step="1"
                value={dimension.playerSpeed}
                onChange={(e) => updateProp('playerSpeed', parseFloat(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>
          </div>

          {/* Weather Selector */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1.5 block">
              Atmospheric Weather
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {weatherTypes.map((wt) => (
                <button
                  key={wt.id}
                  onClick={() => updateProp('weather', wt.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                    dimension.weather === wt.id
                      ? 'bg-slate-800 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="truncate">{wt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <button
            onClick={() => {
              onUpdateDimension({
                ...dimension,
                gravity: -9.8,
                jumpForce: 13,
                playerSpeed: 10,
                role: 'traveler',
                skyboxConfig: undefined,
              });
            }}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition shadow"
          >
            Apply Environmental Changes
          </button>
        </div>
      </div>
    </div>
  );
};

