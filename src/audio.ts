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
    this.masterGain.gain.value = this.muted ? 0 : 0.78;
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
    this.humGain.gain.value = 0.05;
    this.humGain.connect(this.masterGain);

    [46, 55.2, 110.8].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 2 ? 'sawtooth' : 'sine';
      osc.frequency.value = freq;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = idx === 2 ? 170 : 120;
      const g = this.ctx!.createGain();
      g.gain.value = idx === 2 ? 0.25 : 0.65;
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
    rFilter.frequency.value = 88;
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
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.78, this.ctx.currentTime, 0.03);
    }
  }

  setZoneAmbience(zone: 0 | 1 | 2 | 3): void {
    if (!this.humGain || !this.ctx) return;
    const level = [0.045, 0.068, 0.09, 0.115][zone];
    this.humGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
  }

  setMoving(moving: boolean): void {
    if (!this.rumbleGain || !this.ctx) return;
    this.rumbleGain.gain.setTargetAtTime(moving ? 0.34 : 0.0, this.ctx.currentTime, moving ? 0.16 : 0.2);
  }

  playFloorTick(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.05);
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

    // Dissonant bronze bell harmonics
    [293.66, 444.5, 622.25].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 1.5);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.055, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0007, now + 1.6);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.65);
    });
  }

  /** Rusted iron grating elevator door clatter & hydraulic slam */
  playDoorSlide(opening: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4.6;
    filter.frequency.setValueAtTime(opening ? 240 : 410, now);
    filter.frequency.exponentialRampToValueAtTime(opening ? 640 : 140, now + 0.65);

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
      osc.frequency.exponentialRampToValueAtTime(26, t + 0.24);
      tg.gain.setValueAtTime(0.38, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(tg);
      tg.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.28);
    }
  }

  /** Wooden clapper (打更梆子) when doors unlock at 100% open */
  playLatchUnlock(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playButtonClick(locked: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = locked ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(locked ? 130 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(locked ? 82 : 190, now + 0.06);
    g.gain.setValueAtTime(locked ? 0.11 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playFootstep(distanceRatio: number, heavy = false, pan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.02, Math.min(0.36, (1 - distanceRatio * 0.72) * (heavy ? 0.42 : 0.19)));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = heavy ? 'lowpass' : 'bandpass';
    filter.frequency.value = heavy ? 140 + Math.random() * 40 : 480 + Math.random() * 200;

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
    [523.25, 659.25].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.08, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.28);
    });
  }

  /** Soft wooden creak for hidden Door L2 survivor */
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

  /** Bamboo clapper + brutal door crash / ceiling splat */
  playAmbushSlam(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;

    // Sharp wooden crack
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

    // Deep sub-bass impact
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

  /** Eerie bowed Erhu glissando screech (二胡哭腔) + bone crack when mimic reveals */
  playMimicReveal(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.5 : 1.0;

    // Bowed erhu-style sliding whine
    [520, 548].forEach((baseFreq) => {
      const osc = this.ctx!.createOscillator();
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 3.2;
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 1.18, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.65);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11 * scale, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.76);
    });

    // Dry bone/paper snap crackle
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.12);
  }

  /** Funeral cymbal / brass resonance on successful block */
  playBlockedSafe(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [220, 311.13].forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.42);
      g.gain.setValueAtTime(0.13, now);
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
      g.gain.setValueAtTime(i === 0 ? 0.3 : 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playDoorBang(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.52 : 1.0;
    [0, 0.14].forEach((offset) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(22, t + 0.32);
      g.gain.setValueAtTime(0.48 * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** Dissonant nightmare Suona (嗩吶) horn screech + VHS static roar on breach! */
  playBreachSting(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const scale = this.reduceScare ? 0.42 : 1.0;

    // Clashing tritone Suona blast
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

    // Harsh TV static tear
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
