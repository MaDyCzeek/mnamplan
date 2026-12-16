import React, { useState } from 'react';
import { Clock, Search, Shuffle, X } from 'lucide-react';
import type { Category, Recipe, StoreId } from '../types';
import { CATEGORIES } from '../data/constants';
import { getRecipePricePerServing } from '../utils/planner';
import { triggerHaptic } from '../utils/storage';

interface Props {
  title: string;
  recipes: Recipe[];
  currentRecipeId?: string;
  store: StoreId;
  onSelect: (recipe: Recipe) => void;
  onQuickRandom: () => void;
  onClose: () => void;
}

export const SwapPickerModal: React.FC<Props> = ({
  title,
  recipes,
  currentRecipeId,
  store,
  onSelect,
  onQuickRandom,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');

  const filtered = recipes.filter((r) => {
    if (r.id === currentRecipeId) return false;
    if (cat !== 'all' && !r.categories.includes(cat)) return false;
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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ fontWeight: 900, fontSize: 16 }}>{title}</div>
          <button className="btn btn-secondary btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
              />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="Hledat recept nebo surovinu..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button
              className="btn btn-yellow btn-sm"
              onClick={() => {
                triggerHaptic();
                onQuickRandom();
                onClose();
              }}
            >
              <Shuffle size={15} /> Náhodně
            </button>
          </div>

          <div className="day-ribbon" style={{ marginTop: 0, marginBottom: 8 }}>
            <button
              className={`toggle-chip ${cat === 'all' ? 'selected-dark' : ''}`}
              onClick={() => setCat('all')}
            >
              Vše
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`toggle-chip ${cat === c.id ? 'selected-dark' : ''}`}
                onClick={() => setCat(c.id)}
              >
                {c.emoji} {c.short}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((r) => (
              <div
                key={r.id}
                className="card-flat"
                onClick={() => {
                  triggerHaptic();
                  onSelect(r);
                  onClose();
                }}
                style={{ display: 'flex', gap: 11, padding: 10, cursor: 'pointer', alignItems: 'center' }}
              >
                <img
                  src={r.image}
                  alt={r.name}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 12,
                    border: '2px solid var(--ink)',
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 14.5 }}>{r.name}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
                    <span className="pill" style={{ fontSize: 11 }}>
                      <Clock size={11} /> {r.prepMin}m
                    </span>
                    <span className="pill pill-green" style={{ fontSize: 11 }}>
                      {getRecipePricePerServing(r, store)} Kč
                    </span>
                    <span className="pill pill-tint" style={{ fontSize: 11 }}>
                      {r.macros.kcal} kcal · {r.macros.protein}g B
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
