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
  faces: {
    normal: THREE.CanvasTexture[];
    elderly: THREE.CanvasTexture;
    spiral: THREE.CanvasTexture;
    grin: THREE.CanvasTexture;
    hollow: THREE.CanvasTexture;
    paleHorror: THREE.CanvasTexture;
    paperDoll: THREE.CanvasTexture;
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
  // Aged paper fringe / dark border
  ctx.fillStyle = '#9c7822';
  ctx.fillRect(-w / 2, -h / 2, w, 2);
  ctx.fillRect(-w / 2, h / 2 - 2, w, 2);
  // Cinnabar red talisman strokes
  ctx.fillStyle = '#8e1410';
  ctx.fillRect(-w * 0.25, -h * 0.4, w * 0.5, 3);
  ctx.fillRect(-2, -h * 0.42, 4, h * 0.8);
  ctx.fillRect(-w * 0.34, -h * 0.18, w * 0.68, 3);
  ctx.fillRect(-w * 0.28, h * 0.04, w * 0.56, 3);
  ctx.fillRect(-w * 0.32, h * 0.24, w * 0.2, 3);
  ctx.fillRect(w * 0.12, h * 0.24, w * 0.2, 3);
  ctx.restore();
}

function makeRustedWall(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(101);
  ctx.fillStyle = '#262b26';
  ctx.fillRect(0, 0, 64, 64);

  // Peeling paint patches & oxidized rust pixel noise
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = r();
      if (n < 0.14) ctx.fillStyle = '#332219';
      else if (n < 0.28) ctx.fillStyle = '#1b1f1b';
      else if (n < 0.36) ctx.fillStyle = '#343b34';
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Rust drips from top seam
  for (let i = 0; i < 12; i++) {
    const dx = Math.floor(r() * 64);
    const len = 10 + Math.floor(r() * 34);
    ctx.fillStyle = i % 2 === 0 ? '#422014' : '#2d150d';
    ctx.fillRect(dx, 0, 1 + (i % 2), len);
  }
  // Seam borders
  ctx.fillStyle = '#111210';
  ctx.fillRect(0, 0, 1, 64);
  ctx.fillRect(63, 0, 1, 64);
  ctx.fillRect(0, 32, 64, 1);
  // Subtle grime at bottom
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(0, 50, 64, 14);
  return c;
}

function makeElevatorDoor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 128);
  const r = rng(202);
  ctx.fillStyle = '#34332d';
  ctx.fillRect(0, 0, 64, 128);

  // Vertical grime streaks & peeling dark-green lacquer
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 64; x++) {
      const v = r();
      const shade = Math.floor((x / 64) * 14);
      if (y > 98 && v < 0.45) ctx.fillStyle = '#26140e';
      else if (v < 0.16) ctx.fillStyle = '#241b16';
      else if (v < 0.28) ctx.fillStyle = '#404038';
      else if (v < 0.34) ctx.fillStyle = '#1f221d';
      else continue;
      ctx.fillRect(x, y, 1, 1);
      if (shade > 9 && v > 0.72) {
        ctx.fillStyle = '#49463c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Bloody smeared handprint on the inner door side!
  ctx.fillStyle = 'rgba(115, 14, 12, 0.78)';
  ctx.fillRect(34, 52, 9, 10);
  ctx.fillRect(32, 43, 2, 10);
  ctx.fillRect(35, 40, 2, 12);
  ctx.fillRect(38, 41, 2, 11);
  ctx.fillRect(41, 44, 2, 9);
  ctx.fillRect(44, 53, 3, 6);
  ctx.fillRect(36, 62, 1, 11);
  ctx.fillRect(40, 62, 1, 15);

  // Crossed yellow Daoist talismans slapped near meeting edge
  drawTalismanPixels(ctx, 30, 18, 12, 34, -0.09);
  drawTalismanPixels(ctx, 20, 30, 11, 30, 0.22);

  // Rusted dark steel rubber bumper
  ctx.fillStyle = '#120d0c';
  ctx.fillRect(60, 0, 4, 128);
  ctx.fillStyle = '#4b2316';
  ctx.fillRect(57, 0, 3, 128);
  return c;
}

function makeCorridorFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(303);
  ctx.fillStyle = '#3b3c34';
  ctx.fillRect(0, 0, 64, 64);

  // Classic 80s Hong Kong/Taiwan green-cream mosaic terrazzo grid
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const dark = (tx + ty) % 2 === 0;
      ctx.fillStyle = dark ? '#343b31' : '#565548';
      ctx.fillRect(tx * 16 + 1, ty * 16 + 1, 14, 14);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = r() > 0.5 ? '#20221c' : '#6c6857';
        ctx.fillRect(tx * 16 + 1 + Math.floor(r() * 14), ty * 16 + 1 + Math.floor(r() * 14), 1, 1);
      }
    }
  }
  // Dried dark rust/blood water puddle stain
  ctx.fillStyle = 'rgba(42, 12, 10, 0.42)';
  ctx.fillRect(18, 22, 16, 12);
  ctx.fillRect(22, 19, 10, 18);
  return c;
}

