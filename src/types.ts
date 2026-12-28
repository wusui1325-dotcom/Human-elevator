export type Lang = 'zh-Hant' | 'zh-Hans' | 'en' | 'ja';

export type GameMode = 'standard' | 'daily' | 'mood';

export type GamePhase =
  | 'title'
  | 'descending'
  | 'opening'
  | 'active'
  | 'closing'
  | 'post_close_stall'
  | 'stowaway'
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
  | 'raincoat'
  | 'chef'
  | 'mother'
  | 'priest'
  | 'firefighter'
  | 'bride';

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
  | 'surgical_staple'
  | 'bride_veil'
  | 'fake_elderly'
  | 'swaddled_thing'
  | 'smiling_butcher'
  | 'corrupted_priest';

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
  | 'tv_static'
  | 'door_peeker'
  | 'plague_butcher'
  | 'bell_wraith'
  | 'skin_crawler';

export type EntityVariant = HumanVariant | MimicVariant | MonsterVariant;

export type SpawnOrigin = 'corridor' | 'door_l2' | 'door_r2' | 'ceiling' | 'door_crack';

export type FloorEventType =
  | 'human'
  | 'human_l2'
  | 'human_pair'
  | 'human_trio'
  | 'mixed_pair'
  | 'mixed_trio'
  | 'mimic'
  | 'mimic_l2'
  | 'monster'
  | 'ambush_ceiling'
  | 'ambush_r2'
  | 'double_ambush'
  | 'chase'
  | 'false_chase'
  | 'zero_frame_scare'
  | 'blackout_rush'
  | 'jammed_door'
  | 'sensor_rebound'
  | 'strobe_stalker'
  | 'blackout_swap'
  | 'listen_freeze'
  | 'silent_ambush'
  | 'fake_lobby'
  | 'stowaway_betrayal'
  | 'ceiling_crawler'
  | 'blood_fog_rush'
  | 'bait_and_switch'
  | 'double_mimic';

export type CorridorAnomaly = 'none' | 'ceiling_crawl' | 'blood_fog' | 'wall_eyes' | 'ghost_loop';

export type SilentAmbushOutcome = 'ceiling_snap' | 'peeker_flash' | 'late_survivor';

export type ShaftEventType = 'none' | 'cable_drop' | 'roof_scratch' | 'subliminal_glitch' | 'ceiling_peek';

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
  isActor?: boolean;
  isFrameZero?: boolean;
  isCursedL2?: boolean;
  lungeSpeed?: number;
  coatColor?: number;
  hasGlasses?: boolean;
  // Uncanny tells & specialized horror behaviors
  noShadow?: boolean;
  silentSteps?: boolean;
  isStrobeStalker?: boolean;
  isListener?: boolean;
  hiddenUntilBlackout?: boolean;
  upsideDown?: boolean;
  isStowaway?: boolean;
}

export interface FloorPlan {
  floor: number;
  type: FloorEventType;
  stop: boolean;
  entities: ActiveEntitySpec[];
  potentialHumans: number;
  zone: 0 | 1 | 2 | 3;
  hasBlackout?: boolean;
  blackoutAt?: number;
  moodNote?: string;
  // Special horror mechanics for non-repetitive floors
  jamHits?: number;
  hasRebound?: boolean;
  isStrobeFloor?: boolean;
  isListenFloor?: boolean;
  listenDuration?: number;
  isFakeLobby?: boolean;
  fakeLobbyBreakAt?: number;
  silentOutcome?: SilentAmbushOutcome;
  silentDelay?: number;
  shaftEventBefore?: ShaftEventType;
  anomaly?: CorridorAnomaly;
  cursedButtonText?: boolean;
  stowawayVariant?: MimicVariant;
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
