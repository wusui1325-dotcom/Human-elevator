import * as THREE from 'three';
import { applyPsxVertexSnap } from './scene';
import type { ActiveEntitySpec, HumanVariant, MimicVariant, MonsterVariant } from './types';
import type { TextureLibrary } from './textures';

export interface SpawnedEntity {
  spec: ActiveEntitySpec;
  root: THREE.Group;
  headPivot: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  torsoMesh: THREE.Mesh;
  revealApplied: boolean;
  hasCountedSaved: boolean;
  hasBreached: boolean;
  active: boolean;
  elapsed: number;
  footstepAccum: number;
  doorL2Triggered: boolean;
  doorR2Triggered: boolean;
  hatchTriggered: boolean;
  revealBaseZ: number;
  origScaleY: number;
  isShadowStutter?: boolean;
  stutterTimer: number;
  horrorExtra?: THREE.Group;
  bloodChest?: THREE.Mesh;
}

interface OutfitStyle {
  coat: number;
  pants: number;
  hair: number;
  skin: number;
  height: number;
  bag?: 'briefcase' | 'parcel' | 'cane' | 'backpack' | 'toolbox' | 'cap' | 'stethoscope';
  faceIdx: number;
  isElderly?: boolean;
}

// High-readability vivid 90s everyday colors so real humans POP clearly against concrete hallways!
const HUMAN_STYLES: Record<HumanVariant, OutfitStyle> = {
  salaryman: { coat: 0x3a4d66, pants: 0x262f3b, hair: 0x1c1714, skin: 0xf0cdb0, height: 1.0, bag: 'briefcase', faceIdx: 0 },
  office_lady: { coat: 0xcab091, pants: 0x453d38, hair: 0x241a15, skin: 0xf5d9c2, height: 0.94, faceIdx: 2 },
  elderly: { coat: 0x9c8f99, pants: 0x4a434c, hair: 0xd9d4cc, skin: 0xe3c2a8, height: 0.86, bag: 'cane', faceIdx: 0, isElderly: true },
  student: { coat: 0x3f5e8a, pants: 0x2a2f3a, hair: 0x1a1512, skin: 0xf2d1b6, height: 0.93, bag: 'backpack', faceIdx: 0 },
  courier: { coat: 0xb86835, pants: 0x2f343a, hair: 0x211b17, skin: 0xe8c1a0, height: 0.99, bag: 'parcel', faceIdx: 1 },
  nurse: { coat: 0x67b0b3, pants: 0x579a9d, hair: 0x231b17, skin: 0xf6dac4, height: 0.95, faceIdx: 2 },
  hoodie: { coat: 0x6d8499, pants: 0x2d323b, hair: 0x1f1916, skin: 0xf0ceb2, height: 0.98, faceIdx: 0 },
  guard: { coat: 0x416fa6, pants: 0x24344a, hair: 0x1c1815, skin: 0xe6bf9f, height: 1.03, bag: 'cap', faceIdx: 1 },
  worker: { coat: 0x3d739e, pants: 0x2e4154, hair: 0x1d1915, skin: 0xe6bf9f, height: 1.0, bag: 'toolbox', faceIdx: 0 },
  jogger: { coat: 0xc9cec8, pants: 0x333a3a, hair: 0x1b1714, skin: 0xeec9a9, height: 1.01, faceIdx: 0 },
  doctor: { coat: 0xe2e6e8, pants: 0x3a424a, hair: 0x1c1815, skin: 0xf3d3b8, height: 1.01, bag: 'stethoscope', faceIdx: 1 },
  raincoat: { coat: 0xd9b329, pants: 0x2d3238, hair: 0x1e1815, skin: 0xf5d9c2, height: 0.94, faceIdx: 2 },
};

function makePsxMat(color: number, roughness = 0.85, emissiveColor = 0x000000, emissiveInt = 0): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true,
    emissive: emissiveColor,
    emissiveIntensity: emissiveInt,
  });
  applyPsxVertexSnap(m, 118);
  return m;
}

