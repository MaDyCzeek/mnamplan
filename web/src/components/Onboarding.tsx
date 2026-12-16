import React, { useState } from 'react';
import { ArrowRight, Check, ChefHat, Sparkles, Utensils } from 'lucide-react';
import type { Appliance, Category, DayKey, DietaryFilter, StoreId, UserPreferences } from '../types';
import { APPLIANCES, CATEGORIES, DAYS, DIETARY_FILTERS, STORES } from '../data/constants';
import { resolveImg } from '../data/images';
import { triggerHaptic } from '../utils/storage';

interface Props {
  initialPrefs: UserPreferences;
  onComplete: (prefs: UserPreferences) => void;
}

export const Onboarding: React.FC<Props> = ({ initialPrefs, onComplete }) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [prefs, setPrefs] = useState<UserPreferences>(initialPrefs);

  const toggleDay = (d: DayKey) => {
    triggerHaptic();
    setPrefs((p) => {
      const exists = p.cookDays.includes(d);
      if (exists && p.cookDays.length === 1) return p;
      return {
        ...p,
        cookDays: exists ? p.cookDays.filter((x) => x !== d) : [...p.cookDays, d],
      };
    });
  };

  const toggleAppliance = (a: Appliance) => {
    triggerHaptic();
    setPrefs((p) => {
      const exists = p.appliances.includes(a);
      if (exists && p.appliances.length === 1) return p;
      return {
        ...p,
        appliances: exists ? p.appliances.filter((x) => x !== a) : [...p.appliances, a],
      };
    });
  };

  const toggleCategory = (c: Category) => {
    triggerHaptic();
    setPrefs((p) => {
      const exists = p.preferredCategories.includes(c);
      if (exists && p.preferredCategories.length === 1) return p;
      return {
        ...p,
        preferredCategories: exists
          ? p.preferredCategories.filter((x) => x !== c)
          : [...p.preferredCategories, c],
      };
    });
  };

  const toggleDietary = (f: DietaryFilter) => {
    triggerHaptic();
    setPrefs((p) => {
      const curr = p.dietaryFilters ?? [];
      const exists = curr.includes(f);
      return {
        ...p,
        dietaryFilters: exists ? curr.filter((x) => x !== f) : [...curr, f],
      };
    });
  };

  if (step === 0) {
    return (
      <div
        className="app-shell onboarding-shell"
        style={{
          padding: '24px 20px 28px',
          justifyContent: 'space-between',
          textAlign: 'center',
        }}
      >
        <div style={{ marginTop: 10 }}>
          <img
            src={resolveImg('./images/mascot.webp')}
            alt="MňamPlán maskot"
            style={{
              width: 148,
              height: 148,
              objectFit: 'contain',
              borderRadius: 28,
              margin: '0 auto 6px',
              display: 'block',
            }}
          />
          <h1 style={{ fontSize: 38, fontWeight: 900, margin: 0, letterSpacing: '-0.03em' }}>
            MňamPlán<span className="brand-dot">.</span>
          </h1>
          <p style={{ margin: '6px 0 18px', fontSize: 15, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Týdenní jídelníček a nákupní seznam za 10 sekund
          </p>

          {/* 3-dish collage just like NomNom */}
          <div style={{ position: 'relative', maxWidth: 360, margin: '0 auto 18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr 1fr', gap: 6, alignItems: 'center' }}>
              <img
                src={resolveImg('./images/curry.webp')}
                alt="Kari"
                style={{
                  width: '100%',
                  height: 92,
                  objectFit: 'cover',
                  borderRadius: 16,
                  border: '2.5px solid var(--ink)',
                  transform: 'rotate(-2deg)',
                }}
              />
              <img
                src={resolveImg('./images/burger.webp')}
                alt="Burger"
                style={{
                  width: '100%',
                  height: 112,
                  objectFit: 'cover',
                  borderRadius: 18,
                  border: '2.5px solid var(--ink)',
                  zIndex: 2,
                }}
              />
              <img
                src={resolveImg('./images/pasta.webp')}
                alt="Těstoviny"
                style={{
                  width: '100%',
                  height: 92,
                  objectFit: 'cover',
                  borderRadius: 16,
                  border: '2.5px solid var(--ink)',
                  transform: 'rotate(2deg)',
                }}
              />
            </div>
            <div
              style={{
                display: 'inline-block',
                marginTop: -16,
                position: 'relative',
                zIndex: 3,
                background: 'var(--yellow)',
                border: '2.5px solid var(--ink)',
                borderRadius: 999,
                padding: '6px 16px',
                fontWeight: 900,
                fontSize: 13.5,
                boxShadow: '0 3px 0 var(--ink)',
              }}
            >
              celý tvůj týden · obědy, večeře i nákup
            </div>
          </div>

          <div className="card" style={{ padding: 14, textAlign: 'left' }}>
            {[
              { emoji: '✅', title: '100% zdarma navždy', desc: 'Žádné předplatné, žádné reklamy ani účet.' },
              { emoji: '🛒', title: 'Jeden chytrý nákupní seznam', desc: 'Rozdělený podle uliček s odhadem v Kč.' },
              { emoji: '🔥', title: 'Obědy i večeře + makra', desc: 'České recepty, horkovzdušná fritéza i fitness.' },
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: idx === 0 ? '2px 0 9px' : idx === 2 ? '9px 0 2px' : '9px 0',
                  borderBottom: idx < 2 ? '1.5px solid rgba(35,20,11,0.1)' : 'none',
                }}
              >
                <span style={{ fontSize: 22 }}>{item.emoji}</span>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 14 }}>{item.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-muted)' }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: '15px 20px', fontSize: 17, marginTop: 18 }}
          onClick={() => {
            triggerHaptic();
            setStep(1);
          }}
        >
          Nastavit můj jídelníček <ArrowRight size={20} strokeWidth={2.8} />
        </button>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="app-shell onboarding-shell" style={{ padding: '20px 18px 28px', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span className="pill pill-yellow">Krok 1 z 2</span>
            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-muted)' }}>Rozpočet a obchod</span>
          </div>

          <h1 className="page-title">
            pro koho vaříš<span className="brand-dot">.</span>
          </h1>
          <p className="page-subtitle">Přizpůsobíme porce, ceny v obchodě i typ jídel.</p>

          {/* Servings */}
          <div className="card-flat" style={{ padding: 14, marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 15 }}>Počet porcí</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 600 }}>
                  Pro kolik lidí obvykle vaříš
                </div>
              </div>
              <div className="stepper">
                <button
                  onClick={() => {
                    triggerHaptic();
                    setPrefs((p) => ({ ...p, servings: Math.max(1, p.servings - 1) }));
                  }}
                >
                  −
                </button>
                <span>{prefs.servings}</span>
                <button
                  onClick={() => {
                    triggerHaptic();
                    setPrefs((p) => ({ ...p, servings: Math.min(8, p.servings + 1) }));
                  }}
                >
                  +
                </button>
              </div>
            </div>

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1.5px solid rgba(35,20,11,0.1)' }}>
              <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 8 }}>Která jídla plánovat?</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className={`toggle-chip ${prefs.planLunches ? 'selected' : ''}`}
                  style={{ justifyContent: 'center', padding: '10px' }}
                  onClick={() => {
                    triggerHaptic();
                    if (prefs.planLunches && !prefs.planDinners) return;
                    setPrefs((p) => ({ ...p, planLunches: !p.planLunches }));
                  }}
                >
                  ☀️ Obědy {prefs.planLunches && <Check size={15} strokeWidth={3} />}
                </button>
                <button
                  className={`toggle-chip ${prefs.planDinners ? 'selected' : ''}`}
                  style={{ justifyContent: 'center', padding: '10px' }}
                  onClick={() => {
                    triggerHaptic();
                    if (prefs.planDinners && !prefs.planLunches) return;
                    setPrefs((p) => ({ ...p, planDinners: !p.planDinners }));
                  }}
                >
                  🌙 Večeře {prefs.planDinners && <Check size={15} strokeWidth={3} />}
                </button>
              </div>
            </div>
          </div>

          {/* Store */}
          <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
            <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Kde nejčastěji nakupuješ?</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(Object.keys(STORES) as StoreId[])
                .filter((sid) => sid !== 'rohlik')
                .map((sid) => {
                const s = STORES[sid];
                const active = prefs.store === sid;
                return (
                  <button
                    key={sid}
                    onClick={() => {
                      triggerHaptic();
                      setPrefs((p) => ({ ...p, store: sid }));
                    }}
                    style={{
                      padding: '10px 6px',
                      borderRadius: 14,
                      border: '2px solid var(--ink)',
                      background: active ? 'var(--yellow)' : 'var(--surface)',
                      boxShadow: active ? '0 3px 0 var(--ink)' : '0 1.5px 0 var(--ink)',
                      fontWeight: 900,
                      fontSize: 13.5,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        background: s.badgeBg,
                        color: s.badgeFg,
                        padding: '2px 8px',
                        borderRadius: 99,
                        fontSize: 11,
                        fontWeight: 900,
                      }}
                    >
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Budget */}
          <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontWeight: 900, fontSize: 15 }}>Týdenní rozpočet</span>
              <span style={{ fontWeight: 900, fontSize: 20, color: 'var(--accent)' }}>
                {prefs.weeklyBudgetCzk.toLocaleString('cs-CZ')} Kč
              </span>
            </div>
            <input
              type="range"
              min={800}
              max={6000}
              step={100}
              value={prefs.weeklyBudgetCzk}
              onChange={(e) => setPrefs((p) => ({ ...p, weeklyBudgetCzk: Number(e.target.value) }))}
              style={{ width: '100%', accentColor: 'var(--accent)', marginTop: 10 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
              <span>800 Kč (úsporně)</span>
              <span>6 000 Kč</span>
            </div>
          </div>
        </div>

        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: '15px 20px', fontSize: 16, marginTop: 18 }}
          onClick={() => {
            triggerHaptic();
            setStep(2);
          }}
        >
          Pokračovat <ArrowRight size={19} strokeWidth={2.8} />
        </button>
      </div>
    );
  }

  return (
    <div className="app-shell onboarding-shell" style={{ padding: '20px 18px 28px', justifyContent: 'space-between' }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="pill pill-yellow">Krok 2 z 2</span>
          <button
            style={{ background: 'none', border: 'none', fontWeight: 800, color: 'var(--ink-muted)' }}
            onClick={() => setStep(1)}
          >
            ← Zpět
          </button>
        </div>

        <h1 className="page-title">
          tvoje kuchyně a chutě<span className="brand-dot">.</span>
        </h1>
        <p className="page-subtitle">Vyber, co máš doma a na co míváš nejčastěji chuť.</p>

        {/* Appliances */}
        <div className="card-flat" style={{ padding: 14, marginTop: 14 }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 9, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ChefHat size={18} /> Spotřebiče v kuchyni
          </div>
          <div className="chip-grid">
            {APPLIANCES.map((a) => {
              const sel = prefs.appliances.includes(a.id);
              return (
                <button
                  key={a.id}
                  className={`toggle-chip ${sel ? 'selected' : ''}`}
                  onClick={() => toggleAppliance(a.id)}
                >
                  {a.emoji} {a.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categories */}
        <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 9, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Utensils size={18} /> Jaký styl jídel máš rád/a?
          </div>
          <div className="chip-grid">
            {CATEGORIES.map((c) => {
              const sel = prefs.preferredCategories.includes(c.id);
              return (
                <button
                  key={c.id}
                  className={`toggle-chip ${sel ? 'selected' : ''}`}
                  onClick={() => toggleCategory(c.id)}
                >
                  {c.emoji} {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dietary & Allergens */}
        <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>🛡️ Alergeny a omezení (volitelné)</div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
            Tvrdý filtr — zakliknuté alergeny nebo potraviny ti aplikace nikdy nenabídne.
          </div>
          <div className="chip-grid">
            {DIETARY_FILTERS.map((f) => {
              const sel = (prefs.dietaryFilters ?? []).includes(f.id);
              return (
                <button
                  key={f.id}
                  className={`toggle-chip ${sel ? 'selected' : ''}`}
                  style={{ fontSize: 12.5, padding: '6px 10px' }}
                  onClick={() => toggleDietary(f.id)}
                >
                  {f.emoji} {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cook days */}
        <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 9 }}>Které dny chceš naplánovat?</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
            {DAYS.map((d) => {
              const sel = prefs.cookDays.includes(d.key);
              return (
                <button
                  key={d.key}
                  onClick={() => toggleDay(d.key)}
                  style={{
                    padding: '9px 0',
                    borderRadius: 12,
                    border: '2px solid var(--ink)',
                    background: sel ? 'var(--ink)' : 'var(--surface)',
                    color: sel ? '#FFF8EE' : 'var(--ink)',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  {d.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        className="btn btn-primary"
        style={{ width: '100%', padding: '15px 20px', fontSize: 16, marginTop: 18 }}
        onClick={() => {
          triggerHaptic();
          onComplete({ ...prefs, onboarded: true });
        }}
      >
        <Sparkles size={19} strokeWidth={2.5} /> Vytvořit týdenní jídelníček
      </button>
    </div>
  );
};
