import React, { useState } from 'react';
import { Camera, Globe, Search, X } from 'lucide-react';
import { PHOTO_GALLERY } from '../data/images';
import { triggerHaptic } from '../utils/storage';

interface Props {
  initialQuery?: string;
  currentImage: string;
  onPickImage: (src: string) => void;
  onClose: () => void;
}

const CS_TO_EN: [string, string][] = [
  ['kuřecí', 'chicken'],
  ['kureci', 'chicken'],
  ['kuře', 'chicken'],
  ['krůtí', 'turkey'],
  ['kruti', 'turkey'],
  ['hovězí', 'beef'],
  ['hovezi', 'beef'],
  ['vepřov', 'pork'],
  ['veprov', 'pork'],
  ['panenk', 'pork'],
  ['losos', 'salmon'],
  ['ryb', 'fish'],
  ['tuňák', 'tuna'],
  ['těstovin', 'pasta'],
  ['špaget', 'spaghetti'],
  ['rýž', 'rice'],
  ['brambor', 'potato'],
  ['polévk', 'soup'],
  ['guláš', 'goulash'],
  ['kari', 'curry'],
  ['burger', 'burger'],
  ['řízek', 'schnitzel'],
  ['řeck', 'greek'],
  ['souvlaki', 'souvlaki'],
  ['musak', 'moussaka'],
  ['salát', 'salad'],
  ['vejce', 'egg'],
  ['sýr', 'cheese'],
  ['palačink', 'pancake'],
  ['nudl', 'noodle'],
  ['tortill', 'wrap'],
  ['tacos', 'taco'],
  ['kuličk', 'meatballs'],
  ['čočka', 'lentil'],
  ['cizrn', 'chickpea'],
  ['houb', 'mushroom'],
  ['rizot', 'risotto'],
];

function translateCzechQuery(q: string): string {
  const low = q.toLowerCase();
  for (const [cs, en] of CS_TO_EN) {
    if (low.includes(cs)) return en;
  }
  return q.trim();
}

declare global {
  interface Window {
    __mnamOnPhotos?: (cbId: string, jsonStr: string) => void;
  }
}

export const PhotoPickerModal: React.FC<Props> = ({
  initialQuery = '',
  currentImage,
  onPickImage,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [onlineResults, setOnlineResults] = useState<{ title: string; url: string }[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleOnlineSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const raw = searchQuery.trim();
    if (!raw) return;
    triggerHaptic();
    setSearching(true);
    setSearchError(null);
    const term = translateCzechQuery(raw);

    const bridge = (window as unknown as {
      AndroidBridge?: { searchFoodPhotos?: (q: string, cbId: string) => void };
    }).AndroidBridge;

    if (bridge?.searchFoodPhotos) {
      const cbId = `ph_${Date.now()}`;
      const timer = window.setTimeout(() => {
        setSearching(false);
        setSearchError('Hledání trvalo příliš dlouho — zkus jiné slovo.');
      }, 10000);

      window.__mnamOnPhotos = (id, jsonStr) => {
        if (id !== cbId) return;
        window.clearTimeout(timer);
        setSearching(false);
        try {
          const parsed = JSON.parse(jsonStr) as { meals?: { strMeal: string; strMealThumb: string }[] };
          const items = (parsed.meals ?? []).slice(0, 15).map((m) => ({
            title: m.strMeal,
            url: m.strMealThumb,
          }));
          setOnlineResults(items);
          if (items.length === 0) setSearchError(`Pro „${term}“ nebyla nalezena žádná fotka — zkus jednodušší slovo (např. kuře, losos, těstoviny).`);
        } catch {
          setSearchError('Nepodařilo se načíst fotky.');
        }
      };

      bridge.searchFoodPhotos(term, cbId);
      return;
    }

    try {
      const resp = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(term)}`);
      const data = (await resp.json()) as { meals?: { strMeal: string; strMealThumb: string }[] };
      const items = (data.meals ?? []).slice(0, 15).map((m) => ({
        title: m.strMeal,
        url: m.strMealThumb,
      }));
      setOnlineResults(items);
      if (items.length === 0) setSearchError(`Pro „${term}“ nic nenalezeno.`);
    } catch {
      setSearchError('Bez připojení k internetu — vyber z 30 offline fotek níže.');
    } finally {
      setSearching(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 640;
        const maxH = 480;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          triggerHaptic();
          onPickImage(dataUrl);
          onClose();
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ fontWeight: 900, fontSize: 16 }}>Vybrat fotku jídla</div>
          <button className="btn btn-secondary btn-icon" onClick={onClose} aria-label="Zavřít">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Upload from Android phone gallery / camera */}
          <label
            className="btn btn-yellow"
            style={{ width: '100%', cursor: 'pointer', padding: '12px 16px' }}
          >
            <Camera size={18} /> Nahrát vlastní fotku z telefonu / foťáku
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
          </label>

          {/* Free live food photo search */}
          <form onSubmit={handleOnlineSearch} className="card-flat" style={{ padding: 12 }}>
            <div style={{ fontWeight: 900, fontSize: 13.5, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Globe size={15} /> Najít skutečnou fotku jídla online (zdarma)
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
                />
                <input
                  className="input"
                  style={{ padding: '8px 10px 8px 32px', fontSize: 13.5 }}
                  placeholder="Např. kuře, losos, guláš, pasta..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={searching}>
                {searching ? '…' : 'Hledat'}
              </button>
            </div>

            {searchError && (
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--promo-fg)', marginTop: 6 }}>{searchError}</div>
            )}

            {onlineResults.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, marginTop: 10 }}>
                {onlineResults.map((item, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => {
                      triggerHaptic();
                      onPickImage(item.url);
                      onClose();
                    }}
                    style={{
                      padding: 0,
                      border: '2px solid var(--ink)',
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: 'var(--bg-soft)',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={item.url}
                      alt={item.title}
                      style={{ width: '100%', height: 74, objectFit: 'cover', display: 'block' }}
                    />
                    <div
                      style={{
                        padding: '3px 5px',
                        fontSize: 10.5,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* 30 built-in crisp offline dish photos */}
          <div>
            <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 8 }}>
              🍽️ 30 vestavěných fotek (fungují i offline)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {PHOTO_GALLERY.map((item) => {
                const active = currentImage === item.src;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => {
                      triggerHaptic();
                      onPickImage(item.src);
                      onClose();
                    }}
                    style={{
                      padding: 0,
                      border: active ? '3px solid var(--accent)' : '2px solid var(--ink)',
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: 'var(--surface)',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={item.src}
                      alt={item.label}
                      style={{ width: '100%', height: 72, objectFit: 'cover', display: 'block' }}
                    />
                    <div
                      style={{
                        padding: '3px 5px',
                        fontSize: 10.5,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
