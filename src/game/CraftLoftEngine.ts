import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BlueprintItem,
  BuildingBlockDef,
  CameraViewMode,
  CraftedTool,
  DimensionConfig,
  DimensionEchoLayout,
  EmoteId,
  PlacedStructure,
  PlayerResources,
  QuickActionContext,
  ResourceNode,
  ResourceType,
} from '../types/game';
import { sound } from './audio';
import { AvatarController, createPlayerAvatar } from './avatar';
import { createStructureMesh } from './structures';
import { getEffectiveBuildingCatalog } from './customRegistry';
import { createProceduralSkyboxTexture } from './skyboxGenerator';
import { pickRandomDimensionEcho } from './dimensionEchoes';
import { generateWorld, WorldData } from './worldGenerator';
import { multiverseSync, PeerPlayer } from './multiplayerSync';
import { WeatherEffectLayer } from './WeatherEffectLayer';
import { PostProcessingController } from './PostProcessingController';

export interface EngineCallbacks {
  onHarvestResource: (type: ResourceType, amount: number) => void;
  onStructurePlaced: (structure: PlacedStructure, cost: Partial<PlayerResources>) => void;
  onStructureDismantled?: (structureId: string, refund: Partial<PlayerResources>) => void;
  onStructureUpgraded?: (
    structureId: string,
    newLevel: number,
    cost: Partial<PlayerResources>
  ) => void;
  onBlueprintDeployed?: (structures: PlacedStructure[], blueprint: BlueprintItem) => void;
  onRightClickQuickAction?: (context: QuickActionContext) => void;
  onViewModeChanged?: (mode: CameraViewMode) => void;
  onQuickPickBlock?: (typeId: string) => void;
  onToggleEmoteWheel?: () => void;
  onPeerEmoteReceived?: (peerName: string, emote: EmoteId) => void;
  onTargetChanged: (targetInfo: { name: string; health?: number; maxHealth?: number; canBuild?: boolean } | null) => void;
  onPlayerPositionChanged?: (x: number, y: number, z: number) => void;
  onHeadingChanged?: (headingDegrees: number) => void;
  onOpenTradeKiosk?: () => void;
  onOpenMolecularSynthesizer?: () => void;
  onOpenCosmicTransmuter?: () => void;
  onInteractVoidRift?: (riftId: string) => void;
  onAbsorbDimensionEcho?: (echo: DimensionEchoLayout) => void;
  onStructureLightningHit?: (
    structureId: string,
    structureName: string,
    blockedByShield: boolean
  ) => void;
  onRepairStructure?: (structureId: string) => void;
}

