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
];

const MIMIC_POOL: MimicVariant[] = [
  'neck_snap',
  'wide_grin',
  'hollow_eyes',
  'long_arms',
];

const MONSTER_POOL: MonsterVariant[] = [
  'tall_shadow',
  'quad_sprint',
  'red_floater',
  'split_twitch',
  'giant_eye',
];

const MOOD_RULES: MoodRule[] = [
  {
    id: 'suit_only',
    labelKey: 'suit_only',
    targetHint: 'bonus_suit',
    targetCount: 3,
  },
  {
    id: 'allow_mimic',
    labelKey: 'allow_mimic',
    targetHint: 'allow_mimic_once',
    targetCount: 1,
  },
  {
    id: 'reject_runners',
    labelKey: 'reject_runners',
    targetHint: 'reject_runners',
    targetCount: 3,
  },
  {
    id: 'allow_blue',
    labelKey: 'allow_blue',
    targetHint: 'allow_blue',
    targetCount: 4,
  },
];

function getZone(floor: number): 0 | 1 | 2 | 3 {
  if (floor >= 36) return 0;
  if (floor >= 21) return 1;
  if (floor >= 10) return 2;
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

  // Candidate floors between 43 and 2 (avoid crowding right next to 48 and 45)
  const poolFloors: number[] = [];
  for (let f = 43; f >= 2; f--) {
    poolFloors.push(f);
  }
  rng.shuffle(poolFloors);

  // Pick 25 distinct floors from 43..2 (+ fixed 48 and 45 = 27 stops total)
  const chosenFloors = poolFloors.slice(0, 25).sort((a, b) => b - a);

  // Construct exact event deck ensuring EXACTLY 15 real humans in standard/daily/mood:
  // 48F (1) + L2 (1) + human_pair (2) + chase_single (1) + chase_double (2) + 8 solo humans (8) = 15
  interface SlotSpec {
    type: FloorEventType;
    doubleChase?: boolean;
    elderly?: boolean;
    mimicVariant?: MimicVariant;
    monsterVariant?: MonsterVariant;
  }

  const slots: SlotSpec[] = [
    { type: 'human_l2' },
    { type: 'human_pair' },
    { type: 'chase', doubleChase: false },
    { type: 'chase', doubleChase: true },
    { type: 'human', elderly: true },
    { type: 'human' },
    { type: 'human' },
    { type: 'human' },
    { type: 'human' },
    { type: 'human' },
    { type: 'human' },
    { type: 'human' },
    { type: 'mimic', mimicVariant: MIMIC_POOL[0] },
    { type: 'mimic', mimicVariant: MIMIC_POOL[1] },
    { type: 'mimic', mimicVariant: MIMIC_POOL[2] },
    { type: 'mimic', mimicVariant: MIMIC_POOL[3] },
    { type: 'false_chase' },
    { type: 'ambush_ceiling' },
    { type: 'ambush_r2' },
    { type: 'monster', monsterVariant: 'tall_shadow' },
    { type: 'monster', monsterVariant: 'quad_sprint' },
    { type: 'monster', monsterVariant: 'red_floater' },
    { type: 'monster', monsterVariant: rng.next() > 0.5 ? 'split_twitch' : 'giant_eye' },
    { type: 'empty' },
    { type: 'empty' },
  ];

  // Put gentle early pacing & push nastier surprises slightly deeper while staying unpredictable
  const earlySafe = slots.filter((s) => s.type === 'human' || s.type === 'empty' || s.type === 'mimic');
  rng.shuffle(earlySafe);
  const firstTwo = earlySafe.slice(0, 2);
  const rest = slots.filter((s) => !firstTwo.includes(s));
  rng.shuffle(rest);
  // Keep false_chase / ceiling / r2 away from the very first random stop
  const orderedSlots = [...firstTwo, ...rest];

  const slotMap = new Map<number, SlotSpec>();
  chosenFloors.forEach((floor, idx) => {
    slotMap.set(floor, orderedSlots[idx]);
  });

  const makeHuman = (variant: HumanVariant, opts: Partial<ActiveEntitySpec> = {}): ActiveEntitySpec => ({
    id: nextId('h'),
    category: 'human',
    variant,
    origin: 'corridor',
    startZ: variant === 'elderly' ? -9.6 : -11.6,
    appearDelay: 0.15,
    speed: variant === 'elderly' ? 1.52 : opts.running ? 3.55 : rng.range(2.25, 2.65),
    revealZ: -99,
    laneX: 0,
    running: false,
    hasGlasses: variant === 'salaryman' && rng.next() > 0.55,
    ...opts,
  });

  const makeMimic = (mv: MimicVariant): ActiveEntitySpec => {
    const disguiseMap: Record<MimicVariant, HumanVariant> = {
      spiral_face: 'salaryman',
      neck_snap: 'office_lady',
      wide_grin: 'courier',
      hollow_eyes: 'guard',
      long_arms: 'hoodie',
      false_runner: 'jogger',
    };
    return {
      id: nextId('m'),
      category: 'mimic',
      variant: mv,
      disguiseAs: mode === 'mood' && moodRule?.id === 'suit_only' ? 'salaryman' : disguiseMap[mv],
      origin: 'corridor',
      startZ: mv === 'false_runner' ? -13.0 : -12.0,
      appearDelay: mv === 'false_runner' ? 0.12 : 0.22,
      speed: mv === 'false_runner' ? 3.35 : rng.range(2.15, 2.38),
      revealZ: mv === 'false_runner' ? -6.8 : -6.8,
      laneX: 0,
      running: mv === 'false_runner',
      isDecoy: mv === 'false_runner',
    };
  };

  const makeMonster = (mon: MonsterVariant, opts: Partial<ActiveEntitySpec> = {}): ActiveEntitySpec => ({
    id: nextId('x'),
    category: 'monster',
    variant: mon,
    origin: mon === 'ceiling_drop' ? 'ceiling' : mon === 'door_breach' ? 'door_r2' : 'corridor',
    startZ: mon === 'ceiling_drop' ? -5.2 : mon === 'door_breach' ? -6.25 : -13.2,
    appearDelay: mon === 'ceiling_drop' ? 1.55 : mon === 'door_breach' ? 1.55 : 0.25,
    speed:
      mon === 'ceiling_drop'
        ? 2.8
        : mon === 'door_breach'
          ? 2.7
          : mon === 'quad_sprint'
            ? 3.15
            : mon === 'red_floater'
              ? 2.7
              : 2.65,
    revealZ: -99,
    laneX: 0,
    running: true,
    ...opts,
  });

  const floors: FloorPlan[] = [];
  let totalPotential = 0;

  for (let f = 50; f >= 1; f--) {
    const zone = getZone(f);
    if (f === 48) {
      floors.push({
        floor: 48,
        type: 'human',
        stop: true,
        entities: [makeHuman('salaryman', { startZ: -10.8, speed: 2.5, hasGlasses: false })],
        potentialHumans: 1,
        zone,
      });
      totalPotential += 1;
      continue;
    }
    if (f === 45) {
      floors.push({
        floor: 45,
        type: 'mimic',
        stop: true,
        entities: [makeMimic('spiral_face')],
        potentialHumans: 0,
        zone,
      });
      continue;
    }

    const slot = slotMap.get(f);
    if (!slot) {
      floors.push({
        floor: f,
        type: 'empty',
        stop: false,
        entities: [],
        potentialHumans: 0,
        zone,
      });
      continue;
    }

    let entities: ActiveEntitySpec[] = [];
    let potential = 0;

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
          makeHuman(v1, { laneX: -0.34, startZ: -11.0, speed: 2.48 }),
          makeHuman(v2, { laneX: 0.34, startZ: -12.3, speed: 2.56, appearDelay: 0.4 }),
        ];
        potential = 2;
        break;
      }
      case 'human_l2': {
        const hv = rng.pick(['office_lady', 'nurse', 'student', 'hoodie'] as HumanVariant[]);
        entities = [
          makeHuman(hv, {
            origin: 'door_l2',
            startZ: -6.25,
            laneX: -1.55,
            appearDelay: 2.05,
            speed: 2.25,
          }),
        ];
        potential = 1;
        break;
      }
      case 'chase': {
        if (slot.doubleChase) {
          const v1 = rng.pick(['jogger', 'student', 'hoodie'] as HumanVariant[]);
          const v2 = rng.pick(['office_lady', 'courier', 'salaryman'] as HumanVariant[]);
          entities = [
            makeHuman(v1, { laneX: -0.22, startZ: -11.8, speed: 3.85, running: true }),
            makeHuman(v2, { laneX: 0.24, startZ: -13.3, speed: 3.75, running: true, appearDelay: 0.2 }),
            makeMonster('chaser_brute', { startZ: -16.8, speed: 3.05, appearDelay: 0.8 }),
          ];
          potential = 2;
        } else {
          const hv = rng.pick(['jogger', 'salaryman', 'worker', 'student'] as HumanVariant[]);
          entities = [
            makeHuman(hv, { laneX: -0.1, startZ: -12.0, speed: 3.75, running: true }),
            makeMonster('chaser_brute', { startZ: -16.0, speed: 3.05, appearDelay: 0.6 }),
          ];
          potential = 1;
        }
        break;
      }
      case 'mimic': {
        entities = [makeMimic(slot.mimicVariant ?? rng.pick(MIMIC_POOL))];
        break;
      }
      case 'false_chase': {
        entities = [
          makeMimic('false_runner'),
          makeMonster('chaser_brute', { startZ: -16.6, speed: 2.9, appearDelay: 0.55 }),
        ];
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
      case 'monster': {
        entities = [makeMonster(slot.monsterVariant ?? rng.pick(MONSTER_POOL))];
        break;
      }
      case 'empty': {
        entities = [];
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
    });
    totalPotential += potential;
  }

  return { floors, totalPotential, moodRule };
}

export function isBlueToneHuman(spec: ActiveEntitySpec): boolean {
  return ['salaryman', 'courier', 'nurse', 'guard', 'worker'].includes(spec.variant);
}

export function isSuitPassenger(spec: ActiveEntitySpec): boolean {
  if (spec.category === 'human') {
    return spec.variant === 'salaryman' || spec.variant === 'office_lady';
  }
  if (spec.category === 'mimic') {
    return spec.disguiseAs === 'salaryman' || spec.disguiseAs === 'office_lady';
  }
  return false;
}