function createFacePlane(tex: THREE.CanvasTexture, width = 0.25, height = 0.27, emissiveBoost = 0.16): [THREE.Mesh, THREE.MeshStandardMaterial] {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: emissiveBoost,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.72,
    depthWrite: false,
    flatShading: true,
  });
  applyPsxVertexSnap(mat, 118);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(0, 0.0, 0.145);
  return [mesh, mat];
}

export function spawnEntity(spec: ActiveEntitySpec, textures: TextureLibrary): SpawnedEntity {
  const root = new THREE.Group();
  root.position.set(spec.laneX, 0, spec.startZ);

  if (spec.category === 'monster') {
    return buildMonster(spec, root, textures);
  }

  const baseVariant: HumanVariant =
    spec.category === 'mimic' ? (spec.disguiseAs ?? 'salaryman') : (spec.variant as HumanVariant);
  const style = HUMAN_STYLES[baseVariant];

  // Subtle fabric luminance lift so silhouettes never crush into dark corridors
  const coatMat = makePsxMat(spec.coatColor ?? style.coat, 0.84, spec.coatColor ?? style.coat, 0.1);
  const pantsMat = makePsxMat(style.pants, 0.9, style.pants, 0.06);
  const hairMat = makePsxMat(style.hair, 0.8);
  const skinMat = makePsxMat(style.skin, 0.78, style.skin, 0.16);
  const shoeMat = makePsxMat(0x1b1a1a, 0.82);

  // Clean angular PS1/PS2 torso
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.62, 7), coatMat);
  torsoMesh.scale.set(1.14, 1.0, 0.68);
  torsoMesh.position.y = 1.08;
  root.add(torsoMesh);

  // Bright visible white shirt collar
  const collar = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.16, 6), makePsxMat(0xebebe6, 0.8, 0xdeded8, 0.1));
  collar.rotation.x = Math.PI;
  collar.position.set(0, 1.32, 0.118);
  root.add(collar);

  if (baseVariant === 'salaryman' || baseVariant === 'guard') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.25, 0.02), makePsxMat(0x731d1d, 0.8));
    tie.position.set(0, 1.19, 0.148);
    root.add(tie);
  }

  // Hidden blood arterial splatter decal revealed on mimic chest when disguise breaks!
  const bloodChest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.42),
    new THREE.MeshBasicMaterial({ map: textures.bloodSplatter, transparent: true, alphaTest: 0.05, depthWrite: false })
  );
  bloodChest.position.set(0, 1.16, 0.195);
  bloodChest.visible = false;
  root.add(bloodChest);

  // Head Pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.39, 0);
  root.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.13, 6), skinMat);
  neck.position.y = 0.05;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), skinMat);
  head.scale.set(0.88, 1.1, 0.92);
  head.position.y = 0.22;
  headPivot.add(head);

  // Disguise selection (Kuchisake starts wearing a normal clean surgical mask!)
  const faceTex =
    spec.variant === 'kuchisake'
      ? textures.faces.surgicalMask
      : style.isElderly
        ? textures.faces.elderly
        : spec.hasGlasses
          ? textures.faces.normal[1]
          : textures.faces.normal[style.faceIdx];
  const [facePlane, faceMat] = createFacePlane(faceTex, 0.26, 0.29, 0.22);
  facePlane.position.set(0, 0.22, 0.188);
  headPivot.add(facePlane);

  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairTop.scale.set(0.92, 1.08, 0.98);
  hairTop.position.set(0, 0.24, -0.015);
  headPivot.add(hairTop);

  if (baseVariant === 'office_lady' || baseVariant === 'nurse' || baseVariant === 'raincoat') {
    for (const s of [-1, 1]) {
      const sideHair = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.34, 5), hairMat);
      sideHair.position.set(s * 0.128, 0.14, -0.03);
      headPivot.add(sideHair);
    }
  }

  // Limbs
  const armGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.56, 6);
  const handGeo = new THREE.SphereGeometry(0.048, 6, 5);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.25, 1.32, 0);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.y = -0.26;
  leftArmPivot.add(leftArm);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.y = -0.56;
  leftArmPivot.add(leftHand);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.25, 1.32, 0);
  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.y = -0.26;
  rightArmPivot.add(rightArm);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.y = -0.56;
  rightArmPivot.add(rightHand);
  root.add(rightArmPivot);

  const legGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.72, 6);
  const shoeGeo = new THREE.BoxGeometry(0.11, 0.07, 0.2);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.105, 0.75, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.36;
  leftLegPivot.add(leftLeg);
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.71, 0.04);
  leftLegPivot.add(leftShoe);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.105, 0.75, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.36;
  rightLegPivot.add(rightLeg);
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.71, 0.04);
  rightLegPivot.add(rightShoe);
  root.add(rightLegPivot);

  // Distinct Props for easy readability
  if (style.bag === 'briefcase') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.34), makePsxMat(0x473022));
    bag.position.set(0.04, -0.66, 0);
    rightArmPivot.add(bag);
  } else if (style.bag === 'parcel') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.28), makePsxMat(0xa88254));
    box.position.set(0, 1.05, 0.26);
    root.add(box);
  } else if (style.bag === 'cane') {
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.86, 5), makePsxMat(0x523722));
    cane.position.set(0.04, -0.72, 0.08);
    rightArmPivot.add(cane);
  } else if (style.bag === 'backpack') {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), makePsxMat(0x283242));
    bp.position.set(0, 1.12, -0.19);
    root.add(bp);
  } else if (style.bag === 'toolbox') {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.32), makePsxMat(0xa62a20));
    tb.position.set(0.04, -0.65, 0);
    rightArmPivot.add(tb);
  } else if (style.bag === 'stethoscope') {
    const steth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 12), makePsxMat(0x22262b));
    steth.rotation.x = Math.PI * 0.42;
    steth.position.set(0, 1.32, 0.1);
    root.add(steth);
  } else if (style.bag === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.07, 8), makePsxMat(0x1f3654));
    cap.position.set(0, 0.36, 0);
    headPivot.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.12), makePsxMat(0x142236));
    brim.position.set(0, 0.325, 0.155);
    headPivot.add(brim);
  }

  const horrorExtra = new THREE.Group();
  horrorExtra.visible = false;
  headPivot.add(horrorExtra);

  root.scale.setScalar(style.height);
  if (spec.origin === 'door_l2') {
    root.visible = false;
    root.position.set(-1.55, 0, -6.25);
    root.rotation.y = Math.PI / 2;
  }

  return {
    spec,
    root,
    headPivot,
    faceMat,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    torsoMesh,
    revealApplied: false,
    hasCountedSaved: false,
    hasBreached: false,
    active: true,
    elapsed: 0,
    footstepAccum: 0,
    doorL2Triggered: false,
    doorR2Triggered: false,
    hatchTriggered: false,
    revealBaseZ: spec.revealZ,
    origScaleY: style.height,
    stutterTimer: 0,
    horrorExtra,
    bloodChest,
  };
}