export class CraftLoftEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean = false;
  private frameId: number = 0;
  private clock: THREE.Clock = new THREE.Clock();

  // World & Dimension
  private dimension: DimensionConfig;
  private worldData: WorldData | null = null;
  private callbacks: EngineCallbacks;
  private placedStructuresGroup: THREE.Group = new THREE.Group();
  private peerPlayersGroup: THREE.Group = new THREE.Group();
  private simulatedTravelersGroup: THREE.Group = new THREE.Group();

  // Avatar & Player Physics
  private avatar: AvatarController;
  private playerPos: THREE.Vector3 = new THREE.Vector3(0, 5, 0);
  private playerVel: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  private isGrounded: boolean = false;
  private hasAirJumped: boolean = false;
  private spaceWasHeld: boolean = false;
  private isFlying: boolean = false;
  private playerFacingAngle: number = 0;
  private speedBoostTimer: number = 0;
  private equippedTool: CraftedTool | null = null;
  private floorRaycaster: THREE.Raycaster = new THREE.Raycaster();
  private readonly downVec: THREE.Vector3 = new THREE.Vector3(0, -1, 0);
  private currentWorldSignature: string = '';

  // Camera Orbit & Rig
  private cameraOffset: THREE.Vector3 = new THREE.Vector3(0, 5, 9);
  private cameraYaw: number = 0;
  private cameraPitch: number = 0.4;
  private cameraDistance: number = 9;
  private isMouseDownRight: boolean = false;
  private lastMouseX: number = 0;
  private lastMouseY: number = 0;
  private rightClickStartX: number = 0;
  private rightClickStartY: number = 0;
  private cameraViewMode: CameraViewMode = 'thirdPerson';

  // Input Handling
  private keysHeld: Record<string, boolean> = {};
  private activeBlockDef: BuildingBlockDef | null = null;
  private activeBlueprint: BlueprintItem | null = null;
  private buildRotationY: number = 0;

  // Build Hologram Preview
  private previewMesh: THREE.Mesh | null = null;
  private blueprintPreviewGroup: THREE.Group = new THREE.Group();
  private previewValid: boolean = false;
  private previewSnappedPos: THREE.Vector3 = new THREE.Vector3();

  // Raycasting & Interaction
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouseCoords: THREE.Vector2 = new THREE.Vector2();
  private hoveredNode: ResourceNode | null = null;
  private hoveredStructure: PlacedStructure | null = null;
  private hoveredVoidRiftId: string | null = null;
  private hoveredEchoId: string | null = null;
  private targetActionStructure: PlacedStructure | null = null;
  private targetVoidRiftId: string | null = null;
  private targetEchoId: string | null = null;
  private lastHitPoint: THREE.Vector3 | null = null;

  // Void Rifts
  private voidRiftsGroup: THREE.Group = new THREE.Group();
  private voidRifts: {
    id: string;
    x: number;
    y: number;
    z: number;
    expiresAt: number;
    mesh: THREE.Group;
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    core: THREE.Mesh;
  }[] = [];
  private riftSpawnTimer: number = 0;

  // Dimension Echoes (Spectral past loft layouts)
  private echoesGroup: THREE.Group = new THREE.Group();
  private activeEchoes: {
    layout: DimensionEchoLayout;
    x: number;
    y: number;
    z: number;
    group: THREE.Group;
    spectralMats: THREE.MeshStandardMaterial[];
  }[] = [];
  private echoSpawnTimer: number = 0;

  // Particles & Visuals
  private particleGroup: THREE.Group = new THREE.Group();
  private particles: {
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
  }[] = [];

  // Sky & Lighting
  private dirSun: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private skyMesh: THREE.Mesh | null = null;
  private skyTexture: THREE.Texture | null = null;
  private weatherLayer: WeatherEffectLayer;
  private postProcessing: PostProcessingController;
  private timeWarpVisualFactor: number = 1;
  private visualElapsed: number = 0;
  private lastEmittedPos: THREE.Vector3 = new THREE.Vector3(9999, 9999, 9999);
  private lastEmittedHeading: number = -999;
  private lastUiEmitTime: number = 0;

  // Global Weather Events (Aether Storm Lightning & Shield Dome)
  private globalStormActive: boolean = false;
  private stormShieldExpiresAt: number = 0;
  private stormLightningTimer: number = 3.2;
  private lightningGroup: THREE.Group = new THREE.Group();
  private lightningBolts: { group: THREE.Group; life: number; maxLife: number }[] = [];
  private stormShieldMesh: THREE.Mesh | null = null;

  // Multiplayer Peer Meshes & Controllers
  private peerMeshes: Map<string, THREE.Group> = new Map();
  private peerControllers: Map<string, { controller: AvatarController; facingAngle: number; action: 'idle' | 'moving' | 'mining' }> = new Map();
  private simulatedTravelersMeshes: THREE.Group[] = [];
  private simulatedTravelerControllers: { controller: AvatarController; facingAngle: number }[] = [];
  private lastBroadcastTime: number = 0;

  constructor(
    container: HTMLElement,
    dimension: DimensionConfig,
    callbacks: EngineCallbacks,
    initialTool: CraftedTool | null
  ) {
    this.container = container;
    this.dimension = dimension;
    this.callbacks = callbacks;
    this.equippedTool = initialTool;

    // Detect software WebGL as per Three.js directives
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. Renderer Setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 2. Scene & Camera Setup
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.2,
      600
    );

    // 3. Environment Map (Studio Reflection)
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch {
      // RoomEnvironment fallback safe
    }

    // 4. Sky Dome & Lighting Rig (skyMesh initialized before updateAtmosphereColor)
    this.setupSkyDome();
    this.setupLighting();

    // 5. World Generation
    this.initWorld();
    this.currentWorldSignature = this.getWorldSignature(this.dimension);

    // 6. Structure, Void Rifts, Dimension Echoes, Multiplayer & Weather Effect Layer Groups
    this.scene.add(this.placedStructuresGroup);
    this.scene.add(this.voidRiftsGroup);
    this.scene.add(this.echoesGroup);
    this.scene.add(this.lightningGroup);
    this.scene.add(this.peerPlayersGroup);
    this.scene.add(this.simulatedTravelersGroup);
    this.scene.add(this.particleGroup);

    this.stormShieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      })
    );
    this.stormShieldMesh.visible = false;
    this.scene.add(this.stormShieldMesh);

    this.weatherLayer = new WeatherEffectLayer(this.dimension.weather, this.dimension.skyTheme);
    this.scene.add(this.weatherLayer.points);

    this.postProcessing = new PostProcessingController(
      this.renderer,
      this.scene,
      this.camera,
      this.dimension.gravity,
      this.isSoftwareGl
    );

    // 7. Player Avatar Rig
    this.avatar = createPlayerAvatar(this.dimension.role);
    this.avatar.updateEquippedTool(this.equippedTool);
    this.scene.add(this.avatar.group);

    // Position player safely on rendered terrain triangle
    if (this.worldData) {
      const groundY = this.resolveSurfaceFloorY(0, 0, 20);
      this.playerPos.set(0, groundY + 0.05, 0);
      this.isGrounded = true;
      this.avatar.group.position.copy(this.playerPos);
    }

    // 9. Holographic Build Preview Box & Blueprint Group
    this.setupPreviewBox();
    this.blueprintPreviewGroup.visible = false;
    this.scene.add(this.blueprintPreviewGroup);

    // 10. Simulated Wanderers
    this.setupSimulatedTravelers();

    // 11. Listeners
    this.bindEvents();

    // 12. Remote sync handlers
    multiverseSync.onPeersUpdated((peers) => this.handlePeerUpdates(peers));
    multiverseSync.onRemoteBlockPlaced((block) => {
      this.handleRemoteBlockPlaced(block);
    });
    multiverseSync.onPeerEmote((data) => {
      if (data.dimensionId !== this.dimension.id) return;
      const peerEntry = this.peerControllers.get(data.peerId);
      if (peerEntry) {
        peerEntry.controller.triggerEmote(data.emote);
      }
      this.callbacks.onPeerEmoteReceived?.(data.peerName, data.emote);
    });

    // 13. Pre-warm shaders
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Safe pre-warm
      }
    }

    // 14. Start Game Loop
    this.tick = this.tick.bind(this);
    this.startLoop();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e1b4b, 0.7);
    this.scene.add(this.hemiLight);

    this.dirSun = new THREE.DirectionalLight(0xfff7ed, 1.8);
    this.dirSun.position.set(45, 65, 35);
    this.dirSun.castShadow = !this.isSoftwareGl;
    if (this.dirSun.castShadow) {
      this.dirSun.shadow.mapSize.width = 1024;
      this.dirSun.shadow.mapSize.height = 1024;
      this.dirSun.shadow.camera.near = 0.5;
      this.dirSun.shadow.camera.far = 250;
      const d = 45;
      this.dirSun.shadow.camera.left = -d;
      this.dirSun.shadow.camera.right = d;
      this.dirSun.shadow.camera.top = d;
      this.dirSun.shadow.camera.bottom = -d;
      this.dirSun.shadow.bias = -0.0005;
      this.dirSun.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirSun);

    // Horizon matched fog
    this.updateAtmosphereColor();
  }

  private updateAtmosphereColor() {
    const { texture, preset } = createProceduralSkyboxTexture(
      this.dimension.skyTheme,
      this.dimension.skyboxConfig
    );

    if (this.skyTexture) {
      this.skyTexture.dispose();
    }
    this.skyTexture = texture;

    this.scene.fog = new THREE.FogExp2(preset.fogColor, 0.011);
    this.scene.background = texture;
    if (this.skyMesh) {
      const mat = this.skyMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xffffff);
      mat.map = texture;
      mat.needsUpdate = true;
    }
  }

  private setupSkyDome() {
    const skyGeom = new THREE.SphereGeometry(300, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeom, skyMat);
    this.scene.add(this.skyMesh);

    // Ambient floating celestial star particles
    const starCount = 300;
    const starGeom = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 260;
      starPos[i * 3 + 1] = 20 + Math.random() * 80;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 1.5,
      transparent: true,
      opacity: 0.8,
    });
    const stars = new THREE.Points(starGeom, starMat);
    this.scene.add(stars);
  }

  private getWorldSignature(dim: DimensionConfig): string {
    return `${dim.seed}_${JSON.stringify(dim.terrainConfig || {})}`;
  }

  private disposeObjectTree(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    });
  }

  private initWorld() {
    // Dispose & clear previous world meshes if regenerating
    if (this.worldData) {
      this.scene.remove(this.worldData.terrainMesh);
      this.scene.remove(this.worldData.floatingIslands);
      this.scene.remove(this.worldData.propGroup);
      this.disposeObjectTree(this.worldData.terrainMesh);
      this.disposeObjectTree(this.worldData.floatingIslands);
      this.disposeObjectTree(this.worldData.propGroup);
    }

    // Generate terrain & props
    this.worldData = generateWorld(this.dimension);
    this.worldData.floatingIslands.children.forEach((island) => {
      island.userData.baseY = island.position.y;
    });
    this.scene.add(this.worldData.terrainMesh);
    this.scene.add(this.worldData.floatingIslands);
    this.scene.add(this.worldData.propGroup);

    // Render pre-existing structures in dimension
    this.rebuildPlacedStructures();

    // Reset & seed Void Rifts and Spectral Dimension Echoes across the terrain
    this.clearVoidRifts();
    this.spawnVoidRift(18, 26);
    this.spawnVoidRift(30, 52);

    this.clearDimensionEchoes();
    this.spawnDimensionEcho(14, 24);
  }

  public rebuildPlacedStructures() {
    while (this.placedStructuresGroup.children.length > 0) {
      this.placedStructuresGroup.remove(this.placedStructuresGroup.children[0]);
    }
    this.dimension.structures.forEach((st) => {
      const mesh = createStructureMesh(st);
      this.placedStructuresGroup.add(mesh);
    });
  }

  private setupPreviewBox() {
    const geom = new THREE.BoxGeometry(1.65, 1.1, 1.65);
    const edges = new THREE.EdgesGeometry(geom);
    const mat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      linewidth: 2,
      transparent: true,
      opacity: 0.85,
    });
    this.previewMesh = new THREE.Mesh(
      geom,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.4,
      })
    );
    const edgeLines = new THREE.LineSegments(edges, mat);
    this.previewMesh.add(edgeLines);
    this.previewMesh.visible = false;
    this.scene.add(this.previewMesh);
  }

  private setupSimulatedTravelers() {
    const list = multiverseSync.getSimulatedTravelers();
    list.forEach((trav) => {
      const travelerAvatar = createPlayerAvatar('traveler');
      travelerAvatar.setRole('traveler');
      const groundY = this.worldData ? this.worldData.getHeightAt(trav.x, trav.z) : 2;
      travelerAvatar.group.position.set(trav.x, groundY, trav.z);

      // Name label
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.roundRect(10, 10, 236, 44, 8);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 20px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(trav.name, 128, 38);
      }
      const labelTex = new THREE.CanvasTexture(canvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      const labelSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: labelTex, transparent: true })
      );
      labelSprite.position.set(0, 2.4, 0);
      labelSprite.scale.set(3.2, 0.8, 1);
      travelerAvatar.group.add(labelSprite);

      this.simulatedTravelersGroup.add(travelerAvatar.group);
      this.simulatedTravelersMeshes.push(travelerAvatar.group);
      this.simulatedTravelerControllers.push({
        controller: travelerAvatar,
        facingAngle: Math.atan2(-trav.x, -trav.z),
      });
    });
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      this.keysHeld[e.code] = true;

      // Hotkey shortcuts
      if (e.code === 'KeyQ') {
        this.buildRotationY += Math.PI / 2;
      } else if (e.code === 'KeyE') {
        this.buildRotationY -= Math.PI / 2;
      } else if (e.code === 'KeyF') {
        // God flight toggle
        if (this.dimension.role === 'god') {
          this.isFlying = !this.isFlying;
          this.playerVel.set(0, 0, 0);
        }
      } else if (e.code === 'KeyC') {
        this.cycleCameraView();
      } else if (e.code === 'KeyG') {
        this.callbacks.onToggleEmoteWheel?.();
      } else if (e.code === 'KeyR') {
        // Teleport back to center/beacon safely on floor mesh
        const safeY = this.resolveSurfaceFloorY(0, 0, 40);
        this.playerPos.set(0, safeY + 0.35, 0);
        this.playerVel.set(0, 0, 0);
        this.hasAirJumped = false;
        sound.playWarp();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysHeld[e.code] = false;
    });

    dom.addEventListener('mousedown', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        this.cycleCameraView();
      } else if (e.button === 2) {
        this.isMouseDownRight = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.rightClickStartX = e.clientX;
        this.rightClickStartY = e.clientY;
      } else if (e.button === 0) {
        this.handleLeftClick();
      }
    });

    dom.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) {
        this.isMouseDownRight = false;
        const movedDist = Math.hypot(
          e.clientX - this.rightClickStartX,
          e.clientY - this.rightClickStartY
        );
        if (movedDist < 6 && (e.target === dom || dom.contains(e.target as Node))) {
          this.handleRightClick(e.clientX, e.clientY);
        }
      }
    });

    dom.addEventListener('mousemove', (e) => {
      if (this.isMouseDownRight) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.cameraYaw -= dx * 0.005;
        this.cameraPitch = Math.max(0.05, Math.min(Math.PI / 2 - 0.08, this.cameraPitch + dy * 0.005));
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }

      // Update pointer coords for raycasting
      const rect = dom.getBoundingClientRect();
      this.mouseCoords.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseCoords.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    });

    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.cameraDistance = Math.max(2.5, Math.min(25, this.cameraDistance + e.deltaY * 0.015));
    }, { passive: false });

    // Prevent context menu so right click / right drag works cleanly
    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    // Window resize
    window.addEventListener('resize', () => {
      if (!this.container) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
      this.postProcessing.setSize(this.container.clientWidth, this.container.clientHeight);
    });
  }

  private handleLeftClick() {
    sound.startAmbient();

    if (this.activeBlueprint) {
      if (this.previewValid) {
        const cos = Math.cos(this.buildRotationY);
        const sin = Math.sin(this.buildRotationY);
        const deployed: PlacedStructure[] = [];
        const baseTime = Date.now();

        this.activeBlueprint.blocks.forEach((b, idx) => {
          const wx = this.previewSnappedPos.x + (b.dx * cos - b.dz * sin);
          const wz = this.previewSnappedPos.z + (b.dx * sin + b.dz * cos);
          const groundY = this.worldData ? this.worldData.getHeightAt(wx, wz) : 0;
          const wy = Math.max(groundY, this.previewSnappedPos.y + b.dy);

          const st: PlacedStructure = {
            id: `bp_struct_${baseTime}_${idx}_${Math.floor(Math.random() * 1000)}`,
            typeId: b.typeId,
            x: wx,
            y: wy,
            z: wz,
            rotationY: b.rotationY + this.buildRotationY,
            placedAt: baseTime,
          };

          deployed.push(st);
          this.dimension.structures.push(st);
          const mesh = createStructureMesh(st);
          this.placedStructuresGroup.add(mesh);
          multiverseSync.broadcastBlockPlaced(st.typeId, st.x, st.y, st.z);
        });

        sound.playPlaceBlock();
        this.spawnParticleBurst(this.previewSnappedPos, 0x818cf8, 16);
        this.callbacks.onBlueprintDeployed?.(deployed, this.activeBlueprint);
      }
      return;
    }

    if (this.activeBlockDef) {
      // Place building block if snapped pos is valid
      if (this.previewValid) {
        const newStructure: PlacedStructure = {
          id: `struct_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          typeId: this.activeBlockDef.id,
          x: this.previewSnappedPos.x,
          y: this.previewSnappedPos.y,
          z: this.previewSnappedPos.z,
          rotationY: this.buildRotationY,
          placedAt: Date.now(),
        };

        this.dimension.structures.push(newStructure);
        const mesh = createStructureMesh(newStructure);
        this.placedStructuresGroup.add(mesh);

        sound.playPlaceBlock();
        this.callbacks.onStructurePlaced(newStructure, this.activeBlockDef.cost);
        multiverseSync.broadcastBlockPlaced(
          newStructure.typeId,
          newStructure.x,
          newStructure.y,
          newStructure.z
        );

        this.spawnParticleBurst(this.previewSnappedPos, 0x38bdf8, 8);
      }
      return;
    }

    // Interact with hovered Dimension Echo
    if (this.hoveredEchoId) {
      const echo = this.activeEchoes.find((e) => e.layout.id === this.hoveredEchoId);
      if (echo) {
        const dist = this.playerPos.distanceTo(new THREE.Vector3(echo.x, echo.y, echo.z));
        if (dist <= 13) {
          this.absorbEchoById(echo.layout.id);
        }
      }
      return;
    }

    // Interact with hovered Void Rift
    if (this.hoveredVoidRiftId) {
      const rift = this.voidRifts.find((r) => r.id === this.hoveredVoidRiftId);
      if (rift) {
        const dist = this.playerPos.distanceTo(new THREE.Vector3(rift.x, rift.y, rift.z));
        if (dist <= 12) {
          sound.playWarp();
          this.spawnParticleBurst(new THREE.Vector3(rift.x, rift.y + 1.6, rift.z), 0xa855f7, 14);
          this.callbacks.onInteractVoidRift?.(rift.id);
        }
      }
      return;
    }

    // Mining resource node
    if (this.hoveredNode) {
      this.mineHoveredNode(false);
      return;
    }

    // Quick-interact with placed structure
    if (this.hoveredStructure) {
      const dist = this.playerPos.distanceTo(
        new THREE.Vector3(
          this.hoveredStructure.x,
          this.hoveredStructure.y,
          this.hoveredStructure.z
        )
      );
      if (dist <= 8.5) {
        this.avatar.triggerMiningSwing();
        sound.playPlaceBlock();
        this.spawnParticleBurst(
          new THREE.Vector3(
            this.hoveredStructure.x,
            this.hoveredStructure.y + 0.8,
            this.hoveredStructure.z
          ),
          0x38bdf8,
          6
        );
        const def = getEffectiveBuildingCatalog().find(
          (b) => b.id === this.hoveredStructure!.typeId
        );
        if (def?.specialType === 'tradeKiosk' || this.hoveredStructure.typeId === 'trade_kiosk') {
          sound.playCraftSuccess();
          this.spawnParticleBurst(
            new THREE.Vector3(
              this.hoveredStructure.x,
              this.hoveredStructure.y + 1.4,
              this.hoveredStructure.z
            ),
            0xfbbf24,
            10
          );
          this.callbacks.onOpenTradeKiosk?.();
        } else if (
          def?.specialType === 'molecularSynthesizer' ||
          this.hoveredStructure.typeId === 'molecular_synthesizer'
        ) {
          sound.playCraftSuccess();
          this.spawnParticleBurst(
            new THREE.Vector3(
              this.hoveredStructure.x,
              this.hoveredStructure.y + 1.5,
              this.hoveredStructure.z
            ),
            0x14b8a6,
            10
          );
          this.callbacks.onOpenMolecularSynthesizer?.();
        } else if (
          def?.specialType === 'cosmicTransmuter' ||
          this.hoveredStructure.typeId === 'cosmic_transmuter'
        ) {
          sound.playCraftSuccess();
          this.spawnParticleBurst(
            new THREE.Vector3(
              this.hoveredStructure.x,
              this.hoveredStructure.y + 1.6,
              this.hoveredStructure.z
            ),
            0xe879f9,
            10
          );
          this.callbacks.onOpenCosmicTransmuter?.();
        } else if (def?.category === 'extractor') {
          this.callbacks.onHarvestResource('celestialEssence', 1);
        }
      }
      return;
    }

    // Quick-dig ground terrain
    if (this.lastHitPoint) {
      this.digAtPoint(this.lastHitPoint, 1);
    }
  }

  private mineHoveredNode(instantHarvest: boolean) {
    if (!this.hoveredNode) return;
    const toolPower = this.equippedTool ? this.equippedTool.miningPower : 20;
    const effectiveReach = (this.equippedTool ? this.equippedTool.reachDistance : 6) + (instantHarvest ? 2 : 0);

    const dist = this.playerPos.distanceTo(
      new THREE.Vector3(this.hoveredNode.x, this.hoveredNode.y, this.hoveredNode.z)
    );

    if (dist <= effectiveReach) {
      this.avatar.triggerMiningSwing();
      this.hoveredNode.currentHealth -= instantHarvest ? this.hoveredNode.currentHealth : toolPower;
      sound.playMiningHit(this.hoveredNode.type);

      const nodePos = new THREE.Vector3(
        this.hoveredNode.x,
        this.hoveredNode.y + 1,
        this.hoveredNode.z
      );
      this.spawnParticleBurst(
        nodePos,
        this.hoveredNode.type === 'aetherCrystals'
          ? 0x06b6d4
          : this.hoveredNode.type === 'pyriteOre'
          ? 0xf97316
          : 0x64748b,
        6
      );

      if (this.hoveredNode.currentHealth <= 0) {
        const yieldAmount = this.hoveredNode.type === 'celestialEssence' ? 5 : 8;
        this.callbacks.onHarvestResource(this.hoveredNode.type, yieldAmount);
        sound.playResourceHarvested();
        this.spawnParticleBurst(nodePos, 0xfacc15, 14);
        this.hoveredNode.currentHealth = this.hoveredNode.maxHealth;
      }

      this.callbacks.onTargetChanged({
        name: this.hoveredNode.type,
        health: Math.max(0, this.hoveredNode.currentHealth),
        maxHealth: this.hoveredNode.maxHealth,
      });
    }
  }

  private digAtPoint(point: THREE.Vector3, stoneYield: number) {
    const effectiveReach = (this.equippedTool ? this.equippedTool.reachDistance : 6) + 1.5;
    if (this.playerPos.distanceTo(point) > effectiveReach) return;

    this.avatar.triggerMiningSwing();
    sound.playMiningHit('stone');
    this.spawnParticleBurst(point.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x94a3b8, 6);
    this.callbacks.onHarvestResource('runicStone', stoneYield);
  }

  private handleRightClick(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseCoords.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseCoords.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.updateRaycasting();

    let context: QuickActionContext;
    if (this.hoveredEchoId) {
      const echo = this.activeEchoes.find((e) => e.layout.id === this.hoveredEchoId);
      this.targetActionStructure = null;
      this.targetVoidRiftId = null;
      this.targetEchoId = this.hoveredEchoId;
      context = {
        screenX: clientX,
        screenY: clientY,
        targetType: 'dimensionEcho',
        echoId: this.hoveredEchoId,
        echoLoftName: echo?.layout.sourceLoftName || 'Past Loft',
      };
    } else if (this.hoveredVoidRiftId) {
      this.targetActionStructure = null;
      this.targetEchoId = null;
      this.targetVoidRiftId = this.hoveredVoidRiftId;
      context = {
        screenX: clientX,
        screenY: clientY,
        targetType: 'voidRift',
        voidRiftId: this.hoveredVoidRiftId,
      };
    } else if (this.hoveredNode) {
      this.targetActionStructure = null;
      this.targetVoidRiftId = null;
      this.targetEchoId = null;
      context = {
        screenX: clientX,
        screenY: clientY,
        targetType: 'node',
        nodeType: this.hoveredNode.type,
      };
    } else if (this.hoveredStructure) {
      this.targetActionStructure = this.hoveredStructure;
      this.targetVoidRiftId = null;
      this.targetEchoId = null;
      const def = getEffectiveBuildingCatalog().find(
        (b) => b.id === this.hoveredStructure!.typeId
      );
      context = {
        screenX: clientX,
        screenY: clientY,
        targetType: 'structure',
        structureId: this.hoveredStructure.id,
        structureTypeId: this.hoveredStructure.typeId,
        structureName: def?.name || this.hoveredStructure.typeId,
        structureLevel: this.hoveredStructure.level || 1,
      };
    } else {
      this.targetActionStructure = null;
      this.targetVoidRiftId = null;
      this.targetEchoId = null;
      context = {
        screenX: clientX,
        screenY: clientY,
        targetType: 'ground',
        hitPoint: this.lastHitPoint
          ? { x: this.lastHitPoint.x, y: this.lastHitPoint.y, z: this.lastHitPoint.z }
          : undefined,
      };
    }

    this.callbacks.onRightClickQuickAction?.(context);
  }

  private spawnParticleBurst(origin: THREE.Vector3, colorHex: number, count: number = 8) {
    const geom = new THREE.DodecahedronGeometry(0.12, 0);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });

    for (let i = 0; i < count; i++) {
      const pMesh = new THREE.Mesh(geom, mat);
      pMesh.position.copy(origin);
      this.particleGroup.add(pMesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 6
      );

      this.particles.push({
        mesh: pMesh,
        vel,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.4,
      });
    }
  }

  private handlePeerUpdates(peers: PeerPlayer[]) {
    // Synchronize remote peer avatars within the same dimension
    const activePeers = peers.filter((p) => p.dimensionId === this.dimension.id);
    activePeers.forEach((peer) => {
      let peerEntry = this.peerControllers.get(peer.id);
      if (!peerEntry) {
        const c = createPlayerAvatar('traveler');
        c.setRole('traveler');
        peerEntry = { controller: c, facingAngle: peer.facingAngle, action: peer.action };
        this.peerControllers.set(peer.id, peerEntry);
        this.peerMeshes.set(peer.id, c.group);
        this.peerPlayersGroup.add(c.group);
      }
      peerEntry.controller.group.position.set(peer.x, peer.y, peer.z);
      peerEntry.facingAngle = peer.facingAngle;
      peerEntry.action = peer.action;
    });

    // Remove disappeared or departed peers
    for (const [id, group] of this.peerMeshes.entries()) {
      if (!activePeers.find((p) => p.id === id)) {
        this.peerPlayersGroup.remove(group);
        this.peerMeshes.delete(id);
        this.peerControllers.delete(id);
      }
    }
  }

  private handleRemoteBlockPlaced(block: { typeId: string; x: number; y: number; z: number }) {
    const st: PlacedStructure = {
      id: `remote_${Date.now()}`,
      typeId: block.typeId,
      x: block.x,
      y: block.y,
      z: block.z,
      rotationY: 0,
      placedAt: Date.now(),
    };
    this.dimension.structures.push(st);
    const mesh = createStructureMesh(st);
    this.placedStructuresGroup.add(mesh);
  }

  private findStructureFromObject(obj: THREE.Object3D | null): PlacedStructure | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.name && curr.name.startsWith('structure_')) {
        const id = curr.name.replace('structure_', '');
        return this.dimension.structures.find((s) => s.id === id) || null;
      }
      curr = curr.parent;
    }
    return null;
  }

  private findVoidRiftFromObject(obj: THREE.Object3D | null): string | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.name && curr.name.startsWith('voidrift_')) {
        return curr.name.replace('voidrift_', '');
      }
      curr = curr.parent;
    }
    return null;
  }

  private clearVoidRifts() {
    while (this.voidRiftsGroup.children.length > 0) {
      const child = this.voidRiftsGroup.children[0];
      this.voidRiftsGroup.remove(child);
      this.disposeObjectTree(child);
    }
    this.voidRifts = [];
    this.hoveredVoidRiftId = null;
  }

  private spawnVoidRift(minRadius: number = 18, maxRadius: number = 55) {
    if (!this.worldData || this.voidRifts.length >= 3) return;
    const angle = Math.random() * Math.PI * 2;
    const radius = minRadius + Math.random() * Math.max(4, maxRadius - minRadius);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = this.worldData.getHeightAt(x, z);

    const id = `rift_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const group = new THREE.Group();
    group.name = `voidrift_${id}`;
    group.position.set(x, y, z);

    // Grounded obsidian anchor ring
    const anchor = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.16, 6, 18),
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        roughness: 0.7,
        metalness: 0.4,
        flatShading: true,
      })
    );
    anchor.rotation.x = Math.PI / 2;
    anchor.position.y = 0.1;
    anchor.receiveShadow = true;
    group.add(anchor);

    // Outer swirling violet portal ring
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.11, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.6,
      })
    );
    outerRing.position.y = 1.9;
    group.add(outerRing);

    // Inner counter-rotating magenta ring
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.08, 8, 20),
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xc026d3,
        emissiveIntensity: 1.0,
        roughness: 0.15,
        metalness: 0.7,
      })
    );
    innerRing.position.y = 1.9;
    innerRing.rotation.y = Math.PI / 3;
    group.add(innerRing);

    // Unstable void singularity core
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.15,
        roughness: 0.1,
        metalness: 0.8,
        flatShading: true,
      })
    );
    core.position.y = 1.9;
    group.add(core);

    // Generous invisible raycast collider so clicking the thin portal rings feels instant
    const hitCollider = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitCollider.position.y = 1.8;
    group.add(hitCollider);

    const riftLight = new THREE.PointLight(0xa855f7, 3.2, 16);
    riftLight.position.y = 2.0;
    group.add(riftLight);

    this.voidRiftsGroup.add(group);
    this.voidRifts.push({
      id,
      x,
      y,
      z,
      expiresAt: Date.now() + 110000,
      mesh: group,
      outerRing,
      innerRing,
      core,
    });
  }

  private findEchoFromObject(obj: THREE.Object3D | null): string | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.name && curr.name.startsWith('dimecho_')) {
        return curr.name.replace('dimecho_', '');
      }
      curr = curr.parent;
    }
    return null;
  }

  private clearDimensionEchoes() {
    while (this.echoesGroup.children.length > 0) {
      const child = this.echoesGroup.children[0];
      this.echoesGroup.remove(child);
      this.disposeObjectTree(child);
    }
    this.activeEchoes = [];
    this.hoveredEchoId = null;
    this.targetEchoId = null;
  }

  private spawnDimensionEcho(minRadius: number = 14, maxRadius: number = 42) {
    if (!this.worldData || this.activeEchoes.length >= 2) return;
    const layout = pickRandomDimensionEcho(this.dimension);
    const angle = Math.random() * Math.PI * 2;
    const radius = minRadius + Math.random() * Math.max(4, maxRadius - minRadius);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = this.worldData.getHeightAt(x, z);

    const group = new THREE.Group();
    group.name = `dimecho_${layout.id}`;
    group.position.set(x, y + 0.35, z);

    const spectralMats: THREE.MeshStandardMaterial[] = [];

    layout.blocks.forEach((b, idx) => {
      const tempStruct: PlacedStructure = {
        id: `ghost_${layout.id}_${idx}`,
        typeId: b.typeId,
        x: b.dx,
        y: b.dy,
        z: b.dz,
        rotationY: b.rotationY,
        placedAt: 0,
      };
      const blockMesh = createStructureMesh(tempStruct);
      // Remove point lights on spectral echoes so scene lights stay fast & clean
      const lightsToRemove: THREE.Object3D[] = [];
      blockMesh.traverse((child) => {
        if (child instanceof THREE.PointLight) {
          lightsToRemove.push(child);
        } else if (child instanceof THREE.Mesh) {
          child.castShadow = false;
          child.receiveShadow = false;
          const ghostMat = new THREE.MeshStandardMaterial({
            color: 0x5eead4,
            emissive: 0x0d9488,
            emissiveIntensity: 0.9,
            transparent: true,
            opacity: 0.42,
            roughness: 0.2,
            metalness: 0.35,
            depthWrite: false,
            flatShading: true,
          });
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
          child.material = ghostMat;
          spectralMats.push(ghostMat);
        }
      });
      lightsToRemove.forEach((l) => l.parent?.remove(l));
      group.add(blockMesh);
    });

    // Spectral aura ring & generous invisible click collider
    const spectralRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.06, 6, 24),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.5,
      })
    );
    spectralRing.rotation.x = Math.PI / 2;
    spectralRing.position.y = 0.05;
    group.add(spectralRing);

    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.position.y = 1.5;
    group.add(hitSphere);

    this.echoesGroup.add(group);
    this.activeEchoes.push({
      layout,
      x,
      y,
      z,
      group,
      spectralMats,
    });
  }

  private absorbEchoById(echoId: string) {
    const idx = this.activeEchoes.findIndex((e) => e.layout.id === echoId);
    if (idx === -1) return;
    const echo = this.activeEchoes[idx];
    sound.playWarp();
    this.spawnParticleBurst(new THREE.Vector3(echo.x, echo.y + 1.5, echo.z), 0x2dd4bf, 18);
    this.echoesGroup.remove(echo.group);
    this.disposeObjectTree(echo.group);
    this.activeEchoes.splice(idx, 1);
    if (this.hoveredEchoId === echoId) this.hoveredEchoId = null;
    if (this.targetEchoId === echoId) this.targetEchoId = null;
    this.callbacks.onAbsorbDimensionEcho?.(echo.layout);
  }

  public consumeVoidRift(riftId: string) {
    const idx = this.voidRifts.findIndex((r) => r.id === riftId);
    if (idx === -1) return;
    const rift = this.voidRifts[idx];
    this.spawnParticleBurst(new THREE.Vector3(rift.x, rift.y + 1.8, rift.z), 0xc084fc, 18);
    this.voidRiftsGroup.remove(rift.mesh);
    this.disposeObjectTree(rift.mesh);
    this.voidRifts.splice(idx, 1);
    if (this.hoveredVoidRiftId === riftId) this.hoveredVoidRiftId = null;
    if (this.targetVoidRiftId === riftId) this.targetVoidRiftId = null;
  }

  private updateRaycasting() {
    if (!this.worldData) return;

    this.raycaster.setFromCamera(this.mouseCoords, this.camera);
    const intersects = this.raycaster.intersectObjects([
      this.worldData.terrainMesh,
      ...this.worldData.floatingIslands.children,
      ...this.placedStructuresGroup.children,
      ...this.voidRiftsGroup.children,
      ...this.echoesGroup.children,
    ], true);

    if (intersects.length > 0) {
      const hit = intersects[0];
      this.lastHitPoint = hit.point.clone();
      this.hoveredEchoId = this.findEchoFromObject(hit.object);
      this.hoveredVoidRiftId = this.hoveredEchoId
        ? null
        : this.findVoidRiftFromObject(hit.object);
      this.hoveredStructure =
        this.hoveredEchoId || this.hoveredVoidRiftId
          ? null
          : this.findStructureFromObject(hit.object);

      if (this.activeBlueprint) {
        const gridSize = 1.6;
        const snapX = Math.round(hit.point.x / gridSize) * gridSize;
        const snapZ = Math.round(hit.point.z / gridSize) * gridSize;
        const groundY = this.worldData.getHeightAt(snapX, snapZ);
        const snapY = Math.max(groundY, hit.point.y);

        this.previewSnappedPos.set(snapX, snapY, snapZ);
        this.blueprintPreviewGroup.position.copy(this.previewSnappedPos);
        this.blueprintPreviewGroup.rotation.y = this.buildRotationY;
        this.blueprintPreviewGroup.visible = true;
        if (this.previewMesh) this.previewMesh.visible = false;

        const dist = this.playerPos.distanceTo(this.previewSnappedPos);
        this.previewValid = dist < 18;
        const colorHex = this.previewValid ? 0x10b981 : 0xef4444;
        this.blueprintPreviewGroup.children.forEach((child) => {
          if (child instanceof THREE.Mesh) {
            (child.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
          }
        });

        this.callbacks.onTargetChanged({
          name: `Deploy ${this.activeBlueprint.name}`,
          canBuild: this.previewValid,
        });
        return;
      }

      this.blueprintPreviewGroup.visible = false;

      if (this.activeBlockDef && this.previewMesh) {
        // Snap to grid
        const gridSize = 1.6;
        const snapX = Math.round(hit.point.x / gridSize) * gridSize;
        const snapZ = Math.round(hit.point.z / gridSize) * gridSize;
        const groundY = this.worldData.getHeightAt(snapX, snapZ);
        const snapY = Math.max(groundY, hit.point.y);

        this.previewSnappedPos.set(snapX, snapY, snapZ);
        this.previewMesh.position.copy(this.previewSnappedPos);
        this.previewMesh.rotation.y = this.buildRotationY;
        this.previewMesh.visible = true;

        const dist = this.playerPos.distanceTo(this.previewSnappedPos);
        this.previewValid = dist < 14;

        (this.previewMesh.material as THREE.MeshBasicMaterial).color.setHex(
          this.previewValid ? 0x10b981 : 0xef4444
        );

        this.callbacks.onTargetChanged({
          name: `Place ${this.activeBlockDef.name}`,
          canBuild: this.previewValid,
        });
        return;
      }

      // Check if hovering near a resource node
      let closestNode: ResourceNode | null = null;
      let closestDist = 4.0;

      for (const node of this.worldData.resourceNodes) {
        const d = hit.point.distanceTo(new THREE.Vector3(node.x, node.y, node.z));
        if (d < closestDist) {
          closestDist = d;
          closestNode = node;
        }
      }

      this.hoveredNode = closestNode;
      if (this.hoveredEchoId) {
        const echo = this.activeEchoes.find((e) => e.layout.id === this.hoveredEchoId);
        const dist = echo
          ? this.playerPos.distanceTo(new THREE.Vector3(echo.x, echo.y, echo.z))
          : 999;
        this.callbacks.onTargetChanged({
          name:
            dist <= 13
              ? `Spectral Echo: ${echo?.layout.sourceLoftName || 'Past Loft'} (Click for Haunted Bonus)`
              : `Spectral Echo (${Math.round(dist)}m — Move Closer)`,
        });
      } else if (this.hoveredVoidRiftId) {
        const rift = this.voidRifts.find((r) => r.id === this.hoveredVoidRiftId);
        const dist = rift
          ? this.playerPos.distanceTo(new THREE.Vector3(rift.x, rift.y, rift.z))
          : 999;
        this.callbacks.onTargetChanged({
          name:
            dist <= 12
              ? 'Unstable Void Rift (Click to Risk)'
              : `Void Rift (${Math.round(dist)}m — Move Closer)`,
        });
      } else if (closestNode) {
        this.callbacks.onTargetChanged({
          name: closestNode.type,
          health: closestNode.currentHealth,
          maxHealth: closestNode.maxHealth,
        });
      } else if (this.hoveredStructure) {
        const def = getEffectiveBuildingCatalog().find(
          (b) => b.id === this.hoveredStructure!.typeId
        );
        const lvl = this.hoveredStructure.level || 1;
        this.callbacks.onTargetChanged({
          name: `${def?.name || this.hoveredStructure.typeId}${lvl > 1 ? ` (Lv.${lvl})` : ''}`,
        });
      } else {
        this.callbacks.onTargetChanged(null);
      }
    } else {
      if (this.previewMesh) this.previewMesh.visible = false;
      this.blueprintPreviewGroup.visible = false;
      this.hoveredNode = null;
      this.hoveredStructure = null;
      this.hoveredVoidRiftId = null;
      this.hoveredEchoId = null;
      this.lastHitPoint = null;
      this.callbacks.onTargetChanged(null);
    }
  }

  private resolveSurfaceFloorY(x: number, z: number, currentFootY: number): number {
    if (!this.worldData) return 0;

    const analyticY = this.worldData.getHeightAt(x, z);

    // 1. Exact rendered triangle height on terrain mesh (raycast from well above terrain)
    let terrainTriangleY = analyticY;
    this.floorRaycaster.set(
      new THREE.Vector3(x, Math.max(currentFootY + 12, analyticY + 28), z),
      this.downVec
    );
    this.floorRaycaster.far = 220;
    const terrainHits = this.floorRaycaster.intersectObject(this.worldData.terrainMesh, false);
    if (terrainHits.length > 0) {
      terrainTriangleY = terrainHits[0].point.y;
    }

    // 2. Raycast against floating islands and placed structures to support standing on top of them
    // Allow smooth step-up up to 1.25m above current foot height without snapping onto overhead ceilings
    const stepUpCeiling = currentFootY + 1.25;
    this.floorRaycaster.set(new THREE.Vector3(x, currentFootY + 2.2, z), this.downVec);
    this.floorRaycaster.far = 160;
    const surfaceHits = this.floorRaycaster.intersectObjects(
      [
        ...this.worldData.floatingIslands.children,
        ...this.placedStructuresGroup.children,
      ],
      true
    );

    let elevatedSurfaceY = -Infinity;
    for (const hit of surfaceHits) {
      if (hit.point.y <= stepUpCeiling) {
        elevatedSurfaceY = hit.point.y;
        break;
      }
    }

    return Math.max(terrainTriangleY, elevatedSurfaceY);
  }

  private updatePhysics(dt: number) {
    if (!this.worldData) return;

    // Speeds & forces
    const baseSpeed = this.dimension.playerSpeed;
    const isSprinting = !this.isFlying && Boolean(this.keysHeld['ShiftLeft'] || this.keysHeld['ShiftRight']);
    const speed =
      (this.speedBoostTimer > 0 ? baseSpeed * 1.8 : baseSpeed) *
      (this.isFlying ? 1.5 : isSprinting ? 1.45 : 1);
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;

    // Calculate move vector relative to camera yaw
    let moveForward = 0;
    let moveRight = 0;

    if (this.keysHeld['KeyW'] || this.keysHeld['ArrowUp']) moveForward += 1;
    if (this.keysHeld['KeyS'] || this.keysHeld['ArrowDown']) moveForward -= 1;
    if (this.keysHeld['KeyD'] || this.keysHeld['ArrowRight']) moveRight += 1;
    if (this.keysHeld['KeyA'] || this.keysHeld['ArrowLeft']) moveRight -= 1;

    const isMoving = moveForward !== 0 || moveRight !== 0;

    // Emit camera heading only when changed significantly (~1 deg) and throttled
    const rawHeading = ((-this.cameraYaw * 180) / Math.PI) % 360;
    const headingDeg = (rawHeading + 360) % 360;
    const nowMs = performance.now();
    if (
      Math.abs(headingDeg - this.lastEmittedHeading) >= 1.0 &&
      nowMs - this.lastUiEmitTime >= 80
    ) {
      this.lastEmittedHeading = headingDeg;
      this.callbacks.onHeadingChanged?.(headingDeg);
    }

    const spaceHeld = Boolean(this.keysHeld['Space']);
    const spaceJustPressed = spaceHeld && !this.spaceWasHeld;
    this.spaceWasHeld = spaceHeld;

    if (this.isFlying) {
      // Flight movement (God mode)
      const forwardVec = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw)).normalize();
      const rightVec = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw)).normalize();

      const moveDir = new THREE.Vector3()
        .addScaledVector(forwardVec, moveForward)
        .addScaledVector(rightVec, moveRight);

      if (spaceHeld) moveDir.y += 1;
      if (this.keysHeld['ShiftLeft']) moveDir.y -= 1;

      if (moveDir.lengthSq() > 0) moveDir.normalize();

      this.playerPos.addScaledVector(moveDir, speed * dt);

      // Keep flying player above terrain floor and inside world perimeter
      const flightDist = Math.hypot(this.playerPos.x, this.playerPos.z);
      if (flightDist > 84) {
        const clampRatio = 84 / flightDist;
        this.playerPos.x *= clampRatio;
        this.playerPos.z *= clampRatio;
      }
      const floorY = this.resolveSurfaceFloorY(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      if (this.playerPos.y < floorY) {
        this.playerPos.y = floorY;
      }

      if (isMoving) {
        this.playerFacingAngle = Math.atan2(moveDir.x, moveDir.z);
      }
      this.avatar.group.position.copy(this.playerPos);
      this.avatar.update(dt, isMoving, false, false, true, this.playerFacingAngle);
      this.emitPositionIfChanged(nowMs);
      return;
    }

    // Walking & Jumping physics
    const forwardVec = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw)).normalize();
    const rightVec = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw)).normalize();

    const moveDir = new THREE.Vector3()
      .addScaledVector(forwardVec, moveForward)
      .addScaledVector(rightVec, moveRight);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      this.playerFacingAngle = Math.atan2(moveDir.x, moveDir.z);
    }

    // Apply horizontal velocity
    this.playerVel.x = moveDir.x * speed;
    this.playerVel.z = moveDir.z * speed;

    // Gravity
    this.playerVel.y += this.dimension.gravity * dt;

    // Jump & Air-Dash Double-Jump
    const perkBoost = this.equippedTool?.perk === 'gravityLightness' ? 1.4 : 1.0;
    if (spaceHeld && this.isGrounded) {
      this.playerVel.y = this.dimension.jumpForce * perkBoost;
      this.isGrounded = false;
      this.hasAirJumped = false;
      sound.playJump();
    } else if (spaceJustPressed && !this.isGrounded && !this.hasAirJumped) {
      this.playerVel.y = this.dimension.jumpForce * 0.92 * perkBoost;
      this.hasAirJumped = true;
      sound.playJump();
      this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0x38bdf8, 10);
    }

    // Integrate position
    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.y += this.playerVel.y * dt;
    this.playerPos.z += this.playerVel.z * dt;

    // World boundary containment (180x180 terrain plateau)
    const radialDist = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (radialDist > 82) {
      const scale = 82 / radialDist;
      this.playerPos.x *= scale;
      this.playerPos.z *= scale;
    }

    // Exact rendered triangle / floating-island / structure floor collision
    const floorQueryY = Math.max(prevY, this.playerPos.y);
    const groundY = this.resolveSurfaceFloorY(this.playerPos.x, this.playerPos.z, floorQueryY);
    if (this.playerPos.y <= groundY + 0.04 && this.playerVel.y <= 0.1) {
      this.playerPos.y = groundY;
      this.playerVel.y = 0;
      this.isGrounded = true;
      this.hasAirJumped = false;
    } else if (this.playerPos.y < groundY) {
      this.playerPos.y = groundY;
      if (this.playerVel.y < 0) this.playerVel.y = 0;
      this.isGrounded = true;
      this.hasAirJumped = false;
    } else {
      this.isGrounded = false;
    }

    // Check interaction with placed structures (Jump pad, Speed gate)
    for (const st of this.dimension.structures) {
      const d = Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z);
      if (d < 1.4 && Math.abs(this.playerPos.y - st.y) < 1.6) {
        if (st.typeId === 'jump_pad' && this.playerVel.y <= 0.5) {
          this.playerVel.y = 26;
          this.isGrounded = false;
          this.hasAirJumped = false;
          sound.playJumpPad();
          this.spawnParticleBurst(new THREE.Vector3(st.x, st.y + 0.5, st.z), 0x8b5cf6, 12);
        } else if (st.typeId === 'speed_gate' && this.speedBoostTimer <= 0) {
          this.speedBoostTimer = 4.0;
          this.spawnParticleBurst(new THREE.Vector3(st.x, st.y + 1, st.z), 0x10b981, 10);
        }
      }
    }

    // Footstep audio
    if (isMoving && this.isGrounded && Math.random() < dt * 4) {
      sound.playFootstep();
    }

    this.avatar.group.position.copy(this.playerPos);
    this.avatar.update(dt, isMoving, this.isGrounded, false, false, this.playerFacingAngle);

    // Notify position changes only when moved noticeably and throttled
    this.emitPositionIfChanged(nowMs);
  }

  private emitPositionIfChanged(nowMs: number) {
    if (!this.callbacks.onPlayerPositionChanged) return;
    if (nowMs - this.lastUiEmitTime < 85) return;
    if (this.playerPos.distanceToSquared(this.lastEmittedPos) < 0.015) return;
    this.lastEmittedPos.copy(this.playerPos);
    this.lastUiEmitTime = nowMs;
    this.callbacks.onPlayerPositionChanged(this.playerPos.x, this.playerPos.y, this.playerPos.z);
  }

  private updateCamera(dt: number) {
    if (this.cameraViewMode === 'firstPerson') {
      this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);
      const lookTarget = new THREE.Vector3(
        this.playerPos.x - Math.sin(this.cameraYaw) * 10,
        this.playerPos.y + 1.6 - Math.sin(this.cameraPitch) * 10,
        this.playerPos.z - Math.cos(this.cameraYaw) * 10
      );
      this.camera.lookAt(lookTarget);
      return;
    }

    const pitch = this.cameraViewMode === 'aerialOrbit' ? 1.08 : this.cameraPitch;
    const dist = this.cameraViewMode === 'aerialOrbit' ? Math.max(this.cameraDistance, 18) : this.cameraDistance;

    // Third Person / Aerial Orbit Smooth Damped Follow Camera
    const targetOffset = new THREE.Vector3(
      Math.sin(this.cameraYaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist + 1.2,
      Math.cos(this.cameraYaw) * Math.cos(pitch) * dist
    );

    const desiredCamPos = this.playerPos.clone().add(targetOffset);
    // Smooth damping
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamPos.x, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamPos.y, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamPos.z, 8, dt);

    const lookTarget = this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0));
    this.camera.lookAt(lookTarget);
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += this.dimension.gravity * 0.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const scale = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(scale);
    }
  }

  private updateAnimatedStructures(dt: number) {
    this.visualElapsed += dt;

    // Animate rotating beacons, extractors, kinetic turbines, and trade kiosk orbs
    this.placedStructuresGroup.children.forEach((group) => {
      const beaconRing = group.getObjectByName('beacon_ring1');
      if (beaconRing) {
        beaconRing.rotation.x += dt * 1.5;
        beaconRing.rotation.y += dt * 1.8;
      }
      const rotor = group.getObjectByName('turbine_rotor');
      if (rotor) {
        rotor.rotation.z += dt * 3.5;
      }
      const siphon = group.getObjectByName('extractor_siphon');
      if (siphon) {
        siphon.rotation.y += dt * 2.2;
      }
      const kioskOrb = group.getObjectByName('kiosk_orb');
      if (kioskOrb) {
        kioskOrb.rotation.y += dt * 1.6;
        kioskOrb.rotation.x += dt * 0.7;
      }
    });

    // Animate active Void Rifts and periodically spawn/expire random rifts
    const now = Date.now();
    for (let i = this.voidRifts.length - 1; i >= 0; i--) {
      const r = this.voidRifts[i];
      if (now >= r.expiresAt) {
        this.voidRiftsGroup.remove(r.mesh);
        this.disposeObjectTree(r.mesh);
        this.voidRifts.splice(i, 1);
        continue;
      }
      r.outerRing.rotation.y += dt * 1.4;
      r.outerRing.rotation.x = Math.sin(this.visualElapsed * 1.3 + i) * 0.25;
      r.innerRing.rotation.y -= dt * 2.1;
      r.innerRing.rotation.z += dt * 1.1;
      r.core.rotation.y += dt * 2.4;
      r.core.position.y = 1.9 + Math.sin(this.visualElapsed * 2.4 + i) * 0.16;
    }

    this.riftSpawnTimer += dt;
    if (this.riftSpawnTimer >= 22) {
      this.riftSpawnTimer = 0;
      if (this.voidRifts.length < 3) {
        this.spawnVoidRift(18, 56);
      }
    }

    // Animate transient Spectral Dimension Echoes and spawn/despawn periodically
    for (let i = this.activeEchoes.length - 1; i >= 0; i--) {
      const e = this.activeEchoes[i];
      if (now >= e.layout.expiresAt) {
        this.echoesGroup.remove(e.group);
        this.disposeObjectTree(e.group);
        this.activeEchoes.splice(i, 1);
        continue;
      }
      e.group.position.y = e.y + 0.35 + Math.sin(this.visualElapsed * 1.6 + i * 1.7) * 0.16;
      const shimmer = 0.34 + Math.sin(this.visualElapsed * 2.5 + i) * 0.1;
      e.spectralMats.forEach((m) => {
        m.opacity = shimmer;
      });
    }

    this.echoSpawnTimer += dt;
    if (this.echoSpawnTimer >= 26) {
      this.echoSpawnTimer = 0;
      if (this.activeEchoes.length < 2) {
        this.spawnDimensionEcho(16, 46);
      }
    }

    // Animate Global Aether Storm lightning bolts & Storm Shield dome
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const bolt = this.lightningBolts[i];
      bolt.life += dt;
      if (bolt.life >= bolt.maxLife) {
        this.lightningGroup.remove(bolt.group);
        this.disposeObjectTree(bolt.group);
        this.lightningBolts.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, 1 - bolt.life / bolt.maxLife);
      bolt.group.traverse((child) => {
        if (child instanceof THREE.Line || child instanceof THREE.Mesh) {
          const mat = child.material as THREE.Material & { opacity?: number };
          if (typeof mat.opacity === 'number') {
            mat.opacity = alpha;
          }
        } else if (child instanceof THREE.PointLight) {
          child.intensity = 6 * alpha;
        }
      });
    }

    if (this.stormShieldMesh) {
      const shieldActive = now < this.stormShieldExpiresAt;
      this.stormShieldMesh.visible = shieldActive;
      if (shieldActive) {
        this.stormShieldMesh.position.set(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z);
        this.stormShieldMesh.rotation.y += dt * 0.9;
        this.stormShieldMesh.rotation.x += dt * 0.35;
      }
    }

    if (this.globalStormActive && this.dimension.structures.length > 0) {
      this.stormLightningTimer += dt;
      if (this.stormLightningTimer >= 5.5) {
        this.stormLightningTimer = 0;
        const target =
          this.dimension.structures[Math.floor(Math.random() * this.dimension.structures.length)];
        if (target) {
          const blockedByShield = now < this.stormShieldExpiresAt;
          this.spawnLightningStrike(target, blockedByShield);
        }
      }
    }

    // Animate floating islands slow harmonic bobbing around their true initial altitude
    if (this.worldData) {
      const time = this.visualElapsed;
      this.worldData.floatingIslands.children.forEach((island, idx) => {
        const baseY = typeof island.userData.baseY === 'number' ? island.userData.baseY : 18;
        island.position.y = baseY + Math.sin(time * 0.8 + idx * 2) * 0.8;
      });
    }
  }

  private spawnLightningStrike(target: PlacedStructure, blockedByShield: boolean) {
    const boltGroup = new THREE.Group();
    const strikeColor = blockedByShield ? 0x38bdf8 : 0xe879f9;

    const points: THREE.Vector3[] = [];
    const segments = 8;
    const startY = target.y + 30;
    const endY = target.y + 1.1;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const y = startY + (endY - startY) * t;
      const jitter = i === 0 || i === segments ? 0 : 1.4;
      points.push(
        new THREE.Vector3(
          target.x + (Math.random() - 0.5) * jitter,
          y,
          target.z + (Math.random() - 0.5) * jitter
        )
      );
    }

    const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({
      color: strikeColor,
      transparent: true,
      opacity: 1,
    });
    const line = new THREE.Line(lineGeom, lineMat);
    boltGroup.add(line);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.5, 20),
      new THREE.MeshBasicMaterial({
        color: strikeColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(target.x, target.y + 0.15, target.z);
    boltGroup.add(ringMesh);

    const flashLight = new THREE.PointLight(strikeColor, 6, 18);
    flashLight.position.set(target.x, target.y + 2.2, target.z);
    boltGroup.add(flashLight);

    this.lightningGroup.add(boltGroup);
    this.lightningBolts.push({ group: boltGroup, life: 0, maxLife: 0.55 });

    this.spawnParticleBurst(
      new THREE.Vector3(target.x, target.y + 1.2, target.z),
      blockedByShield ? 0x38bdf8 : 0xf43f5e,
      14
    );
    if (blockedByShield) {
      sound.playWarp();
    } else {
      sound.playMiningHit('crystal');
    }

    const def = getEffectiveBuildingCatalog().find((b) => b.id === target.typeId);
    this.callbacks.onStructureLightningHit?.(
      target.id,
      def?.name || target.typeId,
      blockedByShield
    );
  }

  private tick() {
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const worldAnimDt = dt * this.timeWarpVisualFactor;

    this.updatePhysics(dt);
    this.updateCamera(dt);
    this.updateRaycasting();
    this.updateParticles(dt);
    this.updateAnimatedStructures(worldAnimDt);

    // Update remote peer & wandering traveler avatar animations (idle/move/emotes)
    this.peerControllers.forEach((entry) => {
      entry.controller.update(
        dt,
        entry.action === 'moving',
        true,
        entry.action === 'mining',
        false,
        entry.facingAngle
      );
    });
    this.simulatedTravelerControllers.forEach((entry) => {
      entry.controller.update(dt, false, true, false, false, entry.facingAngle);
    });

    this.weatherLayer.update(worldAnimDt, this.playerPos);
    this.postProcessing.update(dt);

    // Periodically broadcast position to multiplayer peers (every 200ms)
    const now = Date.now();
    if (now - this.lastBroadcastTime > 200) {
      this.lastBroadcastTime = now;
      multiverseSync.broadcastPosition(
        this.dimension.id,
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        this.playerFacingAngle,
        this.keysHeld['KeyW'] || this.keysHeld['KeyA'] || this.keysHeld['KeyS'] || this.keysHeld['KeyD']
          ? 'moving'
          : 'idle'
      );
    }

    this.postProcessing.render();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 60);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    this.clock.start();
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  // Public API methods
  public grantSpeedSurge(seconds: number) {
    this.speedBoostTimer = Math.max(this.speedBoostTimer, seconds);
    sound.playJumpPad();
    this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x10b981, 16);
  }

  public setTimeWarpVisual(mode: 'normal' | 'accelerated' | 'paused', speedMultiplier: number) {
    if (mode === 'paused') {
      this.timeWarpVisualFactor = 0;
    } else if (mode === 'accelerated') {
      this.timeWarpVisualFactor = 1 + Math.log2(Math.max(1, speedMultiplier)) * 1.1;
    } else {
      this.timeWarpVisualFactor = 1;
    }
  }

  public teleportTo(x: number, z: number) {
    const clampedDist = Math.hypot(x, z);
    let tx = x;
    let tz = z;
    if (clampedDist > 80) {
      const ratio = 80 / clampedDist;
      tx *= ratio;
      tz *= ratio;
    }
    const safeY = this.resolveSurfaceFloorY(tx, tz, 40);
    this.playerPos.set(tx, safeY + 0.35, tz);
    this.playerVel.set(0, 0, 0);
    this.hasAirJumped = false;
    sound.playWarp();
    this.spawnParticleBurst(new THREE.Vector3(tx, safeY + 1.2, tz), 0x38bdf8, 16);
  }

  public triggerEmote(emote: EmoteId) {
    this.avatar.triggerEmote(emote);
    sound.playJump();
    this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x38bdf8, 10);
    multiverseSync.broadcastEmote(this.dimension.id, emote);

    // Nearby simulated wanderers react socially when player waves or cheers
    if (emote === 'wave' || emote === 'cheer') {
      this.simulatedTravelerControllers.forEach((entry) => {
        const dist = entry.controller.group.position.distanceTo(this.playerPos);
        if (dist <= 24) {
          entry.facingAngle = Math.atan2(
            this.playerPos.x - entry.controller.group.position.x,
            this.playerPos.z - entry.controller.group.position.z
          );
          entry.controller.triggerEmote(emote === 'wave' ? 'wave' : 'cheer');
        }
      });
    }
  }

  public cycleCameraView(): CameraViewMode {
    const order: CameraViewMode[] = ['thirdPerson', 'firstPerson', 'aerialOrbit'];
    const idx = order.indexOf(this.cameraViewMode);
    this.cameraViewMode = order[(idx + 1) % order.length];
    this.callbacks.onViewModeChanged?.(this.cameraViewMode);
    return this.cameraViewMode;
  }

  public setGlobalStormActive(active: boolean) {
    if (this.globalStormActive === active) return;
    this.globalStormActive = active;
    if (active) {
      this.stormLightningTimer = 3.2; // quick initial lightning bolt preview
    }
    this.weatherLayer.setWeather(
      active ? 'aetherStorm' : this.dimension.weather,
      this.dimension.skyTheme
    );
  }

  public activateStormShield(durationMs: number) {
    this.stormShieldExpiresAt = Date.now() + durationMs;
    sound.playWarp();
    this.spawnParticleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x38bdf8, 18);
  }

  public flashRepairEffect(structures: PlacedStructure[]) {
    sound.playCraftSuccess();
    structures.slice(0, 8).forEach((st) => {
      this.spawnParticleBurst(new THREE.Vector3(st.x, st.y + 1.1, st.z), 0x10b981, 10);
    });
  }

  public executeQuickAction(
    action:
      | 'mine'
      | 'harvest'
      | 'dig'
      | 'pick'
      | 'cycleView'
      | 'upgradeStructure'
      | 'repairStructure'
      | 'dismantleStructure'
      | 'enterVoidRift'
      | 'absorbDimensionEcho'
  ) {
    if (action === 'cycleView') {
      this.cycleCameraView();
    } else if (action === 'mine') {
      this.mineHoveredNode(false);
    } else if (action === 'harvest') {
      this.mineHoveredNode(true);
    } else if (action === 'dig' && this.lastHitPoint) {
      this.digAtPoint(this.lastHitPoint, 2);
    } else if (action === 'pick') {
      const target = this.targetActionStructure || this.hoveredStructure;
      if (target) {
        this.callbacks.onQuickPickBlock?.(target.typeId);
      }
    } else if (action === 'upgradeStructure') {
      this.upgradeTargetStructure();
    } else if (action === 'repairStructure') {
      const target = this.targetActionStructure || this.hoveredStructure;
      if (target) {
        this.flashRepairEffect([target]);
        this.callbacks.onRepairStructure?.(target.id);
        this.targetActionStructure = null;
      }
    } else if (action === 'dismantleStructure') {
      this.dismantleTargetStructure();
    } else if (action === 'enterVoidRift') {
      const riftId = this.targetVoidRiftId || this.hoveredVoidRiftId;
      if (riftId) {
        this.callbacks.onInteractVoidRift?.(riftId);
      }
    } else if (action === 'absorbDimensionEcho') {
      const echoId = this.targetEchoId || this.hoveredEchoId;
      if (echoId) {
        this.absorbEchoById(echoId);
      }
    }
  }

  private upgradeTargetStructure() {
    const target = this.targetActionStructure || this.hoveredStructure;
    if (!target) return;
    const nextLevel = Math.min(5, (target.level || 1) + 1);
    if (nextLevel === (target.level || 1)) return;

    const cost: Partial<PlayerResources> = {
      celestialEssence: 4 * nextLevel,
      runicStone: 4 * nextLevel,
    };
    target.level = nextLevel;
    this.rebuildPlacedStructures();
    sound.playCraftSuccess();
    this.spawnParticleBurst(new THREE.Vector3(target.x, target.y + 1.2, target.z), 0xfbbf24, 14);
    this.callbacks.onStructureUpgraded?.(target.id, nextLevel, cost);
    this.targetActionStructure = null;
  }

  private dismantleTargetStructure() {
    const target = this.targetActionStructure || this.hoveredStructure;
    if (!target) return;

    const def = getEffectiveBuildingCatalog().find((b) => b.id === target.typeId);
    const refund: Partial<PlayerResources> = {};
    if (def?.cost) {
      for (const [res, amt] of Object.entries(def.cost)) {
        if (amt && amt > 0) {
          refund[res as keyof PlayerResources] = Math.max(1, Math.floor(amt * 0.5));
        }
      }
    }

    this.dimension.structures = this.dimension.structures.filter((s) => s.id !== target.id);
    this.rebuildPlacedStructures();
    sound.playMiningHit('stone');
    this.spawnParticleBurst(new THREE.Vector3(target.x, target.y + 0.8, target.z), 0xf87171, 10);
    this.callbacks.onStructureDismantled?.(target.id, refund);
    this.targetActionStructure = null;
    this.hoveredStructure = null;
  }

  public setActiveBlock(block: BuildingBlockDef | null) {
    this.activeBlockDef = block;
    if (block) {
      this.activeBlueprint = null;
      this.blueprintPreviewGroup.visible = false;
    }
    if (!block && this.previewMesh) {
      this.previewMesh.visible = false;
    }
  }

  public setActiveBlueprint(bp: BlueprintItem | null) {
    this.activeBlueprint = bp;
    if (bp) {
      this.activeBlockDef = null;
      if (this.previewMesh) this.previewMesh.visible = false;
    }

    while (this.blueprintPreviewGroup.children.length > 0) {
      const child = this.blueprintPreviewGroup.children[0];
      this.blueprintPreviewGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    if (!bp) {
      this.blueprintPreviewGroup.visible = false;
      return;
    }

    bp.blocks.forEach((b) => {
      const geom = new THREE.BoxGeometry(1.55, 1.05, 1.55);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      });
      const box = new THREE.Mesh(geom, mat);
      box.position.set(b.dx, b.dy + 0.525, b.dz);
      box.rotation.y = b.rotationY;
      this.blueprintPreviewGroup.add(box);
    });
  }

  public setEquippedTool(tool: CraftedTool | null) {
    this.equippedTool = tool;
    this.avatar.updateEquippedTool(tool);
  }

  public setDimension(dim: DimensionConfig) {
    const nextSig = this.getWorldSignature(dim);
    const needsWorldRegen = nextSig !== this.currentWorldSignature;

    this.dimension = dim;
    this.avatar.setRole(dim.role);
    this.updateAtmosphereColor();
    this.weatherLayer.setWeather(
      this.globalStormActive ? 'aetherStorm' : dim.weather,
      dim.skyTheme
    );
    this.postProcessing.onGravityChanged(dim.gravity);

    if (needsWorldRegen) {
      this.currentWorldSignature = nextSig;
      this.initWorld();
      const safeFloor = this.resolveSurfaceFloorY(
        this.playerPos.x,
        this.playerPos.z,
        Math.max(this.playerPos.y, 20)
      );
      this.playerPos.y = safeFloor + 0.15;
      this.playerVel.set(0, 0, 0);
    } else {
      this.rebuildPlacedStructures();
    }
  }

  public dispose() {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    }
    if (this.skyTexture) {
      this.skyTexture.dispose();
      this.skyTexture = null;
    }
    while (this.lightningGroup.children.length > 0) {
      const child = this.lightningGroup.children[0];
      this.lightningGroup.remove(child);
      this.disposeObjectTree(child);
    }
    this.lightningBolts = [];
    if (this.stormShieldMesh) {
      this.stormShieldMesh.geometry.dispose();
      (this.stormShieldMesh.material as THREE.Material).dispose();
      this.stormShieldMesh = null;
    }
    this.clearVoidRifts();
    this.clearDimensionEchoes();
    this.weatherLayer.dispose();
    this.postProcessing.dispose();
    this.renderer.dispose();
    if (this.container && this.renderer.domElement) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
