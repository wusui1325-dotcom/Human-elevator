import type {
  ActiveEntitySpec,
  CorridorAnomaly,
  FloorEventType,
  FloorPlan,
  GameMode,
  HumanVariant,
  MimicVariant,
  MoodRule,
  MonsterVariant,
  ShaftEventType,
  SilentAmbushOutcome,
} from './types';
import { SeededRNG } from './rng';

const HUMAN_POOL: HumanVariant[] = [
  'salaryman',
  'office_lady',
  'student',
  'courier',
  'nurse',
  'hoodie',
  'guard',
  'worker',
  'jogger',
  'doctor',
  'raincoat',
  'chef',
  'mother',
  'priest',
  'firefighter',
  'bride',
];

const MIMIC_POOL: MimicVariant[] = [
  'spiral_face',
  'neck_snap',
  'wide_grin',
  'hollow_eyes',
  'long_arms',
  'kuchisake',
  'skinned_face',
  'centipede_mouth',
  'melted_wax',
  'spider_head',
  'surgical_staple',
  'bride_veil',
  'fake_elderly',
  'swaddled_thing',
  'smiling_butcher',
  'corrupted_priest',
];

const ACTOR_MIMICS = new Set<MimicVariant>([
  'bride_veil',
  'fake_elderly',
  'swaddled_thing',
  'smiling_butcher',
  'corrupted_priest',
]);

const MONSTER_POOL: MonsterVariant[] = [
  'tall_shadow',
  'quad_sprint',
  'red_floater',
  'split_twitch',
  'giant_eye',
  'meat_surgeon',
  'pyramid_cage',
  'mannequin_head',
  'tv_static',
  'plague_butcher',
  'bell_wraith',
  'skin_crawler',
];

const STROBE_MONSTERS: MonsterVariant[] = [
  'mannequin_head',
  'split_twitch',
  'tv_static',
  'tall_shadow',
  'giant_eye',
  'bell_wraith',
];

const LISTEN_MONSTERS: MonsterVariant[] = [
  'bell_wraith',
  'plague_butcher',
  'red_floater',
  'tall_shadow',
];

const DISGUISE_MAP: Record<MimicVariant, HumanVariant> = {
  spiral_face: 'salaryman',
  neck_snap: 'nurse',
  wide_grin: 'courier',
  hollow_eyes: 'guard',
  long_arms: 'hoodie',
  false_runner: 'office_lady',
  kuchisake: 'office_lady',
  skinned_face: 'doctor',
  centipede_mouth: 'student',
  melted_wax: 'worker',
  spider_head: 'nurse',
  surgical_staple: 'raincoat',
  bride_veil: 'bride',
  fake_elderly: 'elderly',
  swaddled_thing: 'mother',
  smiling_butcher: 'chef',
  corrupted_priest: 'priest',
};

const MOOD_RULES: MoodRule[] = [
  { id: 'suit_only', labelKey: 'suit_only', targetHint: 'bonus_suit', targetCount: 4 },
  { id: 'allow_mimic', labelKey: 'allow_mimic', targetHint: 'allow_mimic_once', targetCount: 1 },
  { id: 'reject_runners', labelKey: 'reject_runners', targetHint: 'reject_runners', targetCount: 4 },
  { id: 'allow_blue', labelKey: 'allow_blue', targetHint: 'allow_blue', targetCount: 5 },
];

function getZone(floor: number): 0 | 1 | 2 | 3 {
  if (floor >= 38) return 0;
  if (floor >= 24) return 1;
  if (floor >= 11) return 2;
  return 3;
}

export interface GeneratedRun {
  floors: FloorPlan[];
  totalPotential: number;
  moodRule?: MoodRule;
}

let uidCounter = 1;
function nextId(prefix: string): string {
  return `${prefix}-${uidCounter++}`;
}

interface SlotSpec {
  type: FloorEventType;
  doubleChase?: boolean;
  elderly?: boolean;
  mimicVariant?: MimicVariant;
  monsterVariant?: MonsterVariant;
  hasBlackout?: boolean;
  jamHits?: number;
  silentOutcome?: SilentAmbushOutcome;
  anomaly?: CorridorAnomaly;
  cursedButtonText?: boolean;
}