function buildMonster(spec: ActiveEntitySpec, root: THREE.Group, textures: TextureLibrary): SpawnedEntity {
  const variant = spec.variant as MonsterVariant;
  const darkRobe = makePsxMat(0x110e0e, 0.92);
  const shroudWhite = makePsxMat(0xc4bdb0, 0.88, 0x5c544b, 0.12);
  const crimsonSilk = makePsxMat(0x8a1010, 0.78, 0x450505, 0.22);
  const boneMat = makePsxMat(0xd6cbb5, 0.85, 0x4a4235, 0.12);

  const headPivot = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  let torsoMesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.3), darkRobe);

  const faceMat = new THREE.MeshStandardMaterial({
    map: textures.faces.paleHorror,
    emissiveMap: textures.faces.paleHorror,
    emissive: 0xffffff,
    emissiveIntensity: 0.78,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.65,
    depthWrite: false,
  });
  applyPsxVertexSnap(faceMat, 110);

  if (variant === 'tall_shadow' || variant === 'chaser_brute') {
    const isBrute = variant === 'chaser_brute';
    torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(isBrute ? 0.34 : 0.2, isBrute ? 0.42 : 0.36, isBrute ? 1.55 : 2.0, 6),
      darkRobe
    );
    torsoMesh.position.y = isBrute ? 0.95 : 1.08;
    root.add(torsoMesh);

    headPivot.position.set(0, isBrute ? 1.82 : 2.1, 0.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 8, 6), shroudWhite);
    head.scale.set(0.86, 1.25, 0.88);
    head.position.y = 0.14;
    headPivot.add(head);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), faceMat);
    face.position.set(0, 0.14, 0.21);
    headPivot.add(face);

    const hatMat = new THREE.MeshBasicMaterial({ map: textures.faces.wuchangHat });
    applyPsxVertexSnap(hatMat, 110);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.62, 6), hatMat);
    hat.position.set(0, 0.54, 0);
    headPivot.add(hat);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.54, 0.025), makePsxMat(0x9c0a0a, 0.5, 0x450303, 0.35));
    tongue.position.set(0, -0.2, 0.185);
    headPivot.add(tongue);
    root.add(headPivot);

    for (const [piv, sx] of [[leftArmPivot, -0.26], [rightArmPivot, 0.26]] as const) {
      piv.position.set(sx, isBrute ? 1.66 : 1.98, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.72, 5), darkRobe);
      sleeve.position.y = -0.34;
      piv.add(sleeve);
      const claws = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.015, 0.92, 4), boneMat);
      claws.position.y = -1.0;
      piv.add(claws);
      root.add(piv);
    }
    root.add(leftLegPivot, rightLegPivot);
  } else if (variant === 'meat_surgeon') {
    // 斷臂血醫 (Blood-drenched surgical butcher!)
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.38, 7), makePsxMat(0xd4d0c8, 0.85, 0x3b3530, 0.1));
    torsoMesh.position.y = 0.92;
    root.add(torsoMesh);

    const blood = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.78),
      new THREE.MeshBasicMaterial({ map: textures.bloodSplatter, transparent: true, alphaTest: 0.05 })
    );
    blood.position.set(0, 1.05, 0.24);
    root.add(blood);

    headPivot.position.set(0, 1.72, 0.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), makePsxMat(0x8a0d0d, 0.6));
    headPivot.add(head);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.39),
      new THREE.MeshStandardMaterial({
        map: textures.faces.skinned,
        emissiveMap: textures.faces.skinned,
        emissive: 0xffffff,
        emissiveIntensity: 0.82,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, 0, 0.185);
    headPivot.add(face);
    root.add(headPivot);

    // Cleaver arm
    rightArmPivot.position.set(0.3, 1.48, 0.06);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.64, 5), makePsxMat(0xc8c2b8));
    rArm.position.y = -0.3;
    rightArmPivot.add(rArm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.22), makePsxMat(0x7a1212, 0.45));
    blade.position.set(0, -0.78, 0.16);
    blade.rotation.x = 0.55;
    rightArmPivot.add(blade);
    root.add(rightArmPivot);

    leftArmPivot.position.set(-0.3, 1.48, 0.06);
    const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.45, 5), makePsxMat(0x8c0b0b));
    lArm.position.y = -0.22;
    leftArmPivot.add(lArm);
    root.add(leftArmPivot);
    root.add(leftLegPivot, rightLegPivot);
  } else if (variant === 'pyramid_cage') {
    // 鐵籠刑徒 (Iron-Cage Warden peeking multiple red eyes!)
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.65, 6), makePsxMat(0x2d241f, 0.92));
    torsoMesh.position.y = 0.95;
    root.add(torsoMesh);

    headPivot.position.set(0, 1.88, 0.05);
    const cage = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.56, 0.46),
      new THREE.MeshBasicMaterial({ map: textures.faces.cage })
    );
    cage.position.y = 0.14;
    headPivot.add(cage);
    root.add(headPivot);

    for (const [piv, sx] of [[leftArmPivot, -0.34], [rightArmPivot, 0.34]] as const) {
      piv.position.set(sx, 1.56, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.85, 5), shroudWhite);
      arm.position.y = -0.4;
      piv.add(arm);
      root.add(piv);
    }
    root.add(leftLegPivot, rightLegPivot);
  } else if (variant === 'mannequin_head') {
    // 裂瓷假人 (Department-store glossy mannequin smeared in blood)
    const iv = makePsxMat(0xe5dfd2, 0.38, 0x3b352d, 0.15);
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.65, 8), iv);
    torsoMesh.position.y = 1.15;
    root.add(torsoMesh);
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), iv);
    waist.position.y = 0.62;
    root.add(waist);

    headPivot.position.set(0, 1.58, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 8, 7), iv);
    head.scale.set(0.86, 1.15, 0.9);
    head.position.y = 0.16;
    headPivot.add(head);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.36),
      new THREE.MeshStandardMaterial({
        map: textures.faces.mannequin,
        emissiveMap: textures.faces.mannequin,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, 0.16, 0.162);
    headPivot.add(face);
    root.add(headPivot);

    for (const [piv, sx] of [[leftArmPivot, -0.26], [rightArmPivot, 0.26]] as const) {
      piv.position.set(sx, 1.38, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.68, 6), iv);
      arm.position.y = -0.32;
      piv.add(arm);
      root.add(piv);
    }
    root.add(leftLegPivot, rightLegPivot);
  } else if (variant === 'tv_static') {
    // 訊號畸靈 (Analog horror CRT TV head!)
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.48, 5), darkRobe);
    torsoMesh.position.y = 0.85;
    root.add(torsoMesh);

    headPivot.position.set(0, 1.72, 0.06);
    const tvBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.42), makePsxMat(0x282b29, 0.6));
    tvBox.position.y = 0.16;
    headPivot.add(tvBox);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.38),
      new THREE.MeshBasicMaterial({ map: textures.faces.tvFace })
    );
    screen.position.set(0, 0.16, 0.215);
    headPivot.add(screen);
    // Rabbit-ear antenna
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4), makePsxMat(0x888f8c));
      ant.position.set(s * 0.12, 0.56, 0);
      ant.rotation.z = s * -0.45;
      headPivot.add(ant);
    }
    const tvGlow = new THREE.PointLight(0xd9e8e0, 5.5, 5.5, 1.4);
    tvGlow.position.set(0, 1.85, 0.55);
    root.add(tvGlow);
    root.add(headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  } else if (variant === 'ceiling_drop' || variant === 'quad_sprint') {
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.78, 6), shroudWhite);
    torsoMesh.rotation.x = Math.PI / 2;
    torsoMesh.position.y = 0.52;
    root.add(torsoMesh);

    headPivot.position.set(0, 0.56, 0.44);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), shroudWhite);
    headPivot.add(head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.34), faceMat);
    face.position.set(0, 0, 0.16);
    headPivot.add(face);
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 5), darkRobe);
    hair.position.set(0, 0.16, -0.08);
    hair.rotation.x = -0.9;
    headPivot.add(hair);
    root.add(headPivot);

    for (const [p, x, z] of [
      [leftArmPivot, -0.3, 0.28],
      [rightArmPivot, 0.3, 0.28],
      [leftLegPivot, -0.26, -0.3],
      [rightLegPivot, 0.26, -0.3],
    ] as const) {
      p.position.set(x, 0.55, z);
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.68, 4), boneMat);
      limb.position.y = -0.32;
      p.add(limb);
      root.add(p);
    }
    if (variant === 'ceiling_drop') {
      root.position.set(0, 2.75, -5.2);
      root.visible = false;
    }
  } else if (variant === 'door_breach') {
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 1.48, 6), crimsonSilk);
    torsoMesh.position.y = 1.05;
    root.add(torsoMesh);

    headPivot.position.set(0, 1.88, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), shroudWhite);
    head.scale.set(0.95, 1.15, 0.92);
    headPivot.add(head);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.47),
      new THREE.MeshStandardMaterial({
        map: textures.faces.skinned,
        emissiveMap: textures.faces.skinned,
        emissive: 0xffffff,
        emissiveIntensity: 0.78,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, 0, 0.22);
    headPivot.add(face);
    root.add(headPivot);

    for (const [p, x] of [[leftArmPivot, -0.46], [rightArmPivot, 0.46]] as const) {
      p.position.set(x, 1.56, 0.08);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.92, 5), crimsonSilk);
      sleeve.position.y = -0.42;
      p.add(sleeve);
      root.add(p);
    }
    root.add(leftLegPivot, rightLegPivot);
    root.visible = false;
    root.position.set(1.55, 0, -6.25);
    root.rotation.y = -Math.PI / 2;
  } else if (variant === 'red_floater') {
    torsoMesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 7), crimsonSilk);
    torsoMesh.position.y = 1.05;
    root.add(torsoMesh);

    headPivot.position.set(0, 2.02, 0);
    const hairShroud = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), darkRobe);
    hairShroud.scale.set(0.85, 1.2, 0.85);
    headPivot.add(hairShroud);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.35),
      new THREE.MeshStandardMaterial({
        map: textures.faces.paperDoll,
        emissiveMap: textures.faces.paperDoll,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, -0.02, 0.175);
    headPivot.add(face);
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.48),
      new THREE.MeshBasicMaterial({ color: 0xb81212, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
    );
    veil.position.set(0, 0.14, 0.22);
    veil.rotation.x = -0.48;
    headPivot.add(veil);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), makePsxMat(0xd9a83a, 0.5));
    crown.position.set(0, 0.26, 0.04);
    headPivot.add(crown);
    root.add(headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  } else if (variant === 'giant_eye') {
    const eyeSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 12, 10),
      new THREE.MeshBasicMaterial({ map: textures.faces.giantEye })
    );
    eyeSphere.position.y = 1.38;
    eyeSphere.rotation.y = -Math.PI / 2;
    torsoMesh = eyeSphere;
    root.add(eyeSphere);

    const eyeLight = new THREE.PointLight(0xff1810, 10, 7.5, 1.4);
    eyeLight.position.set(0, 1.38, 0.9);
    root.add(eyeLight);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.08), darkRobe);
      leg.position.set(side * 0.28, 0.48, 0);
      leg.rotation.z = side * 0.24;
      root.add(leg);
    }
    root.add(headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  } else {
    // split_twitch
    for (const ox of [-0.22, 0.22]) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.35, 5), shroudWhite);
      body.position.set(ox, 0.92, 0);
      root.add(body);
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), ox < 0 ? crimsonSilk : makePsxMat(0x23593b));
      sash.position.set(ox, 0.96, 0);
      root.add(sash);
    }
    torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.22), shroudWhite);
    torsoMesh.position.y = 1.05;
    root.add(torsoMesh);
    headPivot.position.set(0, 1.66, 0.06);
    for (const ox of [-0.22, 0.22]) {
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.145, 7, 5), shroudWhite);
      hd.position.set(ox, 0.05, 0);
      headPivot.add(hd);
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.3),
        new THREE.MeshStandardMaterial({
          map: textures.faces.paperDoll,
          emissiveMap: textures.faces.paperDoll,
          emissive: 0xffffff,
          emissiveIntensity: 0.72,
          transparent: true,
          alphaTest: 0.04,
          depthWrite: false,
        })
      );
      f.position.set(ox, 0.05, 0.148);
      headPivot.add(f);
    }
    root.add(headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  }

  return {
    spec,
    root,
    headPivot,
    faceMat,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    torsoMesh,
    revealApplied: true,
    hasCountedSaved: false,
    hasBreached: false,
    active: true,
    elapsed: 0,
    footstepAccum: 0,
    doorL2Triggered: false,
    doorR2Triggered: false,
    hatchTriggered: false,
    revealBaseZ: -99,
    origScaleY: 1,
    isShadowStutter: variant === 'split_twitch' || variant === 'mannequin_head',
    stutterTimer: 0,
  };
}

