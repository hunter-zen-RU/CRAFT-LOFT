import * as THREE from 'three';
import { SimplexNoise } from './noise';
import { DimensionConfig, ResourceNode, ResourceType } from '../types/game';

export interface WorldData {
  terrainMesh: THREE.Mesh;
  floatingIslands: THREE.Group;
  propGroup: THREE.Group;
  resourceNodes: ResourceNode[];
  getHeightAt: (x: number, z: number) => number;
}

export function generateWorld(dimension: DimensionConfig): WorldData {
  const noise = new SimplexNoise(dimension.seed);
  const size = 180;
  const segments = 90;
  const tCfg = dimension.terrainConfig;
  const amp = tCfg?.terrainAmplitude ?? 1.0;
  const freqScale = tCfg?.terrainScale ?? 1.0;

  // Height function taking biomes into account
  const getHeightAt = (x: number, z: number): number => {
    // Distance from center
    const dist = Math.sqrt(x * x + z * z);
    const edgeRatio = Math.max(0, (dist - 55) / 35);
    const borderCliffs = edgeRatio * edgeRatio * 24; // natural boundary mountains

    // Base rolling landscape
    const sx = x * freqScale;
    const sz = z * freqScale;
    const baseH = noise.fbm2D(sx * 0.02, sz * 0.02, 3, 0.5) * 8 * amp - 4 * amp;
    // Craggy rocks & hills
    const detailH = noise.noise2D(sx * 0.07, sz * 0.07) * 2.5 * amp;

    // Biome influences: crater / volcano / ridges
    let biomeModifier = 0;
    if (x > 20 && z > 20) {
      // Crystal crater / basin
      const basinDist = Math.hypot(x - 45, z - 45);
      if (basinDist < 30) {
        biomeModifier = -Math.cos((basinDist / 30) * Math.PI) * 5 * amp;
      }
    } else if (x < -20 && z > 15) {
      // Volcanic pyrite ridge
      const ridgeNoise = Math.abs(noise.noise2D(sx * 0.05, sz * 0.05));
      biomeModifier = ridgeNoise * 8 * amp;
    }

    return baseH + detailH + biomeModifier + borderCliffs;
  };

  // Generate Terrain BufferGeometry
  const geom = new THREE.PlaneGeometry(size, size, segments, segments);
  geom.rotateX(-Math.PI / 2);

  const posAttr = geom.attributes.position;
  const count = posAttr.count;

  // Vertex colors for rich low-poly biomes
  const colors = new Float32Array(count * 3);

  const colMeadowGrass = new THREE.Color(tCfg?.primaryGroundColor || '#38bdf8'); // Aether cyan grass
  const colLushGreen = new THREE.Color(tCfg?.secondaryGroundColor || '#10b981'); // Emerald moss
  const colStone = new THREE.Color(0x475569); // Slate stone
  const colVolcanic = new THREE.Color(0x1e1b4b); // Deep obsidian
  const colMagma = new THREE.Color(0xf97316); // Amber lava edge
  const colCrystalValley = new THREE.Color(0xa855f7); // Purple prism earth
  const colPeakSnow = new THREE.Color(0xe0e7ff); // Celestial frost peaks

  const tempCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getHeightAt(vx, vz);
    posAttr.setY(i, vy);

    // Biome color mixing based on position and height
    const moisture = noise.noise2D(vx * 0.03 + 100, vz * 0.03 + 100);

    if (vy > 14) {
      tempCol.copy(colPeakSnow);
    } else if (vx < -20 && vz > 15) {
      // Volcanic biome
      if (vy < 2 && Math.abs(vx + 35) < 8) {
        tempCol.copy(colMagma);
      } else {
        tempCol.copy(colVolcanic);
      }
    } else if (vx > 20 && vz > 20) {
      // Crystal crater
      tempCol.copy(colCrystalValley).lerp(colStone, Math.min(1, Math.max(0, vy / 8)));
    } else if (vy > 5) {
      tempCol.copy(colStone).lerp(colLushGreen, 0.3);
    } else {
      if (moisture > 0.1) {
        tempCol.copy(colMeadowGrass);
      } else {
        tempCol.copy(colLushGreen);
      }
    }

    colors[i * 3] = tempCol.r;
    colors[i * 3 + 1] = tempCol.g;
    colors[i * 3 + 2] = tempCol.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.85,
    metalness: 0.1,
  });

  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'Terrain';

  // Floating Islands Group (Multiverse celestial landscape feature)
  const floatingIslands = new THREE.Group();
  floatingIslands.name = 'FloatingIslands';

  const allIslandSlots = [
    { x: -28, y: 18, z: -25, r: 12 },
    { x: 35, y: 24, z: -30, r: 15 },
    { x: 0, y: 22, z: 35, r: 10 },
    { x: -38, y: 21, z: 24, r: 11 },
    { x: 32, y: 19, z: 26, r: 11 },
    { x: 4, y: 27, z: -42, r: 13 },
  ];
  const islandCount = Math.max(0, Math.min(allIslandSlots.length, tCfg?.floatingIslandCount ?? 3));
  const islandOffsets = allIslandSlots.slice(0, islandCount);

  islandOffsets.forEach((island, idx) => {
    const islandGroup = new THREE.Group();
    islandGroup.position.set(island.x, island.y, island.z);

    // Top flat/rolling surface
    const topGeom = new THREE.CylinderGeometry(island.r, island.r * 0.9, 2.5, 9);
    const topMat = new THREE.MeshStandardMaterial({
      color: idx === 1 ? 0x9333ea : 0x0ea5e9,
      flatShading: true,
      roughness: 0.8,
    });
    const topMesh = new THREE.Mesh(topGeom, topMat);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    islandGroup.add(topMesh);

    // Inverted jagged bottom cone (celestial floating rock core)
    const coneGeom = new THREE.ConeGeometry(island.r * 0.9, island.r * 1.5, 8);
    coneGeom.rotateX(Math.PI);
    coneGeom.translate(0, -island.r * 0.75 - 1.25, 0);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      flatShading: true,
      roughness: 0.95,
      metalness: 0.2,
    });
    const coneMesh = new THREE.Mesh(coneGeom, coneMat);
    coneMesh.castShadow = true;
    islandGroup.add(coneMesh);

    // Ancient celestial ruins on top of the island
    const pillarGeom = new THREE.BoxGeometry(0.8, 4.5, 0.8);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      flatShading: true,
      roughness: 0.4,
      metalness: 0.3,
    });
    for (let p = 0; p < 4; p++) {
      const angle = (p / 4) * Math.PI * 2;
      const px = Math.cos(angle) * (island.r * 0.5);
      const pz = Math.sin(angle) * (island.r * 0.5);
      const pillar = new THREE.Mesh(pillarGeom, pillarMat);
      pillar.position.set(px, 3.5, pz);
      pillar.rotation.y = angle;
      pillar.castShadow = true;
      islandGroup.add(pillar);
    }

    // Glowing celestial crystal in center of the floating ruin
    const crystalGeom = new THREE.OctahedronGeometry(1.8, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.8,
      flatShading: true,
    });
    const crystal = new THREE.Mesh(crystalGeom, crystalMat);
    crystal.position.set(0, 3.8, 0);
    crystal.castShadow = true;
    islandGroup.add(crystal);

    floatingIslands.add(islandGroup);
  });

  // Resource Nodes & Procedural Props
  const propGroup = new THREE.Group();
  propGroup.name = 'WorldProps';
  const resourceNodes: ResourceNode[] = [];

  // Deterministic seed random
  let rngSeed = dimension.seed * 31;
  const rand = () => {
    rngSeed = (rngSeed * 16807) % 2147483647;
    return (rngSeed - 1) / 2147483646;
  };

  // Helper to create composite 3-12 part procedural Aether Trees
  const createAetherTree = (x: number, y: number, z: number, scale: number = 1) => {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    tree.scale.setScalar(scale);

    // 1. Trunk (Cylinder + root flare + branches)
    const trunkGeom = new THREE.CylinderGeometry(0.35, 0.6, 3.8, 6);
    trunkGeom.translate(0, 1.9, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x473322,
      flatShading: true,
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // Root buttresses (3 flare spokes)
    const rootGeom = new THREE.BoxGeometry(0.25, 0.6, 1.2);
    rootGeom.translate(0, 0.3, 0);
    for (let r = 0; r < 3; r++) {
      const root = new THREE.Mesh(rootGeom, trunkMat);
      root.rotation.y = (r * Math.PI * 2) / 3;
      root.castShadow = true;
      tree.add(root);
    }

    // 2. Foliage Canopies (3 stacked staggered low-poly geodesic clusters)
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      emissive: 0x064e3b,
      emissiveIntensity: 0.15,
      flatShading: true,
      roughness: 0.7,
    });

    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), canopyMat);
    c1.position.set(0, 3.8, 0);
    c1.castShadow = true;
    tree.add(c1);

    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), canopyMat);
    c2.position.set(0.3, 5.0, -0.2);
    c2.rotation.y = 0.8;
    c2.castShadow = true;
    tree.add(c2);

    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), canopyMat);
    c3.position.set(-0.2, 5.9, 0.1);
    c3.rotation.y = 1.6;
    c3.castShadow = true;
    tree.add(c3);

    // Glowing aether seed spore
    const sporeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.8,
      roughness: 0.1,
    });
    const spore = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 6), sporeMat);
    spore.position.set(0.8, 4.2, 0.4);
    tree.add(spore);

    return tree;
  };

  // Helper to create composite Prismatic Crystal Clusters
  const createCrystalCluster = (x: number, y: number, z: number, scale: number = 1) => {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    cluster.scale.setScalar(scale);

    // Stone base rock
    const baseRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true, roughness: 0.9 })
    );
    baseRock.position.set(0, 0.5, 0);
    baseRock.castShadow = true;
    cluster.add(baseRock);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      metalness: 0.8,
      flatShading: true,
    });

    // Main central crystal spire
    const mainPillarGeom = new THREE.CylinderGeometry(0.1, 0.45, 2.8, 6);
    mainPillarGeom.translate(0, 1.4, 0);
    const mainPillar = new THREE.Mesh(mainPillarGeom, crystalMat);
    mainPillar.castShadow = true;
    cluster.add(mainPillar);

    // 4 flanking angled crystal shards
    const shardGeom = new THREE.CylinderGeometry(0.05, 0.28, 1.8, 5);
    shardGeom.translate(0, 0.9, 0);
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI * 2) / 4 + 0.4;
      const shard = new THREE.Mesh(shardGeom, crystalMat);
      shard.position.set(Math.cos(angle) * 0.45, 0.3, Math.sin(angle) * 0.45);
      shard.rotation.x = Math.sin(angle) * 0.35;
      shard.rotation.z = -Math.cos(angle) * 0.35;
      shard.rotation.y = angle;
      shard.castShadow = true;
      cluster.add(shard);
    }

    return cluster;
  };

  // Helper to create Ancient Runic Monoliths
  const createRunicMonolith = (x: number, y: number, z: number, scale: number = 1) => {
    const ruin = new THREE.Group();
    ruin.position.set(x, y, z);
    ruin.scale.setScalar(scale);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      flatShading: true,
      roughness: 0.8,
      metalness: 0.2,
    });

    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });

    // Pillar body
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.2, 1.2), stoneMat);
    pillar.position.set(0, 2.1, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    ruin.add(pillar);

    // Crown / capital
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.6), stoneMat);
    capital.position.set(0, 4.4, 0);
    capital.castShadow = true;
    ruin.add(capital);

    // Glowing inset rune bands
    const runeBand = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 1.25), runeMat);
    runeBand.position.set(0, 2.5, 0);
    ruin.add(runeBand);

    // Floating rune ring above
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 6, 8), runeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 5.2, 0);
    ruin.add(ring);

    return ruin;
  };

  // Helper to create Volcanic Pyrite Ore Vents
  const createPyriteVent = (x: number, y: number, z: number, scale: number = 1) => {
    const vent = new THREE.Group();
    vent.position.set(x, y, z);
    vent.scale.setScalar(scale);

    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      flatShading: true,
      roughness: 0.95,
      metalness: 0.3,
    });

    const pyriteMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.9,
      flatShading: true,
    });

    // Mound
    const mound = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 7), basaltMat);
    mound.position.set(0, 0.8, 0);
    mound.castShadow = true;
    vent.add(mound);

    // Glowing pyrite ore crests
    for (let p = 0; p < 3; p++) {
      const ore = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), pyriteMat);
      ore.position.set((p - 1) * 0.5, 1.4 + rand() * 0.3, (rand() - 0.5) * 0.5);
      ore.rotation.set(rand(), rand(), rand());
      ore.castShadow = true;
      vent.add(ore);
    }

    return vent;
  };

  // Spawn nodes across the world
  const spawnPoints: { x: number; z: number; type: ResourceType }[] = [];
  const resDensity = Math.max(0.4, Math.min(2.2, tCfg?.resourceDensity ?? 1.0));

  // Aether Trees (Forest zone)
  const treeCount = Math.round(40 * resDensity);
  for (let i = 0; i < treeCount; i++) {
    const x = (rand() - 0.5) * 90;
    const z = (rand() - 0.5) * 90;
    // Don't spawn right on spawn center
    if (Math.hypot(x, z) < 6) continue;
    spawnPoints.push({ x, z, type: 'aetherWood' });
  }

  // Prismatic Crystals
  const crystalCount = Math.round(28 * resDensity);
  for (let i = 0; i < crystalCount; i++) {
    const x = 15 + rand() * 45;
    const z = 15 + rand() * 45;
    spawnPoints.push({ x, z, type: 'aetherCrystals' });
  }

  // Runic Stones / Ancient Monoliths
  const stoneCount = Math.round(22 * resDensity);
  for (let i = 0; i < stoneCount; i++) {
    const x = (rand() - 0.5) * 85;
    const z = -20 - rand() * 35;
    spawnPoints.push({ x, z, type: 'runicStone' });
  }

  // Pyrite Ore Vents
  const pyriteCount = Math.round(20 * resDensity);
  for (let i = 0; i < pyriteCount; i++) {
    const x = -15 - rand() * 40;
    const z = 10 + rand() * 40;
    spawnPoints.push({ x, z, type: 'pyriteOre' });
  }

  // Celestial Essence Shrines
  const essenceCount = Math.round(16 * resDensity);
  for (let i = 0; i < essenceCount; i++) {
    const x = (rand() - 0.5) * 80;
    const z = (rand() - 0.5) * 80;
    if (Math.hypot(x, z) < 8) continue;
    spawnPoints.push({ x, z, type: 'celestialEssence' });
  }

  // Instantiate props and resource nodes
  spawnPoints.forEach((sp, idx) => {
    const y = getHeightAt(sp.x, sp.z);
    let propMesh: THREE.Group;

    let maxHealth = 100;
    if (sp.type === 'aetherWood') {
      propMesh = createAetherTree(sp.x, y, sp.z, 0.8 + rand() * 0.4);
      maxHealth = 80;
    } else if (sp.type === 'aetherCrystals') {
      propMesh = createCrystalCluster(sp.x, y, sp.z, 0.8 + rand() * 0.4);
      maxHealth = 120;
    } else if (sp.type === 'runicStone') {
      propMesh = createRunicMonolith(sp.x, y, sp.z, 0.7 + rand() * 0.3);
      maxHealth = 150;
    } else if (sp.type === 'pyriteOre') {
      propMesh = createPyriteVent(sp.x, y, sp.z, 0.8 + rand() * 0.3);
      maxHealth = 130;
    } else {
      // Celestial Essence node
      propMesh = createCrystalCluster(sp.x, y, sp.z, 0.6);
      maxHealth = 70;
    }

    const nodeId = `res_${sp.type}_${idx}`;
    propMesh.name = nodeId;
    propGroup.add(propMesh);

    resourceNodes.push({
      id: nodeId,
      type: sp.type,
      x: sp.x,
      y,
      z: sp.z,
      maxHealth,
      currentHealth: maxHealth,
      respawnTime: 0,
      scale: 1,
    });
  });

  return {
    terrainMesh,
    floatingIslands,
    propGroup,
    resourceNodes,
    getHeightAt,
  };
}
