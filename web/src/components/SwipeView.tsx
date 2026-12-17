import React, { useMemo, useRef, useState } from 'react';
import { Clock, Flame, Heart, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Recipe, StoreId, TasteProfile } from '../types';
import { getRecipePricePerServing } from '../utils/planner';
import { resolveImg } from '../data/images';
import { triggerHaptic } from '../utils/storage';

interface Props {
  recipes: Recipe[];
  taste: TasteProfile;
  store: StoreId;
  onRate: (recipeId: string, liked: boolean) => void;
  onUndoLast: (recipeId: string) => void;
  onResetTaste: () => void;
  onRegenerateWithTaste: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
}

export const SwipeView: React.FC<Props> = ({
  recipes,
  taste,
  store,
  onRate,
  onUndoLast,
  onResetTaste,
  onRegenerateWithTaste,
  onOpenRecipe,
}) => {
  const [history, setHistory] = useState<string[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef<number | null>(null);

  const unrated = useMemo(
    () => recipes.filter((r) => !taste.liked.includes(r.id) && !taste.disliked.includes(r.id)),
    [recipes, taste.liked, taste.disliked]
  );

  const current = unrated[0];
  const nextCard = unrated[1];

  const handleVote = (liked: boolean) => {
    if (!current) return;
    triggerHaptic();
    setHistory((h) => [current.id, ...h]);
    setDragX(0);
    setDragging(false);
    onRate(current.id, liked);
  };

  const startYRef = useRef<number | null>(null);
  const lockedHorizontalRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    lockedHorizontalRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;
    if (!lockedHorizontalRef.current) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        startXRef.current = null;
        startYRef.current = null;
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        lockedHorizontalRef.current = true;
        setDragging(true);
        try {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    }
    if (lockedHorizontalRef.current) {
      setDragX(dx);
    }
  };

  const handlePointerUp = () => {
    if (lockedHorizontalRef.current) {
      if (dragX > 85) {
        handleVote(true);
      } else if (dragX < -85) {
        handleVote(false);
      } else {
        setDragX(0);
        setDragging(false);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    lockedHorizontalRef.current = false;
  };

  const handleUndo = () => {
    const last = history[0];
    if (!last) return;
    triggerHaptic();
    setHistory((h) => h.slice(1));
    onUndoLast(last);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">
            mňam nebo ne<span className="brand-dot">?</span>
          </h1>
          <p className="page-subtitle">Swipuj doprava na jídla, která miluješ — plán se naučí tvůj vkus</p>
        </div>
        <span className="pill pill-yellow">
          ❤️ {taste.liked.length}
        </span>
      </div>

      {!current ? (
        <div className="card" style={{ padding: 24, marginTop: 18, textAlign: 'center' }}>
          <img
            src={resolveImg('./images/mascot.webp')}
            alt="Hotovo"
            style={{ width: 100, height: 100, objectFit: 'contain', margin: '0 auto 10px' }}
          />
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Všechna jídla ohodnocena!</h2>
          <p style={{ margin: '8px 0 16px', fontSize: 14, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Oblíbených: {taste.liked.length} · Vyřazených: {taste.disliked.length}. Nové týdny teď budou přesně podle tvé chuti.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-primary" onClick={onRegenerateWithTaste}>
              <Sparkles size={17} /> Naplánovat týden podle vkusu
            </button>
            <button className="btn btn-secondary" onClick={onResetTaste}>
              <RotateCcw size={16} /> Hodnotit znovu od začátku
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="swipe-stage">
            {/* Subtle card underneath */}
            {nextCard && (
              <div
                className="swipe-card"
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'scale(0.95) translateY(10px)',
                  opacity: 0.7,
                  pointerEvents: 'none',
                }}
              >
                <div className="swipe-photo-wrap">
                  <img src={nextCard.image} alt={nextCard.name} className="swipe-photo" />
                </div>
              </div>
            )}

            {/* Top interactive swipe card */}
            <div
              className="swipe-card"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: `translateX(${dragX}px) rotate(${dragX * 0.045}deg)`,
                transition: dragging ? 'none' : 'transform 0.22s ease',
                cursor: 'grab',
              }}
            >
              <div className="swipe-photo-wrap">
                <img src={current.image} alt={current.name} className="swipe-photo" draggable={false} />
                {dragX > 30 && (
                  <div className="swipe-stamp like" style={{ opacity: Math.min(1, dragX / 90) }}>
                    MŇAM! ❤️
                  </div>
                )}
                {dragX < -30 && (
                  <div className="swipe-stamp nope" style={{ opacity: Math.min(1, -dragX / 90) }}>
                    NECHCI ✕
                  </div>
                )}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    left: 10,
                    display: 'flex',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="pill pill-yellow">
                    <Clock size={12} /> {current.prepMin} min
                  </span>
                  <span className="pill pill-green">
                    ~{getRecipePricePerServing(current, store)} Kč / porce
                  </span>
                </div>
              </div>

              <div style={{ padding: '14px 16px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 21, fontWeight: 900, lineHeight: 1.2 }}>
                      {current.name}
                    </h2>
                    <p style={{ margin: '4px 0 10px', fontSize: 13.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      {current.subtitle}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="pill pill-tint">
                      <Flame size={12} color="#FF5A36" /> {current.macros.kcal} kcal
                    </span>
                    <span className="pill pill-blue">💪 {current.macros.protein} g B</span>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onOpenRecipe(current)}
                  >
                    Detail
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 18 }}>
            <button
              className="btn"
              onClick={() => handleVote(false)}
              style={{
                width: 64,
                height: 64,
                borderRadius: 99,
                padding: 0,
                background: 'var(--promo-bg)',
              }}
              aria-label="Nechci"
            >
              <X size={30} style={{ color: 'var(--promo-fg)' }} strokeWidth={3} />
            </button>

            <button
              className="btn btn-secondary"
              onClick={handleUndo}
              disabled={history.length === 0}
              style={{
                width: 48,
                height: 48,
                borderRadius: 99,
                padding: 0,
                opacity: history.length === 0 ? 0.45 : 1,
              }}
              aria-label="Zpět"
            >
              <RotateCcw size={20} strokeWidth={2.6} />
            </button>

            <button
              className="btn"
              onClick={() => handleVote(true)}
              style={{
                width: 64,
                height: 64,
                borderRadius: 99,
                padding: 0,
                background: 'var(--green-soft)',
              }}
              aria-label="Chutná mi"
            >
              <Heart size={28} fill="var(--green)" color="var(--green)" strokeWidth={2.5} />
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              Zbývá ohodnotit {unrated.length} z {recipes.length} receptů
            </span>
            {taste.liked.length >= 2 && (
              <div style={{ marginTop: 10 }}>
                <button className="btn btn-yellow btn-sm" onClick={onRegenerateWithTaste}>
                  <Sparkles size={14} /> Aktualizovat týden podle lajků
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
