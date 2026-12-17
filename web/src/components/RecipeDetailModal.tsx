import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { LiveDeal, Recipe, StoreId } from '../types';
import { APPLIANCES, STORES } from '../data/constants';
import { formatAmount, getRecipePricePerServing } from '../utils/planner';
import { computeIngredientRealPrice } from '../utils/deals';
import { triggerHaptic } from '../utils/storage';
import { PhotoPickerModal } from './PhotoPickerModal';

interface Props {
  recipe: Recipe;
  initialServings: number;
  store: StoreId;
  deals?: LiveDeal[];
  isLiked: boolean;
  isSavedInCookbook?: boolean;
  onToggleLike: (id: string) => void;
  onSaveToCookbook?: (recipe: Recipe) => void;
  onChangePhoto?: (recipeId: string, newSrc: string) => void;
  onDeleteCustom?: (id: string) => void;
  onAddToPlan?: (recipe: Recipe) => void;
  onClose: () => void;
}

function buildAutoPrepSteps(recipe: Recipe): string[] {
  if (recipe.prepSteps && recipe.prepSteps.length > 0) return recipe.prepSteps;
  const prep: string[] = [];
  const produce = recipe.ingredients.filter((i) => i.aisle === 'produce').map((i) => i.name.toLowerCase());
  const meat = recipe.ingredients.filter((i) => i.aisle === 'meat').map((i) => i.name.toLowerCase());

  if (produce.length > 0) {
    prep.push(`Omyj, očisti a nakrájej zeleninu (${produce.slice(0, 4).join(', ')}), ať jde vše rovnou do hrnce nebo na pánev.`);
  }
  if (meat.length > 0) {
    prep.push(`Osuš ${meat[0]} papírovou utěrkou, nakrájej na rovnoměrné kousky, osol a opepři.`);
  }
  if (recipe.appliances.includes('oven')) {
    prep.push('Rozehřej troubu na 195–200 °C a připrav si pekáč nebo plech s pečicím papírem.');
  } else if (recipe.appliances.includes('airfryer')) {
    prep.push('Předehřej horkovzdušnou fritézu na 195 °C (cca 3 minuty) pro maximální křupavost.');
  }
  if (prep.length === 0) {
    prep.push('Připrav si a odvaž všechny suroviny na linku, aby šlo vaření hladce od ruky.');
  }
  return prep;
}

