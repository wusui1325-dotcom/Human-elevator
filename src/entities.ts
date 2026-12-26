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
  hasCountedSaved: boolean;
  hasBreached: boolean;
  active: boolean;
  elapsed: number;
  footstepAccum: number;
  doorL2Triggered: boolean;
  doorR2Triggered: boolean;
  hatchTriggered: boolean;
  revealBaseZ: number;
  isShadowStutter?: boolean;
  stutterTimer: number;
  zoneTint: THREE.Color;
}

const ASPECT = 192 / 256; // 0.75
const FOOT_PAD_FRAC = 4 / 256; // bottom 4px transparent margin below feet

function getSpriteHeight(spec: ActiveEntitySpec): number {
  if (spec.category === 'monster') {
    const v = spec.variant as MonsterVariant;
    if (v === 'tall_shadow' || v === 'chaser_brute' || v === 'pyramid_cage') return 2.42;
    if (v === 'door_breach') return 2.18;
    if (v === 'split_twitch') return 2.14;
    if (v === 'giant_eye') return 2.08;
    if (v === 'red_floater') return 2.05;
    if (v === 'mannequin_head' || v === 'tv_static') return 2.08;
    if (v === 'ceiling_drop') return 2.06;
    if (v === 'quad_sprint') return 1.98;
    return 2.02;
  }
  // Humans & disguised mimics share exact 1:1 silhouette scale!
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
  const planeW = planeH * ASPECT;

  const spritePivot = new THREE.Group();
  root.add(spritePivot);

  // Classic Doom / Blood / Imscared 2.5D transparent pixel-art cutout billboard!
  // MeshBasicMaterial keeps crisp pixel colors readable even in dark corridors, with fog blending into depth.
  const spriteMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    fog: true,
  });

  const spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), spriteMat);
  // Seat feet flush on floor y=0 accounting for 4px bottom canvas margin
  spriteMesh.position.y = planeH * (0.5 - FOOT_PAD_FRAC);
  spritePivot.add(spriteMesh);

  // Soft grounded contact shadow disc so the cutout feels physically planted in the 3D corridor
  const shadowScale = spec.variant === 'split_twitch' ? 1.55 : spec.variant === 'quad_sprint' ? 1.35 : 0.92;
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88 * shadowScale, 0.48 * shadowScale),
    new THREE.MeshBasicMaterial({
      map: sprites.shadowDisc,
      transparent: true,
      depthWrite: false,
      opacity: spec.variant === 'red_floater' ? 0.42 : 0.72,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Initial special spawn positions
  if (spec.origin === 'door_l2') {
    root.visible = false;
    root.position.set(-1.55, 0, -6.25);
  } else if (spec.origin === 'door_r2') {
    root.visible = false;
    root.position.set(1.55, 0, -6.25);
  } else if (spec.origin === 'ceiling') {
    root.visible = false;
    root.position.set(0, 2.55, -5.2);
  }

  // Slight natural dimming for horror silhouettes in shadow vs clear bright humans
  const baseColorHex = spec.category === 'human' ? 0xf6f6f0 : 0xffffff;

  return {
    spec,
    root,
    spritePivot,
    spriteMesh,
    spriteMat,
    shadowMesh,
    planeW,
    planeH,
    baseColorHex,
    revealApplied: spec.category === 'monster',
    revealFlashTimer: 0,
    hasCountedSaved: false,
    hasBreached: false,
    active: true,
    elapsed: 0,
    footstepAccum: 0,
    doorL2Triggered: false,
    doorR2Triggered: false,
    hatchTriggered: false,
    revealBaseZ: spec.revealZ,
    isShadowStutter: spec.variant === 'split_twitch' || spec.variant === 'mannequin_head' || spec.variant === 'tv_static',
    stutterTimer: 0,
    zoneTint: new THREE.Color(1, 1, 1),
  };
}

export function applyEntityZoneTint(ent: SpawnedEntity, zone: 0 | 1 | 2 | 3): void {
  // Subtle ambient color tinting so sprites sit harmoniously inside the PS1 corridor lighting
  if (zone === 0) ent.zoneTint.setRGB(0.95, 0.98, 0.96);
  else if (zone === 1) ent.zoneTint.setRGB(1.0, 0.93, 0.84);
  else if (zone === 2) ent.zoneTint.setRGB(1.0, 0.78, 0.74);
  else ent.zoneTint.setRGB(1.0, 0.64, 0.60);

  if (ent.revealFlashTimer <= 0) {
    ent.spriteMat.color.copy(ent.zoneTint);
  }
}

export function applyMimicReveal(ent: SpawnedEntity, sprites: SpriteLibrary): void {
  if (ent.revealApplied || ent.spec.category !== 'mimic') return;
  ent.revealApplied = true;
  const v = ent.spec.variant as MimicVariant;
  const horrorTex = sprites.mimics[v];

  // Instant hard-swap from clean human pixel sprite to blood-soaked nightmare sprite!
  ent.spriteMat.map = horrorTex;
  ent.spriteMat.color.setRGB(1.0, 0.35, 0.32); // sharp shock flash!
  ent.spriteMat.needsUpdate = true;
  ent.revealFlashTimer = 0.28;

  // Violent scale jolt on transformation
  ent.spritePivot.scale.set(1.16, 1.12, 1);
}

export function animateEntity(ent: SpawnedEntity, dt: number): void {
  const s = ent.spec;
  const t = ent.elapsed;

  // Keep pixel billboard upright facing the elevator camera (+Z) at all times
  ent.spritePivot.rotation.y = 0;

  // Decay reveal flash & scale pop
  if (ent.revealFlashTimer > 0) {
    ent.revealFlashTimer = Math.max(0, ent.revealFlashTimer - dt);
    const k = ent.revealFlashTimer / 0.28;
    const scX = 1.0 + k * 0.16;
    const scY = 1.0 + k * 0.12;
    ent.spritePivot.scale.set(scX, scY, 1);
    if (ent.revealFlashTimer === 0) {
      ent.spriteMat.color.copy(ent.zoneTint);
      ent.spritePivot.scale.set(1, 1, 1);
    } else {
      // Strobe white/red during the instant of unmasking
      const pulse = Math.sin(t * 95) > 0 ? 1.0 : 0.45;
      ent.spriteMat.color.setRGB(1.0, pulse, pulse * 0.85);
    }
  }

  // Hovering red bridal floater
  if (s.variant === 'red_floater') {
    ent.spritePivot.position.y = 0.24 + Math.sin(t * 2.8) * 0.09;
    ent.spritePivot.rotation.z = Math.sin(t * 1.6) * 0.06;
    return;
  }

  // Giant floating bloodshot eyeball
  if (s.variant === 'giant_eye') {
    ent.spritePivot.position.y = Math.sin(t * 4.8) * 0.09;
    ent.spritePivot.rotation.z = Math.sin(t * 3.1) * 0.08;
    return;
  }

  // Erratic frame-skip teleport jitter for creepy mannequin / split-twin / TV static monsters!
  if (ent.isShadowStutter) {
    ent.stutterTimer += dt;
    const interval = s.variant === 'tv_static' ? 0.065 : 0.095;
    if (ent.stutterTimer > interval) {
      ent.stutterTimer = 0;
      const jitterX = s.variant === 'tv_static' ? 0.16 : 0.46;
      ent.root.position.x = s.laneX + (Math.random() - 0.5) * jitterX;
      ent.spritePivot.rotation.z = (Math.random() - 0.5) * (s.variant === 'split_twitch' ? 0.24 : 0.12);
      const sx = s.variant === 'tv_static' ? 1.0 + (Math.random() - 0.5) * 0.08 : 1.0;
      if (ent.revealFlashTimer <= 0) {
        ent.spritePivot.scale.set(sx, 1.0 + (Math.random() - 0.5) * 0.06, 1);
      }
    }
    return;
  }

  // Classic 2.5D retro FPS/horror rhythmic sprite bob, tilt sway & slight squash-stretch!
  const freq = s.running ? 11.4 : s.variant === 'elderly' ? 4.4 : 6.6;
  const phase = t * freq;
  const bobAmp = s.running ? 0.075 : s.variant === 'elderly' ? 0.025 : 0.042;
  const swayAmp = s.running ? 0.048 : s.variant === 'elderly' ? 0.028 : 0.03;

  ent.spritePivot.position.y = Math.abs(Math.sin(phase)) * bobAmp;
  ent.spritePivot.rotation.z = Math.sin(phase * 0.5) * swayAmp;

  // Revealed mimics & frantic monsters twitch erratically as they close in!
  if (s.category === 'mimic' && ent.revealApplied) {
    const snap = Math.sin(t * 29) > 0.72 ? (Math.sin(t * 67) > 0 ? 0.16 : -0.16) : 0;
    const baseTilt = s.variant === 'neck_snap' ? 0.12 : s.variant === 'spider_head' ? 0.18 : 0;
    ent.spritePivot.rotation.z += baseTilt + snap;
    if (Math.sin(t * 37) > 0.85) {
      ent.spritePivot.position.x = (Math.random() - 0.5) * 0.08;
    } else {
      ent.spritePivot.position.x = 0;
    }
    if (ent.revealFlashTimer <= 0) {
      const stretch = 1.0 + Math.abs(Math.sin(phase)) * 0.04;
      ent.spritePivot.scale.set(1.0 / Math.sqrt(stretch), stretch, 1);
    }
  } else if (ent.revealFlashTimer <= 0) {
    // Subtle squash-stretch bounce for living humans & normal monsters
    const bobSq = Math.abs(Math.sin(phase));
    const sy = 1.0 + bobSq * (s.running ? 0.045 : 0.018);
    const sx = 1.0 - bobSq * (s.running ? 0.028 : 0.01);
    ent.spritePivot.scale.set(sx, sy, 1);
  }
}
