import type {
  AggregatedShoppingItem,
  DayKey,
  DayPlanEntry,
  LiveDeal,
  MealSlot,
  Recipe,
  ShoppingState,
  StoreId,
  TasteProfile,
  ThemeWeekId,
  UserPreferences,
  WeekPlan,
} from '../types';
import { AISLES, DAYS, STORES } from '../data/constants';
import { computeIngredientRealPrice, getPackHint, getRecipeDealsSummary } from './deals';
import { matchesDietaryFilters } from './dietary';

export function getRecipePricePerServing(
  recipe: Recipe,
  store: StoreId,
  deals: LiveDeal[] = [],
  allowedStores?: StoreId[]
): number {
  const mult = STORES[store]?.multiplier ?? 1;
  let sum = 0;
  for (const ing of recipe.ingredients) {
    sum += computeIngredientRealPrice(ing, 1, mult, deals, store, allowedStores).priceCzk;
  }
  return Math.max(15, Math.round(sum));
}

export function getRecipeRegularPricePerServing(recipe: Recipe, store: StoreId): number {
  const mult = STORES[store]?.multiplier ?? 1;
  const base = recipe.ingredients.reduce((acc, ing) => acc + ing.priceCzk, 0);
  return Math.max(15, Math.round(base * mult));
}

export function matchesAppliances(recipe: Recipe, prefs: UserPreferences): boolean {
  if (prefs.appliances.length === 0) return true;
  return recipe.appliances.every((a) => prefs.appliances.includes(a));
}

export function scoreRecipe(
  recipe: Recipe,
  slot: MealSlot,
  prefs: UserPreferences,
  taste: TasteProfile,
  maxCostPerMeal: number,
  deals: LiveDeal[] = [],
  options?: { promoMode?: boolean; themeWeek?: ThemeWeekId | null }
): number {
  let score = 50;

  if (taste.liked.includes(recipe.id)) score += 35;
  if (taste.disliked.includes(recipe.id)) score -= 120;

  const catOverlap = recipe.categories.filter((c) => prefs.preferredCategories.includes(c)).length;
  score += catOverlap * 14;

  if (recipe.mealTypes.includes(slot)) score += 12;
  if (slot === 'dinner' && recipe.prepMin <= 25) score += 10;
  if (slot === 'lunch' && recipe.categories.includes('czech')) score += 6;

  // Boost recipes matching currently discounted ingredients in the user's store
  if (deals.length > 0) {
    const { matchedDeals, storeMatches } = getRecipeDealsSummary(recipe, deals, prefs.store);
    const dealBoost = options?.promoMode ? 24 : 9;
    score += storeMatches * dealBoost + Math.max(0, matchedDeals.length - storeMatches) * (dealBoost * 0.4);
  }

  // Strong boost if a thematic week (e.g., Řecký týden v Lidlu) is active!
  if (options?.themeWeek && recipe.themes?.includes(options.themeWeek)) {
    score += options.promoMode ? 65 : 42;
  }

  const cost = getRecipePricePerServing(recipe, prefs.store, deals) * prefs.servings;
  if (cost <= maxCostPerMeal) {
    score += 14;
  } else {
    const overRatio = (cost - maxCostPerMeal) / Math.max(1, maxCostPerMeal);
    score -= Math.min(35, overRatio * 40);
  }

  score += Math.random() * 22;
  return score;
}

export function getCandidatePool(
  allRecipes: Recipe[],
  prefs: UserPreferences,
  taste: TasteProfile
): Recipe[] {
  const byDiet = allRecipes.filter((r) => matchesDietaryFilters(r, prefs.dietaryFilters));
  const dietPool = byDiet.length > 0 ? byDiet : allRecipes;
  const byAppliance = dietPool.filter((r) => matchesAppliances(r, prefs));
  const pool = byAppliance.length > 0 ? byAppliance : dietPool;
  const nonDisliked = pool.filter((r) => !taste.disliked.includes(r.id));
  return nonDisliked.length >= 2 ? nonDisliked : pool;
}

