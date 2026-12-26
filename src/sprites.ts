import * as THREE from 'three';
import type { HumanVariant, MimicVariant, MonsterVariant } from './types';

export interface SpriteLibrary {
  humans: Record<HumanVariant, THREE.Texture>;
  mimics: Record<MimicVariant, THREE.Texture>;
  monsters: Record<MonsterVariant, THREE.Texture>;
  shadowDisc: THREE.CanvasTexture;
}

const HUMAN_FILES: Record<HumanVariant, string> = {
  salaryman: 'human_salaryman.png',
  office_lady: 'human_office_lady.png',
  elderly: 'human_elderly.png',
  student: 'human_student.png',
  courier: 'human_courier.png',
  nurse: 'human_nurse.png',
  hoodie: 'human_hoodie.png',
  guard: 'human_guard.png',
  worker: 'human_worker.png',
  jogger: 'human_jogger.png',
  doctor: 'human_doctor.png',
  raincoat: 'human_raincoat.png',
};

const MIMIC_FILES: Record<MimicVariant, string> = {
  spiral_face: 'mimic_spiral.png',
  neck_snap: 'mimic_necksnap.png',
  wide_grin: 'mimic_paperdoll.png',
  hollow_eyes: 'mimic_hollow_eyes.png',
  long_arms: 'mimic_longarms.png',
  false_runner: 'mimic_false_runner.png',
  kuchisake: 'mimic_kuchisake.png',
  skinned_face: 'mimic_skinned.png',
  centipede_mouth: 'mimic_centipede.png',
  melted_wax: 'mimic_melted.png',
  spider_head: 'mimic_spider_head.png',
  surgical_staple: 'mimic_stapled.png',
};

const MONSTER_FILES: Record<MonsterVariant, string> = {
  tall_shadow: 'monster_wuchang.png',
  ceiling_drop: 'monster_ceiling_drop.png',
  door_breach: 'monster_door_breach.png',
  quad_sprint: 'monster_quad_sprint.png',
  red_floater: 'monster_red_floater.png',
  split_twitch: 'monster_split_twitch.png',
  giant_eye: 'monster_giant_eye.png',
  chaser_brute: 'monster_chaser_brute.png',
  meat_surgeon: 'monster_meat_surgeon.png',
  pyramid_cage: 'monster_pyramid_cage.png',
  mannequin_head: 'monster_mannequin.png',
  tv_static: 'monster_tv_static.png',
};

function makeShadowDisc(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadPixelTex(loader: THREE.TextureLoader, file: string): THREE.Texture {
  const tex = loader.load(`./sprites/${file}`);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSpriteLibrary(): SpriteLibrary {
  const loader = new THREE.TextureLoader();

  const humans = {} as Record<HumanVariant, THREE.Texture>;
  (Object.keys(HUMAN_FILES) as HumanVariant[]).forEach((k) => {
    humans[k] = loadPixelTex(loader, HUMAN_FILES[k]);
  });

  const mimics = {} as Record<MimicVariant, THREE.Texture>;
  (Object.keys(MIMIC_FILES) as MimicVariant[]).forEach((k) => {
    mimics[k] = loadPixelTex(loader, MIMIC_FILES[k]);
  });

  const monsters = {} as Record<MonsterVariant, THREE.Texture>;
  (Object.keys(MONSTER_FILES) as MonsterVariant[]).forEach((k) => {
    monsters[k] = loadPixelTex(loader, MONSTER_FILES[k]);
  });

  return {
    humans,
    mimics,
    monsters,
    shadowDisc: makeShadowDisc(),
  };
}
