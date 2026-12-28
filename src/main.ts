import { ElevatorAudio } from './audio';
import {
  animateEntity,
  applyEntityZoneTint,
  applyMimicReveal,
  snapStrobePose,
  spawnEntity,
  type SpawnedEntity,
} from './entities';
import { generateRun, isBlueToneHuman, isSuitPassenger } from './generator';
import { HUMAN_IDS, MIMIC_IDS, MONSTER_IDS, TRANSLATIONS } from './i18n';
import { generateRandomSeed, getDailySeed } from './rng';
import { ElevatorScene } from './scene';
import { buildSpriteLibrary, type SpriteLibrary } from './sprites';
import { loadSave, persistSave } from './storage';
import { buildTextureLibrary, type TextureLibrary } from './textures';
import type {
  ActiveEntitySpec,
  EncounterRecord,
  EndingType,
  EntityCategory,
  EntityVariant,
  FloorPlan,
  GameMode,
  GamePhase,
  Lang,
  MimicVariant,
  MoodRule,
  RunSummary,
  SaveData,
} from './types';

const DOOR_OPEN_DURATION = 0.78;
const DOOR_CLOSE_DURATION = 0.4;
const CLOSE_INVINCIBLE_AFTER = 0.2;
const FLOOR_STEP_DURATION = 2.75;
const BOARD_Z = -0.1;
const BREACH_Z = -0.05;

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function ensureOverlayEl(id: string, className: string, parentId = 'app'): HTMLElement {
  const existing = document.getElementById(id);
  if (existing) return existing;
  const node = document.createElement('div');
  node.id = id;
  node.className = className;
  (document.getElementById(parentId) ?? document.body).appendChild(node);
  return node;
}

class HumanElevatorApp {
  private readonly save: SaveData;
  private readonly audio: ElevatorAudio;
  private readonly textures: TextureLibrary;
  private readonly sprites: SpriteLibrary;
  private readonly view: ElevatorScene;

  private lang: Lang;
  private mode: GameMode = 'standard';
  private phase: GamePhase = 'title';
  private seed = '';
  private floors: FloorPlan[] = [];
  private floorIdx = 0; // index into floors array (0 => 50F, 49 => 1F)
  private totalPotential = 35;
  private moodRule?: MoodRule;

  private doorProgress = 0.36;
  private phaseTimer = 0;
  private stopElapsed = 0;
  private descendTimer = 0;
  private phantomSlamTimer = -1;
  private blackoutDone = false;
  private blackoutTimer = 0;
  private frameZeroFired = false;

  // New horror mechanic states
  private jamRemaining = 0;
  private isDoorJammed = false;
  private reboundDone = false;
  private strobePhaseTimer = 0;
  private strobeDark = false;
  private listenRemaining = 0;
  private listenProvoked = false;
  private listenCleared = false;
  private listenBreathCooldown = 0;
  private fakeLobbyBroken = false;
  private silentAmbushFired = false;
  private shaftEventFired = false;
  private shaftScratch2Timer = -1;
  private breachSpawned?: SpawnedEntity;
  private pendingStowawayVariant?: MimicVariant;
  private stowawayTriggerTimer = -1;
  private stowawayEjectRemaining = 0;
  private stowawayTimeLeft = 0;
  private lastFrameFakeoutFired = false;
  private jumpscareTimeout: number | null = null;
  private heartbeatVigTimeout: number | null = null;
  private fakeCrashCount = 0;
  private fakeCrashTimer = -1;
  private fakeCrashArmed = false;
  private binauralKnockCooldown = 14;
  private titleHauntTimer = 0;
  private titleHauntFired = false;
  private warningAccepted = false;
  private emptyFloorAmbushArmed = false;
  private breachAct = 0;
  private breachStrobeAccum = 0;
  private vhsClockAccum = 0;
  private vhsCorruptedTimer = 0;
  private cabinHauntCooldown = 9;
  private phantomOpenTimer = 0;
  private endingHauntTimeout: number | null = null;
  private closingElapsed = 0;
  private stallTimer = 0;
  private seamPryActive = false;
  private seamPryHitsRemaining = 0;
  private seamPryCreakCooldown = 0;
  private seamPryThreatVariant: EntityVariant = 'door_peeker';
  private seamPryThreatCategory: EntityCategory = 'monster';
  private seamPryPendingFloorIdx = 0;
  private isPageHidden = false;
  private lastRenderTime = 0;
  private v8HauntCooldown = 7.5;
  private bottomPeeperTimeout: number | null = null;
  private intercomTimeout: number | null = null;
  private mirrorBehindTimeout: number | null = null;

  private runElapsedSec = 0;
  private savedCount = 0;
  private blockedThreats = 0;
  private missedHumans = 0;
  private missedL2 = false;
  private missedChase = false;
  private hitLockedEarly = false;
  private moodScore = 0;
  private moodMimicsBoarded = 0;
  private heartbeatCooldown = 0;
  private toastTimeout: number | null = null;
  private subliminalTimeout: number | null = null;
  private breachEntity?: ActiveEntitySpec;
  private records: EncounterRecord[] = [];
  private spawned: SpawnedEntity[] = [];
  private doorL2Open = 0;
  private doorR2Open = 0;
  private hatchOpen = 0;
  private lastSavedSummary?: RunSummary;
  private activeHowToTab: 'human' | 'mimic' | 'monster' | 'chase' = 'human';
  private activeCodexCat: 'human' | 'mimic' | 'monster' = 'human';

  // DOM refs
  private readonly dom = {
    screenWarningGate: document.getElementById('screen-warning-gate') as HTMLElement | null,
    screenTitle: el('screen-title'),
    screenEnding: el('screen-ending'),
    hudControls: el('hud-controls'),
    hudFloorBadge: el('hud-floor-badge'),
    hudFloorArrow: el('hud-floor-arrow'),
    hudFloorNum: el('hud-floor-num'),
    hudMoodCard: el('hud-mood-card'),
    hudMoodTag: el('hud-mood-tag'),
    hudMoodText: el('hud-mood-text'),
    hudMoodScore: el('hud-mood-score'),
    hudRescuedNum: el('hud-rescued-num'),
    hudRescuedMax: el('hud-rescued-max'),
    hudRescuedLabel: el('hud-rescued-label'),
    hudProgressFill: el('hud-progress-fill'),
    hudSeedTag: el('hud-seed-tag'),
    passengerPanel: document.querySelector('.passenger-panel') as HTMLElement,
    btnClose: el<HTMLButtonElement>('btn-close-door'),
    btnCloseLabel: el('btn-close-label'),
    btnCloseKey: el('btn-close-key'),
    btnRulesIngame: el<HTMLButtonElement>('btn-rules-ingame'),
    btnMute: el<HTMLButtonElement>('btn-mute'),
    muteIcon: el('mute-icon'),
    muteLabel: el('mute-label'),
    langSelect: el<HTMLSelectElement>('lang-select'),
    toast: el('toast-banner'),
    horrorAlert: ensureOverlayEl('horror-alert-banner', 'horror-alert-banner hidden'),
    breachFlash: el('breach-flash'),
    heartbeatVignette: ensureOverlayEl('heartbeat-vignette', 'heartbeat-vignette'),
    reflectionOverlay: ensureOverlayEl('reflection-overlay', 'reflection-overlay'),
    mirrorBehindOverlay: (() => {
      const box = ensureOverlayEl('mirror-behind-overlay', 'mirror-behind-overlay');
      if (!box.querySelector('img')) {
        const img = document.createElement('img');
        img.className = 'mirror-behind-img';
        img.src = './sprites/uncanny_mirror_behind.png';
        img.alt = '';
        img.decoding = 'async';
        box.appendChild(img);
      }
      return box;
    })(),
    bottomPeeperOverlay: (() => {
      const box = ensureOverlayEl('bottom-peeper-overlay', 'bottom-peeper-overlay');
      if (!box.querySelector('img')) {
        const img = document.createElement('img');
        img.className = 'bottom-peeper-img';
        img.src = './sprites/uncanny_crawl_crack.png';
        img.alt = '';
        img.decoding = 'async';
        box.appendChild(img);
      }
      return box;
    })(),
    intercomBanner: ensureOverlayEl('intercom-haunt-banner', 'intercom-haunt-banner hidden'),
    fakeCrashOverlay: ensureOverlayEl('fake-crash-overlay', 'fake-crash-overlay hidden'),
    breachBlackout: ensureOverlayEl('breach-blackout', 'breach-blackout hidden'),
    shatterOverlay: ensureOverlayEl('shatter-overlay', 'shatter-overlay'),
    vhsRecHud: ensureOverlayEl('vhs-rec-hud', 'vhs-rec-hud hidden'),
    vhsRecText: document.getElementById('vhs-rec-text') as HTMLElement | null,
    copDummyOpen: document.getElementById('cop-dummy-open') as HTMLElement | null,
    jumpscareOverlay: ensureOverlayEl('jumpscare-overlay', 'jumpscare-overlay hidden'),
    jumpscareImg: (() => {
      const existing = document.getElementById('jumpscare-img') as HTMLImageElement | null;
      if (existing) return existing;
      const img = document.createElement('img');
      img.id = 'jumpscare-img';
      img.className = 'jumpscare-img';
      img.alt = '';
      ensureOverlayEl('jumpscare-overlay', 'jumpscare-overlay hidden').appendChild(img);
      return img;
    })(),
    subliminalFlash: ensureOverlayEl('subliminal-flash', 'subliminal-flash hidden'),
    subliminalText: (() => {
      const existing = document.getElementById('subliminal-text');
      if (existing) return existing;
      const span = document.createElement('span');
      span.id = 'subliminal-text';
      span.className = 'subliminal-text';
      ensureOverlayEl('subliminal-flash', 'subliminal-flash hidden').appendChild(span);
      return span;
    })(),
    modePreviewNote: el('mode-preview-note'),
    modalHowTo: el('modal-howto'),
    modalCodex: el('modal-codex'),
    codexGrid: el('codex-grid'),
    codexProgress: el('codex-progress'),
    chkReduceScare: el<HTMLInputElement>('chk-reduce-scare'),
  };

  private lastFrameTime = performance.now();
  private rafId = 0;

