import { BlueprintBlock, BlueprintItem, DimensionConfig } from '../types/game';

const STORAGE_KEY = 'craftloft_blueprints_v1';

export const INK_SYNTHESIS_COST = {
  celestialEssence: 10,
  aetherCrystals: 5,
};
export const INK_SYNTHESIS_YIELD = 2;

export const STARTER_BLUEPRINTS: BlueprintItem[] = [
  {
    id: 'bp_starter_outpost',
    name: 'Aether Harvester Outpost',
    description: 'Compact idle spire featuring an Essence Extractor flanked by twin lanterns.',
    inkCost: 1,
    sourceLoftName: 'Prime Aetheria',
    createdAt: 1700000000000,
    isStarter: true,
    blocks: [
      { typeId: 'essence_extractor', dx: 0, dy: 0, dz: 0, rotationY: 0 },
      { typeId: 'neon_lamp', dx: -1.6, dy: 0, dz: 0, rotationY: 0 },
      { typeId: 'neon_lamp', dx: 1.6, dy: 0, dz: 0, rotationY: 0 },
      { typeId: 'stone_brick', dx: 0, dy: 0, dz: -1.6, rotationY: 0 },
    ],
  },
  {
    id: 'bp_starter_sky_arch',
    name: 'Graviton Launch Gate',
    description: 'Temple pillars framing a Graviton Bounce Pad and Speed Gate.',
    inkCost: 2,
    sourceLoftName: 'The Low-G Celestial Ruins',
    createdAt: 1700000000001,
    isStarter: true,
    blocks: [
      { typeId: 'jump_pad', dx: 0, dy: 0, dz: 0, rotationY: 0 },
      { typeId: 'celestial_pillar', dx: -1.6, dy: 0, dz: -1.6, rotationY: 0 },
      { typeId: 'celestial_pillar', dx: 1.6, dy: 0, dz: -1.6, rotationY: 0 },
      { typeId: 'speed_gate', dx: 0, dy: 0, dz: 1.6, rotationY: 0 },
    ],
  },
];

export function loadBlueprints(): BlueprintItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BlueprintItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to starter blueprints
  }
  return STARTER_BLUEPRINTS;
}

export function saveBlueprints(list: BlueprintItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function createBlueprintFromLoft(
  name: string,
  description: string,
  dimension: DimensionConfig
): BlueprintItem | null {
  if (!dimension.structures || dimension.structures.length === 0) {
    return null;
  }

  // Compute centroid on XZ and minimum Y baseline
  let sumX = 0;
  let sumZ = 0;
  let minY = Infinity;

  dimension.structures.forEach((st) => {
    sumX += st.x;
    sumZ += st.z;
    if (st.y < minY) minY = st.y;
  });

  const anchorX = Math.round(sumX / dimension.structures.length / 1.6) * 1.6;
  const anchorZ = Math.round(sumZ / dimension.structures.length / 1.6) * 1.6;
  const anchorY = Number.isFinite(minY) ? minY : 0;

  const blocks: BlueprintBlock[] = dimension.structures.map((st) => ({
    typeId: st.typeId,
    dx: Math.round((st.x - anchorX) * 100) / 100,
    dy: Math.max(0, Math.round((st.y - anchorY) * 100) / 100),
    dz: Math.round((st.z - anchorZ) * 100) / 100,
    rotationY: st.rotationY || 0,
  }));

  const inkCost = Math.max(1, Math.ceil(blocks.length / 3));

  return {
    id: `bp_${Date.now()}`,
    name: name.trim() || `${dimension.name} Layout`,
    description:
      description.trim() ||
      `Captured ${blocks.length}-structure layout from ${dimension.name}.`,
    inkCost,
    sourceLoftName: dimension.name,
    createdAt: Date.now(),
    blocks,
  };
}
