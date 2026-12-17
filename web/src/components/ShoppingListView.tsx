import React, { useState } from 'react';
import { Check, Home, Plus, RotateCcw, Share2, Tag, Trash2 } from 'lucide-react';
import type {
  AggregatedShoppingItem,
  Aisle,
  ShoppingState,
  StoreId,
  UserPreferences,
} from '../types';
import { AISLES, STORES } from '../data/constants';
import { formatAmount, formatShareText } from '../utils/planner';
import { shareShoppingList, triggerHaptic } from '../utils/storage';

interface Props {
  items: AggregatedShoppingItem[];
  shopping: ShoppingState;
  prefs: UserPreferences;
  onChangeStore: (store: StoreId) => void;
  onToggleChecked: (key: string) => void;
  onTogglePantry: (key: string) => void;
  onAddCustomItem: (name: string, amount: string, aisle: Aisle, priceCzk: number) => void;
  onToggleCustomChecked: (id: string) => void;
  onRemoveCustomItem: (id: string) => void;
  onClearChecks: () => void;
  onToast: (msg: string) => void;
}

export const ShoppingListView: React.FC<Props> = ({
  items,
  shopping,
  prefs,
  onChangeStore,
  onToggleChecked,
  onTogglePantry,
  onAddCustomItem,
  onToggleCustomChecked,
  onRemoveCustomItem,
  onClearChecks,
  onToast,
}) => {
  const [filter, setFilter] = useState<'buy' | 'all' | 'pantry'>('buy');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newAisle, setNewAisle] = useState<Aisle>('produce');
  const [newPrice, setNewPrice] = useState('35');

  const buyItems = items.filter((i) => !shopping.pantryKeys.includes(i.key));
  const pantryItems = items.filter((i) => shopping.pantryKeys.includes(i.key));

  const totalToBuyCount = buyItems.length + shopping.customItems.length;
  const checkedCount =
    buyItems.filter((i) => shopping.checkedKeys.includes(i.key)).length +
    shopping.customItems.filter((c) => c.checked).length;

  const totalPrice =
    buyItems.reduce((acc, i) => acc + i.priceCzk, 0) +
    shopping.customItems.reduce((acc, c) => acc + c.priceCzk, 0);

  const totalSaved = buyItems.reduce(
    (acc, i) => acc + Math.max(0, i.regularPriceCzk - i.priceCzk),
    0
  );

  const remainingPrice =
    buyItems
      .filter((i) => !shopping.checkedKeys.includes(i.key))
      .reduce((acc, i) => acc + i.priceCzk, 0) +
    shopping.customItems.filter((c) => !c.checked).reduce((acc, c) => acc + c.priceCzk, 0);

  const pct = totalToBuyCount > 0 ? Math.round((checkedCount / totalToBuyCount) * 100) : 0;

  const handleShare = async () => {
    triggerHaptic();
    const text = formatShareText(items, shopping, prefs);
    const mode = await shareShoppingList('Nákupní seznam MňamPlán', text);
    if (mode === 'clipboard') {
      onToast('Seznam zkopírován do schránky!');
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    triggerHaptic();
    onAddCustomItem(newName.trim(), newAmount.trim(), newAisle, Math.max(0, Number(newPrice) || 0));
    setNewName('');
    setNewAmount('');
    setNewPrice('35');
    setShowAddForm(false);
    onToast('Položka přidána do seznamu');
  };

  const displayedItems = filter === 'pantry' ? pantryItems : filter === 'buy' ? buyItems : items;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <h1 className="page-title">
            nákupní seznam<span className="brand-dot">.</span>
          </h1>
          <p className="page-subtitle">Skutečné akční i běžné ceny · {STORES[prefs.store].name}</p>
        </div>

        <button className="btn btn-primary btn-sm" onClick={handleShare}>
          <Share2 size={14} strokeWidth={2.7} /> Sdílet
        </button>
      </div>

      {/* Store switcher strip */}
      <div className="day-ribbon" style={{ marginTop: 10 }}>
        {(Object.keys(STORES) as StoreId[]).map((sid) => {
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

      {/* Total Summary Card */}
      <div className="summary-banner" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, opacity: 0.78 }}>ODHAD NÁKUPU</div>
            <div style={{ fontSize: 24, fontWeight: 900 }}>~{totalPrice.toLocaleString('cs-CZ')} Kč</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            {totalSaved > 0 && (
              <span className="pill" style={{ background: 'var(--promo-bg)', color: 'var(--promo-fg)', fontSize: 11.5, marginBottom: 4 }}>
                🔥 Ušetříš ~{totalSaved} Kč
              </span>
            )}
            <div style={{ fontSize: 15, fontWeight: 900 }}>
              V košíku: {checkedCount} / {totalToBuyCount}
            </div>
          </div>
        </div>

        <div className="budget-bar-track">
          <div className="budget-bar-fill" style={{ width: `${pct}%`, background: 'var(--green)' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 800 }}>
            Zbývá koupit za ~{remainingPrice.toLocaleString('cs-CZ')} Kč
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus size={13} /> Přidat
            </button>
            {checkedCount > 0 && (
              <button
                className="btn btn-secondary btn-sm"
                style={{ padding: '5px 9px', fontSize: 12 }}
                onClick={() => {
                  triggerHaptic();
                  onClearChecks();
                }}
                aria-label="Zrušit odškrtnutí"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add custom item form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="card-flat" style={{ padding: 14, marginTop: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 14.5, marginBottom: 8 }}>Přidat vlastní položku</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              className="input"
              placeholder="Např. Mléko do kávy, Toaletní papír..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
              <input
                className="input"
                placeholder="Množství (např. 2 ks)"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
              <input
                className="input"
                type="number"
                placeholder="Kč"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
            </div>
            <select
              className="input"
              value={newAisle}
              onChange={(e) => setNewAisle(e.target.value as Aisle)}
            >
              {AISLES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.emoji} {a.label}
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                Přidat na seznam
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowAddForm(false)}
              >
                Zrušit
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 7, marginTop: 12 }}>
        <button
          className={`toggle-chip ${filter === 'buy' ? 'selected-dark' : ''}`}
          style={{ fontSize: 12.5, padding: '6px 12px' }}
          onClick={() => setFilter('buy')}
        >
          K nákupu ({buyItems.length + shopping.customItems.length})
        </button>
        <button
          className={`toggle-chip ${filter === 'pantry' ? 'selected-dark' : ''}`}
          style={{ fontSize: 12.5, padding: '6px 12px' }}
          onClick={() => setFilter('pantry')}
        >
          🏠 Mám doma ({pantryItems.length})
        </button>
        <button
          className={`toggle-chip ${filter === 'all' ? 'selected-dark' : ''}`}
          style={{ fontSize: 12.5, padding: '6px 12px' }}
          onClick={() => setFilter('all')}
        >
          Vše
        </button>
      </div>

      {/* Grouped aisles */}
      {AISLES.map((aisle) => {
        const aisleItems = displayedItems.filter((i) => i.aisle === aisle.id);
        const customInAisle =
          filter === 'pantry' ? [] : shopping.customItems.filter((c) => c.aisle === aisle.id);

        if (aisleItems.length === 0 && customInAisle.length === 0) return null;

        return (
          <div key={aisle.id} className="aisle-card">
            <div className="aisle-header">
              <span>
                {aisle.emoji} {aisle.label}
              </span>
              <span className="pill" style={{ fontSize: 11, padding: '2px 8px' }}>
                {aisleItems.length + customInAisle.length}
              </span>
            </div>

            {aisleItems.map((item) => {
              const isChecked = shopping.checkedKeys.includes(item.key);
              const isPantry = shopping.pantryKeys.includes(item.key);
              const hasPromo = Boolean(item.matchedDeal);

              return (
                <div key={item.key} className={`shop-row ${isChecked ? 'checked' : ''}`}>
                  <button
                    className={`check-box ${isChecked ? 'checked' : ''}`}
                    onClick={() => {
                      triggerHaptic();
                      onToggleChecked(item.key);
                    }}
                    aria-label={`Odškrtnout ${item.name}`}
                  >
                    {isChecked && <Check size={15} strokeWidth={3.2} />}
                  </button>

                  <div
                    style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                    onClick={() => {
                      triggerHaptic();
                      onToggleChecked(item.key);
                    }}
                  >
                    <div className="shop-name" style={{ fontWeight: 800, fontSize: 14.5 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      {formatAmount(item.amount, item.unit)} ·{' '}
                      {item.usedIn.length > 1 ? `${item.usedIn.length} jídla` : item.usedIn[0]}
                    </div>
                    {item.matchedDeal ? (
                      <div
                        style={{
                          marginTop: 3,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          background: 'var(--promo-bg)',
                          color: 'var(--promo-fg)',
                          padding: '1px 6px',
                          borderRadius: 6,
                          fontSize: 10.5,
                          fontWeight: 900,
                        }}
                      >
                        <Tag size={10} />
                        {item.matchedDeal.shop}: {item.matchedDeal.priceRaw}{' '}
                        {item.matchedDeal.discountPct}
                      </div>
                    ) : item.packHint ? (
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 1 }}>
                        V obchodě: {item.packHint}
                      </div>
                    ) : null}
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    {hasPromo && item.regularPriceCzk > item.priceCzk && (
                      <div style={{ fontSize: 11, fontWeight: 700, textDecoration: 'line-through', color: 'var(--ink-muted)' }}>
                        ~{item.regularPriceCzk} Kč
                      </div>
                    )}
                    <div
                      style={{
                        fontWeight: 900,
                        fontSize: 13.5,
                        color: hasPromo ? 'var(--green)' : 'var(--ink)',
                      }}
                    >
                      ~{item.priceCzk} Kč
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      triggerHaptic();
                      onTogglePantry(item.key);
                    }}
                    title={isPantry ? 'Vrátit do nákupu' : 'Už mám doma'}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      border: '1.8px solid var(--ink)',
                      background: isPantry ? 'var(--yellow)' : 'var(--bg-soft)',
                      color: isPantry ? '#23140B' : 'var(--ink)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Home size={14} />
                  </button>
                </div>
              );
            })}

            {customInAisle.map((ci) => (
              <div key={ci.id} className={`shop-row ${ci.checked ? 'checked' : ''}`}>
                <button
                  className={`check-box ${ci.checked ? 'checked' : ''}`}
                  onClick={() => {
                    triggerHaptic();
                    onToggleCustomChecked(ci.id);
                  }}
                >
                  {ci.checked && <Check size={15} strokeWidth={3.2} />}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="shop-name" style={{ fontWeight: 800, fontSize: 14.5 }}>
                    {ci.name}{' '}
                    <span className="pill pill-tint" style={{ fontSize: 10, padding: '1px 6px' }}>
                      Vlastní
                    </span>
                  </div>
                  {ci.amount && (
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      {ci.amount}
                    </div>
                  )}
                </div>
                {ci.priceCzk > 0 && <div style={{ fontWeight: 900, fontSize: 13.5 }}>~{ci.priceCzk} Kč</div>}
                <button
                  onClick={() => onRemoveCustomItem(ci.id)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    border: '1.8px solid var(--ink)',
                    background: 'var(--promo-bg)',
                    color: 'var(--promo-fg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        );
      })}

      {filter === 'pantry' && pantryItems.length === 0 && (
        <div className="card-flat" style={{ padding: 20, marginTop: 14, textAlign: 'center' }}>
          <div style={{ fontWeight: 900, fontSize: 15 }}>Zatím tu nic není</div>
          <p style={{ margin: '6px 0 0', fontSize: 13, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Klepni na ikonku domečku 🏠 u surovin, které už máš doma — odečtou se z nákupu i ceny.
          </p>
        </div>
      )}
    </div>
  );
};
