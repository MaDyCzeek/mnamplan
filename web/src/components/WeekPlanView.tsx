import React, { useState } from 'react';
import {
  Clock,
  Flame,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
} from 'lucide-react';
import type { DayKey, LiveDeal, MealSlot, Recipe, ThemeWeekId, UserPreferences, WeekPlan } from '../types';
import { DAYS, DIETARY_FILTERS, STORES, THEME_WEEKS } from '../data/constants';
import { getRecipeDealsSummary } from '../utils/deals';
import { computePlanStats, getRecipePricePerServing, getRecipeRegularPricePerServing } from '../utils/planner';
import { triggerHaptic } from '../utils/storage';

interface Props {
  plan: WeekPlan;
  allRecipes: Recipe[];
  prefs: UserPreferences;
  deals: LiveDeal[];
  activeTheme: ThemeWeekId | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleTwoDayPrep: (day: DayKey, slot: MealSlot) => void;
  onRegenerateWeek: () => void;
  onPlanFromDeals: () => void;
  onQuickSwap: (day: DayKey, slot: MealSlot) => void;
  onOpenSwapPicker: (day: DayKey, slot: MealSlot) => void;
  onChangeSlotServings: (day: DayKey, slot: MealSlot, nextServings: number) => void;
  onOpenRecipe: (recipe: Recipe, servings: number) => void;
  onOpenSettings: () => void;
  onOpenDeals: () => void;
}