export function generateWeekPlan(
  allRecipes: Recipe[],
  prefs: UserPreferences,
  taste: TasteProfile,
  deals: LiveDeal[] = [],
  options?: { promoMode?: boolean; themeWeek?: ThemeWeekId | null }
): WeekPlan {
  const pool = getCandidatePool(allRecipes, prefs, taste);
  const activeSlotsCount =
    prefs.cookDays.length * ((prefs.planLunches ? 1 : 0) + (prefs.planDinners ? 1 : 0));
  const maxCostPerMeal =
    activeSlotsCount > 0 ? prefs.weeklyBudgetCzk / activeSlotsCount : prefs.weeklyBudgetCzk / 7;

  const days = {} as Record<DayKey, DayPlanEntry>;
  const usedCounts = new Map<string, number>();
  const mealPrep = Boolean(prefs.mealPrepTwoDays);

  let prevCookDayKey: DayKey | null = null;
  let pairCount = 0;

  for (const d of DAYS) {
    const entry: DayPlanEntry = {};
    if (prefs.cookDays.includes(d.key)) {
      const reusePrev = mealPrep && prevCookDayKey !== null && pairCount % 2 === 1;
      const slots: MealSlot[] = [];
      if (prefs.planLunches) slots.push('lunch');
      if (prefs.planDinners) slots.push('dinner');

      if (reusePrev && prevCookDayKey) {
        const prevEntry = days[prevCookDayKey];
        if (prefs.planLunches && prevEntry?.lunch) {
          entry.lunch = prevEntry.lunch;
          entry.lunchLeftoverFrom = prevCookDayKey;
        }
        if (prefs.planDinners && prevEntry?.dinner) {
          entry.dinner = prevEntry.dinner;
          entry.dinnerLeftoverFrom = prevCookDayKey;
        }
      } else {
        for (const slot of slots) {
          const ranked = [...pool].sort((a, b) => {
            const penaltyA = (usedCounts.get(a.id) ?? 0) * 65;
            const penaltyB = (usedCounts.get(b.id) ?? 0) * 65;
            return (
              scoreRecipe(b, slot, prefs, taste, maxCostPerMeal, deals, options) -
              penaltyB -
              (scoreRecipe(a, slot, prefs, taste, maxCostPerMeal, deals, options) - penaltyA)
            );
          });

          const chosen = ranked[0];
          if (chosen) {
            entry[slot] = chosen.id;
            usedCounts.set(chosen.id, (usedCounts.get(chosen.id) ?? 0) + 1);
          }
        }
      }

      prevCookDayKey = d.key;
      pairCount++;
    }
    days[d.key] = entry;
  }

  return {
    generatedAt: Date.now(),
    days,
  };
}

export function pickQuickSwap(
  currentId: string | undefined,
  slot: MealSlot,
  allRecipes: Recipe[],
  prefs: UserPreferences,
  taste: TasteProfile,
  currentlyPlannedIds: Set<string>,
  deals: LiveDeal[] = []
): Recipe | null {
  const pool = getCandidatePool(allRecipes, prefs, taste).filter((r) => r.id !== currentId);
  if (pool.length === 0) return null;

  const unused = pool.filter((r) => !currentlyPlannedIds.has(r.id));
  const candidates = unused.length > 0 ? unused : pool;
  const ranked = [...candidates].sort(
    (a, b) => scoreRecipe(b, slot, prefs, taste, 220, deals) - scoreRecipe(a, slot, prefs, taste, 220, deals)
  );
  return ranked[0] ?? null;
}

export function buildShoppingList(
  plan: WeekPlan,
  allRecipes: Recipe[],
  prefs: UserPreferences,
  deals: LiveDeal[] = []
): AggregatedShoppingItem[] {
  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const mult = STORES[prefs.store]?.multiplier ?? 1;
  const agg = new Map<string, AggregatedShoppingItem>();

  for (const d of DAYS) {
    const entry = plan.days[d.key];
    if (!entry) continue;
    const itemsToProcess: { id?: string; servings: number }[] = [
      { id: entry.lunch, servings: entry.lunchServings ?? prefs.servings },
      { id: entry.dinner, servings: entry.dinnerServings ?? prefs.servings },
    ];

    for (const item of itemsToProcess) {
      if (!item.id) continue;
      const recipe = recipeMap.get(item.id);
      if (!recipe) continue;

      for (const ing of recipe.ingredients) {
        const key = `${ing.name.toLowerCase().trim()}__${ing.unit.toLowerCase().trim()}`;
        const existing = agg.get(key);
        const scaledAmount = ing.amount * item.servings;
        const pricing = computeIngredientRealPrice(
          ing,
          item.servings,
          mult,
          deals,
          prefs.store,
          prefs.selectedStores
        );

        if (existing) {
          existing.amount = Math.round((existing.amount + scaledAmount) * 100) / 100;
          existing.priceCzk += pricing.priceCzk;
          existing.regularPriceCzk += pricing.regularPriceCzk;
          if (!existing.matchedDeal && pricing.deal) {
            existing.matchedDeal = pricing.deal;
          }
          if (!existing.usedIn.includes(recipe.name)) {
            existing.usedIn.push(recipe.name);
          }
        } else {
          agg.set(key, {
            key,
            name: ing.name,
            amount: Math.round(scaledAmount * 100) / 100,
            unit: ing.unit,
            aisle: ing.aisle,
            priceCzk: pricing.priceCzk,
            regularPriceCzk: pricing.regularPriceCzk,
            matchedDeal: pricing.deal,
            packHint: getPackHint(ing.name),
            usedIn: [recipe.name],
          });
        }
      }
    }
  }

  const aisleOrder = new Map(AISLES.map((a) => [a.id, a.order]));
  return [...agg.values()]
    .map((x) => ({
      ...x,
      priceCzk: Math.max(2, Math.round(x.priceCzk)),
      regularPriceCzk: Math.max(2, Math.round(x.regularPriceCzk)),
    }))
    .sort((a, b) => {
      const oa = aisleOrder.get(a.aisle) ?? 99;
      const ob = aisleOrder.get(b.aisle) ?? 99;
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name, 'cs');
    });
}

