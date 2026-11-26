import * as THREE from 'three';
import { BuildingBlockDef, PlacedStructure } from '../types/game';
import { getEffectiveBuildingCatalog } from './customRegistry';

export const BUILDING_CATALOG: BuildingBlockDef[] = [
  {
    id: 'stone_brick',
    name: 'Runic Stone Brick',
    category: 'block',
    cost: { runicStone: 2 },
    description: 'Ancient carved stone with glowing protective runes.',
    color: '#64748b',
    roughness: 0.8,
    metalness: 0.2,
    specialType: 'normal',
  },
  {
    id: 'aether_wood_block',
    name: 'Aether Wood Plank',
    category: 'block',
    cost: { aetherWood: 2 },
    description: 'Polished celestial timber from prism forests.',
    color: '#78350f',
    roughness: 0.7,
    metalness: 0.1,
    specialType: 'normal',
  },
  {
    id: 'crystal_prism',
    name: 'Prismatic Crystal Tile',
    category: 'block',
    cost: { aetherCrystals: 3 },
    description: 'Faceted gemstone that refracts cosmic ambient light.',
    color: '#06b6d4',
    emissive: '#0891b2',
    emissiveIntensity: 0.5,
    roughness: 0.1,
    metalness: 0.8,
    specialType: 'light',
  },
  {
    id: 'neon_lamp',
    name: 'Celestial Lantern',
    category: 'deco',
    cost: { aetherCrystals: 2, runicStone: 1 },
    description: 'A radiant hovering lantern casting soft starlight.',
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    specialType: 'light',
  },
  {
    id: 'celestial_pillar',
    name: 'Temple Pillar',
    category: 'deco',
    cost: { runicStone: 5, celestialEssence: 2 },
    description: 'Monumental carved monolith honoring the architect race.',
    color: '#cbd5e1',
    roughness: 0.4,
    metalness: 0.3,
    specialType: 'normal',
  },
  {
    id: 'jump_pad',
    name: 'Graviton Bounce Pad',
    category: 'utility',
    cost: { runicStone: 4, aetherCrystals: 4 },
    description: 'Propels travelers high into the upper stratosphere.',
    color: '#8b5cf6',
    emissive: '#7c3aed',
    emissiveIntensity: 0.8,
    specialType: 'jumpPad',
  },
  {
    id: 'speed_gate',
    name: 'Aether Acceleration Gate',
    category: 'utility',
    cost: { aetherWood: 6, aetherCrystals: 3 },
    description: 'Surges forward momentum when passing through.',
    color: '#10b981',
    emissive: '#059669',
    emissiveIntensity: 0.8,
    specialType: 'speedGate',
  },
  {
    id: 'multiverse_beacon',
    name: 'Multiverse Spire Beacon',
    category: 'utility',
    cost: { runicStone: 15, aetherCrystals: 10, celestialEssence: 10 },
    description: 'Revolving cosmic lighthouse. Boosts idle yields +25% and anchors dimension.',
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.8,
    specialType: 'beacon',
  },
  {
    id: 'essence_extractor',
    name: 'Essence Vacuum Extractor',
    category: 'extractor',
    cost: { runicStone: 10, aetherCrystals: 5 },
    description: 'Auto-condenses +1.5 Celestial Essence every second.',
    color: '#38bdf8',
    idleYield: { resource: 'celestialEssence', ratePerSec: 1.5 },
    specialType: 'extractor',
  },
  {
    id: 'kinetic_turbine',
    name: 'Atmospheric Ether Turbine',
    category: 'extractor',
    cost: { aetherWood: 12, runicStone: 8 },
    description: 'Harnesses cosmic breeze to passively collect +2.0 Wood & Stone / sec.',
    color: '#10b981',
    idleYield: { resource: 'aetherWood', ratePerSec: 2.0 },
    specialType: 'extractor',
  },
  {
    id: 'solar_forge',
    name: 'Pyrite Crucible Forge',
    category: 'extractor',
    cost: { runicStone: 20, pyriteOre: 10, aetherCrystals: 8 },
    description: 'Smelts celestial heat to passively generate +1.0 Pyrite & Void Shards / sec.',
    color: '#f97316',
    idleYield: { resource: 'pyriteOre', ratePerSec: 1.0 },
    specialType: 'extractor',
  },
  {
    id: 'trade_kiosk',
    name: 'Dimension Trade Kiosk',
    category: 'utility',
    cost: { runicStone: 10, aetherWood: 8, aetherCrystals: 4 },
    description: 'Interdimensional barter terminal. Click to trade surplus materials (+20% kiosk bonus).',
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.7,
    specialType: 'tradeKiosk',
  },
  {
    id: 'crystal_harvester',
    name: 'Prismatic Crystal Harvester',
    category: 'extractor',
    cost: { runicStone: 14, aetherWood: 10, pyriteOre: 4 },
    description: 'Precision refraction auger that passively harvests +1.4 Aether Crystals / sec.',
    color: '#06b6d4',
    idleYield: { resource: 'aetherCrystals', ratePerSec: 1.4 },
    specialType: 'extractor',
  },
  {
    id: 'void_resonator',
    name: 'Void Shard Resonator',
    category: 'extractor',
    cost: { runicStone: 18, aetherCrystals: 12, pyriteOre: 8 },
    description: 'Stabilizes rift harmonics to passively synthesize +0.35 Void Shards / sec.',
    color: '#a855f7',
    idleYield: { resource: 'voidShards', ratePerSec: 0.35 },
    specialType: 'extractor',
  },
  {
    id: 'ink_alembic',
    name: 'Luminance Ink Alembic',
    category: 'extractor',
    cost: { aetherCrystals: 10, celestialEssence: 16, runicStone: 8 },
    description: 'Distills starlight into +0.25 Blueprint Ink / sec for architectural deployments.',
    color: '#818cf8',
    idleYield: { resource: 'blueprintInk', ratePerSec: 0.25 },
    specialType: 'extractor',
  },
  {
    id: 'chrono_sundial',
    name: 'Celestial Chrono-Sundial',
    category: 'utility',
    cost: { aetherCrystals: 12, pyriteOre: 8, voidShards: 2 },
    description: 'Golden astrolabe monument boosting all Loft idle yields by +25%.',
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.75,
    specialType: 'beacon',
  },
  {
    id: 'obsidian_arch',
    name: 'Obsidian Astral Arch',
    category: 'block',
    cost: { runicStone: 6, pyriteOre: 2 },
    description: 'Carved basalt gateway inlaid with warm amber runes.',
    color: '#1e293b',
    roughness: 0.75,
    metalness: 0.3,
    specialType: 'normal',
  },
  {
    id: 'starlight_fountain',
    name: 'Starlight Resonance Fountain',
    category: 'deco',
    cost: { runicStone: 8, aetherCrystals: 6, celestialEssence: 8 },
    description: 'Tiered celestial basin casting luminous starlight across your plaza.',
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.85,
    specialType: 'light',
  },
  {
    id: 'molecular_synthesizer',
    name: 'Molecular Synthesizer',
    category: 'utility',
    cost: { runicStone: 18, aetherWood: 14, aetherCrystals: 6 },
    description: 'Transmutation lab converting 100 common materials into 10 rare resources.',
    color: '#14b8a6',
    emissive: '#0d9488',
    emissiveIntensity: 0.8,
    specialType: 'molecularSynthesizer',
  },
  {
    id: 'cosmic_transmuter',
    name: 'Cosmic Transmuter',
    category: 'utility',
    cost: { runicStone: 16, aetherCrystals: 10, pyriteOre: 6 },
    description: 'High-variance cosmic altar cycling 5 of a rare resource into 1 random other rare resource.',
    color: '#e879f9',
    emissive: '#c026d3',
    emissiveIntensity: 0.85,
    specialType: 'cosmicTransmuter',
  },
];

