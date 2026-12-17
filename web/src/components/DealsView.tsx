import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Wand2,
} from 'lucide-react';
import type { DealsCache, LiveDeal, Recipe, StoreId, ThemeWeekId, UserPreferences } from '../types';
import { STORES, THEME_WEEKS } from '../data/constants';
import { getRecipePricePerServing } from '../utils/planner';
import { generateAiRecipesFromDeals, generateRecipesFromDeals } from '../utils/recipeGenerator';
import { triggerHaptic } from '../utils/storage';

interface Props {
  dealsCache: DealsCache;
  loading: boolean;
  allRecipes: Recipe[];
  prefs: UserPreferences;
  activeTheme: ThemeWeekId | null;
  onRefreshDeals: () => void;
  onChangeStore: (store: StoreId) => void;
  onSelectTheme: (theme: ThemeWeekId | null) => void;
  onPlanFromDeals: (theme?: ThemeWeekId | null, extraRecipes?: Recipe[]) => void;
  onSaveGeneratedRecipe: (recipe: Recipe) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onUpdateGeminiKey: (key: string) => void;
  onToast: (msg: string) => void;
}

export const DealsView: React.FC<Props> = ({
  dealsCache,
  loading,
  allRecipes,
  prefs,
  activeTheme,
  onRefreshDeals,
  onChangeStore,
  onSelectTheme,
  onPlanFromDeals,
  onSaveGeneratedRecipe,
  onOpenRecipe,
  onUpdateGeminiKey,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(true);
  const [selectedDealIds, setSelectedDealIds] = useState<string[]>([]);
  const [seedOffset, setSeedOffset] = useState(0);
  const [generatedBatch, setGeneratedBatch] = useState<Recipe[]>(() =>
    generateRecipesFromDeals([], dealsCache.deals, prefs, activeTheme, 6, 0)
  );
  const [craving, setCraving] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [keyDraft, setKeyDraft] = useState(prefs.geminiApiKey ?? '');

  const applianceSig = prefs.appliances.join(',');
  const dietSig = (prefs.dietaryFilters ?? []).join(',');
  useEffect(() => {
    setGeneratedBatch(generateRecipesFromDeals([], dealsCache.deals, prefs, activeTheme, 6, seedOffset));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applianceSig, dietSig, prefs.store]);

  const storeInfo = STORES[prefs.store];
  const savedIds = useMemo(() => new Set(allRecipes.map((r) => r.id)), [allRecipes]);

  const sortedDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dealsCache.deals
      .filter((d) => {
        if (onlyMatched && d.matchedKeys.length === 0) return false;
        if (q && !d.name.toLowerCase().includes(q) && !d.shop.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const aMine = a.storeId === prefs.store ? 1 : 0;
        const bMine = b.storeId === prefs.store ? 1 : 0;
        if (aMine !== bMine) return bMine - aMine;
        return b.matchedKeys.length - a.matchedKeys.length;
      });
  }, [dealsCache.deals, onlyMatched, query, prefs.store]);

  const selectedDeals = useMemo(
    () => dealsCache.deals.filter((d) => selectedDealIds.includes(d.id)),
    [dealsCache.deals, selectedDealIds]
  );

  const toggleDealSelection = (id: string) => {
    triggerHaptic();
    setSelectedDealIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerateLocalBatch = (nextSeed?: number) => {
    triggerHaptic();
    const s = nextSeed ?? seedOffset + 1;
    setSeedOffset(s);
    const fresh = generateRecipesFromDeals(
      selectedDeals,
      dealsCache.deals,
      prefs,
      activeTheme,
      6,
      s
    );
    setGeneratedBatch(fresh);
    onToast(
      selectedDeals.length > 0
        ? `Vygenerováno ${fresh.length} receptů z tvých ${selectedDeals.length} vybraných akcí!`
        : `Vygenerováno ${fresh.length} nových receptů z dnešních slev!`
    );
  };

  const handleGenerateWithAi = async () => {
    const key = (prefs.geminiApiKey || keyDraft).trim();
    if (!key) {
      setShowKeyBox(true);
      return;
    }
    triggerHaptic();
    setAiLoading(true);
    const targetDeals = selectedDeals.length > 0 ? selectedDeals : sortedDeals.slice(0, 16);
    const res = await generateAiRecipesFromDeals(key, targetDeals, prefs, activeTheme, craving.trim());
    setAiLoading(false);
    if (res.ok && res.recipes.length > 0) {
      setGeneratedBatch((prev) => [...res.recipes, ...prev.slice(0, 4)]);
      onToast(`✨ AI šéfkuchař vytvořil ${res.recipes.length} receptů přesně ze slev!`);
    } else {
      onToast(res.error || 'AI generování se nezdařilo — použij offline generátor.');
    }
  };

  const timeLabel = useMemo(() => {
    const d = new Date(dealsCache.fetchedAt);
    return `${d.getDate()}. ${d.getMonth() + 1}. ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  }, [dealsCache.fetchedAt]);

  const storeDealCount = dealsCache.deals.filter((d) => d.storeId === prefs.store).length;
  const activeThemeInfo = activeTheme ? THEME_WEEKS[activeTheme] : null;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <h1 className="page-title">
            akce a generátor<span className="brand-dot">.</span>
          </h1>
          <p className="page-subtitle">
            {dealsCache.isLive ? `🟢 Živé ceny z Kupi.cz (${timeLabel})` : `📦 Přehled cen · klepni na Obnovit`}
          </p>
        </div>

        <button
          className="btn btn-primary btn-sm"
          disabled={loading}
          onClick={() => {
            triggerHaptic();
            onRefreshDeals();
          }}
        >
          <RefreshCw size={14} strokeWidth={2.8} className={loading ? 'spin-icon' : ''} />
          {loading ? 'Načítám…' : 'Obnovit'}
        </button>
      </div>

      {/* Store Switcher (6 supermarkets with live daily flyers) */}
      <div className="day-ribbon" style={{ marginTop: 10 }}>
        {(Object.keys(STORES) as StoreId[])
          .filter((sid) => sid !== 'rohlik')
          .map((sid) => {
            const s = STORES[sid];
            const active = prefs.store === sid;
            return (
              <button
                key={sid}
                className={`toggle-chip ${active ? 'selected' : ''}`}
                style={{ fontSize: 12.5, padding: '6px 11px' }}
                onClick={() => {
                  triggerHaptic();
                  onChangeStore(sid);
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 99,
                    background: s.badgeBg,
                    border: '1px solid var(--ink)',
                    display: 'inline-block',
                  }}
                />
                {s.name}
              </button>
            );
          })}
      </div>

      {prefs.store === 'rohlik' && (
        <div
          className="card-flat"
          style={{
            padding: '10px 12px',
            marginTop: 10,
            background: 'var(--blue-soft)',
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          ℹ️ <strong>Rohlík.cz</strong> nemá klasické týdenní letáky na Kupi.cz — pro živé akce přepni nahoře na Lidl, Kaufland, Penny, Tesco, Albert nebo Billu.
        </div>
      )}

      {/* Thematic Weeks (e.g. Lidl Greek Week!) */}
      <div className="card-flat" style={{ padding: 13, marginTop: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ fontWeight: 900, fontSize: 14.5 }}>Tematický týden v obchodě</div>
          {dealsCache.detectedThemes.length > 0 && (
            <span className="pill pill-green" style={{ fontSize: 10.5 }}>
              🔔 V letáku
            </span>
          )}
        </div>

        <div className="day-ribbon" style={{ marginTop: 0, paddingBottom: 2 }}>
          {(Object.keys(THEME_WEEKS) as ThemeWeekId[]).map((tid) => {
            const tw = THEME_WEEKS[tid];
            const isSelected = activeTheme === tid;
            const isAutoDetected = dealsCache.detectedThemes.includes(tid);
            return (
              <button
                key={tid}
                className={`toggle-chip ${isSelected ? 'selected' : ''}`}
                style={{ fontSize: 12, padding: '6px 11px' }}
                onClick={() => {
                  triggerHaptic();
                  const next = isSelected ? null : tid;
                  onSelectTheme(next);
                  const fresh = generateRecipesFromDeals(selectedDeals, dealsCache.deals, prefs, next, 6, seedOffset + 1);
                  setSeedOffset((s) => s + 1);
                  setGeneratedBatch(fresh);
                }}
              >
                {tw.emoji} {tw.title}
                {isAutoDetected && <span>🔔</span>}
              </button>
            );
          })}
        </div>

        {activeThemeInfo && (
          <div
            style={{
              marginTop: 8,
              padding: '8px 11px',
              borderRadius: 12,
              border: '2px solid var(--ink)',
              background: activeThemeInfo.badgeBg,
              color: activeThemeInfo.badgeFg,
              fontSize: 12.5,
              fontWeight: 800,
            }}
          >
            {activeThemeInfo.emoji} <strong>{activeThemeInfo.title} ({activeThemeInfo.lidlBrand}):</strong>{' '}
            {activeThemeInfo.subtitle}
          </div>
        )}
      </div>

      {/* Smart Promo Recipe Generator Box */}
      <div className="summary-banner" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 900, opacity: 0.78, textTransform: 'uppercase' }}>
              👨‍🍳 Generátor receptů s přípravou a postupem
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, marginTop: 2 }}>
              {selectedDeals.length > 0
                ? `Vybráno ${selectedDeals.length} akcí k vaření`
                : `${storeDealCount} akcí v ${storeInfo.name} · ${dealsCache.deals.length} celkem`}
            </div>
          </div>
          {selectedDeals.length > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '4px 9px', fontSize: 11.5 }}
              onClick={() => setSelectedDealIds([])}
            >
              Zrušit výběr
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button
            className="btn btn-primary"
            style={{ flex: 1, padding: '11px 14px', fontSize: 14 }}
            onClick={() => handleGenerateLocalBatch()}
          >
            <Wand2 size={16} />
            {selectedDeals.length > 0 ? 'Vytvořit recepty z vybraných' : 'Vygenerovat další recepty'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              triggerHaptic();
              onPlanFromDeals(activeTheme, generatedBatch);
            }}
          >
            <Sparkles size={14} color="#FF5A36" /> Naplánovat celý týden ze slev
          </button>

          <button
            className="btn btn-secondary btn-sm"
            disabled={aiLoading}
            onClick={() => {
              if (!prefs.geminiApiKey) {
                setShowKeyBox((v) => !v);
              } else {
                void handleGenerateWithAi();
              }
            }}
          >
            <ChefHat size={14} /> {aiLoading ? 'AI vaří…' : 'AI šéfkuchař'}
          </button>
        </div>

        {/* Optional Free Gemini AI Chef Input */}
        {(showKeyBox || Boolean(prefs.geminiApiKey)) && (
          <div
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 14,
              border: '2px solid var(--ink)',
              background: 'var(--surface-warm)',
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 12.5, marginBottom: 6 }}>
              ✨ Volitelný bezplatný AI šéfkuchař (Google Gemini)
            </div>
            {!prefs.geminiApiKey ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  Bez klíče funguje vestavěný generátor zdarma a offline. Pokud chceš neomezené AI recepty na libovolné exotické zboží z letáku, vlož vlastní bezplatný klíč z <strong>aistudio.google.com</strong> (zůstane jen v tvém mobilu):
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input"
                    style={{ padding: '7px 10px', fontSize: 12.5 }}
                    placeholder="Vlož bezplatný Gemini API klíč..."
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                  />
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (!keyDraft.trim()) return;
                      onUpdateGeminiKey(keyDraft.trim());
                      setShowKeyBox(false);
                      onToast('AI klíč uložen v telefonu!');
                    }}
                  >
                    Uložit
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  style={{ padding: '7px 10px', fontSize: 12.5 }}
                  placeholder="Na co máš chuť? (např. křupavé z fritézy, řecké...)"
                  value={craving}
                  onChange={(e) => setCraving(e.target.value)}
                />
                <button
                  className="btn btn-primary btn-sm"
                  disabled={aiLoading}
                  onClick={() => void handleGenerateWithAi()}
                >
                  {aiLoading ? '…' : 'Vymyslet'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Generated Recipes List — full prep + cook steps inside! */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ fontWeight: 900, fontSize: 17 }}>
            Vygenerované recepty ({generatedBatch.length})
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
            Klepni pro přípravu a postup
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {generatedBatch.map((r) => {
            const promoPrice = getRecipePricePerServing(r, prefs.store, dealsCache.deals);
            const isSaved = savedIds.has(r.id);

            return (
              <div key={r.id} className="meal-card">
                <div className="meal-card-top" onClick={() => onOpenRecipe(r)}>
                  <img src={r.image} alt={r.name} className="meal-thumb" />
                  <div className="meal-card-body">
                    <div>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 3 }}>
                        {r.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            style={{
                              background: t === 'AI šéfkuchař' ? 'var(--yellow)' : '#FFE2DC',
                              color: t === 'AI šéfkuchař' ? 'var(--ink)' : '#B3261E',
                              border: '1.5px solid var(--ink)',
                              borderRadius: 99,
                              fontSize: 10,
                              fontWeight: 900,
                              padding: '1px 6px',
                            }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <h3 className="meal-title">{r.name}</h3>
                      <p className="meal-sub">{r.subtitle}</p>
                    </div>

                    <div className="meal-meta-row">
                      <span className="pill" style={{ fontSize: 11, padding: '2px 7px' }}>
                        <Clock size={11} /> {r.prepMin}m
                      </span>
                      <span className="pill pill-green" style={{ fontSize: 11, padding: '2px 7px' }}>
                        ~{promoPrice} Kč/p
                      </span>
                      <span className="pill pill-tint" style={{ fontSize: 11, padding: '2px 7px' }}>
                        {r.macros.kcal} kcal · {r.macros.protein}g B
                      </span>
                    </div>
                  </div>
                </div>

                <div className="meal-card-footer">
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                    🔪 {(r.prepSteps?.length ?? 2)} příprava · 🍳 {r.steps.length} kroků
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => onOpenRecipe(r)}
                    >
                      Postup
                    </button>
                    <button
                      className={`btn ${isSaved ? 'btn-green' : 'btn-yellow'} btn-sm`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      disabled={isSaved}
                      onClick={() => {
                        triggerHaptic();
                        onSaveGeneratedRecipe(r);
                      }}
                    >
                      {isSaved ? (
                        <>
                          <Check size={12} /> Uloženo
                        </>
                      ) : (
                        <>
                          <Plus size={12} /> Uložit
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Deals Multi-Select Picker */}
      <div style={{ marginTop: 18 }}>
        <div style={{ fontWeight: 900, fontSize: 17, marginBottom: 4 }}>
          Vyber akční potraviny z letáků
        </div>
        <p style={{ margin: '0 0 8px', fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
          Zaškrtni cokoliv, co chceš koupit ve slevě, a pak nahoře klepni na „Vytvořit recepty z vybraných“.
        </p>

        <div style={{ position: 'relative', marginBottom: 8 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Hledat zboží v akci (kuře, vepřové, máslo, sýr)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 7, marginBottom: 10 }}>
          <button
            className={`toggle-chip ${onlyMatched ? 'selected-dark' : ''}`}
            style={{ fontSize: 12, padding: '6px 11px' }}
            onClick={() => setOnlyMatched(true)}
          >
            🍳 Suroviny na vaření
          </button>
          <button
            className={`toggle-chip ${!onlyMatched ? 'selected-dark' : ''}`}
            style={{ fontSize: 12, padding: '6px 11px' }}
            onClick={() => setOnlyMatched(false)}
          >
            🛒 Vše v letácích ({dealsCache.deals.length})
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sortedDeals.slice(0, 45).map((deal: LiveDeal) => {
            const isMyStore = deal.storeId === prefs.store;
            const sMeta = deal.storeId !== 'other' ? STORES[deal.storeId] : null;
            const checked = selectedDealIds.includes(deal.id);

            return (
              <div
                key={deal.id}
                className="card-flat"
                onClick={() => toggleDealSelection(deal.id)}
                style={{
                  padding: '10px 12px',
                  background: checked ? 'var(--yellow)' : 'var(--surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div className={`check-box ${checked ? 'checked' : ''}`}>
                  {checked && <Check size={15} strokeWidth={3.2} />}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
                    <span
                      style={{
                        background: sMeta ? sMeta.badgeBg : '#23140B',
                        color: sMeta ? sMeta.badgeFg : '#FFF',
                        padding: '1px 7px',
                        borderRadius: 99,
                        fontSize: 10.5,
                        fontWeight: 900,
                      }}
                    >
                      {deal.shop || 'Obchod'}
                    </span>
                    {isMyStore && (
                      <span style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--green)' }}>★ Tvůj obchod</span>
                    )}
                    {deal.validity && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                        {deal.validity}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 14 }}>{deal.name}</div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 14.5 }}>{deal.priceRaw}</div>
                  {deal.discountPct && (
                    <span
                      className="pill"
                      style={{
                        marginTop: 3,
                        background: 'var(--promo-bg)',
                        color: 'var(--promo-fg)',
                        fontSize: 10.5,
                        padding: '1px 6px',
                      }}
                    >
                      <Tag size={9} /> {deal.discountPct}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Weekly Flyers */}
      {dealsCache.flyers.length > 0 && (
        <div className="card-flat" style={{ padding: 14, marginTop: 16 }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Aktuální letáky (Kupi.cz)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {dealsCache.flyers.slice(0, 8).map((f, idx) => (
              <a
                key={idx}
                href={f.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: '1.8px solid var(--ink)',
                  background: 'var(--bg-soft)',
                  textDecoration: 'none',
                  color: 'var(--ink)',
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                <span>{f.title}</span>
                <ExternalLink size={14} style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
