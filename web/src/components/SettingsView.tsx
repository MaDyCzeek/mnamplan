import React, { useState } from 'react';
import { Check, CloudDownload, Copy, Download, Moon, RefreshCw, RotateCcw, Sparkles, Sun, Upload } from 'lucide-react';
import type { Appliance, Category, DayKey, DietaryFilter, StoreId, TasteProfile, UserPreferences } from '../types';
import { APPLIANCES, CATEGORIES, DAYS, DIETARY_FILTERS, STORES } from '../data/constants';
import { resolveImg } from '../data/images';
import {
  APP_BUILD,
  APP_VERSION,
  downloadJsonFile,
  exportAllBackupJson,
  type OtaStatusPayload,
  shareShoppingList,
  triggerHaptic,
} from '../utils/storage';

interface Props {
  prefs: UserPreferences;
  taste: TasteProfile;
  customRecipesCount: number;
  matchingRecipesCount: number;
  totalRecipesCount: number;
  otaState: OtaStatusPayload;
  onUpdatePrefs: (next: UserPreferences) => void;
  onRegenerateWeek: () => void;
  onResetTaste: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string; recipesCount?: number };
  onCheckOtaUpdate: () => void;
  onReloadForOta: () => void;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<Props> = ({
  prefs,
  taste,
  customRecipesCount,
  matchingRecipesCount,
  totalRecipesCount,
  otaState,
  onUpdatePrefs,
  onRegenerateWeek,
  onResetTaste,
  onImportBackup,
  onCheckOtaUpdate,
  onReloadForOta,
  onToast,
}) => {
  const [showPasteRestore, setShowPasteRestore] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const toggleDay = (d: DayKey) => {
    triggerHaptic();
    const exists = prefs.cookDays.includes(d);
    if (exists && prefs.cookDays.length === 1) return;
    onUpdatePrefs({
      ...prefs,
      cookDays: exists ? prefs.cookDays.filter((x) => x !== d) : [...prefs.cookDays, d],
    });
  };

  const toggleAppliance = (a: Appliance) => {
    triggerHaptic();
    const exists = prefs.appliances.includes(a);
    if (exists && prefs.appliances.length === 1) return;
    onUpdatePrefs({
      ...prefs,
      appliances: exists ? prefs.appliances.filter((x) => x !== a) : [...prefs.appliances, a],
    });
  };

  const toggleCategory = (c: Category) => {
    triggerHaptic();
    const exists = prefs.preferredCategories.includes(c);
    if (exists && prefs.preferredCategories.length === 1) return;
    onUpdatePrefs({
      ...prefs,
      preferredCategories: exists
        ? prefs.preferredCategories.filter((x) => x !== c)
        : [...prefs.preferredCategories, c],
    });
  };

  const toggleDietary = (f: DietaryFilter) => {
    triggerHaptic();
    const curr = prefs.dietaryFilters ?? [];
    const exists = curr.includes(f);
    onUpdatePrefs({
      ...prefs,
      dietaryFilters: exists ? curr.filter((x) => x !== f) : [...curr, f],
    });
  };

  const handleExportBackup = async () => {
    triggerHaptic();
    const json = exportAllBackupJson();
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `mnamplan-zaloha-${stamp}.json`;
    if (window.AndroidBridge?.shareText) {
      await shareShoppingList(`MňamPlán záloha (${stamp})`, json);
      onToast('Záloha připravena ke sdílení / uložení!');
    } else {
      downloadJsonFile(filename, json);
      onToast(`Soubor ${filename} stažen!`);
    }
  };

  const handleCopyBackup = async () => {
    triggerHaptic();
    const json = exportAllBackupJson();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        onToast('Záloha zkopírována do schránky!');
        return;
      }
    } catch {
      // fall through
    }
    await shareShoppingList('MňamPlán záloha', json);
    onToast('Záloha připravena ke sdílení!');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(content);
      if (res.ok) {
        onToast(`Záloha obnovena! (${res.recipesCount ?? 0} vlastních receptů)`);
      } else {
        onToast(res.error ?? 'Nepodařilo se obnovit zálohu.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div>
      <h1 className="page-title">
        nastavení<span className="brand-dot">.</span>
      </h1>
      <p className="page-subtitle">Uprav si vzhled, porce, vaření na 2 dny, obchod i zálohu</p>

      {/* Free badge */}
      <div className="card-flat" style={{ padding: 13, marginTop: 14, background: 'var(--green-soft)', display: 'flex', alignItems: 'center', gap: 12 }}>
        <img
          src={resolveImg('./images/mascot.webp')}
          alt="MňamPlán"
          style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'contain' }}
        />
        <div>
          <div style={{ fontWeight: 900, fontSize: 14.5 }}>MňamPlán. v{APP_VERSION} — 100% Zdarma</div>
          <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>
            Vše běží přímo v telefonu bez předplatného, bez reklam a bez účtu.
          </div>
        </div>
      </div>

      {/* Appearance (Dark Mode) */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Vzhled aplikace</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            className={`toggle-chip ${!prefs.darkMode ? 'selected' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => {
              triggerHaptic();
              onUpdatePrefs({ ...prefs, darkMode: false });
            }}
          >
            <Sun size={15} /> Světlý {!prefs.darkMode && <Check size={14} strokeWidth={3} />}
          </button>
          <button
            className={`toggle-chip ${prefs.darkMode ? 'selected' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => {
              triggerHaptic();
              onUpdatePrefs({ ...prefs, darkMode: true });
            }}
          >
            <Moon size={15} /> Tmavý {prefs.darkMode && <Check size={14} strokeWidth={3} />}
          </button>
        </div>
      </div>

      {/* Household & meals */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 15 }}>Výchozí počet porcí</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
              Automaticky přepočítá nákupní seznam
            </div>
          </div>
          <div className="stepper">
            <button onClick={() => onUpdatePrefs({ ...prefs, servings: Math.max(1, prefs.servings - 1) })}>−</button>
            <span>{prefs.servings}</span>
            <button onClick={() => onUpdatePrefs({ ...prefs, servings: Math.min(8, prefs.servings + 1) })}>+</button>
          </div>
        </div>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1.5px solid var(--border-subtle)' }}>
          <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 8 }}>Plánovaná jídla</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className={`toggle-chip ${prefs.planLunches ? 'selected' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => {
                if (prefs.planLunches && !prefs.planDinners) return;
                onUpdatePrefs({ ...prefs, planLunches: !prefs.planLunches });
              }}
            >
              ☀️ Obědy {prefs.planLunches && <Check size={14} strokeWidth={3} />}
            </button>
            <button
              className={`toggle-chip ${prefs.planDinners ? 'selected' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => {
                if (prefs.planDinners && !prefs.planLunches) return;
                onUpdatePrefs({ ...prefs, planDinners: !prefs.planDinners });
              }}
            >
              🌙 Večeře {prefs.planDinners && <Check size={14} strokeWidth={3} />}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1.5px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 14 }}>📦 Vaření na 2 dny (Meal Prep)</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                Při generování týdne automaticky spáruje 2 dny za sebou — uvaříš jednou větší dávku, druhý den jen ohřeješ.
              </div>
            </div>
            <button
              className={`toggle-chip ${prefs.mealPrepTwoDays ? 'selected' : ''}`}
              style={{ flexShrink: 0, padding: '7px 12px' }}
              onClick={() => {
                triggerHaptic();
                onUpdatePrefs({ ...prefs, mealPrepTwoDays: !prefs.mealPrepTwoDays });
              }}
            >
              {prefs.mealPrepTwoDays ? 'Zapnuto ✓' : 'Vypnuto'}
            </button>
          </div>
        </div>
      </div>

      {/* Budget & store */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontWeight: 900, fontSize: 15 }}>Týdenní rozpočet</span>
          <span style={{ fontWeight: 900, fontSize: 19, color: 'var(--accent)' }}>
            {prefs.weeklyBudgetCzk.toLocaleString('cs-CZ')} Kč
          </span>
        </div>
        <input
          type="range"
          min={800}
          max={6000}
          step={100}
          value={prefs.weeklyBudgetCzk}
          onChange={(e) => onUpdatePrefs({ ...prefs, weeklyBudgetCzk: Number(e.target.value) })}
          style={{ width: '100%', accentColor: 'var(--accent)', marginTop: 8 }}
        />

        <div style={{ fontWeight: 900, fontSize: 14, marginTop: 12, marginBottom: 4 }}>
          Vybrané obchody (akce a ceny jen z vybraných)
        </div>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
          Klepnutím zaškrtni jeden obchod (např. jen Lidl), nebo klidně i více najednou.
        </div>
        <div className="chip-grid">
          {(Object.keys(STORES) as StoreId[]).map((sid) => {
            const s = STORES[sid];
            const currentList =
              prefs.selectedStores && prefs.selectedStores.length > 0 ? prefs.selectedStores : [prefs.store];
            const isSelected = currentList.includes(sid);
            return (
              <button
                key={sid}
                className={`toggle-chip ${isSelected ? 'selected' : ''}`}
                style={{ fontSize: 12.5, padding: '6px 11px' }}
                onClick={() => {
                  triggerHaptic();
                  let nextList: StoreId[];
                  if (isSelected) {
                    if (currentList.length === 1) return;
                    nextList = currentList.filter((x) => x !== sid);
                  } else {
                    nextList = [...currentList, sid];
                  }
                  onUpdatePrefs({ ...prefs, store: nextList[0], selectedStores: nextList });
                }}
              >
                {s.name}{sid === 'rohlik' ? ' (bez letáků)' : ''} {isSelected && <Check size={13} strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cook days */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Dny, kdy vaříš</div>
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
                  color: sel ? 'var(--bg)' : 'var(--ink)',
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

      {/* Hard Dietary & Allergen Filters */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <div style={{ fontWeight: 900, fontSize: 15 }}>🛡️ Alergeny a stravovací omezení</div>
          <span className="pill pill-green" style={{ fontSize: 11 }}>
            {matchingRecipesCount}/{totalRecipesCount} receptů
          </span>
        </div>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
          Tvrdý filtr pro celý plánovač, swipování i generátor ze slev — zakliknuté položky aplikace striktně vynechá.
        </div>
        <div className="chip-grid">
          {DIETARY_FILTERS.map((f) => {
            const active = (prefs.dietaryFilters ?? []).includes(f.id);
            return (
              <button
                key={f.id}
                className={`toggle-chip ${active ? 'selected' : ''}`}
                style={{ fontSize: 12.5, padding: '6px 10px' }}
                title={f.desc}
                onClick={() => toggleDietary(f.id)}
              >
                {f.emoji} {f.label} {active && <Check size={13} strokeWidth={3} />}
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 8, opacity: 0.9 }}>
          ℹ️ Filtry vycházejí ze základních surovin receptů — u závažných alergií vždy kontroluj složení na obalu výrobků.
        </div>
      </div>

      {/* Appliances */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Moje kuchyňské spotřebiče</div>
        <div className="chip-grid">
          {APPLIANCES.map((a) => (
            <button
              key={a.id}
              className={`toggle-chip ${prefs.appliances.includes(a.id) ? 'selected' : ''}`}
              onClick={() => toggleAppliance(a.id)}
            >
              {a.emoji} {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 8 }}>Preferovaný styl receptů</div>
        <div className="chip-grid">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={`toggle-chip ${prefs.preferredCategories.includes(c.id) ? 'selected' : ''}`}
              onClick={() => toggleCategory(c.id)}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>💾 Záloha vlastních receptů a nastavení</div>
        <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
          Uloží všech {customRecipesCount} vlastních receptů, nastavení, jídelníček i vkus do jednoho souboru JSON — hodí se při výměně telefonu.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn btn-yellow btn-sm" onClick={() => void handleExportBackup()}>
            <Download size={14} /> Exportovat zálohu
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => void handleCopyBackup()}>
            <Copy size={14} /> Kopírovat JSON
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, marginTop: 8 }}>
          <label
            className="btn btn-secondary btn-sm"
            style={{ cursor: 'pointer', margin: 0 }}
          >
            <Upload size={14} /> Obnovit ze souboru (.json)
            <input
              type="file"
              accept=".json,application/json,text/plain,*/*"
              style={{ display: 'none' }}
              onChange={handleFileImport}
            />
          </label>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowPasteRestore((v) => !v)}
          >
            {showPasteRestore ? 'Skrýt' : 'Vložit text'}
          </button>
        </div>

        {showPasteRestore && (
          <div style={{ marginTop: 10 }}>
            <textarea
              className="input"
              rows={4}
              placeholder='Vlož zkopírovaný text zálohy (začíná {"app": "MnamPlan"...)'
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: 11.5 }}
            />
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 6, width: '100%' }}
              onClick={() => {
                triggerHaptic();
                const res = onImportBackup(pasteText);
                if (res.ok) {
                  setPasteText('');
                  setShowPasteRestore(false);
                  onToast(`Záloha obnovena! (${res.recipesCount ?? 0} vlastních receptů)`);
                } else {
                  onToast(res.error ?? 'Neplatná záloha.');
                }
              }}
            >
              Obnovit z textu
            </button>
          </div>
        )}
      </div>

      {/* PWA Install Guide (visible when opened in browser on iPhone/Android/PC) */}
      {!window.AndroidBridge && (
        <div className="card-flat" style={{ padding: 14, marginTop: 12, background: 'var(--blue-soft)' }}>
          <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>📲 Nainstalovat jako aplikaci (PWA)</div>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, opacity: 0.9 }}>
            MňamPlán funguje plnohodnotně i bez APK a offline: na <strong>iPhonu (Safari)</strong> klepni na <em>Sdílet → Přidat na plochu</em>; na <strong>Androidu (Chrome)</strong> klepni na <em>⋮ → Přidat na plochu / Nainstalovat</em>.
          </p>
        </div>
      )}

      {/* OTA Auto Updates (GitHub Pages) */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 15 }}>🚀 Automatické aktualizace (GitHub)</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
              Verze v{APP_VERSION} (build {APP_BUILD}) · aktualizace se stahují samy na pozadí bez přeinstalace APK.
            </div>
          </div>
        </div>

        {otaState.message && (
          <div
            style={{
              marginTop: 8,
              padding: '8px 10px',
              borderRadius: 10,
              background: otaState.status === 'ready' ? 'var(--green-soft)' : 'var(--bg-soft)',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {otaState.message}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          {otaState.status === 'ready' ? (
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={onReloadForOta}>
              <RefreshCw size={14} /> Restartovat a použít v{otaState.version ?? 'novou'}
            </button>
          ) : (
            <button
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              disabled={otaState.status === 'checking' || otaState.status === 'downloading'}
              onClick={() => {
                triggerHaptic();
                onCheckOtaUpdate();
              }}
            >
              <CloudDownload size={14} />{' '}
              {otaState.status === 'checking'
                ? 'Kontroluji GitHub...'
                : otaState.status === 'downloading'
                ? 'Stahuji aktualizaci...'
                : 'Zkontrolovat aktualizace'}
            </button>
          )}
        </div>
      </div>

      {/* Optional Free AI Chef Key */}
      <div className="card-flat" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>✨ Volitelný AI šéfkuchař (zdarma)</div>
        <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
          Vestavěný generátor funguje zcela zdarma i bez klíče. Chceš-li navíc neomezené AI recepty přes Google Gemini (bezplatný tarif z aistudio.google.com), zadej svůj klíč:
        </p>
        <input
          className="input"
          type="password"
          placeholder="AIza... (volitelné, zůstává jen v telefonu)"
          value={prefs.geminiApiKey ?? ''}
          onChange={(e) => onUpdatePrefs({ ...prefs, geminiApiKey: e.target.value })}
        />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
        <button
          className="btn btn-primary"
          onClick={() => {
            triggerHaptic();
            onRegenerateWeek();
          }}
        >
          <RefreshCw size={17} /> Přegenerovat jídelníček dle nastavení
        </button>

        <button
          className="btn btn-secondary"
          onClick={() => {
            triggerHaptic();
            onResetTaste();
          }}
        >
          <RotateCcw size={16} /> Resetovat swipování (❤️ {taste.liked.length} / ✕ {taste.disliked.length})
        </button>

        <button
          className="btn btn-yellow"
          onClick={() => onUpdatePrefs({ ...prefs, onboarded: false })}
        >
          <Sparkles size={16} /> Znovu spustit úvodního průvodce
        </button>
      </div>
    </div>
  );
};
