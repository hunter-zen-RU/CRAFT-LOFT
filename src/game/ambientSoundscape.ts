import { BiomeId } from '../types/game';

export interface BiomeTrackMeta {
  biome: BiomeId;
  title: string;
  subtitle: string;
  frequencies: number[];
  waveform: OscillatorType;
  filterCutoff: number;
  lfoRate: number;
}

export const BIOME_TRACKS: Record<BiomeId, BiomeTrackMeta> = {
  meadow: {
    biome: 'meadow',
    title: 'Celestial Echoes',
    subtitle: 'Harmonic Glade Chimes',
    frequencies: [130.81, 196.0, 261.63], // C3, G3, C4 warm fifths
    waveform: 'sine',
    filterCutoff: 420,
    lfoRate: 0.14,
  },
  crystalCrater: {
    biome: 'crystalCrater',
    title: 'Prismatic Resonance',
    subtitle: 'Crystalline Harmonics',
    frequencies: [220.0, 329.63, 493.88], // A3, E4, B4 airy ninth
    waveform: 'triangle',
    filterCutoff: 680,
    lfoRate: 0.25,
  },
  volcano: {
    biome: 'volcano',
    title: 'Ember Resonance',
    subtitle: 'Subterranean Thermal Hum',
    frequencies: [73.42, 110.0, 146.83], // D2, A2, D3 deep rumble
    waveform: 'sawtooth',
    filterCutoff: 190,
    lfoRate: 0.18,
  },
  ancientRuins: {
    biome: 'ancientRuins',
    title: 'Monolith Chants',
    subtitle: 'Ancient Runic Choir',
    frequencies: [110.0, 130.81, 164.81], // A2, C3, E3 modal minor
    waveform: 'triangle',
    filterCutoff: 340,
    lfoRate: 0.1,
  },
  skyIslands: {
    biome: 'skyIslands',
    title: 'Void Whispers',
    subtitle: 'Stratospheric Cosmic Drift',
    frequencies: [146.83, 220.0, 311.13], // D3, A3, Eb4 ethereal suspension
    waveform: 'sine',
    filterCutoff: 560,
    lfoRate: 0.32,
  },
};

interface TrackNodes {
  gain: GainNode;
  oscs: OscillatorNode[];
  lfo: OscillatorNode;
}

class AmbientSoundscapeManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private tracks: Partial<Record<BiomeId, TrackNodes>> = {};
  private currentBiome: BiomeId = 'meadow';
  private isStarted: boolean = false;
  private isMuted: boolean = false;
  private onTrackChangeCb: ((meta: BiomeTrackMeta) => void) | null = null;

  constructor() {
    this.isMuted = localStorage.getItem('craftloft_muted') === 'true';
  }

  public start(initialBiome: BiomeId = 'meadow') {
    this.currentBiome = initialBiome;
    if (this.isStarted) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.065, now);
      this.masterGain.connect(this.ctx.destination);

      // Build persistent procedural tracks for each biome for seamless crossfades
      (Object.keys(BIOME_TRACKS) as BiomeId[]).forEach((biomeId) => {
        const meta = BIOME_TRACKS[biomeId];
        const trackGain = this.ctx!.createGain();
        const isInitial = biomeId === this.currentBiome;
        trackGain.gain.setValueAtTime(isInitial ? 1.0 : 0.0, now);

        const filter = this.ctx!.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(meta.filterCutoff, now);

        const lfo = this.ctx!.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(meta.lfoRate, now);

        const lfoGain = this.ctx!.createGain();
        lfoGain.gain.setValueAtTime(meta.filterCutoff * 0.28, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const oscs: OscillatorNode[] = meta.frequencies.map((freq, idx) => {
          const osc = this.ctx!.createOscillator();
          osc.type = meta.waveform;
          // Slight natural detune for lush ambient width
          osc.frequency.setValueAtTime(freq, now);
          osc.detune.setValueAtTime((idx - 1) * 4.5, now);

          const voiceGain = this.ctx!.createGain();
          voiceGain.gain.setValueAtTime(0.35 / (idx + 1), now);
          osc.connect(voiceGain);
          voiceGain.connect(filter);
          osc.start(now);
          return osc;
        });

        lfo.start(now);
        filter.connect(trackGain);
        trackGain.connect(this.masterGain!);

        this.tracks[biomeId] = {
          gain: trackGain,
          oscs,
          lfo,
        };
      });

      this.isStarted = true;
      this.notifyTrackChange();
    } catch {
      // Handle browser autoplay restrictions gracefully
    }
  }

  public setBiome(biome: BiomeId) {
    if (this.currentBiome === biome) return;
    this.currentBiome = biome;
    this.notifyTrackChange();

    if (!this.isStarted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const fadeDuration = 1.6;

    (Object.keys(this.tracks) as BiomeId[]).forEach((id) => {
      const node = this.tracks[id];
      if (!node) return;
      const target = id === biome ? 1.0 : 0.0;
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setValueAtTime(node.gain.gain.value, now);
      node.gain.gain.linearRampToValueAtTime(target, now + fadeDuration);
    });
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.065, now + 0.25);
  }

  public getCurrentTrack(): BiomeTrackMeta {
    return BIOME_TRACKS[this.currentBiome];
  }

  public onTrackChanged(cb: (meta: BiomeTrackMeta) => void) {
    this.onTrackChangeCb = cb;
  }

  private notifyTrackChange() {
    if (this.onTrackChangeCb) {
      this.onTrackChangeCb(BIOME_TRACKS[this.currentBiome]);
    }
  }
}

export const ambientSoundscape = new AmbientSoundscapeManager();
