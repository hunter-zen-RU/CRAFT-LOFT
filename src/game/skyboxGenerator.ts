import * as THREE from 'three';
import { SkyTheme, SkyboxCustomConfig } from '../types/game';

export interface SkyboxPreset {
  id: SkyTheme;
  label: string;
  description: string;
  zenithColor: string;
  horizonColor: string;
  nebulaTint: string;
  fogColor: string;
  starDensity: number;
}

export const SKYBOX_PRESETS: Record<SkyTheme, SkyboxPreset> = {
  aurora: {
    id: 'aurora',
    label: 'Aether Aurora',
    description: 'Shimmering polar ribbons over a deep cobalt horizon.',
    zenithColor: '#041226',
    horizonColor: '#0c4a6e',
    nebulaTint: '#38bdf8',
    fogColor: '#091e2f',
    starDensity: 1.0,
  },
  nebula: {
    id: 'nebula',
    label: 'Cosmic Nebula',
    description: 'Violet stardust clouds swirling across an astral veil.',
    zenithColor: '#130521',
    horizonColor: '#4c1d95',
    nebulaTint: '#d946ef',
    fogColor: '#1b0b2b',
    starDensity: 1.35,
  },
  solar: {
    id: 'solar',
    label: 'Solar Corona',
    description: 'Amber coronal flares and superheated volcanic dusk.',
    zenithColor: '#1a0a04',
    horizonColor: '#7c2d12',
    nebulaTint: '#fb923c',
    fogColor: '#271406',
    starDensity: 0.75,
  },
  void: {
    id: 'void',
    label: 'Abyssal Void',
    description: 'Near-absolute zero starlight piercing dark matter space.',
    zenithColor: '#020308',
    horizonColor: '#0f172a',
    nebulaTint: '#6366f1',
    fogColor: '#050814',
    starDensity: 1.6,
  },
  twilight: {
    id: 'twilight',
    label: 'Starlight Twilight',
    description: 'Indigo evening band with crisp silver constellations.',
    zenithColor: '#090d24',
    horizonColor: '#312e81',
    nebulaTint: '#818cf8',
    fogColor: '#0c1322',
    starDensity: 1.15,
  },
};

export function resolveSkyboxConfig(
  theme: SkyTheme,
  custom?: SkyboxCustomConfig
): SkyboxPreset {
  const base = SKYBOX_PRESETS[theme] || SKYBOX_PRESETS.aurora;
  if (!custom) return base;
  return {
    ...base,
    zenithColor: custom.zenithColor || base.zenithColor,
    horizonColor: custom.horizonColor || base.horizonColor,
    nebulaTint: custom.nebulaTint || base.nebulaTint,
    fogColor: custom.horizonColor || base.fogColor,
    starDensity:
      typeof custom.starDensity === 'number'
        ? Math.max(0.2, Math.min(2.0, custom.starDensity))
        : base.starDensity,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function drawSkyboxToCanvas(
  canvas: HTMLCanvasElement,
  theme: SkyTheme,
  custom?: SkyboxCustomConfig
): SkyboxPreset {
  const cfg = resolveSkyboxConfig(theme, custom);
  const ctx = canvas.getContext('2d');
  if (!ctx) return cfg;

  const w = canvas.width;
  const h = canvas.height;

  // Vertical gradient (zenith -> horizon -> abyssal nadir)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0.0, cfg.zenithColor);
  skyGrad.addColorStop(0.46, cfg.horizonColor);
  skyGrad.addColorStop(0.55, cfg.fogColor);
  skyGrad.addColorStop(1.0, cfg.zenithColor);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Horizon celestial glow band
  const bandGrad = ctx.createLinearGradient(0, h * 0.28, 0, h * 0.62);
  bandGrad.addColorStop(0, hexToRgba(cfg.nebulaTint, 0));
  bandGrad.addColorStop(0.55, hexToRgba(cfg.nebulaTint, 0.26));
  bandGrad.addColorStop(1, hexToRgba(cfg.nebulaTint, 0));
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, h * 0.28, w, h * 0.34);

  // Flowing aurora / nebula ribbons across upper hemisphere
  ctx.save();
  for (let band = 0; band < 3; band++) {
    const baseY = h * (0.2 + band * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += Math.max(8, w / 32)) {
      const t = (x / w) * Math.PI * 2;
      const y =
        baseY +
        Math.sin(t * (band + 1) + band * 1.4) * (h * 0.04) +
        Math.cos(t * 2 - band) * (h * 0.02);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + h * 0.14);
    ctx.lineTo(0, baseY + h * 0.14);
    ctx.closePath();

    const ribbonGrad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + h * 0.14);
    ribbonGrad.addColorStop(0, hexToRgba(cfg.nebulaTint, 0.22 - band * 0.05));
    ribbonGrad.addColorStop(0.5, hexToRgba('#ffffff', 0.07));
    ribbonGrad.addColorStop(1, hexToRgba(cfg.nebulaTint, 0));
    ctx.fillStyle = ribbonGrad;
    ctx.fill();
  }
  ctx.restore();

  // Deterministic procedural starfield
  let seed = 4242;
  for (let i = 0; i < cfg.id.length; i++) seed += cfg.id.charCodeAt(i) * (i + 1);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const starCount = Math.round(280 * cfg.starDensity);
  for (let i = 0; i < starCount; i++) {
    const sx = rand() * w;
    const sy = rand() * (h * 0.68);
    const radius = rand() < 0.14 ? 1.8 : rand() < 0.45 ? 1.1 : 0.7;
    const alpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = rand() < 0.22 ? hexToRgba(cfg.nebulaTint, alpha) : `rgba(248, 250, 252, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  return cfg;
}

export function createProceduralSkyboxTexture(
  theme: SkyTheme,
  custom?: SkyboxCustomConfig
): { texture: THREE.CanvasTexture; preset: SkyboxPreset } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const preset = drawSkyboxToCanvas(canvas, theme, custom);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;

  return { texture, preset };
}
