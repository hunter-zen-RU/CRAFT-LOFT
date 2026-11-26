import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, RotateCcw, Eye } from 'lucide-react';
import { SkyTheme, SkyboxCustomConfig } from '../types/game';
import {
  SKYBOX_PRESETS,
  drawSkyboxToCanvas,
  resolveSkyboxConfig,
} from '../game/skyboxGenerator';

interface SkyboxVisualizerProps {
  skyTheme: SkyTheme;
  skyboxConfig?: SkyboxCustomConfig;
  onChangeSkyTheme: (theme: SkyTheme, clearCustom?: boolean) => void;
  onChangeSkyboxConfig: (config: SkyboxCustomConfig | undefined) => void;
}

export const SkyboxVisualizer: React.FC<SkyboxVisualizerProps> = ({
  skyTheme,
  skyboxConfig,
  onChangeSkyTheme,
  onChangeSkyboxConfig,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [panRatio, setPanRatio] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartXRef = useRef(0);
  const panStartRef = useRef(0);

  const resolved = resolveSkyboxConfig(skyTheme, skyboxConfig);

  // Render full skymap onto offscreen canvas whenever theme/custom config changes
  useEffect(() => {
    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
      offscreenCanvasRef.current.width = 640;
      offscreenCanvasRef.current.height = 320;
    }
    drawSkyboxToCanvas(offscreenCanvasRef.current, skyTheme, skyboxConfig);
  }, [skyTheme, skyboxConfig]);

  // Animate & composite windowed panorama slice onto visible visualizer canvas
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isDragging) {
        setPanRatio((prev) => (prev + dt * 0.035) % 1);
      }
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isDragging]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const src = offscreenCanvasRef.current;
    if (!canvas || !src) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const sw = src.width;
    const sh = src.height;
    const sliceWidth = sw * 0.55;
    const offsetX = Math.floor(panRatio * sw);

    ctx.clearRect(0, 0, cw, ch);

    // Draw wrapping equirectangular sky window
    const firstPart = Math.min(sliceWidth, sw - offsetX);
    const firstDestW = (firstPart / sliceWidth) * cw;
    ctx.drawImage(src, offsetX, 0, firstPart, sh * 0.65, 0, 0, firstDestW, ch);

    if (firstPart < sliceWidth) {
      const rem = sliceWidth - firstPart;
      const remDestW = cw - firstDestW;
      ctx.drawImage(src, 0, 0, rem, sh * 0.65, firstDestW, 0, remDestW, ch);
    }

    // Subtle low-poly mountain silhouette overlay along bottom horizon for spatial scale
    ctx.fillStyle = 'rgba(10, 15, 28, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, ch);
    const peaks = [0, 0.14, 0.28, 0.42, 0.58, 0.72, 0.86, 1.0];
    const heights = [0.84, 0.73, 0.81, 0.69, 0.79, 0.71, 0.82, 0.85];
    peaks.forEach((px, idx) => {
      ctx.lineTo(px * cw, heights[idx] * ch);
    });
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fill();
  }, [panRatio, skyTheme, skyboxConfig]);

  const updateCustomField = <K extends keyof SkyboxCustomConfig>(
    key: K,
    val: SkyboxCustomConfig[K]
  ) => {
    onChangeSkyboxConfig({
      zenithColor: skyboxConfig?.zenithColor || resolved.zenithColor,
      horizonColor: skyboxConfig?.horizonColor || resolved.horizonColor,
      nebulaTint: skyboxConfig?.nebulaTint || resolved.nebulaTint,
      starDensity: skyboxConfig?.starDensity ?? resolved.starDensity,
      [key]: val,
    });
  };

  const presetList = Object.values(SKYBOX_PRESETS);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Skybox Visualizer
          </span>
        </div>
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <Eye className="w-3 h-3 text-cyan-400" />
          <span>Drag preview to pan 360°</span>
        </span>
      </div>

      {/* Live Panoramic Skymap Preview */}
      <div className="relative rounded-xl overflow-hidden border border-slate-700/80 select-none">
        <canvas
          ref={previewCanvasRef}
          width={520}
          height={140}
          onMouseDown={(e) => {
            setIsDragging(true);
            dragStartXRef.current = e.clientX;
            panStartRef.current = panRatio;
          }}
          onMouseMove={(e) => {
            if (!isDragging) return;
            const dx = e.clientX - dragStartXRef.current;
            const next = (panStartRef.current - dx / 400 + 1) % 1;
            setPanRatio(next);
          }}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          className="w-full h-[132px] block cursor-grab active:cursor-grabbing"
        />
        <div className="absolute top-2.5 left-3 bg-slate-950/85 border border-slate-700/80 px-2.5 py-1 rounded-lg pointer-events-none">
          <div className="text-[11px] font-bold text-white">{resolved.label}</div>
          <div className="text-[10px] text-slate-300">{resolved.description}</div>
        </div>
      </div>

      {/* Skymap Preset Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {presetList.map((preset) => {
          const isSelected = skyTheme === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeSkyTheme(preset.id, true)}
              className={`p-2 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                isSelected
                  ? 'bg-slate-800 border-cyan-400 text-white shadow'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <div
                className="w-full h-5 rounded-md border border-white/10"
                style={{
                  background: `linear-gradient(180deg, ${preset.zenithColor} 0%, ${preset.horizonColor} 65%, ${preset.nebulaTint} 100%)`,
                }}
              />
              <span className="text-[11px] font-semibold truncate">{preset.label}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Skymap Color & Star Density Tuning */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-slate-800/80">
        <label className="flex flex-col gap-1 text-[10px] text-slate-400 font-semibold">
          <span>Zenith Tone</span>
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
            <input
              type="color"
              value={resolved.zenithColor}
              onChange={(e) => updateCustomField('zenithColor', e.target.value)}
              className="w-5 h-5 bg-transparent border-0 cursor-pointer"
            />
            <span className="font-mono text-[10px] text-slate-300 uppercase">
              {resolved.zenithColor}
            </span>
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[10px] text-slate-400 font-semibold">
          <span>Horizon Glow</span>
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
            <input
              type="color"
              value={resolved.horizonColor}
              onChange={(e) => updateCustomField('horizonColor', e.target.value)}
              className="w-5 h-5 bg-transparent border-0 cursor-pointer"
            />
            <span className="font-mono text-[10px] text-slate-300 uppercase">
              {resolved.horizonColor}
            </span>
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[10px] text-slate-400 font-semibold">
          <span>Aurora / Nebula</span>
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
            <input
              type="color"
              value={resolved.nebulaTint}
              onChange={(e) => updateCustomField('nebulaTint', e.target.value)}
              className="w-5 h-5 bg-transparent border-0 cursor-pointer"
            />
            <span className="font-mono text-[10px] text-slate-300 uppercase">
              {resolved.nebulaTint}
            </span>
          </div>
        </label>

        <div className="flex flex-col gap-1 text-[10px] text-slate-400 font-semibold">
          <div className="flex items-center justify-between">
            <span>Stars ({Math.round(resolved.starDensity * 100)}%)</span>
            {skyboxConfig && (
              <button
                type="button"
                onClick={() => onChangeSkyboxConfig(undefined)}
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
                title="Reset preset colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
          <input
            type="range"
            min="0.2"
            max="2.0"
            step="0.1"
            value={resolved.starDensity}
            onChange={(e) => updateCustomField('starDensity', parseFloat(e.target.value))}
            className="w-full accent-cyan-400 mt-1"
          />
        </div>
      </div>
    </div>
  );
};
