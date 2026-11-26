import {
  BuildingBlockDef,
  DimensionConfig,
  ToolCore,
  ToolHandle,
  ToolRune,
} from '../types/game';
import { BUILDING_CATALOG } from './structures';
import {
  DEFAULT_LOFTS,
  TOOL_CORES,
  TOOL_HANDLES,
  TOOL_RUNES,
} from './idleManager';

const CUSTOM_BLOCKS_KEY = 'craftloft_custom_blocks_v1';
const CUSTOM_TOOLS_KEY = 'craftloft_custom_tools_v1';
const CUSTOM_LOFTS_KEY = 'craftloft_custom_lofts_v1';

export interface CustomToolPartsBundle {
  cores: ToolCore[];
  handles: ToolHandle[];
  runes: ToolRune[];
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadCustomBlocks(): BuildingBlockDef[] {
  const parsed = safeReadJson<BuildingBlockDef[]>(CUSTOM_BLOCKS_KEY, []);
  return Array.isArray(parsed)
    ? parsed.filter((b) => b && typeof b.id === 'string' && typeof b.name === 'string')
    : [];
}

export function saveCustomBlocks(blocks: BuildingBlockDef[]): void {
  localStorage.setItem(CUSTOM_BLOCKS_KEY, JSON.stringify(blocks));
}

export function resetCustomBlocks(): void {
  localStorage.removeItem(CUSTOM_BLOCKS_KEY);
}

export function getEffectiveBuildingCatalog(): BuildingBlockDef[] {
  const custom = loadCustomBlocks();
  if (custom.length === 0) return BUILDING_CATALOG;
  const merged = new Map<string, BuildingBlockDef>();
  BUILDING_CATALOG.forEach((item) => merged.set(item.id, item));
  custom.forEach((item) => merged.set(item.id, item));
  return Array.from(merged.values());
}

export function loadCustomToolParts(): CustomToolPartsBundle {
  const parsed = safeReadJson<Partial<CustomToolPartsBundle>>(CUSTOM_TOOLS_KEY, {});
  return {
    cores: Array.isArray(parsed.cores) ? parsed.cores : [],
    handles: Array.isArray(parsed.handles) ? parsed.handles : [],
    runes: Array.isArray(parsed.runes) ? parsed.runes : [],
  };
}

export function saveCustomToolParts(bundle: CustomToolPartsBundle): void {
  localStorage.setItem(CUSTOM_TOOLS_KEY, JSON.stringify(bundle));
}

export function resetCustomToolParts(): void {
  localStorage.removeItem(CUSTOM_TOOLS_KEY);
}

export function getEffectiveToolCores(): ToolCore[] {
  const custom = loadCustomToolParts().cores;
  if (custom.length === 0) return TOOL_CORES;
  const merged = new Map<string, ToolCore>();
  TOOL_CORES.forEach((c) => merged.set(c.id, c));
  custom.forEach((c) => merged.set(c.id, c));
  return Array.from(merged.values());
}

export function getEffectiveToolHandles(): ToolHandle[] {
  const custom = loadCustomToolParts().handles;
  if (custom.length === 0) return TOOL_HANDLES;
  const merged = new Map<string, ToolHandle>();
  TOOL_HANDLES.forEach((h) => merged.set(h.id, h));
  custom.forEach((h) => merged.set(h.id, h));
  return Array.from(merged.values());
}

export function getEffectiveToolRunes(): ToolRune[] {
  const custom = loadCustomToolParts().runes;
  if (custom.length === 0) return TOOL_RUNES;
  const merged = new Map<string, ToolRune>();
  TOOL_RUNES.forEach((r) => merged.set(r.id, r));
  custom.forEach((r) => merged.set(r.id, r));
  return Array.from(merged.values());
}

export function loadCustomLofts(): DimensionConfig[] {
  const parsed = safeReadJson<DimensionConfig[]>(CUSTOM_LOFTS_KEY, []);
  return Array.isArray(parsed)
    ? parsed.filter((d) => d && typeof d.id === 'string' && typeof d.name === 'string')
    : [];
}

export function saveCustomLoft(loft: DimensionConfig): void {
  const current = loadCustomLofts();
  const next = [loft, ...current.filter((d) => d.id !== loft.id)];
  localStorage.setItem(CUSTOM_LOFTS_KEY, JSON.stringify(next));
}

export function deleteCustomLoft(loftId: string): void {
  const next = loadCustomLofts().filter((d) => d.id !== loftId);
  localStorage.setItem(CUSTOM_LOFTS_KEY, JSON.stringify(next));
}

export function getEffectiveLofts(): DimensionConfig[] {
  const custom = loadCustomLofts();
  const merged = new Map<string, DimensionConfig>();
  DEFAULT_LOFTS.forEach((d) => merged.set(d.id, d));
  custom.forEach((d) => merged.set(d.id, d));
  return Array.from(merged.values());
}

export function validateCustomBlockList(rawJson: string): {
  blocks?: BuildingBlockDef[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') {
        return { error: `Item #${i + 1} must be an object.` };
      }
      if (!item.id || typeof item.id !== 'string') {
        return { error: `Item #${i + 1} requires a string "id".` };
      }
      if (!item.name || typeof item.name !== 'string') {
        return { error: `Item "${item.id}" requires a string "name".` };
      }
      if (!['block', 'utility', 'extractor', 'deco'].includes(item.category)) {
        return {
          error: `Item "${item.id}" category must be "block", "utility", "extractor", or "deco".`,
        };
      }
      if (!item.color || typeof item.color !== 'string') {
        return { error: `Item "${item.id}" requires a hex "color" string.` };
      }
      if (!item.cost || typeof item.cost !== 'object') {
        return { error: `Item "${item.id}" requires a "cost" object.` };
      }
    }
    return { blocks: list as BuildingBlockDef[] };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
  }
}