  constructor() {
    this.save = loadSave();
    this.lang = this.save.lang;
    this.audio = new ElevatorAudio();
    this.audio.muted = this.save.muted;
    this.audio.reduceScare = this.save.reduceScare;

    const container = el('canvas-container');
    this.textures = buildTextureLibrary();
    this.sprites = buildSpriteLibrary();
    this.view = new ElevatorScene(container, this.textures, this.sprites);
    this.view.reduceScare = this.save.reduceScare;
    this.view.setDoorOpenProgress(this.doorProgress);
    this.view.setZone(0);

    // Check optional ?seed= param
    const params = new URLSearchParams(window.location.search);
    const paramSeed = params.get('seed');
    if (paramSeed) {
      this.seed = paramSeed.trim().toUpperCase().slice(0, 12);
    }

    this.bindEvents();
    this.applyLanguage();
    this.dom.chkReduceScare.checked = this.save.reduceScare;
    this.updateMuteUI();
    this.updateTitleModeUI();

    // Preload uncanny valley jumpscare faces for zero-latency scares
    [
      './sprites/uncanny_smile.png',
      './sprites/uncanny_scream.png',
      './sprites/prop_stowaway_terror.png',
      './sprites/prop_ceiling_face.png',
      './sprites/uncanny_woman.png',
      './sprites/uncanny_peeper.png',
      './sprites/uncanny_tallman.png',
      './sprites/uncanny_reflection.png',
      './sprites/uncanny_lunger.png',
      './sprites/uncanny_eyes_fill.png',
      './sprites/uncanny_shatter_lens.png',
      './sprites/uncanny_mirror_behind.png',
      './sprites/uncanny_crawl_crack.png',
      './sprites/uncanny_child_doll.png',
    ].forEach((u) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = u;
    });

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.view.resize(window.innerWidth, window.innerHeight);
    });

    document.addEventListener('visibilitychange', () => {
      this.isPageHidden = document.hidden;
      if (this.isPageHidden) {
        cancelAnimationFrame(this.rafId);
      } else {
        this.lastFrameTime = performance.now();
        this.lastRenderTime = 0;
        this.rafId = requestAnimationFrame(this.loop);
      }
    });

    this.dom.langSelect.addEventListener('change', () => {
      this.lang = this.dom.langSelect.value as Lang;
      this.save.lang = this.lang;
      persistSave(this.save);
      this.applyLanguage();
      this.updateTitleModeUI();
      this.renderHowToTab();
      if (!this.dom.modalCodex.classList.contains('hidden')) {
        this.renderCodex();
      }
      if (this.phase === 'ending' && this.lastSavedSummary) {
        this.renderEnding(this.lastSavedSummary);
      }
    });

    this.dom.btnMute.addEventListener('click', () => {
      this.audio.unlock();
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      persistSave(this.save);
      this.updateMuteUI();
    });

    this.dom.chkReduceScare.addEventListener('change', () => {
      this.save.reduceScare = this.dom.chkReduceScare.checked;
      this.audio.reduceScare = this.save.reduceScare;
      this.view.reduceScare = this.save.reduceScare;
      persistSave(this.save);
    });

    // Mode selector
    document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mode = btn.dataset.mode as GameMode;
        document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        this.updateTitleModeUI();
      });
    });

    const wgEnter = document.getElementById('btn-wg-enter');
    if (wgEnter) {
      wgEnter.addEventListener('click', () => {
        this.warningAccepted = true;
        this.audio.unlock();
        this.dom.screenWarningGate?.classList.add('hidden');
      });
    }

    el('btn-enter').addEventListener('click', () => {
      this.audio.unlock();
      this.startRun(this.seed && !this.seed.startsWith('DAY-') && this.mode === 'standard' ? this.seed : undefined);
    });

    el('btn-replay').addEventListener('click', () => {
      this.audio.unlock();
      this.startRun();
    });

    el('btn-home').addEventListener('click', () => {
      this.returnToTitle();
    });

    el('btn-share').addEventListener('click', () => {
      void this.copyReport();
    });

    el('btn-copy-seed').addEventListener('click', () => {
      void this.copySeedLink();
    });

    this.dom.btnClose.addEventListener('click', (e) => {
      e.preventDefault();
      this.audio.unlock();
      this.handleCloseInput();
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        this.dom.modalHowTo.classList.add('hidden');
        this.dom.modalCodex.classList.add('hidden');
        return;
      }
      if (!this.dom.modalHowTo.classList.contains('hidden') || !this.dom.modalCodex.classList.contains('hidden')) {
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (!this.warningAccepted) return;
        if (this.phase === 'title') {
          e.preventDefault();
          this.audio.unlock();
          this.startRun();
        } else if (this.phase === 'active' || this.phase === 'opening' || this.phase === 'stowaway' || (this.phase === 'post_close_stall' && this.seamPryActive) || (this.phase === 'closing' && this.isDoorJammed)) {
          e.preventDefault();
          this.audio.unlock();
          this.handleCloseInput();
        }
      }
    });

    // How-To Modal
    const openHowTo = () => {
      this.renderHowToTab();
      this.dom.modalHowTo.classList.remove('hidden');
    };
    el('btn-howto').addEventListener('click', openHowTo);
    this.dom.btnRulesIngame.addEventListener('click', openHowTo);
    el('btn-howto-close').addEventListener('click', () => this.dom.modalHowTo.classList.add('hidden'));
    el('btn-howto-ok').addEventListener('click', () => this.dom.modalHowTo.classList.add('hidden'));

    document.querySelectorAll<HTMLButtonElement>('#modal-howto .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeHowToTab = btn.dataset.tab as typeof this.activeHowToTab;
        document.querySelectorAll('#modal-howto .tab-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        this.renderHowToTab();
      });
    });

    // Codex Modal
    el('btn-codex').addEventListener('click', () => {
      this.renderCodex();
      this.dom.modalCodex.classList.remove('hidden');
    });
    el('btn-codex-close').addEventListener('click', () => this.dom.modalCodex.classList.add('hidden'));

    document.querySelectorAll<HTMLButtonElement>('#modal-codex .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCodexCat = btn.dataset.cat as typeof this.activeCodexCat;
        document.querySelectorAll('#modal-codex .tab-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        this.renderCodex();
      });
    });
  }

  private t() {
    return TRANSLATIONS[this.lang];
  }

  private applyLanguage(): void {
    const tr = this.t();
    document.title = tr.docTitle;
    document.documentElement.lang = this.lang;
    this.dom.langSelect.value = this.lang;

    el('title-eyebrow').textContent = tr.titleEyebrow;
    el('title-line1').textContent = tr.titleLine1;
    el('title-line2').textContent = tr.titleLine2;
    el('title-sub').textContent = tr.titleSub;
    el('mode-standard').textContent = tr.modeStandard;
    el('mode-daily').textContent = tr.modeDaily;
    el('mode-mood').textContent = tr.modeMood;
    el('btn-enter').textContent = tr.btnEnter;
    el('btn-howto').textContent = tr.btnHowTo;
    el('btn-codex').textContent = tr.btnCodex;
    el('warning-sub').textContent = tr.warningSub;
    const wg = tr.warningGate;
    const setTxt = (id: string, txt: string) => {
      const n = document.getElementById(id);
      if (n) n.textContent = txt;
    };
    setTxt('wg-title', wg.title);
    setTxt('wg-lead', wg.lead);
    setTxt('wg-item-1', wg.item1);
    setTxt('wg-item-2', wg.item2);
    setTxt('wg-item-3', wg.item3);
    setTxt('wg-epilepsy', wg.epilepsy);
    setTxt('btn-wg-enter', wg.btnEnter);
    setTxt('btn-wg-leave', wg.btnLeave);

    this.dom.hudRescuedLabel.textContent = tr.rescuedLabel;
    this.dom.btnCloseKey.textContent = tr.closeKeyHint;
    this.dom.hudMoodTag.textContent = tr.moodBadge;

    el('howto-title').textContent = tr.howToTitle;
    el('tab-human').textContent = tr.howToTabs.human;
    el('tab-mimic').textContent = tr.howToTabs.mimic;
    el('tab-monster').textContent = tr.howToTabs.monster;
    el('tab-chase').textContent = tr.howToTabs.chase;
    el('howto-extra-tip').textContent = tr.howToRules.extraTip;
    el('btn-howto-ok').textContent = tr.gotIt;
    el('reduce-scare-label').textContent = tr.reduceScareLabel;
    el('reduce-scare-desc').textContent = tr.reduceScareDesc;

    el('codex-title').textContent = tr.codexTitle;
    el('codex-tab-human').textContent = tr.codexTabHuman;
    el('codex-tab-mimic').textContent = tr.codexTabMimic;
    el('codex-tab-monster').textContent = tr.codexTabMonster;

    el('btn-replay').textContent = tr.btnReplay;
    el('btn-home').textContent = tr.btnHome;
    el('btn-share').textContent = tr.btnShare;
    el('btn-copy-seed').textContent = tr.btnCopySeed;
    el('stat-k-floor').textContent = tr.statFloor;
    el('stat-k-saved').textContent = tr.statSaved;
    el('stat-k-blocked').textContent = tr.statBlocked;
    el('stat-k-time').textContent = tr.statTime;

    this.updateMuteUI();
    this.updateCloseButtonUI();
    if (this.moodRule) {
      this.dom.hudMoodText.textContent = tr.moodRules[this.moodRule.labelKey].title;
    }
  }

  private updateTitleModeUI(): void {
    const tr = this.t();
    if (this.mode === 'daily') {
      this.dom.modePreviewNote.textContent = `${tr.seedLabel}: ${getDailySeed()}`;
      this.dom.modePreviewNote.classList.remove('hidden');
    } else if (this.mode === 'mood') {
      const preview = generateRun(getDailySeed(), 'mood');
      const key = preview.moodRule?.labelKey ?? 'suit_only';
      this.dom.modePreviewNote.textContent = `${tr.moodTitle}: ${tr.moodRules[key].rule}`;
      this.dom.modePreviewNote.classList.remove('hidden');
    } else if (this.seed && !this.seed.startsWith('DAY-')) {
      this.dom.modePreviewNote.textContent = `${tr.seedLabel}: ${this.seed}`;
      this.dom.modePreviewNote.classList.remove('hidden');
    } else {
      this.dom.modePreviewNote.classList.add('hidden');
    }
  }

  private updateMuteUI(): void {
    const tr = this.t();
    this.dom.muteIcon.textContent = this.save.muted ? '✕' : '♪';
    this.dom.muteLabel.textContent = this.save.muted ? tr.soundOff : tr.soundOn;
  }

  private renderHowToTab(): void {
    const r = this.t().howToRules;
    const map = {
      human: [r.humanTitle, r.humanBody],
      mimic: [r.mimicTitle, r.mimicBody],
      monster: [r.monsterTitle, r.monsterBody],
      chase: [r.chaseTitle, r.chaseBody],
    };
    const [title, body] = map[this.activeHowToTab];
    el('howto-rule-title').textContent = title;
    el('howto-rule-body').textContent = body;
  }

  private renderCodex(): void {
    const tr = this.t();
    const total = HUMAN_IDS.length + MIMIC_IDS.length + MONSTER_IDS.length;
    this.dom.codexProgress.textContent = `${tr.codexProgress} ${this.save.discovered.length} / ${total}`;

    const list =
      this.activeCodexCat === 'human' ? HUMAN_IDS : this.activeCodexCat === 'mimic' ? MIMIC_IDS : MONSTER_IDS;
    this.dom.codexGrid.innerHTML = '';

    list.forEach((id) => {
      const seen = this.save.discovered.includes(id);
      const card = document.createElement('div');
      card.className = `codex-card${seen ? '' : ' is-locked'}`;

      const cat = document.createElement('span');
      cat.className = `codex-card-cat ${this.activeCodexCat}`;
      cat.textContent = this.activeCodexCat;

      const name = document.createElement('div');
      name.className = 'codex-card-name';
      name.textContent = seen ? tr.entities[id].name : tr.codexLocked;

      const desc = document.createElement('div');
      desc.className = 'codex-card-desc';
      desc.textContent = seen ? tr.entities[id].desc : '— — —';

      card.append(cat, name, desc);
      this.dom.codexGrid.appendChild(card);
    });
  }

  private discover(variant: string): void {
    if (!this.save.discovered.includes(variant)) {
      this.save.discovered.push(variant);
      persistSave(this.save);
    }
  }

  private showToast(msg: string, tone: 'neutral' | 'saved' | 'blocked' = 'neutral', ms = 1400): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.dom.toast.textContent = msg;
    this.dom.toast.className = `toast-banner${tone !== 'neutral' ? ` is-${tone}` : ''}`;
    this.toastTimeout = window.setTimeout(() => {
      this.dom.toast.classList.add('hidden');
      this.toastTimeout = null;
    }, ms);
  }

  private showHorrorAlert(msg: string | null, style: 'danger' | 'listen' | 'safe' = 'danger'): void {
    if (!msg) {
      this.dom.horrorAlert.classList.add('hidden');
      return;
    }
    this.dom.horrorAlert.textContent = msg;
    this.dom.horrorAlert.className = `horror-alert-banner${style === 'listen' ? ' is-listen' : style === 'safe' ? ' is-safe' : ''}`;
  }

  private triggerSubliminalFlash(customText?: string, durationMs = 75): void {
    if (this.save.reduceScare) return;
    if (this.subliminalTimeout !== null) {
      window.clearTimeout(this.subliminalTimeout);
    }
    const curses = this.t().subliminalCurses;
    this.dom.subliminalText.textContent = customText ?? curses[Math.floor(Math.random() * curses.length)];
    this.dom.subliminalFlash.classList.remove('hidden');
    this.subliminalTimeout = window.setTimeout(() => {
      this.dom.subliminalFlash.classList.add('hidden');
      this.subliminalTimeout = null;
    }, durationMs);
  }

  private triggerUncannyJumpscare(
    face: 'smile' | 'scream' | 'stowaway' | 'ceiling' | 'woman' | 'peeper' | 'lunger' | 'eyes' | 'child_doll' | 'crawl_crack',
    mode: 'violent' | 'flash' | 'extreme',
    durationMs: number
  ): void {
    if (this.save.reduceScare) return;
    const map: Record<typeof face, string> = {
      smile: './sprites/uncanny_smile.png',
      scream: './sprites/uncanny_scream.png',
      stowaway: './sprites/prop_stowaway_terror.png',
      ceiling: './sprites/prop_ceiling_face.png',
      woman: './sprites/uncanny_woman.png',
      peeper: './sprites/uncanny_peeper.png',
      lunger: './sprites/uncanny_lunger.png',
      eyes: './sprites/uncanny_eyes_fill.png',
      child_doll: './sprites/uncanny_child_doll.png',
      crawl_crack: './sprites/uncanny_crawl_crack.png',
    };
    if (this.jumpscareTimeout !== null) {
      window.clearTimeout(this.jumpscareTimeout);
    }
    this.dom.jumpscareImg.src = map[face];
    const fullbleed = face === 'peeper' || face === 'lunger' || face === 'eyes' || face === 'child_doll' ? ' is-fullbleed' : '';
    const modeCls = mode === 'extreme' ? 'is-extreme' : mode === 'violent' ? 'is-violent' : 'is-flash';
    this.dom.jumpscareOverlay.className = `jumpscare-overlay ${modeCls}${fullbleed}`;
    if (durationMs > 0) {
      this.jumpscareTimeout = window.setTimeout(() => {
        this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';
        this.jumpscareTimeout = null;
      }, durationMs);
    }
  }

  private updateVhsClock(corruptedMsg?: string): void {
    if (!this.dom.vhsRecText) return;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    if (corruptedMsg) {
      this.dom.vhsRecHud.classList.add('is-corrupted');
      this.dom.vhsRecText.textContent = `REC · CAM-04 [${corruptedMsg}] · ${ts}`;
    } else {
      this.dom.vhsRecHud.classList.remove('is-corrupted');
      this.dom.vhsRecText.textContent = `REC · CAM-04 · ${ts}`;
    }
  }

  private setCursedTabTitle(active: boolean): void {
    if (!active) {
      document.title = this.t().docTitle;
      return;
    }
    const curses = ['別回頭', '門沒鎖', '它在你後面', '不要看鏡子', '我看見你了', '你關不了門'];
    document.title = curses[Math.floor(Math.random() * curses.length)];
  }

  /** V8: Sudden floor-level bottom-edge upward peek with pale fingers gripping the bottom border! */
  private triggerBottomPeeper(durationMs = 560): void {
    if (this.save.reduceScare) return;
    if (this.bottomPeeperTimeout !== null) {
      window.clearTimeout(this.bottomPeeperTimeout);
    }
    this.audio.playFloorCrawlSting();
    this.view.triggerShake(0.65);
    this.dom.bottomPeeperOverlay.classList.add('is-peek');
    this.bottomPeeperTimeout = window.setTimeout(() => {
      this.dom.bottomPeeperOverlay.classList.remove('is-peek');
      this.bottomPeeperTimeout = null;
    }, durationMs);
  }

  /** V8: 1998 elevator emergency intercom static + distorted voice + uncanny child-doll subliminal flash! */
  private triggerIntercomHaunt(): void {
    if (this.intercomTimeout !== null) {
      window.clearTimeout(this.intercomTimeout);
    }
    const lines =
      this.lang === 'en'
        ? [
            '[INTERCOM] "The one standing behind you... never got on."',
            '[INTERCOM] "Do NOT open the doors on 1F. That is not the lobby."',
            '[INTERCOM] "Look down at the bottom of the door."',
            '[INTERCOM] "No one alive has lived below 48F for twenty years."',
          ]
        : this.lang === 'ja'
          ? [
              '【非常通話】「あなたの後ろに立っている人…さっき乗っていません。」',
              '【非常通話】「1階の扉は開けるな。外はロビーじゃない。」',
              '【非常通話】「足元を見ろ。隙間から見上げている。」',
              '【非常通話】「48階から下に、生きている住人はいません。」',
            ]
          : this.lang === 'zh-Hans'
            ? [
                '【紧急通话机】「站在你背后的那个人……刚才根本没进电梯。」',
                '【紧急通话机】「别开 1 楼的门，外面不是大厅。」',
                '【紧急通话机】「低头看门缝下面……它在盯着你的脚。」',
                '【紧急通话机】「48 楼以下，已经二十年没有活人了。」',
              ]
            : [
                '【緊急通話機】「站在你背後的那個人……剛才根本沒進電梯。」',
                '【緊急通話機】「別開 1 樓的門，外面不是大廳。」',
                '【緊急通話機】「低頭看門縫下面……牠在盯著你的腳。」',
                '【緊急通話機】「48 樓以下，已經二十年沒有活人了。」',
              ];
    this.dom.intercomBanner.textContent = lines[Math.floor(Math.random() * lines.length)];
    this.dom.intercomBanner.classList.remove('hidden');
    this.audio.playIntercomHaunt();
    this.vhsCorruptedTimer = 2.4;
    if (!this.save.reduceScare) {
      window.setTimeout(() => {
        if (this.phase === 'descending' || this.phase === 'active') {
          this.triggerUncannyJumpscare('child_doll', 'flash', 135);
          this.view.triggerInvertFlash(0.065);
        }
      }, 620);
    }
    this.intercomTimeout = window.setTimeout(() => {
      this.dom.intercomBanner.classList.add('hidden');
      this.intercomTimeout = null;
    }, 2600);
  }

  /** V8: Steel-door mirror reflection slowly reveals a pale figure standing directly behind your shoulder, then snaps! */
  private triggerMirrorBehindHaunt(): void {
    if (this.save.reduceScare) return;
    if (this.mirrorBehindTimeout !== null) {
      window.clearTimeout(this.mirrorBehindTimeout);
    }
    this.audio.playNeckBreath();
    this.vhsCorruptedTimer = 2.5;
    this.dom.mirrorBehindOverlay.className = 'mirror-behind-overlay is-visible';
    this.mirrorBehindTimeout = window.setTimeout(() => {
      if (this.phase !== 'descending') {
        this.dom.mirrorBehindOverlay.className = 'mirror-behind-overlay';
        return;
      }
      this.dom.mirrorBehindOverlay.className = 'mirror-behind-overlay is-snap';
      this.audio.playUncannyJumpscare('micro');
      this.view.triggerShake(0.78);
      this.view.triggerInvertFlash(0.075);
      this.view.updateLedDisplay(0, true, this.lang === 'en' ? 'BEHIND' : '在你背後');
      this.mirrorBehindTimeout = window.setTimeout(() => {
        this.dom.mirrorBehindOverlay.className = 'mirror-behind-overlay';
        this.mirrorBehindTimeout = null;
      }, 280);
    }, 1050);
  }

  private pulseHeartbeatVignette(): void {
    if (this.save.reduceScare) return;
    if (this.heartbeatVigTimeout !== null) {
      window.clearTimeout(this.heartbeatVigTimeout);
    }
    this.dom.heartbeatVignette.classList.add('is-beat');
    this.heartbeatVigTimeout = window.setTimeout(() => {
      this.dom.heartbeatVignette.classList.remove('is-beat');
      this.heartbeatVigTimeout = null;
    }, 220);
  }

  private resetFloorHorrorStates(): void {
    this.jamRemaining = 0;
    this.isDoorJammed = false;
    this.closingElapsed = 0;
    this.stallTimer = 0;
    this.seamPryActive = false;
    this.seamPryHitsRemaining = 0;
    this.seamPryCreakCooldown = 0;
    this.reboundDone = false;
    this.strobePhaseTimer = 0;
    this.strobeDark = false;
    this.listenRemaining = 0;
    this.listenProvoked = false;
    this.listenCleared = false;
    this.listenBreathCooldown = 0;
    this.fakeLobbyBroken = false;
    this.silentAmbushFired = false;
    this.blackoutDone = false;
    this.blackoutTimer = 0;
    this.frameZeroFired = false;
    this.breachSpawned = undefined;
    this.audio.setDeadSilence(false);
    this.lastFrameFakeoutFired = false;
    this.view.setEmergencyLight(false);
    this.view.setPanicTilt(0);
    this.view.setDoorClaws(false);
    this.view.setWallEyes(false);
    this.view.setBloodFog(false);
    this.view.setStowawayVisible(false, 0);
    this.emptyFloorAmbushArmed = false;
    this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';
    this.dom.fakeCrashOverlay.classList.add('hidden');
    this.dom.breachBlackout.classList.add('hidden');
    this.dom.passengerPanel.classList.remove('is-overload');
    this.dom.copDummyOpen?.classList.remove('is-phantom-press');
    this.dom.reflectionOverlay.classList.remove('is-visible');
    this.dom.mirrorBehindOverlay.className = 'mirror-behind-overlay';
    this.dom.bottomPeeperOverlay.classList.remove('is-peek');
    this.dom.intercomBanner.classList.add('hidden');
    this.dom.heartbeatVignette.classList.remove('is-beat');
    this.showHorrorAlert(null);
  }

  private startRun(forcedSeed?: string): void {
    this.seed = forcedSeed ?? (this.mode === 'daily' || this.mode === 'mood' ? getDailySeed() : generateRandomSeed());
    const gen = generateRun(this.seed, this.mode);
    this.floors = gen.floors;
    this.totalPotential = gen.totalPotential;
    this.moodRule = gen.moodRule;

    this.floorIdx = 0; // 50F
    this.savedCount = 0;
    this.blockedThreats = 0;
    this.missedHumans = 0;
    this.missedL2 = false;
    this.missedChase = false;
    this.hitLockedEarly = false;
    this.moodScore = 0;
    this.moodMimicsBoarded = 0;
    this.runElapsedSec = 0;
    this.records = [];
    this.breachEntity = undefined;
    this.shaftEventFired = false;
    this.shaftScratch2Timer = -1;
    this.pendingStowawayVariant = undefined;
    this.stowawayTriggerTimer = -1;
    this.stowawayEjectRemaining = 0;
    this.stowawayTimeLeft = 0;
    this.fakeCrashCount = 0;
    this.fakeCrashTimer = -1;
    this.fakeCrashArmed = false;
    this.binauralKnockCooldown = 11;
    this.setCursedTabTitle(false);
    this.resetFloorHorrorStates();
    this.clearFloorEntities();

    // Update UI visibility
    this.dom.screenTitle.classList.add('hidden');
    this.dom.screenEnding.classList.add('hidden');
    this.dom.hudControls.classList.remove('hidden');
    this.dom.hudFloorBadge.classList.remove('hidden');
    this.dom.vhsRecHud.classList.remove('hidden');
    this.dom.shatterOverlay.className = 'shatter-overlay';
    this.cabinHauntCooldown = 8;
    this.v8HauntCooldown = 6.5;
    this.phantomOpenTimer = 0;
    if (this.endingHauntTimeout !== null) { window.clearTimeout(this.endingHauntTimeout); this.endingHauntTimeout = null; }
    this.updateVhsClock();
    this.dom.btnRulesIngame.classList.remove('hidden');
    this.dom.breachFlash.classList.remove('is-active');
    this.dom.subliminalFlash.classList.add('hidden');
    this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';

    this.dom.hudRescuedNum.textContent = '0';
    this.dom.hudRescuedMax.textContent = String(this.totalPotential);
    this.dom.hudSeedTag.textContent = `${this.t().seedLabel} ${this.seed}`;
    this.dom.hudProgressFill.style.width = '0%';

    if (this.mode === 'mood' && this.moodRule) {
      const mr = this.t().moodRules[this.moodRule.labelKey];
      this.dom.hudMoodText.textContent = mr.title;
      this.dom.hudMoodScore.textContent = '0';
      this.dom.hudMoodCard.classList.remove('hidden');
    } else {
      this.dom.hudMoodCard.classList.add('hidden');
    }

    this.view.setTitleGhostVisible(false);
    this.view.resetDoorBloodPrints();
    this.view.setBlackout(false);
    this.view.setZone(0);
    this.view.setJumpscareZoom(0);
    this.audio.setZoneAmbience(0);
    this.doorProgress = 0;
    this.view.setDoorOpenProgress(0);
    this.phantomSlamTimer = -1;
    this.updateFloorUI(50, true);

    // Begin descending smoothly from 50F straight to 49F
    this.floorIdx = 1;
    this.phase = 'descending';
    this.descendTimer = 0.95;
    this.view.setDescendVibration(1);
    this.audio.setMoving(true);
    this.updateCloseButtonUI();
  }

  private returnToTitle(): void {
    this.phase = 'title';
    this.resetFloorHorrorStates();
    this.clearFloorEntities();
    this.audio.setMoving(false);
    this.view.setDescendVibration(0);
    this.view.setJumpscareZoom(0);
    this.view.setBlackout(false);
    this.view.resetDoorBloodPrints();
    this.view.setTitleGhostVisible(true);
    this.view.setZone(0);
    this.doorProgress = 0.36;
    this.view.setDoorOpenProgress(0.36);
    this.dom.breachFlash.classList.remove('is-active');
    this.dom.subliminalFlash.classList.add('hidden');
    this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';

    this.dom.screenEnding.classList.add('hidden');
    this.dom.hudControls.classList.add('hidden');
    this.dom.hudFloorBadge.classList.add('hidden');
    this.dom.vhsRecHud.classList.add('hidden');
    this.dom.shatterOverlay.className = 'shatter-overlay';
    if (this.endingHauntTimeout !== null) { window.clearTimeout(this.endingHauntTimeout); this.endingHauntTimeout = null; }
    this.dom.hudMoodCard.classList.add('hidden');
    this.dom.btnRulesIngame.classList.add('hidden');
    this.titleHauntTimer = 0;
    this.titleHauntFired = false;
    this.setCursedTabTitle(false);
    this.dom.screenTitle.classList.remove('hidden');
    this.updateTitleModeUI();
  }

  private clearFloorEntities(): void {
    this.spawned = [];
    this.doorL2Open = 0;
    this.doorR2Open = 0;
    this.hatchOpen = 0;
    this.view.setInteractiveDoors(0, 0, 0);
    this.view.clearEntities();
  }

  private updateFloorUI(floor: number, descending: boolean): void {
    this.dom.hudFloorNum.textContent = String(floor).padStart(2, '0');
    this.dom.hudFloorArrow.textContent = floor === 1 ? '■' : descending ? '▼' : '●';
    this.dom.hudFloorBadge.classList.toggle('is-danger', floor <= 9 && floor > 1);
    this.dom.hudFloorBadge.classList.toggle('is-safe', floor === 1);
    this.view.updateLedDisplay(floor, descending);
    const pct = ((50 - floor) / 49) * 100;
    this.dom.hudProgressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  private updateCloseButtonUI(): void {
    const tr = this.t();
    const btn = this.dom.btnClose;
    btn.classList.remove('is-ready', 'is-locked', 'is-jammed', 'is-hold-still', 'is-cursed-lie');
    const plan = this.floors[this.floorIdx];

    if (this.phase === 'stowaway') {
      btn.classList.add('is-jammed');
      this.dom.btnCloseLabel.textContent = `${tr.btnEject} (${this.stowawayEjectRemaining})`;
      this.view.setButtonGlow('jammed');
    } else if (this.phase === 'post_close_stall' && this.seamPryActive) {
      btn.classList.add('is-jammed');
      this.dom.btnCloseLabel.textContent = `${tr.btnPryMash} (${this.seamPryHitsRemaining})`;
      this.view.setButtonGlow('jammed');
    } else if (this.phase === 'closing' && this.isDoorJammed) {
      btn.classList.add('is-jammed');
      this.dom.btnCloseLabel.textContent = `${tr.btnJamMash} (${this.jamRemaining})`;
      this.view.setButtonGlow('jammed');
    } else if (this.phase === 'active' && this.listenRemaining > 0 && !this.listenProvoked) {
      btn.classList.add('is-hold-still');
      this.dom.btnCloseLabel.textContent = tr.btnHoldStill;
      this.view.setButtonGlow('listen');
    } else if (this.phase === 'active') {
      btn.classList.add('is-ready');
      if (plan?.cursedButtonText && tr.cursedBtnLabels.length > 0) {
        btn.classList.add('is-cursed-lie');
        const idx = Math.abs(plan.floor * 7) % tr.cursedBtnLabels.length;
        this.dom.btnCloseLabel.textContent = tr.cursedBtnLabels[idx];
      } else {
        this.dom.btnCloseLabel.textContent = tr.btnCloseDoor;
      }
      this.view.setButtonGlow('ready');
    } else if (this.phase === 'opening') {
      btn.classList.add('is-locked');
      this.dom.btnCloseLabel.textContent = tr.btnOpeningWait;
      this.view.setButtonGlow('locked');
    } else if (this.phase === 'descending') {
      btn.classList.add('is-locked');
      this.dom.btnCloseLabel.textContent = tr.btnMovingState;
      this.view.setButtonGlow('locked');
    } else {
      btn.classList.add('is-locked');
      this.dom.btnCloseLabel.textContent = tr.btnClosedState;
      this.view.setButtonGlow('pressed');
    }
  }

  private handleCloseInput(): void {
    if (this.phase === 'opening') {
      // Iconic mechanic: button does not close until doors are 100% open!
      this.hitLockedEarly = true;
      this.audio.playButtonClick(true);
      this.dom.btnClose.classList.remove('is-locked-bump');
      void this.dom.btnClose.offsetWidth;
      this.dom.btnClose.classList.add('is-locked-bump');
      this.showToast(this.t().toastDoorLocked, 'neutral', 950);
      return;
    }

    // MASH TO SLAM SHUT AGAINST FINGERS PRYING THE DOOR SEAM!
    if (this.phase === 'post_close_stall') {
      if (!this.seamPryActive) return;
      this.seamPryHitsRemaining = Math.max(0, this.seamPryHitsRemaining - 1);
      this.audio.playJamForceHit();
      this.doorProgress = Math.max(0.02, this.doorProgress - 0.11);
      this.view.setDoorOpenProgress(this.doorProgress);
      this.view.triggerDoorImpact(0.65, false);
      this.dom.btnClose.classList.add('is-pressed');
      window.setTimeout(() => this.dom.btnClose.classList.remove('is-pressed'), 80);

      if (this.seamPryHitsRemaining <= 0) {
        this.seamPryActive = false;
        this.doorProgress = 0;
        this.view.setDoorOpenProgress(0);
        this.view.setDoorClaws(false);
        this.view.setEmergencyLight(false);
        this.audio.playEjectSlam();
        this.audio.playDoorBang(2);
        this.audio.playBlockedSafe();
        this.view.triggerDoorImpact(1.15, true);
        this.showHorrorAlert(null);
        this.showToast(this.t().toastSeamSlam, 'blocked', 1650);
        this.blockedThreats++;
        this.beginPostCloseDescent(this.seamPryPendingFloorIdx, false);
        return;
      }
      this.updateCloseButtonUI();
      return;
    }

    // MASH TO EJECT CABIN STOWAWAY!
    if (this.phase === 'stowaway') {
      this.stowawayEjectRemaining = Math.max(0, this.stowawayEjectRemaining - 1);
      this.audio.playJamForceHit();
      this.view.triggerShake(0.42);
      this.dom.btnClose.classList.add('is-pressed');
      window.setTimeout(() => this.dom.btnClose.classList.remove('is-pressed'), 85);

      if (this.stowawayEjectRemaining <= 0) {
        this.audio.playEjectSlam();
        this.audio.playBlockedSafe();
        this.view.setStowawayVisible(false, 0);
        this.view.setEmergencyLight(false);
        this.view.triggerShake(0.95);
        this.view.triggerDoorImpact(1.1, true);
        this.showHorrorAlert(null);
        this.showToast(this.t().toastEjected, 'blocked', 1500);
        this.blockedThreats++;
        if (this.pendingStowawayVariant) {
          this.discover(this.pendingStowawayVariant);
        }
        this.pendingStowawayVariant = undefined;
        this.phase = 'descending';
        this.descendTimer = 0.65;
        this.view.setDescendVibration(1);
        this.audio.setMoving(true);
      }
      this.updateCloseButtonUI();
      return;
    }

    // MASH TO FORCE JAMMED DOOR SHUT!
    if (this.phase === 'closing' && this.isDoorJammed) {
      this.jamRemaining = Math.max(0, this.jamRemaining - 1);
      this.audio.playJamForceHit();
      this.view.triggerShake(0.32);
      this.doorProgress = Math.max(0.08, this.doorProgress - 0.14);
      this.view.setDoorOpenProgress(this.doorProgress);
      this.dom.btnClose.classList.add('is-pressed');
      window.setTimeout(() => this.dom.btnClose.classList.remove('is-pressed'), 90);

      if (this.jamRemaining <= 0) {
        this.isDoorJammed = false;
        this.view.setDoorClaws(false);
        this.view.setEmergencyLight(false);
        this.showHorrorAlert(null);
        this.audio.playDoorSlide(false);
        this.phaseTimer = (1 - this.doorProgress) * DOOR_CLOSE_DURATION;
      }
      this.updateCloseButtonUI();
      return;
    }

    if (this.phase !== 'active') return;

    // ACOUSTIC LISTENER TRAP: pressing Close while it's listening provokes an instant hyper-lunge!
    if (this.listenRemaining > 0 && !this.listenProvoked) {
      this.listenProvoked = true;
      this.listenRemaining = 0;
      this.audio.setDeadSilence(false);
      this.audio.playFrameZeroSting();
      this.view.triggerShake(0.85);
      this.view.triggerRedAlert(0.8);
      this.view.triggerInvertFlash(0.075);
      this.showHorrorAlert(null);
      for (const ent of this.spawned) {
        if (ent.spec.isListener) {
          ent.listenerTriggered = true;
          ent.spec.speed = 5.95; // Terrifying razor-thin race against the closing door!
        }
      }
    }

    // FALSE-SAFE EMPTY FLOOR AMBUSH! The exact millisecond you relax and press Close on an empty floor!
    if (this.emptyFloorAmbushArmed) {
      this.emptyFloorAmbushArmed = false;
      this.audio.playUncannyJumpscare('fakeout');
      this.view.setDoorClaws(true);
      this.view.triggerDoorImpact(1.3, true);
      this.view.triggerInvertFlash(0.085);
      this.triggerUncannyJumpscare(Math.random() < 0.55 ? 'peeper' : 'woman', 'flash', 250);
    }

    this.audio.playButtonClick(false);
    this.audio.playDoorSlide(false);
    this.dom.btnClose.classList.add('is-pressed');
    window.setTimeout(() => this.dom.btnClose.classList.remove('is-pressed'), 120);

    const plan = this.floors[this.floorIdx];
    this.phase = 'closing';
    this.phaseTimer = 0;
    this.closingElapsed = 0;
    if (plan?.jamHits && plan.jamHits > 0 && !this.isDoorJammed) {
      this.jamRemaining = plan.jamHits;
    }
    this.updateCloseButtonUI();
  }

  private arriveAtCurrentFloor(): void {
    const plan = this.floors[this.floorIdx];
    this.view.setDescendVibration(0);
    this.view.setEmergencyLight(false);
    this.audio.setMoving(false);
    this.resetFloorHorrorStates();

    if (plan.floor === 1) {
      // Reached REAL 1F lobby!
      this.updateFloorUI(1, false);
      this.view.setLobbyMode();
      this.audio.playChime(true);
      this.phase = 'opening';
      this.phaseTimer = 0;
      this.audio.playDoorSlide(true);
      this.updateCloseButtonUI();
      return;
    }

    // FAKE 1F LOBBY MIRAGE! Pretends to arrive at sunlit 1F!
    if (plan.isFakeLobby) {
      this.updateFloorUI(1, false);
      this.view.setLobbyMode();
      this.audio.playChime(true);
    } else {
      this.updateFloorUI(plan.floor, false);
      if (plan.anomaly === 'ghost_loop') {
        const fakeNum = Math.min(50, plan.floor + 1);
        this.view.updateLedDisplay(fakeNum, false, `● ${String(fakeNum).padStart(2, '0')}F`);
      }
      this.view.setZone(plan.zone);
      this.view.setBlackout(false);
      this.view.setWallEyes(plan.anomaly === 'wall_eyes');
      this.view.setBloodFog(plan.anomaly === 'blood_fog' || plan.type === 'blood_fog_rush');
      this.audio.setZoneAmbience(plan.zone);
      this.audio.playChime(false);
      if (plan.floor <= 32 && Math.random() < 0.45) {
        this.setCursedTabTitle(true);
      }
      if ((plan.entities.length === 0 || plan.type === 'human') && plan.floor <= 42 && Math.random() < 0.34) {
        this.emptyFloorAmbushArmed = true;
        this.audio.playCursedMusicBox();
      }
    }

    // Dead silence on silent_ambush or listen_freeze floors!
    if (plan.type === 'silent_ambush' || plan.isListenFloor) {
      this.audio.setDeadSilence(true);
    }

    if (plan.isListenFloor) {
      this.listenRemaining = plan.listenDuration ?? 2.4;
      this.listenBreathCooldown = 0.25;
    }

    if (plan.isStrobeFloor) {
      this.strobePhaseTimer = 0.62;
      this.strobeDark = false;
    }

    this.clearFloorEntities();

    const hasCursedL2 = plan.entities.some((e) => e.origin === 'door_l2' && e.isCursedL2);
    this.view.setDoorL2Cursed(hasCursedL2);

    this.spawned = plan.entities.map((spec) => {
      const se = spawnEntity(spec, this.sprites);
      applyEntityZoneTint(se, plan.zone);
      this.view.entityLayer.add(se.root);
      return se;
    });

    this.phase = 'opening';
    this.phaseTimer = 0;
    this.stopElapsed = 0;
    this.audio.playDoorSlide(true);
    this.updateCloseButtonUI();
  }

  private evaluateFloorClose(): void {
    const plan = this.floors[this.floorIdx];
    let savedOnFloor = 0;
    let missedOnFloor = 0;
    let blockedThreat = false;
    let moodBlockedRunner = false;
    let nearDoorThreat = false;

    for (const ent of this.spawned) {
      if (ent.spec.category === 'human') {
        if (ent.hasCountedSaved) {
          savedOnFloor++;
        } else {
          missedOnFloor++;
          this.missedHumans++;
          if (plan.type === 'human_l2') this.missedL2 = true;
          if (plan.type === 'chase') this.missedChase = true;
          if (this.mode === 'mood' && this.moodRule?.id === 'reject_runners' && ent.spec.running) {
            moodBlockedRunner = true;
            this.moodScore++;
            this.dom.hudMoodScore.textContent = String(this.moodScore);
          }
        }
      } else {
        if (!ent.hasBreached) {
          blockedThreat = true;
          this.blockedThreats++;
          if (ent.root.position.z > -4.6 && !this.listenCleared) {
            nearDoorThreat = true;
          }
          if (ent.revealApplied || ent.spec.category === 'monster') {
            this.discover(ent.spec.variant);
          }
        }
      }
    }

    this.resetFloorHorrorStates();

    if (nearDoorThreat) {
      // Violent metallic door slam & dent + fresh bloody handprint left on interior steel doors!
      this.audio.playDoorBang(3);
      this.audio.playTinnitus(1.1);
      this.view.triggerDoorImpact(1.0, true);
      this.phantomSlamTimer = -1;
    } else if (blockedThreat && Math.random() < 0.48) {
      // Creepy delayed phantom slam AFTER the doors shut during descent!
      this.phantomSlamTimer = 0.24 + Math.random() * 0.22;
    } else {
      this.phantomSlamTimer = -1;
    }

    if (moodBlockedRunner) {
      this.showToast(this.t().toastMoodReject, 'saved', 1200);
    } else if (blockedThreat) {
      this.audio.playBlockedSafe();
      this.showToast(this.t().toastBlocked, 'blocked', 1100);
    }

    this.records.push({
      floor: plan.floor,
      eventType: plan.type,
      savedOnFloor,
      missedOnFloor,
      outcome:
        blockedThreat ? 'blocked' : savedOnFloor > 0 ? 'saved' : missedOnFloor > 0 ? 'missed' : 'empty',
    });

    // Capture threat details BEFORE clearing floor entities (for potential post-close seam-pry ambush!)
    const closestThreatEnt = this.spawned.find((e) => e.spec.category !== 'human' && !e.hasBreached);
    this.clearFloorEntities();

    const nextFloorIdx = this.floorIdx + 1;

    // LAST-SECOND CLOSE STALL AMBUSH: Elevator refuses to move -> 2s dead silence -> fingers slide into door seam & pry open!
    const shouldStallPry =
      blockedThreat &&
      !this.pendingStowawayVariant &&
      !plan.isFakeLobby &&
      plan.floor <= 45 &&
      plan.floor >= 3 &&
      (nearDoorThreat ? Math.random() < 0.42 : Math.random() < 0.25);

    if (shouldStallPry) {
      this.phantomSlamTimer = -1;
      this.phase = 'post_close_stall';
      this.stallTimer = 2.0;
      this.seamPryActive = false;
      this.seamPryHitsRemaining = 5;
      this.seamPryCreakCooldown = 0;
      this.seamPryThreatVariant = closestThreatEnt?.spec.variant ?? 'door_peeker';
      this.seamPryThreatCategory = closestThreatEnt?.spec.category ?? 'monster';
      this.seamPryPendingFloorIdx = nextFloorIdx;
      this.doorProgress = 0;
      this.view.setDoorOpenProgress(0);
      this.view.setDescendVibration(0);
      this.audio.setMoving(false);
      this.audio.setDeadSilence(true);
      this.updateCloseButtonUI();
      return;
    }

    this.beginPostCloseDescent(nextFloorIdx, true);
  }

  private beginPostCloseDescent(nextFloorIdx: number, allowFakeCrash: boolean): void {
    const prevPlan = this.floors[this.floorIdx];
    this.floorIdx = nextFloorIdx;
    const nextPlan = this.floors[this.floorIdx];
    const hasShaftEvent = nextPlan?.shaftEventBefore && nextPlan.shaftEventBefore !== 'none';
    this.shaftEventFired = false;
    this.shaftScratch2Timer = -1;
    this.stowawayTriggerTimer = -1;
    this.stowawayEjectRemaining = 0;
    this.stowawayTimeLeft = 0;
    this.fakeCrashTimer = -1;
    this.fakeCrashArmed = false;
    this.setCursedTabTitle(false);

    if (this.pendingStowawayVariant) {
      this.stowawayTriggerTimer = 0.65;
    }
    const triggerFakeCrash =
      allowFakeCrash &&
      !this.pendingStowawayVariant &&
      !this.save.reduceScare &&
      this.fakeCrashCount < 2 &&
      prevPlan &&
      prevPlan.floor <= 36 &&
      prevPlan.floor >= 8 &&
      Math.random() < 0.14;
    if (triggerFakeCrash) {
      this.fakeCrashCount++;
      this.fakeCrashArmed = true;
      this.fakeCrashTimer = 0.65;
    }

    this.phase = 'descending';
    // +2-3s elevator travel time so descent tension & cabin hauntings breathe naturally!
    const travelJitter = Math.random() * 0.65;
    this.descendTimer = this.pendingStowawayVariant
      ? 2.85
      : triggerFakeCrash
        ? 3.1
        : hasShaftEvent
          ? 3.15
          : FLOOR_STEP_DURATION + travelJitter + (this.phantomSlamTimer > 0 ? 0.35 : 0);
    this.view.setDescendVibration(1);
    this.audio.setMoving(true);
    this.updateCloseButtonUI();
  }

  private isMoodAllowedEntity(spec: ActiveEntitySpec): boolean {
    if (this.mode !== 'mood' || !this.moodRule) return false;
    if (spec.category === 'monster') return false;
    if (this.moodRule.id === 'suit_only' && isSuitPassenger(spec)) return true;
    if (this.moodRule.id === 'allow_mimic' && spec.category === 'mimic' && this.moodMimicsBoarded < 1) return true;
    return false;
  }

  private triggerBreach(ent: SpawnedEntity): void {
    ent.hasBreached = true;
    this.breachEntity = ent.spec;
    this.breachSpawned = ent;
    this.discover(ent.spec.variant);
    if (ent.spec.category === 'mimic') {
      applyMimicReveal(ent, this.sprites);
    }
    this.showHorrorAlert(null);
    this.audio.setDeadSilence(false);

    // Snap horror pixel billboard right inside the cabin facing camera
    ent.root.visible = true;
    ent.root.rotation.y = 0;
    const v = ent.spec.variant;
    const breachY =
      v === 'door_peeker'
        ? 0.08
        : v === 'quad_sprint' || v === 'skin_crawler'
          ? 0.45
          : v === 'ceiling_drop'
            ? 0.42
            : v === 'giant_eye'
              ? 0.34
              : v === 'tall_shadow' || v === 'chaser_brute' || v === 'pyramid_cage' || v === 'plague_butcher'
                ? -0.34
                : -0.14;
    ent.root.position.set(0, breachY, 0.96);
    ent.spritePivot.position.set(0, 0, 0);
    ent.spritePivot.rotation.set(0, 0, 0);
    this.view.setBlackout(false);
    this.view.setEmergencyLight(true);
    this.view.entityLayer.add(ent.root);

    this.phase = 'jumpscare';
    this.phaseTimer = 0;
    this.breachAct = 1;
    this.breachStrobeAccum = 0;
    this.audio.playBreachSequence();
    this.audio.playTinnitus(2.6);
    this.view.triggerShake(1.55);
    this.view.triggerRedAlert(1.0);
    this.view.triggerInvertFlash(0.12);
    this.view.setPanicTilt(Math.random() < 0.5 ? 0.36 : -0.36);
    this.setCursedTabTitle(true);
    this.updateVhsClock('SIGNAL BREACH');
    if (!this.save.reduceScare) {
      this.dom.shatterOverlay.className = 'shatter-overlay is-active';
      this.triggerUncannyJumpscare('lunger', 'extreme', 420);
    }
    if (!this.save.reduceScare) {
      this.dom.breachFlash.classList.add('is-active');
    }
    this.updateCloseButtonUI();
  }

  private finishRun(ending: EndingType): void {
    this.phase = 'ending';
    this.resetFloorHorrorStates();
    this.audio.setMoving(false);
    this.view.setDescendVibration(0);
    this.view.setBlackout(false);
    this.dom.hudControls.classList.add('hidden');
    this.dom.hudMoodCard.classList.add('hidden');
    this.dom.btnRulesIngame.classList.add('hidden');
    this.dom.breachFlash.classList.remove('is-active');
    this.dom.subliminalFlash.classList.add('hidden');
    this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';

    const floorReached = this.floors[Math.min(this.floorIdx, this.floors.length - 1)]?.floor ?? 1;

    this.save.totalRuns++;
    let isNewBest = false;
    if (ending !== 'breached') {
      this.save.totalEscapes++;
      if (this.savedCount > this.save.bestSaved) {
        this.save.bestSaved = this.savedCount;
        isNewBest = true;
      }
      if (ending === 'perfect') this.save.perfectClears++;
      if (ending === 'mood_master' || ending === 'mood_chaos') this.save.moodClears++;
    }
    persistSave(this.save);

    const summary: RunSummary = {
      ending,
      mode: this.mode,
      seed: this.seed,
      floorReached: ending === 'breached' ? floorReached : 1,
      savedCount: this.savedCount,
      totalPotential: this.totalPotential,
      missedHumans: this.missedHumans,
      blockedThreats: this.blockedThreats,
      missedL2: this.missedL2,
      durationSec: Math.round(this.runElapsedSec),
      breachEntity: this.breachEntity,
      moodRuleId: this.moodRule?.id,
      moodScore: this.moodScore,
      moodNoteKey: this.moodRule?.labelKey,
      records: [...this.records],
      isNewBest,
    };

    this.lastSavedSummary = summary;
    this.renderEnding(summary);
    this.dom.screenEnding.classList.remove('hidden');

    if (ending === 'breached' && !this.save.reduceScare) {
      this.dom.shatterOverlay.className = 'shatter-overlay is-lingering';
      this.endingHauntTimeout = window.setTimeout(() => {
        if (this.phase !== 'ending') return;
        const titleEl = el('ending-title');
        const orig = titleEl.textContent;
        titleEl.textContent = this.lang === 'en' ? "DON'T LEAVE" : '別走，我記住你了';
        this.audio.playWhisperVoice(Math.random() < 0.5 ? -0.95 : 0.95);
        this.triggerUncannyJumpscare('eyes', 'flash', 145);
        window.setTimeout(() => {
          if (this.phase === 'ending' && orig) titleEl.textContent = orig;
        }, 520);
      }, 1750);
    }
  }

  private renderEnding(s: RunSummary): void {
    const tr = this.t();
    const card = this.dom.screenEnding.querySelector('.ending-card') as HTMLElement;
    card.classList.remove('is-perfect', 'is-breached');

    const badge = el('ending-badge');
    const title = el('ending-title');
    const sub = el('ending-sub');
    const entityBox = el('ending-entity-box');
    const tip = el('ending-tip');

    entityBox.classList.add('hidden');
    tip.classList.add('hidden');

    if (s.ending === 'perfect') {
      card.classList.add('is-perfect');
      badge.textContent = `1F · ${s.savedCount} / ${s.totalPotential}`;
      title.textContent = tr.endingPerfectTitle;
      sub.textContent = tr.endingPerfectSub;
    } else if (s.ending === 'escaped') {
      badge.textContent = `1F · ${s.savedCount} / ${s.totalPotential}`;
      title.textContent = tr.endingEscapedTitle;
      sub.textContent = tr.endingEscapedSub;
    } else if (s.ending === 'mood_master') {
      card.classList.add('is-perfect');
      badge.textContent = `1F · ${tr.moodBadge} ${s.moodScore ?? 0}`;
      title.textContent = tr.endingMoodMasterTitle;
      sub.textContent =
        s.moodNoteKey && tr.moodRules[s.moodNoteKey]
          ? tr.moodRules[s.moodNoteKey].verdictPass
          : tr.endingMoodMasterSub;
    } else if (s.ending === 'mood_chaos') {
      badge.textContent = `1F · ${tr.moodBadge} ${s.moodScore ?? 0}`;
      title.textContent = tr.endingMoodChaosTitle;
      sub.textContent =
        s.moodNoteKey && tr.moodRules[s.moodNoteKey]
          ? tr.moodRules[s.moodNoteKey].verdictChaos
          : tr.endingMoodChaosSub;
    } else {
      card.classList.add('is-breached');
      badge.textContent = `${s.floorReached}F · BREACH`;
      title.textContent = tr.endingBreachedTitle;
      sub.textContent = tr.endingBreachedSub;
      if (s.breachEntity) {
        const meta = tr.entities[s.breachEntity.variant];
        el('ending-entity-tag').textContent = `${s.floorReached}F · ${s.breachEntity.category.toUpperCase()}`;
        el('ending-entity-name').textContent = meta.name;
        el('ending-entity-desc').textContent = meta.desc;
        entityBox.classList.remove('hidden');
      }
    }

    const mins = String(Math.floor(s.durationSec / 60)).padStart(2, '0');
    const secs = String(s.durationSec % 60).padStart(2, '0');
    el('stat-v-floor').textContent = `${s.floorReached}F`;
    el('stat-v-saved').textContent = `${s.savedCount} / ${s.totalPotential}`;
    el('stat-v-blocked').textContent = String(s.blockedThreats);
    el('stat-v-time').textContent = `${mins}:${secs}`;
    el('stat-best-line').textContent = `${tr.statBest}: ${this.save.bestSaved} / ${s.totalPotential}`;
    el('new-best-pill').classList.toggle('hidden', !s.isNewBest);

    if (s.ending === 'escaped') {
      if (s.missedL2) {
        tip.textContent = tr.tipMissedL2;
        tip.classList.remove('hidden');
      } else if (this.missedChase) {
        tip.textContent = tr.tipMissedChase;
        tip.classList.remove('hidden');
      }
    } else if (s.ending === 'breached' && this.hitLockedEarly) {
      tip.textContent = tr.tipDoorEarly;
      tip.classList.remove('hidden');
    }
  }

  private async copyReport(): Promise<void> {
    if (!this.lastSavedSummary) return;
    const s = this.lastSavedSummary;
    const tr = this.t();
    const icons = s.records
      .map((r) => (r.outcome === 'saved' ? '🟢' : r.outcome === 'blocked' ? '🛡️' : r.outcome === 'missed' ? '⚪' : '·'))
      .join('');
    const text = `${tr.shareHeader}\n${s.floorReached}F | ${s.savedCount}/${s.totalPotential} | ${tr.statBlocked}: ${s.blockedThreats}\n${icons}\n${window.location.origin}/?seed=${s.seed}`;
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(tr.copied, 'saved', 1200);
    } catch {
      this.showToast(text.slice(0, 28) + '...', 'neutral', 1600);
    }
  }

  private async copySeedLink(): Promise<void> {
    const url = `${window.location.origin}/?seed=${encodeURIComponent(this.seed)}`;
    try {
      await navigator.clipboard.writeText(url);
      this.showToast(this.t().copied, 'saved', 1200);
    } catch {
      this.showToast(url, 'neutral', 1600);
    }
  }

  private tick(dt: number): void {
    const plan = this.floors[this.floorIdx];

    if (this.phase !== 'title' && this.phase !== 'ending') {
      this.vhsClockAccum += dt;
      if (this.vhsCorruptedTimer > 0) {
        this.vhsCorruptedTimer = Math.max(0, this.vhsCorruptedTimer - dt);
      }
      if (this.vhsClockAccum >= 0.5) {
        this.vhsClockAccum = 0;
        const corrupt =
          this.vhsCorruptedTimer > 0 || this.phase === 'stowaway'
            ? (this.lang === 'en' ? 'IT IS INSIDE' : '它在裡面')
            : undefined;
        this.updateVhsClock(corrupt);
      }
    }

    if (this.phase === 'title') {
      this.view.setDoorOpenProgress(0.36 + Math.sin(performance.now() * 0.0007) * 0.03);
      if (this.warningAccepted) this.titleHauntTimer += dt;
      if (this.warningAccepted && !this.titleHauntFired && this.titleHauntTimer >= 6.5 && !this.save.reduceScare) {
        this.titleHauntFired = true;
        this.view.triggerInvertFlash(0.065);
        this.triggerUncannyJumpscare('peeper', 'flash', 130);
        this.audio.playBinauralKnock(Math.random() < 0.5 ? -1 : 1);
      }
      return;
    }

    if (this.phase === 'descending') {
      this.runElapsedSec += dt;
      this.descendTimer -= dt;

      // ELEVATOR CABIN MALICIOUS HAUNTINGS (OVERLOAD invisible passenger OR REVERSE CLIMB ▲!)
      this.cabinHauntCooldown -= dt;
      if (this.cabinHauntCooldown <= 0 && plan && plan.floor <= 38 && plan.floor >= 4 && !this.fakeCrashArmed && this.stowawayTriggerTimer < 0) {
        this.cabinHauntCooldown = 13 + Math.random() * 12;
        if (Math.random() < 0.52) {
          // OVERLOAD HAUNT: Passenger counter ticks +1 BY ITSELF while doors are shut!
          this.audio.playOverloadBuzzer();
          this.vhsCorruptedTimer = 2.6;
          this.dom.passengerPanel.classList.add('is-overload');
          this.dom.hudRescuedNum.textContent = `${this.savedCount + 1}`;
          this.view.updateLedDisplay(plan.floor, true, this.lang === 'en' ? 'OVERLOAD' : '超載 +1');
          this.view.setBlackout(true);
          if (!this.save.reduceScare) {
            this.dom.reflectionOverlay.classList.add('is-visible');
          }
          window.setTimeout(() => {
            this.dom.passengerPanel.classList.remove('is-overload');
            this.dom.hudRescuedNum.textContent = String(this.savedCount);
            if (this.phase === 'descending') {
              this.view.setBlackout(false);
            }
          }, 820);
        } else {
          // REVERSE CLIMB HAUNT: Elevator jolts and climbs UPWARD ▲ while whispering!
          this.audio.playCableDrop();
          this.audio.playWhisperVoice(Math.random() < 0.5 ? -0.9 : 0.9);
          this.vhsCorruptedTimer = 2.4;
          const upFloor = Math.min(50, plan.floor + 2);
          this.dom.hudFloorArrow.textContent = '▲';
          this.dom.hudFloorNum.textContent = String(upFloor).padStart(2, '0');
          this.view.updateLedDisplay(upFloor, false, `▲ ${String(upFloor).padStart(2, '0')}F`);
          this.view.triggerShake(0.65);
          this.view.setEmergencyLight(true);
        }
      }

      // V8 DEEP PSYCHOLOGICAL CABIN HAUNTS (Mirror Behind You / Emergency Intercom / Bottom-Crack Peeper)!
      this.v8HauntCooldown -= dt;
      if (this.v8HauntCooldown <= 0 && plan && plan.floor <= 44 && plan.floor >= 3 && !this.fakeCrashArmed && this.stowawayTriggerTimer < 0 && this.descendTimer > 1.1) {
        this.v8HauntCooldown = 10 + Math.random() * 9;
        const roll = Math.random();
        if (roll < 0.36) {
          this.triggerMirrorBehindHaunt();
        } else if (roll < 0.7) {
          this.triggerIntercomHaunt();
        } else {
          this.triggerBottomPeeper(620);
        }
      }

      // BINAURAL REAL-LIFE KNOCKING BEHIND YOUR HEAD during dark descents!
      this.binauralKnockCooldown -= dt;
      if (this.binauralKnockCooldown <= 0 && plan && plan.floor <= 42 && !this.fakeCrashArmed) {
        this.binauralKnockCooldown = 14 + Math.random() * 14;
        this.audio.playBinauralKnock(Math.random() < 0.5 ? -1 : 1);
        if (plan.floor <= 32 && !this.save.reduceScare) {
          this.dom.reflectionOverlay.classList.add('is-visible');
        }
      }

      // FAKE 1998 VHS "NO SIGNAL" CRASH -> DEAD SILENCE -> UNCANNY EXPLOSION!
      if (this.fakeCrashArmed && this.fakeCrashTimer > 0) {
        this.fakeCrashTimer -= dt;
        if (this.fakeCrashTimer <= 0) {
          this.fakeCrashArmed = false;
          this.audio.setMoving(false);
          this.audio.setDeadSilence(true);
          this.audio.playSignalLost();
          this.dom.fakeCrashOverlay.classList.remove('hidden');
          this.setCursedTabTitle(true);
          window.setTimeout(() => {
            if (this.phase !== 'descending') {
              this.dom.fakeCrashOverlay.classList.add('hidden');
    this.dom.breachBlackout.classList.add('hidden');
    this.dom.passengerPanel.classList.remove('is-overload');
    this.dom.copDummyOpen?.classList.remove('is-phantom-press');
              return;
            }
            this.dom.fakeCrashOverlay.classList.add('hidden');
    this.dom.breachBlackout.classList.add('hidden');
    this.dom.passengerPanel.classList.remove('is-overload');
    this.dom.copDummyOpen?.classList.remove('is-phantom-press');
            this.audio.setDeadSilence(false);
            this.audio.setMoving(true);
            this.audio.playDoubleJumpscare();
            this.view.triggerShake(1.25);
            this.view.triggerRedAlert(0.95);
            this.view.triggerInvertFlash(0.095);
            this.triggerUncannyJumpscare(Math.random() < 0.55 ? 'woman' : 'scream', 'violent', 320);
            window.setTimeout(() => {
              if (this.phase === 'descending') {
                this.triggerUncannyJumpscare('peeper', 'flash', 220);
              }
            }, 340);
          }, 1250);
        }
      }

      // STOWAWAY BETRAYAL! The "human" you just saved reveals itself INSIDE the closed cabin!
      if (this.stowawayTriggerTimer > 0) {
        this.stowawayTriggerTimer -= dt;
        if (this.stowawayTriggerTimer <= 0) {
          this.stowawayTriggerTimer = -1;
          this.savedCount = Math.max(0, this.savedCount - 1);
          this.dom.hudRescuedNum.textContent = String(this.savedCount);
          this.phase = 'stowaway';
          this.stowawayEjectRemaining = 4;
          this.stowawayTimeLeft = 2.25;
          this.audio.setMoving(false);
          this.audio.playStowawayBetrayal();
          this.audio.playShepardTension(2.1);
          this.setCursedTabTitle(true);
          this.view.setDescendVibration(0.35);
          this.view.setEmergencyLight(true);
          this.view.setStowawayVisible(true, 0);
          this.view.triggerShake(1.1);
          this.view.triggerRedAlert(0.95);
          this.view.triggerInvertFlash(0.09);
          this.triggerUncannyJumpscare('smile', 'flash', 165);
          this.showHorrorAlert(this.t().alertStowaway, 'danger');
          this.showToast(this.t().toastNotHuman, 'blocked', 1400);
          this.updateCloseButtonUI();
          return;
        }
      }

      // Delayed post-close phantom door slam pounding from outside while moving!
      if (this.phantomSlamTimer > 0) {
        this.phantomSlamTimer -= dt;
        if (this.phantomSlamTimer <= 0) {
          this.audio.playDoorBang(3);
          this.view.triggerDoorImpact(1.1, true);
          this.phantomSlamTimer = -1;
        }
      }

      // MID-SHAFT HAUNTING EVENTS BETWEEN FLOORS!
      if (plan?.shaftEventBefore && plan.shaftEventBefore !== 'none' && !this.shaftEventFired && this.descendTimer < 1.95) {
        this.shaftEventFired = true;
        const glitches = this.t().shaftLedGlitches;
        if (plan.shaftEventBefore === 'cable_drop') {
          this.view.setEmergencyLight(true);
          this.view.setPanicTilt(0.06);
          this.view.triggerShake(0.95);
          this.view.triggerRedAlert(0.55);
          this.audio.playCableDrop();
          this.view.updateLedDisplay(plan.floor, true, glitches[glitches.length - 1]);
        } else if (plan.shaftEventBefore === 'roof_scratch') {
          this.view.setEmergencyLight(true);
          this.audio.playCabinScratch(-0.92);
          this.shaftScratch2Timer = 0.42;
          this.view.triggerShake(0.28);
          this.view.updateLedDisplay(plan.floor, true, glitches[4] ?? '444F');
        } else if (plan.shaftEventBefore === 'subliminal_glitch') {
          this.audio.playSubliminalSnap();
          this.audio.playUncannyJumpscare('micro');
          this.view.triggerInvertFlash(0.085);
          this.triggerUncannyJumpscare('smile', 'flash', 150);
          this.triggerSubliminalFlash(undefined, 110);
          this.view.updateLedDisplay(plan.floor, true, glitches[3] ?? '死 F');
        } else if (plan.shaftEventBefore === 'ceiling_peek') {
          this.view.setEmergencyLight(true);
          this.view.triggerCeilingPeek(this.sprites.ceilingFace, 0.56);
          this.audio.playUncannyJumpscare('micro');
          this.audio.playWhisperVoice(Math.random() < 0.5 ? -0.9 : 0.9);
          this.view.triggerShake(0.75);
          this.view.triggerInvertFlash(0.075);
          this.triggerUncannyJumpscare('ceiling', 'flash', 175);
          this.view.updateLedDisplay(plan.floor, true, glitches[2] ?? '頭上');
        }
      }

      if (this.shaftScratch2Timer > 0) {
        this.shaftScratch2Timer -= dt;
        if (this.shaftScratch2Timer <= 0) {
          this.shaftScratch2Timer = -1;
          this.audio.playCabinScratch(0.92);
          this.view.triggerDoorImpact(0.6, false);
        }
      }

      if (this.descendTimer <= 0) {
        if (!plan) {
          this.finishRun('escaped');
          return;
        }
        this.audio.playFloorTick();
        const anomalies = this.t().shaftLedGlitches;
        if (plan.floor > 2 && plan.floor < 44 && !plan.isFakeLobby && Math.random() < 0.16) {
          this.view.updateLedDisplay(plan.floor, true, anomalies[Math.floor(Math.random() * anomalies.length)]);
          this.audio.playBlackoutSnap(false);
        } else {
          this.updateFloorUI(plan.floor, true);
        }
        if (plan.stop || plan.floor === 1) {
          this.arriveAtCurrentFloor();
        } else {
          this.view.setZone(plan.zone);
          this.floorIdx++;
          this.descendTimer = FLOOR_STEP_DURATION;
        }
      }
      return;
    }

    if (this.phase === 'opening') {
      this.runElapsedSec += dt;
      this.phaseTimer += dt;
      const isRealLobby = plan?.floor === 1;
      const dur = isRealLobby || plan?.isFakeLobby ? 1.05 : DOOR_OPEN_DURATION;
      this.doorProgress = Math.min(1, this.phaseTimer / dur);
      this.view.setDoorOpenProgress(this.doorProgress);

      // 0-FRAME STARTUP TERROR! Fires the exact instant steel doors crack open!
      if (!this.frameZeroFired && this.doorProgress > 0.08 && !isRealLobby && !plan?.isFakeLobby) {
        this.frameZeroFired = true;
        const fzEnt = this.spawned.find((e) => e.spec.isFrameZero);
        if (fzEnt) {
          this.audio.playFrameZeroSting();
          this.view.triggerShake(fzEnt.spec.variant === 'door_peeker' ? 0.85 : 0.45);
          this.view.triggerRedAlert(fzEnt.spec.variant === 'door_peeker' ? 0.65 : 0.3);
          if (fzEnt.spec.variant === 'door_peeker') {
            this.view.triggerInvertFlash(0.085);
            this.triggerUncannyJumpscare('peeper', 'flash', 210);
          }
        }
      }

      // Animate 0-frame door-peeker or acoustic listener visible inside the gap WHILE doors slide open!
      for (const ent of this.spawned) {
        if (ent.spec.variant === 'door_peeker' || ent.spec.isListener) {
          ent.elapsed += dt;
          animateEntity(ent, dt);
        }
      }

      if (this.doorProgress >= 1) {
        if (isRealLobby) {
          this.phaseTimer = 0;
          if (this.mode === 'mood') {
            this.finishRun(this.moodMimicsBoarded > 0 ? 'mood_chaos' : 'mood_master');
          } else {
            this.finishRun(this.savedCount >= this.totalPotential ? 'perfect' : 'escaped');
          }
          return;
        }
        this.phase = 'active';
        this.stopElapsed = 0;
        if (plan?.isListenFloor) {
          this.showHorrorAlert(this.t().alertListenHold, 'listen');
        } else {
          this.audio.playLatchUnlock();
          if (plan?.type === 'blood_fog_rush') {
            this.showHorrorAlert(this.t().alertBloodFog, 'danger');
          } else if (plan?.type === 'ceiling_crawler') {
            this.showHorrorAlert(this.t().alertCeiling, 'danger');
          }
        }
        this.updateCloseButtonUI();
      }
      return;
    }

    if (this.phase === 'active') {
      this.runElapsedSec += dt;
      this.stopElapsed += dt;
      this.heartbeatCooldown = Math.max(0, this.heartbeatCooldown - dt);

      // 1) FAKE 1F LOBBY SHATTER! Warm sunlit lobby violently tears into crimson hell!
      if (plan?.isFakeLobby && !this.fakeLobbyBroken && this.stopElapsed >= (plan.fakeLobbyBreakAt ?? 0.85)) {
        this.fakeLobbyBroken = true;
        this.view.setZone(3);
        this.view.setEmergencyLight(true);
        this.view.triggerShake(1.0);
        this.view.triggerRedAlert(0.95);
        this.view.triggerInvertFlash(0.11);
        this.audio.playFakeLobbyShatter();
        this.audio.playTinnitus(1.4);
        this.triggerUncannyJumpscare('scream', 'flash', 210);
        this.triggerSubliminalFlash(this.t().alertFakeLobby, 160);
        this.updateFloorUI(plan.floor, false);
        this.view.updateLedDisplay(plan.floor, false, this.t().shaftLedGlitches[3] ?? '死 F');
        this.showHorrorAlert(this.t().alertFakeLobby, 'danger');
        for (const ent of this.spawned) {
          ent.root.visible = true;
          applyEntityZoneTint(ent, 3);
        }
      }

      // 2) SILENT AMBUSH REVEAL (after suffocating silence!)
      if (plan?.type === 'silent_ambush' && !this.silentAmbushFired && this.stopElapsed >= (plan.silentDelay ?? 1.45)) {
        this.silentAmbushFired = true;
        this.audio.setDeadSilence(false);
        if (plan.silentOutcome === 'peeker_flash') {
          this.view.setBlackout(true);
          this.blackoutTimer = 0.14;
          this.audio.playBlackoutSnap(false);
          for (const ent of this.spawned) {
            ent.root.visible = true;
          }
        }
      }

      // 3) WEEPING-ANGEL STROBE STALKER (dead-still when lit, teleports +2.45m closer every dark blink!)
      if (plan?.isStrobeFloor) {
        this.strobePhaseTimer -= dt;
        if (this.strobePhaseTimer <= 0) {
          this.strobeDark = !this.strobeDark;
          if (this.strobeDark) {
            this.strobePhaseTimer = 0.22;
            this.view.setBlackout(true);
            this.audio.playBlackoutSnap(false);
            this.audio.playStrobeShift();
            for (const ent of this.spawned) {
              if (!ent.hasBreached && ent.spec.isStrobeStalker) {
                ent.root.position.z += 2.45;
                snapStrobePose(ent);
              }
            }
          } else {
            this.strobePhaseTimer = 0.66;
            this.view.setBlackout(false);
            this.audio.playBlackoutSnap(true);
            this.view.triggerShake(0.32);
          }
        }
      }

      // 4) ACOUSTIC LISTENER COUNTDOWN (hold nerve until it drifts away!)
      if (plan?.isListenFloor && !this.listenProvoked) {
        if (this.listenRemaining > 0) {
          this.listenRemaining -= dt;
          this.listenBreathCooldown -= dt;
          if (this.listenBreathCooldown <= 0) {
            this.audio.playListenBreath((Math.random() - 0.5) * 0.7);
            this.listenBreathCooldown = 0.95;
          }
          if (this.listenRemaining <= 0) {
            this.listenRemaining = 0;
            this.listenCleared = true;
            this.audio.setDeadSilence(false);
            this.audio.playLatchUnlock();
            this.showHorrorAlert(this.t().alertListenSafe, 'safe');
            this.updateCloseButtonUI();
          }
        } else if (this.listenCleared) {
          for (const ent of this.spawned) {
            if (ent.spec.isListener) {
              ent.root.position.z -= dt * 4.2;
              if (ent.root.position.z < -12) {
                ent.root.visible = false;
              }
            }
          }
        }
      }

      // 5) BLACKOUT RUSH / BLACKOUT SWAP! Lights snap dead, entity teleports +2.9m closer & reveals!
      if (plan?.hasBlackout && !this.blackoutDone && this.stopElapsed >= (plan.blackoutAt ?? 0.72)) {
        this.blackoutDone = true;
        this.blackoutTimer = 0.28;
        this.view.setBlackout(true);
        this.audio.playBlackoutSnap(false);
        this.audio.playStrobeShift();
        for (const ent of this.spawned) {
          if (ent.spec.category !== 'human' && !ent.hasBreached && ent.root.position.z < -2.6) {
            ent.root.position.z = Math.min(-2.0, ent.root.position.z + 2.95);
            if (ent.spec.category === 'mimic' && !ent.revealApplied) {
              applyMimicReveal(ent, this.sprites);
            }
          }
        }
      }
      if (this.blackoutTimer > 0) {
        this.blackoutTimer -= dt;
        if (this.blackoutTimer <= 0) {
          this.view.setBlackout(false);
          this.audio.playBlackoutSnap(true);
          this.audio.playUncannyJumpscare('micro');
          this.view.triggerShake(0.58);
          this.triggerUncannyJumpscare(Math.random() < 0.5 ? 'woman' : 'smile', 'flash', 145);
          if (plan?.type === 'silent_ambush' && plan.silentOutcome === 'peeker_flash') {
            this.audio.playFrameZeroSting();
            this.view.triggerInvertFlash(0.08);
            this.view.triggerRedAlert(0.75);
          }
        }
      }

      let nearestThreatZ = -99;

      for (const ent of this.spawned) {
        if (!ent.active || ent.hasCountedSaved || ent.hasBreached) continue;
        if (plan?.isFakeLobby && !this.fakeLobbyBroken) continue;
        if (plan?.type === 'silent_ambush' && plan.silentOutcome === 'peeker_flash' && !this.silentAmbushFired) continue;

        ent.elapsed += dt;
        const s = ent.spec;

        if (ent.elapsed < s.appearDelay) continue;

        // Special interactive origin animations (with explicit exited/landed flags so monsters can NEVER get stuck!)
        if (s.origin === 'door_l2') {
          if (!ent.doorL2Triggered) {
            ent.doorL2Triggered = true;
            if (s.isCursedL2) {
              this.audio.playCursedDoorL2Creak();
              this.view.triggerShake(0.22);
            } else {
              this.audio.playDoorL2Click();
            }
            ent.root.visible = true;
          }
          this.doorL2Open = Math.min(1, this.doorL2Open + dt * (s.isCursedL2 ? 3.8 : 2.2));
          if (!ent.doorL2Exited) {
            ent.root.position.x = Math.min(0, ent.root.position.x + dt * (s.isCursedL2 ? 2.6 : 1.9));
            ent.root.rotation.y = 0;
            if (ent.root.position.x >= -0.04) {
              ent.root.position.x = 0;
              ent.activeLaneX = 0;
              ent.doorL2Exited = true;
            } else {
              animateEntity(ent, dt);
              continue;
            }
          }
          ent.root.rotation.y = 0;
        } else if (s.origin === 'door_r2') {
          if (!ent.doorR2Triggered) {
            ent.doorR2Triggered = true;
            this.audio.playAmbushSlam();
            this.view.triggerShake(0.55);
            this.view.triggerRedAlert(0.55);
            ent.root.visible = true;
          }
          this.doorR2Open = Math.min(1, this.doorR2Open + dt * 5.2);
          if (!ent.doorR2Exited) {
            ent.root.position.x = Math.max(0, ent.root.position.x - dt * 3.0);
            ent.root.rotation.y = 0;
            if (ent.root.position.x <= 0.04) {
              ent.root.position.x = 0;
              ent.activeLaneX = 0;
              ent.doorR2Exited = true;
            } else {
              animateEntity(ent, dt);
              continue;
            }
          }
          ent.root.rotation.y = 0;
        } else if (s.origin === 'ceiling') {
          if (!ent.hatchTriggered) {
            ent.hatchTriggered = true;
            this.audio.playAmbushSlam();
            this.view.triggerShake(0.58);
            ent.root.visible = true;
            if (plan?.type === 'silent_ambush') {
              ent.root.position.z = s.startZ;
              this.view.triggerInvertFlash(0.065);
            }
          }
          this.hatchOpen = Math.min(1, this.hatchOpen + dt * 6.0);
          if (!ent.hatchLanded) {
            ent.root.position.y = Math.max(0, ent.root.position.y - dt * 8.8);
            if (ent.root.position.y <= 0.02) {
              ent.root.position.y = 0;
              ent.hatchLanded = true;
            } else {
              continue;
            }
          }
        }

        // Deceptive actor brief horror freeze right before explosive lunge!
        if (ent.revealFreezeTimer > 0) {
          ent.revealFreezeTimer -= dt;
          animateEntity(ent, dt);
          continue;
        }

        const effectiveSpeed =
          s.isListener && !ent.listenerTriggered
            ? 0
            : s.isStrobeStalker
              ? 0
              : s.category === 'mimic' && ent.revealApplied && s.lungeSpeed
                ? s.lungeSpeed
                : s.variant === 'door_peeker' && ent.elapsed > 1.45
                  ? 2.25
                  : s.speed;

        ent.root.position.z += effectiveSpeed * dt;
        animateEntity(ent, dt);

        if (
          !s.silentSteps &&
          s.variant !== 'red_floater' &&
          s.variant !== 'bell_wraith' &&
          s.variant !== 'door_peeker'
        ) {
          const stepRate =
            s.running || (s.category === 'mimic' && ent.revealApplied)
              ? 0.24
              : s.variant === 'elderly' || s.variant === 'fake_elderly'
                ? 0.56
                : 0.4;
          ent.footstepAccum += dt;
          if (ent.footstepAccum >= stepRate) {
            ent.footstepAccum = 0;
            const distRatio = Math.max(0, Math.min(1, -ent.root.position.z / 15));
            const pan = Math.max(-0.8, Math.min(0.8, ent.root.position.x * 0.6));
            if (s.upsideDown) {
              this.audio.playCeilingCrawl(distRatio, pan);
            } else {
              this.audio.playFootstep(distRatio, s.category === 'monster', pan);
            }
          }
        }

        // Mimic live reveal
        if (s.category === 'mimic' && !ent.revealApplied && ent.root.position.z >= ent.revealBaseZ) {
          applyMimicReveal(ent, this.sprites);
          this.audio.playMimicReveal();
          this.view.triggerShake(s.isActor ? 0.32 : 0.18);
          this.discover(s.variant);
        }

        if (s.category !== 'human' && !(s.isListener && this.listenCleared)) {
          nearestThreatZ = Math.max(nearestThreatZ, ent.root.position.z);
        }

        if (s.category === 'human' && ent.root.position.z >= BOARD_Z) {
          ent.hasCountedSaved = true;
          ent.root.visible = false;
          this.savedCount++;
          if (s.isStowaway) {
            this.pendingStowawayVariant = plan?.stowawayVariant ?? 'wide_grin';
          }
          this.dom.hudRescuedNum.textContent = String(this.savedCount);
          this.dom.passengerPanel.classList.remove('is-pulse');
          void this.dom.passengerPanel.offsetWidth;
          this.dom.passengerPanel.classList.add('is-pulse');
          this.audio.playSavedConfirm();
          this.discover(s.variant);

          if (this.mode === 'mood' && this.moodRule) {
            const bonus =
              (this.moodRule.id === 'suit_only' && isSuitPassenger(s)) ||
              (this.moodRule.id === 'allow_blue' && isBlueToneHuman(s)) ||
              (this.moodRule.id === 'reject_runners' && !s.running);
            if (bonus) {
              this.moodScore++;
              this.dom.hudMoodScore.textContent = String(this.moodScore);
              this.showToast(this.t().toastMoodBonus, 'saved', 1050);
            } else {
              this.showToast(this.t().toastSaved, 'saved', 950);
            }
          } else {
            this.showToast(this.t().toastSaved, 'saved', 950);
          }
        } else if (s.category !== 'human' && ent.root.position.z >= BREACH_Z) {
          if (this.isMoodAllowedEntity(s)) {
            ent.hasBreached = true;
            ent.root.visible = false;
            this.moodMimicsBoarded++;
            this.moodScore += 2;
            this.dom.hudMoodScore.textContent = String(this.moodScore);
            this.audio.playSavedConfirm();
            this.showToast(this.t().toastMoodBonus, 'blocked', 1300);
          } else {
            this.triggerBreach(ent);
            return;
          }
        }
      }

      // Claustrophobic Dutch-angle panic tilt when threat gets dangerously close!
      if (nearestThreatZ > -4.2) {
        const closeness = Math.min(1, (nearestThreatZ + 4.2) / 4.0);
        this.view.setPanicTilt(closeness * 0.055 * (Math.sin(this.stopElapsed * 2.5) > 0 ? 1 : -1));
      } else {
        this.view.setPanicTilt(0);
      }

      // PHANTOM SELF-PRESSING OPEN BUTTON (as if an invisible hand inside is trying to open the door!)
      if (nearestThreatZ > -5.5 && plan && plan.floor <= 34) {
        this.phantomOpenTimer -= dt;
        if (this.phantomOpenTimer <= 0) {
          this.phantomOpenTimer = 2.8 + Math.random() * 2.5;
          this.audio.playSelfPressBeep();
          this.dom.copDummyOpen?.classList.add('is-phantom-press');
          window.setTimeout(() => {
            this.dom.copDummyOpen?.classList.remove('is-phantom-press');
          }, 950);
        }
      }

      if (nearestThreatZ > -6.5 && this.heartbeatCooldown <= 0) {
        this.audio.playHeartbeat();
        this.pulseHeartbeatVignette();
        this.heartbeatCooldown = Math.max(0.4, 0.92 - (nearestThreatZ + 6.5) * 0.08);
      }

      this.view.setInteractiveDoors(this.doorL2Open, this.doorR2Open, this.hatchOpen);
      return;
    }

    if (this.phase === 'closing') {
      this.runElapsedSec += dt;
      if (!this.isDoorJammed) {
        this.closingElapsed += dt;
      }

      // DOOR JAM MECHANIC! Stalls halfway at doorProgress <= 0.52 and forces rapid mashing!
      if (!this.isDoorJammed && this.jamRemaining > 0 && this.doorProgress <= 0.54) {
        this.isDoorJammed = true;
        this.doorProgress = 0.54;
        this.audio.playDoorJam();
        this.audio.playShepardTension(1.8);
        this.view.setDoorClaws(true);
        this.view.setEmergencyLight(true);
        this.view.triggerShake(0.68);
        this.view.triggerRedAlert(0.52);
        this.view.setPanicTilt(0.06);
        this.showHorrorAlert(this.t().alertJam, 'danger');
        this.updateCloseButtonUI();
      }

      if (this.isDoorJammed) {
        // Monster claws slightly pry the jammed door back open while player mashes!
        this.doorProgress = Math.min(0.62, this.doorProgress + dt * 0.08);
        this.view.setDoorOpenProgress(this.doorProgress);
      } else {
        this.phaseTimer += dt;
        this.doorProgress = Math.max(0, 1 - this.phaseTimer / DOOR_CLOSE_DURATION);
        this.view.setDoorOpenProgress(this.doorProgress);

        // SENSOR REBOUND MECHANIC! Just as the door hits 80% shut, obstruction sensor BEEPS and snaps it open!
        if (plan?.hasRebound && !this.reboundDone && this.doorProgress <= 0.22) {
          this.reboundDone = true;
          this.audio.playSensorBeep();
          this.audio.playDoorSlide(true);
          this.view.setDoorClaws(true);
          this.triggerUncannyJumpscare('scream', 'flash', 145);
          this.audio.playFrameZeroSting();
          this.view.triggerShake(0.75);
          this.view.triggerRedAlert(0.72);
          this.view.triggerInvertFlash(0.075);
          this.showHorrorAlert(this.t().alertRebound, 'danger');
          this.doorProgress = 0.88;
          this.view.setDoorOpenProgress(0.88);
          this.phase = 'active';
          for (const ent of this.spawned) {
            if (ent.spec.category !== 'human' && !ent.hasBreached) {
              ent.root.position.z = Math.min(-3.4, ent.root.position.z + 1.8);
              ent.spec.speed = Math.max(ent.spec.speed, 2.75);
            }
          }
          this.updateCloseButtonUI();
          return;
        }
      }

      // Entities still keep creeping while closing — thrilling last-split-second!
      for (const ent of this.spawned) {
        if (!ent.active || ent.hasCountedSaved || ent.hasBreached) continue;
        ent.elapsed += dt;
        if (ent.elapsed < ent.spec.appearDelay) continue;
        const creepMult = this.isDoorJammed ? 0.85 : 0.92;
        const spd = ent.spec.isStrobeStalker ? 0 : ent.spec.speed;
        ent.root.position.z += spd * dt * creepMult;
        animateEntity(ent, dt);
        if (ent.spec.category === 'human' && ent.root.position.z >= BOARD_Z && this.doorProgress > 0.25) {
          ent.hasCountedSaved = true;
          ent.root.visible = false;
          this.savedCount++;
          this.dom.hudRescuedNum.textContent = String(this.savedCount);
          this.audio.playSavedConfirm();
          this.discover(ent.spec.variant);
        } else if (ent.spec.category !== 'human' && ent.root.position.z >= BREACH_Z) {
          // 0.6s CLOSE INVINCIBILITY FRAMES: once closing has run >= 0.60s (and not jammed), monster CANNOT enter!
          if (!this.isDoorJammed && this.closingElapsed >= CLOSE_INVINCIBLE_AFTER) {
            ent.root.position.z = -0.35;
            if (!this.lastFrameFakeoutFired) {
              this.lastFrameFakeoutFired = true;
              this.audio.playDoorBang(2);
              this.view.triggerDoorImpact(1.1, true);
            }
          } else if (this.doorProgress > 0.24 && !this.isMoodAllowedEntity(ent.spec)) {
            this.triggerBreach(ent);
            return;
          }
        }
      }

      // DOOR-CLOSE LAST-FRAME FAKEOUT JUMPSCARE (關門瞬間貼臉殺)!
      if (
        !this.isDoorJammed &&
        !this.lastFrameFakeoutFired &&
        this.doorProgress <= 0.16 &&
        this.doorProgress > 0.02 &&
        plan &&
        plan.floor <= 38 &&
        !plan.isFakeLobby
      ) {
        const hasThreat = this.spawned.some((e) => e.spec.category !== 'human' && !e.hasBreached);
        if (hasThreat && Math.random() < 0.28) {
          this.lastFrameFakeoutFired = true;
          this.audio.playUncannyJumpscare('fakeout');
          this.view.setDoorClaws(true);
          this.view.triggerDoorImpact(1.2, true);
          this.view.triggerInvertFlash(0.07);
          this.triggerUncannyJumpscare((['peeper', 'woman', 'scream', 'stowaway'] as const)[Math.floor(Math.random() * 4)], 'flash', 215);
        }
      }

      if (!this.isDoorJammed && this.doorProgress <= 0) {
        this.evaluateFloorClose();
      }
      return;
    }

    if (this.phase === 'post_close_stall') {
      this.runElapsedSec += dt;
      if (!this.seamPryActive) {
        this.stallTimer -= dt;
        // Suffocating 2-second silence while elevator refuses to move...
        this.heartbeatCooldown = Math.max(0, this.heartbeatCooldown - dt);
        if (this.heartbeatCooldown <= 0) {
          this.audio.playHeartbeat();
          this.heartbeatCooldown = 0.85;
        }
        if (this.stallTimer <= 0) {
          // SUDDENLY pale fingers slide into the sealed door seam & start prying the steel doors open!
          this.seamPryActive = true;
          this.seamPryCreakCooldown = 0.55;
          this.doorProgress = 0.07;
          this.view.setDoorOpenProgress(this.doorProgress);
          this.view.setDoorClaws(true);
          this.view.setEmergencyLight(true);
          this.view.triggerDoorImpact(1.25, true);
          this.view.triggerShake(0.95);
          this.view.triggerRedAlert(0.85);
          this.view.triggerInvertFlash(0.085);
          this.audio.setDeadSilence(false);
          this.audio.playDoorPryCreak();
          this.audio.playShepardTension(2.6);
          this.triggerBottomPeeper(520);
          this.setCursedTabTitle(true);
          this.updateVhsClock('DOOR PRYING');
          this.showHorrorAlert(this.t().alertSeamPry, 'danger');
          this.updateCloseButtonUI();
        }
      } else {
        // Monster continuously pries the steel doors open unless player frantically mashes Close!
        this.doorProgress = Math.min(0.62, this.doorProgress + dt * 0.195);
        this.view.setDoorOpenProgress(this.doorProgress);
        this.view.setPanicTilt((Math.sin(this.runElapsedSec * 20) > 0 ? 1 : -1) * (0.04 + this.doorProgress * 0.12));

        this.seamPryCreakCooldown -= dt;
        if (this.seamPryCreakCooldown <= 0) {
          this.seamPryCreakCooldown = 0.62;
          this.audio.playDoorBang(1);
          this.view.triggerDoorImpact(0.75, false);
        }

        if (this.doorProgress >= 0.56) {
          // Failed to mash fast enough — doors ripped wide open into full breach!
          this.seamPryActive = false;
          this.view.setDoorClaws(false);
          this.showHorrorAlert(null);
          const prySpec: ActiveEntitySpec = {
            id: 'seam_pry_breach',
            category: this.seamPryThreatCategory,
            variant: this.seamPryThreatVariant,
            startZ: 0.9,
            speed: 0,
            appearDelay: 0,
            origin: 'corridor',
            running: false,
            revealZ: 0,
            laneX: 0,
          };
          const se = spawnEntity(prySpec, this.sprites);
          this.triggerBreach(se);
          return;
        }
      }
      return;
    }

    if (this.phase === 'stowaway') {
      this.runElapsedSec += dt;
      this.stowawayTimeLeft -= dt;
      const urgency = 1 - Math.max(0, this.stowawayTimeLeft / 2.25);
      this.view.setStowawayVisible(true, urgency);
      this.view.setPanicTilt((Math.sin(this.runElapsedSec * 18) > 0 ? 1 : -1) * (0.06 + urgency * 0.07));
      this.heartbeatCooldown = Math.max(0, this.heartbeatCooldown - dt);
      if (this.heartbeatCooldown <= 0) {
        this.audio.playHeartbeat();
        this.pulseHeartbeatVignette();
        this.heartbeatCooldown = 0.34;
      }
      if (this.stowawayTimeLeft <= 0) {
        const variant: MimicVariant = this.pendingStowawayVariant ?? 'wide_grin';
        this.pendingStowawayVariant = undefined;
        this.view.setStowawayVisible(false, 0);
        const dummySpec: ActiveEntitySpec = {
          id: 'stowaway_breach',
          category: 'mimic',
          variant,
          startZ: 0.9,
          speed: 0,
          appearDelay: 0,
          origin: 'corridor',
          running: false,
          revealZ: 0,
          laneX: 0,
        };
        const se = spawnEntity(dummySpec, this.sprites);
        this.triggerBreach(se);
      }
      return;
    }

    if (this.phase === 'jumpscare') {
      this.phaseTimer += dt;
      const p = Math.min(1, this.phaseTimer / 0.42);
      const easeOut = 1 - Math.pow(1 - p, 3);
      this.view.setJumpscareZoom(this.save.reduceScare ? easeOut * 0.22 : easeOut * 1.25);

      // Act 2 (0.42s - 0.78s): TOTAL PITCH-BLACK VACUUM SILENCE (false-end trap!)
      if (this.breachAct === 1 && this.phaseTimer >= 0.42) {
        this.breachAct = 2;
        this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';
        if (!this.save.reduceScare) {
          this.dom.breachBlackout.classList.remove('hidden');
        }
      }

      // Act 3 (0.78s - 1.78s): POINT-BLANK MACRO EYES + 14FPS UNCANNY FACE STROBE BARRAGE!
      if (this.breachAct === 2 && this.phaseTimer >= 0.78) {
        this.breachAct = 3;
        this.dom.breachBlackout.classList.add('hidden');
        this.view.triggerInvertFlash(0.11);
        this.view.triggerShake(1.6);
        this.view.setPanicTilt(Math.random() < 0.5 ? -0.32 : 0.32);
        this.triggerUncannyJumpscare('eyes', 'extreme', 1050);
      }

      if (this.breachAct === 3 && !this.save.reduceScare) {
        this.breachStrobeAccum += dt;
        if (this.breachStrobeAccum >= 0.078) {
          this.breachStrobeAccum = 0;
          const strobePool = ['eyes', 'woman', 'lunger', 'peeper', 'scream', 'child_doll', 'crawl_crack'] as const;
          const pick = strobePool[Math.floor(Math.random() * strobePool.length)];
          this.triggerUncannyJumpscare(pick, 'extreme', 140);
          if (Math.random() < 0.45) {
            this.view.triggerInvertFlash(0.045);
          }
        }
      }

      // Violently thrash the 3D breaching entity right into the camera lens!
      if (this.breachSpawned && !this.save.reduceScare) {
        const ent = this.breachSpawned;
        ent.root.position.z = 0.96 + easeOut * 0.45;
        ent.spritePivot.rotation.z = (Math.random() - 0.5) * 0.42;
        ent.spritePivot.position.x = (Math.random() - 0.5) * 0.16;
        ent.spritePivot.position.y = (Math.random() - 0.5) * 0.14;
      }

      if (this.phaseTimer >= 1.82) {
        this.dom.breachBlackout.classList.add('hidden');
        this.dom.jumpscareOverlay.className = 'jumpscare-overlay hidden';
        this.finishRun('breached');
      }
    }
  }

  private readonly loop = (now: number): void => {
    if (this.isPageHidden) return;
    // Frame-pace to ~48fps max so 120Hz phones/tablets cut GPU power & heat by >55% while staying silky smooth!
    if (this.lastRenderTime > 0 && now - this.lastRenderTime < 20.4) {
      this.rafId = requestAnimationFrame(this.loop);
      return;
    }
    this.lastRenderTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.tick(dt);
    this.view.update(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.view.dispose();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new HumanElevatorApp();
});