export function applyMimicReveal(ent: SpawnedEntity, textures: TextureLibrary): void {
  if (ent.revealApplied || ent.spec.category !== 'mimic') return;
  ent.revealApplied = true;
  const v = ent.spec.variant as MimicVariant;

  if (ent.horrorExtra) ent.horrorExtra.visible = true;
  if (ent.bloodChest) ent.bloodChest.visible = true;

  const setFace = (tex: THREE.CanvasTexture, glow = 0.85) => {
    ent.faceMat.map = tex;
    ent.faceMat.emissiveMap = tex;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = glow;
    ent.faceMat.needsUpdate = true;
  };

  if (v === 'spiral_face') {
    setFace(textures.faces.spiral, 0.86);
    ent.headPivot.scale.set(1.28, 1.3, 1.0);
  } else if (v === 'false_runner') {
    setFace(textures.faces.kuchisake, 0.9);
    ent.headPivot.scale.set(1.32, 1.32, 1.0);
    ent.headPivot.rotation.z = 0.65;
  } else if (v === 'neck_snap') {
    setFace(textures.faces.paleHorror, 0.84);
    ent.headPivot.scale.set(1.22, 1.44, 1.0);
    ent.headPivot.rotation.z = Math.PI * 0.54;
    ent.headPivot.rotation.x = 0.25;
  } else if (v === 'wide_grin') {
    setFace(textures.faces.paperDoll, 0.88);
    ent.headPivot.scale.set(1.42, 1.36, 1.0);
  } else if (v === 'hollow_eyes') {
    setFace(textures.faces.hollow, 0.8);
    ent.headPivot.scale.set(1.24, 1.3, 1.0);
    ent.headPivot.rotation.x = -0.18;
  } else if (v === 'long_arms') {
    setFace(textures.faces.hollow, 0.82);
    ent.headPivot.scale.set(1.18, 1.35, 1.0);
    ent.leftArmPivot.scale.set(0.65, 2.35, 0.65);
    ent.rightArmPivot.scale.set(0.65, 2.35, 0.65);
    ent.leftArmPivot.rotation.z = -0.18;
    ent.rightArmPivot.rotation.z = 0.18;
  } else if (v === 'kuchisake') {
    // Mask tears off -> slashed crimson raw ear-to-ear grin!
    setFace(textures.faces.kuchisake, 0.92);
    ent.headPivot.scale.set(1.34, 1.24, 1.0);
    ent.headPivot.rotation.z = -0.26;
  } else if (v === 'skinned_face') {
    setFace(textures.faces.skinned, 0.94);
    ent.headPivot.scale.set(1.28, 1.32, 1.0);
  } else if (v === 'centipede_mouth') {
    setFace(textures.faces.centipede, 0.92);
    ent.headPivot.scale.set(1.3, 1.48, 1.0);
  } else if (v === 'melted_wax') {
    setFace(textures.faces.melted, 0.86);
    ent.headPivot.scale.set(1.24, 1.38, 1.0);
    ent.headPivot.rotation.z = 0.34;
  } else if (v === 'spider_head') {
    setFace(textures.faces.skinned, 0.9);
    ent.headPivot.rotation.z = Math.PI; // flips upside down!
    ent.headPivot.position.y += 0.12;
  } else if (v === 'surgical_staple') {
    setFace(textures.faces.stapled, 0.88);
    ent.headPivot.scale.set(1.3, 1.28, 1.0);
    ent.headPivot.rotation.z = -0.18;
  }

  // Silence unused redGlow reference warning? No — use it on subtle eye pinpoints inside spider_head if needed!
  void redGlow;
}