export function validateCustomToolBundle(rawJson: string): {
  bundle?: CustomToolPartsBundle;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Tool parts JSON must be an object with cores, handles, and runes arrays.' };
    }
    const cores = Array.isArray(parsed.cores) ? parsed.cores : [];
    const handles = Array.isArray(parsed.handles) ? parsed.handles : [];
    const runes = Array.isArray(parsed.runes) ? parsed.runes : [];

    for (const c of cores) {
      if (!c.id || !c.name || typeof c.bonusMiningSpeed !== 'number') {
        return { error: `Core "${c?.id || 'unknown'}" needs id, name, and numeric bonusMiningSpeed.` };
      }
    }
    for (const h of handles) {
      if (!h.id || !h.name || typeof h.efficiencyMultiplier !== 'number') {
        return { error: `Handle "${h?.id || 'unknown'}" needs id, name, and numeric efficiencyMultiplier.` };
      }
    }
    for (const r of runes) {
      if (!r.id || !r.name || !r.specialPerk) {
        return { error: `Rune "${r?.id || 'unknown'}" needs id, name, and specialPerk.` };
      }
    }

    return { bundle: { cores, handles, runes } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
  }
}

export function validateCustomLoftCode(rawJson: string): {
  loft?: DimensionConfig;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Loft definition must be a JSON object.' };
    }
    if (!parsed.id || typeof parsed.id !== 'string') {
      return { error: 'Loft requires a string "id".' };
    }
    if (!parsed.name || typeof parsed.name !== 'string') {
      return { error: 'Loft requires a string "name".' };
    }
    if (typeof parsed.seed !== 'number' || Number.isNaN(parsed.seed)) {
      return { error: 'Loft requires a numeric "seed".' };
    }
    if (typeof parsed.gravity !== 'number' || parsed.gravity >= 0) {
      return { error: 'Loft "gravity" must be a negative number (e.g. -9.8).' };
    }
    const normalized: DimensionConfig = {
      ...parsed,
      tagline: parsed.tagline || 'Code-authored multiverse realm.',
      role: parsed.role || 'traveler',
      jumpForce: typeof parsed.jumpForce === 'number' ? parsed.jumpForce : 13,
      playerSpeed: typeof parsed.playerSpeed === 'number' ? parsed.playerSpeed : 10,
      daySpeed: typeof parsed.daySpeed === 'number' ? parsed.daySpeed : 0.8,
      skyTheme: parsed.skyTheme || 'aurora',
      weather: parsed.weather || 'calm',
      timeOfDay: typeof parsed.timeOfDay === 'number' ? parsed.timeOfDay : 0.2,
      biomes: Array.isArray(parsed.biomes)
        ? parsed.biomes
        : ['meadow', 'crystalCrater', 'ancientRuins'],
      structures: Array.isArray(parsed.structures) ? parsed.structures : [],
      isCustom: true,
    };
    return { loft: normalized };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
  }
}
