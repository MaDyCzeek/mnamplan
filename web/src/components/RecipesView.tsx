import React, { useState } from 'react';
import { Clock, Heart, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  Aisle,
  Appliance,
  Category,
  DayKey,
  Ingredient,
  MealSlot,
  Recipe,
  TasteProfile,
  UserPreferences,
} from '../types';
import { AISLES, APPLIANCES, CATEGORIES, DAYS, FOOD_IMAGES } from '../data/constants';
import { getRecipePricePerServing, matchesAppliances } from '../utils/planner';
import { triggerHaptic } from '../utils/storage';

interface Props {
  allRecipes: Recipe[];
  prefs: UserPreferences;
  taste: TasteProfile;
  onOpenRecipe: (recipe: Recipe) => void;
  onToggleLike: (id: string) => void;
  onAddCustomRecipe: (recipe: Recipe) => void;
  onAssignToPlan: (recipeId: string, day: DayKey, slot: MealSlot) => void;
}

export const RecipesView: React.FC<Props> = ({
  allRecipes,
  prefs,
  taste,
  onOpenRecipe,
  onToggleLike,
  onAddCustomRecipe,
  onAssignToPlan,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Category | 'all' | 'liked' | 'custom' | 'mykitchen'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [assigningRecipe, setAssigningRecipe] = useState<Recipe | null>(null);

  // Create form state
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [image, setImage] = useState(FOOD_IMAGES[0].src);
  const [prepMin, setPrepMin] = useState('25');
  const [kcal, setKcal] = useState('550');
  const [protein, setProtein] = useState('32');
  const [carbs, setCarbs] = useState('55');
  const [fat, setFat] = useState('18');
  const [selectedCats, setSelectedCats] = useState<Category[]>(['everyday']);
  const [selectedAppliances, setSelectedAppliances] = useState<Appliance[]>(['pan']);
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: 'Kuřecí prsa', amount: 150, unit: 'g', aisle: 'meat', priceCzk: 26 },
  ]);
  const [stepsText, setStepsText] = useState(
    'Nakrájej suroviny a orestuj na pánvi.\nDochuť podle sebe a podávej.'
  );

  const filtered = allRecipes.filter((r) => {
    if (filter === 'liked' && !taste.liked.includes(r.id)) return false;
    if (filter === 'custom' && !r.isCustom) return false;
    if (filter === 'mykitchen' && !matchesAppliances(r, prefs)) return false;
    if (
      filter !== 'all' &&
      filter !== 'liked' &&
      filter !== 'custom' &&
      filter !== 'mykitchen' &&
      !r.categories.includes(filter)
    ) {
      return false;
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanIngs = ingredients.filter((i) => i.name.trim());
    const cleanSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => {
        const match = text.match(/(\d+)\s*min/);
        return { text, timerMin: match ? Number(match[1]) : undefined };
      });

    const newRecipe: Recipe = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      subtitle: subtitle.trim() || 'Můj vlastní oblíbený recept',
      image,
      categories: selectedCats.length > 0 ? selectedCats : ['everyday'],
      mealTypes: ['lunch', 'dinner'],
      prepMin: Math.max(5, Number(prepMin) || 20),
      appliances: selectedAppliances.length > 0 ? selectedAppliances : ['pan'],
      macros: {
        kcal: Number(kcal) || 500,
        protein: Number(protein) || 25,
        carbs: Number(carbs) || 50,
        fat: Number(fat) || 18,
      },
      tags: ['Vlastní'],
      ingredients:
        cleanIngs.length > 0
          ? cleanIngs
          : [{ name: 'Suroviny dle receptu', amount: 1, unit: 'porce', aisle: 'pantry', priceCzk: 60 }],
      steps: cleanSteps.length > 0 ? cleanSteps : [{ text: 'Připrav podle vlastního postupu.' }],
      isCustom: true,
    };

    triggerHaptic();
    onAddCustomRecipe(newRecipe);
    setShowCreate(false);
    setName('');
    setSubtitle('');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <h1 className="page-title">
            recepty<span className="brand-dot">.</span>
          </h1>
          <p className="page-subtitle">{allRecipes.length} receptů offline · přidej i svoje vlastní</p>
        </div>

        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            triggerHaptic();
            setShowCreate(true);
          }}
        >
          <Plus size={15} strokeWidth={3} /> Vlastní
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginTop: 12 }}>
        <Search
          size={17}
          style={{
            position: 'absolute',
            left: 13,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-muted)',
          }}
        />
        <input
          className="input"
          style={{ paddingLeft: 38 }}
          placeholder="Hledat recept nebo surovinu (např. losos, kuře)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* Filter pills */}
      <div className="day-ribbon" style={{ marginTop: 10 }}>
        {[
          { id: 'all', label: 'Vše' },
          { id: 'mykitchen', label: '🍳 Moje spotřebiče' },
          { id: 'liked', label: `❤️ Oblíbené (${taste.liked.length})` },
          ...CATEGORIES.map((c) => ({ id: c.id, label: `${c.emoji} ${c.short}` })),
          { id: 'custom', label: '📝 Vlastní' },
        ].map((f) => (
          <button
            key={f.id}
            className={`toggle-chip ${filter === f.id ? 'selected-dark' : ''}`}
            style={{ fontSize: 12.5, padding: '6px 12px' }}
            onClick={() => setFilter(f.id as typeof filter)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 8 }}>
        {filtered.map((r) => {
          const isLiked = taste.liked.includes(r.id);
          const price = getRecipePricePerServing(r, prefs.store);
          return (
            <div key={r.id} className="meal-card">
              <div className="meal-card-top" onClick={() => onOpenRecipe(r)}>
                <img src={r.image} alt={r.name} className="meal-thumb" />
                <div className="meal-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <h3 className="meal-title">{r.name}</h3>
                    <button
                      style={{ background: 'none', border: 'none', padding: 2 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic();
                        onToggleLike(r.id);
                      }}
                      aria-label="Oblíbené"
                    >
                      <Heart
                        size={18}
                        fill={isLiked ? '#FF5A36' : 'none'}
                        color={isLiked ? '#FF5A36' : '#6C5849'}
                      />
                    </button>
                  </div>
                  <p className="meal-sub">{r.subtitle}</p>
                  <div className="meal-meta-row">
                    <span className="pill" style={{ fontSize: 11, padding: '2px 8px' }}>
                      <Clock size={11} /> {r.prepMin}m
                    </span>
                    <span className="pill pill-green" style={{ fontSize: 11, padding: '2px 8px' }}>
                      ~{price} Kč
                    </span>
                    <span className="pill pill-tint" style={{ fontSize: 11, padding: '2px 8px' }}>
                      {r.macros.kcal} kcal · {r.macros.protein}g B
                    </span>
                  </div>
                </div>
              </div>
              <div className="meal-card-footer">
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {r.tags.slice(0, 2).map((t) => (
                    <span key={t} style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                      #{t}
                    </span>
                  ))}
                </div>
                <button
                  className="btn btn-yellow btn-sm"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    triggerHaptic();
                    setAssigningRecipe(r);
                  }}
                >
                  + Přidat do plánu
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="card-flat" style={{ padding: 22, textAlign: 'center' }}>
            <div style={{ fontWeight: 900 }}>Žádný recept neodpovídá filtru</div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-muted)', fontWeight: 700 }}>
              Zkus jiný výraz nebo si přidej svůj vlastní recept tlačítkem „+ Vlastní“.
            </p>
          </div>
        )}
      </div>

      {/* Assign to Day/Slot Modal */}
      {assigningRecipe && (
        <div className="modal-backdrop" onClick={() => setAssigningRecipe(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ fontWeight: 900, fontSize: 15 }}>Zařadit „{assigningRecipe.name}“</div>
              <button className="btn btn-secondary btn-icon" onClick={() => setAssigningRecipe(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DAYS.map((d) => (
                <div
                  key={d.key}
                  className="card-flat"
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontWeight: 900, fontSize: 14.5 }}>{d.label}</span>
                  <div style={{ display: 'flex', gap: 7 }}>
                    <button
                      className="btn btn-yellow btn-sm"
                      onClick={() => {
                        onAssignToPlan(assigningRecipe.id, d.key, 'lunch');
                        setAssigningRecipe(null);
                      }}
                    >
                      ☀️ Oběd
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        onAssignToPlan(assigningRecipe.id, d.key, 'dinner');
                        setAssigningRecipe(null);
                      }}
                    >
                      🌙 Večeře
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Recipe Creator Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ fontWeight: 900, fontSize: 16 }}>Nový vlastní recept</div>
              <button className="btn btn-secondary btn-icon" onClick={() => setShowCreate(false)}>
                <X size={18} />
              </button>
            </div>

            <form className="modal-body" onSubmit={handleSaveRecipe} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Název jídla *</label>
                <input
                  className="input"
                  style={{ marginTop: 4 }}
                  placeholder="Např. Babiččiny palačinky"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Krátký popis</label>
                <input
                  className="input"
                  style={{ marginTop: 4 }}
                  placeholder="Např. Rychlá večeře s tvarohem a marmeládou"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Obrázek jídla</label>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '6px 0' }}>
                  {FOOD_IMAGES.map((img) => (
                    <button
                      type="button"
                      key={img.id}
                      onClick={() => setImage(img.src)}
                      style={{
                        padding: 0,
                        border: image === img.src ? '3px solid var(--accent)' : '2px solid var(--ink)',
                        borderRadius: 12,
                        overflow: 'hidden',
                        flexShrink: 0,
                        width: 66,
                        height: 52,
                      }}
                    >
                      <img src={img.src} alt={img.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
                <div>
                  <label style={{ fontWeight: 800, fontSize: 11 }}>Min</label>
                  <input className="input" style={{ padding: '9px 6px', fontSize: 13 }} type="number" value={prepMin} onChange={(e) => setPrepMin(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontWeight: 800, fontSize: 11 }}>kcal</label>
                  <input className="input" style={{ padding: '9px 6px', fontSize: 13 }} type="number" value={kcal} onChange={(e) => setKcal(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontWeight: 800, fontSize: 11 }}>Bílkov.</label>
                  <input className="input" style={{ padding: '9px 6px', fontSize: 13 }} type="number" value={protein} onChange={(e) => setProtein(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontWeight: 800, fontSize: 11 }}>Sachar.</label>
                  <input className="input" style={{ padding: '9px 6px', fontSize: 13 }} type="number" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontWeight: 800, fontSize: 11 }}>Tuky</label>
                  <input className="input" style={{ padding: '9px 6px', fontSize: 13 }} type="number" value={fat} onChange={(e) => setFat(e.target.value)} />
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Kategorie</label>
                <div className="chip-grid" style={{ marginTop: 6 }}>
                  {CATEGORIES.map((c) => {
                    const sel = selectedCats.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        className={`toggle-chip ${sel ? 'selected' : ''}`}
                        style={{ fontSize: 12, padding: '5px 10px' }}
                        onClick={() =>
                          setSelectedCats((prev) =>
                            prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                          )
                        }
                      >
                        {c.emoji} {c.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Potřebné spotřebiče</label>
                <div className="chip-grid" style={{ marginTop: 6 }}>
                  {APPLIANCES.map((a) => {
                    const sel = selectedAppliances.includes(a.id);
                    return (
                      <button
                        type="button"
                        key={a.id}
                        className={`toggle-chip ${sel ? 'selected' : ''}`}
                        style={{ fontSize: 12, padding: '5px 10px' }}
                        onClick={() =>
                          setSelectedAppliances((prev) =>
                            prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                          )
                        }
                      >
                        {a.emoji} {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Ingredients (per 1 serving) */}
              <div className="card-flat" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 900, fontSize: 13.5 }}>Ingredience (na 1 porci)</span>
                  <button
                    type="button"
                    className="btn btn-yellow btn-sm"
                    style={{ padding: '4px 9px', fontSize: 12 }}
                    onClick={() =>
                      setIngredients((prev) => [
                        ...prev,
                        { name: '', amount: 100, unit: 'g', aisle: 'pantry', priceCzk: 15 },
                      ])
                    }
                  >
                    + Surovina
                  </button>
                </div>

                {ingredients.map((ing, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 64px 56px 56px 30px',
                      gap: 5,
                      marginBottom: 6,
                      alignItems: 'center',
                    }}
                  >
                    <input
                      className="input"
                      style={{ padding: '7px 8px', fontSize: 13 }}
                      placeholder="Název"
                      value={ing.name}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                        )
                      }
                    />
                    <input
                      className="input"
                      style={{ padding: '7px 6px', fontSize: 13 }}
                      type="number"
                      step="0.5"
                      value={ing.amount}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, amount: Number(e.target.value) } : x))
                        )
                      }
                    />
                    <input
                      className="input"
                      style={{ padding: '7px 6px', fontSize: 13 }}
                      value={ing.unit}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x))
                        )
                      }
                    />
                    <input
                      className="input"
                      style={{ padding: '7px 6px', fontSize: 13 }}
                      type="number"
                      title="Kč"
                      value={ing.priceCzk}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, priceCzk: Number(e.target.value) } : x))
                        )
                      }
                    />
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', padding: 2 }}
                      onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={15} color="#D93829" />
                    </button>
                    <select
                      className="input"
                      style={{ gridColumn: '1 / -1', padding: '5px 8px', fontSize: 12 }}
                      value={ing.aisle}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, aisle: e.target.value as Aisle } : x))
                        )
                      }
                    >
                      {AISLES.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.emoji} {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div>
                <label style={{ fontWeight: 900, fontSize: 13 }}>Postup (každý krok na nový řádek)</label>
                <textarea
                  className="input"
                  rows={4}
                  style={{ marginTop: 4 }}
                  value={stepsText}
                  onChange={(e) => setStepsText(e.target.value)}
                />
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 700, marginTop: 3 }}>
                  Tip: když do kroku napíšeš např. „10 min“, automaticky se v režimu vaření přidá minutka!
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Uložit vlastní recept
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