export function createStructureMesh(structure: PlacedStructure): THREE.Group {
  const group = new THREE.Group();
  group.position.set(structure.x, structure.y, structure.z);
  group.rotation.y = structure.rotationY || 0;
  group.name = `structure_${structure.id}`;

  const catalog = getEffectiveBuildingCatalog();
  const def = catalog.find((b) => b.id === structure.typeId) || BUILDING_CATALOG[0];

  if (def.id === 'stone_brick') {
    const geom = new THREE.BoxGeometry(1.6, 1.0, 1.6);
    const mat = new THREE.MeshStandardMaterial({
      color: structure.color || def.color || 0x64748b,
      roughness: 0.85,
      metalness: 0.15,
      flatShading: true,
    });
    const block = new THREE.Mesh(geom, mat);
    block.position.y = 0.5;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);

    // Glowing rune line
    const rune = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.1, 1.62),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
      })
    );
    rune.position.y = 0.5;
    group.add(rune);
  } else if (def.id === 'aether_wood_block') {
    const geom = new THREE.BoxGeometry(1.6, 1.0, 1.6);
    const mat = new THREE.MeshStandardMaterial({
      color: structure.color || def.color || 0x78350f,
      roughness: 0.7,
      flatShading: true,
    });
    const block = new THREE.Mesh(geom, mat);
    block.position.y = 0.5;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);
  } else if (def.id === 'crystal_prism') {
    const geom = new THREE.BoxGeometry(1.4, 1.4, 1.4);
    const mat = new THREE.MeshStandardMaterial({
      color: structure.color || def.color || 0x06b6d4,
      emissive: def.emissive || 0x0891b2,
      emissiveIntensity: def.emissiveIntensity ?? 0.6,
      roughness: 0.15,
      metalness: 0.8,
      flatShading: true,
    });
    const block = new THREE.Mesh(geom, mat);
    block.position.y = 0.7;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);

    // Light
    const pointLight = new THREE.PointLight(0x06b6d4, 1.5, 8);
    pointLight.position.y = 1.0;
    group.add(pointLight);
  } else if (def.id === 'neon_lamp') {
    // Pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.45, 1.6, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true })
    );
    base.position.y = 0.8;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Floating glowing lantern orb
    const orb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.35, 0),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0xfbbf24,
        emissive: def.emissive || 0xf59e0b,
        emissiveIntensity: 1.0,
      })
    );
    orb.position.y = 2.0;
    group.add(orb);

    const light = new THREE.PointLight(0xfbbf24, 2.5, 12);
    light.position.y = 2.0;
    group.add(light);
  } else if (def.id === 'celestial_pillar') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 4.0, 8),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0xe2e8f0,
        roughness: 0.5,
        flatShading: true,
      })
    );
    shaft.position.y = 2.0;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.4, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, flatShading: true })
    );
    cap.position.y = 4.2;
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);
  } else if (def.id === 'jump_pad') {
    // Round bounce pad base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.4, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, flatShading: true })
    );
    base.position.y = 0.175;
    base.receiveShadow = true;
    group.add(base);

    // Glowing launch core
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 0.15, 12),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0x8b5cf6,
        emissive: def.emissive || 0x7c3aed,
        emissiveIntensity: 1.0,
      })
    );
    pad.position.y = 0.35;
    group.add(pad);
  } else if (def.id === 'speed_gate') {
    // Archway
    const archMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, flatShading: true });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 0.4), archMat);
    p1.position.set(-1.2, 1.6, 0);
    p1.castShadow = true;
    group.add(p1);

    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 0.4), archMat);
    p2.position.set(1.2, 1.6, 0);
    p2.castShadow = true;
    group.add(p2);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.4, 0.4), archMat);
    lintel.position.set(0, 3.2, 0);
    group.add(lintel);

    // Speed curtain
    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 2.8),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0x10b981,
        emissive: def.emissive || 0x059669,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      })
    );
    curtain.position.set(0, 1.6, 0);
    group.add(curtain);
  } else if (def.id === 'multiverse_beacon') {
    // Tower base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 1.5, 4.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, flatShading: true })
    );
    base.position.y = 2.25;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Revolving Gyroscope rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.1, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    ring1.position.y = 5.2;
    ring1.name = 'beacon_ring1';
    group.add(ring1);

    const beaconCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.6, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.0,
      })
    );
    beaconCore.position.y = 5.2;
    beaconCore.name = 'beacon_core';
    group.add(beaconCore);

    const beaconLight = new THREE.PointLight(0x38bdf8, 3.5, 20);
    beaconLight.position.y = 5.5;
    group.add(beaconLight);
  } else if (def.id === 'essence_extractor') {
    // Vacuum base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.1, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
    );
    base.position.y = 0.6;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Glass/Prism collector canister
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })
    );
    can.position.y = 1.6;
    can.name = 'extractor_canister';
    group.add(can);

    // Animated rotating siphon head
    const siphon = new THREE.Mesh(
      new THREE.ConeGeometry(0.7, 0.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true })
    );
    siphon.position.y = 2.4;
    siphon.name = 'extractor_siphon';
    group.add(siphon);
  } else if (def.id === 'kinetic_turbine') {
    // Mast
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.35, 4.0, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true })
    );
    mast.position.y = 2.0;
    mast.castShadow = true;
    group.add(mast);

    // Blades Group (Animated rotation)
    const rotor = new THREE.Group();
    rotor.position.set(0, 4.0, 0.25);
    rotor.name = 'turbine_rotor';

    const bladeMat = new THREE.MeshStandardMaterial({
      color: structure.color || def.color || 0x10b981,
      roughness: 0.4,
      flatShading: true,
    });
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.05), bladeMat);
      blade.position.set(0, 0.9, 0);
      const bladePivot = new THREE.Group();
      bladePivot.rotation.z = (b * Math.PI * 2) / 3;
      bladePivot.add(blade);
      rotor.add(bladePivot);
    }
    group.add(rotor);
  } else if (def.id === 'solar_forge') {
    // Anvil / crucible structure
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.0, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9, flatShading: true })
    );
    base.position.y = 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Glowing magma pot
    const magmaCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.65, 0.8, 8),
      new THREE.MeshStandardMaterial({
        color: structure.color || def.color || 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.9,
      })
    );
    magmaCore.position.y = 1.2;
    magmaCore.name = 'forge_magma';
    group.add(magmaCore);

    const forgeLight = new THREE.PointLight(0xf97316, 2.0, 8);
    forgeLight.position.y = 1.5;
    group.add(forgeLight);
  } else if (def.id === 'trade_kiosk') {
    // Grounded counter plinth
    const counter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.35, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25, flatShading: true })
    );
    counter.position.y = 0.525;
    counter.castShadow = true;
    counter.receiveShadow = true;
    group.add(counter);

    // Gold trim countertop
    const trim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.26, 1.26, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.8, flatShading: true })
    );
    trim.position.y = 1.08;
    group.add(trim);

    // Two support posts
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4, flatShading: true });
    [-0.95, 0.95].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), postMat);
      post.position.set(px, 2.1, -0.45);
      post.castShadow = true;
      group.add(post);
    });

    // Canopy sign bar
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.32, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
        roughness: 0.4,
        flatShading: true,
      })
    );
    canopy.position.set(0, 3.25, -0.1);
    canopy.castShadow = true;
    group.add(canopy);

    // Rotating Holographic Market Orb
    const marketOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.15,
        metalness: 0.7,
        flatShading: true,
      })
    );
    marketOrb.position.set(0, 2.05, 0.08);
    marketOrb.name = 'kiosk_orb';
    group.add(marketOrb);

    const kioskLight = new THREE.PointLight(0xfbbf24, 2.2, 10);
    kioskLight.position.set(0, 2.3, 0.2);
    group.add(kioskLight);
  } else if (def.id === 'crystal_harvester') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.25, 0.7, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, flatShading: true })
    );
    base.position.y = 0.35;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const auger = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.5, 6),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.7,
        metalness: 0.5,
        roughness: 0.2,
        flatShading: true,
      })
    );
    auger.position.y = 1.45;
    auger.name = 'extractor_siphon';
    group.add(auger);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.08, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.25;
    group.add(halo);
  } else if (def.id === 'void_resonator') {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.3, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, flatShading: true })
    );
    plinth.position.y = 0.45;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    [-0.75, 0.75].forEach((px) => {
      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.9, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x312e81, flatShading: true })
      );
      pylon.position.set(px, 1.4, 0);
      pylon.castShadow = true;
      group.add(pylon);
    });

    const voidCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.0,
        flatShading: true,
      })
    );
    voidCore.position.y = 1.85;
    voidCore.name = 'kiosk_orb';
    group.add(voidCore);

    const voidLight = new THREE.PointLight(0xa855f7, 2.5, 11);
    voidLight.position.y = 1.9;
    group.add(voidLight);
  } else if (def.id === 'ink_alembic') {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.05, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, flatShading: true })
    );
    stand.position.y = 0.425;
    stand.castShadow = true;
    stand.receiveShadow = true;
    group.add(stand);

    const vat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 1.25, 10),
      new THREE.MeshStandardMaterial({
        color: 0x818cf8,
        emissive: 0x4f46e5,
        emissiveIntensity: 0.8,
        roughness: 0.15,
        metalness: 0.5,
      })
    );
    vat.position.y = 1.45;
    group.add(vat);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3, flatShading: true })
    );
    cap.position.y = 2.35;
    cap.name = 'extractor_siphon';
    group.add(cap);
  } else if (def.id === 'chrono_sundial') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 0.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, flatShading: true })
    );
    base.position.y = 0.3;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const gnomon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25, flatShading: true })
    );
    gnomon.position.y = 1.5;
    group.add(gnomon);

    const astrolabe = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.09, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.75 })
    );
    astrolabe.position.y = 2.55;
    astrolabe.name = 'beacon_ring1';
    group.add(astrolabe);

    const sunLight = new THREE.PointLight(0xfbbf24, 2.5, 14);
    sunLight.position.y = 2.7;
    group.add(sunLight);
  } else if (def.id === 'obsidian_arch') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.3, flatShading: true });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.7), mat);
    leftPillar.position.set(-1.1, 1.6, 0);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;
    group.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.7), mat);
    rightPillar.position.set(1.1, 1.6, 0);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;
    group.add(rightPillar);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.55, 0.8), mat);
    topBeam.position.set(0, 3.35, 0);
    topBeam.castShadow = true;
    group.add(topBeam);

    const keystone = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 })
    );
    keystone.position.set(0, 3.35, 0.42);
    group.add(keystone);
  } else if (def.id === 'starlight_fountain') {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.1, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, flatShading: true })
    );
    basin.position.y = 0.325;
    basin.castShadow = true;
    basin.receiveShadow = true;
    group.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.1 })
    );
    water.position.y = 0.62;
    group.add(water);

    const spire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.0, flatShading: true })
    );
    spire.position.y = 1.55;
    spire.scale.set(0.75, 1.5, 0.75);
    spire.name = 'kiosk_orb';
    group.add(spire);

    const fountainLight = new THREE.PointLight(0x38bdf8, 2.4, 12);
    fountainLight.position.y = 1.6;
    group.add(fountainLight);
  } else if (def.id === 'molecular_synthesizer') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.45, 0.75, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.45, flatShading: true })
    );
    base.position.y = 0.375;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0d9488, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.25 })
    );
    collar.position.y = 0.8;
    group.add(collar);

    [-0.72, 0.72].forEach((px) => {
      const chamber = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 1.55, 8),
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x0f766e,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.4,
          flatShading: true,
        })
      );
      chamber.position.set(px, 1.6, 0);
      chamber.castShadow = true;
      group.add(chamber);
    });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.08, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x14b8a6, emissiveIntensity: 0.9 })
    );
    ring.position.y = 1.8;
    ring.name = 'beacon_ring1';
    group.add(ring);

    const synthCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({ color: 0x99f6e4, emissive: 0x14b8a6, emissiveIntensity: 1.0, flatShading: true })
    );
    synthCore.position.y = 1.8;
    synthCore.name = 'kiosk_orb';
    group.add(synthCore);

    const synthLight = new THREE.PointLight(0x14b8a6, 2.5, 11);
    synthLight.position.y = 2.0;
    group.add(synthLight);
  } else if (def.id === 'cosmic_transmuter') {
    const altar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.45, 0.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65, metalness: 0.4, flatShading: true })
    );
    altar.position.y = 0.4;
    altar.castShadow = true;
    altar.receiveShadow = true;
    group.add(altar);

    [-0.78, 0.78].forEach((px) => {
      const crystal = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.4, 5),
        new THREE.MeshStandardMaterial({
          color: 0xe879f9,
          emissive: 0xa21caf,
          emissiveIntensity: 0.75,
          roughness: 0.2,
          metalness: 0.6,
          flatShading: true,
        })
      );
      crystal.position.set(px, 1.4, 0);
      crystal.castShadow = true;
      group.add(crystal);
    });

    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.09, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xf0abfc, emissive: 0xd946ef, emissiveIntensity: 0.95 })
    );
    wheel.position.y = 1.95;
    wheel.name = 'beacon_ring1';
    group.add(wheel);

    const prism = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd946ef,
        emissiveIntensity: 1.0,
        flatShading: true,
      })
    );
    prism.position.y = 1.95;
    prism.name = 'kiosk_orb';
    group.add(prism);

    const transmuterLight = new THREE.PointLight(0xe879f9, 2.8, 12);
    transmuterLight.position.y = 2.1;
    group.add(transmuterLight);
  } else {
    // Generic Code-Based Custom Structure Renderer driven by BuildingBlockDef properties
    const mainMat = new THREE.MeshStandardMaterial({
      color: structure.color || def.color || '#38bdf8',
      roughness: def.roughness ?? 0.45,
      metalness: def.metalness ?? 0.35,
      emissive: def.emissive || (def.idleYield ? def.color : '#000000'),
      emissiveIntensity: def.emissiveIntensity ?? (def.idleYield ? 0.35 : 0),
      flatShading: true,
    });

    const shape =
      def.shape ||
      (def.category === 'extractor'
        ? 'extractor'
        : def.specialType === 'jumpPad'
        ? 'pad'
        : def.category === 'deco'
        ? 'orb'
        : 'box');

    if (shape === 'pillar') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 3.6, 8), mainMat);
      shaft.position.y = 1.8;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      group.add(shaft);
    } else if (shape === 'crystal') {
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), mainMat);
      spire.position.y = 1.1;
      spire.scale.set(0.85, 1.4, 0.85);
      spire.castShadow = true;
      spire.receiveShadow = true;
      group.add(spire);
    } else if (shape === 'orb') {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.45, 1.1, 6),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, flatShading: true })
      );
      stand.position.y = 0.55;
      stand.castShadow = true;
      stand.receiveShadow = true;
      group.add(stand);

      const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mainMat);
      orb.position.y = 1.55;
      orb.castShadow = true;
      group.add(orb);
    } else if (shape === 'pad') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.4, 12), mainMat);
      base.position.y = 0.2;
      base.receiveShadow = true;
      group.add(base);
    } else if (shape === 'extractor') {
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, flatShading: true })
      );
      plinth.position.y = 0.5;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8), mainMat);
      core.position.y = 1.45;
      group.add(core);

      const siphon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        mainMat
      );
      siphon.position.y = 2.45;
      siphon.name = 'extractor_siphon';
      group.add(siphon);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), mainMat);
      box.position.y = 0.5;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);
    }
  }

  // Upgrade level visual aura ring + scale boost
  const level = structure.level || 1;
  if (level > 1) {
    const scaleBoost = Math.min(1.36, 1 + (level - 1) * 0.08);
    group.scale.setScalar(scaleBoost);
    const upgradeRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 6, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
      })
    );
    upgradeRing.rotation.x = Math.PI / 2;
    upgradeRing.position.y = 0.08;
    group.add(upgradeRing);
  }

  return group;
}
