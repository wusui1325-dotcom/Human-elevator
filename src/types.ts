export type Lang = 'zh-Hant' | 'zh-Hans' | 'en' | 'ja';

export type GameMode = 'standard' | 'daily' | 'mood';

export type GamePhase =
  | 'title'
  | 'descending'
  | 'opening'
  | 'active'
  | 'closing'
  | 'jumpscare'
  | 'ending';

export type EntityCategory = 'human' | 'mimic' | 'monster';

export type HumanVariant =
  | 'salaryman'
  | 'office_lady'
  | 'elderly'
  | 'student'
  | 'courier'
  | 'nurse'
  | 'hoodie'
  | 'guard'
  | 'worker'
  | 'jogger'
  | 'doctor'
  | 'raincoat';

export type MimicVariant =
  | 'spiral_face'
  | 'neck_snap'
  | 'wide_grin'
  | 'hollow_eyes'
  | 'long_arms'
  | 'false_runner'
  | 'kuchisake'
  | 'skinned_face'
  | 'centipede_mouth'
  | 'melted_wax'
  | 'spider_head'
  | 'surgical_staple';

export type MonsterVariant =
  | 'tall_shadow'
  | 'ceiling_drop'
  | 'door_breach'
  | 'quad_sprint'
  | 'red_floater'
  | 'split_twitch'
  | 'giant_eye'
  | 'chaser_brute'
  | 'meat_surgeon'
  | 'pyramid_cage'
  | 'mannequin_head'
  | 'tv_static';

export type EntityVariant = HumanVariant | MimicVariant | MonsterVariant;

export type SpawnOrigin = 'corridor' | 'door_l2' | 'door_r2' | 'ceiling';

export type FloorEventType =
  | 'empty'
  | 'human'
  | 'human_l2'
  | 'human_pair'
  | 'mimic'
  | 'monster'
  | 'ambush_ceiling'
  | 'ambush_r2'
  | 'chase'
  | 'false_chase';

export interface MoodRule {
  id: string;
  labelKey: string;
  allowPred?: (spec: ActiveEntitySpec) => boolean;
  targetHint: 'bonus_suit' | 'reject_runners' | 'allow_mimic_once' | 'keep_quiet' | 'allow_glasses' | 'allow_blue';
  targetCount: number;
}

export interface ActiveEntitySpec {
  id: string;
  category: EntityCategory;
  variant: EntityVariant;
  disguiseAs?: HumanVariant;
  origin: SpawnOrigin;
  startZ: number;
  appearDelay: number;
  speed: number;
  revealZ: number;
  laneX: number;
  running: boolean;
  isDecoy?: boolean;
  coatColor?: number;
  hasGlasses?: boolean;
}

export interface FloorPlan {
  floor: number;
  type: FloorEventType;
  stop: boolean;
  entities: ActiveEntitySpec[];
  potentialHumans: number;
  zone: 0 | 1 | 2 | 3;
  moodNote?: string;
}

export interface EncounterRecord {
  floor: number;
  eventType: FloorEventType;
  savedOnFloor: number;
  missedOnFloor: number;
  outcome: 'saved' | 'blocked' | 'empty' | 'missed' | 'breached' | 'mood_allowed';
  breachEntity?: ActiveEntitySpec;
}

export type EndingType =
  | 'perfect'
  | 'escaped'
  | 'breached'
  | 'mood_chaos'
  | 'mood_master';

export interface SaveData {
  bestSaved: number;
  totalRuns: number;
  totalEscapes: number;
  perfectClears: number;
  moodClears: number;
  discovered: string[];
  muted: boolean;
  reduceScare: boolean;
  lang: Lang;
}

export interface RunSummary {
  ending: EndingType;
  mode: GameMode;
  seed: string;
  floorReached: number;
  savedCount: number;
  totalPotential: number;
  missedHumans: number;
  blockedThreats: number;
  missedL2: boolean;
  durationSec: number;
  breachEntity?: ActiveEntitySpec;
  moodRuleId?: string;
  moodScore?: number;
  moodNoteKey?: string;
  records: EncounterRecord[];
  isNewBest: boolean;
}
