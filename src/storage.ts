import type { Lang, SaveData } from './types';

const STORAGE_KEY = 'human_elevator_save_v1';

const DEFAULT_SAVE: SaveData = {
  bestSaved: 0,
  totalRuns: 0,
  totalEscapes: 0,
  perfectClears: 0,
  moodClears: 0,
  discovered: [],
  muted: false,
  reduceScare: false,
  lang: 'zh-Hant',
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, discovered: [] };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validLangs: Lang[] = ['zh-Hant', 'zh-Hans', 'en', 'ja'];
    return {
      bestSaved: typeof parsed.bestSaved === 'number' ? parsed.bestSaved : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      totalEscapes: typeof parsed.totalEscapes === 'number' ? parsed.totalEscapes : 0,
      perfectClears: typeof parsed.perfectClears === 'number' ? parsed.perfectClears : 0,
      moodClears: typeof parsed.moodClears === 'number' ? parsed.moodClears : 0,
      discovered: Array.isArray(parsed.discovered) ? [...new Set(parsed.discovered)] : [],
      muted: Boolean(parsed.muted),
      reduceScare: Boolean(parsed.reduceScare),
      lang: validLangs.includes(parsed.lang as Lang) ? (parsed.lang as Lang) : 'zh-Hant',
    };
  } catch {
    return { ...DEFAULT_SAVE, discovered: [] };
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}
