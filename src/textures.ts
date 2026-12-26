import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function finalizePixelTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface TextureLibrary {
  rustedWall: THREE.CanvasTexture;
  elevatorDoor: THREE.CanvasTexture;
  corridorFloor: THREE.CanvasTexture;
  corridorWall: THREE.CanvasTexture;
  corridorCeiling: THREE.CanvasTexture;
  elevatorFloor: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  aptDoor: THREE.CanvasTexture;
  aptDoorDamaged: THREE.CanvasTexture;
  talisman: THREE.CanvasTexture;
  doubleHappy: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  safetyPlaque: THREE.CanvasTexture;
  lobbyFloor: THREE.CanvasTexture;
  jossPaper: THREE.CanvasTexture;
  lanternTex: THREE.CanvasTexture;
  bloodSplatter: THREE.CanvasTexture;
  faces: {
    normal: THREE.CanvasTexture[];
    elderly: THREE.CanvasTexture;
    surgicalMask: THREE.CanvasTexture;
    spiral: THREE.CanvasTexture;
    grin: THREE.CanvasTexture;
    hollow: THREE.CanvasTexture;
    paleHorror: THREE.CanvasTexture;
    paperDoll: THREE.CanvasTexture;
    kuchisake: THREE.CanvasTexture;
    skinned: THREE.CanvasTexture;
    centipede: THREE.CanvasTexture;
    melted: THREE.CanvasTexture;
    stapled: THREE.CanvasTexture;
    tvFace: THREE.CanvasTexture;
    mannequin: THREE.CanvasTexture;
    cage: THREE.CanvasTexture;
    giantEye: THREE.CanvasTexture;
    wuchangHat: THREE.CanvasTexture;
  };
}

function drawTalismanPixels(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt = 0
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.fillStyle = '#c8a33a';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#8e1410';
  ctx.fillRect(-w * 0.25, -h * 0.4, w * 0.5, 3);
  ctx.fillRect(-2, -h * 0.42, 4, h * 0.8);
  ctx.fillRect(-w * 0.34, -h * 0.16, w * 0.68, 3);
  ctx.fillRect(-w * 0.28, h * 0.06, w * 0.56, 3);
  ctx.restore();
}

function makeRustedWall(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(101);
  // Grimy urban stainless steel apartment elevator interior (slightly brighter for contrast!)
  ctx.fillStyle = '#474f4c';
  ctx.fillRect(0, 0, 96, 96);
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const n = r();
      if (n < 0.12) ctx.fillStyle = '#3b4240';
      else if (n < 0.24) ctx.fillStyle = '#565f5b';
      else if (n < 0.28) ctx.fillStyle = '#4d3228';
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Vertical brushed grain + faint rust drips
  for (let i = 0; i < 16; i++) {
    const dx = Math.floor(r() * 96);
    ctx.fillStyle = 'rgba(72, 22, 18, 0.42)';
    ctx.fillRect(dx, 0, 1 + (i % 2), 18 + Math.floor(r() * 44));
  }
  ctx.fillStyle = '#1d201e';
  ctx.fillRect(0, 0, 2, 96);
  ctx.fillRect(94, 0, 2, 96);
  ctx.fillRect(0, 48, 96, 1);
  return c;
}

function makeElevatorDoor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 192);
  const r = rng(202);
  ctx.fillStyle = '#515753';
  ctx.fillRect(0, 0, 96, 192);

  for (let y = 0; y < 192; y++) {
    for (let x = 0; x < 96; x++) {
      const v = r();
      if (v < 0.14) ctx.fillStyle = '#424844';
      else if (v < 0.26) ctx.fillStyle = '#5f6762';
      else if (y > 152 && v < 0.36) ctx.fillStyle = '#36241f';
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Smeared bloody handprint + claw drag marks down the right door seam!
  ctx.fillStyle = 'rgba(130, 12, 12, 0.82)';
  ctx.fillRect(54, 72, 13, 16);
  ctx.fillRect(51, 56, 3, 18);
  ctx.fillRect(56, 52, 3, 21);
  ctx.fillRect(61, 54, 3, 19);
  ctx.fillRect(66, 60, 3, 14);
  ctx.fillRect(69, 75, 4, 9);
  ctx.fillRect(56, 88, 2, 22);
  ctx.fillRect(63, 88, 2, 28);

  // Subtle weathered diagonal caution scuffs
  ctx.fillStyle = '#1f1d1b';
  ctx.fillRect(91, 0, 5, 192);
  ctx.fillStyle = '#381310';
  ctx.fillRect(88, 0, 3, 192);
  return c;
}

function makeCorridorFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(303);
  // Crisp brighter institutional gray-olive apartment tile so dark/light outfits pop!
  ctx.fillStyle = '#6f7368';
  ctx.fillRect(0, 0, 96, 96);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const dark = (tx + ty) % 2 === 0;
      ctx.fillStyle = dark ? '#5b6157' : '#85887b';
      ctx.fillRect(tx * 24 + 1, ty * 24 + 1, 22, 22);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = r() > 0.5 ? '#3e423b' : '#9c9e90';
        ctx.fillRect(tx * 24 + 2 + Math.floor(r() * 20), ty * 24 + 2 + Math.floor(r() * 20), 1, 1);
      }
    }
  }
  // Subtle dark grime scuff (keeps floor clean so mimic blood splatters pop!)
  ctx.fillStyle = 'rgba(34, 32, 28, 0.22)';
  ctx.fillRect(28, 30, 18, 16);
  return c;
}