function makeCorridorWall(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(404);
  // Damp aged plaster top + dark teal-olive painted wainscoting bottom
  ctx.fillStyle = '#5c584a';
  ctx.fillRect(0, 0, 64, 40);
  ctx.fillStyle = '#253129';
  ctx.fillRect(0, 40, 64, 24);
  ctx.fillStyle = '#151916';
  ctx.fillRect(0, 39, 64, 2);
  ctx.fillRect(0, 59, 64, 5);

  // Damp mold & dripping dark streaks
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = r();
      if (y < 40) {
        if (n < 0.14) ctx.fillStyle = '#3f3d32';
        else if (n < 0.22) ctx.fillStyle = '#6c6654';
        else if (n < 0.25 && y < 18) ctx.fillStyle = '#22211b';
        else continue;
      } else {
        if (n < 0.18) ctx.fillStyle = '#18211b';
        else if (n < 0.25) ctx.fillStyle = '#31231c';
        else continue;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Water stains running down
  for (let i = 0; i < 8; i++) {
    const sx = Math.floor(r() * 64);
    ctx.fillStyle = 'rgba(20, 18, 12, 0.45)';
    ctx.fillRect(sx, 0, 2, 12 + Math.floor(r() * 26));
  }
  return c;
}

function makeCorridorCeiling(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(505);
  ctx.fillStyle = '#282722';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = r() > 0.5 ? '#1b1a16' : '#36342c';
    ctx.fillRect(Math.floor(r() * 64), Math.floor(r() * 64), 2, 2);
  }
  ctx.strokeStyle = '#12110e';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 32, 32);
  ctx.strokeRect(32, 0, 32, 32);
  ctx.strokeRect(0, 32, 32, 32);
  ctx.strokeRect(32, 32, 32, 32);
  return c;
}

function makeElevatorFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(606);
  ctx.fillStyle = '#1a1917';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = '#2c2924';
      ctx.fillRect(x + 1, y + 3, 4, 1);
      ctx.fillRect(x + 5, y + 5, 1, 2);
    }
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = r() > 0.7 ? '#3d1c16' : '#10100e';
    ctx.fillRect(Math.floor(r() * 64), Math.floor(r() * 64), 1, 1);
  }
  return c;
}