export function formatAmount(amount: number, unit: string): string {
  const rounded = Math.round(amount * 10) / 10;
  if (unit === 'g' && rounded >= 1000) {
    const kg = Math.round((rounded / 1000) * 100) / 100;
    return `${String(kg).replace('.', ',')} kg`;
  }
  if (unit === 'ml' && rounded >= 1000) {
    const l = Math.round((rounded / 1000) * 100) / 100;
    return `${String(l).replace('.', ',')} l`;
  }
  if (rounded === 0.5) return `½ ${unit}`;
  if (rounded === 0.25) return `¼ ${unit}`;
  if (rounded === 1.5) return `1,5 ${unit}`;
  return `${String(rounded).replace('.', ',')} ${unit}`;
}

export function formatShareText(
  items: AggregatedShoppingItem[],
  shopping: ShoppingState,
  prefs: UserPreferences
): string {
  const storeName = STORES[prefs.store]?.name ?? 'Obchod';
  const lines: string[] = [`🛒 Nákupní seznam MňamPlán (${storeName})`, ''];
  let total = 0;
  let saved = 0;

  for (const aisle of AISLES) {
    const aisleItems = items.filter(
      (i) => i.aisle === aisle.id && !shopping.pantryKeys.includes(i.key)
    );
    const customInAisle = shopping.customItems.filter((c) => c.aisle === aisle.id);
    if (aisleItems.length === 0 && customInAisle.length === 0) continue;

    lines.push(`${aisle.emoji} ${aisle.label}`);
    for (const item of aisleItems) {
      const checked = shopping.checkedKeys.includes(item.key);
      total += item.priceCzk;
      saved += Math.max(0, item.regularPriceCzk - item.priceCzk);
      const promoTag = item.matchedDeal ? ` [AKCE ${item.matchedDeal.shop}: ${item.matchedDeal.priceRaw}]` : '';
      lines.push(
        `${checked ? '☑' : '☐'} ${item.name} — ${formatAmount(item.amount, item.unit)} (~${item.priceCzk} Kč)${promoTag}`
      );
    }
    for (const ci of customInAisle) {
      total += ci.priceCzk;
      lines.push(`${ci.checked ? '☑' : '☐'} ${ci.name}${ci.amount ? ` — ${ci.amount}` : ''}`);
    }
    lines.push('');
  }

  lines.push(`💰 Odhad celkem: cca ${Math.round(total)} Kč`);
  if (saved > 0) {
    lines.push(`🔥 Úspora díky akcím: ~${Math.round(saved)} Kč`);
  }
  return lines.join('\n');
}

export function computePlanStats(
  plan: WeekPlan,
  allRecipes: Recipe[],
  prefs: UserPreferences,
  deals: LiveDeal[] = []
): { totalCzk: number; savedCzk: number; mealCount: number; avgKcal: number; avgProtein: number } {
  const map = new Map(allRecipes.map((r) => [r.id, r]));
  let mealCount = 0;
  let kcalSum = 0;
  let proteinSum = 0;

  for (const d of DAYS) {
    const entry = plan.days[d.key];
    if (!entry) continue;
    const ids: (string | undefined)[] = [entry.lunch, entry.dinner];
    for (const id of ids) {
      if (!id) continue;
      const r = map.get(id);
      if (!r) continue;
      kcalSum += r.macros.kcal;
      proteinSum += r.macros.protein;
      mealCount++;
    }
  }

  const shopItems = buildShoppingList(plan, allRecipes, prefs, deals);
  const totalCzk = shopItems.reduce((acc, i) => acc + i.priceCzk, 0);
  const regularTotal = shopItems.reduce((acc, i) => acc + i.regularPriceCzk, 0);

  return {
    totalCzk,
    savedCzk: Math.max(0, regularTotal - totalCzk),
    mealCount,
    avgKcal: mealCount > 0 ? Math.round(kcalSum / mealCount) : 0,
    avgProtein: mealCount > 0 ? Math.round(proteinSum / mealCount) : 0,
  };
}
