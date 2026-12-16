import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarDays, Flame, ShoppingBasket, Tag } from 'lucide-react';
import type {
  ActiveTab,
  Aisle,
  DayKey,
  DealsCache,
  MealSlot,
  Recipe,
  ShoppingState,
  StoreId,
  TasteProfile,
  ThemeWeekId,
  UserPreferences,
  WeekPlan,
} from './types';
import { BUILTIN_RECIPES } from './data/recipes';
import { DAYS, STORES, THEME_WEEKS } from './data/constants';
import {
  importAllBackupJson,
  loadCustomRecipes,
  loadDealsCache,
  loadPhotoOverrides,
  loadPreferences,
  loadShopping,
  loadTaste,
  loadWeekPlan,
  type OtaStatusPayload,
  saveCustomRecipes,
  saveDealsCache,
  savePhotoOverrides,
  savePreferences,
  saveShopping,
  saveTaste,
  saveWeekPlan,
  triggerHaptic,
} from './utils/storage';
import { createSnapshotDeals, fetchLiveDealsFromAndroid } from './utils/deals';
import { matchesDietaryFilters } from './utils/dietary';
import { buildShoppingList, generateWeekPlan, pickQuickSwap } from './utils/planner';
import { Onboarding } from './components/Onboarding';
import { WeekPlanView } from './components/WeekPlanView';
import { DealsView } from './components/DealsView';
import { ShoppingListView } from './components/ShoppingListView';
import { SwipeView } from './components/SwipeView';
import { RecipesView } from './components/RecipesView';
import { SettingsView } from './components/SettingsView';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { SwapPickerModal } from './components/SwapPickerModal';

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() => loadCustomRecipes());
  const [taste, setTaste] = useState<TasteProfile>(() => loadTaste());
  const [shopping, setShopping] = useState<ShoppingState>(() => loadShopping());
  const [dealsCache, setDealsCache] = useState<DealsCache>(
    () => loadDealsCache() ?? createSnapshotDeals(loadPreferences().store)
  );
  const [dealsLoading, setDealsLoading] = useState(false);
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, string>>(() => loadPhotoOverrides());

  const allRecipes = useMemo(
    () =>
      [...customRecipes, ...BUILTIN_RECIPES].map((r) =>
        photoOverrides[r.id] ? { ...r, image: photoOverrides[r.id] } : r
      ),
    [customRecipes, photoOverrides]
  );

  const [plan, setPlan] = useState<WeekPlan>(() => {
    const existing = loadWeekPlan();
    if (existing) return existing;
    return generateWeekPlan(
      [...loadCustomRecipes(), ...BUILTIN_RECIPES],
      loadPreferences(),
      loadTaste(),
      (loadDealsCache() ?? createSnapshotDeals(loadPreferences().store)).deals
    );
  });

  const [tab, setTab] = useState<ActiveTab>('plan');
  const [detailState, setDetailState] = useState<{ recipe: Recipe; servings: number } | null>(null);
  const [swapTarget, setSwapTarget] = useState<{ day: DayKey; slot: MealSlot } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [otaState, setOtaState] = useState<OtaStatusPayload>({ status: 'idle' });
  const [showIosTip, setShowIosTip] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined' || window.AndroidBridge) return false;
      if (localStorage.getItem('mnamplan_ios_tip_dismissed') === '1') return false;
      const ua = navigator.userAgent || '';
      const isIos = /iPhone|iPad|iPod/i.test(ua);
      const isStandalone =
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
        window.matchMedia?.('(display-mode: standalone)').matches;
      return isIos && !isStandalone;
    } catch {
      return false;
    }
  });
  const mainRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  // Sync Dark Mode theme to DOM, PWA theme-color meta tag, and native Android system bars
  useEffect(() => {
    const isDark = Boolean(prefs.darkMode);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#181310' : '#FFF8EE');
    }
    try {
      window.AndroidBridge?.setTheme?.(isDark);
    } catch {
      // ignore
    }
  }, [prefs.darkMode]);

  // Listen to Android OTA updater events
  useEffect(() => {
    window.__mnamOnOtaStatus = (jsonStr: string) => {
      try {
        const parsed = JSON.parse(jsonStr) as OtaStatusPayload;
        setOtaState(parsed);
        if (parsed.status === 'ready') {
          showToast(`Aktualizace v${parsed.version ?? ''} připravena! Klepni na restart.`);
        } else if (parsed.status === 'up-to-date' && parsed.message) {
          showToast(parsed.message);
        }
      } catch {
        // ignore malformed status
      }
    };
    return () => {
      delete window.__mnamOnOtaStatus;
    };
  }, [showToast]);

  const activeStores: StoreId[] = useMemo(
    () => (prefs.selectedStores && prefs.selectedStores.length > 0 ? prefs.selectedStores : [prefs.store]),
    [prefs.selectedStores, prefs.store]
  );

  const strictDeals = useMemo(
    () => dealsCache.deals.filter((d) => d.storeId !== 'other' && activeStores.includes(d.storeId)),
    [dealsCache.deals, activeStores]
  );

  const strictDealsCache: DealsCache = useMemo(
    () => ({ ...dealsCache, deals: strictDeals }),
    [dealsCache, strictDeals]
  );

  const refreshLiveDeals = useCallback(
    async (storesToFetch: StoreId[], silent = false) => {
      setDealsLoading(true);
      const fresh = await fetchLiveDealsFromAndroid(storesToFetch);
      setDealsCache(fresh);
      saveDealsCache(fresh);
      setDealsLoading(false);
      if (!silent) {
        const names = storesToFetch.map((s) => STORES[s]?.name ?? s).join(' + ');
        if (fresh.isLive) {
          const themeMsg =
            fresh.detectedThemes.length > 0
              ? ` · ${THEME_WEEKS[fresh.detectedThemes[0]].emoji} ${THEME_WEEKS[fresh.detectedThemes[0]].title}!`
              : '';
          showToast(`Načteno ${fresh.deals.length} akcí čistě pro ${names}${themeMsg}`);
        } else {
          showToast(`Zobrazen offline přehled pro ${names}`);
        }
      }
    },
    [showToast]
  );

  // Auto-refresh live deals on startup (uses static akce.json feed first, with Android fallback)
  useEffect(() => {
    const hasForeignStore = dealsCache.deals.some(
      (d) => d.storeId === 'other' || !activeStores.includes(d.storeId)
    );
    const stale = !dealsCache.isLive || hasForeignStore || Date.now() - dealsCache.fetchedAt > 4 * 60 * 60 * 1000;
    if (stale) {
      void refreshLiveDeals(activeStores, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist changes
  useEffect(() => savePreferences(prefs), [prefs]);
  useEffect(() => saveWeekPlan(plan), [plan]);
  useEffect(() => saveTaste(taste), [taste]);
  useEffect(() => saveShopping(shopping), [shopping]);
  useEffect(() => saveCustomRecipes(customRecipes), [customRecipes]);
  useEffect(() => savePhotoOverrides(photoOverrides), [photoOverrides]);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [tab]);

  // Android hardware back button handling
  useEffect(() => {
    (window as unknown as { __mnamHandleBack?: () => boolean }).__mnamHandleBack = () => {
      if (detailState) {
        setDetailState(null);
        return true;
      }
      if (swapTarget) {
        setSwapTarget(null);
        return true;
      }
      if (tab !== 'plan') {
        setTab('plan');
        return true;
      }
      return false;
    };
  }, [detailState, swapTarget, tab]);

  const activeTheme: ThemeWeekId | null =
    prefs.activeThemeOverride !== undefined && prefs.activeThemeOverride !== null
      ? prefs.activeThemeOverride
      : dealsCache.detectedThemes[0] ?? null;

  const shoppingItems = useMemo(
    () => buildShoppingList(plan, allRecipes, prefs, strictDeals),
    [plan, allRecipes, prefs, strictDeals]
  );

  const remainingBuyCount = useMemo(() => {
    const mainLeft = shoppingItems.filter(
      (i) => !shopping.pantryKeys.includes(i.key) && !shopping.checkedKeys.includes(i.key)
    ).length;
    const customLeft = shopping.customItems.filter((c) => !c.checked).length;
    return mainLeft + customLeft;
  }, [shoppingItems, shopping]);

  const handleCompleteOnboarding = (nextPrefs: UserPreferences) => {
    const normalized: UserPreferences = { ...nextPrefs, selectedStores: [nextPrefs.store] };
    setPrefs(normalized);
    const freshPlan = generateWeekPlan(allRecipes, normalized, taste, strictDeals, {
      promoMode: true,
      themeWeek: activeTheme,
    });
    setPlan(freshPlan);
    setShopping((s) => ({ ...s, checkedKeys: [] }));
    setTab('plan');
    showToast('Tvůj týdenní jídelníček je připraven!');
    void refreshLiveDeals([normalized.store], true);
  };

  const handleRegenerateWeek = () => {
    const freshPlan = generateWeekPlan(allRecipes, prefs, taste, strictDeals, {
      promoMode: false,
      themeWeek: activeTheme,
    });
    setPlan(freshPlan);
    setShopping((s) => ({ ...s, checkedKeys: [] }));
    setTab('plan');
    showToast('Vygenerován nový týdenní jídelníček!');
  };

  const handlePlanFromDeals = (themeOverride?: ThemeWeekId | null, extraRecipes?: Recipe[]) => {
    const targetTheme = themeOverride !== undefined ? themeOverride : activeTheme;
    let poolRecipes = allRecipes;
    if (extraRecipes && extraRecipes.length > 0) {
      const existingIds = new Set(customRecipes.map((r) => r.id));
      const newOnes = extraRecipes.filter((r) => !existingIds.has(r.id));
      if (newOnes.length > 0) {
        setCustomRecipes((prev) => [...newOnes, ...prev]);
        poolRecipes = [...newOnes, ...allRecipes];
      }
    }
    const freshPlan = generateWeekPlan(poolRecipes, prefs, taste, strictDeals, {
      promoMode: true,
      themeWeek: targetTheme,
    });
    setPlan(freshPlan);
    setShopping((s) => ({ ...s, checkedKeys: [] }));
    setTab('plan');
    showToast(
      targetTheme
        ? `Naplánováno pro ${THEME_WEEKS[targetTheme].emoji} ${THEME_WEEKS[targetTheme].title} + akce!`
        : `Týden naplánován čistě podle akcí v ${STORES[prefs.store].name}!`
    );
  };

  const handleSaveGeneratedRecipe = (recipe: Recipe) => {
    setCustomRecipes((prev) => {
      if (prev.some((r) => r.id === recipe.id)) return prev;
      return [recipe, ...prev];
    });
    showToast(`Recept „${recipe.name}“ uložen do kuchařky!`);
  };

  const handleChangeStore = (store: StoreId) => {
    setPrefs((p) => ({ ...p, store, selectedStores: [store] }));
    void refreshLiveDeals([store], false);
  };

  const handleQuickSwap = (day: DayKey, slot: MealSlot) => {
    const usedIds = new Set<string>();
    for (const d of DAYS) {
      const e = plan.days[d.key];
      if (e?.lunch) usedIds.add(e.lunch);
      if (e?.dinner) usedIds.add(e.dinner);
    }
    const currentId = plan.days[day]?.[slot];
    const next = pickQuickSwap(currentId, slot, allRecipes, prefs, taste, usedIds, strictDeals);
    if (!next) return;
    const leftoverField = slot === 'lunch' ? 'lunchLeftoverFrom' : 'dinnerLeftoverFrom';
    const dayIdx = DAYS.findIndex((d) => d.key === day);
    const nextDayKey = dayIdx >= 0 && dayIdx < DAYS.length - 1 ? DAYS[dayIdx + 1].key : null;

    setPlan((prev) => {
      const updatedDays = {
        ...prev.days,
        [day]: {
          ...prev.days[day],
          [slot]: next.id,
          [leftoverField]: undefined,
        },
      };
      if (nextDayKey && updatedDays[nextDayKey]?.[leftoverField] === day) {
        updatedDays[nextDayKey] = {
          ...updatedDays[nextDayKey],
          [slot]: next.id,
        };
      }
      return { ...prev, days: updatedDays };
    });
    showToast(`Vyměněno za: ${next.name}`);
  };

  const handleSetMeal = (day: DayKey, slot: MealSlot, recipeId: string) => {
    const leftoverField = slot === 'lunch' ? 'lunchLeftoverFrom' : 'dinnerLeftoverFrom';
    const dayIdx = DAYS.findIndex((d) => d.key === day);
    const nextDayKey = dayIdx >= 0 && dayIdx < DAYS.length - 1 ? DAYS[dayIdx + 1].key : null;

    setPlan((prev) => {
      const updatedDays = {
        ...prev.days,
        [day]: {
          ...prev.days[day],
          [slot]: recipeId,
          [leftoverField]: undefined,
        },
      };
      if (nextDayKey && updatedDays[nextDayKey]?.[leftoverField] === day) {
        updatedDays[nextDayKey] = {
          ...updatedDays[nextDayKey],
          [slot]: recipeId,
        };
      }
      return { ...prev, days: updatedDays };
    });
  };

  const handleToggleTwoDayPrep = (day: DayKey, slot: MealSlot) => {
    const dayIdx = DAYS.findIndex((d) => d.key === day);
    if (dayIdx < 0 || dayIdx >= DAYS.length - 1) return;
    const nextDay = DAYS[dayIdx + 1];
    const currentRecipeId = plan.days[day]?.[slot];
    if (!currentRecipeId) return;

    const leftoverField = slot === 'lunch' ? 'lunchLeftoverFrom' : 'dinnerLeftoverFrom';
    const servingsField = slot === 'lunch' ? 'lunchServings' : 'dinnerServings';
    const isAlreadyPaired =
      plan.days[nextDay.key]?.[leftoverField] === day &&
      plan.days[nextDay.key]?.[slot] === currentRecipeId;

    if (isAlreadyPaired) {
      // Unpair: pick a fresh different meal for the next day so user gets variety again
      const usedIds = new Set<string>();
      for (const d of DAYS) {
        const e = plan.days[d.key];
        if (e?.lunch) usedIds.add(e.lunch);
        if (e?.dinner) usedIds.add(e.dinner);
      }
      const replacement = pickQuickSwap(currentRecipeId, slot, allRecipes, prefs, taste, usedIds, strictDeals);
      setPlan((prev) => ({
        ...prev,
        days: {
          ...prev.days,
          [nextDay.key]: {
            ...prev.days[nextDay.key],
            [slot]: replacement ? replacement.id : prev.days[nextDay.key]?.[slot],
            [leftoverField]: undefined,
          },
        },
      }));
      showToast(`Zrušeno vaření na 2 dny (${DAYS[dayIdx].short} + ${nextDay.short})`);
    } else {
      setPlan((prev) => ({
        ...prev,
        days: {
          ...prev.days,
          [nextDay.key]: {
            ...prev.days[nextDay.key],
            [slot]: currentRecipeId,
            [servingsField]: prev.days[day]?.[servingsField] ?? prefs.servings,
            [leftoverField]: day,
          },
        },
      }));
      showToast(`📦 Nastaveno na 2 dny (${DAYS[dayIdx].short} + ${nextDay.short})!`);
    }
  };

  const handleImportBackup = (rawJson: string) => {
    const res = importAllBackupJson(rawJson);
    if (res.ok) {
      const nextPrefs = loadPreferences();
      setPrefs(nextPrefs);
      const nextCustom = loadCustomRecipes();
      setCustomRecipes(nextCustom);
      setTaste(loadTaste());
      setShopping(loadShopping());
      setPhotoOverrides(loadPhotoOverrides());
      const loadedPlan = loadWeekPlan();
      if (loadedPlan) setPlan(loadedPlan);
    }
    return res;
  };

  const handleCheckOtaUpdate = () => {
    if (window.AndroidBridge?.checkOtaUpdate) {
      setOtaState({ status: 'checking', message: 'Kontroluji novou verzi na GitHubu...' });
      window.AndroidBridge.checkOtaUpdate();
    } else {
      showToast('Automatické OTA aktualizace běží v Android aplikaci.');
    }
  };

  const handleReloadForOta = () => {
    if (window.AndroidBridge?.reloadApp) {
      window.AndroidBridge.reloadApp();
    } else {
      window.location.reload();
    }
  };

  const handleChangeSlotServings = (day: DayKey, slot: MealSlot, nextServings: number) => {
    const key = slot === 'lunch' ? 'lunchServings' : 'dinnerServings';
    setPlan((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [day]: {
          ...prev.days[day],
          [key]: nextServings,
        },
      },
    }));
  };

  const handleToggleLike = (id: string) => {
    setTaste((prev) => {
      const liked = prev.liked.includes(id)
        ? prev.liked.filter((x) => x !== id)
        : [...prev.liked, id];
      const disliked = prev.disliked.filter((x) => x !== id);
      return { liked, disliked };
    });
  };

  const handleRateSwipe = (id: string, liked: boolean) => {
    setTaste((prev) => ({
      liked: liked ? [...new Set([...prev.liked, id])] : prev.liked.filter((x) => x !== id),
      disliked: !liked ? [...new Set([...prev.disliked, id])] : prev.disliked.filter((x) => x !== id),
    }));
  };

  const handleUndoSwipe = (id: string) => {
    setTaste((prev) => ({
      liked: prev.liked.filter((x) => x !== id),
      disliked: prev.disliked.filter((x) => x !== id),
    }));
  };

  if (!prefs.onboarded) {
    return <Onboarding initialPrefs={prefs} onComplete={handleCompleteOnboarding} />;
  }

  const storeDealsBadge = strictDeals.filter((d) => d.matchedKeys.length > 0).length;

  return (
    <div className="app-shell">
      {toast && <div className="toast">{toast}</div>}

      {otaState.status === 'ready' && (
        <div
          style={{
            background: 'var(--green)',
            color: '#fff',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 12.5,
            fontWeight: 900,
            borderBottom: '2px solid var(--ink)',
            flexShrink: 0,
          }}
        >
          <span>🚀 Nová verze v{otaState.version ?? ''} stažena!</span>
          <button
            className="btn btn-yellow btn-sm"
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={handleReloadForOta}
          >
            Použít hned
          </button>
        </div>
      )}

      {showIosTip && (
        <div
          style={{
            background: 'var(--blue-soft)',
            color: 'var(--ink)',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 11.5,
            fontWeight: 800,
            borderBottom: '2px solid var(--ink)',
            flexShrink: 0,
          }}
        >
          <span>
            📲 <strong>iPhone tip:</strong> Klepni na <em>Sdílet → Přidat na plochu</em>, jinak Safari po 7 dnech maže uložený jídelníček.
          </span>
          <button
            onClick={() => {
              setShowIosTip(false);
              try {
                localStorage.setItem('mnamplan_ios_tip_dismissed', '1');
              } catch {
                // ignore
              }
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ink)',
              fontWeight: 900,
              fontSize: 15,
              padding: '2px 6px',
              flexShrink: 0,
            }}
            aria-label="Zavřít tip"
          >
            ✕
          </button>
        </div>
      )}

      <main ref={mainRef} className="app-content">
        {tab === 'plan' && (
          <WeekPlanView
            plan={plan}
            allRecipes={allRecipes}
            prefs={prefs}
            deals={strictDeals}
            activeTheme={activeTheme}
            darkMode={Boolean(prefs.darkMode)}
            onToggleDarkMode={() => setPrefs((p) => ({ ...p, darkMode: !p.darkMode }))}
            onToggleTwoDayPrep={handleToggleTwoDayPrep}
            onRegenerateWeek={handleRegenerateWeek}
            onPlanFromDeals={() => handlePlanFromDeals(activeTheme)}
            onQuickSwap={handleQuickSwap}
            onOpenSwapPicker={(day, slot) => setSwapTarget({ day, slot })}
            onChangeSlotServings={handleChangeSlotServings}
            onOpenRecipe={(recipe, servings) => setDetailState({ recipe, servings })}
            onOpenSettings={() => setTab('settings')}
            onOpenDeals={() => setTab('deals')}
          />
        )}

        {tab === 'deals' && (
          <DealsView
            dealsCache={strictDealsCache}
            loading={dealsLoading}
            allRecipes={allRecipes.filter(
              (r) =>
                r.appliances.every((a) => prefs.appliances.includes(a)) &&
                matchesDietaryFilters(r, prefs.dietaryFilters)
            )}
            prefs={prefs}
            activeTheme={activeTheme}
            onRefreshDeals={() => void refreshLiveDeals(activeStores, false)}
            onChangeStore={handleChangeStore}
            onSelectTheme={(theme) => setPrefs((p) => ({ ...p, activeThemeOverride: theme }))}
            onPlanFromDeals={handlePlanFromDeals}
            onSaveGeneratedRecipe={handleSaveGeneratedRecipe}
            onOpenRecipe={(recipe) => setDetailState({ recipe, servings: prefs.servings })}
            onUpdateGeminiKey={(key) => setPrefs((p) => ({ ...p, geminiApiKey: key }))}
            onToast={showToast}
          />
        )}

        {tab === 'list' && (
          <ShoppingListView
            items={shoppingItems}
            shopping={shopping}
            prefs={prefs}
            onChangeStore={handleChangeStore}
            onToggleChecked={(key) =>
              setShopping((s) => ({
                ...s,
                checkedKeys: s.checkedKeys.includes(key)
                  ? s.checkedKeys.filter((x) => x !== key)
                  : [...s.checkedKeys, key],
              }))
            }
            onTogglePantry={(key) =>
              setShopping((s) => ({
                ...s,
                pantryKeys: s.pantryKeys.includes(key)
                  ? s.pantryKeys.filter((x) => x !== key)
                  : [...s.pantryKeys, key],
              }))
            }
            onAddCustomItem={(name: string, amount: string, aisle: Aisle, priceCzk: number) =>
              setShopping((s) => ({
                ...s,
                customItems: [
                  ...s.customItems,
                  { id: `ci-${Date.now()}`, name, amount, aisle, priceCzk, checked: false },
                ],
              }))
            }
            onToggleCustomChecked={(id) =>
              setShopping((s) => ({
                ...s,
                customItems: s.customItems.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c)),
              }))
            }
            onRemoveCustomItem={(id) =>
              setShopping((s) => ({
                ...s,
                customItems: s.customItems.filter((c) => c.id !== id),
              }))
            }
            onClearChecks={() => {
              setShopping((s) => ({
                ...s,
                checkedKeys: [],
                customItems: s.customItems.map((c) => ({ ...c, checked: false })),
              }));
              showToast('Odškrtnutí vymazáno');
            }}
            onToast={showToast}
          />
        )}

        {tab === 'swipe' && (
          <SwipeView
            recipes={allRecipes.filter(
              (r) =>
                r.appliances.every((a) => prefs.appliances.includes(a)) &&
                matchesDietaryFilters(r, prefs.dietaryFilters)
            )}
            taste={taste}
            store={prefs.store}
            onRate={handleRateSwipe}
            onUndoLast={handleUndoSwipe}
            onResetTaste={() => {
              setTaste({ liked: [], disliked: [] });
              showToast('Vkus resetován');
            }}
            onRegenerateWithTaste={handleRegenerateWeek}
            onOpenRecipe={(recipe) => setDetailState({ recipe, servings: prefs.servings })}
          />
        )}

        {tab === 'recipes' && (
          <RecipesView
            allRecipes={allRecipes}
            prefs={prefs}
            taste={taste}
            onOpenRecipe={(recipe) => setDetailState({ recipe, servings: prefs.servings })}
            onToggleLike={handleToggleLike}
            onAddCustomRecipe={(recipe) => {
              setCustomRecipes((prev) => [recipe, ...prev]);
              showToast(`Recept „${recipe.name}“ uložen!`);
            }}
            onAssignToPlan={(recipeId, day, slot) => {
              handleSetMeal(day, slot, recipeId);
              const dayName = DAYS.find((d) => d.key === day)?.label ?? day;
              showToast(`Přidáno na ${dayName} (${slot === 'lunch' ? 'oběd' : 'večeře'})`);
            }}
          />
        )}

        {tab === 'settings' && (
          <SettingsView
            prefs={prefs}
            taste={taste}
            customRecipesCount={customRecipes.length}
            matchingRecipesCount={
              allRecipes.filter(
                (r) =>
                  r.appliances.every((a) => prefs.appliances.includes(a)) &&
                  matchesDietaryFilters(r, prefs.dietaryFilters)
              ).length
            }
            totalRecipesCount={allRecipes.length}
            otaState={otaState}
            onUpdatePrefs={(next) => {
              const prevStores = activeStores.join(',');
              const nextStores = (next.selectedStores && next.selectedStores.length > 0 ? next.selectedStores : [next.store]);
              setPrefs({ ...next, selectedStores: nextStores });
              if (nextStores.join(',') !== prevStores) {
                void refreshLiveDeals(nextStores, false);
              }
            }}
            onRegenerateWeek={handleRegenerateWeek}
            onResetTaste={() => {
              setTaste({ liked: [], disliked: [] });
              showToast('Hodnocení jídel resetováno');
            }}
            onImportBackup={handleImportBackup}
            onCheckOtaUpdate={handleCheckOtaUpdate}
            onReloadForOta={handleReloadForOta}
            onToast={showToast}
          />
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="bottom-nav" aria-label="Hlavní navigace">
        {(
          [
            { id: 'plan', label: 'Plán', icon: CalendarDays },
            { id: 'deals', label: 'Akce', icon: Tag, badge: storeDealsBadge > 0 ? storeDealsBadge : undefined },
            { id: 'list', label: 'Nákup', icon: ShoppingBasket, badge: remainingBuyCount },
            { id: 'swipe', label: 'Mňam?', icon: Flame },
            { id: 'recipes', label: 'Recepty', icon: BookOpen },
          ] as {
            id: ActiveTab;
            label: string;
            icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
            badge?: number;
          }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => {
                triggerHaptic();
                setTab(item.id);
              }}
            >
              <Icon size={20} strokeWidth={active ? 2.6 : 2.2} />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Recipe Detail + Cook Mode Modal */}
      {detailState && (
        <RecipeDetailModal
          recipe={
            photoOverrides[detailState.recipe.id]
              ? { ...detailState.recipe, image: photoOverrides[detailState.recipe.id] }
              : detailState.recipe
          }
          initialServings={detailState.servings}
          store={prefs.store}
          deals={strictDeals}
          isLiked={taste.liked.includes(detailState.recipe.id)}
          isSavedInCookbook={allRecipes.some((r) => r.id === detailState.recipe.id)}
          onToggleLike={handleToggleLike}
          onSaveToCookbook={handleSaveGeneratedRecipe}
          onChangePhoto={(recipeId, newSrc) => {
            setPhotoOverrides((prev) => ({ ...prev, [recipeId]: newSrc }));
            setCustomRecipes((prev) =>
              prev.map((r) => (r.id === recipeId ? { ...r, image: newSrc } : r))
            );
            setDetailState((prev) =>
              prev && prev.recipe.id === recipeId
                ? { ...prev, recipe: { ...prev.recipe, image: newSrc } }
                : prev
            );
            showToast('Fotka receptu aktualizována!');
          }}
          onDeleteCustom={(id) => {
            setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
            showToast('Vlastní recept smazán');
          }}
          onClose={() => setDetailState(null)}
        />
      )}

      {/* Meal Swap Picker Modal */}
      {swapTarget && (
        <SwapPickerModal
          title={`Vybrat ${swapTarget.slot === 'lunch' ? 'oběd' : 'večeři'} (${DAYS.find((d) => d.key === swapTarget.day)?.label ?? ''})`}
          recipes={allRecipes.filter(
            (r) =>
              r.appliances.every((a) => prefs.appliances.includes(a)) &&
              matchesDietaryFilters(r, prefs.dietaryFilters)
          )}
          currentRecipeId={plan.days[swapTarget.day]?.[swapTarget.slot]}
          store={prefs.store}
          onSelect={(r) => {
            handleSetMeal(swapTarget.day, swapTarget.slot, r.id);
            showToast(`Nastaveno: ${r.name}`);
          }}
          onQuickRandom={() => handleQuickSwap(swapTarget.day, swapTarget.slot)}
          onClose={() => setSwapTarget(null)}
        />
      )}
    </div>
  );
}