function makeCorridorWall(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(404);
  // Grimy 90s apartment hallway plaster (bright cream-gray top for high silhouette contrast!)
  ctx.fillStyle = '#8b8a7d';
  ctx.fillRect(0, 0, 96, 58);
  ctx.fillStyle = '#475049';
  ctx.fillRect(0, 58, 96, 38);
  ctx.fillStyle = '#252a26';
  ctx.fillRect(0, 56, 96, 3);
  ctx.fillRect(0, 90, 96, 6);

  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const n = r();
      if (y < 58) {
        if (n < 0.1) ctx.fillStyle = '#757468';
        else if (n < 0.16) ctx.fillStyle = '#999789';
        else continue;
      } else {
        if (n < 0.14) ctx.fillStyle = '#38403a';
        else if (n < 0.2) ctx.fillStyle = '#535d55';
        else continue;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Subtle vertical damp & rust streaks
  for (let i = 0; i < 8; i++) {
    const sx = Math.floor(r() * 96);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(82, 18, 16, 0.22)' : 'rgba(32, 32, 26, 0.28)';
    ctx.fillRect(sx, 0, 2, 16 + Math.floor(r() * 34));
  }
  return c;
}

function makeCorridorCeiling(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#4b4e48';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#242622';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 32, 32);
  ctx.strokeRect(32, 0, 32, 32);
  ctx.strokeRect(0, 32, 32, 32);
  ctx.strokeRect(32, 32, 32, 32);
  return c;
}

function makeElevatorFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#2a2b29';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = '#3a3b38';
      ctx.fillRect(x + 1, y + 3, 4, 1);
      ctx.fillRect(x + 5, y + 5, 1, 2);
    }
  }
  return c;
}

function makeHazardStripe(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 16);
  ctx.fillStyle = '#d19e24';
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = '#1b1917';
  for (let x = -16; x < 80; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x + 6, 16);
    ctx.lineTo(x + 14, 0);
    ctx.lineTo(x + 8, 0);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

function makeAptDoor(damaged = false): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 192);
  // Grimy urban metal-slate apartment door (normal) vs blood-splattered crimson 404 door (ambush)
  ctx.fillStyle = damaged ? '#471513' : '#4a524f';
  ctx.fillRect(0, 0, 96, 192);
  ctx.strokeStyle = '#1a1c1b';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 90, 186);

  // Recessed steel panels
  ctx.strokeStyle = damaged ? '#290908' : '#2d3330';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 22, 68, 60);
  ctx.strokeRect(14, 96, 68, 72);

  // Room plate
  ctx.fillStyle = '#cfc5ad';
  ctx.fillRect(36, 10, 24, 11);
  ctx.fillStyle = '#1b1917';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(damaged ? '404' : '402', 48, 19);

  // Peephole & handle
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(48, 46, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#adb0a4';
  ctx.fillRect(72, 94, 7, 22);
  ctx.fillRect(62, 103, 15, 4);

  if (damaged) {
    // Talisman + violent crimson claw/blood smear
    drawTalismanPixels(ctx, 24, 58, 18, 48, -0.18);
    ctx.strokeStyle = '#120202';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(20 + i * 14, 48);
      ctx.lineTo(44 + i * 12, 145);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(130, 8, 8, 0.85)';
    ctx.fillRect(28, 128, 42, 12);
    ctx.fillRect(38, 140, 4, 34);
    ctx.fillRect(54, 140, 6, 40);
  }
  return c;
}

function makeTalismanTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 96);
  ctx.clearRect(0, 0, 32, 96);
  drawTalismanPixels(ctx, 2, 2, 28, 92, 0);
  return c;
}

function makeDoubleHappyTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#b51210';
  const drawHalf = (ox: number) => {
    ctx.fillRect(ox + 2, 12, 20, 4);
    ctx.fillRect(ox + 10, 4, 4, 24);
    ctx.fillRect(ox + 0, 22, 24, 4);
    ctx.fillRect(ox + 3, 28, 18, 12);
    ctx.fillStyle = '#180404';
    ctx.fillRect(ox + 7, 32, 10, 4);
    ctx.fillStyle = '#b51210';
    ctx.fillRect(ox + 1, 44, 22, 4);
    ctx.fillRect(ox + 3, 50, 18, 10);
    ctx.fillStyle = '#180404';
    ctx.fillRect(ox + 7, 53, 10, 4);
    ctx.fillStyle = '#b51210';
  };
  drawHalf(6);
  drawHalf(34);
  ctx.fillRect(28, 22, 8, 4);
  ctx.fillRect(28, 44, 8, 4);
  return c;
}

function makeExitSign(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 32);
  ctx.fillStyle = '#113020';
  ctx.fillRect(0, 0, 96, 32);
  ctx.strokeStyle = '#53c987';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 92, 28);
  ctx.fillStyle = '#7dffb5';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('非常口', 48, 17);
  return c;
}

function makeSafetyPlaque(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(96, 112);
  ctx.fillStyle = '#1d201e';
  ctx.fillRect(0, 0, 96, 112);
  ctx.strokeStyle = '#7c8580';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 90, 106);
  ctx.fillStyle = '#c89b2b';
  ctx.fillRect(8, 8, 80, 22);
  ctx.fillStyle = '#141514';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('緊急運行', 48, 23);
  ctx.fillStyle = '#dad7cc';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('定員 15 名', 48, 52);
  ctx.fillStyle = '#d92822';
  ctx.font = 'bold 16px serif';
  ctx.fillText('偽 人 禁 入', 48, 78);
  ctx.fillStyle = '#8b9490';
  ctx.font = '9px monospace';
  ctx.fillText('50F -> 1F', 48, 98);
  return c;
}

function makeLobbyFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#dcd3c2';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e5ddd0' : '#c4b8a4';
      ctx.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  }
  return c;
}

function makeJossPaper(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  ctx.fillStyle = '#d9b54a';
  ctx.fillRect(2, 3, 12, 10);
  ctx.fillStyle = '#f0d878';
  ctx.fillRect(5, 5, 6, 6);
  ctx.fillStyle = '#8a611b';
  ctx.fillRect(6, 6, 4, 4);
  return c;
}

function makeLanternTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 32);
  ctx.fillStyle = '#b81a14';
  ctx.fillRect(0, 0, 32, 32);
  for (let y = 0; y < 32; y += 6) {
    ctx.fillStyle = '#6e0c09';
    ctx.fillRect(0, y, 32, 1);
  }
  ctx.fillStyle = '#140808';
  ctx.font = 'bold 14px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('奠', 16, 17);
  return c;
}

function makeBloodSplatter(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(888);
  ctx.clearRect(0, 0, 64, 64);
  // Dripping wet gore splatter decal revealed on mimic chest/collar!
  ctx.fillStyle = '#8f0707';
  ctx.beginPath();
  ctx.ellipse(32, 14, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const bx = 10 + Math.floor(r() * 44);
    const bl = 14 + Math.floor(r() * 42);
    ctx.fillStyle = i % 3 === 0 ? '#4d0202' : '#a80808';
    ctx.fillRect(bx, 12, 2 + (i % 3), bl);
  }
  return c;
}

// ---------- CRISP READABLE 64x64 NORMAL HUMAN FACES ----------

