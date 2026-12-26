export class ElevatorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  public reduceScare = false;
  private unlocked = false;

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
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.82;
    this.masterGain.connect(this.ctx.destination);

    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Haunting sub-bass funeral drone + fluorescent electrical buzz
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.055;
    this.humGain.connect(this.masterGain);

    [44, 52.8, 108.4].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 2 ? 'sawtooth' : 'sine';
      osc.frequency.value = freq;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = idx === 2 ? 165 : 115;
      const g = this.ctx!.createGain();
      g.gain.value = idx === 2 ? 0.24 : 0.68;
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.humGain!);
      osc.start();
    });

    // Wind / cable rattle inside old ghost tower shaft
    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0;
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'bandpass';
    rFilter.frequency.value = 84;
    rFilter.Q.value = 0.9;
    noiseSrc.connect(rFilter);
    rFilter.connect(this.rumbleGain);
    this.rumbleGain.connect(this.masterGain);
    noiseSrc.start();

    this.unlocked = true;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.82, this.ctx.currentTime, 0.03);
    }
  }

  setZoneAmbience(zone: 0 | 1 | 2 | 3): void {
    if (!this.humGain || !this.ctx) return;
    const level = [0.052, 0.078, 0.105, 0.135][zone];
    this.humGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
  }

  setMoving(moving: boolean): void {
    if (!this.rumbleGain || !this.ctx) return;
    this.rumbleGain.gain.setTargetAtTime(moving ? 0.36 : 0.0, this.ctx.currentTime, moving ? 0.16 : 0.2);
  }

  playFloorTick(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(104, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.05);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Eerie bronze funeral bell / 引魂磬 chime instead of cheerful elevator ding */
  playChime(lobby = false): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (lobby) {
      [392, 493.88, 587.33].forEach((freq, i) => {
        const t = now + i * 0.24;
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.2);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 1.25);
      });
      return;
    }

    [277.18, 415.3, 587.33].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.982, now + 1.5);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.048, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0007, now + 1.6);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.65);
    });
  }

  playDoorSlide(opening: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4.6;
    filter.frequency.setValueAtTime(opening ? 230 : 410, now);
    filter.frequency.exponentialRampToValueAtTime(opening ? 620 : 135, now + 0.65);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.setValueAtTime(0.22, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.76);

    if (!opening) {
      const t = now + 0.42;
      const osc = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(84, t);
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.24);
      tg.gain.setValueAtTime(0.38, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(tg);
      tg.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.28);
    }
  }

  /** Mechanical relay tick when real elevator close button lights pale amber */
  playLatchUnlock(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.038);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playButtonClick(locked: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = locked ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(locked ? 118 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(locked ? 76 : 160, now + 0.05);
    g.gain.setValueAtTime(locked ? 0.1 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playFootstep(distanceRatio: number, heavy = false, pan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.02, Math.min(0.36, (1 - distanceRatio * 0.72) * (heavy ? 0.44 : 0.19)));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = heavy ? 'lowpass' : 'bandpass';
    filter.frequency.value = heavy ? 130 + Math.random() * 40 : 480 + Math.random() * 200;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.075));

    src.connect(filter);
    filter.connect(g);
    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      g.connect(this.masterGain);
    }
    src.start(now);
    src.stop(now + 0.19);
  }

  playSavedConfirm(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [493.88, 659.25].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.06, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.25);
    });
  }

  /** Soft wooden creak for genuine safe Door L2 survivor */
  playDoorL2Click(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.linearRampToValueAtTime(240, now + 0.36);
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.36);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  /** Slightly discordant cold hinge scrape for cursed Door L2 mimic */
  playCursedDoorL2Creak(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [138, 146].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 6.5;
      bp.frequency.setValueAtTime(i === 0 ? 310 : 620, now);
      bp.frequency.exponentialRampToValueAtTime(140, now + 0.55);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.72, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.62);
    });
  }

  /** Electrical relay clack + sudden fluorescent blackout hum cut */
  playBlackoutSnap(on: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1400 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 420 : 52, now + 0.06);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = on ? 1900 : 420;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.12, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.14);
  }

  /**
   * 0-frame startup terror: instant dead-room sub-bass gut punch + muffled wet gasp straight in the ear
   */
  playFrameZeroSting(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.48 : 1.0;

    // Brutal sub-bass impact shockwave
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.42);
    sg.gain.setValueAtTime(0.62 * scale, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.5);

    // Tight metallic scrape / breathing gasp
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(480, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.24);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  /** Bamboo clapper + brutal door crash / ceiling splat */
  playAmbushSlam(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;

    const clack = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    clack.type = 'square';
    clack.frequency.setValueAtTime(980, now);
    clack.frequency.exponentialRampToValueAtTime(280, now + 0.06);
    cg.gain.setValueAtTime(0.24 * scale, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clack.connect(cg);
    cg.connect(this.masterGain);
    clack.start(now);
    clack.stop(now + 0.08);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.48);
    og.gain.setValueAtTime(0.55 * scale, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.55);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.38 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  /**
   * Subtle, deeply unsettling, non-telegraphing mimic transformation soundscape:
   * - NO obvious screech chime or melodic alarm bell!
   * - Layer 1: faint staggered wet cartilage/bone micro-cracks
   * - Layer 2: low detuned sub-throat rattle slowly breathing in underneath ambience
   * - Layer 3: muffled reversed-envelope inhale cutting abruptly dead
   * - Layer 4: barely perceptible fluorescent ballast pitch-sag / faint room pressure drop
   */
  playMimicReveal(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.55 : 1.0;

    // Layer 1: two quiet organic wet bone/joint snaps (NOT a bright metallic cue)
    [0, 0.068, 0.145].forEach((offset, idx) => {
      const t = now + offset;
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.8 + idx;
      bp.frequency.setValueAtTime(idx === 1 ? 620 : 390, t);
      bp.frequency.exponentialRampToValueAtTime(160, t + 0.06);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime((idx === 0 ? 0.11 : 0.085) * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      src.start(t);
      src.stop(t + 0.085);
    });

    // Layer 2: low detuned guttural throat-rattle / chest vibration creeping in silently
    const subLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    subLfo.frequency.value = 13.5 + Math.random() * 4.5;
    lfoGain.gain.value = 0.042 * scale;
    subLfo.connect(lfoGain);

    [41.5, 45.2, 87.6].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * (i === 1 ? 0.86 : 0.93), now + 1.15);

      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = i === 2 ? 150 : 95;

      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime((i === 2 ? 0.055 : 0.09) * scale, now + 0.28);
      g.gain.setValueAtTime((i === 2 ? 0.055 : 0.09) * scale, now + 0.62);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);

      if (i === 1) lfoGain.connect(g.gain);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.3);
    });
    subLfo.start(now);
    subLfo.stop(now + 1.3);

    // Layer 3: muffled reversed-envelope breath inhale rising subtly then cutting DEAD
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'bandpass';
    bFilter.Q.value = 4.2;
    bFilter.frequency.setValueAtTime(240, now + 0.05);
    bFilter.frequency.exponentialRampToValueAtTime(680, now + 0.56);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.001, now + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.095 * scale, now + 0.54);
    bg.gain.linearRampToValueAtTime(0.0005, now + 0.58); // abrupt eerie silence cut
    breath.connect(bFilter);
    bFilter.connect(bg);
    bg.connect(this.masterGain);
    breath.start(now + 0.05);
    breath.stop(now + 0.62);

    // Layer 4: subtle distant fluorescent pitch-sag (barely perceptible wrongness)
    const sag = this.ctx.createOscillator();
    sag.type = 'sawtooth';
    sag.frequency.setValueAtTime(120, now);
    sag.frequency.exponentialRampToValueAtTime(92, now + 0.9);
    const slp = this.ctx.createBiquadFilter();
    slp.type = 'lowpass';
    slp.frequency.value = 220;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.022 * scale, now + 0.14);
    sg.gain.exponentialRampToValueAtTime(0.0006, now + 0.95);
    sag.connect(slp);
    slp.connect(sg);
    sg.connect(this.masterGain);
    sag.start(now);
    sag.stop(now + 1.0);
  }

  /** Funeral cymbal / low brass resonance on successful block */
  playBlockedSafe(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [220, 311.13].forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.42);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  playHeartbeat(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.21].forEach((offset, i) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 64 : 50, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.16);
      g.gain.setValueAtTime(i === 0 ? 0.34 : 0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  /** Heavy hollow steel elevator-door pounding & metallic shudder */
  playDoorBang(hits = 2): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;

    for (let h = 0; h < hits; h++) {
      const t = now + h * (0.16 + Math.random() * 0.08);
      // Hollow steel cabinet boom
      const boom = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(118 + Math.random() * 20, t);
      boom.frequency.exponentialRampToValueAtTime(21, t + 0.36);
      bg.gain.setValueAtTime(0.56 * scale, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      boom.connect(bg);
      bg.connect(this.masterGain);
      boom.start(t);
      boom.stop(t + 0.42);

      // Metallic panel ring / rattle
      const ring = this.ctx.createOscillator();
      const rg = this.ctx.createGain();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(235 + h * 18, t);
      ring.frequency.exponentialRampToValueAtTime(140, t + 0.18);
      rg.gain.setValueAtTime(0.14 * scale, t);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      ring.connect(rg);
      rg.connect(this.masterGain);
      ring.start(t);
      ring.stop(t + 0.22);

      // Sheet-metal scrape burst
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3.6;
      bp.frequency.setValueAtTime(720, t);
      bp.frequency.exponentialRampToValueAtTime(260, t + 0.22);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32 * scale, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.28);
    }
  }

  /** Dissonant nightmare Suona (嗩吶) horn screech + VHS static roar on breach! */
  playBreachSting(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.42 : 1.0;

    [293.66, 311.13, 415.3, 622.25, 73.42].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const bp = this.ctx!.createBiquadFilter();
      bp.type = idx === 4 ? 'lowpass' : 'bandpass';
      bp.frequency.setValueAtTime(idx === 4 ? 220 : 1200, now);
      bp.frequency.exponentialRampToValueAtTime(idx === 4 ? 90 : 380, now + 1.25);
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * (idx % 2 === 0 ? 0.88 : 1.06), now + 1.2);
      g.gain.setValueAtTime(0.16 * scale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.35);
    });

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.9);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.0);
  }
}
