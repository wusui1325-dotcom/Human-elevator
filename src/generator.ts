import type {
  ActiveEntitySpec,
  FloorEventType,
  FloorPlan,
  GameMode,
  HumanVariant,
  MimicVariant,
  MoodRule,
  MonsterVariant,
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

export function generateRun(seedStr: string, mode: GameMode): GeneratedRun {
  uidCounter = 1;
  const rng = new SeededRNG(`${mode}:${seedStr}`);
  const moodRule = mode === 'mood' ? rng.pick(MOOD_RULES) : undefined;

  // ZERO empty floors! EVERY floor from 49F down to 2F stops (48 complex non-empty stops!)
  // Fixed openers:
  //   49F: calm readable living doctor + chef (teaches boarding + button glow)
  //   48F: iconic 0-frame Door Peeker scare right in the crack!
  //   47F: showcase deceptive actor mimic (swaddled_thing or bride_veil or smiling_butcher or fake_elderly)
  // Remaining 45 floors (46F..2F): rich, chaotic, multi-actor horror deck!
  interface SlotSpec {
    type: FloorEventType;
    doubleChase?: boolean;
    elderly?: boolean;
    mimicVariant?: MimicVariant;
    monsterVariant?: MonsterVariant;
    hasBlackout?: boolean;
  }

  const allMimics = rng.shuffle([...MIMIC_POOL]);
  const allMonsters = rng.shuffle([...MONSTER_POOL]);
  let mIdx = 0;
  let xIdx = 0;
  const nextMimic = () => allMimics[mIdx++ % allMimics.length];
  const nextMonster = () => allMonsters[xIdx++ % allMonsters.length];

  // 45 rich non-empty slots (zero 'empty'!)
  const slots: SlotSpec[] = [
    // Human-heavy tense boarding
    { type: 'human_pair' },
    { type: 'human_pair' },
    { type: 'human_pair' },
    { type: 'human_trio' },
    { type: 'human_trio' },
    { type: 'human', elderly: true },
    { type: 'human' },
    { type: 'human' },
    { type: 'human_l2' },
    { type: 'human_l2' },

    // Deceptive mixed crowds (real humans + disguised/actor mimic together!)
    { type: 'mixed_pair', mimicVariant: 'fake_elderly' },
    { type: 'mixed_pair', mimicVariant: 'swaddled_thing' },
    { type: 'mixed_pair', mimicVariant: 'smiling_butcher' },
    { type: 'mixed_pair', mimicVariant: 'bride_veil' },
    { type: 'mixed_pair', mimicVariant: 'corrupted_priest' },
    { type: 'mixed_pair', mimicVariant: nextMimic() },
    { type: 'mixed_trio', mimicVariant: nextMimic() },
    { type: 'mixed_trio', mimicVariant: nextMimic() },
    { type: 'mixed_trio', mimicVariant: nextMimic() },

    // Chases & double traps
    { type: 'chase', doubleChase: false },
    { type: 'chase', doubleChase: true },
    { type: 'chase', doubleChase: true },
    { type: 'false_chase' },
    { type: 'false_chase' },

    // Solo/surprise mimics & cursed L2 door
    { type: 'mimic', mimicVariant: nextMimic() },
    { type: 'mimic', mimicVariant: nextMimic() },
    { type: 'mimic', mimicVariant: nextMimic() },
    { type: 'mimic', mimicVariant: nextMimic() },
    { type: 'mimic_l2', mimicVariant: nextMimic() },
    { type: 'mimic_l2', mimicVariant: nextMimic() },

    // 0-frame door-crack scares!
    { type: 'zero_frame_scare' },
    { type: 'zero_frame_scare' },
    { type: 'zero_frame_scare' },

    // Blackout strobe rushes (lights die -> entity jumps 2.8m closer!)
    { type: 'blackout_rush', monsterVariant: nextMonster(), hasBlackout: true },
    { type: 'blackout_rush', monsterVariant: nextMonster(), hasBlackout: true },
    { type: 'blackout_rush', mimicVariant: nextMimic(), hasBlackout: true },

    // Double ambushes (human + ceiling/404 ambush!)
    { type: 'ambush_ceiling' },
    { type: 'ambush_r2' },
    { type: 'double_ambush' },
    { type: 'double_ambush' },

    // Pure monster encounters (all varied!)
    { type: 'monster', monsterVariant: nextMonster() },
    { type: 'monster', monsterVariant: nextMonster() },
    { type: 'monster', monsterVariant: nextMonster() },
    { type: 'monster', monsterVariant: nextMonster() },
    { type: 'monster', monsterVariant: nextMonster() },
  ];

  // Guarantee count matches 46..2 (45 floors)
  rng.shuffle(slots);

  const slotMap = new Map<number, SlotSpec>();
  let sIdx = 0;
  for (let f = 46; f >= 2; f--) {
    slotMap.set(f, slots[sIdx++]);
  }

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
            ? rng.range(-3.15, -2.55)
            : rng.range(-6.8, -5.2),
      laneX: 0,
      running: mv === 'false_runner',
      isDecoy: mv === 'false_runner',
      isActor,
      lungeSpeed: isActor ? 4.35 : 3.25,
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
        ? 0 // 0-FRAME STARTUP!
        : mon === 'ceiling_drop' || mon === 'door_breach'
          ? 1.35
          : 0.05,
    speed:
      mon === 'door_peeker'
        ? 0.28 // looms terrifyingly right in door gap then bursts forward!
        : mon === 'ceiling_drop'
          ? 2.95
          : mon === 'door_breach'
            ? 2.85
            : mon === 'quad_sprint' || mon === 'skin_crawler'
              ? 3.35
              : mon === 'red_floater' || mon === 'bell_wraith'
                ? 2.7
                : 2.8,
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
      // Starting lobby frame (never stops)
      floors.push({ floor: 50, type: 'human', stop: false, entities: [], potentialHumans: 0, zone });
      continue;
    }
    if (f === 1) {
      floors.push({ floor: 1, type: 'human', stop: true, entities: [], potentialHumans: 0, zone: 0 });
      continue;
    }
    if (f === 49) {
      // Crisp welcoming opener: real doctor right in view!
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
      // Showcase 0-frame startup terror right on floor 48F!
      floors.push({
        floor: 48,
        type: 'zero_frame_scare',
        stop: true,
        entities: [
          makeMonster('door_peeker', { startZ: -0.62, appearDelay: 0, speed: 0.24 }),
        ],
        potentialHumans: 0,
        zone,
      });
      continue;
    }
    if (f === 47) {
      // Showcase one of our brand-new deceptive gore actors!
      const actor = rng.pick(['swaddled_thing', 'bride_veil', 'smiling_butcher', 'fake_elderly'] as MimicVariant[]);
      floors.push({
        floor: 47,
        type: 'mimic',
        stop: true,
        entities: [makeMimic(actor, { startZ: -8.5, isActor: true, appearDelay: 0 })],
        potentialHumans: 0,
        zone,
      });
      continue;
    }

    const slot = slotMap.get(f)!;
    let entities: ActiveEntitySpec[] = [];
    let potential = 0;
    let hasBlackout = Boolean(slot.hasBlackout);
    let blackoutAt = hasBlackout ? rng.range(0.65, 1.3) : undefined;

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
          makeHuman(hv, { origin: 'door_l2', startZ: -6.25, laneX: -1.55, appearDelay: 1.5, speed: 2.4 }),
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
            laneX: -1.55,
            appearDelay: 1.65,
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
        entities = [
          makeMonster('door_peeker', { startZ: -0.62, appearDelay: 0, speed: 0.25 }),
        ];
        if (rng.next() > 0.5) {
          entities.push(makeMonster(nextMonster(), { startZ: -10.5, appearDelay: 0.85, speed: 2.95 }));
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
          makeMonster(ambushMon, { appearDelay: 1.45 }),
        ];
        potential = 1;
        break;
      }
      case 'monster': {
        const mon = slot.monsterVariant ?? nextMonster();
        // Occasionally spawn right close on frame 0 for sudden shock!
        const closeShock = rng.next() > 0.65;
        entities = [makeMonster(mon, { startZ: closeShock ? -4.2 : -10.2, isFrameZero: closeShock, appearDelay: 0 })];
        break;
      }
    }

    floors.push({
      floor: f,
      type: slot.type,
      stop: true,
      entities,
      potentialHumans: potential,
      zone,
      hasBlackout,
      blackoutAt,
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