function makeNormalFace(glasses = false, mask = false): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);

  // Soft healthy warm eyebrow & eye clarity
  ctx.fillStyle = '#241b16';
  ctx.fillRect(14, 20, 12, 3);
  ctx.fillRect(38, 20, 12, 3);

  // Clear bright white sclera & dark iris with catchlight
  for (const ex of [20, 44]) {
    ctx.fillStyle = '#f8f5ef';
    ctx.fillRect(ex - 6, 25, 12, 6);
    ctx.fillStyle = '#221712';
    ctx.fillRect(ex - 3, 25, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex - 2, 26, 2, 2);
    ctx.fillStyle = '#1d1410';
    ctx.fillRect(ex - 6, 24, 12, 2);
  }

  // Subtle nose & rosy cheek warmth
  ctx.fillStyle = 'rgba(220, 115, 108, 0.28)';
  ctx.fillRect(12, 35, 8, 5);
  ctx.fillRect(44, 35, 8, 5);
  ctx.fillStyle = 'rgba(130, 82, 58, 0.45)';
  ctx.fillRect(30, 32, 4, 8);

  if (mask) {
    // Clean white surgical mask (Kuchisake-onna disguise before slipping!)
    ctx.fillStyle = '#eaeef0';
    ctx.fillRect(12, 39, 40, 20);
    ctx.fillStyle = '#c2cdd4';
    ctx.fillRect(12, 45, 40, 2);
    ctx.fillRect(12, 51, 40, 2);
    ctx.fillStyle = '#dce2e6';
    ctx.fillRect(4, 42, 8, 2);
    ctx.fillRect(52, 42, 8, 2);
  } else {
    ctx.fillStyle = '#9c524a';
    ctx.fillRect(24, 48, 16, 4);
    ctx.fillStyle = '#c9786e';
    ctx.fillRect(26, 49, 12, 2);
  }

  if (glasses) {
    ctx.strokeStyle = '#18191c';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 23, 16, 10);
    ctx.strokeRect(36, 23, 16, 10);
    ctx.fillStyle = '#18191c';
    ctx.fillRect(28, 27, 8, 2);
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makeElderlyFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(110, 78, 60, 0.35)';
  ctx.fillRect(18, 16, 28, 2);
  ctx.fillRect(18, 38, 2, 12);
  ctx.fillRect(44, 38, 2, 12);
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(15, 26, 10, 5);
  ctx.fillRect(39, 26, 10, 5);
  ctx.fillStyle = '#2a201b';
  ctx.fillRect(18, 26, 5, 5);
  ctx.fillRect(42, 26, 5, 5);
  ctx.fillStyle = '#8e5a50';
  ctx.fillRect(24, 48, 16, 4);
  return finalizePixelTex(c, 1, 1, true);
}

// ---------- 96x96 EXTREME GORE & NIGHTMARE HORROR FACES ----------

function makeSpiralFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(901);
  ctx.clearRect(0, 0, 96, 96);
  // Torn crimson flesh crater
  ctx.fillStyle = '#700808';
  ctx.beginPath();
  ctx.arc(48, 46, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090203';
  ctx.beginPath();
  ctx.arc(48, 46, 38, 0, Math.PI * 2);
  ctx.fill();
  // Bone-white sharp spiral cutting deep into skull
  ctx.strokeStyle = '#efe4cf';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 11; a += 0.14) {
    const rad = a * 1.05;
    const x = 48 + Math.cos(a) * rad;
    const y = 46 + Math.sin(a) * rad;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Trapped bloodshot eyes staring out from inside the vortex rings
  const eyes = [[30, 26], [66, 30], [26, 54], [64, 58], [48, 18], [48, 46], [36, 70]];
  eyes.forEach(([ex, ey]) => {
    ctx.fillStyle = '#fff0e6';
    ctx.fillRect(ex - 4, ey - 3, 8, 5);
    ctx.fillStyle = '#d10d0d';
    ctx.fillRect(ex - 2, ey - 2, 4, 3);
    ctx.fillStyle = '#050000';
    ctx.fillRect(ex - 1, ey - 1, 2, 2);
  });
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#a80909' : '#4a0202';
    ctx.fillRect(16 + i * 5 + Math.floor(r() * 3), 72, 3, 12 + Math.floor(r() * 14));
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makePaperDollFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(902);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#e5dfd2';
  ctx.beginPath();
  ctx.ellipse(48, 48, 39, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cracked porcelain splits leaking dark crimson
  ctx.strokeStyle = '#240505';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 8); ctx.lineTo(38, 25); ctx.lineTo(31, 40);
  ctx.moveTo(70, 14); ctx.lineTo(62, 34); ctx.lineTo(75, 48);
  ctx.stroke();
  for (const ex of [29, 67]) {
    ctx.fillStyle = '#2d0303';
    ctx.fillRect(ex - 12, 25, 24, 18);
    ctx.fillStyle = '#040000';
    ctx.fillRect(ex - 9, 28, 18, 12);
    ctx.fillStyle = '#fff0e6';
    ctx.fillRect(ex - 3, 32, 6, 5);
    ctx.fillStyle = '#eb0f0a';
    ctx.fillRect(ex - 1, 33, 3, 3);
    ctx.fillStyle = '#8f0606';
    ctx.fillRect(ex - 5, 43, 3, 10 + Math.floor(r() * 12));
    ctx.fillRect(ex + 3, 43, 2, 8 + Math.floor(r() * 10));
  }
  ctx.fillStyle = '#c41414';
  ctx.beginPath();
  ctx.arc(20, 52, 9, 0, Math.PI * 2);
  ctx.arc(76, 52, 9, 0, Math.PI * 2);
  ctx.fill();
  // Split grin packed with needle teeth
  ctx.fillStyle = '#3d0202';
  ctx.beginPath();
  ctx.moveTo(6, 58); ctx.quadraticCurveTo(48, 98, 90, 58); ctx.quadraticCurveTo(48, 68, 6, 58);
  ctx.fill();
  ctx.fillStyle = '#060000';
  ctx.beginPath();
  ctx.moveTo(11, 61); ctx.quadraticCurveTo(48, 92, 85, 61); ctx.quadraticCurveTo(48, 70, 11, 61);
  ctx.fill();
  for (let x = 15; x <= 79; x += 5) {
    const cv = Math.sin(((x - 15) / 64) * Math.PI) * 11;
    ctx.fillStyle = x % 10 === 0 ? '#e3d4b8' : '#ffffff';
    ctx.fillRect(x, 62 + Math.floor(cv * 0.25), 3, 8 + (x % 4));
    ctx.fillRect(x + 1, 78 + Math.floor(cv * 0.5) - 6, 3, 8);
  }
  ctx.fillStyle = '#9c0505';
  ctx.fillRect(30, 80, 4, 15);
  ctx.fillRect(58, 79, 5, 16);
  return finalizePixelTex(c, 1, 1, true);
}