export const RecipeDetailModal: React.FC<Props> = ({
  recipe,
  initialServings,
  store,
  deals = [],
  isLiked,
  isSavedInCookbook = true,
  onToggleLike,
  onSaveToCookbook,
  onChangePhoto,
  onDeleteCustom,
  onAddToPlan,
  onClose,
}) => {
  const [servings, setServings] = useState(initialServings);
  const [checkedIngs, setCheckedIngs] = useState<number[]>([]);
  const [checkedPrep, setCheckedPrep] = useState<number[]>([]);
  const [cookMode, setCookMode] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  const prepSteps = useMemo(() => buildAutoPrepSteps(recipe), [recipe]);
  const allCookSteps = useMemo(() => {
    const prepIntro = {
      text: `🔪 PŘÍPRAVA PŘED VAŘENÍM: ${prepSteps.join(' ')}`,
      isPrep: true,
      timerMin: undefined as number | undefined,
    };
    return [prepIntro, ...recipe.steps.map((s) => ({ ...s, isPrep: false }))];
  }, [prepSteps, recipe.steps]);

  const currentStep = allCookSteps[stepIdx];
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setTimerRunning(false);
    setSecondsLeft(currentStep?.timerMin ? currentStep.timerMin * 60 : null);
  }, [stepIdx, cookMode, currentStep?.timerMin]);

  useEffect(() => {
    if (!timerRunning || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      triggerHaptic();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const pricePerServing = getRecipePricePerServing(recipe, store, deals);
  const totalCzk = pricePerServing * servings;
  const mult = STORES[store]?.multiplier ?? 1;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (cookMode) {
    return (
      <div className="modal-backdrop" style={{ alignItems: 'stretch' }}>
        <div
          className="modal-sheet"
          style={{ maxHeight: '100dvh', borderRadius: 0, border: 'none', height: '100%' }}
        >
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span className="pill pill-yellow">
                {stepIdx === 0 ? 'Příprava' : `Krok ${stepIdx} / ${recipe.steps.length}`}
              </span>
              <span style={{ fontWeight: 900, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {recipe.name}
              </span>
            </div>
            <button
              className="btn btn-secondary btn-icon"
              onClick={() => setCookMode(false)}
              aria-label="Zavřít režim vaření"
            >
              <X size={18} />
            </button>
          </div>

          {/* Progress strip */}
          <div style={{ display: 'flex', gap: 4, padding: '10px 16px 0' }}>
            {allCookSteps.map((_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 7,
                  borderRadius: 99,
                  border: '1.5px solid var(--ink)',
                  background: i <= stepIdx ? 'var(--accent)' : 'var(--surface)',
                }}
              />
            ))}
          </div>

          <div
            className="modal-body"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20 }}
          >
            <div className="card" style={{ padding: 22 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--accent)', marginBottom: 8 }}>
                {stepIdx === 0 ? 'PŘÍPRAVA SUROVIN' : `VAŘENÍ — KROK ${stepIdx}`}
              </div>
              <p style={{ margin: 0, fontSize: 19, fontWeight: 800, lineHeight: 1.45 }}>
                {currentStep?.text}
              </p>
            </div>

            {secondsLeft !== null && (
              <div className="card-flat" style={{ padding: 18, background: 'var(--yellow)', textAlign: 'center' }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, marginBottom: 4 }}>⏱️ MINUTKA PRO TENTO KROK</div>
                <div style={{ fontSize: 42, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>
                  {secondsLeft === 0 ? 'HOTOVO! 🔔' : formatTimer(secondsLeft)}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12 }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      triggerHaptic();
                      setTimerRunning((r) => !r);
                    }}
                  >
                    {timerRunning ? <Pause size={15} /> : <Play size={15} />}
                    {timerRunning ? 'Pauza' : 'Spustit'}
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      triggerHaptic();
                      setTimerRunning(false);
                      setSecondsLeft((currentStep?.timerMin ?? 1) * 60);
                    }}
                  >
                    <RotateCcw size={15} /> Reset
                  </button>
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              padding: '12px 16px 20px',
              borderTop: '2px solid var(--ink)',
              background: 'var(--surface)',
              display: 'flex',
              gap: 10,
            }}
          >
            <button
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={stepIdx === 0}
              onClick={() => {
                triggerHaptic();
                setStepIdx((i) => Math.max(0, i - 1));
              }}
            >
              <ChevronLeft size={18} /> Zpět
            </button>
            {stepIdx < allCookSteps.length - 1 ? (
              <button
                className="btn btn-primary"
                style={{ flex: 1.5 }}
                onClick={() => {
                  triggerHaptic();
                  setStepIdx((i) => i + 1);
                }}
              >
                {stepIdx === 0 ? 'Začít vařit' : 'Další krok'} <ChevronRight size={18} />
              </button>
            ) : (
              <button
                className="btn btn-green"
                style={{ flex: 1.5 }}
                onClick={() => {
                  triggerHaptic();
                  setCookMode(false);
                }}
              >
                <Check size={18} /> Dovařeno!
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ fontWeight: 900, fontSize: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }}>
            {recipe.name}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-secondary btn-icon"
              onClick={() => {
                triggerHaptic();
                onToggleLike(recipe.id);
              }}
              aria-label="Oblíbené"
            >
              <Heart
                size={18}
                fill={isLiked ? '#FF5A36' : 'none'}
                color={isLiked ? '#FF5A36' : '#23140B'}
              />
            </button>
            <button className="btn btn-secondary btn-icon" onClick={onClose} aria-label="Zavřít">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <img
              src={recipe.image}
              alt={recipe.name}
              style={{
                width: '100%',
                height: 190,
                objectFit: 'cover',
                borderRadius: 20,
                border: '2.5px solid var(--ink)',
                display: 'block',
              }}
            />
            {onChangePhoto && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{
                  position: 'absolute',
                  right: 10,
                  bottom: 10,
                  padding: '5px 10px',
                  fontSize: 12,
                  background: 'var(--photo-btn-bg)',
                  color: 'var(--ink)',
                }}
                onClick={() => {
                  triggerHaptic();
                  setShowPhotoPicker(true);
                }}
              >
                <Camera size={13} /> Změnit fotku
              </button>
            )}
          </div>

          <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--ink-muted)' }}>
            {recipe.subtitle}
          </p>

          {recipe.dealSourceNames && recipe.dealSourceNames.length > 0 && (
            <div
              style={{
                marginBottom: 10,
                padding: '8px 11px',
                borderRadius: 12,
                border: '1.8px solid var(--ink)',
                background: 'var(--promo-bg)',
                color: 'var(--promo-fg)',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              🔥 Využívá akce: {recipe.dealSourceNames.join(' · ')}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            <span className="pill pill-yellow">
              <Clock size={13} /> {recipe.prepMin} min
            </span>
            <span className="pill pill-green">~{pricePerServing} Kč / porce</span>
            {recipe.appliances.map((ap) => {
              const info = APPLIANCES.find((a) => a.id === ap);
              return info ? (
                <span key={ap} className="pill">
                  {info.emoji} {info.label}
                </span>
              ) : null;
            })}
          </div>

          {/* Macros */}
          <div className="macro-grid" style={{ marginBottom: 14 }}>
            <div className="macro-box" style={{ background: 'var(--surface-tint)' }}>
              <div className="macro-val">{recipe.macros.kcal}</div>
              <div className="macro-lbl">kcal</div>
            </div>
            <div className="macro-box" style={{ background: 'var(--green-soft)' }}>
              <div className="macro-val">{recipe.macros.protein} g</div>
              <div className="macro-lbl">Bílkoviny</div>
            </div>
            <div className="macro-box" style={{ background: 'var(--blue-soft)' }}>
              <div className="macro-val">{recipe.macros.carbs} g</div>
              <div className="macro-lbl">Sacharidy</div>
            </div>
            <div className="macro-box" style={{ background: 'var(--yellow-soft)' }}>
              <div className="macro-val">{recipe.macros.fat} g</div>
              <div className="macro-lbl">Tuky</div>
            </div>
          </div>

          {/* Servings + Ingredients */}
          <div className="card-flat" style={{ padding: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 15 }}>Ingredience</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  Odhad celkem ({STORES[store]?.name}): ~{totalCzk} Kč
                </div>
              </div>
              <div className="stepper">
                <button onClick={() => setServings((s) => Math.max(1, s - 1))}>−</button>
                <span>{servings}×</span>
                <button onClick={() => setServings((s) => Math.min(8, s + 1))}>+</button>
              </div>
            </div>

            {recipe.ingredients.map((ing, idx) => {
              const isChecked = checkedIngs.includes(idx);
              const pricing = computeIngredientRealPrice(ing, servings, mult, deals, store);
              return (
                <div
                  key={idx}
                  onClick={() =>
                    setCheckedIngs((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '7px 0',
                    borderTop: '1px solid var(--border-subtle)',
                    opacity: isChecked ? 0.5 : 1,
                    cursor: 'pointer',
                  }}
                >
                  <div className={`check-box ${isChecked ? 'checked' : ''}`} style={{ width: 20, height: 20 }}>
                    {isChecked && <Check size={13} strokeWidth={3} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, textDecoration: isChecked ? 'line-through' : 'none' }}>
                      {ing.name}
                    </div>
                    {pricing.deal && (
                      <div style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--promo-fg)' }}>
                        🏷️ {pricing.deal.shop}: {pricing.deal.priceRaw}
                      </div>
                    )}
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 13.5 }}>
                    {formatAmount(ing.amount * servings, ing.unit)}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: pricing.deal ? 'var(--green)' : 'var(--ink-muted)',
                      minWidth: 46,
                      textAlign: 'right',
                    }}
                  >
                    ~{pricing.priceCzk} Kč
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dedicated Prep Section */}
          <div className="card-flat" style={{ padding: 14, marginBottom: 14, background: 'var(--surface-warm)' }}>
            <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>🔪 Příprava surovin (před vařením)</div>
            {prepSteps.map((pText, idx) => {
              const done = checkedPrep.includes(idx);
              return (
                <div
                  key={idx}
                  onClick={() =>
                    setCheckedPrep((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  style={{
                    display: 'flex',
                    gap: 9,
                    alignItems: 'flex-start',
                    padding: '6px 0',
                    borderTop: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                    opacity: done ? 0.5 : 1,
                    cursor: 'pointer',
                  }}
                >
                  <div className={`check-box ${done ? 'checked' : ''}`} style={{ width: 20, height: 20, marginTop: 1 }}>
                    {done && <Check size={13} strokeWidth={3} />}
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.4, textDecoration: done ? 'line-through' : 'none' }}>
                    {pText}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step-by-Step Cooking Instructions */}
          <div className="card-flat" style={{ padding: 14, marginBottom: 14 }}>
            <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>🍳 Postup vaření krok za krokem</div>
            {recipe.steps.map((st, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 99,
                    background: 'var(--yellow)',
                    color: '#23140B',
                    border: '2px solid #23140B',
                    fontWeight: 900,
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.45 }}>
                  {st.text}
                  {st.timerMin && (
                    <span className="pill pill-tint" style={{ marginLeft: 6, fontSize: 11 }}>
                      ⏱ {st.timerMin} min
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {recipe.chefTip && (
            <div className="card-flat" style={{ padding: 12, marginBottom: 14, background: 'var(--green-soft)', display: 'flex', gap: 9, alignItems: 'flex-start' }}>
              <Lightbulb size={18} style={{ color: 'var(--green-fg)', flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--green-fg)', lineHeight: 1.4 }}>
                <strong>Tip šéfkuchaře:</strong> {recipe.chefTip}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => {
                triggerHaptic();
                setStepIdx(0);
                setCookMode(true);
              }}
            >
              <ChefHat size={18} /> Vařit krok za krokem
            </button>
            {!isSavedInCookbook && onSaveToCookbook && (
              <button
                className="btn btn-yellow"
                onClick={() => {
                  triggerHaptic();
                  onSaveToCookbook(recipe);
                }}
              >
                <Sparkles size={16} /> Uložit recept
              </button>
            )}
            {onAddToPlan && (
              <button
                className="btn btn-green"
                onClick={() => {
                  triggerHaptic();
                  onAddToPlan(recipe);
                }}
              >
                + Do plánu
              </button>
            )}
            {recipe.isCustom && isSavedInCookbook && onDeleteCustom && (
              <button
                className="btn btn-secondary btn-icon"
                onClick={() => {
                  onDeleteCustom(recipe.id);
                  onClose();
                }}
                aria-label="Smazat vlastní recept"
              >
                <Trash2 size={17} color="#D93829" />
              </button>
            )}
          </div>
        </div>
      </div>
      {showPhotoPicker && onChangePhoto && (
        <PhotoPickerModal
          initialQuery={recipe.name}
          currentImage={recipe.image}
          onPickImage={(newSrc) => onChangePhoto(recipe.id, newSrc)}
          onClose={() => setShowPhotoPicker(false)}
        />
      )}
    </div>
  );
};
