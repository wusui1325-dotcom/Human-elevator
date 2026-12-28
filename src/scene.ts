import * as THREE from 'three';
import type { TextureLibrary } from './textures';
import type { SpriteLibrary } from './sprites';

export interface SceneZonePalette {
  fogColor: number;
  fogDensity: number;
  hallLightColor: number;
  hallLightIntensity: number;
  cabinLightColor: number;
  cabinLightIntensity: number;
  backGlowColor: number;
  backGlowIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  tint: [number, number, number];
}

const ZONE_PALETTES: Record<0 | 1 | 2 | 3, SceneZonePalette> = {
  // 50F - 36F: Balanced moody cold apartment fluorescent (crisp faces, zero blown-out white walls!)
  0: {
    fogColor: 0x101815,
    fogDensity: 0.034,
    hallLightColor: 0xd9e6df,
    hallLightIntensity: 24,
    cabinLightColor: 0xd8dcd4,
    cabinLightIntensity: 13.5,
    backGlowColor: 0x4dbf7e,
    backGlowIntensity: 13.0,
    ambientColor: 0x5c645e,
    ambientIntensity: 1.48,
    tint: [0.99, 1.01, 0.99],
  },
  // 35F - 21F: Aged fluorescent / flickering amber decay
  1: {
    fogColor: 0x130f0c,
    fogDensity: 0.056,
    hallLightColor: 0xe6cf9e,
    hallLightIntensity: 22,
    cabinLightColor: 0xd4c5a8,
    cabinLightIntensity: 12.5,
    backGlowColor: 0xc97b22,
    backGlowIntensity: 10.0,
    ambientColor: 0x564b3f,
    ambientIntensity: 1.32,
    tint: [1.03, 0.97, 0.91],
  },
  // 20F - 10F: Blood-red emergency & cursed folk lanterns
  2: {
    fogColor: 0x170505,
    fogDensity: 0.066,
    hallLightColor: 0xe36b58,
    hallLightIntensity: 21,
    cabinLightColor: 0xd1a296,
    cabinLightIntensity: 11.5,
    backGlowColor: 0xff221c,
    backGlowIntensity: 14.0,
    ambientColor: 0x592822,
    ambientIntensity: 1.18,
    tint: [1.14, 0.87, 0.84],
  },
  // 9F - 2F: Hellish crimson strobe nightmare
  3: {
    fogColor: 0x140202,
    fogDensity: 0.074,
    hallLightColor: 0xf24236,
    hallLightIntensity: 23,
    cabinLightColor: 0xc77770,
    cabinLightIntensity: 10.5,
    backGlowColor: 0xff1e16,
    backGlowIntensity: 18.0,
    ambientColor: 0x5c1a1a,
    ambientIntensity: 1.1,
    tint: [1.22, 0.8, 0.78],
  },
};

