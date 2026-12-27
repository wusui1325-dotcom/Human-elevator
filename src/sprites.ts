import * as THREE from 'three';
import type { HumanVariant, MimicVariant, MonsterVariant } from './types';

export interface SpriteLibrary {
  humans: Record<HumanVariant, THREE.Texture>;
  mimics: Record<MimicVariant, THREE.Texture>;
  monsters: Record<MonsterVariant, THREE.Texture>;
  shadowDisc: THREE.CanvasTexture;
  bloodHandprint: THREE.CanvasTexture;
  clawLeft: THREE.Texture;
  clawRight: THREE.Texture;
  wallEyes: THREE.Texture;
  ceilingFace: THREE.Texture;
  stowawayTerror: THREE.Texture;
  uncannySmile: THREE.Texture;
  uncannyScream: THREE.Texture;
  uncannyTallman: THREE.Texture;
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
  chef: 'human_chef.png',
  mother: 'human_mother.png',
  priest: 'human_priest.png',
  firefighter: 'human_firefighter.png',
  bride: 'human_bride.png',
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
  bride_veil: 'mimic_bride_veil.png',
  fake_elderly: 'mimic_fake_elderly.png',
  swaddled_thing: 'mimic_swaddled.png',
  smiling_butcher: 'mimic_chef.png',
  corrupted_priest: 'mimic_corrupted_priest.png',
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
  door_peeker: 'monster_door_peeker.png',
  plague_butcher: 'monster_plague_butcher.png',
  bell_wraith: 'monster_bell_wraith.png',
  skin_crawler: 'monster_skin_crawler.png',
};

function makeShadowDisc(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Gritty pixelated bloody handprint stamped inside metal elevator doors upon monster impact */
function makeBloodHandprint(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(132, 8, 8, 0.92)';
  ctx.fillRect(20, 34, 24, 22);
  ctx.fillRect(18, 38, 28, 14);
  const fingers = [
    [18, 14, 5, 22],
    [25, 8, 5, 27],
    [33, 6, 5, 29],
    [40, 12, 5, 23],
    [10, 36, 9, 6],
  ];
  for (const [x, y, w, h] of fingers) {
    ctx.fillRect(x, y, w, h);
  }
  ctx.fillStyle = 'rgba(72, 2, 2, 0.88)';
  ctx.fillRect(23, 38, 18, 12);
  ctx.fillStyle = 'rgba(148, 12, 10, 0.85)';
  ctx.fillRect(21, 56, 4, 18);
  ctx.fillRect(31, 56, 3, 22);
  ctx.fillRect(39, 55, 3, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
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

/** Smooth VHS/CCTV photorealistic uncanny valley textures (dithered naturally by PSX shader!) */
function loadUncannyTex(loader: THREE.TextureLoader, file: string): THREE.Texture {
  const tex = loader.load(`./sprites/${file}`);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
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

  mimics.neck_snap = loadUncannyTex(loader, 'uncanny_tallman.png');

  return {
    humans,
    mimics,
    monsters,
    shadowDisc: makeShadowDisc(),
    bloodHandprint: makeBloodHandprint(),
    clawLeft: loadUncannyTex(loader, 'prop_claw_left.png'),
    clawRight: loadUncannyTex(loader, 'prop_claw_right.png'),
    wallEyes: loadUncannyTex(loader, 'prop_wall_eyes.png'),
    ceilingFace: loadUncannyTex(loader, 'prop_ceiling_face.png'),
    stowawayTerror: loadUncannyTex(loader, 'prop_stowaway_terror.png'),
    uncannySmile: loadUncannyTex(loader, 'uncanny_smile.png'),
    uncannyScream: loadUncannyTex(loader, 'uncanny_scream.png'),
    uncannyTallman: loadUncannyTex(loader, 'uncanny_tallman.png'),
  };
}
