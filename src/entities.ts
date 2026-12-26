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
}

interface OutfitStyle {
  coat: number;
  pants: number;
  hair: number;
  skin: number;
  height: number;
  bag?: 'briefcase' | 'parcel' | 'cane' | 'backpack' | 'toolbox' | 'cap';
  faceIdx: number;
  isElderly?: boolean;
}

// Muted gritty 1990s Hong Kong / Taiwan late-night color palette
const HUMAN_STYLES: Record<HumanVariant, OutfitStyle> = {
  salaryman: { coat: 0x262c34, pants: 0x171a1f, hair: 0x14110f, skin: 0xd1b094, height: 1.0, bag: 'briefcase', faceIdx: 0 },
  office_lady: { coat: 0x8f7c66, pants: 0x2f2926, hair: 0x1c1511, skin: 0xd8bba1, height: 0.94, faceIdx: 2 },
  elderly: { coat: 0x4f4754, pants: 0x2e2a2f, hair: 0xb0aba2, skin: 0xc4a88e, height: 0.85, bag: 'cane', faceIdx: 0, isElderly: true },
  student: { coat: 0x232d3b, pants: 0x1a1c20, hair: 0x141210, skin: 0xd6b599, height: 0.92, bag: 'backpack', faceIdx: 0 },
  courier: { coat: 0x264a63, pants: 0x1f2124, hair: 0x191512, skin: 0xc9a384, height: 0.99, bag: 'parcel', faceIdx: 1 },
  nurse: { coat: 0x49787a, pants: 0x3f6769, hair: 0x1a1512, skin: 0xdabca4, height: 0.95, faceIdx: 2 },
  hoodie: { coat: 0x47494e, pants: 0x1d1f24, hair: 0x171311, skin: 0xd2b398, height: 0.98, faceIdx: 0 },
  guard: { coat: 0x1b2d45, pants: 0x131d2b, hair: 0x171512, skin: 0xc8a386, height: 1.03, bag: 'cap', faceIdx: 1 },
  worker: { coat: 0x273f59, pants: 0x202b36, hair: 0x171411, skin: 0xc9a384, height: 1.0, bag: 'toolbox', faceIdx: 0 },
  jogger: { coat: 0x526152, pants: 0x1d201f, hair: 0x151210, skin: 0xcca88a, height: 1.0, faceIdx: 0 },
};

function makePsxMat(color: number, roughness = 0.88): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
  applyPsxVertexSnap(m, 92);
  return m;
}

