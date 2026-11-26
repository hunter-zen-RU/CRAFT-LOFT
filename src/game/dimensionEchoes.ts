import {
  BlueprintBlock,
  DimensionConfig,
  DimensionEchoLayout,
  PlacedStructure,
} from '../types/game';
import { loadBlueprints } from './blueprints';
import { getEffectiveLofts } from './customRegistry';

const ECHO_HISTORY_KEY = 'craftloft_loft_structure_history_v1';

export interface LoftLayoutSnapshot {
  loftId: string;
  loftName: string;
  structures: PlacedStructure[];
  updatedAt: number;
}

export function loadLoftLayoutHistory(): Record<string, LoftLayoutSnapshot> {
  try {
    const raw = localStorage.getItem(ECHO_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, LoftLayoutSnapshot>;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return {};
}

export function recordLoftLayoutSnapshot(dimension: DimensionConfig): void {
  if (!dimension.structures || dimension.structures.length === 0) return;
  try {
    const store = loadLoftLayoutHistory();
    store[dimension.id] = {
      loftId: dimension.id,
      loftName: dimension.name,
      structures: dimension.structures.slice(0, 18),
      updatedAt: Date.now(),
    };
    localStorage.setItem(ECHO_HISTORY_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeStructuresToBlocks(structures: PlacedStructure[]): BlueprintBlock[] {
  if (structures.length === 0) return [];
  let sumX = 0;
  let sumZ = 0;
  let minY = Infinity;
  const subset = structures.slice(0, 8);
  subset.forEach((s) => {
    sumX += s.x;
    sumZ += s.z;
    if (s.y < minY) minY = s.y;
  });
  const cx = sumX / subset.length;
  const cz = sumZ / subset.length;
  const cy = Number.isFinite(minY) ? minY : 0;

  return subset.map((s) => ({
    typeId: s.typeId,
    dx: Math.round((s.x - cx) * 100) / 100,
    dy: Math.max(0, Math.round((s.y - cy) * 100) / 100),
    dz: Math.round((s.z - cz) * 100) / 100,
    rotationY: s.rotationY || 0,
  }));
}

export function pickRandomDimensionEcho(currentDimension: DimensionConfig): DimensionEchoLayout {
  const candidates: { sourceLoftId: string; sourceLoftName: string; blocks: BlueprintBlock[] }[] = [];

  // 1. Player's recorded structure layouts from other Lofts
  const history = loadLoftLayoutHistory();
  Object.values(history).forEach((snap) => {
    if (snap.loftId !== currentDimension.id && snap.structures.length > 0) {
      candidates.push({
        sourceLoftId: snap.loftId,
        sourceLoftName: snap.loftName,
        blocks: normalizeStructuresToBlocks(snap.structures),
      });
    }
  });

  // 2. Saved Blueprints from other Lofts
  const blueprints = loadBlueprints();
  blueprints.forEach((bp) => {
    if (bp.sourceLoftName !== currentDimension.name && bp.blocks.length > 0) {
      candidates.push({
        sourceLoftId: `bp_${bp.id}`,
        sourceLoftName: bp.sourceLoftName || bp.name,
        blocks: bp.blocks.slice(0, 8),
      });
    }
  });

  // 3. Preset Lofts from the multiverse that have structures
  getEffectiveLofts().forEach((loft) => {
    if (loft.id !== currentDimension.id && loft.structures && loft.structures.length > 0) {
      candidates.push({
        sourceLoftId: loft.id,
        sourceLoftName: loft.name,
        blocks: normalizeStructuresToBlocks(loft.structures),
      });
    }
  });

  // 4. Fallback architectural relic cluster if current loft is the only one with structures
  if (candidates.length === 0) {
    if (currentDimension.structures.length > 0) {
      candidates.push({
        sourceLoftId: `${currentDimension.id}_memory`,
        sourceLoftName: `${currentDimension.name} (Past Cycle)`,
        blocks: normalizeStructuresToBlocks(currentDimension.structures),
      });
    } else {
      candidates.push({
        sourceLoftId: 'echo_ancient_sanctum',
        sourceLoftName: 'Forgotten Aether Sanctum',
        blocks: [
          { typeId: 'celestial_pillar', dx: -1.6, dy: 0, dz: 0, rotationY: 0 },
          { typeId: 'essence_extractor', dx: 0, dy: 0, dz: 0, rotationY: 0 },
          { typeId: 'celestial_pillar', dx: 1.6, dy: 0, dz: 0, rotationY: 0 },
        ],
      });
    }
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    id: `echo_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    sourceLoftId: chosen.sourceLoftId,
    sourceLoftName: chosen.sourceLoftName,
    blocks: chosen.blocks,
    expiresAt: Date.now() + 80000,
  };
}
