export type MealSlot = 'lunch' | 'dinner';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type Appliance = 'pan' | 'pot' | 'oven' | 'airfryer' | 'microwave' | 'blender';

export type Category = 'everyday' | 'czech' | 'quick' | 'fitness';

export type DietaryFilter =
  | 'gluten_free'
  | 'lactose_free'
  | 'nut_free'
  | 'vegetarian'
  | 'no_mushrooms'
  | 'no_fish'
  | 'kid_friendly';

export type ThemeWeekId = 'greek' | 'italian' | 'asian' | 'mexican' | 'american' | 'czech';

export type Aisle =
  | 'produce'
  | 'meat'
  | 'dairy'
  | 'bakery'
  | 'pantry'
  | 'spices'
  | 'frozen';

export type StoreId = 'lidl' | 'kaufland' | 'albert' | 'billa' | 'tesco' | 'penny' | 'rohlik';

export interface Ingredient {
  name: string;
  amount: number; // per 1 serving
  unit: string;
  aisle: Aisle;
  priceCzk: number; // regular Czech average price per 1 serving
}

export interface CookStep {
  text: string;
  timerMin?: number;
}

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Recipe {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  categories: Category[];
  themes?: ThemeWeekId[];
  mealTypes: MealSlot[];
  prepMin: number;
  appliances: Appliance[];
  macros: Macros;
  tags: string[];
  ingredients: Ingredient[];
  prepSteps?: string[];
  steps: CookStep[];
  chefTip?: string;
  isCustom?: boolean;
  isGenerated?: boolean;
  dealSourceNames?: string[];
}

export interface LiveDeal {
  id: string;
  shop: string; // e.g. "Lidl", "Kaufland", "BILLA"
  storeId: StoreId | 'other';
  name: string;
  priceRaw: string; // e.g. "99,90 Kč / 1 kg"
  priceNum: number; // numeric price e.g. 99.9
  unitAmount: number; // normalized quantity in base unit (g, ml, ks)
  baseUnit: 'g' | 'ml' | 'ks';
  unitPricePerBase: number; // Kč per 1 g, 1 ml, or 1 ks
  discountPct: string; // e.g. "–41 %"
  validity: string; // e.g. "čt 17. 12. – čt 24. 12."
  matchedKeys: string[]; // normalized ingredient keywords this deal covers
}

export interface LiveFlyer {
  shop: string;
  title: string;
  url: string;
  detectedTheme?: ThemeWeekId;
}

export interface DealsCache {
  fetchedAt: number;
  isLive: boolean;
  store: StoreId;
  deals: LiveDeal[];
  flyers: LiveFlyer[];
  detectedThemes: ThemeWeekId[];
}

export interface UserPreferences {
  onboarded: boolean;
  servings: number;
  weeklyBudgetCzk: number;
  store: StoreId;
  selectedStores?: StoreId[];
  cookDays: DayKey[];
  planLunches: boolean;
  planDinners: boolean;
  appliances: Appliance[];
  preferredCategories: Category[];
  activeThemeOverride?: ThemeWeekId | null;
  geminiApiKey?: string;
  mealPrepTwoDays?: boolean;
  darkMode?: boolean;
  dietaryFilters?: DietaryFilter[];
}

export interface DayPlanEntry {
  lunch?: string;
  dinner?: string;
  lunchServings?: number;
  dinnerServings?: number;
  lunchLeftoverFrom?: DayKey;
  dinnerLeftoverFrom?: DayKey;
}

export interface WeekPlan {
  generatedAt: number;
  days: Record<DayKey, DayPlanEntry>;
}

export interface TasteProfile {
  liked: string[];
  disliked: string[];
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  amount: string;
  aisle: Aisle;
  priceCzk: number;
  checked: boolean;
}

export interface ShoppingState {
  checkedKeys: string[];
  pantryKeys: string[];
  customItems: CustomShoppingItem[];
}

export interface AggregatedShoppingItem {
  key: string;
  name: string;
  amount: number;
  unit: string;
  aisle: Aisle;
  priceCzk: number;
  regularPriceCzk: number;
  matchedDeal?: LiveDeal;
  packHint?: string; // e.g. "běžně ~169 Kč / 1 kg"
  usedIn: string[];
}

export type ActiveTab = 'plan' | 'deals' | 'list' | 'swipe' | 'recipes' | 'settings';
