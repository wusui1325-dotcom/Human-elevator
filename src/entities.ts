import * as THREE from 'three';
import type { ActiveEntitySpec, HumanVariant, MimicVariant, MonsterVariant } from './types';
import type { SpriteLibrary } from './sprites';

export interface SpawnedEntity {
  spec: ActiveEntitySpec;
  root: THREE.Group;
  spritePivot: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  planeW: number;
  planeH: number;
  baseColorHex: number;
  revealApplied: boolean;
  revealFlashTimer: number;
  revealFreezeTimer: number;
  hasCountedSaved: boolean;
  hasBreached: boolean;
  active: boolean;
  elapsed: number;
  footstepAccum: number;
  doorL2Triggered: boolean;
  doorR2Triggered: boolean;
  doorL2Exited: boolean;
  doorR2Exited: boolean;
  hatchTriggered: boolean;
  hatchLanded: boolean;
  activeLaneX: number;
  revealBaseZ: number;
  isShadowStutter?: boolean;
  stutterTimer: number;
  zoneTint: THREE.Color;
  frozenTilt: number;
  listenerTriggered: boolean;
}

const ASPECT = 192 / 256; // 0.75
const FOOT_PAD_FRAC = 4 / 256;

function getSpriteHeight(spec: ActiveEntitySpec): number {
  if (spec.category === 'monster') {
    const v = spec.variant as MonsterVariant;
    if (v === 'door_peeker') return 2.52; // Towering close-up face & claws filling the door frame!
    if (v === 'tall_shadow' || v === 'chaser_brute' || v === 'pyramid_cage' || v === 'plague_butcher') return 2.42;
    if (v === 'bell_wraith') return 2.24;
    if (v === 'door_breach') return 2.18;
    if (v === 'split_twitch') return 2.14;
    if (v === 'giant_eye') return 2.08;
    if (v === 'red_floater') return 2.05;
    if (v === 'mannequin_head' || v === 'tv_static') return 2.08;
    if (v === 'ceiling_drop') return 2.06;
    if (v === 'quad_sprint' || v === 'skin_crawler') return 1.98;
    return 2.02;
  }
  return 1.98;
}