function makeHazardStripe(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 16);
  ctx.fillStyle = '#9c711c';
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = '#181412';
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
  const [c, ctx] = createCanvas(64, 128);
  const r = rng(damaged ? 707 : 708);
  // Old red-brown lacquered Taiwanese/HK wooden apartment door
  ctx.fillStyle = damaged ? '#3b1512' : '#4a1d17';
  ctx.fillRect(0, 0, 64, 128);

  // Wood grain pixel noise
  for (let x = 0; x < 64; x += 2) {
    ctx.fillStyle = r() > 0.5 ? '#2d110e' : '#56241d';
    ctx.fillRect(x, 0, 1, 128);
  }

  // Dark outer iron grille frame
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 60, 124);

  // Recessed wooden panels
  ctx.strokeStyle = '#240b09';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 14, 44, 40);
  ctx.strokeRect(10, 64, 44, 48);

  // Inverted red diamond "福" paper on normal doors
  ctx.save();
  ctx.translate(32, 34);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#a31b15';
  ctx.fillRect(-7, -7, 14, 14);
  ctx.fillStyle = '#d4a63e';
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();

  // Room number plate
  ctx.fillStyle = '#b9ab84';
  ctx.fillRect(24, 5, 16, 7);
  ctx.fillStyle = '#1a110e';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(damaged ? '404' : '402', 32, 11);

  // Brass handle + peephole
  ctx.fillStyle = '#0c0808';
  ctx.fillRect(30, 22, 4, 4);
  ctx.fillStyle = '#9c8346';
  ctx.fillRect(48, 62, 5, 16);
  ctx.fillRect(42, 68, 10, 3);

  // Slapped yellow talisman on damaged 404 ambush door
  if (damaged) {
    drawTalismanPixels(ctx, 18, 42, 14, 38, -0.18);
    drawTalismanPixels(ctx, 30, 48, 13, 34, 0.25);
    // Deep bloody claw scratches tearing through
    ctx.strokeStyle = '#0c0303';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(12 + i * 9, 32);
      ctx.lineTo(28 + i * 8, 96);
      ctx.stroke();
    }
  }
  return c;
}

function makeTalismanTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 96);
  ctx.clearRect(0, 0, 32, 96);
  drawTalismanPixels(ctx, 2, 2, 28, 92, 0);
  // Subtle tattered bottom edge
  ctx.clearRect(4, 90, 4, 6);
  ctx.clearRect(19, 89, 5, 7);
  return c;
}

function makeDoubleHappyTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#a81210';
  // Pixelated iconic 囍 silhouette
  const drawHalf = (ox: number) => {
    ctx.fillRect(ox + 2, 12, 20, 4);
    ctx.fillRect(ox + 10, 4, 4, 24);
    ctx.fillRect(ox + 0, 22, 24, 4);
    ctx.fillRect(ox + 3, 28, 18, 12);
    ctx.fillStyle = '#180404';
    ctx.fillRect(ox + 7, 32, 10, 4);
    ctx.fillStyle = '#a81210';
    ctx.fillRect(ox + 1, 44, 22, 4);
    ctx.fillRect(ox + 3, 50, 18, 10);
    ctx.fillStyle = '#180404';
    ctx.fillRect(ox + 7, 53, 10, 4);
    ctx.fillStyle = '#a81210';
  };
  drawHalf(6);
  drawHalf(34);
  ctx.fillRect(28, 22, 8, 4);
  ctx.fillRect(28, 44, 8, 4);
  // Blood drips below 囍
  ctx.fillRect(10, 60, 2, 4);
  ctx.fillRect(42, 60, 2, 4);
  return c;
}

function makeExitSign(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 24);
  ctx.fillStyle = '#12291c';
  ctx.fillRect(0, 0, 64, 24);
  ctx.strokeStyle = '#388557';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 62, 22);
  ctx.fillStyle = '#6cf0a2';
  ctx.font = 'bold 13px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('安全出口', 32, 12);
  return c;
}

function makeSafetyPlaque(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 80);
  // Yellow weathered Daoist noticeboard warning
  ctx.fillStyle = '#201912';
  ctx.fillRect(0, 0, 64, 80);
  ctx.strokeStyle = '#73582c';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 60, 76);
  drawTalismanPixels(ctx, 18, 6, 28, 28, 0);
  ctx.fillStyle = '#d4aa48';
  ctx.font = 'bold 9px serif';
  ctx.textAlign = 'center';
  ctx.fillText('鬼樓限乘十五', 32, 46);
  ctx.fillStyle = '#c42b23';
  ctx.font = 'bold 11px serif';
  ctx.fillText('陰客禁入', 32, 60);
  ctx.fillStyle = '#8b8372';
  ctx.font = '6px monospace';
  ctx.fillText('50F -> 1F', 32, 72);
  return c;
}

