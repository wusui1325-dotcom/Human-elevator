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
  | 'jogger';

export type MimicVariant =
  | 'spiral_face'
  | 'neck_snap'
  | 'wide_grin'
  | 'hollow_eyes'
  | 'long_arms'
  | 'false_runner';

export type MonsterVariant =
  | 'tall_shadow'
  | 'ceiling_drop'
  | 'door_breach'
  | 'quad_sprint'
  | 'red_floater'
  | 'split_twitch'
  | 'giant_eye'
  | 'chaser_brute';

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
  /** 'accept_match' means matching entities MUST board for bonus & non-matching rejected, or free judgment. */
  targetHint: 'bonus_suit' | 'reject_runners' | 'allow_mimic_once' | 'keep_quiet' | 'allow_glasses' | 'allow_blue';
  targetCount: number;
}

export interface ActiveEntitySpec {
  id: string;
  category: EntityCategory;
  variant: EntityVariant;
  /** Visual base disguise when mimic appears human at distance */
  disguiseAs?: HumanVariant;
  origin: SpawnOrigin;
  /** Start Z coordinate (negative = deeper down corridor) */
  startZ: number;
  /** Delay after doors are 100% open before moving/appearing */
  appearDelay: number;
  /** Walking/sprinting speed in meters per second */
  speed: number;
  /** Distance from door at which mimic reveals anomaly */
  revealZ: number;
  /** Lateral lane offset */
  laneX: number;
  /** Whether entity looks panicked / runs */
  running: boolean;
  /** Is this a decoy leading a chase */
  isDecoy?: boolean;
  /** Optional outfit accent override for mood mode clarity */
  coatColor?: number;
  hasGlasses?: boolean;
}

export interface FloorPlan {
  floor: number;
  type: FloorEventType;
  /** Whether the elevator stops and opens doors here */
  stop: boolean;
  entities: ActiveEntitySpec[];
  /** Number of real humans that can be rescued on this floor */
  potentialHumans: number;
  /** Corridor mood zone */
  zone: 0 | 1 | 2 | 3;
  /** For mood mode: optional floor whim badge */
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
