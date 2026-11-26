import * as THREE from 'three';
import { CraftedTool, EmoteId, PlayerRole } from '../types/game';
import { EMOTE_CATALOG } from './emotes';

export interface AvatarController {
  group: THREE.Group;
  update: (
    dt: number,
    isMoving: boolean,
    isGrounded: boolean,
    isMining: boolean,
    isGliding: boolean,
    facingAngle: number
  ) => void;
  setRole: (role: PlayerRole) => void;
  updateEquippedTool: (tool: CraftedTool | null) => void;
  triggerMiningSwing: () => void;
  triggerEmote: (emote: EmoteId) => void;
  getActiveEmote: () => EmoteId | null;
}

export function createPlayerAvatar(initialRole: PlayerRole = 'traveler'): AvatarController {
  const group = new THREE.Group();
  group.name = 'PlayerAvatar';

  // Materials with varied roughness and metalness
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.35,
    metalness: 0.6,
    flatShading: true,
  });

  const undersuitMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
    metalness: 0.1,
    flatShading: true,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    metalness: 0.9,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.85,
    flatShading: true,
  });

  // 1. Pelvis / Hips (Root pivot at bottom-center: Y=0)
  const hips = new THREE.Group();
  hips.position.set(0, 0.9, 0);
  group.add(hips);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.38), undersuitMat);
  hips.add(hipMesh);

  // 2. Torso (Armored chestplate)
  const torso = new THREE.Group();
  torso.position.set(0, 0.15, 0);
  hips.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.42), armorMat);
  chestMesh.position.set(0, 0.32, 0);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Core chest reactor / celestial rune
  const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), visorMat);
  chestRune.position.set(0, 0.38, 0.23);
  torso.add(chestRune);

  // Backpack / Jetpack Thrusters
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 0.35, -0.26);
  torso.add(jetpack);

  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.18), undersuitMat);
  packBody.castShadow = true;
  jetpack.add(packBody);

  const nozzleGeom = new THREE.CylinderGeometry(0.08, 0.12, 0.22, 6);
  nozzleGeom.translate(0, -0.2, 0);
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.7,
  });

  const nozzleL = new THREE.Mesh(nozzleGeom, nozzleMat);
  nozzleL.position.set(-0.16, 0, 0);
  jetpack.add(nozzleL);

  const nozzleR = new THREE.Mesh(nozzleGeom, nozzleMat);
  nozzleR.position.set(0.16, 0, 0);
  jetpack.add(nozzleR);

  // Flowing Celestial Cape
  const capeGeom = new THREE.PlaneGeometry(0.6, 1.1, 3, 5);
  capeGeom.translate(0, -0.55, 0);
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    roughness: 0.7,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const cape = new THREE.Mesh(capeGeom, capeMat);
  cape.position.set(0, 0.58, -0.22);
  cape.rotation.x = 0.15;
  torso.add(cape);

  // 3. Head & Helmet / Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  torso.add(headGroup);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.45), armorMat);
  helmet.castShadow = true;
  headGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.15), visorMat);
  visor.position.set(0, 0.02, 0.2);
  headGroup.add(visor);

  // God Mode Halo (Visible in God role)
  const haloGeom = new THREE.TorusGeometry(0.38, 0.04, 6, 16);
  haloGeom.rotateX(Math.PI / 2);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.0,
    roughness: 0.1,
  });
  const halo = new THREE.Mesh(haloGeom, haloMat);
  halo.position.set(0, 0.45, 0);
  halo.visible = initialRole === 'god';
  headGroup.add(halo);

  // 4. Arms
  const shoulderGeom = new THREE.BoxGeometry(0.24, 0.22, 0.26);

  // Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 0.52, 0);
  torso.add(leftArm);

  const leftShoulder = new THREE.Mesh(shoulderGeom, goldTrimMat);
  leftArm.add(leftShoulder);

  const leftLimb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), undersuitMat);
  leftLimb.position.set(0, -0.3, 0);
  leftLimb.castShadow = true;
  leftArm.add(leftLimb);

  // Right Arm (Weapon / Tool holding arm)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 0.52, 0);
  torso.add(rightArm);

  const rightShoulder = new THREE.Mesh(shoulderGeom, goldTrimMat);
  rightArm.add(rightShoulder);

  const rightLimb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), undersuitMat);
  rightLimb.position.set(0, -0.3, 0);
  rightLimb.castShadow = true;
  rightArm.add(rightLimb);

  // Tool Mount on Right Hand
  const toolMount = new THREE.Group();
  toolMount.position.set(0, -0.5, 0.15);
  rightArm.add(toolMount);

  // 5. Legs
  // Left Leg
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0, 0);
  hips.add(leftLeg);

  const leftThigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), armorMat);
  leftThigh.position.set(0, -0.42, 0);
  leftThigh.castShadow = true;
  leftLeg.add(leftThigh);

  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.32), goldTrimMat);
  leftBoot.position.set(0, -0.78, 0.04);
  leftBoot.castShadow = true;
  leftLeg.add(leftBoot);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0, 0);
  hips.add(rightLeg);

  const rightThigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), armorMat);
  rightThigh.position.set(0, -0.42, 0);
  rightThigh.castShadow = true;
  rightLeg.add(rightThigh);

  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.32), goldTrimMat);
  rightBoot.position.set(0, -0.78, 0.04);
  rightBoot.castShadow = true;
  rightLeg.add(rightBoot);

  // Build Procedural 3D Tool Model in Hand
  const buildToolModel = (tool: CraftedTool | null) => {
    // Clear previous tool
    while (toolMount.children.length > 0) {
      const child = toolMount.children[0];
      toolMount.remove(child);
    }

    const toolGroup = new THREE.Group();

    // Handle
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.6,
      metalness: 0.2,
      flatShading: true,
    });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), handleMat);
    handle.position.set(0, 0.3, 0);
    handle.rotation.x = Math.PI / 4;
    toolGroup.add(handle);

    // Head / Pickaxe or Blade
    const headMat = new THREE.MeshStandardMaterial({
      color: tool ? (tool.element === 'pyro' ? 0xf97316 : tool.element === 'void' ? 0xa855f7 : 0x06b6d4) : 0x38bdf8,
      emissive: tool ? (tool.element === 'pyro' ? 0xc2410c : tool.element === 'void' ? 0x7e22ce : 0x0284c7) : 0x0284c7,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.2,
      flatShading: true,
    });

    const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.65), headMat);
    pickHead.position.set(0, 0.65, 0.35);
    pickHead.rotation.x = Math.PI / 4;
    toolGroup.add(pickHead);

    // Glowing core crystal tip
    const tipCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), headMat);
    tipCore.position.set(0, 0.7, 0.6);
    toolGroup.add(tipCore);

    toolMount.add(toolGroup);
  };

  buildToolModel(null);

  // Animation states
  let animTime = 0;
  let miningSwingProgress = 0;
  let isMiningActive = false;
  let activeEmote: EmoteId | null = null;
  let emoteElapsed = 0;
  let emoteDuration = 2.5;

  const triggerMiningSwing = () => {
    isMiningActive = true;
    miningSwingProgress = 0;
    activeEmote = null;
  };

  const triggerEmote = (emote: EmoteId) => {
    const def = EMOTE_CATALOG.find((e) => e.id === emote);
    activeEmote = emote;
    emoteElapsed = 0;
    emoteDuration = def?.duration || 2.6;
  };

  const getActiveEmote = () => activeEmote;

  const update = (
    dt: number,
    isMoving: boolean,
    isGrounded: boolean,
    isMining: boolean,
    isGliding: boolean,
    facingAngle: number
  ) => {
    animTime += dt;
    group.rotation.y = facingAngle;

    if (isMining && !isMiningActive) {
      triggerMiningSwing();
    }

    // Cape flutter
    const capeAngle = isMoving ? 0.45 + Math.sin(animTime * 14) * 0.15 : 0.15 + Math.sin(animTime * 2) * 0.05;
    cape.rotation.x = isGliding ? 0.7 : capeAngle;

    if (isGliding) {
      // Gliding / Flying Pose (God flight)
      torso.rotation.x = 0.5;
      leftArm.rotation.set(0.2, 0, -0.6);
      rightArm.rotation.set(0.2, 0, 0.6);
      leftLeg.rotation.set(0.3, 0, -0.1);
      rightLeg.rotation.set(0.4, 0, 0.1);
      hips.position.y = 0.9 + Math.sin(animTime * 3) * 0.05;
      return;
    }

    if (!isGrounded) {
      // In Air / Jumping Pose
      torso.rotation.x = -0.1;
      leftLeg.rotation.set(-0.35, 0, -0.1);
      rightLeg.rotation.set(0.4, 0, 0.1);
      leftArm.rotation.set(-0.4, 0, -0.3);
      if (!isMiningActive) {
        rightArm.rotation.set(-0.4, 0, 0.3);
      }
      return;
    }

    // Reset baseline rig offsets before applying active pose
    hips.position.y = 0.9;
    headGroup.rotation.set(0, 0, 0);

    // Cancel active emote immediately if player starts moving, jumps, or glides
    if (activeEmote && (isMoving || isGliding || !isGrounded)) {
      activeEmote = null;
    }

    // Active 3D Emote Animation Pose
    if (activeEmote) {
      emoteElapsed += dt;
      if (emoteElapsed >= emoteDuration) {
        activeEmote = null;
      } else {
        const t = emoteElapsed;
        leftLeg.rotation.set(0, 0, 0);
        rightLeg.rotation.set(0, 0, 0);
        torso.position.y = 0.15;
        torso.rotation.set(0, 0, 0);

        if (activeEmote === 'wave') {
          leftArm.rotation.set(-0.3, 0, -2.35 + Math.sin(t * 9.5) * 0.42);
          rightArm.rotation.set(0, 0, 0.08);
          torso.rotation.z = 0.06;
          headGroup.rotation.z = Math.sin(t * 4.75) * 0.1;
        } else if (activeEmote === 'dance') {
          hips.position.y = 0.9 + Math.abs(Math.sin(t * 7.5)) * 0.18;
          torso.rotation.y = Math.sin(t * 3.75) * 0.42;
          torso.rotation.z = Math.sin(t * 3.75) * 0.14;
          leftArm.rotation.set(Math.sin(t * 7.5) * 0.9, 0, -0.55 - Math.abs(Math.cos(t * 3.75)) * 0.7);
          rightArm.rotation.set(-Math.sin(t * 7.5) * 0.9, 0, 0.55 + Math.abs(Math.sin(t * 3.75)) * 0.7);
          leftLeg.rotation.x = Math.sin(t * 7.5) * 0.32;
          rightLeg.rotation.x = -Math.sin(t * 7.5) * 0.32;
          headGroup.rotation.y = -Math.sin(t * 3.75) * 0.2;
        } else if (activeEmote === 'point') {
          torso.rotation.y = -0.25;
          headGroup.rotation.y = 0.25;
          rightArm.rotation.set(-Math.PI * 0.48, 0, 0.08);
          leftArm.rotation.set(0.15, 0, -0.15);
        } else if (activeEmote === 'cheer') {
          hips.position.y = 0.9 + Math.abs(Math.sin(t * 7)) * 0.22;
          leftArm.rotation.set(-0.2, 0, -2.65 + Math.sin(t * 10) * 0.2);
          rightArm.rotation.set(-0.2, 0, 2.65 - Math.sin(t * 10) * 0.2);
          headGroup.rotation.x = -0.15;
        } else if (activeEmote === 'meditate') {
          hips.position.y = 1.28 + Math.sin(t * 2.5) * 0.14;
          torso.rotation.y = Math.sin(t * 1.2) * 0.08;
          leftLeg.rotation.set(-0.85, 0.4, -0.3);
          rightLeg.rotation.set(-0.85, -0.4, 0.3);
          leftArm.rotation.set(-0.55, 0.45, -0.28);
          rightArm.rotation.set(-0.55, -0.45, 0.28);
          headGroup.rotation.x = 0.1;
        } else if (activeEmote === 'salute') {
          rightArm.rotation.set(-2.05, -0.45, 0.35);
          leftArm.rotation.set(0, 0, -0.05);
          torso.rotation.x = -0.04;
          headGroup.rotation.x = -0.04;
        }
        return;
      }
    }

    // Walking / Running animation
    if (isMoving) {
      const walkSpeed = 12;
      const legAngle = Math.sin(animTime * walkSpeed) * 0.65;

      leftLeg.rotation.x = legAngle;
      rightLeg.rotation.x = -legAngle;

      leftArm.rotation.x = -legAngle * 0.8;
      leftArm.rotation.z = -0.05;
      if (!isMiningActive) {
        rightArm.rotation.x = legAngle * 0.8;
        rightArm.rotation.z = 0.05;
      }

      torso.position.y = 0.15 + Math.abs(Math.sin(animTime * walkSpeed)) * 0.06;
      torso.rotation.set(0, Math.sin(animTime * walkSpeed) * 0.1, 0);
    } else {
      // Idle breathing
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);
      leftArm.rotation.set(0, 0, -0.05);

      torso.position.y = 0.15 + Math.sin(animTime * 2.5) * 0.02;
      torso.rotation.set(0, 0, 0);

      if (!isMiningActive) {
        rightArm.rotation.set(0, 0, 0.05);
      }
    }

    // Mining swing action interpolation
    if (isMiningActive) {
      miningSwingProgress += dt * 6; // quick crisp swing
      if (miningSwingProgress < 0.4) {
        // Windup
        const t = miningSwingProgress / 0.4;
        rightArm.rotation.x = -Math.PI * 0.7 * t;
      } else if (miningSwingProgress < 0.8) {
        // Slam down
        const t = (miningSwingProgress - 0.4) / 0.4;
        rightArm.rotation.x = -Math.PI * 0.7 + (Math.PI * 0.7 + 0.5) * t;
      } else {
        // Reset
        isMiningActive = false;
        miningSwingProgress = 0;
      }
    }
  };

  const setRole = (role: PlayerRole) => {
    halo.visible = role === 'god';
    if (role === 'god') {
      armorMat.color.setHex(0xf59e0b);
      goldTrimMat.color.setHex(0xfef08a);
    } else if (role === 'architect') {
      armorMat.color.setHex(0x10b981);
      goldTrimMat.color.setHex(0xa7f3d0);
    } else {
      armorMat.color.setHex(0x3b82f6);
      goldTrimMat.color.setHex(0xf59e0b);
    }
  };

  const updateEquippedTool = (tool: CraftedTool | null) => {
    buildToolModel(tool);
  };

  return {
    group,
    update,
    setRole,
    updateEquippedTool,
    triggerMiningSwing,
    triggerEmote,
    getActiveEmote,
  };
}