function createFacePlane(tex: THREE.CanvasTexture, width = 0.25, height = 0.27): [THREE.Mesh, THREE.MeshStandardMaterial] {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.82,
    depthWrite: false,
    flatShading: true,
  });
  applyPsxVertexSnap(mat, 92);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(0, 0.0, 0.132);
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

  const coatMat = makePsxMat(spec.coatColor ?? style.coat, 0.9);
  const pantsMat = makePsxMat(style.pants, 0.95);
  const hairMat = makePsxMat(style.hair, 0.85);
  const skinMat = makePsxMat(style.skin, 0.82);
  const shoeMat = makePsxMat(0x11100f, 0.85);

  // Low-poly angular PS1 torso (6-sided tapered silhouette!)
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.62, 6), coatMat);
  torsoMesh.scale.set(1.12, 1.0, 0.68);
  torsoMesh.position.y = 1.08;
  root.add(torsoMesh);

  // Collar + dark red tie for suit/guard
  const collar = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 5), makePsxMat(0xc4bfb0, 0.9));
  collar.rotation.x = Math.PI;
  collar.position.set(0, 1.32, 0.115);
  root.add(collar);

  if (baseVariant === 'salaryman' || baseVariant === 'guard') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.25, 0.02), makePsxMat(0x521010, 0.85));
    tie.position.set(0, 1.19, 0.145);
    root.add(tie);
  }

  // Head Pivot (low-poly PS1 angular 8x6 sphere)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.39, 0);
  root.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.13, 6), skinMat);
  neck.position.y = 0.05;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), skinMat);
  head.scale.set(0.88, 1.1, 0.92);
  head.position.y = 0.22;
  headPivot.add(head);

  const faceTex = style.isElderly
    ? textures.faces.elderly
    : spec.hasGlasses
      ? textures.faces.normal[1]
      : textures.faces.normal[style.faceIdx];
  const [facePlane, faceMat] = createFacePlane(faceTex, 0.24, 0.27);
  facePlane.position.set(0, 0.22, 0.142);
  headPivot.add(facePlane);

  // Low-poly hair shell
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.156, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairTop.scale.set(0.92, 1.08, 0.98);
  hairTop.position.set(0, 0.24, -0.015);
  headPivot.add(hairTop);

  if (baseVariant === 'office_lady' || baseVariant === 'nurse') {
    for (const s of [-1, 1]) {
      const sideHair = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.34, 5), hairMat);
      sideHair.position.set(s * 0.125, 0.14, -0.03);
      headPivot.add(sideHair);
    }
  }

  // Low-poly PS1 limbs (5-sided tapered cylinders)
  const armGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.56, 5);
  const handGeo = new THREE.SphereGeometry(0.046, 5, 4);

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

  const legGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.72, 5);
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

  // Props
  if (style.bag === 'briefcase') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.34), makePsxMat(0x261a14));
    bag.position.set(0.04, -0.66, 0);
    rightArmPivot.add(bag);
  } else if (style.bag === 'parcel') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.28), makePsxMat(0x7c5f3d));
    box.position.set(0, 1.05, 0.26);
    root.add(box);
  } else if (style.bag === 'cane') {
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.86, 5), makePsxMat(0x3b2616));
    cane.position.set(0.04, -0.72, 0.08);
    rightArmPivot.add(cane);
  } else if (style.bag === 'backpack') {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), makePsxMat(0x1b1d22));
    bp.position.set(0, 1.12, -0.19);
    root.add(bp);
  } else if (style.bag === 'toolbox') {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.32), makePsxMat(0x732018));
    tb.position.set(0.04, -0.65, 0);
    rightArmPivot.add(tb);
  } else if (style.bag === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.07, 7), makePsxMat(0x142030));
    cap.position.set(0, 0.35, 0);
    headPivot.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), makePsxMat(0x0c131e));
    brim.position.set(0, 0.315, 0.15);
    headPivot.add(brim);
  }

  // Hidden extra horror attachments revealed ONLY when mimic snaps!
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
  };
}