function makeLobbyFloor(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#c9bfae';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#d8ceb9' : '#b2a690';
      ctx.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  }
  return c;
}

function makeJossPaper(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  ctx.fillStyle = '#d9b54a';
  ctx.fillRect(2, 3, 12, 10);
  // Iconic square foil center of Chinese spirit money (金紙/冥紙)
  ctx.fillStyle = '#f0d878';
  ctx.fillRect(5, 5, 6, 6);
  ctx.fillStyle = '#8a611b';
  ctx.fillRect(6, 6, 4, 4);
  return c;
}

function makeLanternTex(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 32);
  ctx.fillStyle = '#b01812';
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

// ---------- PS1 LOW-RES PIXEL FACES (32x32 / 64x64) ----------

function makeNormalFace(glasses = false): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(32, 32);
  ctx.clearRect(0, 0, 32, 32);
  // Shadowed eye sockets (classic PS1 tired grim shading)
  ctx.fillStyle = 'rgba(40, 26, 20, 0.45)';
  ctx.fillRect(8, 12, 6, 4);
  ctx.fillRect(18, 12, 6, 4);
  // Brows
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(8, 11, 5, 1);
  ctx.fillRect(19, 11, 5, 1);
  // Eyes
  ctx.fillStyle = '#e8dfd3';
  ctx.fillRect(9, 13, 4, 2);
  ctx.fillRect(19, 13, 4, 2);
  ctx.fillStyle = '#120d0b';
  ctx.fillRect(10, 13, 2, 2);
  ctx.fillRect(20, 13, 2, 2);
  // Nose shadow
  ctx.fillStyle = 'rgba(55, 34, 24, 0.52)';
  ctx.fillRect(15, 16, 2, 4);
  // Calm grim mouth
  ctx.fillStyle = '#5c302c';
  ctx.fillRect(12, 23, 8, 2);

  if (glasses) {
    ctx.strokeStyle = '#111010';
    ctx.lineWidth = 1;
    ctx.strokeRect(7.5, 12.5, 7, 4);
    ctx.strokeRect(17.5, 12.5, 7, 4);
    ctx.fillRect(14, 14, 4, 1);
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makeElderlyFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(32, 32);
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(70, 50, 38, 0.42)';
  ctx.fillRect(9, 9, 14, 1);
  ctx.fillStyle = '#241a15';
  ctx.fillRect(9, 13, 5, 2);
  ctx.fillRect(18, 13, 5, 2);
  ctx.fillStyle = 'rgba(60, 42, 32, 0.4)';
  ctx.fillRect(12, 18, 1, 6);
  ctx.fillRect(19, 18, 1, 6);
  ctx.fillStyle = '#633c36';
  ctx.fillRect(12, 23, 8, 2);
  return finalizePixelTex(c, 1, 1, true);
}

function makeSpiralFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(901);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#4e0a0a';
  ctx.beginPath();
  ctx.arc(32, 30, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#070304';
  ctx.beginPath();
  ctx.arc(32, 30, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dfd4bc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 11; a += 0.18) {
    const rad = a * 0.72;
    const x = 32 + Math.cos(a) * rad;
    const y = 30 + Math.sin(a) * rad;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const eyes = [
    [22, 18], [44, 21], [19, 36], [42, 39], [32, 14], [32, 30],
  ];
  eyes.forEach(([ex, ey]) => {
    ctx.fillStyle = '#e8ded0';
    ctx.fillRect(ex - 2, ey - 1, 4, 3);
    ctx.fillStyle = '#d11210';
    ctx.fillRect(ex - 1, ey, 2, 1);
  });
  for (let i = 0; i < 8; i++) {
    const bx = 14 + i * 5 + Math.floor(r() * 2);
    const blen = 8 + Math.floor(r() * 14);
    ctx.fillStyle = i % 2 === 0 ? '#780808' : '#3a0404';
    ctx.fillRect(bx, 46, 2, blen);
  }
  return finalizePixelTex(c, 1, 1, true);
}

function makePaperDollFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  const r = rng(902);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#d8d0c0';
  ctx.beginPath();
  ctx.ellipse(32, 32, 26, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#180d0b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(22, 6); ctx.lineTo(26, 16); ctx.lineTo(21, 24);
  ctx.moveTo(46, 10); ctx.lineTo(41, 22); ctx.lineTo(49, 32);
  ctx.moveTo(10, 34); ctx.lineTo(18, 41);
  ctx.stroke();

  for (const ex of [19, 45]) {
    ctx.fillStyle = '#1a0404';
    ctx.fillRect(ex - 8, 17, 16, 13);
    ctx.fillStyle = '#050101';
    ctx.fillRect(ex - 6, 19, 12, 9);
    ctx.fillStyle = '#ffdfd0';
    ctx.fillRect(ex - 2, 22, 4, 3);
    ctx.fillStyle = '#e0100c';
    ctx.fillRect(ex - 1, 23, 2, 1);
    ctx.fillStyle = '#5c0606';
    ctx.fillRect(ex - 3, 30, 2, 6 + Math.floor(r() * 7));
    ctx.fillRect(ex + 2, 30, 1, 4 + Math.floor(r() * 6));
  }

  ctx.fillStyle = 'rgba(168, 14, 14, 0.88)';
  ctx.beginPath();
  ctx.arc(13, 34, 6, 0, Math.PI * 2);
  ctx.arc(51, 34, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#730808';
  ctx.fillRect(11, 38, 2, 9);
  ctx.fillRect(50, 38, 2, 11);

  ctx.fillStyle = '#2d0303';
  ctx.beginPath();
  ctx.moveTo(4, 38);
  ctx.quadraticCurveTo(32, 66, 60, 38);
  ctx.quadraticCurveTo(32, 46, 4, 38);
  ctx.fill();
  ctx.fillStyle = '#070101';
  ctx.beginPath();
  ctx.moveTo(7, 41);
  ctx.quadraticCurveTo(32, 62, 57, 41);
  ctx.quadraticCurveTo(32, 47, 7, 41);
  ctx.fill();

  for (let x = 10; x <= 52; x += 4) {
    const curve = Math.sin(((x - 10) / 42) * Math.PI) * 7;
    ctx.fillStyle = x % 8 === 0 ? '#d9cdb0' : '#f2ebe0';
    ctx.fillRect(x, 42 + Math.floor(curve * 0.25), 2, 5 + (x % 3));
    ctx.fillRect(x + 1, 51 + Math.floor(curve * 0.55) - 4, 2, 5);
  }
  ctx.fillStyle = '#4e0303';
  ctx.fillRect(21, 54, 2, 8);
  ctx.fillRect(36, 55, 3, 9);
  ctx.fillRect(46, 51, 2, 10);
  return finalizePixelTex(c, 1, 1, true);
}

function makeHollowFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(130, 118, 108, 0.78)';
  ctx.beginPath();
  ctx.ellipse(32, 31, 24, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const ex of [20, 44]) {
    ctx.fillStyle = '#2d0303';
    ctx.fillRect(ex - 8, 15, 16, 15);
    ctx.fillStyle = '#030101';
    ctx.fillRect(ex - 6, 17, 12, 11);
    ctx.fillStyle = '#680606';
    ctx.fillRect(ex - 5, 29, 3, 24);
    ctx.fillRect(ex + 2, 29, 4, 29);
    ctx.fillStyle = '#180202';
    ctx.fillRect(ex - 2, 29, 3, 20);
  }

  ctx.fillStyle = '#100606';
  ctx.fillRect(30, 32, 4, 6);
  ctx.fillStyle = '#0b0101';
  ctx.fillRect(14, 44, 36, 11);
  ctx.fillStyle = '#b9ab8d';
  for (let x = 16; x < 48; x += 6) {
    ctx.fillRect(x, 42, 2, 15);
  }
  ctx.fillStyle = '#6e0707';
  ctx.fillRect(24, 48, 16, 5);
  return finalizePixelTex(c, 1, 1, true);
}

function makePaleHorrorFace(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = '#9ea096';
  ctx.beginPath();
  ctx.ellipse(32, 30, 25, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(38, 14, 28, 0.88)';
  ctx.fillRect(8, 52, 48, 10);
  ctx.fillStyle = '#1a050b';
  ctx.fillRect(10, 56, 44, 4);

  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.arc(19, 22, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#961212';
  ctx.fillRect(13, 21, 12, 2);
  ctx.fillStyle = '#060202';
  ctx.fillRect(18, 20, 3, 4);

  ctx.fillStyle = '#060101';
  ctx.fillRect(39, 17, 13, 12);
  ctx.fillStyle = '#ff2a1f';
  ctx.fillRect(45, 22, 2, 2);
  ctx.fillStyle = '#5c0505';
  ctx.fillRect(42, 29, 3, 13);

  ctx.fillStyle = '#090908';
  ctx.fillRect(10, 2, 5, 22);
  ctx.fillRect(28, 0, 4, 26);
  ctx.fillRect(48, 3, 5, 28);
  ctx.fillRect(34, 2, 2, 19);

  ctx.fillStyle = '#2d0202';
  ctx.beginPath();
  ctx.ellipse(32, 44, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#040000';
  ctx.beginPath();
  ctx.ellipse(32, 44, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cec2a8';
  ctx.fillRect(26, 34, 3, 3);
  ctx.fillRect(35, 34, 3, 3);
  ctx.fillRect(29, 52, 4, 3);
  return finalizePixelTex(c, 1, 1, true);
}

function makeGiantEyeTex(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  ctx.fillStyle = '#dcc0b4';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#780808' : '#b01210';
    for (let d = 14; d < 32; d++) {
      ctx.fillRect(
        Math.round(32 + Math.cos(a + Math.sin(d * 0.45) * 0.12) * d),
        Math.round(32 + Math.sin(a) * d),
        2,
        1
      );
    }
  }
  ctx.fillStyle = '#3b0202';
  ctx.beginPath();
  ctx.arc(32, 32, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cf1a12';
  ctx.beginPath();
  ctx.arc(32, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#050000';
  ctx.beginPath();
  ctx.ellipse(32, 32, 4, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0e6';
  ctx.fillRect(26, 24, 3, 4);
  return finalizePixelTex(c, 1, 1, true);
}

function makeWuchangHatTex(): HTMLCanvasElement {
  // Heiwuchang tall hat text: 一見生財
  const [c, ctx] = createCanvas(32, 64);
  ctx.fillStyle = '#121210';
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = '#c8bd9e';
  ctx.fillRect(10, 4, 12, 56);
  ctx.fillStyle = '#8e1410';
  ctx.font = 'bold 11px serif';
  ctx.textAlign = 'center';
  ['一', '見', '生', '財'].forEach((ch, idx) => {
    ctx.fillText(ch, 16, 15 + idx * 13);
  });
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
    faces: {
      normal: [makeNormalFace(false), makeNormalFace(true), makeNormalFace(false)],
      elderly: makeElderlyFace(),
      spiral: makeSpiralFace(),
      grin: makePaperDollFace(),
      hollow: makeHollowFace(),
      paleHorror: makePaleHorrorFace(),
      paperDoll: makePaperDollFace(),
      giantEye: makeGiantEyeTex(),
      wuchangHat: finalizePixelTex(makeWuchangHatTex(), 1, 1, true),
    },
  };
}
