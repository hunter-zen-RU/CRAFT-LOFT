import { GlobalWeatherEventState } from '../types/game';

const CYCLE_MS = 180_000; // 3-minute global cosmic cycle
const STORM_DURATION_MS = 75_000; // 75s synchronized Aether Storm window
const CHANNEL_NAME = 'craftloft_global_weather_sync';
const OVERRIDE_STORAGE_KEY = 'craftloft_global_weather_override_v1';

interface WeatherOverridePayload {
  id: string;
  startedAt: number;
  endsAt: number;
}

function getOverrideEvent(now: number): GlobalWeatherEventState | null {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherOverridePayload;
    if (!parsed || typeof parsed.endsAt !== 'number' || now >= parsed.endsAt) {
      localStorage.removeItem(OVERRIDE_STORAGE_KEY);
      return null;
    }
    return {
      id: parsed.id,
      type: 'aetherStorm',
      name: 'Global Aether Storm',
      description:
        'Aether lightning surges across every Loft! Harvest yields are doubled (2x) — defend your structures from lightning strikes.',
      startedAt: parsed.startedAt,
      endsAt: parsed.endsAt,
      harvestMultiplier: 2.0,
      isActive: true,
    };
  } catch {
    return null;
  }
}

export function getCurrentGlobalWeatherEvent(now: number = Date.now()): GlobalWeatherEventState {
  const override = getOverrideEvent(now);
  if (override) return override;

  const cycleIndex = Math.floor(now / CYCLE_MS);
  const cycleStart = cycleIndex * CYCLE_MS;
  const elapsedInCycle = now - cycleStart;

  // Active during the first 75 seconds of each 3-minute global UTC window
  if (elapsedInCycle < STORM_DURATION_MS) {
    return {
      id: `global_aether_storm_${cycleIndex}`,
      type: 'aetherStorm',
      name: 'Global Aether Storm',
      description:
        'Synchronized across all Lofts: 2x Harvest Rates active, but wild lightning bolts target your structures!',
      startedAt: cycleStart,
      endsAt: cycleStart + STORM_DURATION_MS,
      harvestMultiplier: 2.0,
      isActive: true,
    };
  }

  const nextStart = (cycleIndex + 1) * CYCLE_MS;
  return {
    id: `global_calm_${cycleIndex}`,
    type: 'calm',
    name: 'Multiverse Equilibrium',
    description: 'Cosmic skies are steady across all Lofts. Next Aether Storm is approaching.',
    startedAt: cycleStart + STORM_DURATION_MS,
    endsAt: nextStart,
    harvestMultiplier: 1.0,
    isActive: false,
  };
}

export function triggerManualGlobalAetherStorm(durationMs: number = 60_000): GlobalWeatherEventState {
  const now = Date.now();
  const payload: WeatherOverridePayload = {
    id: `manual_aether_storm_${now}`,
    startedAt: now,
    endsAt: now + durationMs,
  };
  try {
    localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ kind: 'GLOBAL_STORM_TRIGGER', payload });
      ch.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }

  return getCurrentGlobalWeatherEvent(now);
}

export function subscribeGlobalWeatherBroadcast(onSync: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  let ch: BroadcastChannel | null = null;
  try {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (ev) => {
      if (ev.data?.kind === 'GLOBAL_STORM_TRIGGER' && ev.data?.payload) {
        try {
          localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(ev.data.payload));
        } catch {
          // Ignore
        }
        onSync();
      }
    };
  } catch {
    return () => {};
  }
  return () => {
    ch?.close();
  };
}

export function formatRemainingSeconds(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return mins > 0 ? `${mins}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}