export function spawnEntity(spec: ActiveEntitySpec, sprites: SpriteLibrary): SpawnedEntity {
  const root = new THREE.Group();
  root.position.set(spec.laneX, 0, spec.startZ);

  let tex: THREE.Texture;
  if (spec.category === 'human') {
    tex = sprites.humans[spec.variant as HumanVariant];
  } else if (spec.category === 'mimic') {
    const disguise = spec.disguiseAs ?? 'salaryman';
    tex = sprites.humans[disguise];
  } else {
    tex = sprites.monsters[spec.variant as MonsterVariant];
  }

  const planeH = getSpriteHeight(spec);
  const planeW = spec.variant === 'door_peeker' ? planeH * 0.88 : planeH * ASPECT;

  const spritePivot = new THREE.Group();
  root.add(spritePivot);

  const spriteMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    fog: spec.variant !== 'door_peeker',
  });

  const spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), spriteMat);
  spriteMesh.position.y =
    spec.variant === 'door_peeker' ? 1.16 : planeH * (0.5 - FOOT_PAD_FRAC);
  spritePivot.add(spriteMesh);

  const shadowScale =
    spec.variant === 'split_twitch'
      ? 1.55
      : spec.variant === 'quad_sprint' || spec.variant === 'skin_crawler'
        ? 1.38
        : 0.92;
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88 * shadowScale, 0.48 * shadowScale),
    new THREE.MeshBasicMaterial({
      map: sprites.shadowDisc,
      transparent: true,
      depthWrite: false,
      opacity: spec.variant === 'red_floater' || spec.variant === 'bell_wraith' ? 0.36 : 0.72,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  shadowMesh.visible = spec.variant !== 'door_peeker' && !spec.noShadow && !spec.upsideDown;
  root.add(shadowMesh);

  if (spec.origin === 'door_l2') {
    root.visible = false;
    root.position.set(-1.55, 0, -6.25);
  } else if (spec.origin === 'door_r2') {
    root.visible = false;
    root.position.set(1.55, 0, -6.25);
  } else if (spec.origin === 'ceiling') {
    root.visible = false;
    root.position.set(0, 2.55, -5.2);
  } else if (spec.origin === 'door_crack') {
    root.visible = true;
    root.position.set(0, 0, spec.startZ);
  }
  if (spec.upsideDown) {
    spriteMesh.scale.y = -1;
    root.position.y = 2.74;
    spriteMesh.position.y = -planeH * 0.48;
  }
  if (spec.hiddenUntilBlackout) {
    root.visible = false;
  }

  return {
    spec,
    root,
    spritePivot,
    spriteMesh,
    spriteMat,
    shadowMesh,
    planeW,
    planeH,
    baseColorHex: spec.category === 'human' ? 0xf6f6f0 : 0xffffff,
    revealApplied: spec.category === 'monster',
    revealFlashTimer: 0,
    revealFreezeTimer: 0,
    hasCountedSaved: false,
    hasBreached: false,
    active: true,
    elapsed: 0,
    footstepAccum: 0,
    doorL2Triggered: false,
    doorR2Triggered: false,
    doorL2Exited: spec.origin !== 'door_l2',
    doorR2Exited: spec.origin !== 'door_r2',
    hatchTriggered: false,
    hatchLanded: spec.origin !== 'ceiling',
    activeLaneX: spec.origin === 'door_l2' || spec.origin === 'door_r2' ? 0 : spec.laneX,
    revealBaseZ: spec.revealZ,
    isShadowStutter:
      spec.variant === 'split_twitch' ||
      spec.variant === 'mannequin_head' ||
      spec.variant === 'tv_static',
    stutterTimer: 0,
    zoneTint: new THREE.Color(1, 1, 1),
    frozenTilt: (Math.random() - 0.5) * 0.24,
    listenerTriggered: false,
  };
}

export function applyEntityZoneTint(ent: SpawnedEntity, zone: 0 | 1 | 2 | 3): void {
  if (ent.spec.variant === 'door_peeker') {
    ent.zoneTint.setRGB(0.95, 0.88, 0.88);
  } else if (zone === 0) ent.zoneTint.setRGB(0.95, 0.98, 0.96);
  else if (zone === 1) ent.zoneTint.setRGB(1.0, 0.93, 0.84);
  else if (zone === 2) ent.zoneTint.setRGB(1.0, 0.78, 0.74);
  else ent.zoneTint.setRGB(1.0, 0.64, 0.6);

  if (ent.revealFlashTimer <= 0) {
    ent.spriteMat.color.copy(ent.zoneTint);
  }
}

export function applyMimicReveal(ent: SpawnedEntity, sprites: SpriteLibrary): void {
  if (ent.revealApplied || ent.spec.category !== 'mimic') return;
  ent.revealApplied = true;
  const v = ent.spec.variant as MimicVariant;
  const horrorTex = sprites.mimics[v];

  ent.spriteMat.map = horrorTex;
  // Subtle eerie dim-crimson jolt (less arcade neon flash, more jarring realistic gore snap!)
  ent.spriteMat.color.setRGB(0.92, 0.58, 0.56);
  ent.spriteMat.needsUpdate = true;
  ent.revealFlashTimer = 0.22;
  // Deceptive actors briefly freeze in grotesque pose before lunging fast!
  ent.revealFreezeTimer = ent.spec.isActor ? 0.16 : 0.08;
  ent.spritePivot.scale.set(1.13, 1.1, 1);
}

export function animateEntity(ent: SpawnedEntity, dt: number): void {
  const s = ent.spec;
  const t = ent.elapsed;

  ent.spritePivot.rotation.y = 0;

  if (ent.revealFlashTimer > 0) {
    ent.revealFlashTimer = Math.max(0, ent.revealFlashTimer - dt);
    const k = ent.revealFlashTimer / 0.22;
    ent.spritePivot.scale.set(1.0 + k * 0.13, 1.0 + k * 0.1, 1);
    if (ent.revealFlashTimer === 0) {
      ent.spriteMat.color.copy(ent.zoneTint);
      ent.spritePivot.scale.set(1, 1, 1);
    }
  }

  // Acoustic listener: eerily still predatory sway right outside the door until provoked!
  if (s.isListener && !ent.listenerTriggered) {
    ent.spritePivot.position.y = Math.sin(t * 1.9) * 0.04;
    ent.spritePivot.position.x = Math.sin(t * 0.9) * 0.05;
    ent.spritePivot.rotation.z = Math.sin(t * 1.3) * 0.14;
    return;
  }

  // Weeping-Angel strobe stalker: dead-frozen statue while lights are ON (with tiny uncanny micro-tremor)
  if (s.isStrobeStalker) {
    ent.spritePivot.rotation.z = ent.frozenTilt + (Math.random() > 0.96 ? (Math.random() - 0.5) * 0.06 : 0);
    ent.spritePivot.position.y = 0;
    ent.spritePivot.position.x = 0;
    return;
  }

  // Upside-down ceiling crawler skittering frantically across the corridor ceiling!
  if (s.upsideDown) {
    ent.spritePivot.position.x = Math.sin(t * 24) * 0.14;
    ent.spritePivot.position.y = Math.abs(Math.sin(t * 18)) * 0.05;
    ent.spritePivot.rotation.z = Math.sin(t * 22) * 0.16;
    return;
  }

  // 0-frame door-gap peeker shaking frantically right inside the steel frame!
  if (s.variant === 'door_peeker') {
    ent.spritePivot.position.x = (Math.random() - 0.5) * 0.09;
    ent.spritePivot.position.y = (Math.random() - 0.5) * 0.06;
    ent.spritePivot.rotation.z = Math.sin(t * 28) * 0.07;
    return;
  }

  // Hovering red bridal floater & bell wraith
  if (s.variant === 'red_floater' || s.variant === 'bell_wraith') {
    ent.spritePivot.position.y = 0.22 + Math.sin(t * 2.9) * 0.09;
    ent.spritePivot.rotation.z = Math.sin(t * 1.7) * 0.06;
    return;
  }

  if (s.variant === 'giant_eye') {
    ent.spritePivot.position.y = Math.sin(t * 4.8) * 0.09;
    ent.spritePivot.rotation.z = Math.sin(t * 3.1) * 0.08;
    return;
  }

  if (ent.isShadowStutter) {
    ent.stutterTimer += dt;
    const interval = s.variant === 'tv_static' ? 0.06 : 0.095;
    if (ent.stutterTimer > interval) {
      ent.stutterTimer = 0;
      const jitterX = s.variant === 'tv_static' ? 0.16 : 0.44;
      // Never overwrite root.position.x while still stepping out of Door L2 or Door R2!
      if (ent.doorL2Exited && ent.doorR2Exited) {
        ent.root.position.x = ent.activeLaneX + (Math.random() - 0.5) * jitterX;
      }
      ent.spritePivot.rotation.z = (Math.random() - 0.5) * (s.variant === 'split_twitch' ? 0.24 : 0.12);
      if (ent.revealFlashTimer <= 0) {
        ent.spritePivot.scale.set(1.0 + (Math.random() - 0.5) * 0.06, 1.0 + (Math.random() - 0.5) * 0.06, 1);
      }
    }
    return;
  }

  const freq = s.running || (s.category === 'mimic' && ent.revealApplied) ? 11.4 : s.variant === 'elderly' || s.variant === 'fake_elderly' ? 4.4 : 6.6;
  const phase = t * freq;
  const bobAmp = s.running ? 0.075 : s.variant === 'elderly' ? 0.025 : 0.042;
  const swayAmp = s.running ? 0.048 : s.variant === 'elderly' ? 0.028 : 0.03;

  ent.spritePivot.position.y = Math.abs(Math.sin(phase)) * bobAmp;
  ent.spritePivot.rotation.z = Math.sin(phase * 0.5) * swayAmp;

  // Tiny subtle uncanny clue for deceptive actors even BEFORE reveal (occasional micro-head-twitch!)
  if (s.category === 'mimic' && !ent.revealApplied && s.isActor) {
    if (Math.sin(t * 17.3) > 0.96) {
      ent.spritePivot.rotation.z += 0.09;
    }
  }

  if (s.category === 'mimic' && ent.revealApplied) {
    const snap = Math.sin(t * 29) > 0.72 ? (Math.sin(t * 67) > 0 ? 0.15 : -0.15) : 0;
    const baseTilt = s.variant === 'neck_snap' ? 0.12 : s.variant === 'spider_head' ? 0.18 : 0;
    ent.spritePivot.rotation.z += baseTilt + snap;
    ent.spritePivot.position.x = Math.sin(t * 37) > 0.84 ? (Math.random() - 0.5) * 0.09 : 0;
    if (ent.revealFlashTimer <= 0) {
      const stretch = 1.0 + Math.abs(Math.sin(phase)) * 0.04;
      ent.spritePivot.scale.set(1.0 / Math.sqrt(stretch), stretch, 1);
    }
  } else if (ent.revealFlashTimer <= 0) {
    const bobSq = Math.abs(Math.sin(phase));
    const sy = 1.0 + bobSq * (s.running ? 0.045 : 0.018);
    const sx = 1.0 - bobSq * (s.running ? 0.028 : 0.01);
    ent.spritePivot.scale.set(sx, sy, 1);
  }
}

export function snapStrobePose(ent: SpawnedEntity): void {
  ent.frozenTilt = (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.2);
  ent.root.position.x = (Math.random() - 0.5) * 0.95;
  const s = 0.97 + Math.random() * 0.1;
  ent.spritePivot.scale.set(s, 1.0 + Math.random() * 0.06, 1);
}
