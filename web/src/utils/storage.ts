import type { DealsCache, Recipe, ShoppingState, TasteProfile, UserPreferences, WeekPlan } from '../types';
import { DEFAULT_PREFERENCES } from '../data/constants';

export const APP_VERSION = '1.5.2';
export const APP_BUILD = 12;

const KEYS = {
  prefs: 'mnamplan_prefs_v1',
  plan: 'mnamplan_plan_v1',
  taste: 'mnamplan_taste_v1',
  shopping: 'mnamplan_shopping_v1',
  customRecipes: 'mnamplan_custom_recipes_v1',
  deals: 'mnamplan_deals_v1',
  photoOverrides: 'mnamplan_photo_overrides_v1',
};

export interface OtaStatusPayload {
  status: 'idle' | 'checking' | 'up-to-date' | 'downloading' | 'ready' | 'error';
  version?: string;
  build?: number;
  message?: string;
}

declare global {
  interface Window {
    AndroidBridge?: {
      shareText: (title: string, text: string) => void;
      haptic: () => void;
      fetchLiveDeals?: (storeSlug: string, callbackId: string) => void;
      callGemini?: (apiKey: string, prompt: string, callbackId: string) => void;
      searchFoodPhotos?: (query: string, callbackId: string) => void;
      setTheme?: (isDark: boolean) => void;
      checkOtaUpdate?: () => void;
      reloadApp?: () => void;
      getOtaInfo?: () => string;
    };
    __mnamOnDeals?: (callbackId: string, jsonStr: string) => void;
    __mnamOnOtaStatus?: (jsonStr: string) => void;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or restricted
  }
}

export function loadPreferences(): UserPreferences {
  return { ...DEFAULT_PREFERENCES, ...readJson<Partial<UserPreferences>>(KEYS.prefs, {}) };
}

export function savePreferences(prefs: UserPreferences): void {
  writeJson(KEYS.prefs, prefs);
}

export function loadWeekPlan(): WeekPlan | null {
  return readJson<WeekPlan | null>(KEYS.plan, null);
}

export function saveWeekPlan(plan: WeekPlan): void {
  writeJson(KEYS.plan, plan);
}

export function loadTaste(): TasteProfile {
  return readJson<TasteProfile>(KEYS.taste, { liked: [], disliked: [] });
}

export function saveTaste(taste: TasteProfile): void {
  writeJson(KEYS.taste, taste);
}

export function loadShopping(): ShoppingState {
  return readJson<ShoppingState>(KEYS.shopping, {
    checkedKeys: [],
    pantryKeys: [],
    customItems: [],
  });
}

export function saveShopping(state: ShoppingState): void {
  writeJson(KEYS.shopping, state);
}

export function loadCustomRecipes(): Recipe[] {
  return readJson<Recipe[]>(KEYS.customRecipes, []);
}

export function saveCustomRecipes(recipes: Recipe[]): void {
  writeJson(KEYS.customRecipes, recipes);
}

export function loadDealsCache(): DealsCache | null {
  return readJson<DealsCache | null>(KEYS.deals, null);
}

export function saveDealsCache(cache: DealsCache): void {
  writeJson(KEYS.deals, cache);
}

export function loadPhotoOverrides(): Record<string, string> {
  return readJson<Record<string, string>>(KEYS.photoOverrides, {});
}

export function savePhotoOverrides(map: Record<string, string>): void {
  writeJson(KEYS.photoOverrides, map);
}

export function triggerHaptic(): void {
  try {
    if (window.AndroidBridge?.haptic) {
      window.AndroidBridge.haptic();
    } else if (navigator.vibrate) {
      navigator.vibrate(12);
    }
  } catch {
    // ignore
  }
}

export async function shareShoppingList(title: string, text: string): Promise<'native' | 'clipboard'> {
  if (window.AndroidBridge?.shareText) {
    window.AndroidBridge.shareText(title, text);
    return 'native';
  }
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'native';
    } catch {
      // fall through to clipboard
    }
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
  return 'clipboard';
}

export interface MnamPlanBackup {
  app: 'MnamPlan';
  schemaVersion: number;
  exportedAt: string;
  version: string;
  prefs: UserPreferences;
  plan: WeekPlan | null;
  taste: TasteProfile;
  shopping: ShoppingState;
  customRecipes: Recipe[];
  photoOverrides: Record<string, string>;
}

export function exportAllBackupJson(): string {
  const payload: MnamPlanBackup = {
    app: 'MnamPlan',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    version: APP_VERSION,
    prefs: loadPreferences(),
    plan: loadWeekPlan(),
    taste: loadTaste(),
    shopping: loadShopping(),
    customRecipes: loadCustomRecipes(),
    photoOverrides: loadPhotoOverrides(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllBackupJson(raw: string): { ok: boolean; error?: string; recipesCount?: number } {
  try {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: false, error: 'Soubor nebo text zálohy je prázdný.' };
    }
    const parsed = JSON.parse(trimmed) as Partial<MnamPlanBackup>;
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'MnamPlan') {
      return { ok: false, error: 'Toto nevypadá jako platná záloha z aplikace MňamPlán.' };
    }
    if (parsed.prefs && typeof parsed.prefs === 'object') {
      savePreferences({ ...DEFAULT_PREFERENCES, ...parsed.prefs });
    }
    if (parsed.plan && typeof parsed.plan === 'object' && parsed.plan.days) {
      saveWeekPlan(parsed.plan);
    }
    if (parsed.taste && typeof parsed.taste === 'object') {
      saveTaste({
        liked: Array.isArray(parsed.taste.liked) ? parsed.taste.liked : [],
        disliked: Array.isArray(parsed.taste.disliked) ? parsed.taste.disliked : [],
      });
    }
    if (parsed.shopping && typeof parsed.shopping === 'object') {
      saveShopping({
        checkedKeys: Array.isArray(parsed.shopping.checkedKeys) ? parsed.shopping.checkedKeys : [],
        pantryKeys: Array.isArray(parsed.shopping.pantryKeys) ? parsed.shopping.pantryKeys : [],
        customItems: Array.isArray(parsed.shopping.customItems) ? parsed.shopping.customItems : [],
      });
    }
    const customList = Array.isArray(parsed.customRecipes) ? parsed.customRecipes : [];
    saveCustomRecipes(customList);
    if (parsed.photoOverrides && typeof parsed.photoOverrides === 'object') {
      savePhotoOverrides(parsed.photoOverrides);
    }
    return { ok: true, recipesCount: customList.length };
  } catch {
    return { ok: false, error: 'Nepodařilo se přečíst JSON zálohu. Zkontroluj, že je soubor celý.' };
  }
}

export function downloadJsonFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