/** Shuffles an array while strictly guaranteeing zero adjacent identical FloorEventType items */
function antiRepeatShuffle(rng: SeededRNG, items: SlotSpec[], prevType?: FloorEventType): SlotSpec[] {
  const pool = rng.shuffle([...items]);
  const out: SlotSpec[] = [];
  let last = prevType;
  while (pool.length > 0) {
    const idx = pool.findIndex((s) => s.type !== last);
    if (idx !== -1) {
      const chosen = pool.splice(idx, 1)[0];
      out.push(chosen);
      last = chosen.type;
    } else {
      const chosen = pool.splice(0, 1)[0];
      // Insert into an earlier safe gap so no two identical types are ever adjacent
      let inserted = false;
      for (let j = 1; j < out.length; j++) {
        if (out[j - 1].type !== chosen.type && out[j].type !== chosen.type) {
          out.splice(j, 0, chosen);
          inserted = true;
          break;
        }
      }
      if (!inserted) {
        out.push(chosen);
        last = chosen.type;
      }
    }
  }
  return out;
}

export function generateRun(seedStr: string, mode: GameMode): GeneratedRun {
  uidCounter = 1;
  const rng = new SeededRNG(`${mode}:${seedStr}`);
  const moodRule = mode === 'mood' ? rng.pick(MOOD_RULES) : undefined;

  const allMimics = rng.shuffle([...MIMIC_POOL]);
  const allMonsters = rng.shuffle([...MONSTER_POOL]);
  let mIdx = 0;
  let xIdx = 0;
  const nextMimic = () => allMimics[mIdx++ % allMimics.length];
  const nextMonster = () => allMonsters[xIdx++ % allMonsters.length];

  // =========================================================================
  // 4-ACT HORROR PACING DIRECTOR (46F..2F = 45 non-empty, non-repeating floors)
  // =========================================================================

  // ACT 1: 46F..36F (11 floors) — Uncanny escalation, first jam, strobe, ceiling crawler & bait-and-switch!
  const act1Raw: SlotSpec[] = [
    { type: 'human_pair' },
    { type: 'human', elderly: true },
    { type: 'mixed_pair', mimicVariant: 'fake_elderly', anomaly: 'wall_eyes' },
    { type: 'human_l2' },
    { type: 'silent_ambush', silentOutcome: 'late_survivor' },
    { type: 'chase', doubleChase: false },
    { type: 'blackout_rush', monsterVariant: nextMonster() },
    { type: 'bait_and_switch', monsterVariant: nextMonster() },
    { type: 'strobe_stalker', monsterVariant: rng.pick(STROBE_MONSTERS) },
    { type: 'ceiling_crawler', monsterVariant: rng.pick(['skin_crawler', 'quad_sprint', 'ceiling_drop']) },
    { type: 'mimic', mimicVariant: nextMimic() },
  ];

  // ACT 2: 35F..24F (12 floors) — Rules break: Stowaway Betrayal, Listen Freeze, Blood Fog, Sensor Rebound, Double Mimic!
  const act2Raw: SlotSpec[] = [
    { type: 'human_trio', anomaly: 'ghost_loop' },
    { type: 'listen_freeze', monsterVariant: rng.pick(LISTEN_MONSTERS) },
    { type: 'stowaway_betrayal', mimicVariant: rng.pick(['bride_veil', 'swaddled_thing', 'smiling_butcher', 'kuchisake']) },
    { type: 'sensor_rebound', monsterVariant: nextMonster(), cursedButtonText: true },
    { type: 'mimic_l2', mimicVariant: nextMimic() },
    { type: 'blackout_swap', mimicVariant: nextMimic() },
    { type: 'blood_fog_rush', monsterVariant: nextMonster(), anomaly: 'blood_fog' },
    { type: 'false_chase' },
    { type: 'silent_ambush', silentOutcome: 'ceiling_snap' },
    { type: 'mixed_trio', mimicVariant: nextMimic(), anomaly: 'wall_eyes' },
    { type: 'double_mimic', mimicVariant: nextMimic() },
    { type: 'jammed_door', jamHits: 2, monsterVariant: nextMonster() },
  ];

  // ACT 3: 23F..11F (13 floors) — System betrayal: Fake 1F Lobby Mirage, Wall Eyes, Ceiling Crawler, Blood Fog & Cursed UI!
  const act3Raw: SlotSpec[] = [
    { type: 'human_pair', anomaly: 'wall_eyes' },
    { type: 'ceiling_crawler', monsterVariant: rng.pick(['skin_crawler', 'quad_sprint', 'ceiling_drop']) },
    { type: 'strobe_stalker', monsterVariant: rng.pick(STROBE_MONSTERS), cursedButtonText: true },
    { type: 'zero_frame_scare' },
    { type: 'human_l2' },
    { type: 'listen_freeze', monsterVariant: rng.pick(LISTEN_MONSTERS) },
    { type: 'blood_fog_rush', monsterVariant: nextMonster(), anomaly: 'blood_fog' },
    { type: 'mimic_l2', mimicVariant: nextMimic() },
    { type: 'double_ambush', anomaly: 'ghost_loop' },
    { type: 'silent_ambush', silentOutcome: 'peeker_flash' },
    { type: 'bait_and_switch', monsterVariant: nextMonster(), cursedButtonText: true },
    { type: 'blackout_swap', mimicVariant: nextMimic() },
    // 13th slot is fake_lobby inserted in 16F..11F below
  ];

  // ACT 4: 10F..2F (9 floors) — Hellish Nightmare Overdrive climax: every single floor is lethal & distinct!
  const act4Raw: SlotSpec[] = [
    { type: 'jammed_door', jamHits: 3, monsterVariant: nextMonster(), cursedButtonText: true },
    { type: 'stowaway_betrayal', mimicVariant: rng.pick(['skinned_face', 'centipede_mouth', 'spider_head', 'corrupted_priest']) },
    { type: 'strobe_stalker', monsterVariant: rng.pick(STROBE_MONSTERS), anomaly: 'wall_eyes' },
    { type: 'sensor_rebound', monsterVariant: nextMonster() },
    { type: 'listen_freeze', monsterVariant: rng.pick(LISTEN_MONSTERS) },
    { type: 'ceiling_crawler', monsterVariant: rng.pick(['skin_crawler', 'quad_sprint', 'ceiling_drop']) },
    { type: 'blood_fog_rush', monsterVariant: nextMonster(), anomaly: 'blood_fog' },
    { type: 'double_mimic', mimicVariant: nextMimic() },
    { type: 'chase', doubleChase: true },
  ];

  const act1 = antiRepeatShuffle(rng, act1Raw, 'mimic');
  const act2 = antiRepeatShuffle(rng, act2Raw, act1[act1.length - 1].type);
  const act3Base = antiRepeatShuffle(rng, act3Raw, act2[act2.length - 1].type);
  const fakeLobbyIdx = 7 + Math.floor(rng.next() * 5);
  act3Base.splice(fakeLobbyIdx, 0, {
    type: 'fake_lobby',
    monsterVariant: rng.pick(['tall_shadow', 'red_floater', 'plague_butcher', 'meat_surgeon']),
  });
  const act4 = antiRepeatShuffle(rng, act4Raw, act3Base[act3Base.length - 1].type);

  const orderedSlots: SlotSpec[] = [...act1, ...act2, ...act3Base, ...act4];

  const slotMap = new Map<number, SlotSpec>();
  let sIdx = 0;
  for (let f = 46; f >= 2; f--) {
    slotMap.set(f, orderedSlots[sIdx++]);
  }

  // Pick 7 floors across the descent that trigger terrifying mid-shaft events BEFORE arrival!
  const shaftCandidates = [44, 40, 36, 31, 27, 22, 18, 13, 9, 5];
  const chosenShaftFloors = new Set(rng.shuffle([...shaftCandidates]).slice(0, 7));
  const shaftTypes: ShaftEventType[] = ['ceiling_peek', 'cable_drop', 'roof_scratch', 'subliminal_glitch', 'ceiling_peek', 'cable_drop', 'roof_scratch'];
  let shaftTypeIdx = 0;

  const makeHuman = (variant: HumanVariant, opts: Partial<ActiveEntitySpec> = {}): ActiveEntitySpec => ({
    id: nextId('h'),
    category: 'human',
    variant,
    origin: 'corridor',
    startZ: variant === 'elderly' ? -8.6 : rng.range(-10.8, -8.2),
    appearDelay: opts.appearDelay ?? rng.range(0.0, 0.25),
    speed: variant === 'elderly' ? 1.56 : opts.running ? 3.85 : rng.range(2.35, 2.85),
    revealZ: -99,
    laneX: opts.laneX ?? 0,
    running: false,
    hasGlasses: variant === 'salaryman' && rng.next() > 0.55,
    ...opts,
  });

  const makeMimic = (mv: MimicVariant, opts: Partial<ActiveEntitySpec> = {}): ActiveEntitySpec => {
    const isActor = ACTOR_MIMICS.has(mv) || Boolean(opts.isActor);
    const forcedDisguise =
      mode === 'mood' && moodRule?.id === 'suit_only' ? 'salaryman' : DISGUISE_MAP[mv];
    return {
      id: nextId('m'),
      category: 'mimic',
      variant: mv,
      disguiseAs: forcedDisguise,
      origin: 'corridor',
      startZ: mv === 'false_runner' ? -11.4 : isActor ? -9.2 : rng.range(-11.2, -8.8),
      appearDelay: mv === 'false_runner' ? 0.08 : 0.12,
      speed:
        mv === 'false_runner'
          ? 3.45
          : mv === 'fake_elderly'
            ? 1.52
            : isActor
              ? rng.range(2.15, 2.45)
              : rng.range(2.2, 2.5),
      // Deceptive actor mimics stay calm & innocent until almost at the elevator threshold!
      revealZ:
        mv === 'fake_elderly'
          ? -3.35
          : isActor
            ? rng.range(-3.15, -2.45)
            : rng.range(-6.6, -4.9),
      laneX: 0,
      running: mv === 'false_runner',
      isDecoy: mv === 'false_runner',
      isActor,
      lungeSpeed: isActor ? 4.45 : 3.35,
      // Subtle uncanny tells for observant players!
      noShadow: isActor ? rng.next() > 0.45 : rng.next() > 0.72,
      silentSteps: isActor && rng.next() > 0.5,
      ...opts,
    };
  };

  const makeMonster = (mon: MonsterVariant, opts: Partial<ActiveEntitySpec> = {}): ActiveEntitySpec => ({
    id: nextId('x'),
    category: 'monster',
    variant: mon,
    origin:
      mon === 'ceiling_drop'
        ? 'ceiling'
        : mon === 'door_breach'
          ? 'door_r2'
          : mon === 'door_peeker'
            ? 'door_crack'
            : 'corridor',
    startZ:
      mon === 'ceiling_drop'
        ? -5.2
        : mon === 'door_breach'
          ? -6.25
          : mon === 'door_peeker'
            ? -0.62
            : rng.range(-12.2, -9.2),
    appearDelay:
      mon === 'door_peeker'
        ? 0
        : mon === 'ceiling_drop' || mon === 'door_breach'
          ? 1.25
          : 0.05,
    speed:
      mon === 'door_peeker'
        ? 0.28
        : mon === 'ceiling_drop'
          ? 2.95
          : mon === 'door_breach'
            ? 2.85
            : mon === 'quad_sprint' || mon === 'skin_crawler'
              ? 3.45
              : mon === 'red_floater' || mon === 'bell_wraith'
                ? 2.75
                : 2.85,
    revealZ: -99,
    laneX: 0,
    running: mon !== 'door_peeker',
    isFrameZero: mon === 'door_peeker' || Boolean(opts.isFrameZero),
    ...opts,
  });

  const floors: FloorPlan[] = [];
  let totalPotential = 0;

  for (let f = 50; f >= 1; f--) {
    const zone = getZone(f);
    if (f === 50) {
      floors.push({ floor: 50, type: 'human', stop: false, entities: [], potentialHumans: 0, zone });
      continue;
    }
    if (f === 1) {
      floors.push({ floor: 1, type: 'human', stop: true, entities: [], potentialHumans: 0, zone: 0 });
      continue;
    }
    if (f === 49) {
      floors.push({
        floor: 49,
        type: 'human',
        stop: true,
        entities: [makeHuman('doctor', { startZ: -8.6, speed: 2.7, appearDelay: 0 })],
        potentialHumans: 1,
        zone,
      });
      totalPotential += 1;
      continue;
    }
    if (f === 48) {
      floors.push({
        floor: 48,
        type: 'zero_frame_scare',
        stop: true,
        entities: [makeMonster('door_peeker', { startZ: -0.62, appearDelay: 0, speed: 0.24 })],
        potentialHumans: 0,
        zone,
      });
      continue;
    }
    if (f === 47) {
      const actor = rng.pick(['swaddled_thing', 'bride_veil', 'smiling_butcher', 'fake_elderly'] as MimicVariant[]);
      floors.push({
        floor: 47,
        type: 'mimic',
        stop: true,
        entities: [makeMimic(actor, { startZ: -8.5, isActor: true, appearDelay: 0, noShadow: true })],
        potentialHumans: 0,
        zone,
      });
      continue;
    }

    const slot = slotMap.get(f)!;
    let entities: ActiveEntitySpec[] = [];
    let potential = 0;
    let hasBlackout = Boolean(slot.hasBlackout);
    let blackoutAt = hasBlackout ? rng.range(0.65, 1.25) : undefined;
    let jamHits: number | undefined;
    let hasRebound = false;
    let isStrobeFloor = false;
    let isListenFloor = false;
    let listenDuration: number | undefined;
    let isFakeLobby = false;
    let fakeLobbyBreakAt: number | undefined;
    let silentOutcome: SilentAmbushOutcome | undefined;
    let silentDelay: number | undefined;
    let anomaly: CorridorAnomaly = slot.anomaly ?? 'none';
    let stowawayVariant: MimicVariant | undefined;

    switch (slot.type) {
      case 'human': {
        const hv = slot.elderly ? 'elderly' : rng.pick(HUMAN_POOL);
        entities = [makeHuman(hv)];
        potential = 1;
        break;
      }
      case 'human_pair': {
        const v1 = rng.pick(HUMAN_POOL);
        const v2 = rng.pick(HUMAN_POOL.filter((x) => x !== v1));
        entities = [
          makeHuman(v1, { laneX: -0.42, startZ: -8.4, speed: 2.55, appearDelay: 0 }),
          makeHuman(v2, { laneX: 0.42, startZ: -10.0, speed: 2.68, appearDelay: 0.15 }),
        ];
        potential = 2;
        break;
      }
      case 'human_trio': {
        const picks = rng.shuffle([...HUMAN_POOL]).slice(0, 3);
        entities = [
          makeHuman(picks[0], { laneX: -0.52, startZ: -8.0, speed: 2.75, appearDelay: 0 }),
          makeHuman(picks[1], { laneX: 0.0, startZ: -9.5, speed: 2.55, appearDelay: 0.15 }),
          makeHuman(picks[2], { laneX: 0.52, startZ: -10.9, speed: 2.85, appearDelay: 0.3, running: true }),
        ];
        potential = 3;
        break;
      }
      case 'mixed_pair': {
        const mv = slot.mimicVariant ?? nextMimic();
        const hv = rng.pick(HUMAN_POOL.filter((x) => x !== DISGUISE_MAP[mv]));
        const mimicFirst = rng.next() > 0.72;
        entities = [
          makeHuman(hv, { laneX: -0.44, startZ: mimicFirst ? -9.6 : -7.6, speed: 2.95, appearDelay: 0 }),
          makeMimic(mv, {
            laneX: 0.42,
            startZ: mimicFirst ? -8.4 : -10.4,
            speed: mimicFirst ? 2.15 : 2.45,
            appearDelay: 0.1,
          }),
        ];
        potential = 1;
        break;
      }
      case 'mixed_trio': {
        const mv = slot.mimicVariant ?? nextMimic();
        const hPicks = rng.shuffle(HUMAN_POOL.filter((x) => x !== DISGUISE_MAP[mv])).slice(0, 2);
        entities = [
          makeHuman(hPicks[0], { laneX: -0.55, startZ: -7.5, speed: 2.95, appearDelay: 0 }),
          makeHuman(hPicks[1], { laneX: 0.52, startZ: -8.7, speed: 2.85, appearDelay: 0.1 }),
          makeMimic(mv, { laneX: 0.0, startZ: -10.8, speed: 2.48, appearDelay: 0.25 }),
        ];
        potential = 2;
        break;
      }
      case 'human_l2': {
        const hv = rng.pick(['office_lady', 'nurse', 'student', 'raincoat', 'mother', 'bride'] as HumanVariant[]);
        const mainH = rng.pick(HUMAN_POOL);
        entities = [
          makeHuman(mainH, { laneX: 0.28, startZ: -8.2, speed: 2.65, appearDelay: 0 }),
          makeHuman(hv, { origin: 'door_l2', startZ: -6.25, laneX: 0, appearDelay: 1.45, speed: 2.4 }),
        ];
        potential = 2;
        break;
      }
      case 'mimic_l2': {
        const mv = slot.mimicVariant ?? nextMimic();
        const safeH = rng.pick(HUMAN_POOL);
        entities = [
          makeHuman(safeH, { laneX: 0.32, startZ: -7.6, speed: 2.85, appearDelay: 0 }),
          makeMimic(mv, {
            origin: 'door_l2',
            startZ: -6.25,
            laneX: 0,
            appearDelay: 1.55,
            speed: 2.75,
            isCursedL2: true,
            revealZ: -4.8,
          }),
        ];
        potential = 1;
        break;
      }
      case 'chase': {
        const chaser = rng.pick(['chaser_brute', 'plague_butcher', 'tall_shadow', 'meat_surgeon'] as MonsterVariant[]);
        if (slot.doubleChase) {
          const v1 = rng.pick(['jogger', 'student', 'hoodie', 'firefighter'] as HumanVariant[]);
          const v2 = rng.pick(['office_lady', 'courier', 'salaryman', 'chef'] as HumanVariant[]);
          entities = [
            makeHuman(v1, { laneX: -0.32, startZ: -9.8, speed: 4.1, running: true, appearDelay: 0 }),
            makeHuman(v2, { laneX: 0.32, startZ: -11.4, speed: 4.0, running: true, appearDelay: 0.12 }),
            makeMonster(chaser, { startZ: -14.8, speed: 3.15, appearDelay: 0.4 }),
          ];
          potential = 2;
        } else {
          const hv = rng.pick(['jogger', 'salaryman', 'worker', 'doctor', 'priest'] as HumanVariant[]);
          entities = [
            makeHuman(hv, { laneX: -0.1, startZ: -10.2, speed: 4.0, running: true, appearDelay: 0 }),
            makeMonster(chaser, { startZ: -14.2, speed: 3.15, appearDelay: 0.35 }),
          ];
          potential = 1;
        }
        break;
      }
      case 'false_chase': {
        const chaser = rng.pick(['chaser_brute', 'plague_butcher', 'bell_wraith'] as MonsterVariant[]);
        entities = [
          makeMimic('false_runner', { startZ: -10.6, revealZ: -5.4 }),
          makeMonster(chaser, { startZ: -14.6, speed: 3.05, appearDelay: 0.45 }),
        ];
        break;
      }
      case 'zero_frame_scare': {
        entities = [makeMonster('door_peeker', { startZ: -0.62, appearDelay: 0, speed: 0.25 })];
        if (rng.next() > 0.45) {
          entities.push(makeMonster(nextMonster(), { startZ: -10.2, appearDelay: 0.85, speed: 2.95 }));
        }
        break;
      }
      case 'blackout_rush': {
        if (slot.mimicVariant) {
          entities = [makeMimic(slot.mimicVariant, { startZ: -9.8, revealZ: -4.2, speed: 2.45 })];
        } else {
          entities = [makeMonster(slot.monsterVariant ?? nextMonster(), { startZ: -10.2, speed: 2.55 })];
        }
        hasBlackout = true;
        blackoutAt = 0.72;
        break;
      }
      case 'blackout_swap': {
        // Starts as a seemingly innocent calm human; when lights snap out, transforms & lunges 3m closer!
        const mv = slot.mimicVariant ?? nextMimic();
        entities = [
          makeMimic(mv, {
            startZ: -9.0,
            revealZ: -1.5, // stays human until the blackout forces the horrific swap!
            speed: 2.3,
            lungeSpeed: 3.85,
            appearDelay: 0,
            noShadow: true,
          }),
        ];
        hasBlackout = true;
        blackoutAt = 0.88;
        break;
      }
      case 'jammed_door': {
        // Door motor stalls halfway when closing -> player must frantically mash Close (fair startZ, never opening-scare!)
        const mon = slot.monsterVariant ?? nextMonster();
        jamHits = slot.jamHits ?? 2;
        entities = [
          makeMonster(mon, {
            origin: 'corridor',
            startZ: -11.4,
            speed: 2.15,
            appearDelay: 0.12,
            isFrameZero: false,
          }),
        ];
        break;
      }
      case 'sensor_rebound': {
        // Door closes to 82%, then obstruction sensor BEEPS and snaps the door back open (fair distance, no cheap frame-0 rebound!)
        const mon = slot.monsterVariant ?? nextMonster();
        hasRebound = true;
        entities = [
          makeMonster(mon, {
            origin: 'corridor',
            startZ: -11.8,
            speed: 2.18,
            appearDelay: 0.12,
            isFrameZero: false,
          }),
        ];
        break;
      }
      case 'strobe_stalker': {
        // Weeping-Angel horror: dead-frozen while lit, teleports 2.5m closer every 0.22s dark blink!
        const mon = slot.monsterVariant ?? rng.pick(STROBE_MONSTERS);
        isStrobeFloor = true;
        entities = [
          makeMonster(mon, {
            startZ: -11.2,
            speed: 0,
            appearDelay: 0,
            isStrobeStalker: true,
            silentSteps: true,
          }),
        ];
        break;
      }
      case 'listen_freeze': {
        // Blind acoustic hunter hovers right outside the door! DON'T press Close until it drifts away!
        const mon = slot.monsterVariant ?? rng.pick(LISTEN_MONSTERS);
        isListenFloor = true;
        listenDuration = rng.range(2.2, 2.75);
        entities = [
          makeMonster(mon, {
            startZ: -2.35,
            speed: 0,
            appearDelay: 0,
            isListener: true,
            silentSteps: true,
          }),
        ];
        break;
      }
      case 'silent_ambush': {
        // Dead-silent empty corridor for 1.35..1.75s — then either ceiling snap, 0-frame peeker flash, or frantic survivor!
        const outcome: SilentAmbushOutcome = slot.silentOutcome ?? 'ceiling_snap';
        silentOutcome = outcome;
        silentDelay = rng.range(1.3, 1.7);
        if (outcome === 'ceiling_snap') {
          entities = [
            makeMonster('ceiling_drop', {
              origin: 'ceiling',
              startZ: -3.2,
              appearDelay: silentDelay,
              speed: 3.35,
            }),
          ];
        } else if (outcome === 'peeker_flash') {
          entities = [
            makeMonster('door_peeker', {
              origin: 'door_crack',
              startZ: -0.62,
              appearDelay: silentDelay,
              speed: 0.3,
              hiddenUntilBlackout: true,
              isFrameZero: false,
            }),
          ];
        } else {
          const hv = rng.pick(['office_lady', 'nurse', 'student', 'mother', 'doctor'] as HumanVariant[]);
          entities = [
            makeHuman(hv, {
              origin: 'door_l2',
              startZ: -6.25,
              laneX: 0,
              appearDelay: silentDelay,
              speed: 3.1,
              running: true,
            }),
          ];
          potential = 1;
        }
        break;
      }
      case 'fake_lobby': {
        // Ultimate psychological betrayal: pretends to arrive at sunlit 1F lobby, then shatters into crimson hell!
        const mon = slot.monsterVariant ?? 'tall_shadow';
        isFakeLobby = true;
        fakeLobbyBreakAt = 0.85;
        entities = [
          makeMonster(mon, {
            startZ: -4.4,
            speed: 2.95,
            appearDelay: 0,
            hiddenUntilBlackout: true,
          }),
        ];
        break;
      }
      case 'stowaway_betrayal': {
        // Walks in looking 100% like an innocent human, boards with +1 chime... then betrays you AFTER the doors shut!
        const mv = slot.mimicVariant ?? nextMimic();
        stowawayVariant = mv;
        const disguise = DISGUISE_MAP[mv];
        entities = [
          makeHuman(disguise, {
            startZ: -8.4,
            speed: 2.75,
            appearDelay: 0,
            isStowaway: true,
            noShadow: true, // Subtle tell for sharp-eyed players!
          }),
        ];
        // Note: does NOT count toward totalPotential since it's actually a stowaway mimic!
        potential = 0;
        break;
      }
      case 'ceiling_crawler': {
        // Crawls upside-down across the corridor ceiling directly at the player's face!
        const mon = slot.monsterVariant ?? 'skin_crawler';
        anomaly = 'ceiling_crawl';
        entities = [
          makeMonster(mon, {
            origin: 'corridor',
            startZ: -10.8,
            speed: 3.15,
            appearDelay: 0.05,
            upsideDown: true,
            silentSteps: true,
          }),
        ];
        break;
      }
      case 'blood_fog_rush': {
        // Thick crimson fog limits visibility to ~3.8m; monster bursts out of the blood wall!
        const mon = slot.monsterVariant ?? nextMonster();
        anomaly = 'blood_fog';
        entities = [
          makeMonster(mon, {
            startZ: -9.8,
            speed: 2.75,
            appearDelay: 0.1,
          }),
        ];
        break;
      }
      case 'bait_and_switch': {
        // Friendly human boards quickly, then a hidden monster bursts from Room 404 right behind them!
        const hv = rng.pick(HUMAN_POOL);
        const mon = slot.monsterVariant ?? 'door_breach';
        entities = [
          makeHuman(hv, { laneX: -0.25, startZ: -6.8, speed: 3.1, appearDelay: 0 }),
          makeMonster(mon === 'door_breach' ? 'door_breach' : mon, {
            origin: 'door_r2',
            startZ: -6.25,
            laneX: 0,
            appearDelay: 1.35,
            speed: 3.15,
          }),
        ];
        potential = 1;
        break;
      }
      case 'double_mimic': {
        // Two people walk side by side — BOTH are deceptive mimics revealing at staggered distances!
        const mv1 = slot.mimicVariant ?? nextMimic();
        const mv2 = nextMimic();
        entities = [
          makeMimic(mv1, { laneX: -0.45, startZ: -8.6, revealZ: -4.2, speed: 2.35, appearDelay: 0 }),
          makeMimic(mv2, { laneX: 0.45, startZ: -10.2, revealZ: -2.8, speed: 2.55, appearDelay: 0.15 }),
        ];
        break;
      }
      case 'mimic': {
        entities = [makeMimic(slot.mimicVariant ?? nextMimic(), { appearDelay: 0 })];
        break;
      }
      case 'ambush_ceiling': {
        entities = [makeMonster('ceiling_drop')];
        break;
      }
      case 'ambush_r2': {
        entities = [makeMonster('door_breach')];
        break;
      }
      case 'double_ambush': {
        const hv = rng.pick(HUMAN_POOL);
        const ambushMon = rng.next() > 0.5 ? 'ceiling_drop' : 'door_breach';
        entities = [
          makeHuman(hv, { laneX: ambushMon === 'door_breach' ? -0.35 : 0.22, startZ: -7.5, speed: 2.95, appearDelay: 0 }),
          makeMonster(ambushMon, { appearDelay: 1.4 }),
        ];
        potential = 1;
        break;
      }
      case 'monster': {
        const mon = slot.monsterVariant ?? nextMonster();
        const closeShock = rng.next() > 0.62;
        entities = [makeMonster(mon, { startZ: closeShock ? -4.2 : -10.2, isFrameZero: closeShock, appearDelay: 0 })];
        break;
      }
    }

    const shaftEventBefore: ShaftEventType = chosenShaftFloors.has(f)
      ? shaftTypes[shaftTypeIdx++ % shaftTypes.length]
      : 'none';

    floors.push({
      floor: f,
      type: slot.type,
      stop: true,
      entities,
      potentialHumans: potential,
      zone,
      hasBlackout,
      blackoutAt,
      jamHits,
      hasRebound,
      isStrobeFloor,
      isListenFloor,
      listenDuration,
      isFakeLobby,
      fakeLobbyBreakAt,
      silentOutcome,
      silentDelay,
      shaftEventBefore,
      anomaly,
      cursedButtonText: slot.cursedButtonText,
      stowawayVariant,
    });
    totalPotential += potential;
  }

  return { floors, totalPotential, moodRule };
}

export function isBlueToneHuman(spec: ActiveEntitySpec): boolean {
  return ['salaryman', 'courier', 'nurse', 'guard', 'worker', 'student', 'hoodie', 'firefighter'].includes(spec.variant);
}

export function isSuitPassenger(spec: ActiveEntitySpec): boolean {
  if (spec.category === 'human') {
    return spec.variant === 'salaryman' || spec.variant === 'office_lady' || spec.variant === 'doctor' || spec.variant === 'priest';
  }
  if (spec.category === 'mimic') {
    return (
      spec.disguiseAs === 'salaryman' ||
      spec.disguiseAs === 'office_lady' ||
      spec.disguiseAs === 'doctor' ||
      spec.disguiseAs === 'priest'
    );
  }
  return false;
}