const redGlow = new THREE.MeshBasicMaterial({ color: 0xff2218 });

export function animateEntity(ent: SpawnedEntity, dt: number): void {
  const s = ent.spec;
  const t = ent.elapsed;

  if (s.variant === 'red_floater') {
    ent.root.position.y = 0.28 + Math.sin(t * 2.8) * 0.08;
    ent.headPivot.rotation.z = Math.sin(t * 1.9) * 0.22;
    return;
  }
  if (s.variant === 'giant_eye') {
    ent.root.position.y = Math.sin(t * 5.2) * 0.08;
    ent.torsoMesh.rotation.z = Math.sin(t * 3.8) * 0.14;
    return;
  }

  if (ent.isShadowStutter) {
    ent.stutterTimer += dt;
    if (ent.stutterTimer > 0.09) {
      ent.stutterTimer = 0;
      ent.root.position.x = s.laneX + (Math.random() - 0.5) * 0.72;
      ent.headPivot.rotation.z = (Math.random() - 0.5) * 0.9;
    }
    return;
  }

  const freq = s.running ? 11.8 : s.variant === 'elderly' ? 4.2 : 6.4;
  const swing = s.running ? 0.85 : s.variant === 'elderly' ? 0.28 : 0.48;

  if (s.variant === 'ceiling_drop' || s.variant === 'quad_sprint') {
    ent.leftArmPivot.rotation.x = Math.sin(t * 17) * 0.95;
    ent.rightArmPivot.rotation.x = -Math.sin(t * 17) * 0.95;
    ent.leftLegPivot.rotation.x = -Math.sin(t * 17) * 0.95;
    ent.rightLegPivot.rotation.x = Math.sin(t * 17) * 0.95;
    ent.torsoMesh.rotation.z = Math.sin(t * 15) * 0.18;
    return;
  }

  const phase = t * freq;
  ent.leftLegPivot.rotation.x = Math.sin(phase) * swing;
  ent.rightLegPivot.rotation.x = -Math.sin(phase) * swing;
  ent.leftArmPivot.rotation.x = -Math.sin(phase) * swing * 0.88;
  ent.rightArmPivot.rotation.x = Math.sin(phase) * swing * 0.88;
  ent.root.position.y = Math.abs(Math.sin(phase)) * (s.running ? 0.07 : 0.025);

  if (s.category === 'mimic' && ent.revealApplied) {
    const snap = Math.sin(t * 27) > 0.78 ? 0.35 : 0;
    if (s.variant === 'spiral_face' || s.variant === 'skinned_face') {
      ent.headPivot.rotation.z = Math.sin(t * 6.0) * 0.3 + snap;
    } else if (s.variant === 'hollow_eyes' || s.variant === 'centipede_mouth') {
      ent.headPivot.rotation.z = Math.sin(t * 11.0) * 0.5 + snap;
    } else if (s.variant === 'wide_grin' || s.variant === 'kuchisake') {
      ent.headPivot.rotation.z = Math.sin(t * 4.5) * 0.25 + snap * 0.6;
    } else if (s.variant === 'neck_snap') {
      ent.headPivot.rotation.z = Math.PI * 0.54 + Math.sin(t * 16) * 0.12;
    } else if (s.variant === 'spider_head') {
      ent.headPivot.rotation.z = Math.PI + Math.sin(t * 12) * 0.28;
    } else if (s.variant === 'false_runner') {
      ent.headPivot.rotation.z = 0.62 + Math.sin(t * 18) * 0.28;
    }
  } else if (s.category === 'human' && s.running) {
    ent.headPivot.rotation.y = Math.sin(t * 3.5) * 0.35;
  }
}