function buildMonster(spec: ActiveEntitySpec, root: THREE.Group, textures: TextureLibrary): SpawnedEntity {
  const variant = spec.variant as MonsterVariant;
  const darkRobe = makePsxMat(0x0a0909, 0.95);
  const shroudWhite = makePsxMat(0xa8a296, 0.92);
  const crimsonSilk = makePsxMat(0x690d0d, 0.85);
  const boneMat = makePsxMat(0xc4b8a2, 0.88);
  const redGlow = new THREE.MeshBasicMaterial({ color: 0xff2218 });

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
    emissiveIntensity: 0.58,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.72,
    depthWrite: false,
  });
  applyPsxVertexSnap(faceMat, 88);

  if (variant === 'tall_shadow' || variant === 'chaser_brute') {
    // 黑無常 (Heiwuchang) — towering black-robed entity with iconic tall hat + long crimson tongue!
    const isBrute = variant === 'chaser_brute';
    torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(isBrute ? 0.34 : 0.2, isBrute ? 0.42 : 0.36, isBrute ? 1.55 : 2.0, 6),
      darkRobe
    );
    torsoMesh.position.y = isBrute ? 0.95 : 1.08;
    root.add(torsoMesh);

    headPivot.position.set(0, isBrute ? 1.82 : 2.1, 0.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), shroudWhite);
    head.scale.set(0.84, 1.25, 0.86);
    head.position.y = 0.14;
    headPivot.add(head);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), faceMat);
    face.position.set(0, 0.14, 0.165);
    headPivot.add(face);

    // Tall black conical Heiwuchang hat ("一見生財" strip!)
    const hatMat = new THREE.MeshBasicMaterial({ map: textures.faces.wuchangHat });
    applyPsxVertexSnap(hatMat, 88);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.62, 6), hatMat);
    hat.position.set(0, 0.54, 0);
    headPivot.add(hat);

    // Unnaturally long dripping crimson tongue!
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.025), makePsxMat(0x7c0b0a, 0.6));
    tongue.position.set(0, -0.2, 0.18);
    headPivot.add(tongue);

    // Glowing blood-pinpoint eyes
    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.02), redGlow);
      eye.position.set(ex, 0.2, 0.175);
      headPivot.add(eye);
    }
    root.add(headPivot);

    // Skeletal impossibly long arms dragging near floor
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
  } else if (variant === 'ceiling_drop' || variant === 'quad_sprint') {
    // Twisted burial-shroud corpse crawling inverted on floor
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
    // Tattered black hair draping off face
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
    // 破門紅煞 — hulking crimson wedding-corpse bursting out of 404 door with paper-doll grin!
    torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 1.48, 6), crimsonSilk);
    torsoMesh.position.y = 1.05;
    root.add(torsoMesh);

    headPivot.position.set(0, 1.88, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), shroudWhite);
    head.scale.set(0.95, 1.15, 0.92);
    headPivot.add(head);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.45),
      new THREE.MeshStandardMaterial({
        map: textures.faces.paperDoll,
        emissiveMap: textures.faces.paperDoll,
        emissive: 0xffffff,
        emissiveIntensity: 0.65,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, 0, 0.22);
    headPivot.add(face);
    // Torn yellow talisman slapped crookedly on forehead
    const tStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.28),
      new THREE.MeshBasicMaterial({ map: textures.talisman, transparent: true, side: THREE.DoubleSide })
    );
    tStrip.position.set(-0.08, 0.22, 0.24);
    tStrip.rotation.z = 0.25;
    headPivot.add(tStrip);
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
    // 冥婚紅衣新娘 — Ghost Bride hovering above tiles under translucent blood-red veil!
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
        emissiveIntensity: 0.65,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
      })
    );
    face.position.set(0, -0.02, 0.175);
    headPivot.add(face);
    // Half-lifted red bridal veil hanging over crown
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.48),
      new THREE.MeshBasicMaterial({ color: 0xa81010, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
    );
    veil.position.set(0, 0.14, 0.22);
    veil.rotation.x = -0.48;
    headPivot.add(veil);
    // Gold bridal crown hairpins
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), makePsxMat(0xd4a63a, 0.5));
    crown.position.set(0, 0.26, 0.04);
    headPivot.add(crown);
    root.add(headPivot);
    root.add(leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  } else if (variant === 'giant_eye') {
    // 血瞳神龕 — Cursed bloodshot eyeball wreathed in yellow Daoist talismans!
    const eyeSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 12, 10),
      new THREE.MeshBasicMaterial({ map: textures.faces.giantEye })
    );
    eyeSphere.position.y = 1.38;
    eyeSphere.rotation.y = -Math.PI / 2;
    torsoMesh = eyeSphere;
    root.add(eyeSphere);

    const eyeLight = new THREE.PointLight(0xff1810, 9.5, 7.0, 1.4);
    eyeLight.position.set(0, 1.38, 0.9);
    root.add(eyeLight);

    // Floating cursed talismans orbiting rim
    const tMat = new THREE.MeshBasicMaterial({ map: textures.talisman, transparent: true, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.45), tMat);
      t.position.set(Math.cos(a) * 0.68, 1.38 + Math.sin(a) * 0.62, 0.15);
      t.rotation.z = a + 0.3;
      root.add(t);
    }
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.08), darkRobe);
      leg.position.set(side * 0.28, 0.48, 0);
      leg.rotation.z = side * 0.24;
      root.add(leg);
    }
    root.add(headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  } else {
    // 雙生紙偶 (split_twitch) — Conjoined Chinese funeral paper dolls twitching!
    for (const ox of [-0.22, 0.22]) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.35, 5), shroudWhite);
      body.position.set(ox, 0.92, 0);
      root.add(body);
      // Funeral green/red sash
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), ox < 0 ? crimsonSilk : makePsxMat(0x1f5236));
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
    isShadowStutter: variant === 'split_twitch',
    stutterTimer: 0,
  };
}