function makeKuchisakeFace(): THREE.CanvasTexture {
  // Japanese Slit-Mouth Woman (裂口剪刀女) — bloody ear-to-ear carved cheeks!
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#dfd8cc';
  ctx.beginPath();
  ctx.ellipse(48, 46, 39, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wild bloodshot lidless eyes
  for (const ex of [30, 66]) {
    ctx.fillStyle = '#fff5f0';
    ctx.fillRect(ex - 11, 23, 22, 14);
    ctx.fillStyle = '#c41414';
    ctx.fillRect(ex - 10, 29, 20, 2);
    ctx.fillStyle = '#080101';
    ctx.fillRect(ex - 4, 25, 8, 9);
    ctx.fillStyle = '#ff2a1f';
    ctx.fillRect(ex - 1, 28, 2, 2);
  }
  // Brutal ear-to-ear slashed cheeks with exposed wet red gums
  ctx.fillStyle = '#9c0505';
  ctx.fillRect(2, 54, 92, 26);
  ctx.fillStyle = '#cf1515';
  ctx.fillRect(4, 57, 88, 20);
  ctx.fillStyle = '#1f0101';
  ctx.fillRect(10, 62, 76, 11);
  // Exposed white molars & blood dripping down chin
  for (let x = 14; x < 80; x += 6) {
    ctx.fillStyle = '#f2ece1';
    ctx.fillRect(x, 60, 4, 6);
    ctx.fillRect(x, 69, 4, 6);
  }
  for (let x = 12; x < 84; x += 9) {
    ctx.fillStyle = '#750303';
    ctx.fillRect(x, 76, 3, 18);
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makeSkinnedFace(): THREE.CanvasTexture {
  // Flayed raw-muscle gore face (剝皮生肉面) — pure body horror!
  const [c, ctx] = createCanvas(96, 96);
  const r = rng(904);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#8c0c0c';
  ctx.beginPath();
  ctx.ellipse(48, 48, 40, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wet glistening striated crimson & pale fascia muscle fibers
  for (let y = 10; y < 88; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#bd1c1c' : '#5e0505';
    ctx.fillRect(16 + Math.floor(Math.sin(y * 0.2) * 5), y, 64, 2);
    if (r() > 0.55) {
      ctx.fillStyle = '#e0b4a8';
      ctx.fillRect(22 + Math.floor(r() * 44), y, 10, 1);
    }
  }
  // Lidless bulging bare white eyeballs!
  for (const ex of [30, 66]) {
    ctx.fillStyle = '#290101';
    ctx.beginPath(); ctx.arc(ex, 34, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5ee';
    ctx.beginPath(); ctx.arc(ex, 34, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b51212';
    ctx.fillRect(ex - 11, 33, 22, 2);
    ctx.fillStyle = '#090000';
    ctx.beginPath(); ctx.arc(ex, 34, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Lipless clenched bloody skull teeth
  ctx.fillStyle = '#1f0202';
  ctx.fillRect(20, 60, 56, 20);
  for (let x = 22; x < 74; x += 6) {
    ctx.fillStyle = '#ede3cf';
    ctx.fillRect(x, 61, 4, 8);
    ctx.fillRect(x, 71, 4, 8);
  }
  ctx.fillStyle = '#ff4a4a';
  ctx.fillRect(24, 69, 48, 2);
  return finalizePixelTex(c, 1, 1, true);
}

function makeCentipedeFace(): THREE.CanvasTexture {
  // Vertical split face crammed with 3 stacked jaws & abyss eyes (多顎蟲口)!
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#cfc6b8';
  ctx.beginPath();
  ctx.ellipse(48, 48, 39, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  // Massive vertical bloody chasm tearing forehead straight to chin
  ctx.fillStyle = '#750404';
  ctx.beginPath();
  ctx.ellipse(48, 50, 26, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#050000';
  ctx.beginPath();
  ctx.ellipse(48, 50, 21, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  // 3 stacked horizontal rows of bloody teeth inside vertical chasm
  [26, 48, 70].forEach((jy) => {
    for (let x = 32; x <= 60; x += 5) {
      ctx.fillStyle = '#f2eadc';
      ctx.fillRect(x, jy - 4, 3, 5);
      ctx.fillRect(x, jy + 3, 3, 5);
    }
    ctx.fillStyle = '#b51210';
    ctx.fillRect(30, jy + 1, 36, 2);
  });
  // Pushed-apart staring eyes clinging to outer rims!
  for (const ex of [16, 80]) {
    ctx.fillStyle = '#fff0e6';
    ctx.fillRect(ex - 6, 30, 12, 12);
    ctx.fillStyle = '#120000';
    ctx.fillRect(ex - 2, 34, 4, 4);
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makeMeltedFace(): THREE.CanvasTexture {
  // Asymmetric melting bloody wax/flesh (融肉畸臉)
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#c4a895';
  ctx.beginPath();
  ctx.ellipse(48, 46, 37, 42, 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Dripping melted bloody cheeks & sagged skin folds
  ctx.fillStyle = '#870909';
  ctx.fillRect(16, 32, 6, 56);
  ctx.fillRect(58, 22, 12, 68);
  ctx.fillStyle = '#a8221e';
  ctx.fillRect(28, 48, 16, 44);
  // High normal right eye vs sagging drooping giant left eye hanging near chin!
  ctx.fillStyle = '#070101';
  ctx.fillRect(22, 22, 18, 14);
  ctx.fillStyle = '#fff0e8';
  ctx.fillRect(27, 25, 8, 8);
  ctx.fillStyle = '#090000';
  ctx.fillRect(30, 27, 3, 4);
  // Melted hanging left eye on cheek
  ctx.fillStyle = '#6e0505';
  ctx.fillRect(58, 30, 14, 34);
  ctx.fillStyle = '#fff5ee';
  ctx.beginPath(); ctx.arc(65, 64, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d11212';
  ctx.fillRect(61, 61, 8, 6);
  ctx.fillStyle = '#050000';
  ctx.fillRect(63, 62, 4, 4);
  // Slumped weeping gash mouth
  ctx.fillStyle = '#180101';
  ctx.beginPath(); ctx.ellipse(38, 72, 16, 12, -0.3, 0, Math.PI * 2); ctx.fill();
  return finalizePixelTex(c, 1, 1, true);
}

function makeStapledFace(): THREE.CanvasTexture {
  // Frankenstein mismatched rotting patches bolted with gleaming steel staples!
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  // Half rotting olive corpse, half pale pink raw patch
  ctx.fillStyle = '#8b9178';
  ctx.beginPath(); ctx.ellipse(48, 48, 39, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c48f88';
  ctx.fillRect(46, 8, 38, 80);
  // Heavy crimson seam down center + diagonal across cheek
  ctx.fillStyle = '#5c0505';
  ctx.fillRect(45, 6, 6, 84);
  ctx.fillRect(10, 44, 78, 5);
  // Gleaming metal surgical staples!
  ctx.fillStyle = '#dce2e8';
  for (let y = 14; y < 86; y += 10) {
    ctx.fillRect(39, y, 18, 3);
    ctx.fillStyle = '#380202';
    ctx.fillRect(44, y + 3, 8, 2);
    ctx.fillStyle = '#dce2e8';
  }
  for (let x = 18; x < 78; x += 12) {
    ctx.fillRect(x, 38, 3, 17);
  }
  // Mismatched eye sizes
  ctx.fillStyle = '#070202';
  ctx.fillRect(18, 22, 16, 14);
  ctx.fillStyle = '#fff5ee';
  ctx.fillRect(22, 26, 8, 6);
  ctx.fillStyle = '#080000';
  ctx.fillRect(25, 27, 3, 4);

  ctx.fillStyle = '#070202';
  ctx.fillRect(58, 16, 20, 22);
  ctx.fillStyle = '#ff2218';
  ctx.fillRect(66, 25, 5, 5);

  ctx.fillStyle = '#180202';
  ctx.fillRect(24, 64, 48, 14);
  ctx.fillStyle = '#e5dbc7';
  for (let x = 28; x < 68; x += 8) ctx.fillRect(x, 65, 5, 11);
  return finalizePixelTex(c, 1, 1, true);
}

function makeHollowFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = 'rgba(175, 160, 146, 0.85)';
  ctx.beginPath();
  ctx.ellipse(48, 46, 36, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const ex of [30, 66]) {
    ctx.fillStyle = '#4e0303';
    ctx.fillRect(ex - 12, 22, 24, 22);
    ctx.fillStyle = '#040000';
    ctx.fillRect(ex - 9, 25, 18, 16);
    ctx.fillStyle = '#8f0606';
    ctx.fillRect(ex - 7, 43, 5, 38);
    ctx.fillRect(ex + 3, 43, 6, 44);
    ctx.fillStyle = '#180101';
    ctx.fillRect(ex - 3, 43, 4, 30);
  }
  ctx.fillStyle = '#0b0101';
  ctx.fillRect(22, 66, 52, 16);
  ctx.fillStyle = '#dfd3bb';
  for (let x = 26; x < 70; x += 9) ctx.fillRect(x, 63, 3, 22);
  ctx.fillStyle = '#a80909';
  ctx.fillRect(36, 72, 24, 8);
  return finalizePixelTex(c, 1, 1, true);
}

function makePaleHorrorFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(96, 96);
  ctx.clearRect(0, 0, 96, 96);
  ctx.fillStyle = '#c2c4b8';
  ctx.beginPath(); ctx.ellipse(48, 45, 38, 42, 0, 0, Math.PI * 2); ctx.fill();
  // Dark bruised purple-black hanging ligature around jaw bottom
  ctx.fillStyle = 'rgba(48, 12, 28, 0.92)';
  ctx.fillRect(10, 76, 76, 15);
  ctx.fillStyle = '#1a020a';
  ctx.fillRect(14, 82, 68, 7);

  ctx.fillStyle = '#fff5ee';
  ctx.beginPath(); ctx.arc(29, 32, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b51212'; ctx.fillRect(19, 31, 20, 3);
  ctx.fillStyle = '#060101'; ctx.fillRect(27, 29, 5, 6);

  ctx.fillStyle = '#080101'; ctx.fillRect(58, 25, 20, 18);
  ctx.fillStyle = '#ff2218'; ctx.fillRect(67, 32, 4, 4);
  ctx.fillStyle = '#8f0606'; ctx.fillRect(64, 43, 5, 22);

  ctx.fillStyle = '#090908';
  ctx.fillRect(14, 3, 7, 34); ctx.fillRect(42, 0, 6, 38); ctx.fillRect(72, 4, 7, 42);

  ctx.fillStyle = '#400202';
  ctx.beginPath(); ctx.ellipse(48, 66, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#040000';
  ctx.beginPath(); ctx.ellipse(48, 66, 12, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfd3bb';
  ctx.fillRect(39, 51, 5, 5); ctx.fillRect(52, 51, 5, 5);
  return finalizePixelTex(c, 1, 1, true);
}

function makeTvStaticFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(991);
  ctx.fillStyle = '#1b1d1c';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#aeb6b0';
  ctx.fillRect(5, 5, 54, 54);
  for (let y = 5; y < 59; y += 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(5, y, 54, 1);
    for (let x = 5; x < 59; x += 3) {
      if (r() > 0.78) {
        ctx.fillStyle = '#e8ece9';
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }
  // Distorted analog screaming face + bleeding glass cracks
  ctx.fillStyle = '#080505';
  ctx.fillRect(17, 17, 10, 14);
  ctx.fillRect(37, 17, 10, 14);
  ctx.fillRect(22, 36, 20, 18);
  ctx.fillStyle = '#b50e0e';
  ctx.fillRect(20, 31, 3, 22);
  ctx.fillRect(41, 31, 4, 24);
  ctx.fillRect(28, 44, 8, 12);
  return finalizePixelTex(c, 1, 1, true);
}

function makeMannequinFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#ebe6da';
  ctx.beginPath(); ctx.ellipse(32, 32, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
  // Cracks + crimson smeared handprint + glowing red eye pits
  ctx.strokeStyle = '#201815';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(30, 26); ctx.lineTo(44, 52); ctx.stroke();
  ctx.fillStyle = '#0c0202';
  ctx.fillRect(16, 22, 11, 8);
  ctx.fillRect(37, 22, 11, 8);
  ctx.fillStyle = '#ff1c14';
  ctx.fillRect(20, 25, 3, 3);
  ctx.fillRect(41, 25, 3, 3);
  ctx.fillStyle = 'rgba(165, 10, 10, 0.72)';
  ctx.fillRect(10, 36, 18, 14);
  ctx.fillRect(14, 50, 4, 10);
  ctx.fillRect(22, 50, 3, 8);
  return finalizePixelTex(c, 1, 1, true);
}

function makeCageTex(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#090303';
  ctx.fillRect(0, 0, 64, 64);
  // Glowing red eyes peering between rusted prison bars!
  const eyes = [[16, 18], [44, 22], [28, 36], [52, 40], [18, 48]];
  eyes.forEach(([ex, ey]) => {
    ctx.fillStyle = '#fff0e6'; ctx.fillRect(ex - 3, ey - 2, 6, 4);
    ctx.fillStyle = '#ff1810'; ctx.fillRect(ex - 1, ey - 1, 3, 2);
  });
  ctx.fillStyle = '#47261c';
  for (let x = 2; x < 64; x += 12) ctx.fillRect(x, 0, 5, 64);
  for (let y = 4; y < 64; y += 16) ctx.fillRect(0, y, 64, 4);
  ctx.fillStyle = '#8f0a0a';
  ctx.fillRect(14, 34, 4, 30);
  ctx.fillRect(50, 18, 5, 46);
  return finalizePixelTex(c, 1, 1, true);
}

function makeGiantEyeTex(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#ebd4c9';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#7d0808' : '#b81210';
    for (let d = 14; d < 32; d++) {
      ctx.fillRect(Math.round(32 + Math.cos(a + Math.sin(d * 0.45) * 0.12) * d), Math.round(32 + Math.sin(a) * d), 2, 1);
    }
  }
  ctx.fillStyle = '#3b0202';
  ctx.beginPath(); ctx.arc(32, 32, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e01c12';
  ctx.beginPath(); ctx.arc(32, 32, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#050000';
  ctx.beginPath(); ctx.ellipse(32, 32, 4, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff5ee';
  ctx.fillRect(26, 24, 3, 4);
  return finalizePixelTex(c, 1, 1, true);
}

function makeWuchangHatTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 64);
  ctx.fillStyle = '#121210';
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = '#d4c9aa';
  ctx.fillRect(10, 4, 12, 56);
  ctx.fillStyle = '#9c1210';
  ctx.font = 'bold 11px serif';
  ctx.textAlign = 'center';
  ['一', '見', '生', '財'].forEach((ch, idx) => ctx.fillText(ch, 16, 15 + idx * 13));
  return c;
}

export function buildTextureLibrary(): TextureLibrary {
  return {
    rustedWall: finalizePixelTex(makeRustedWall(), 1, 1, true),
    elevatorDoor: finalizePixelTex(makeElevatorDoor(), 1, 1, true),
    corridorFloor: finalizePixelTex(makeCorridorFloor(), 4, 14, true),
    corridorWall: finalizePixelTex(makeCorridorWall(), 8, 1, true),
    corridorCeiling: finalizePixelTex(makeCorridorCeiling(), 3, 9, true),
    elevatorFloor: finalizePixelTex(makeElevatorFloor(), 2, 2, true),
    hazardStripe: finalizePixelTex(makeHazardStripe(), 1, 1, true),
    aptDoor: finalizePixelTex(makeAptDoor(false), 1, 1, true),
    aptDoorDamaged: finalizePixelTex(makeAptDoor(true), 1, 1, true),
    talisman: finalizePixelTex(makeTalismanTex(), 1, 1, true),
    doubleHappy: finalizePixelTex(makeDoubleHappyTex(), 1, 1, true),
    exitSign: finalizePixelTex(makeExitSign(), 1, 1, true),
    safetyPlaque: finalizePixelTex(makeSafetyPlaque(), 1, 1, true),
    lobbyFloor: finalizePixelTex(makeLobbyFloor(), 4, 5, true),
    jossPaper: finalizePixelTex(makeJossPaper(), 1, 1, true),
    lanternTex: finalizePixelTex(makeLanternTex(), 1, 1, true),
    bloodSplatter: finalizePixelTex(makeBloodSplatter(), 1, 1, true),
    faces: {
      normal: [makeNormalFace(false, false), makeNormalFace(true, false), makeNormalFace(false, false)],
      elderly: makeElderlyFace(),
      surgicalMask: makeNormalFace(false, true),
      spiral: makeSpiralFace(),
      grin: makePaperDollFace(),
      hollow: makeHollowFace(),
      paleHorror: makePaleHorrorFace(),
      paperDoll: makePaperDollFace(),
      kuchisake: makeKuchisakeFace(),
      skinned: makeSkinnedFace(),
      centipede: makeCentipedeFace(),
      melted: makeMeltedFace(),
      stapled: makeStapledFace(),
      tvFace: makeTvStaticFace(),
      mannequin: makeMannequinFace(),
      cage: makeCageTex(),
      giantEye: makeGiantEyeTex(),
      wuchangHat: finalizePixelTex(makeWuchangHatTex(), 1, 1, true),
    },
  };
}