const PSX_POST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const PSX_POST_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform float uGlitch;
  uniform float uHorrorPulse;
  uniform float uInvert;
  uniform vec2 uRes;
  uniform vec3 uTint;
  varying vec2 vUv;

  float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;

    // Slight VHS horizontal tracking wobble on glitches / breach
    if (uGlitch > 0.01) {
      float line = floor(uv.y * 110.0);
      float tear = (hash12(vec2(line, floor(uTime * 24.0))) - 0.5) * 0.025 * uGlitch;
      if (sin(uv.y * 28.0 + uTime * 35.0) > 0.72) {
        uv.x += tear;
      }
    }

    // Subtle CRT barrel warp
    vec2 centered = uv - 0.5;
    uv = 0.5 + centered * (1.0 + dot(centered, centered) * 0.06);

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.01, 0.008, 0.008, 1.0);
      return;
    }

    // Crisp chromatic aberration spike during terror (keeps gore face readable!)
    float chroma = 0.0009 + uGlitch * 0.0055 + uHorrorPulse * 0.0022;
    vec3 col;
    col.r = texture2D(tDiffuse, uv + vec2(chroma, 0.0)).r;
    col.g = texture2D(tDiffuse, uv).g;
    col.b = texture2D(tDiffuse, uv - vec2(chroma, 0.0)).b;

    col *= uTint;

    // Authentic PS1/retro 270p ordered 4x4 Bayer dithering
    vec2 pixCoord = floor(uv * uRes);
    float dither = (bayer4(pixCoord) - 0.5) / 34.0;
    col += dither;
    float levels = 32.0;
    col = floor(clamp(col, 0.0, 1.0) * levels + 0.5) / levels;

    // Subtle gritty VHS grain
    float n = (hash12(pixCoord + uTime * 19.0) - 0.5) * (0.026 + uGlitch * 0.14);
    col += n;

    // Light CRT scanlines
    float scan = 0.945 + 0.055 * sin(uv.y * uRes.y * 3.14159);
    col *= scan;

    // Subtle edge vignette preserving bright clear center
    float dist = length(centered * vec2(0.95, 0.9));
    float vig = smoothstep(1.18, 0.42, dist);
    col = mix(vec3(0.05, 0.012, 0.012), col, vig * 0.92 + 0.08);

    // Extra crimson wash during breach/ambush
    col = mix(col, vec3(0.75, 0.05, 0.03), uHorrorPulse * 0.36);

    // 1-frame analog-horror film-negative pulse on extreme shocks
    if (uInvert > 0.01) {
      vec3 inv = vec3(1.0) - col;
      col = mix(col, inv * vec3(1.05, 0.85, 0.85), uInvert);
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function applyPsxVertexSnap(mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, snapRes = 104): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
      float psxSnap = ${snapRes.toFixed(1)};
      gl_Position.xyz /= gl_Position.w;
      gl_Position.xy = floor(gl_Position.xy * psxSnap) / psxSnap;
      gl_Position.xyz *= gl_Position.w;
      `
    );
  };
}

export class ElevatorScene {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly entityLayer: THREE.Group;

  private readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly postScene: THREE.Scene;
  private readonly postCam: THREE.OrthographicCamera;
  private readonly postMat: THREE.ShaderMaterial;

  private readonly leftDoor: THREE.Mesh;
  private readonly rightDoor: THREE.Mesh;
  private readonly leftDoorBasePos: Float32Array;
  private readonly rightDoorBasePos: Float32Array;
  private readonly sunLight: THREE.PointLight;
  private readonly doorL2Pivot: THREE.Group;
  private readonly doorL2Glow: THREE.PointLight;
  private readonly doorR2Pivot: THREE.Group;
  private readonly doorR2Glow: THREE.PointLight;
  private readonly ceilingHatch: THREE.Mesh;

  private readonly corridorGroup: THREE.Group;
  private readonly lobbyGroup: THREE.Group;
  private readonly lanternPivots: THREE.Group[] = [];
  private readonly talismanStrips: THREE.Mesh[] = [];
  private readonly doubleHappyDecal: THREE.Mesh;
  private readonly jossPoints: THREE.Points;
  private readonly titleGhostGroup: THREE.Group;
  private readonly doorClawLeft: THREE.Group;
  private readonly doorClawRight: THREE.Group;
  private readonly wallEyesGroup: THREE.Group;
  private readonly ceilingPeekMesh: THREE.Mesh;
  private readonly ceilingPeekMat: THREE.MeshBasicMaterial;
  private readonly stowawayMesh: THREE.Mesh;
  private stowawayUrgency = 0;

  private readonly cabinLight: THREE.PointLight;
  private readonly hallLights: THREE.PointLight[] = [];
  private readonly hallTubeMats: THREE.MeshBasicMaterial[] = [];
  private readonly backGlowLight: THREE.PointLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly diegeticLedCanvas: HTMLCanvasElement;
  private readonly diegeticLedCtx: CanvasRenderingContext2D;
  private readonly diegeticLedTex: THREE.CanvasTexture;
  private readonly diegeticBtnMat: THREE.MeshStandardMaterial;

  private readonly baseCamPos = new THREE.Vector3(0, 1.48, 2.28);
  private readonly baseLookAt = new THREE.Vector3(0, 1.38, -5.0);

  private currentZone: 0 | 1 | 2 | 3 = 0;
  private doorProgress = 0;
  private doorBulge = 0;
  private doorBulgeVel = 0;
  private doorBloodDecals: THREE.Mesh[] = [];
  private bloodPrintCount = 0;
  private doorL2Open = 0;
  private doorL2Cursed = false;
  private doorR2Open = 0;
  private hatchOpen = 0;
  private blackoutOn = false;
  private emergencyLightOn = false;
  private bloodFogOn = false;
  private doorClawsVisible = false;
  private ceilingPeekTimer = 0;
  private invertFlashTimer = 0;
  private panicTilt = 0;
  private targetPanicTilt = 0;
  private shakeIntensity = 0;
  private swayTime = 0;
  private descendVibration = 0;
  private jumpscareZoom = 0;
  private redAlertFlash = 0;
  private glitchSpike = 0;
  private flickerPhase = 0;
  private isLobby = false;
  private lastLedKey = '';
  public reduceScare = false;

  constructor(container: HTMLElement, textures: TextureLibrary, sprites: SpriteLibrary) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b08);
    this.scene.fog = new THREE.FogExp2(0x090b08, 0.115);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const aspect = w / h;
    const isPortrait = aspect < 0.78;
    const rw = isPortrait ? 288 : 480;
    const rh = isPortrait ? 512 : Math.max(270, Math.round(480 / aspect));

    // Wider pulled-back cabin framing so door frame, side walls, warning plaque, & COP button panel are ALL clearly visible!
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 74 : 64, aspect, 0.05, 40);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      stencil: false,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.imageRendering = 'pixelated';
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(this.renderer.domElement);

    // Classic retro PS1/Doom-era 270p offscreen render target (crunchy pixels, readable pixel-art sprites!)
    this.renderTarget = new THREE.WebGLRenderTarget(rw, rh, {
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      depthBuffer: true,
    });

    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uTime: { value: 0 },
        uGlitch: { value: 0 },
        uHorrorPulse: { value: 0 },
        uInvert: { value: 0 },
        uRes: { value: new THREE.Vector2(rw, rh) },
        uTint: { value: new THREE.Vector3(1.0, 1.01, 0.99) },
      },
      vertexShader: PSX_POST_VERT,
      fragmentShader: PSX_POST_FRAG,
      depthWrite: false,
      depthTest: false,
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));

    // Lighting — crisp readable ambient + cabin + gentle front fill light illuminating faces
    this.ambientLight = new THREE.AmbientLight(0x5c645e, 1.48);
    this.scene.add(this.ambientLight);

    this.cabinLight = new THREE.PointLight(0xd8dcd4, 13.5, 9.0, 1.35);
    this.cabinLight.position.set(0, 2.34, 0.95);
    this.scene.add(this.cabinLight);

    const doorFillLight = new THREE.PointLight(0xeef5f0, 6.5, 11.0, 1.4);
    doorFillLight.position.set(0, 1.68, -1.4);
    this.scene.add(doorFillLight);

    // ---- RUSTED GHOST-TOWER ELEVATOR CABIN ----
    const steelMat = new THREE.MeshStandardMaterial({
      map: textures.rustedWall,
      roughness: 0.9,
      metalness: 0.15,
    });
    applyPsxVertexSnap(steelMat, 110);

    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.88 });
    applyPsxVertexSnap(darkTrimMat, 110);

    const elevFloorMat = new THREE.MeshStandardMaterial({ map: textures.elevatorFloor, roughness: 0.95 });
    applyPsxVertexSnap(elevFloorMat, 110);

    const cabinFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.0, 4, 4), elevFloorMat);
    cabinFloor.rotation.x = -Math.PI / 2;
    cabinFloor.position.set(0, 0, 1.45);
    this.scene.add(cabinFloor);

    const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.8 });
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.015, 0.18), hazardMat);
    threshold.position.set(0, 0.006, 0.06);
    this.scene.add(threshold);

    const sideWallGeo = new THREE.PlaneGeometry(3.0, 2.6, 4, 4);
    const leftCabinWall = new THREE.Mesh(sideWallGeo, steelMat);
    leftCabinWall.rotation.y = Math.PI / 2;
    leftCabinWall.position.set(-1.32, 1.3, 1.45);
    this.scene.add(leftCabinWall);

    const rightCabinWall = new THREE.Mesh(sideWallGeo, steelMat);
    rightCabinWall.rotation.y = -Math.PI / 2;
    rightCabinWall.position.set(1.32, 1.3, 1.45);
    this.scene.add(rightCabinWall);

    const cabinBackWall = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.6), steelMat);
    cabinBackWall.position.set(0, 1.3, 2.95);
    cabinBackWall.rotation.y = Math.PI;
    this.scene.add(cabinBackWall);

    const cabinCeil = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.0), darkTrimMat);
    cabinCeil.rotation.x = Math.PI / 2;
    cabinCeil.position.set(0, 2.55, 1.45);
    this.scene.add(cabinCeil);

    const cabinBulb = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.04, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xbda77a })
    );
    cabinBulb.position.set(0, 2.52, 0.95);
    this.scene.add(cabinBulb);

    // Front iron jambs
    const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.6, 0.22), steelMat);
    leftJamb.position.set(-1.11, 1.3, 0.08);
    this.scene.add(leftJamb);

    const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.6, 0.22), steelMat);
    rightJamb.position.set(1.11, 1.3, 0.08);
    this.scene.add(rightJamb);

    const header = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 0.24), darkTrimMat);
    header.position.set(0, 2.44, 0.08);
    this.scene.add(header);

    // Hanging yellow Daoist talismans draped across the upper doorframe!
    const talMat = new THREE.MeshBasicMaterial({
      map: textures.talisman,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    });
    [-0.76, 0.76].forEach((tx, idx) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.34), talMat);
      strip.position.set(tx, 2.08, 0.14 + (idx % 2) * 0.01);
      strip.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.07;
      this.scene.add(strip);
      this.talismanStrips.push(strip);
    });

    // Left jamb Taoist warning plaque
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.4),
      new THREE.MeshBasicMaterial({ map: textures.safetyPlaque })
    );
    plaque.position.set(-1.05, 1.48, 0.195);
    this.scene.add(plaque);

    // Right jamb realistic brushed-steel elevator COP (Car Operating Panel)
    const copPlateMat = new THREE.MeshStandardMaterial({ color: 0x525754, roughness: 0.48, metalness: 0.65 });
    const panelBacking = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.045), copPlateMat);
    panelBacking.position.set(1.09, 1.32, 0.185);
    this.scene.add(panelBacking);

    // Small unlit vintage floor buttons row for realism
    const tinyBtnMat = new THREE.MeshStandardMaterial({ color: 0x262928, roughness: 0.5 });
    for (let r = 0; r < 3; r++) {
      for (const ox of [-0.055, 0.055]) {
        const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.018, 10), tinyBtnMat);
        tb.rotation.x = Math.PI / 2;
        tb.position.set(1.09 + ox, 1.62 - r * 0.085, 0.21);
        this.scene.add(tb);
      }
    }

    // Main diegetic close-door push button (glows subtle pale warm yellow when ready!)
    const btnBezel = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.115, 0.022), darkTrimMat);
    btnBezel.position.set(1.09, 1.12, 0.205);
    this.scene.add(btnBezel);

    this.diegeticBtnMat = new THREE.MeshStandardMaterial({
      color: 0x3b3830,
      emissive: 0xf5d67a,
      emissiveIntensity: 0.0,
      roughness: 0.4,
      metalness: 0.25,
    });
    const diegeticBtn = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.024), this.diegeticBtnMat);
    diegeticBtn.position.set(1.09, 1.12, 0.214);
    this.scene.add(diegeticBtn);

    // Diegetic pixelated red LED floor indicator above doors
    this.diegeticLedCanvas = document.createElement('canvas');
    this.diegeticLedCanvas.width = 160;
    this.diegeticLedCanvas.height = 40;
    this.diegeticLedCtx = this.diegeticLedCanvas.getContext('2d')!;
    this.diegeticLedCtx.imageSmoothingEnabled = false;
    this.diegeticLedTex = new THREE.CanvasTexture(this.diegeticLedCanvas);
    this.diegeticLedTex.magFilter = THREE.NearestFilter;
    this.diegeticLedTex.minFilter = THREE.NearestFilter;
    this.diegeticLedTex.colorSpace = THREE.SRGBColorSpace;
    const ledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.19),
      new THREE.MeshBasicMaterial({ map: this.diegeticLedTex })
    );
    ledScreen.position.set(0, 2.28, 0.206);
    this.scene.add(ledScreen);
    this.updateLedDisplay(50, false);

    // Sliding rusted steel doors plastered with blood handprints & talismans
    const doorMatL = new THREE.MeshStandardMaterial({ map: textures.elevatorDoor, roughness: 0.85 });
    applyPsxVertexSnap(doorMatL, 108);
    const dTexR = textures.elevatorDoor.clone();
    dTexR.needsUpdate = true;
    dTexR.repeat.set(-1, 1);
    dTexR.offset.set(1, 0);
    const doorMatR = new THREE.MeshStandardMaterial({ map: dTexR, roughness: 0.85 });
    applyPsxVertexSnap(doorMatR, 108);

    // High-subdivision steel door geometries so monsters physically DENT & BUCKLE the metal inward when pounding!
    const doorGeoL = new THREE.BoxGeometry(0.84, 2.24, 0.055, 6, 12, 2);
    const doorGeoR = new THREE.BoxGeometry(0.84, 2.24, 0.055, 6, 12, 2);
    this.leftDoorBasePos = new Float32Array((doorGeoL.attributes.position as THREE.BufferAttribute).array);
    this.rightDoorBasePos = new Float32Array((doorGeoR.attributes.position as THREE.BufferAttribute).array);

    this.leftDoor = new THREE.Mesh(doorGeoL, doorMatL);
    this.leftDoor.position.set(-0.42, 1.12, -0.01);
    this.scene.add(this.leftDoor);

    this.rightDoor = new THREE.Mesh(doorGeoR, doorMatR);
    this.rightDoor.position.set(0.42, 1.12, -0.01);
    this.scene.add(this.rightDoor);

    // Hidden fresh bloody handprint decals stamped onto steel doors when monsters slam them!
    const decalMat = new THREE.MeshBasicMaterial({
      map: sprites.bloodHandprint,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
    });
    const slots: [THREE.Mesh, number, number, number][] = [
      [this.leftDoor, 0.18, 0.34, -0.18],
      [this.rightDoor, -0.16, 0.18, 0.22],
      [this.leftDoor, -0.14, -0.15, 0.12],
      [this.rightDoor, 0.12, -0.32, -0.15],
    ];
    for (const [door, x, y, rot] of slots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), decalMat);
      m.position.set(x, y, 0.032);
      m.rotation.z = rot;
      m.visible = false;
      door.add(m);
      this.doorBloodDecals.push(m);
    }

    // ---- HAUNTED CHINESE FOLK-HORROR CORRIDOR ----
    this.corridorGroup = new THREE.Group();
    this.scene.add(this.corridorGroup);

    const floorMat = new THREE.MeshStandardMaterial({ map: textures.corridorFloor, roughness: 0.92 });
    const wallMat = new THREE.MeshStandardMaterial({ map: textures.corridorWall, roughness: 0.95 });
    const ceilMat = new THREE.MeshStandardMaterial({ map: textures.corridorCeiling, roughness: 0.98 });
    applyPsxVertexSnap(floorMat, 96);
    applyPsxVertexSnap(wallMat, 96);
    applyPsxVertexSnap(ceilMat, 96);

    const hallLen = 19.0;
    const hallWidth = 3.5;
    const hallHeight = 2.82;

    const cFloor = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, hallLen, 6, 16), floorMat);
    cFloor.rotation.x = -Math.PI / 2;
    cFloor.position.set(0, 0, -hallLen / 2 - 0.02);
    this.corridorGroup.add(cFloor);

    const cLeft = new THREE.Mesh(new THREE.PlaneGeometry(hallLen, hallHeight, 14, 4), wallMat);
    cLeft.rotation.y = Math.PI / 2;
    cLeft.position.set(-hallWidth / 2, hallHeight / 2, -hallLen / 2);
    this.corridorGroup.add(cLeft);

    const cRight = new THREE.Mesh(new THREE.PlaneGeometry(hallLen, hallHeight, 14, 4), wallMat);
    cRight.rotation.y = -Math.PI / 2;
    cRight.position.set(hallWidth / 2, hallHeight / 2, -hallLen / 2);
    this.corridorGroup.add(cRight);

    const cCeil = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, hallLen, 4, 12), ceilMat);
    cCeil.rotation.x = Math.PI / 2;
    cCeil.position.set(0, hallHeight, -hallLen / 2);
    this.corridorGroup.add(cCeil);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(hallWidth, hallHeight),
      new THREE.MeshStandardMaterial({ color: 0x100807, roughness: 1.0 })
    );
    backWall.position.set(0, hallHeight / 2, -hallLen + 0.02);
    this.corridorGroup.add(backWall);

    // Massive blood-dripping double happiness 囍 cutout at far end for red-zone dread
    this.doubleHappyDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: textures.doubleHappy, transparent: true, alphaTest: 0.2 })
    );
    this.doubleHappyDecal.position.set(0, 1.38, -14.8);
    this.doubleHappyDecal.visible = false;
    this.corridorGroup.add(this.doubleHappyDecal);

    // Concrete pilasters & crossbeams
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x22201c, roughness: 0.96 });
    applyPsxVertexSnap(beamMat, 96);
    for (const pz of [-2.4, -7.8, -13.0]) {
      for (const side of [-1, 1]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, hallHeight, 0.24), beamMat);
        pil.position.set(side * (hallWidth / 2 - 0.05), hallHeight / 2, pz);
        this.corridorGroup.add(pil);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(hallWidth, 0.16, 0.22), beamMat);
      beam.position.set(0, hallHeight - 0.08, pz);
      this.corridorGroup.add(beam);
    }

    // Hanging Paper Lanterns (奠) & flickering bare bulbs down the corridor (2 optimized PointLights for mobile/tablet GPU efficiency!)
    const lanternMat = new THREE.MeshBasicMaterial({ map: textures.lanternTex });
    const tubeZs = [-3.1, -8.8];
    tubeZs.forEach((tz, idx) => {
      const tMat = new THREE.MeshBasicMaterial({ color: 0x9eb084 });
      this.hallTubeMats.push(tMat);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.16), tMat);
      fixture.position.set(0, hallHeight - 0.05, tz);
      this.corridorGroup.add(fixture);

      const light = new THREE.PointLight(0xaab88d, idx === 0 ? 20 : 16, 14.5, 1.38);
      light.position.set(0, hallHeight - 0.35, tz);
      this.corridorGroup.add(light);
      this.hallLights.push(light);

      // Pair of swaying paper lanterns flanking the hall
      for (const side of [-1, 1]) {
        if ((idx + (side > 0 ? 1 : 0)) % 2 === 0) continue;
        const pivot = new THREE.Group();
        pivot.position.set(side * 1.18, hallHeight - 0.05, tz + 0.2);
        const cord = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.02), darkTrimMat);
        cord.position.y = -0.17;
        pivot.add(cord);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 8), lanternMat);
        body.position.y = -0.46;
        pivot.add(body);
        const tassel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), new THREE.MeshBasicMaterial({ color: 0x7d100c }));
        tassel.position.y = -0.74;
        pivot.add(tassel);
        this.corridorGroup.add(pivot);
        this.lanternPivots.push(pivot);
      }
    });

    // Safe exit sign at distant end
    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.24, 0.06),
      new THREE.MeshBasicMaterial({ map: textures.exitSign })
    );
    exitSign.position.set(0, 2.38, -hallLen + 0.14);
    this.corridorGroup.add(exitSign);

    this.backGlowLight = new THREE.PointLight(0x4b9963, 4.5, 11, 1.4);
    this.backGlowLight.position.set(0, 2.0, -hallLen + 1.4);
    this.corridorGroup.add(this.backGlowLight);

    // Red-brown wooden Taiwanese/HK apartment doors with 福 decals & 404 talismans
    const aptDoorMat = new THREE.MeshStandardMaterial({ map: textures.aptDoor, roughness: 0.85 });
    const aptDamagedMat = new THREE.MeshStandardMaterial({ map: textures.aptDoorDamaged, roughness: 0.9 });
    applyPsxVertexSnap(aptDoorMat, 96);
    applyPsxVertexSnap(aptDamagedMat, 96);
    const staticDoorGeo = new THREE.BoxGeometry(0.06, 2.08, 0.96, 1, 3, 2);

    const doorL1 = new THREE.Mesh(staticDoorGeo, aptDoorMat);
    doorL1.position.set(-hallWidth / 2 + 0.03, 1.04, -3.55);
    this.corridorGroup.add(doorL1);

    const doorL3 = new THREE.Mesh(staticDoorGeo, aptDoorMat);
    doorL3.position.set(-hallWidth / 2 + 0.03, 1.04, -10.8);
    this.corridorGroup.add(doorL3);

    const doorR1 = new THREE.Mesh(staticDoorGeo, aptDoorMat);
    doorR1.position.set(hallWidth / 2 - 0.03, 1.04, -3.55);
    this.corridorGroup.add(doorR1);

    const doorR3 = new THREE.Mesh(staticDoorGeo, aptDoorMat);
    doorR3.position.set(hallWidth / 2 - 0.03, 1.04, -10.8);
    this.corridorGroup.add(doorR3);

    const l2Recess = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 2.1), new THREE.MeshBasicMaterial({ color: 0x090806 }));
    l2Recess.rotation.y = Math.PI / 2;
    l2Recess.position.set(-hallWidth / 2 + 0.005, 1.05, -6.25);
    this.corridorGroup.add(l2Recess);

    const r2Recess = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 2.1), new THREE.MeshBasicMaterial({ color: 0x1c0202 }));
    r2Recess.rotation.y = -Math.PI / 2;
    r2Recess.position.set(hallWidth / 2 - 0.005, 1.05, -6.25);
    this.corridorGroup.add(r2Recess);

    // Interactive Door L2 (secret 15th survivor)
    this.doorL2Pivot = new THREE.Group();
    this.doorL2Pivot.position.set(-hallWidth / 2 + 0.035, 0, -6.73);
    const doorL2Mesh = new THREE.Mesh(staticDoorGeo, aptDoorMat);
    doorL2Mesh.position.set(0, 1.04, 0.48);
    this.doorL2Pivot.add(doorL2Mesh);
    this.corridorGroup.add(this.doorL2Pivot);

    this.doorL2Glow = new THREE.PointLight(0xffd088, 0, 3.8, 1.6);
    this.doorL2Glow.position.set(-hallWidth / 2 + 0.35, 1.35, -6.25);
    this.doorL2Glow.visible = false;
    this.corridorGroup.add(this.doorL2Glow);

    // Interactive Door R2 (ambush breach 404 door)
    this.doorR2Pivot = new THREE.Group();
    this.doorR2Pivot.position.set(hallWidth / 2 - 0.035, 0, -6.73);
    const doorR2Mesh = new THREE.Mesh(staticDoorGeo, aptDamagedMat);
    doorR2Mesh.position.set(0, 1.04, 0.48);
    this.doorR2Pivot.add(doorR2Mesh);
    this.corridorGroup.add(this.doorR2Pivot);

    this.doorR2Glow = new THREE.PointLight(0xff1b14, 0, 4.8, 1.4);
    this.doorR2Glow.position.set(hallWidth / 2 - 0.35, 1.35, -6.25);
    this.doorR2Glow.visible = false;
    this.corridorGroup.add(this.doorR2Glow);

    // Ceiling Hatch above mid-hall
    const hatchVoid = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ color: 0x020101 }));
    hatchVoid.rotation.x = Math.PI / 2;
    hatchVoid.position.set(0, hallHeight - 0.004, -5.2);
    this.corridorGroup.add(hatchVoid);

    this.ceilingHatch = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.05, 1.12),
      new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 0.92 })
    );
    this.ceilingHatch.position.set(0, hallHeight - 0.025, -5.2);
    this.corridorGroup.add(this.ceilingHatch);

    // Small altar incense stand silhouette against right front corner (instead of ceramic pot)
    const altar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.56, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x361410, roughness: 0.9 })
    );
    altar.position.set(hallWidth / 2 - 0.24, 0.28, -1.85);
    this.corridorGroup.add(altar);
    const burner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x8f6b29, roughness: 0.5 })
    );
    burner.position.set(hallWidth / 2 - 0.24, 0.6, -1.85);
    this.corridorGroup.add(burner);
    // 3 glowing red incense sticks
    for (const oz of [-0.03, 0, 0.03]) {
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.14, 0.01), new THREE.MeshBasicMaterial({ color: 0xff3b18 }));
      stick.position.set(hallWidth / 2 - 0.24, 0.72, -1.85 + oz);
      this.corridorGroup.add(stick);
    }

    // Drifting golden Joss Paper (冥紙/金紙) hugging edges so center sightline is crystal clear!
    const jossCount = 18;
    const jossPos = new Float32Array(jossCount * 3);
    for (let i = 0; i < jossCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      jossPos[i * 3] = side * (0.78 + Math.random() * 0.75);
      jossPos[i * 3 + 1] = Math.random() * 2.6;
      jossPos[i * 3 + 2] = -1.2 - Math.random() * 11.5;
    }
    const jossGeo = new THREE.BufferGeometry();
    jossGeo.setAttribute('position', new THREE.BufferAttribute(jossPos, 3));
    const jossMat = new THREE.PointsMaterial({
      map: textures.jossPaper,
      size: 0.055,
      transparent: true,
      opacity: 0.65,
      alphaTest: 0.15,
      depthWrite: false,
    });
    this.jossPoints = new THREE.Points(jossGeo, jossMat);
    this.corridorGroup.add(this.jossPoints);

    // Eerie distant Heiwuchang pixel-art billboard visible ONLY on the Title Screen diorama!
    this.titleGhostGroup = new THREE.Group();
    const ghostMat = new THREE.MeshBasicMaterial({
      map: sprites.uncannyTallman,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      fog: true,
    });
    const ghostMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 2.42), ghostMat);
    ghostMesh.position.y = 1.18;
    this.titleGhostGroup.add(ghostMesh);
    this.titleGhostGroup.position.set(0, 0, -4.9);
    this.corridorGroup.add(this.titleGhostGroup);

    // ---- 1F DAWN LOBBY ----
    this.lobbyGroup = new THREE.Group();
    this.lobbyGroup.visible = false;
    this.scene.add(this.lobbyGroup);
    const lobbyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 16),
      new THREE.MeshStandardMaterial({ map: textures.lobbyFloor, roughness: 0.5 })
    );
    lobbyFloor.rotation.x = -Math.PI / 2;
    lobbyFloor.position.set(0, 0, -8);
    this.lobbyGroup.add(lobbyFloor);
    const morningBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 6),
      new THREE.MeshBasicMaterial({ color: 0xf7e7c4 })
    );
    morningBackdrop.position.set(0, 2.2, -13.5);
    this.lobbyGroup.add(morningBackdrop);
    this.sunLight = new THREE.PointLight(0xffdfb0, 36, 22, 1.0);
    this.sunLight.position.set(0, 3.2, -8.5);
    this.sunLight.visible = false;
    this.lobbyGroup.add(this.sunLight);

    // ---- AI-GENERATED UNCANNY PALE HANDS PRYING ELEVATOR DOORS ----
    const clawMatL = new THREE.MeshBasicMaterial({
      map: sprites.clawLeft,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const clawMatR = new THREE.MeshBasicMaterial({
      map: sprites.clawRight,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.doorClawLeft = new THREE.Group();
    const clawPlaneL = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), clawMatL);
    clawPlaneL.position.set(-0.08, 0, 0.045);
    this.doorClawLeft.add(clawPlaneL);
    this.doorClawLeft.visible = false;
    this.doorClawLeft.position.set(0.39, 0.14, 0.02);
    this.leftDoor.add(this.doorClawLeft);

    this.doorClawRight = new THREE.Group();
    const clawPlaneR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), clawMatR);
    clawPlaneR.position.set(0.08, 0, 0.045);
    this.doorClawRight.add(clawPlaneR);
    this.doorClawRight.visible = false;
    this.doorClawRight.position.set(-0.39, -0.06, 0.02);
    this.rightDoor.add(this.doorClawRight);

    // ---- AI-GENERATED UNCANNY STARING HUMAN EYES ALONG CORRIDOR WALLS ----
    this.wallEyesGroup = new THREE.Group();
    const wallEyesMat = new THREE.MeshBasicMaterial({
      map: sprites.wallEyes,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      opacity: 0.92,
      fog: true,
    });
    const eyeStripGeo = new THREE.PlaneGeometry(1.85, 0.56);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -2.6 - Math.floor(i / 2) * 3.1;
      const y = 1.42 + (i % 2 === 0 ? 0.18 : -0.14);
      const strip = new THREE.Mesh(eyeStripGeo, wallEyesMat);
      strip.position.set(side * (hallWidth / 2 - 0.03), y, z);
      strip.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.wallEyesGroup.add(strip);
    }
    this.wallEyesGroup.visible = false;
    this.corridorGroup.add(this.wallEyesGroup);

    // ---- AI-GENERATED UPSIDE-DOWN UNCANNY CEILING PEEK FACE ----
    this.ceilingPeekMat = new THREE.MeshBasicMaterial({
      map: sprites.ceilingFace,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.ceilingPeekMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), this.ceilingPeekMat);
    // prop_ceiling_face.png is already drawn upside-down!
    this.ceilingPeekMesh.scale.y = 1;
    this.ceilingPeekMesh.position.set(0, 2.55, 1.12);
    this.ceilingPeekMesh.visible = false;
    this.scene.add(this.ceilingPeekMesh);

    // ---- AI-GENERATED IN-CABIN STOWAWAY UNCANNY FIGURE ----
    const stowawayMat = new THREE.MeshBasicMaterial({
      map: sprites.stowawayTerror,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.stowawayMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.84), stowawayMat);
    this.stowawayMesh.position.set(0, 1.38, 1.18);
    this.stowawayMesh.visible = false;
    this.scene.add(this.stowawayMesh);

    // ---- ENTITY LAYER ----
    this.entityLayer = new THREE.Group();
    this.scene.add(this.entityLayer);
  }

  public setTitleGhostVisible(visible: boolean): void {
    this.titleGhostGroup.visible = visible;
  }

  public setDoorOpenProgress(t: number): void {
    this.doorProgress = Math.max(0, Math.min(1, t));
    const offset = this.doorProgress * 0.84;
    this.leftDoor.position.x = -0.42 - offset;
    this.rightDoor.position.x = 0.42 + offset;
  }

  public setButtonGlow(state: 'locked' | 'ready' | 'pressed' | 'jammed' | 'listen'): void {
    if (state === 'locked') {
      this.diegeticBtnMat.emissive.setHex(0x000000);
      this.diegeticBtnMat.emissiveIntensity = 0.0;
    } else if (state === 'jammed') {
      this.diegeticBtnMat.emissive.setHex(0xff2218);
      this.diegeticBtnMat.emissiveIntensity = 2.1;
    } else if (state === 'listen') {
      this.diegeticBtnMat.emissive.setHex(0x3a4854);
      this.diegeticBtnMat.emissiveIntensity = 0.35;
    } else if (state === 'ready') {
      // Subtle realistic worn elevator button pale warm-yellow glow (微黃光)!
      this.diegeticBtnMat.emissive.setHex(0xf5d67a);
      this.diegeticBtnMat.emissiveIntensity = 0.95;
    } else {
      this.diegeticBtnMat.emissive.setHex(0xffe9a6);
      this.diegeticBtnMat.emissiveIntensity = 1.45;
    }
  }

  public setEmergencyLight(on: boolean): void {
    this.emergencyLightOn = on;
    if (!on && !this.blackoutOn && !this.isLobby) {
      const p = ZONE_PALETTES[this.currentZone];
      this.cabinLight.color.setHex(p.cabinLightColor);
      this.cabinLight.intensity = p.cabinLightIntensity;
    }
  }

  public triggerInvertFlash(duration = 0.075): void {
    if (this.reduceScare) return;
    this.invertFlashTimer = Math.max(this.invertFlashTimer, duration);
  }

  public setPanicTilt(tiltRad: number): void {
    this.targetPanicTilt = this.reduceScare ? tiltRad * 0.25 : tiltRad;
  }

  public setDoorClaws(visible: boolean): void {
    this.doorClawsVisible = visible;
    this.doorClawLeft.visible = visible;
    this.doorClawRight.visible = visible;
  }

  public setWallEyes(visible: boolean): void {
    this.wallEyesGroup.visible = visible;
  }

  public setBloodFog(on: boolean): void {
    this.bloodFogOn = on;
    if (on) {
      (this.scene.fog as THREE.FogExp2).color.setHex(0x240303);
      (this.scene.fog as THREE.FogExp2).density = 0.245;
      this.scene.background = new THREE.Color(0x1f0202);
    } else if (!this.isLobby) {
      const p = ZONE_PALETTES[this.currentZone];
      (this.scene.fog as THREE.FogExp2).color.setHex(p.fogColor);
      (this.scene.fog as THREE.FogExp2).density = p.fogDensity;
      this.scene.background = new THREE.Color(p.fogColor);
    }
  }

  public triggerCeilingPeek(tex: THREE.Texture, duration = 0.36): void {
    if (this.reduceScare) return;
    this.ceilingPeekMat.map = tex;
    this.ceilingPeekMat.needsUpdate = true;
    this.ceilingPeekTimer = duration;
    this.ceilingPeekMesh.visible = true;
  }

  public setStowawayVisible(visible: boolean, urgency = 0): void {
    this.stowawayMesh.visible = visible;
    this.stowawayUrgency = urgency;
    if (!visible) {
      this.stowawayMesh.position.set(0, 1.38, 1.18);
      this.stowawayMesh.rotation.z = 0;
    }
  }

  public setDoorL2Cursed(cursed: boolean): void {
    this.doorL2Cursed = cursed;
    this.doorL2Glow.color.setHex(cursed ? 0x8ed4ff : 0xffd088);
  }

  public setBlackout(on: boolean): void {
    this.blackoutOn = on;
    if (on) {
      this.ambientLight.intensity = 0.08;
      this.cabinLight.intensity = 0.4;
      this.backGlowLight.intensity = 0.2;
      this.hallLights.forEach((l) => (l.intensity = 0));
      this.hallTubeMats.forEach((m) => m.color.setHex(0x050505));
    } else {
      this.setZone(this.currentZone);
    }
  }

  /** Physically slams, permanently DENTS/BUCKLES the 3D steel door mesh inward, and stamps a bloody handprint! */
  public triggerDoorImpact(strength = 1.0, addBloodPrint = true): void {
    this.doorBulgeVel += (this.reduceScare ? 2.2 : 4.5) * strength;
    this.triggerShake(0.84 * strength);
    this.redAlertFlash = Math.max(this.redAlertFlash, (this.reduceScare ? 0.15 : 0.42) * strength);

    // Physically deform vertices on left or right steel door so visible 3D metal dents bulge inward!
    const hitLeft = Math.random() < 0.5;
    const targetDoor = hitLeft ? this.leftDoor : this.rightDoor;
    const posAttr = targetDoor.geometry.attributes.position as THREE.BufferAttribute;
    const hitX = (hitLeft ? 0.12 : -0.12) + (Math.random() - 0.5) * 0.32;
    const hitY = (Math.random() - 0.5) * 0.85;
    const radius = 0.36;
    const maxDepth = Math.min(0.11, (this.reduceScare ? 0.032 : 0.068) * strength);

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const dx = vx - hitX;
      const dy = vy - hitY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < radius) {
        const falloff = Math.cos((dist / radius) * (Math.PI * 0.5));
        const dentZ = falloff * falloff * maxDepth;
        // Clamp cumulative deformation so steel looks violently hammered without tearing apart
        const newZ = Math.min(0.16, posAttr.getZ(i) + dentZ);
        posAttr.setZ(i, newZ);
      }
    }
    posAttr.needsUpdate = true;
    targetDoor.geometry.computeVertexNormals();

    if (addBloodPrint && this.bloodPrintCount < this.doorBloodDecals.length) {
      this.doorBloodDecals[this.bloodPrintCount].visible = true;
      this.bloodPrintCount++;
    }
  }

  public resetDoorBloodPrints(): void {
    this.bloodPrintCount = 0;
    this.doorBloodDecals.forEach((d) => (d.visible = false));
    this.doorBulge = 0;
    this.doorBulgeVel = 0;
    // Restore clean flat steel door vertices
    const lPos = this.leftDoor.geometry.attributes.position as THREE.BufferAttribute;
    (lPos.array as Float32Array).set(this.leftDoorBasePos);
    lPos.needsUpdate = true;
    this.leftDoor.geometry.computeVertexNormals();
    const rPos = this.rightDoor.geometry.attributes.position as THREE.BufferAttribute;
    (rPos.array as Float32Array).set(this.rightDoorBasePos);
    rPos.needsUpdate = true;
    this.rightDoor.geometry.computeVertexNormals();
  }

  public setZone(zone: 0 | 1 | 2 | 3): void {
    this.currentZone = zone;
    this.isLobby = false;
    this.corridorGroup.visible = true;
    this.lobbyGroup.visible = false;
    this.sunLight.visible = false;
    this.doubleHappyDecal.visible = zone >= 2;
    this.lanternPivots.forEach((p) => {
      p.visible = zone >= 2;
    });
    this.jossPoints.visible = zone >= 1;
    this.talismanStrips.forEach((s) => {
      s.visible = zone >= 2;
    });

    const p = ZONE_PALETTES[zone];
    (this.scene.fog as THREE.FogExp2).color.setHex(p.fogColor);
    (this.scene.fog as THREE.FogExp2).density = p.fogDensity;
    this.scene.background = new THREE.Color(p.fogColor);

    this.ambientLight.color.setHex(p.ambientColor);
    this.ambientLight.intensity = p.ambientIntensity;
    this.cabinLight.color.setHex(p.cabinLightColor);
    this.cabinLight.intensity = p.cabinLightIntensity;
    this.backGlowLight.color.setHex(p.backGlowColor);
    this.backGlowLight.intensity = p.backGlowIntensity;
    this.postMat.uniforms.uTint.value.set(p.tint[0], p.tint[1], p.tint[2]);

    this.hallLights.forEach((light, i) => {
      light.color.setHex(p.hallLightColor);
      light.intensity = p.hallLightIntensity * (i === 0 ? 1.0 : i === 1 ? 0.85 : 0.65);
    });
    this.hallTubeMats.forEach((mat) => {
      mat.color.setHex(p.hallLightColor);
    });
  }

  public setLobbyMode(): void {
    this.isLobby = true;
    this.blackoutOn = false;
    this.corridorGroup.visible = false;
    this.lobbyGroup.visible = true;
    this.sunLight.visible = true;
    (this.scene.fog as THREE.FogExp2).color.setHex(0xe8dec8);
    (this.scene.fog as THREE.FogExp2).density = 0.036;
    this.scene.background = new THREE.Color(0xeee2c8);
    this.ambientLight.color.setHex(0xfff0d4);
    this.ambientLight.intensity = 1.5;
    this.cabinLight.color.setHex(0xffebd0);
    this.cabinLight.intensity = 10;
    this.postMat.uniforms.uTint.value.set(1.04, 1.0, 0.92);
  }

  public updateLedDisplay(floor: number, descending: boolean, glitchText?: string): void {
    const key = glitchText ? `G-${glitchText}` : `${floor}-${descending ? 1 : 0}`;
    if (key === this.lastLedKey) return;
    this.lastLedKey = key;

    const ctx = this.diegeticLedCtx;
    ctx.fillStyle = '#090404';
    ctx.fillRect(0, 0, 160, 40);
    ctx.strokeStyle = '#3b1c18';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, 158, 38);

    const col = glitchText ? '#ff1e14' : floor === 1 ? '#57e39c' : floor <= 19 ? '#ff2a1e' : '#e08b2d';
    ctx.fillStyle = col;
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = glitchText ?? `${floor === 1 ? '■' : descending ? '▼' : '●'} ${String(floor).padStart(2, '0')}F`;
    ctx.fillText(label, 80, 21);
    this.diegeticLedTex.needsUpdate = true;
  }

  public setInteractiveDoors(l2Open: number, r2Open: number, hatchOpen: number): void {
    this.doorL2Open = l2Open;
    this.doorR2Open = r2Open;
    this.hatchOpen = hatchOpen;
  }

  public triggerShake(amount: number): void {
    const scale = this.reduceScare ? 0.35 : 1.0;
    this.shakeIntensity = Math.max(this.shakeIntensity, amount * scale);
    this.glitchSpike = Math.max(this.glitchSpike, amount * scale * 0.95);
  }

  public setDescendVibration(v: number): void {
    this.descendVibration = v;
  }

  public setJumpscareZoom(z: number): void {
    this.jumpscareZoom = z;
  }

  public triggerRedAlert(amount: number): void {
    this.redAlertFlash = Math.max(this.redAlertFlash, amount);
    this.glitchSpike = Math.max(this.glitchSpike, amount * 0.85);
  }

  public clearEntities(): void {
    while (this.entityLayer.children.length > 0) {
      this.entityLayer.remove(this.entityLayer.children[0]);
    }
  }

  public resize(w: number, h: number): void {
    const aspect = w / h;
    const isPortrait = aspect < 0.78;
    const rw = isPortrait ? 288 : 480;
    const rh = isPortrait ? 512 : Math.max(270, Math.round(480 / aspect));
    this.camera.aspect = aspect;
    this.camera.fov = isPortrait ? 74 : 64;
    this.camera.updateProjectionMatrix();
    this.renderTarget.setSize(rw, rh);
    this.postMat.uniforms.uRes.value.set(rw, rh);
    this.renderer.setSize(w, h);
  }

  public update(dt: number): void {
    this.swayTime += dt;
    this.flickerPhase += dt;

    // Physical spring-bounce steel door bulge + violent recoil twist when hammered from outside!
    const springK = 165;
    const damp = 11.5;
    this.doorBulgeVel += (-springK * this.doorBulge - damp * this.doorBulgeVel) * dt;
    this.doorBulge += this.doorBulgeVel * dt;
    const dz = Math.max(-0.05, Math.min(0.21, this.doorBulge));
    this.leftDoor.position.z = -0.01 + dz;
    this.rightDoor.position.z = -0.01 + dz * 0.94;
    this.leftDoor.rotation.y = dz * 1.05;
    this.rightDoor.rotation.y = -dz * 1.02;

    // Gentle eerie swaying of lanterns & paper talismans (only when visible!)
    if (this.currentZone >= 2 && !this.isLobby) {
      this.lanternPivots.forEach((p, idx) => {
        p.rotation.z = Math.sin(this.swayTime * 1.1 + idx * 1.4) * 0.085;
      });
      this.talismanStrips.forEach((s, idx) => {
        s.rotation.x = Math.sin(this.swayTime * 1.6 + idx * 0.9) * 0.06;
      });
    }

    // Only update & upload Joss paper particle buffer when actually visible!
    if (this.jossPoints.visible && !this.isLobby && this.doorProgress > 0.02) {
      const pos = this.jossPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * (0.24 + (i % 4) * 0.04);
        let x = pos.getX(i) + Math.sin(this.swayTime * 1.4 + i) * dt * 0.06;
        if (y < 0.08) {
          y = 2.6;
          const side = i % 2 === 0 ? -1 : 1;
          x = side * (0.82 + Math.random() * 0.68);
        }
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    this.doorL2Pivot.rotation.y = this.doorL2Open * 1.15;
    const l2Visible = this.doorL2Open > 0.01;
    this.doorL2Glow.visible = l2Visible;
    if (l2Visible) {
      const l2Flicker = this.doorL2Cursed ? (Math.sin(this.flickerPhase * 34) > 0.2 ? 1.0 : 0.15) : 1.0;
      this.doorL2Glow.intensity = this.doorL2Open * 7.2 * l2Flicker;
    }

    this.doorR2Pivot.rotation.y = -this.doorR2Open * 1.38;
    const r2Visible = this.doorR2Open > 0.01;
    this.doorR2Glow.visible = r2Visible;
    if (r2Visible) {
      this.doorR2Glow.intensity = this.doorR2Open * 10.5;
    }

    this.ceilingHatch.position.y = 2.795 + this.hatchOpen * 0.25;
    this.ceilingHatch.position.x = this.hatchOpen * 0.92;
    this.ceilingHatch.rotation.z = this.hatchOpen * 0.35;

    if (!this.isLobby && !this.blackoutOn) {
      const p = ZONE_PALETTES[this.currentZone];
      this.hallLights.forEach((light, i) => {
        const baseScale = i === 0 ? 1.0 : i === 1 ? 0.85 : 0.65;
        let mult = 1.0;
        if (this.currentZone === 0 && i === 2) {
          mult = Math.sin(this.flickerPhase * 22) > 0.78 ? 0.25 : 1.0;
        } else if (this.currentZone === 1 && i >= 1) {
          mult = Math.sin(this.flickerPhase * (16 + i * 9)) > 0.68 ? 0.15 : 1.0;
        } else if (this.currentZone === 2) {
          mult = Math.sin(this.flickerPhase * (13 + i * 5)) > 0.55 ? 0.18 : 1.0;
        } else if (this.currentZone === 3) {
          mult = Math.sin(this.flickerPhase * 9.0 + i) > 0.15 ? 1.15 : 0.08;
        }
        light.intensity = p.hallLightIntensity * baseScale * mult;
        this.hallTubeMats[i].color.setHex(p.hallLightColor).multiplyScalar(0.3 + 0.7 * mult);
      });
    }

    if (this.emergencyLightOn && !this.isLobby) {
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(this.flickerPhase * 9.5));
      this.cabinLight.color.setHex(0xff1a12);
      this.cabinLight.intensity = 6.5 * pulse;
    }

    if (this.doorClawsVisible) {
      this.doorClawLeft.position.y = 0.08 + (Math.random() - 0.5) * 0.035;
      this.doorClawRight.position.y = -0.14 + (Math.random() - 0.5) * 0.035;
      this.doorClawLeft.rotation.z = (Math.random() - 0.5) * 0.14;
      this.doorClawRight.rotation.z = (Math.random() - 0.5) * 0.14;
    }

    if (this.wallEyesGroup.visible) {
      this.wallEyesGroup.children.forEach((pair, idx) => {
        pair.visible = Math.sin(this.flickerPhase * (3.2 + (idx % 5) * 0.9) + idx * 1.7) > -0.78;
      });
    }

    if (this.ceilingPeekTimer > 0) {
      this.ceilingPeekTimer = Math.max(0, this.ceilingPeekTimer - dt);
      const t = this.ceilingPeekTimer / 0.36;
      // Snaps down from top edge of cabin frame then yanks back up!
      const drop = Math.sin(Math.min(1, (1 - t) * 1.35) * Math.PI);
      this.ceilingPeekMesh.position.y = 2.68 - drop * 0.68;
      this.ceilingPeekMesh.position.x = (Math.random() - 0.5) * 0.08;
      this.ceilingPeekMesh.rotation.z = (Math.random() - 0.5) * 0.16;
      if (this.ceilingPeekTimer === 0) {
        this.ceilingPeekMesh.visible = false;
      }
    }

    if (this.stowawayMesh.visible) {
      const u = Math.max(0, Math.min(1, this.stowawayUrgency));
      const jit = this.reduceScare ? 0.012 : 0.038 + u * 0.055;
      this.stowawayMesh.position.set(
        (Math.random() - 0.5) * jit * 2.2,
        1.38 + (Math.random() - 0.5) * jit * 1.4,
        1.14 + u * 0.42
      );
      this.stowawayMesh.rotation.z = (Math.random() - 0.5) * (0.08 + u * 0.14);
    }

    if (this.bloodFogOn && !this.isLobby) {
      (this.scene.fog as THREE.FogExp2).density = 0.235 + Math.sin(this.swayTime * 2.4) * 0.025;
    }

    this.invertFlashTimer = Math.max(0, this.invertFlashTimer - dt);
    this.panicTilt += (this.targetPanicTilt - this.panicTilt) * Math.min(1, dt * 6.5);

    this.redAlertFlash = Math.max(0, this.redAlertFlash - dt * 1.8);
    this.glitchSpike = Math.max(0, this.glitchSpike - dt * 1.6);

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.18;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.14;
    const vibY = Math.sin(this.swayTime * 48) * this.descendVibration * 0.01;

    this.camera.position.set(
      this.baseCamPos.x + Math.sin(this.swayTime * 0.75) * 0.02 + sx,
      this.baseCamPos.y + Math.sin(this.swayTime * 1.35) * 0.015 + sy + vibY,
      this.baseCamPos.z - this.jumpscareZoom * 1.08
    );
    this.camera.lookAt(
      this.baseLookAt.x + Math.sin(this.swayTime * 0.45) * 0.03 + sx * 0.5,
      this.baseLookAt.y + sy * 0.5,
      this.baseLookAt.z
    );
    this.camera.rotation.z += this.panicTilt;

    this.postMat.uniforms.uTime.value = this.swayTime;
    this.postMat.uniforms.uGlitch.value = this.reduceScare ? this.glitchSpike * 0.25 : this.glitchSpike;
    this.postMat.uniforms.uHorrorPulse.value = this.reduceScare ? this.redAlertFlash * 0.22 : this.redAlertFlash;
    this.postMat.uniforms.uInvert.value = this.reduceScare ? 0 : this.invertFlashTimer > 0 ? 0.92 : 0;

    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }

  public getDoorProgress(): number {
    return this.doorProgress;
  }

  public dispose(): void {
    this.renderTarget.dispose();
    this.renderer.dispose();
  }
}