export function applyMimicReveal(ent: SpawnedEntity, textures: TextureLibrary): void {
  if (ent.revealApplied || ent.spec.category !== 'mimic') return;
  ent.revealApplied = true;
  const v = ent.spec.variant as MimicVariant;

  if (ent.horrorExtra) {
    ent.horrorExtra.visible = true;
  }

  if (v === 'spiral_face') {
    ent.faceMat.map = textures.faces.spiral;
    ent.faceMat.emissiveMap = textures.faces.spiral;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.72;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.28, 1.3, 1.0);
    if (ent.horrorExtra) {
      const drip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.04), makePsxMat(0x6e0606));
      drip.position.set(0, 0.0, 0.14);
      ent.horrorExtra.add(drip);
    }
  } else if (v === 'false_runner') {
    ent.faceMat.map = textures.faces.paperDoll;
    ent.faceMat.emissiveMap = textures.faces.paperDoll;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.78;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.3, 1.32, 1.0);
    ent.headPivot.rotation.z = 0.65;
  } else if (v === 'neck_snap') {
    ent.faceMat.map = textures.faces.paleHorror;
    ent.faceMat.emissiveMap = textures.faces.paleHorror;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.68;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.2, 1.42, 1.0);
    ent.headPivot.rotation.z = Math.PI * 0.54;
    ent.headPivot.rotation.x = 0.25;
  } else if (v === 'wide_grin') {
    ent.faceMat.map = textures.faces.paperDoll;
    ent.faceMat.emissiveMap = textures.faces.paperDoll;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.82;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.42, 1.36, 1.0);
    if (ent.horrorExtra) {
      const tal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.11, 0.32),
        new THREE.MeshBasicMaterial({ map: textures.talisman, transparent: true, side: THREE.DoubleSide })
      );
      tal.position.set(0.05, 0.36, 0.17);
      tal.rotation.z = -0.18;
      ent.horrorExtra.add(tal);
    }
  } else if (v === 'hollow_eyes') {
    ent.faceMat.map = textures.faces.hollow;
    ent.faceMat.emissiveMap = textures.faces.hollow;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.66;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.22, 1.28, 1.0);
    ent.headPivot.rotation.x = -0.18;
  } else if (v === 'long_arms') {
    ent.faceMat.map = textures.faces.hollow;
    ent.faceMat.emissiveMap = textures.faces.hollow;
    ent.faceMat.emissive.setHex(0xffffff);
    ent.faceMat.emissiveIntensity = 0.68;
    ent.faceMat.needsUpdate = true;
    ent.headPivot.scale.set(1.18, 1.35, 1.0);
    ent.leftArmPivot.scale.set(0.65, 2.35, 0.65);
    ent.rightArmPivot.scale.set(0.65, 2.35, 0.65);
    ent.leftArmPivot.rotation.z = -0.18;
    ent.rightArmPivot.rotation.z = 0.18;
  }
}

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
    // Disturbing jagged strobe head twitch!
    const snap = Math.sin(t * 27) > 0.78 ? 0.35 : 0;
    if (s.variant === 'spiral_face') {
      ent.headPivot.rotation.z = Math.sin(t * 6.0) * 0.32 + snap;
    } else if (s.variant === 'hollow_eyes') {
      ent.headPivot.rotation.z = Math.sin(t * 11.0) * 0.55 + snap;
    } else if (s.variant === 'wide_grin') {
      ent.headPivot.rotation.z = Math.sin(t * 3.8) * 0.22 + (snap * 0.6);
    } else if (s.variant === 'neck_snap') {
      ent.headPivot.rotation.z = Math.PI * 0.54 + Math.sin(t * 16) * 0.12;
    } else if (s.variant === 'false_runner') {
      ent.headPivot.rotation.z = 0.62 + Math.sin(t * 18) * 0.28;
    }
  } else if (s.category === 'human' && s.running) {
    ent.headPivot.rotation.y = Math.sin(t * 3.5) * 0.35;
  }
}