export const WeekPlanView: React.FC<Props> = ({
  plan,
  allRecipes,
  prefs,
  deals,
  activeTheme,
  darkMode,
  onToggleDarkMode,
  onToggleTwoDayPrep,
  onRegenerateWeek,
  onPlanFromDeals,
  onQuickSwap,
  onOpenSwapPicker,
  onChangeSlotServings,
  onOpenRecipe,
  onOpenSettings,
  onOpenDeals,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayKey | 'all'>('all');
  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const stats = computePlanStats(plan, allRecipes, prefs, deals);
  const storeInfo = STORES[prefs.store];
  const activeThemeInfo = activeTheme ? THEME_WEEKS[activeTheme] : null;

  const budgetRatio = Math.min(100, Math.round((stats.totalCzk / Math.max(1, prefs.weeklyBudgetCzk)) * 100));
  const overBudget = stats.totalCzk > prefs.weeklyBudgetCzk;

  const visibleDays = selectedDay === 'all' ? DAYS : DAYS.filter((d) => d.key === selectedDay);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <h1 className="page-title">
            tvůj jídelníček<span className="brand-dot">.</span>
          </h1>
          <p className="page-subtitle">
            {stats.mealCount} jídel · {prefs.servings}{' '}
            {prefs.servings === 1 ? 'porce' : prefs.servings < 5 ? 'porce' : 'porcí'} ·{' '}
            <strong style={{ color: 'var(--ink)' }}>{storeInfo.name}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              triggerHaptic();
              onRegenerateWeek();
            }}
          >
            <RefreshCw size={14} strokeWidth={2.8} /> Nový
          </button>
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => {
              triggerHaptic();
              onToggleDarkMode();
            }}
            aria-label={darkMode ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim'}
            title={darkMode ? 'Světlý režim' : 'Tmavý režim'}
          >
            {darkMode ? <Sun size={18} color="#F7C948" /> : <Moon size={18} />}
          </button>
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => {
              triggerHaptic();
              onOpenSettings();
            }}
            aria-label="Nastavení"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* Active Dietary / Allergen Filters Strip */}
      {prefs.dietaryFilters && prefs.dietaryFilters.length > 0 && (
        <div
          onClick={onOpenSettings}
          style={{
            display: 'flex',
            gap: 5,
            flexWrap: 'wrap',
            marginTop: 8,
            cursor: 'pointer',
          }}
        >
          {prefs.dietaryFilters.map((fid) => {
            const meta = DIETARY_FILTERS.find((x) => x.id === fid);
            if (!meta) return null;
            return (
              <span key={fid} className="pill pill-green" style={{ fontSize: 11, padding: '2px 8px' }}>
                🛡️ {meta.emoji} {meta.label}
              </span>
            );
          })}
        </div>
      )}

      {/* Active Thematic Week Pill Banner */}
      {activeThemeInfo && (
        <div
          onClick={onOpenDeals}
          className="card-flat"
          style={{
            marginTop: 10,
            padding: '9px 12px',
            background: activeThemeInfo.badgeBg,
            color: activeThemeInfo.badgeFg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            cursor: 'pointer',
          }}
        >
          <span style={{ fontWeight: 900, fontSize: 13 }}>
            {activeThemeInfo.emoji} Aktivní {activeThemeInfo.title} ({activeThemeInfo.lidlBrand})
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 900 }}>Upravit →</span>
        </div>
      )}

      {/* Budget & Macros Yellow Summary Banner */}
      <div className="summary-banner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, opacity: 0.78, textTransform: 'uppercase' }}>
              Odhad za celý týden ({storeInfo.name})
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.1, marginTop: 2 }}>
              ~{stats.totalCzk.toLocaleString('cs-CZ')} Kč{' '}
              <span style={{ fontSize: 13.5, fontWeight: 800, opacity: 0.75 }}>
                / {prefs.weeklyBudgetCzk.toLocaleString('cs-CZ')} Kč
              </span>
            </div>
          </div>

          <span
            className="pill"
            style={{
              background: overBudget ? 'var(--promo-bg)' : 'var(--green-soft)',
              color: overBudget ? 'var(--promo-fg)' : 'var(--green-fg)',
            }}
          >
            {overBudget
              ? `+${(stats.totalCzk - prefs.weeklyBudgetCzk).toLocaleString('cs-CZ')} Kč`
              : `Zbývá ${(prefs.weeklyBudgetCzk - stats.totalCzk).toLocaleString('cs-CZ')} Kč`}
          </span>
        </div>

        <div className="budget-bar-track">
          <div
            className="budget-bar-fill"
            style={{
              width: `${budgetRatio}%`,
              background: overBudget ? 'var(--danger)' : 'var(--green)',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {stats.savedCzk > 0 && (
              <span className="pill" style={{ fontSize: 11.5, background: 'var(--promo-bg)', color: 'var(--promo-fg)' }}>
                🔥 Úspora ~{stats.savedCzk} Kč
              </span>
            )}
            <span className="pill" style={{ fontSize: 11.5 }}>
              <Flame size={12} color="#FF5A36" /> Ø {stats.avgKcal} kcal
            </span>
            <span className="pill" style={{ fontSize: 11.5 }}>
              💪 {stats.avgProtein} g B
            </span>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={() => {
              triggerHaptic();
              onPlanFromDeals();
            }}
          >
            <Sparkles size={12} color="#FF5A36" /> Ze slev
          </button>
        </div>
      </div>

      {/* Day Filter Ribbon */}
      <div className="day-ribbon">
        <button
          className={`day-chip ${selectedDay === 'all' ? 'active' : ''}`}
          onClick={() => {
            triggerHaptic();
            setSelectedDay('all');
          }}
        >
          Týden
        </button>
        {DAYS.map((d) => {
          const isCook = prefs.cookDays.includes(d.key);
          return (
            <button
              key={d.key}
              className={`day-chip ${selectedDay === d.key ? 'active' : ''} ${!isCook ? 'off' : ''}`}
              onClick={() => {
                triggerHaptic();
                setSelectedDay(d.key);
              }}
            >
              {d.short}
            </button>
          );
        })}
      </div>

      {/* Day Sections */}
      {visibleDays.map((d) => {
        const entry = plan.days[d.key] ?? {};
        const hasLunch = prefs.planLunches || Boolean(entry.lunch);
        const hasDinner = prefs.planDinners || Boolean(entry.dinner);
        const isCookDay = prefs.cookDays.includes(d.key);

        if (!isCookDay && !entry.lunch && !entry.dinner) {
          if (selectedDay === 'all') return null;
          return (
            <div key={d.key} className="card-flat" style={{ padding: 18, marginTop: 14, textAlign: 'center' }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>{d.label} — volný den</div>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 700, margin: '6px 0 12px' }}>
                Tento den nemáš v nastavení zapnutý k vaření. Můžeš si ale kdykoliv jídlo přidat.
              </p>
              <button
                className="btn btn-yellow btn-sm"
                onClick={() => onOpenSwapPicker(d.key, 'dinner')}
              >
                <Plus size={15} /> Přidat jídlo na {d.label.toLowerCase()}
              </button>
            </div>
          );
        }

        const dayIdx = DAYS.findIndex((item) => item.key === d.key);
        const nextDayMeta = dayIdx >= 0 && dayIdx < DAYS.length - 1 ? DAYS[dayIdx + 1] : null;
        const nextEntry = nextDayMeta ? plan.days[nextDayMeta.key] : undefined;

        const slots: {
          slot: MealSlot;
          label: string;
          icon: React.ReactNode;
          recipeId?: string;
          servings: number;
          leftoverFrom?: DayKey;
          prepForNextDay: boolean;
          nextDayServings: number;
        }[] = [];
        if (hasLunch) {
          const prepNext = Boolean(nextEntry && nextEntry.lunchLeftoverFrom === d.key && nextEntry.lunch === entry.lunch);
          slots.push({
            slot: 'lunch',
            label: 'Oběd',
            icon: <Sun size={14} color="#E89B2D" strokeWidth={2.8} />,
            recipeId: entry.lunch,
            servings: entry.lunchServings ?? prefs.servings,
            leftoverFrom: entry.lunchLeftoverFrom,
            prepForNextDay: prepNext,
            nextDayServings: nextEntry?.lunchServings ?? prefs.servings,
          });
        }
        if (hasDinner) {
          const prepNext = Boolean(nextEntry && nextEntry.dinnerLeftoverFrom === d.key && nextEntry.dinner === entry.dinner);
          slots.push({
            slot: 'dinner',
            label: 'Večeře',
            icon: <Moon size={14} color="#3E7CB1" strokeWidth={2.6} />,
            recipeId: entry.dinner,
            servings: entry.dinnerServings ?? prefs.servings,
            leftoverFrom: entry.dinnerLeftoverFrom,
            prepForNextDay: prepNext,
            nextDayServings: nextEntry?.dinnerServings ?? prefs.servings,
          });
        }

        return (
          <div key={d.key} style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontSize: 18, fontWeight: 900 }}>{d.label}</div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
                {slots.reduce((acc, s) => {
                  const r = s.recipeId ? recipeMap.get(s.recipeId) : undefined;
                  return acc + (r ? r.macros.kcal : 0);
                }, 0)}{' '}
                kcal celkem
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {slots.map(({ slot, label, icon, recipeId, servings, leftoverFrom, prepForNextDay, nextDayServings }) => {
                const recipe = recipeId ? recipeMap.get(recipeId) : undefined;
                if (!recipe) {
                  return (
                    <button
                      key={slot}
                      className="card-flat"
                      onClick={() => onOpenSwapPicker(d.key, slot)}
                      style={{
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'var(--bg-soft)',
                      }}
                    >
                      <span className="slot-label">
                        {icon} {label} — prázdné
                      </span>
                      <span className="pill pill-yellow">+ Vybrat jídlo</span>
                    </button>
                  );
                }

                const unitCzk = getRecipePricePerServing(recipe, prefs.store, deals);
                const regUnitCzk = getRecipeRegularPricePerServing(recipe, prefs.store);
                const totalCzk = unitCzk * servings;
                const { matchedDeals } = getRecipeDealsSummary(recipe, deals, prefs.store);
                const sourceDayLabel = leftoverFrom ? DAYS.find((x) => x.key === leftoverFrom)?.short ?? leftoverFrom : null;
                const openServings = prepForNextDay ? servings + nextDayServings : servings;

                return (
                  <div key={slot} className="meal-card">
                    <div className="meal-card-top" onClick={() => onOpenRecipe(recipe, openServings)}>
                      <img src={recipe.image} alt={recipe.name} className="meal-thumb" />
                      <div className="meal-card-body">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginBottom: 2, flexWrap: 'wrap' }}>
                            <div className="slot-label">
                              {icon} {label}
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                              {leftoverFrom && (
                                <span
                                  style={{
                                    background: 'var(--blue-soft)',
                                    color: 'var(--blue-fg)',
                                    border: '1.5px solid var(--ink)',
                                    borderRadius: 99,
                                    fontSize: 10,
                                    fontWeight: 900,
                                    padding: '1px 6px',
                                  }}
                                >
                                  ♻️ Zbytek z {sourceDayLabel}
                                </span>
                              )}
                              {prepForNextDay && nextDayMeta && (
                                <span
                                  style={{
                                    background: 'var(--yellow)',
                                    color: '#23140B',
                                    border: '1.5px solid #23140B',
                                    borderRadius: 99,
                                    fontSize: 10,
                                    fontWeight: 900,
                                    padding: '1px 6px',
                                  }}
                                >
                                  📦 Vaříš na 2 dny ({openServings}p)
                                </span>
                              )}
                              {matchedDeals.length > 0 && (
                                <span
                                  style={{
                                    background: 'var(--promo-bg)',
                                    color: 'var(--promo-fg)',
                                    border: '1.5px solid var(--ink)',
                                    borderRadius: 99,
                                    fontSize: 10,
                                    fontWeight: 900,
                                    padding: '1px 6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                  }}
                                >
                                  <Tag size={9} /> {matchedDeals.length} v akci
                                </span>
                              )}
                            </div>
                          </div>
                          <h3 className="meal-title">{recipe.name}</h3>
                          <p className="meal-sub">
                            {leftoverFrom
                              ? `Jen ohřeješ ze včerejška (${sourceDayLabel}) — dnes nevaříš!`
                              : recipe.subtitle}
                          </p>
                        </div>

                        <div className="meal-meta-row">
                          <span className="pill" style={{ fontSize: 11, padding: '2px 8px' }}>
                            <Clock size={11} /> {leftoverFrom ? '5m ohřev' : `${recipe.prepMin}m`}
                          </span>
                          <span className="pill pill-green" style={{ fontSize: 11, padding: '2px 8px' }}>
                            {unitCzk < regUnitCzk && (
                              <span style={{ textDecoration: 'line-through', opacity: 0.6, marginRight: 3 }}>
                                {regUnitCzk}
                              </span>
                            )}
                            {unitCzk} Kč/p
                          </span>
                          <span className="pill pill-tint" style={{ fontSize: 11, padding: '2px 8px' }}>
                            {recipe.macros.kcal} kcal · {recipe.macros.protein}g B
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="meal-card-footer">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className="stepper">
                          <button
                            onClick={() => {
                              triggerHaptic();
                              onChangeSlotServings(d.key, slot, Math.max(1, servings - 1));
                            }}
                            aria-label="Méně porcí"
                          >
                            −
                          </button>
                          <span>{servings}p</span>
                          <button
                            onClick={() => {
                              triggerHaptic();
                              onChangeSlotServings(d.key, slot, Math.min(8, servings + 1));
                            }}
                            aria-label="Více porcí"
                          >
                            +
                          </button>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--ink-muted)' }}>
                          ~{totalCzk} Kč
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexShrink: 0 }}>
                        {nextDayMeta && !leftoverFrom && (
                          <button
                            className={`btn btn-sm ${prepForNextDay ? 'btn-yellow' : 'btn-secondary'}`}
                            style={{ padding: '5px 8px', fontSize: 11.5, whiteSpace: 'nowrap', flexShrink: 0 }}
                            onClick={() => {
                              triggerHaptic();
                              onToggleTwoDayPrep(d.key, slot);
                            }}
                            title={
                              prepForNextDay
                                ? `Zrušit vaření na 2 dny (${d.short}+${nextDayMeta.short})`
                                : `Uvařit na 2 dny (${d.short} + ${nextDayMeta.short})`
                            }
                          >
                            📦 {prepForNextDay ? '2d ✓' : '2d'}
                          </button>
                        )}
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '5px 8px', fontSize: 11.5, whiteSpace: 'nowrap', flexShrink: 0 }}
                          onClick={() => {
                            triggerHaptic();
                            onQuickSwap(d.key, slot);
                          }}
                        >
                          <Shuffle size={12} /> Vyměnit
                        </button>
                        <button
                          className="btn btn-yellow btn-sm"
                          style={{ padding: '5px 8px', fontSize: 11.5, flexShrink: 0 }}
                          onClick={() => {
                            triggerHaptic();
                            onOpenSwapPicker(d.key, slot);
                          }}
                          aria-label="Vybrat jiný recept"
                        >
                          <SlidersHorizontal size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
