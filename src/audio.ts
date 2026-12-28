export type JumpscareAudioStyle = 'scream' | 'smile' | 'stowaway' | 'micro' | 'fakeout';

/**
 * Cinema-grade procedural horror sound engine:
 * - Custom stereo metallic elevator-shaft Convolution Reverb (ConvolverNode)
 * - Soft-clipping analog tape saturator + master dynamics compressor
 * - Binaural infrasound sub-drone + formant vocal synthesis + FM waterphone metal screeches
 * - Zero cheap single-oscillator beeps
 */
export class ElevatorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private saturator: WaveShaperNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private humGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private currentZoneLevel = 0.068;
  public muted = false;
  public reduceScare = false;
  private unlocked = false;

  private makeSoftClipCurve(drive = 2.4): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  /** Synthesizes a realistic 2.4s dark metallic elevator-shaft + concrete-hallway stereo IR */
  private buildShaftImpulse(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const duration = 2.4;
    const len = Math.floor(sr * duration);
    const ir = ctx.createBuffer(2, len, sr);
    // Early steel-wall reflection tap times (seconds)
    const earlyTaps = [0.014, 0.027, 0.043, 0.068, 0.095, 0.132];

    for (let ch = 0; ch < 2; ch++) {
      const out = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const decay = Math.exp(-t * (2.6 + ch * 0.15));
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency damping so tail sounds like dark concrete/metal, not hiss
        const alpha = Math.max(0.06, 0.55 - t * 0.22);
        lp += alpha * (white - lp);
        // Subtle metallic shaft resonance modulation
        const metal = 1 + 0.14 * Math.sin(t * (148 + ch * 11) * Math.PI * 2);
        out[i] = lp * decay * metal * 0.52;
      }
      // Stamp crisp early reflections off cabin walls
      earlyTaps.forEach((tapSec, idx) => {
        const idxSample = Math.floor((tapSec + ch * 0.004) * sr);
        if (idxSample < len) {
          out[idxSample] += (idx % 2 === 0 ? 1 : -1) * (0.42 / (idx + 1));
        }
      });
    }
    return ir;
  }

  private routeOut(node: AudioNode, wetAmount = 0.28, pan?: number): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    let tail: AudioNode = node;
    if (typeof pan === 'number' && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.96, Math.min(0.96, pan));
      node.connect(panner);
      tail = panner;
    }
    tail.connect(this.dryBus);
    if (wetAmount > 0.001) {
      const wet = this.ctx.createGain();
      wet.gain.value = wetAmount;
      tail.connect(wet);
      wet.connect(this.reverbSend);
    }
  }

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    // Master studio horror chain: dryBus + reverb -> soft saturator -> dynamics compressor -> masterGain
    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 1.0;

    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.72;
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.buildShaftImpulse(this.ctx);

    this.saturator = this.ctx.createWaveShaper();
    this.saturator.curve = this.makeSoftClipCurve(1.85);
    this.saturator.oversample = '2x';

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -10;
    this.compressor.knee.value = 14;
    this.compressor.ratio.value = 8;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.18;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.88;

    this.dryBus.connect(this.saturator);
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(this.saturator);
    this.saturator.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Generate white noise & darker pink noise buffers (3s loop)
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    this.pinkBuffer = this.ctx.createBuffer(1, len, sr);
    const wData = this.noiseBuffer.getChannelData(0);
    const pData = this.pinkBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      wData[i] = w;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }

    // Deep suffocating binaural infrasound sub-drone + fluorescent ballast hum + shaft draft
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = this.currentZoneLevel;
    this.routeOut(this.humGain, 0.22);

    // Binaural beating sub-drones (34Hz L vs 36.4Hz R creates eerie physical pressure)
    const droneSpecs: [number, OscillatorType, number, number][] = [
      [34.0, 'sine', 0.72, -0.55],
      [36.4, 'sine', 0.72, 0.55],
      [59.8, 'triangle', 0.28, 0],
      [119.4, 'sawtooth', 0.14, 0],
    ];
    droneSpecs.forEach(([freq, type, gainVal, panVal]) => {
      const osc = this.ctx!.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = freq > 80 ? 185 : 95;
      const g = this.ctx!.createGain();
      g.gain.value = gainVal;
      osc.connect(lp);
      lp.connect(g);
      if (typeof this.ctx!.createStereoPanner === 'function') {
        const p = this.ctx!.createStereoPanner();
        p.pan.value = panVal;
        g.connect(p);
        p.connect(this.humGain!);
      } else {
        g.connect(this.humGain!);
      }
      osc.start();
    });

    // Dark hollow shaft air-draft sweeping slowly in the background
    const draftSrc = this.ctx.createBufferSource();
    draftSrc.buffer = this.pinkBuffer;
    draftSrc.loop = true;
    const draftBp = this.ctx.createBiquadFilter();
    draftBp.type = 'bandpass';
    draftBp.frequency.value = 140;
    draftBp.Q.value = 2.8;
    const draftLfo = this.ctx.createOscillator();
    draftLfo.frequency.value = 0.11;
    const draftLfoGain = this.ctx.createGain();
    draftLfoGain.gain.value = 65;
    draftLfo.connect(draftLfoGain);
    draftLfoGain.connect(draftBp.frequency);
    const draftG = this.ctx.createGain();
    draftG.gain.value = 0.42;
    draftSrc.connect(draftBp);
    draftBp.connect(draftG);
    draftG.connect(this.humGain);
    draftSrc.start();
    draftLfo.start();

    // Heavy mechanical shaft rumble while elevator descends
    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0;
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this.pinkBuffer;
    noiseSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'bandpass';
    rFilter.frequency.value = 78;
    rFilter.Q.value = 1.2;
    noiseSrc.connect(rFilter);
    rFilter.connect(this.rumbleGain);
    this.routeOut(this.rumbleGain, 0.35);
    noiseSrc.start();

    this.unlocked = true;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.88, this.ctx.currentTime, 0.03);
    }
  }

  setZoneAmbience(zone: 0 | 1 | 2 | 3): void {
    if (!this.humGain || !this.ctx) return;
    const level = [0.062, 0.092, 0.125, 0.16][zone];
    this.currentZoneLevel = level;
    this.humGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
  }

  /** Drops cabin/hall drone to suffocating dead silence before an ambush or acoustic stalker */
  setDeadSilence(on: boolean): void {
    if (!this.humGain || !this.ctx) return;
    this.humGain.gain.setTargetAtTime(on ? 0.002 : this.currentZoneLevel, this.ctx.currentTime, 0.1);
  }

  setMoving(moving: boolean): void {
    if (!this.rumbleGain || !this.ctx) return;
    this.rumbleGain.gain.setTargetAtTime(moving ? 0.48 : 0.0, this.ctx.currentTime, moving ? 0.15 : 0.22);
  }

  /**
   * CINEMA-GRADE 6-LAYER HORROR JUMPSCARE ENGINE
   * Styles: 'scream' (full breach), 'smile' (eerie uncanny distortion), 'stowaway' (cabin ambush),
   *         'micro' (blackout / ceiling peek), 'fakeout' (last-frame door slam!)
   */
  playUncannyJumpscare(style: JumpscareAudioStyle = 'scream'): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.36 : 1.0;
    const isMicro = style === 'micro';
    const isFakeout = style === 'fakeout';
    const preDelay = isMicro ? 0.0 : 0.028;
    const hitT = now + preDelay;
    const dur = isMicro ? 0.42 : isFakeout ? 0.62 : 1.38;

    // LAYER 1: Pre-transient reverse vacuum breath suck (makes the slam feel 3x heavier!)
    if (!isMicro) {
      const vac = this.ctx.createBufferSource();
      vac.buffer = this.noiseBuffer;
      const vbp = this.ctx.createBiquadFilter();
      vbp.type = 'bandpass';
      vbp.frequency.setValueAtTime(320, now);
      vbp.frequency.exponentialRampToValueAtTime(2400, hitT);
      const vg = this.ctx.createGain();
      vg.gain.setValueAtTime(0.001, now);
      vg.gain.exponentialRampToValueAtTime(0.28 * scale, hitT - 0.004);
      vg.gain.linearRampToValueAtTime(0.0001, hitT);
      vac.connect(vbp);
      vbp.connect(vg);
      this.routeOut(vg, 0.15);
      vac.start(now);
      vac.stop(hitT + 0.01);
    }

    // LAYER 2: Chest-punching sub-bass drop (125Hz -> 20Hz through soft-clip saturation)
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMicro ? 98 : 138, hitT);
    sub.frequency.exponentialRampToValueAtTime(20, hitT + (isMicro ? 0.28 : 0.62));
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime((isMicro ? 0.52 : 0.85) * scale, hitT);
    subG.gain.exponentialRampToValueAtTime(0.001, hitT + (isMicro ? 0.34 : 0.72));
    sub.connect(subG);
    this.routeOut(subG, 0.25);
    sub.start(hitT);
    sub.stop(hitT + 0.76);

    // LAYER 3: FM Waterphone / Bowed-Metal Dissonant Cluster (authentic Conjuring/Insidious metallic terror!)
    const metalFreqs =
      style === 'smile'
        ? [277.18, 293.66, 587.33, 1174.66]
        : style === 'stowaway'
          ? [311.13, 440.0, 622.25, 1318.5, 1975.5]
          : isMicro
            ? [466.16, 659.25, 1480.0]
            : [233.08, 329.63, 466.16, 698.46, 1396.9, 2217.5];

    metalFreqs.forEach((f, idx) => {
      const car = this.ctx!.createOscillator();
      const mod = this.ctx!.createOscillator();
      const modG = this.ctx!.createGain();
      car.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      mod.type = 'sine';
      // Inharmonic FM ratio creates metallic waterphone shimmer
      mod.frequency.setValueAtTime(f * 1.414, hitT);
      modG.gain.setValueAtTime(f * (isMicro ? 0.45 : 0.95), hitT);
      modG.gain.exponentialRampToValueAtTime(f * 0.08, hitT + dur);

      car.frequency.setValueAtTime(f, hitT);
      car.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 1.14 : 0.84), hitT + dur * 0.88);

      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3.2;
      bp.frequency.setValueAtTime(Math.min(4800, f * 1.8), hitT);
      bp.frequency.exponentialRampToValueAtTime(Math.max(220, f * 0.65), hitT + dur);

      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, hitT);
      g.gain.linearRampToValueAtTime((isMicro ? 0.095 : 0.13) * scale, hitT + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, hitT + dur);

      mod.connect(modG);
      modG.connect(car.frequency);
      car.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.72, (idx % 2 === 0 ? -0.55 : 0.55));
      mod.start(hitT);
      car.start(hitT);
      mod.stop(hitT + dur + 0.05);
      car.stop(hitT + dur + 0.05);
    });

    // LAYER 4: Distorted Human Vocal-Tract Formant Shriek (F1 + F2 + F3 parallel formants!)
    if (style === 'scream' || style === 'stowaway' || style === 'fakeout') {
      const vocalSrc = this.ctx.createOscillator();
      vocalSrc.type = 'sawtooth';
      vocalSrc.frequency.setValueAtTime(style === 'stowaway' ? 192 : 165, hitT);
      vocalSrc.frequency.linearRampToValueAtTime(style === 'fakeout' ? 245 : 310, hitT + 0.14);
      vocalSrc.frequency.exponentialRampToValueAtTime(118, hitT + dur * 0.85);

      // Erratic terrified throat-flutter LFO
      const flutter = this.ctx.createOscillator();
      flutter.frequency.value = 26;
      const flutterG = this.ctx.createGain();
      flutterG.gain.value = 22;
      flutter.connect(flutterG);
      flutterG.connect(vocalSrc.frequency);

      const breathNoise = this.ctx.createBufferSource();
      breathNoise.buffer = this.noiseBuffer;

      const mix = this.ctx.createGain();
      mix.gain.setValueAtTime(0.001, hitT);
      mix.gain.linearRampToValueAtTime(0.42 * scale, hitT + 0.018);
      mix.gain.exponentialRampToValueAtTime(0.001, hitT + dur * 0.92);
      vocalSrc.connect(mix);
      breathNoise.connect(mix);

      // 3 human scream vocal formants
      const formants: [number, number, number][] = [
        [780, 6.0, 0.75],
        [2180, 8.5, 0.55],
        [3120, 10.0, 0.35],
      ];
      formants.forEach(([freq, q, gVal]) => {
        const fBp = this.ctx!.createBiquadFilter();
        fBp.type = 'bandpass';
        fBp.frequency.setValueAtTime(freq, hitT);
        fBp.frequency.exponentialRampToValueAtTime(freq * 0.76, hitT + dur * 0.9);
        fBp.Q.value = q;
        const fg = this.ctx!.createGain();
        fg.gain.value = gVal;
        mix.connect(fBp);
        fBp.connect(fg);
        this.routeOut(fg, 0.62);
      });

      vocalSrc.start(hitT);
      flutter.start(hitT);
      breathNoise.start(hitT);
      vocalSrc.stop(hitT + dur);
      flutter.stop(hitT + dur);
      breathNoise.stop(hitT + dur);
    }

    // LAYER 5: Crisp Metallic Door / Bone Crunch Transient Burst
    const crunch = this.ctx.createBufferSource();
    crunch.buffer = this.noiseBuffer;
    const cHp = this.ctx.createBiquadFilter();
    cHp.type = 'bandpass';
    cHp.frequency.setValueAtTime(2600, hitT);
    cHp.frequency.exponentialRampToValueAtTime(340, hitT + 0.24);
    cHp.Q.value = 1.6;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime((isMicro ? 0.36 : 0.58) * scale, hitT);
    cG.gain.exponentialRampToValueAtTime(0.001, hitT + 0.28);
    crunch.connect(cHp);
    cHp.connect(cG);
    this.routeOut(cG, 0.5);
    crunch.start(hitT);
    crunch.stop(hitT + 0.32);
  }

  playFloorTick(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    // Heavy mechanical shaft relay clunk
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.065);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    this.routeOut(g, 0.35);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Eerie bronze funeral bell / reverberant antique elevator chime */
  playChime(lobby = false): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    if (lobby) {
      [392, 493.88, 587.33].forEach((freq, i) => {
        const t = now + i * 0.24;
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);
        osc.connect(g);
        this.routeOut(g, 0.55);
        osc.start(t);
        osc.stop(t + 1.35);
      });
      return;
    }

    // Slightly detuned metallic bell harmonics drifting downward in the shaft reverb
    [277.18, 415.3, 587.33, 834.0].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (i === 3 ? 0.96 : 0.985), now + 1.65);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.13 : 0.036, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 1.75);
      osc.connect(g);
      this.routeOut(g, 0.62);
      osc.start(now);
      osc.stop(now + 1.8);
    });
  }

  /** Starts as warm 1F dawn lobby chime, then tape-melts downward into a hellish tritone groan! */
  playFakeLobbyShatter(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    [587.33, 493.88, 392.0].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (i === 1 ? 0.21 : 0.17), now + 1.05);
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, now);
      lp.frequency.exponentialRampToValueAtTime(190, now + 1.05);
      g.gain.setValueAtTime(0.18 * scale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(lp);
      lp.connect(g);
      this.routeOut(g, 0.65);
      osc.start(now);
      osc.stop(now + 1.2);
    });

    this.playUncannyJumpscare('micro');
  }

  /** Realistic heavy brushed-steel hydraulic door slide + rail rattle + resonant steel latch */
  playDoorSlide(opening: boolean): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Metallic rail friction
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.8;
    filter.frequency.setValueAtTime(opening ? 210 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(opening ? 580 : 120, now + 0.64);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.05);
    g.gain.setValueAtTime(0.28, now + 0.44);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    src.connect(filter);
    filter.connect(g);
    this.routeOut(g, 0.42);
    src.start(now);
    src.stop(now + 0.75);

    // Subtle hydraulic motor whine
    const mot = this.ctx.createOscillator();
    mot.type = 'sine';
    mot.frequency.setValueAtTime(opening ? 88 : 112, now);
    mot.frequency.linearRampToValueAtTime(opening ? 108 : 74, now + 0.55);
    const mg = this.ctx.createGain();
    mg.gain.setValueAtTime(0.001, now);
    mg.gain.linearRampToValueAtTime(0.045, now + 0.08);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    mot.connect(mg);
    this.routeOut(mg, 0.25);
    mot.start(now);
    mot.stop(now + 0.65);

    if (!opening) {
      // Heavy reverberant iron-door slam thud
      const t = now + 0.4;
      const osc = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, t);
      osc.frequency.exponentialRampToValueAtTime(22, t + 0.28);
      tg.gain.setValueAtTime(0.46, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(tg);
      this.routeOut(tg, 0.52);
      osc.start(t);
      osc.stop(t + 0.35);
    }
  }

  /** Mechanical relay tick when real elevator close button lights pale amber */
  playLatchUnlock(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.04);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    this.routeOut(g, 0.28);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playButtonClick(locked: boolean): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = locked ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(locked ? 112 : 360, now);
    osc.frequency.exponentialRampToValueAtTime(locked ? 68 : 145, now + 0.055);
    g.gain.setValueAtTime(locked ? 0.11 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    this.routeOut(g, 0.2);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Harsh metallic door motor stall + electrical arc snap + reverberant groan when door jams */
  playDoorJam(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    [158, 169].forEach((f) => {
      const motor = this.ctx!.createOscillator();
      const mg = this.ctx!.createGain();
      motor.type = 'sawtooth';
      motor.frequency.setValueAtTime(f, now);
      motor.frequency.linearRampToValueAtTime(f * 0.36, now + 0.38);
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 640;
      mg.gain.setValueAtTime(0.2 * scale, now);
      mg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      motor.connect(lp);
      lp.connect(mg);
      this.routeOut(mg, 0.48);
      motor.start(now);
      motor.stop(now + 0.45);
    });

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1750;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(hp);
    hp.connect(ng);
    this.routeOut(ng, 0.45);
    src.start(now);
    src.stop(now + 0.28);
  }

  /** Heavy hydraulic metallic crunch on each mash input to force jammed door shut */
  playJamForceHit(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    this.routeOut(g, 0.4);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Authentic sharp elevator door-obstruction double beep with cabin echo before door snaps open! */
  playSensorBeep(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.55 : 1.0;
    [0, 0.115].forEach((offset) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1980, t);
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      g.gain.setValueAtTime(0.13 * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(lp);
      lp.connect(g);
      this.routeOut(g, 0.48);
      osc.start(t);
      osc.stop(t + 0.095);
    });
  }

  /** Deep pressure thud + metallic sigh when a Weeping-Angel entity teleports closer during a dark blink */
  playStrobeShift(): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.28);
    g.gain.setValueAtTime(0.55 * scale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(g);
    this.routeOut(g, 0.55);
    sub.start(now);
    sub.stop(now + 0.34);

    const air = this.ctx.createBufferSource();
    air.buffer = this.pinkBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(640, now);
    bp.frequency.exponentialRampToValueAtTime(180, now + 0.24);
    const ag = this.ctx.createGain();
    ag.gain.setValueAtTime(0.24 * scale, now);
    ag.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    air.connect(bp);
    bp.connect(ag);
    this.routeOut(ag, 0.55);
    air.start(now);
    air.stop(now + 0.28);
  }

  /** Cable snap + howling shaft plunge + emergency brake screech during mid-shaft malfunction */
  playCableDrop(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.46 : 1.0;

    const snap = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(920, now);
    snap.frequency.exponentialRampToValueAtTime(48, now + 0.26);
    sg.gain.setValueAtTime(0.38 * scale, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    snap.connect(sg);
    this.routeOut(sg, 0.65);
    snap.start(now);
    snap.stop(now + 0.32);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 4.2;
    bp.frequency.setValueAtTime(260, now + 0.06);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.68);
    bp.frequency.exponentialRampToValueAtTime(160, now + 0.98);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now + 0.04);
    ng.gain.linearRampToValueAtTime(0.42 * scale, now + 0.2);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
    src.connect(bp);
    bp.connect(ng);
    this.routeOut(ng, 0.65);
    src.start(now + 0.04);
    src.stop(now + 1.06);
  }

  /** Stereo-panned metallic fingernails scraping steel roof right beside one ear! */
  playCabinScratch(pan: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 9.5;
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.linearRampToValueAtTime(2950, now + 0.26);
    bp.frequency.exponentialRampToValueAtTime(840, now + 0.66);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26 * scale, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    src.connect(bp);
    bp.connect(g);
    this.routeOut(g, 0.58, pan);
    src.start(now);
    src.stop(now + 0.72);
  }

  /** Eerie close-up raspy breathing while a blind acoustic hunter listens at the open door */
  playListenBreath(pan = 0): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 4.6;
    bp.frequency.setValueAtTime(380, now);
    bp.frequency.linearRampToValueAtTime(660, now + 0.42);
    bp.frequency.linearRampToValueAtTime(290, now + 0.92);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.34);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
    src.connect(bp);
    bp.connect(g);
    this.routeOut(g, 0.45, pan);
    src.start(now);
    src.stop(now + 1.0);
  }

  /** Unsettling high-frequency tinnitus ear-ringing after a near-miss or shock */
  playTinnitus(durationSec = 1.8): void {
    if (!this.ctx || !this.dryBus || this.reduceScare) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3820, now);
    osc.frequency.linearRampToValueAtTime(3690, now + durationSec);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);
    osc.connect(g);
    this.routeOut(g, 0.25);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  /** Sharp analog VHS tape-splice snap + sub-thump for 1-frame subliminal flashes */
  playSubliminalSnap(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer || this.reduceScare) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    src.connect(bp);
    bp.connect(g);
    this.routeOut(g, 0.5);
    src.start(now);
    src.stop(now + 0.11);
  }

  playFootstep(distanceRatio: number, heavy = false, pan = 0): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.03, Math.min(0.45, (1 - distanceRatio * 0.7) * (heavy ? 0.56 : 0.24)));
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = heavy ? 'lowpass' : 'bandpass';
    filter.frequency.value = heavy ? 145 + Math.random() * 40 : 520 + Math.random() * 180;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.085));
    src.connect(filter);
    filter.connect(g);
    this.routeOut(g, 0.45 + distanceRatio * 0.35, pan);
    src.start(now);
    src.stop(now + 0.22);
  }

  playSavedConfirm(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    [493.88, 659.25].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.065, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.26);
      osc.connect(g);
      this.routeOut(g, 0.38);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.28);
    });
  }

  /** Soft wooden creak for genuine safe Door L2 survivor */
  playDoorL2Click(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.linearRampToValueAtTime(240, now + 0.38);
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.linearRampToValueAtTime(118, now + 0.38);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(lp);
    lp.connect(g);
    this.routeOut(g, 0.55, -0.5);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  /** Slightly discordant cold hinge scrape for cursed Door L2 mimic */
  playCursedDoorL2Creak(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    [138, 146.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 7.2;
      bp.frequency.setValueAtTime(i === 0 ? 310 : 620, now);
      bp.frequency.exponentialRampToValueAtTime(140, now + 0.58);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.72, now + 0.58);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      osc.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.6, -0.5);
      osc.start(now);
      osc.stop(now + 0.65);
    });
  }

  /** Electrical relay clack + sudden fluorescent blackout hum cut */
  playBlackoutSnap(on: boolean): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1450 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 420 : 48, now + 0.06);
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    this.routeOut(g, 0.45);
    osc.start(now);
    osc.stop(now + 0.095);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = on ? 1950 : 400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(bp);
    bp.connect(ng);
    this.routeOut(ng, 0.42);
    src.start(now);
    src.stop(now + 0.15);
  }

  /** 0-frame startup terror: instant dead-room sub-bass gut punch + bowed metal sting */
  playFrameZeroSting(): void {
    this.playUncannyJumpscare('micro');
  }

  /** Heavy door crash / ceiling splat with cavernous corridor echo */
  playAmbushSlam(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.52);
    og.gain.setValueAtTime(0.68 * scale, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(og);
    this.routeOut(og, 0.58);
    osc.start(now);
    osc.stop(now + 0.6);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1250;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.44 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(lp);
    lp.connect(ng);
    this.routeOut(ng, 0.55);
    src.start(now);
    src.stop(now + 0.4);
  }

  /** Deeply unsettling non-telegraphing mimic transformation (wet bone snaps + sub-throat rattle + reverse breath) */
  playMimicReveal(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;

    [0, 0.068, 0.145].forEach((offset, idx) => {
      const t = now + offset;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3.2 + idx;
      bp.frequency.setValueAtTime(idx === 1 ? 680 : 410, t);
      bp.frequency.exponentialRampToValueAtTime(160, t + 0.06);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime((idx === 0 ? 0.14 : 0.11) * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      src.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.48);
      src.start(t);
      src.stop(t + 0.09);
    });

    const subLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    subLfo.frequency.value = 14.5 + Math.random() * 4.5;
    lfoGain.gain.value = 0.05 * scale;
    subLfo.connect(lfoGain);

    [41.5, 45.2, 87.6].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * (i === 1 ? 0.85 : 0.92), now + 1.2);
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = i === 2 ? 155 : 95;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime((i === 2 ? 0.065 : 0.11) * scale, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.3);
      if (i === 1) lfoGain.connect(g.gain);
      osc.connect(lp);
      lp.connect(g);
      this.routeOut(g, 0.42);
      osc.start(now);
      osc.stop(now + 1.35);
    });
    subLfo.start(now);
    subLfo.stop(now + 1.35);

    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'bandpass';
    bFilter.Q.value = 4.6;
    bFilter.frequency.setValueAtTime(240, now + 0.05);
    bFilter.frequency.exponentialRampToValueAtTime(720, now + 0.56);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.001, now + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.12 * scale, now + 0.54);
    bg.gain.linearRampToValueAtTime(0.0005, now + 0.58);
    breath.connect(bFilter);
    bFilter.connect(bg);
    this.routeOut(bg, 0.52);
    breath.start(now + 0.05);
    breath.stop(now + 0.62);
  }

  /** Low funeral brass resonance on successful block */
  playBlockedSafe(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    [196, 277.18].forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.64, now + 0.48);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(g);
      this.routeOut(g, 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    });
  }

  /** Realistic chest-thumping lub-dub heartbeat + muffled arterial blood rush */
  playHeartbeat(): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    [0, 0.22].forEach((offset, i) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 68 : 54, t);
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.18);
      g.gain.setValueAtTime(i === 0 ? 0.46 : 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      osc.connect(g);
      this.routeOut(g, 0.18);
      osc.start(t);
      osc.stop(t + 0.23);

      // Muffled blood-rush whoosh
      const blood = this.ctx!.createBufferSource();
      blood.buffer = this.pinkBuffer!;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 160;
      const bg = this.ctx!.createGain();
      bg.gain.setValueAtTime(i === 0 ? 0.18 : 0.11, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      blood.connect(lp);
      lp.connect(bg);
      this.routeOut(bg, 0.12);
      blood.start(t);
      blood.stop(t + 0.18);
    });
  }

  /** Terrifying multi-layered feral door pounding: hollow steel sub-boom + sheet-metal denting/buckling warp + track rattle */
  playDoorBang(hits = 2): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    // Uneven, frantic, predatory slam cadence (e.g. BAM-BAM... BAM!)
    let acc = 0;
    for (let h = 0; h < hits; h++) {
      if (h > 0) {
        acc += h === 1 ? 0.12 + Math.random() * 0.05 : 0.19 + Math.random() * 0.09;
      }
      const t = now + acc;
      const pan = (h % 2 === 0 ? -0.35 : 0.35) + (Math.random() - 0.5) * 0.2;

      // 1) Chest-rattling hollow steel cabinet sub-impact (142Hz -> 18Hz)
      const boom = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(142 + Math.random() * 24, t);
      boom.frequency.exponentialRampToValueAtTime(18, t + 0.42);
      bg.gain.setValueAtTime(0.84 * scale, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      boom.connect(bg);
      this.routeOut(bg, 0.65, pan * 0.5);
      boom.start(t);
      boom.stop(t + 0.5);

      // 2) Sheet-metal oil-canning / dent-buckling FM warp groan (metallic plate bending inward!)
      const buckleCar = this.ctx.createOscillator();
      const buckleMod = this.ctx.createOscillator();
      const buckleModG = this.ctx.createGain();
      buckleCar.type = 'sawtooth';
      buckleMod.type = 'sine';
      const baseF = 185 + h * 28 + Math.random() * 30;
      buckleCar.frequency.setValueAtTime(baseF, t);
      buckleCar.frequency.exponentialRampToValueAtTime(baseF * 1.48, t + 0.055);
      buckleCar.frequency.exponentialRampToValueAtTime(baseF * 0.62, t + 0.36);
      buckleMod.frequency.setValueAtTime(baseF * 1.414, t);
      buckleModG.gain.setValueAtTime(baseF * 0.9, t);
      buckleModG.gain.exponentialRampToValueAtTime(12, t + 0.35);

      const buckleBp = this.ctx.createBiquadFilter();
      buckleBp.type = 'bandpass';
      buckleBp.Q.value = 4.2;
      buckleBp.frequency.setValueAtTime(640, t);
      buckleBp.frequency.exponentialRampToValueAtTime(210, t + 0.36);

      const buckleG = this.ctx.createGain();
      buckleG.gain.setValueAtTime(0.001, t);
      buckleG.gain.linearRampToValueAtTime(0.22 * scale, t + 0.008);
      buckleG.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      buckleMod.connect(buckleModG);
      buckleModG.connect(buckleCar.frequency);
      buckleCar.connect(buckleBp);
      buckleBp.connect(buckleG);
      this.routeOut(buckleG, 0.72, pan);
      buckleMod.start(t);
      buckleCar.start(t);
      buckleMod.stop(t + 0.4);
      buckleCar.stop(t + 0.4);

      // 3) Violent palm/flesh-against-steel slap + high-frequency door-track rattle
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(1450, t);
      bp.frequency.exponentialRampToValueAtTime(260, t + 0.28);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.52 * scale, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      src.connect(bp);
      bp.connect(ng);
      this.routeOut(ng, 0.62, pan);
      src.start(t);
      src.stop(t + 0.34);

      // 4) Secondary loose-door-track metallic clatter echo (55ms after impact)
      const rattle = this.ctx.createBufferSource();
      rattle.buffer = this.noiseBuffer;
      const rHp = this.ctx.createBiquadFilter();
      rHp.type = 'highpass';
      rHp.frequency.value = 2100;
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.001, t + 0.045);
      rg.gain.linearRampToValueAtTime(0.16 * scale, t + 0.06);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      rattle.connect(rHp);
      rHp.connect(rg);
      this.routeOut(rg, 0.55, -pan);
      rattle.start(t + 0.045);
      rattle.stop(t + 0.24);
    }
  }

  /** Eerie bone-chilling metal-seam scrape + sudden screech when pale fingers pry open the sealed doors! */
  playDoorPryCreak(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    // 1) Sharp fingernails-on-steel-seam scrape
    const scrape = this.ctx.createBufferSource();
    scrape.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 9.5;
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.linearRampToValueAtTime(3800, now + 0.18);
    bp.frequency.exponentialRampToValueAtTime(1200, now + 0.68);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.32 * scale, now + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    scrape.connect(bp);
    bp.connect(sg);
    this.routeOut(sg, 0.65);
    scrape.start(now);
    scrape.stop(now + 0.75);

    // 2) Groaning steel hydraulic door forced open against its lock
    [138, 196, 311.13].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 1.32 : 0.78), now + 0.75);
      const flt = this.ctx!.createBiquadFilter();
      flt.type = 'bandpass';
      flt.Q.value = 4.5;
      flt.frequency.value = f * 2.2;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14 * scale, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.connect(flt);
      flt.connect(g);
      this.routeOut(g, 0.68, idx === 1 ? -0.4 : 0.4);
      osc.start(now);
      osc.stop(now + 0.8);
    });

    this.playUncannyJumpscare('micro');
  }

  /** Full-scale nightmare breach stinger (6-layer waterphone + formant scream + sub-slam) */
  playBreachSting(): void {
    this.playUncannyJumpscare('scream');
  }

  /** Corrupted stutter-shriek when a "saved" passenger betrays you INSIDE the closed cabin! */
  playStowawayBetrayal(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    // Rapid stuttering glitch of the pleasant saved chime collapsing downward
    [0, 0.055, 0.11].forEach((off, i) => {
      const t = now + off;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(659.25 - i * 130, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.052);
      g.gain.setValueAtTime(0.24 * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.054);
      osc.connect(g);
      this.routeOut(g, 0.45);
      osc.start(t);
      osc.stop(t + 0.06);
    });

    // Follow immediately with 6-layer stowaway jumpscare right behind your ear!
    window.setTimeout(() => {
      this.playUncannyJumpscare('stowaway');
    }, 140);
  }

  /** Eerie 3-syllable binaural formant whisper sweeping directly from one ear to the other! */
  playWhisperVoice(startPan: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    const syllables: [number, number, number][] = [
      [0, 1080, 2240],
      [0.2, 1520, 2680],
      [0.44, 890, 1920],
    ];
    syllables.forEach(([off, f1, f2], idx) => {
      const t = now + off;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;

      // Dual vocal formant filters make breath noise sound disturbingly like whispered speech
      [f1, f2].forEach((freq, fi) => {
        const bp = this.ctx!.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = fi === 0 ? 11.0 : 14.0;
        bp.frequency.setValueAtTime(freq, t);
        bp.frequency.linearRampToValueAtTime(freq * (idx % 2 === 0 ? 1.24 : 0.78), t + 0.22);

        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((fi === 0 ? 0.24 : 0.16) * scale, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

        src.connect(bp);
        bp.connect(g);
        // Pan sweeps across the head as it whispers!
        const panPos = startPan * (1 - idx * 0.75);
        this.routeOut(g, 0.68, panPos);
      });

      src.start(t);
      src.stop(t + 0.26);
    });
  }

  /** Rapid wet skittering ceiling-crawl taps overhead with metallic roof resonance */
  playCeilingCrawl(distanceRatio: number, pan = 0): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.04, Math.min(0.38, (1 - distanceRatio * 0.7) * 0.42));
    [0, 0.052].forEach((off) => {
      const t = now + off;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 5.2;
      bp.frequency.value = 1150 + Math.random() * 720;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.55, pan);
      src.start(t);
      src.stop(t + 0.065);
    });
  }

  /** Massive hydraulic blast & metallic shriek when flinging a cabin stowaway out into the shaft! */
  playEjectSlam(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.56);
    g.gain.setValueAtTime(0.42 * scale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    this.routeOut(g, 0.65);
    osc.start(now);
    osc.stop(now + 0.62);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.56);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.48 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(lp);
    lp.connect(ng);
    this.routeOut(ng, 0.6);
    src.start(now);
    src.stop(now + 0.62);
  }

  /**
   * HYPER-REALISTIC BINAURAL KNOCKING RIGHT BEHIND THE PLAYER'S REAL-LIFE HEAD!
   * Dry wooden/knuckle 3-knock sequence panned 100% hard left or right with minimal reverb
   * so headphone users genuinely think someone knocked on their real door/wall!
   */
  playBinauralKnock(side: -1 | 1): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;
    const knocks = [0, 0.24, 0.44];

    knocks.forEach((off, idx) => {
      const t = now + off;
      // Hollow wood/door body thump
      const body = this.ctx!.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(165 - idx * 8, t);
      body.frequency.exponentialRampToValueAtTime(58, t + 0.055);
      const bg = this.ctx!.createGain();
      bg.gain.setValueAtTime(0.46 * scale, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
      body.connect(bg);
      this.routeOut(bg, 0.04, side * 0.96);
      body.start(t);
      body.stop(t + 0.075);

      // Crisp knuckle transient click
      const click = this.ctx!.createBufferSource();
      click.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3.6;
      bp.frequency.value = 920 + idx * 90;
      const cg = this.ctx!.createGain();
      cg.gain.setValueAtTime(0.32 * scale, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      click.connect(bp);
      bp.connect(cg);
      this.routeOut(cg, 0.05, side * 0.96);
      click.start(t);
      click.stop(t + 0.04);
    });
  }

  /**
   * TWO-STAGE STARTLE-RESET DOUBLE JUMPSCARE:
   * Stage 1 hits -> 320ms of DEAD VACUUM SILENCE -> Stage 2 slams 20% harder!
   */
  playDoubleJumpscare(): void {
    this.playUncannyJumpscare('scream');
    if (this.reduceScare) return;
    window.setTimeout(() => {
      this.playUncannyJumpscare('stowaway');
    }, 340);
  }

  /** 1998 CRT degauss thump + harsh VHS static burst cutting abruptly to dead silence */
  playSignalLost(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    // CRT magnetic degauss thump
    const deg = this.ctx.createOscillator();
    deg.type = 'sine';
    deg.frequency.setValueAtTime(110, now);
    deg.frequency.exponentialRampToValueAtTime(32, now + 0.22);
    const dg = this.ctx.createGain();
    dg.gain.setValueAtTime(0.55 * scale, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    deg.connect(dg);
    this.routeOut(dg, 0.15);
    deg.start(now);
    deg.stop(now + 0.27);

    // Harsh VHS white noise cutting dead at 260ms
    const st = this.ctx.createBufferSource();
    st.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.36 * scale, now);
    sg.gain.setValueAtTime(0.34 * scale, now + 0.22);
    sg.gain.linearRampToValueAtTime(0.0001, now + 0.26);
    st.connect(hp);
    hp.connect(sg);
    this.routeOut(sg, 0.1);
    st.start(now);
    st.stop(now + 0.28);
  }

  /** Painfully slow, pitch-warping detuned antique music box drenched in shaft reverb */
  playCursedMusicBox(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 622.25, 493.88, 349.23]; // E5 -> D#5 -> B4 -> F4 eerie tritone descent
    notes.forEach((f, i) => {
      const t = now + i * 0.48;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * (i === 3 ? 0.91 : 0.97), t + 0.55);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0007, t + 0.78);
      osc.connect(g);
      this.routeOut(g, 0.82, (i % 2 === 0 ? -0.35 : 0.35));
      osc.start(t);
      osc.stop(t + 0.82);
    });
  }

  /** Subtle rising Shepard-like dissonant tension sweep during jammed doors & stowaway fights */
  playShepardTension(durationSec = 1.6): void {
    if (!this.ctx || !this.dryBus || this.reduceScare) return;
    const now = this.ctx.currentTime;
    [110, 220, 440].forEach((base, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * (idx === 1 ? 1.06 : 1.0), now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.92, now + durationSec);
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 4.0;
      bp.frequency.value = 320 + idx * 240;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + durationSec * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
      osc.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.55);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });
  }

  /** Piercing realistic elevator OVERLOAD alarm buzzer when an invisible entity boards inside! */
  playOverloadBuzzer(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    [0, 0.36, 0.72].forEach((off) => {
      const t = now + off;
      [880, 932.33, 1760].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = idx === 2 ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        const bp = this.ctx!.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 2.4;
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((idx === 2 ? 0.08 : 0.14) * scale, t + 0.01);
        g.gain.setValueAtTime((idx === 2 ? 0.08 : 0.14) * scale, t + 0.24);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.29);
        osc.connect(bp);
        bp.connect(g);
        this.routeOut(g, 0.42);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    });
  }

  /** Crystalline high-frequency CCTV glass lens shatter + metal housing crunch */
  playGlassShatter(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    // Sharp impact crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.65 * scale, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    crack.connect(hp);
    hp.connect(cg);
    this.routeOut(cg, 0.45);
    crack.start(now);
    crack.stop(now + 0.25);

    // Falling shimmering glass shards
    [0.02, 0.06, 0.11, 0.17, 0.24, 0.31].forEach((off, i) => {
      const t = now + off;
      const shard = this.ctx!.createOscillator();
      shard.type = 'triangle';
      shard.frequency.setValueAtTime(2800 + ((i * 733) % 2900), t);
      shard.frequency.exponentialRampToValueAtTime(1200 + ((i * 419) % 1200), t + 0.09);
      const sg = this.ctx!.createGain();
      sg.gain.setValueAtTime(0.11 * scale, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      shard.connect(sg);
      this.routeOut(sg, 0.55, (i % 2 === 0 ? -0.6 : 0.6));
      shard.start(t);
      shard.stop(t + 0.11);
    });
  }

  /** Eerie phantom button press beep when an invisible hand presses OPEN inside the elevator */
  playSelfPressBeep(): void {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    this.routeOut(g, 0.45, 0.55);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * 3-ACT TRAUMA BREACH AUDIO SEQUENCE:
   * Act 1 (0ms): Glass shatter + 6-layer screaming lens-grab lunge
   * Act 2 (420ms): Abrupt vacuum silence + close-up wet breath rasp directly in one ear
   * Act 3 (780ms): Massive 2nd-wave sub-bass earthquake + waterphone/vocal roar!
   */
  /** Ultra-close binaural wet inhale/exhale directly behind the player's neck (for Mirror Behind You haunt) */
  playNeckBreath(): void {
    if (!this.ctx || !this.dryBus || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    [-0.92, 0.92].forEach((pan, i) => {
      const t = now + i * 0.28;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.pinkBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 5.4;
      bp.frequency.setValueAtTime(i === 0 ? 440 : 620, t);
      bp.frequency.linearRampToValueAtTime(i === 0 ? 860 : 320, t + 0.65);

      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28 * scale, t + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      src.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.48, pan);
      src.start(t);
      src.stop(t + 0.76);
    });

    // Low eerie throat sub-rumble
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(52, now);
    sub.frequency.linearRampToValueAtTime(34, now + 0.95);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.22 * scale, now + 0.2);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    sub.connect(sg);
    this.routeOut(sg, 0.35);
    sub.start(now);
    sub.stop(now + 1.05);
  }

  /** 1998 elevator emergency intercom static crackle + telephone-filtered eerie distorted voice + dead-tone beep */
  playIntercomHaunt(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    // 1) Intercom button click & carrier static burst
    const staticSrc = this.ctx.createBufferSource();
    staticSrc.buffer = this.noiseBuffer;
    const telBp = this.ctx.createBiquadFilter();
    telBp.type = 'bandpass';
    telBp.Q.value = 2.8;
    telBp.frequency.value = 1480;
    const stG = this.ctx.createGain();
    stG.gain.setValueAtTime(0.001, now);
    stG.gain.linearRampToValueAtTime(0.22 * scale, now + 0.03);
    stG.gain.setValueAtTime(0.14 * scale, now + 0.92);
    stG.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
    staticSrc.connect(telBp);
    telBp.connect(stG);
    this.routeOut(stG, 0.38, 0.42);
    staticSrc.start(now);
    staticSrc.stop(now + 1.15);

    // 2) Distorted childlike / ghostly telephone vocal-formant cadence
    const voiceSyllables = [
      { off: 0.12, f: 280, dur: 0.22 },
      { off: 0.4, f: 245, dur: 0.26 },
      { off: 0.72, f: 195, dur: 0.3 },
    ];
    voiceSyllables.forEach((s) => {
      const t = now + s.off;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.f, t);
      osc.frequency.linearRampToValueAtTime(s.f * 0.82, t + s.dur);
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 6.5;
      bp.frequency.setValueAtTime(1120, t);
      bp.frequency.linearRampToValueAtTime(760, t + s.dur);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16 * scale, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + s.dur);
      osc.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.42, 0.45);
      osc.start(t);
      osc.stop(t + s.dur + 0.04);
    });

    // 3) Cold intercom disconnect tone
    const beep = this.ctx.createOscillator();
    beep.type = 'sine';
    beep.frequency.value = 1040;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.001, now + 1.05);
    bg.gain.linearRampToValueAtTime(0.12 * scale, now + 1.07);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
    beep.connect(bg);
    this.routeOut(bg, 0.35, 0.45);
    beep.start(now + 1.05);
    beep.stop(now + 1.35);
  }

  /** Sudden wet bone-crack + low floor-level sting when the pale face peeks up from the bottom edge of the screen! */
  playFloorCrawlSting(): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.45 : 1.0;

    // 1) Wet bone/knuckle snap on floor edge
    [0, 0.048].forEach((off, idx) => {
      const t = now + off;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 4.2;
      bp.frequency.setValueAtTime(idx === 0 ? 1850 : 920, t);
      bp.frequency.exponentialRampToValueAtTime(240, t + 0.08);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.42 * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(bp);
      bp.connect(g);
      this.routeOut(g, 0.55);
      src.start(t);
      src.stop(t + 0.11);
    });

    // 2) Rising dissonant horror screech + sub-punch
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.38);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.65 * scale, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(sg);
    this.routeOut(sg, 0.45);
    sub.start(now);
    sub.stop(now + 0.44);

    this.playUncannyJumpscare('micro');
  }

  playBreachSequence(): void {
    this.playGlassShatter();
    this.playUncannyJumpscare('scream');
    if (this.reduceScare) return;

    // Act 2: Close-up wet breathing in the dark right beside one ear
    window.setTimeout(() => {
      this.playListenBreath(Math.random() < 0.5 ? -0.92 : 0.92);
    }, 440);

    // Act 3: Second wave even louder & deeper!
    window.setTimeout(() => {
      this.playUncannyJumpscare('stowaway');
      this.playDoorBang(2);
    }, 780);
  }
}
