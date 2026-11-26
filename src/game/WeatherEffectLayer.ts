import * as THREE from 'three';
import { SkyTheme, WeatherType } from '../types/game';

const PARTICLE_COUNT = 480;
const VOLUME_XZ = 72;
const VOLUME_Y = 34;

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WeatherEffectLayer {
  public readonly points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private texture: THREE.CanvasTexture;

  private positions: Float32Array;
  private offsets: Float32Array; // local coordinates in [-VOLUME_XZ/2, VOLUME_XZ/2], [0, VOLUME_Y]
  private speeds: Float32Array;
  private phases: Float32Array;

  private weather: WeatherType;
  private skyTheme: SkyTheme;
  private elapsed: number = 0;

  // Weather behavior parameters
  private vxBase: number = 0.25;
  private vyBase: number = 0.35;
  private vzBase: number = 0.15;
  private swirlStrength: number = 0.4;
  private activeRatio: number = 0.45;

  constructor(initialWeather: WeatherType, initialSkyTheme: SkyTheme) {
    this.weather = initialWeather;
    this.skyTheme = initialSkyTheme;

    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(PARTICLE_COUNT * 3);
    this.offsets = new Float32Array(PARTICLE_COUNT * 3);
    this.speeds = new Float32Array(PARTICLE_COUNT);
    this.phases = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.offsets[i * 3] = (Math.random() - 0.5) * VOLUME_XZ;
      this.offsets[i * 3 + 1] = Math.random() * VOLUME_Y;
      this.offsets[i * 3 + 2] = (Math.random() - 0.5) * VOLUME_XZ;

      this.positions[i * 3] = this.offsets[i * 3];
      this.positions[i * 3 + 1] = this.offsets[i * 3 + 1];
      this.positions[i * 3 + 2] = this.offsets[i * 3 + 2];

      this.speeds[i] = 0.65 + Math.random() * 0.85;
      this.phases[i] = Math.random() * Math.PI * 2;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    this.texture = createSoftParticleTexture();
    this.material = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      map: this.texture,
      size: 0.45,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'WeatherEffectLayer';
    this.points.frustumCulled = false;

    this.applyWeatherProfile();
  }

  public setWeather(weather: WeatherType, skyTheme: SkyTheme) {
    if (this.weather === weather && this.skyTheme === skyTheme) return;
    this.weather = weather;
    this.skyTheme = skyTheme;
    this.applyWeatherProfile();
  }

  private applyWeatherProfile() {
    switch (this.weather) {
      case 'calm': {
        // Subtle floating aether dust motes
        const calmColor =
          this.skyTheme === 'solar'
            ? 0xfde68a
            : this.skyTheme === 'nebula'
            ? 0xd8b4fe
            : 0x7dd3fc;
        this.material.color.setHex(calmColor);
        this.material.size = 0.38;
        this.material.opacity = 0.45;
        this.vxBase = 0.35;
        this.vyBase = 0.45; // gentle upward float
        this.vzBase = 0.2;
        this.swirlStrength = 0.55;
        this.activeRatio = 0.45;
        break;
      }
      case 'crystalRain': {
        // Falling crystalline droplets & prism dust
        this.material.color.setHex(0x38bdf8);
        this.material.size = 0.42;
        this.material.opacity = 0.72;
        this.vxBase = 0.8;
        this.vyBase = -11.5;
        this.vzBase = 0.4;
        this.swirlStrength = 0.25;
        this.activeRatio = 0.9;
        break;
      }
      case 'solarWind': {
        // Sweeping golden sparks & embers
        this.material.color.setHex(0xfb923c);
        this.material.size = 0.52;
        this.material.opacity = 0.78;
        this.vxBase = 8.5;
        this.vyBase = -2.8;
        this.vzBase = 3.2;
        this.swirlStrength = 1.4;
        this.activeRatio = 0.75;
        break;
      }
      case 'aetherStorm': {
        // Energetic swirling cosmic storm sparks
        this.material.color.setHex(0xc084fc);
        this.material.size = 0.56;
        this.material.opacity = 0.82;
        this.vxBase = 6.2;
        this.vyBase = -8.2;
        this.vzBase = -4.5;
        this.swirlStrength = 3.2;
        this.activeRatio = 1.0;
        break;
      }
    }

    const activeCount = Math.floor(PARTICLE_COUNT * this.activeRatio);
    this.geometry.setDrawRange(0, activeCount);
  }

  public update(dt: number, anchorPos: THREE.Vector3) {
    this.elapsed += dt;
    const halfXZ = VOLUME_XZ * 0.5;
    const activeCount = Math.floor(PARTICLE_COUNT * this.activeRatio);

    for (let i = 0; i < activeCount; i++) {
      const idx = i * 3;
      const spd = this.speeds[i];
      const phase = this.phases[i];

      const swirlX = Math.sin(this.elapsed * 1.4 + phase) * this.swirlStrength;
      const swirlZ = Math.cos(this.elapsed * 1.2 + phase * 1.3) * this.swirlStrength;

      let ox = this.offsets[idx] + (this.vxBase * spd + swirlX) * dt;
      let oy = this.offsets[idx + 1] + this.vyBase * spd * dt;
      let oz = this.offsets[idx + 2] + (this.vzBase * spd + swirlZ) * dt;

      // Wrap coordinates within local bounding box around player
      if (ox > halfXZ) ox -= VOLUME_XZ;
      else if (ox < -halfXZ) ox += VOLUME_XZ;

      if (oz > halfXZ) oz -= VOLUME_XZ;
      else if (oz < -halfXZ) oz += VOLUME_XZ;

      if (oy > VOLUME_Y) oy -= VOLUME_Y;
      else if (oy < 0) oy += VOLUME_Y;

      this.offsets[idx] = ox;
      this.offsets[idx + 1] = oy;
      this.offsets[idx + 2] = oz;

      this.positions[idx] = anchorPos.x + ox;
      this.positions[idx + 1] = anchorPos.y - 6 + oy;
      this.positions[idx + 2] = anchorPos.z + oz;
    }

    const posAttr = this.geometry.attributes.position as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
  }

  public dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}
