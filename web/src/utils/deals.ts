import type { DealsCache, Ingredient, LiveDeal, LiveFlyer, Recipe, StoreId, ThemeWeekId } from '../types';
import { THEME_WEEKS } from '../data/constants';

interface MatcherRule {
  key: string;
  patterns: string[];
  exclude?: string[];
  maxGramOrMl?: number;
  packHint: string;
}

// Surgical keyword dictionary with strict negative exclusions so e.g.
// "Sladká mletá paprika" NEVER matches fresh "Paprika červená",
// "Máslo" NEVER matches "Margarín máslová příchuť Perla 950 g",
// "Vejce" NEVER matches "Vaječný likér", etc.
const INGREDIENT_MATCHERS: MatcherRule[] = [
  {
    key: 'kureci prsa',
    patterns: ['kuřecí prsn', 'kureci prsn', 'kuřecí prsa', 'kureci prsa', 'kuřecí řízky', 'kureci rizky'],
    exclude: ['salám', 'salam', 'šunk', 'sunk', 'paštik', 'pastik', 'konzerv', 'kapsičk', 'granul', 'polévk', 'vývar', 'nuget'],
    packHint: 'běžně ~169 Kč / 1 kg',
  },
  {
    key: 'kureci stehna',
    patterns: ['kuřecí stehenn', 'kuřecí stehn', 'kureci stehn', 'kuřecí čtvrtk'],
    exclude: ['salám', 'paštik', 'konzerv', 'polévk', 'psí', 'kočič'],
    packHint: 'běžně ~149 Kč / 1 kg',
  },
  {
    key: 'kruti prsa',
    patterns: ['krůtí prsa', 'kruti prsa', 'krůtí prsn', 'krůtí mleté'],
    exclude: ['šunk', 'salám', 'paštik', 'konzerv', 'psí', 'kočič'],
    packHint: 'běžně ~219 Kč / 1 kg',
  },
  {
    key: 'mlete hovezi',
    patterns: ['mleté hovězí', 'mlete hovezi', 'hovězí mleté', 'maso mleté', 'mleté maso'],
    exclude: ['koření', 'koreni', 'směs koření', 'omáčk'],
    packHint: 'běžně ~229 Kč / 1 kg',
  },
  {
    key: 'hovezi',
    patterns: ['hovězí zadní', 'hovězí kližka', 'hovězí plec', 'hovězí svíčková', 'hovězí maso', 'hovězí roštěn'],
    exclude: ['vývar', 'bujón', 'polévk', 'konzerv', 'salám', 'paštik', 'psí', 'kočič', 'granul', 'kapsičk'],
    packHint: 'běžně ~299 Kč / 1 kg',
  },
  {
    key: 'veprove',
    patterns: ['vepřová panen', 'vepřová plec', 'vepřová kýta', 'vepřová pečen', 'vepřová krkovi', 'vepřové maso'],
    exclude: ['konzerv', 'paštik', 'sádlo', 'sadlo', 'salám', 'šunk', 'klobás', 'psí', 'kočič'],
    packHint: 'běžně ~169 Kč / 1 kg',
  },
  {
    key: 'losos',
    patterns: ['losos', 'filet z lososa'],
    exclude: ['paštik', 'pomazánk', 'kapsičk', 'kočič', 'psí', 'granul', 'olej pro'],
    packHint: 'běžně ~449 Kč / 1 kg',
  },
  {
    key: 'slanina',
    patterns: ['anglická slanina', 'slanina'],
    exclude: ['chips', 'tyčink', 'příchuť', 'prichut', 'omáčk'],
    packHint: 'běžně ~36,90 Kč / 100 g',
  },
  {
    key: 'sunka',
    patterns: ['šunka nejvyšší', 'šunka dušená', 'šunka výběrová', 'kuřecí šunka', 'krůtí šunka'],
    exclude: ['chips', 'pizza', 'baget', 'toust'],
    packHint: 'běžně ~29,90 Kč / 100 g',
  },
  {
    key: 'vejce',
    patterns: ['vejce', 'vajíčka'],
    exclude: ['likér', 'liker', 'vaječ', 'čokolád', 'cokolad', 'kinder', 'těstovin', 'nudl', 'majonéz', 'salát'],
    packHint: 'běžně ~59,90 Kč / 10 ks',
  },
  {
    key: 'maslo',
    patterns: ['máslo', 'maslo'],
    exclude: [
      'margarín', 'margarin', 'perla', 'rama', 'flora', 'hera', 'máslová', 'maslova', 'příchuť', 'prichut',
      'arašíd', 'arasid', 'ořech', 'orech', 'kakaov', 'ghí', 'ghi', 'přepuštěn', 'tělov', 'balzám',
      'sušenk', 'vánoč', 'vanoc', 'croissant', 'pečiv', 'rohlík', 'brioš', 'pomazánk', 'sádlo', 'krém',
    ],
    maxGramOrMl: 550,
    packHint: 'běžně ~59,90 Kč / 250 g',
  },
  {
    key: 'mleko',
    patterns: ['mléko trvanlivé', 'mléko čerstvé', 'mléko polotučné', 'mléko plnotučné', 'mléko 1,5', 'mléko 3,5'],
    exclude: ['kokosov', 'kondenzov', 'čokolád', 'tělov', 'odličov', 'opalov', 'kojeneck', 'sunar', 'nutrilon', 'mandlov', 'ovesn'],
    packHint: 'běžně ~21,90 Kč / 1 l',
  },
  {
    key: 'smetana',
    patterns: ['smetana ke šlehání', 'smetana na vaření', 'zakysaná smetana', 'smetana 12', 'smetana 30', 'smetana 33'],
    exclude: ['zmrzlin', 'jogurt', 'sýr', 'tvaroh', 'likér', 'dezert', 'pudink', 'čokolád', 'brambůrk', 'chips'],
    packHint: 'běžně ~29,90 Kč / 200 ml',
  },
  {
    key: 'recky jogurt',
    patterns: ['řecký jogurt', 'recky jogurt', 'jogurt řecký', 'jogurt recky', 'jogurt řeckého', 'bílý jogurt', 'bilý jogurt'],
    exclude: ['ochucen', 'jahod', 'čokolád', 'borůvk', 'vanilk', 'nápoj', 'drink'],
    packHint: 'běžně ~29,90 Kč / 140 g',
  },
  {
    key: 'cottage',
    patterns: ['cottage'],
    packHint: 'běžně ~29,90 Kč / 180 g',
  },
  {
    key: 'tvaroh',
    patterns: ['tvaroh'],
    exclude: ['dezert', 'tyčink', 'koláč', 'závin', 'buchta', 'zmrzlin', 'nanuk'],
    packHint: 'běžně ~27,90 Kč / 250 g',
  },
  {
    key: 'cedar',
    patterns: ['čedar', 'cheddar'],
    exclude: ['chips', 'omáčk', 'dip', 'křupk', 'tyčink'],
    packHint: 'běžně ~64,90 Kč / 200 g',
  },
  {
    key: 'eidam',
    patterns: ['eidam', 'gouda'],
    exclude: ['chips', 'křupk', 'pečiv', 'rohlík'],
    packHint: 'běžně ~28,90 Kč / 100 g',
  },
  {
    key: 'parmezan',
    patterns: ['parmezán', 'parmigiano', 'grana padano'],
    exclude: ['chips', 'omáčk', 'pesto'],
    packHint: 'běžně ~99,90 Kč / 150 g',
  },
  {
    key: 'mozzarella',
    patterns: ['mozzarella'],
    exclude: ['pizza', 'tyčink', 'baget'],
    packHint: 'běžně ~27,90 Kč / 125 g',
  },
  {
    key: 'feta',
    patterns: ['feta', 'balkánský', 'balkansky'],
    exclude: ['salát', 'olivy'],
    packHint: 'běžně ~64,90 Kč / 200 g',
  },
  {
    key: 'halloumi',
    patterns: ['halloumi', 'sýr na gril'],
    packHint: 'běžně ~79,90 Kč / 225 g',
  },
  {
    key: 'brambory',
    patterns: ['brambory', 'salátové brambory'],
    exclude: ['chips', 'lupínk', 'hranolk', 'kaše', 'knedlík', 'salát', 'škrob', 'noky', 'gnocchi', 'bramborák', 'batát'],
    packHint: 'běžně ~24,90 Kč / 1 kg',
  },
  {
    key: 'bataty',
    patterns: ['batáty', 'sladké brambory'],
    exclude: ['hranolk', 'chips'],
    packHint: 'běžně ~79,90 Kč / 1 kg',
  },
  {
    key: 'rajcata',
    patterns: ['rajčata', 'cherry rajčata', 'rajče'],
    exclude: ['kečup', 'protlak', 'omáčk', 'polévk', 'sušen', 'krájen', 'loupan', 'passat', 'plech', 'konzerv', 'džus', 'šťáva'],
    packHint: 'běžně ~49,90 Kč / 250 g',
  },
  {
    key: 'paprika',
    patterns: ['paprika'],
    exclude: ['mletá', 'mleta', 'uzená', 'uzena', 'koření', 'koreni', 'chips', 'tyčink', 'klobás', 'salám', 'paštik', 'pálivá mletá'],
    packHint: 'běžně ~89,90 Kč / 1 kg',
  },
  {
    key: 'okurka',
    patterns: ['okurka salátová', 'okurka hadovka', 'kyselá okurka', 'okurky znojmia', 'okurky steril'],
    exclude: ['salát'],
    packHint: 'běžně ~24,90 Kč / 1 ks',
  },
  {
    key: 'cibule',
    patterns: ['cibule žlutá', 'cibule červená', 'cibule kuchyňská', 'cibule'],
    exclude: ['jarní', 'chips', 'kroužk', 'sušen', 'polévk', 'paštik', 'sádlo', 'marmelád', 'čatní', 'nakládan'],
    packHint: 'běžně ~19,90 Kč / 1 kg',
  },
  {
    key: 'cesnek',
    patterns: ['česnek'],
    exclude: ['baget', 'omáčk', 'dip', 'pomazánk', 'sýr', 'salám', 'klobás', 'sušen', 'granul', 'koření', 'chips'],
    packHint: 'běžně ~129 Kč / 1 kg',
  },
  {
    key: 'brokolice',
    patterns: ['brokolice'],
    exclude: ['polévk', 'směs'],
    packHint: 'běžně ~39,90 Kč / 500 g',
  },
  {
    key: 'spenat',
    patterns: ['špenát', 'baby špenát'],
    exclude: ['těstovin', 'pizza', 'listové těsto'],
    packHint: 'běžně ~39,90 Kč / 125 g',
  },
  {
    key: 'avokado',
    patterns: ['avokádo', 'avokado'],
    exclude: ['olej', 'pomazánk', 'krém', 'šampon'],
    packHint: 'běžně ~39,90 Kč / 1 ks',
  },
  {
    key: 'zampiony',
    patterns: ['žampiony', 'zampiony'],
    exclude: ['polévk', 'omáčk', 'pizza'],
    packHint: 'běžně ~34,90 Kč / 250 g',
  },
  {
    key: 'mrkev',
    patterns: ['mrkev', 'kořenová zelenina'],
    exclude: ['džus', 'šťáva', 'přesnídávk', 'dort'],
    packHint: 'běžně ~24,90 Kč / 1 kg',
  },
  {
    key: 'salat',
    patterns: ['ledový salát', 'římský salát'],
    exclude: ['dresink', 'zálivk'],
    packHint: 'běžně ~34,90 Kč / 1 ks',
  },
  {
    key: 'lilek',
    patterns: ['lilek'],
    exclude: ['pomazánk'],
    packHint: 'běžně ~59,90 Kč / 1 kg',
  },
  {
    key: 'testoviny',
    patterns: ['špagety', 'těstoviny', 'penne', 'kolínka', 'lasagne'],
    exclude: ['omáčk', 'salát', 'instant', 'polévk', 'hotové'],
    packHint: 'běžně ~34,90 Kč / 500 g',
  },
  {
    key: 'gnocchi',
    patterns: ['gnocchi'],
    packHint: 'běžně ~49,90 Kč / 500 g',
  },
  {
    key: 'ryze',
    patterns: ['rýže', 'jasmínová rýže', 'arborio', 'basmati'],
    exclude: ['mléčn', 'chlebíčk', 'mouka', 'nápoj', 'kaše', 'čokolád', 'pufovan', 'ocet', 'nudle', 'papír'],
    packHint: 'běžně ~44,90 Kč / 500 g',
  },
  {
    key: 'nudle',
    patterns: ['udon', 'rýžové nudle', 'vaječné nudle', 'asijské nudle'],
    exclude: ['instantní polévk', 'polévk'],
    packHint: 'běžně ~49,90 Kč / 250 g',
  },
  {
    key: 'tortilla',
    patterns: ['tortilla', 'tortilly'],
    exclude: ['chips', 'lupínk', 'nachos'],
    packHint: 'běžně ~44,90 Kč / 6 ks',
  },
  {
    key: 'pita',
    patterns: ['pita chléb', 'pita'],
    exclude: ['chips'],
    packHint: 'běžně ~44,90 Kč / 4 ks',
  },
  {
    key: 'chleb',
    patterns: ['kváskový chléb', 'chléb šumava', 'briošk', 'houskový knedlík', 'bramborový knedlík'],
    exclude: ['chips', 'kruton', 'strouhank'],
    packHint: 'běžně ~49,90 Kč / ks',
  },
  {
    key: 'olivy',
    patterns: ['olivy'],
    exclude: ['olej', 'mýdlo', 'krém', 'šampon', 'pečiv'],
    packHint: 'běžně ~39,90 Kč / 150 g',
  },
  {
    key: 'olivovy olej',
    patterns: ['olivový olej'],
    exclude: ['krém', 'mýdlo', 'šampon', 'tuňák', 'sardink'],
    packHint: 'běžně ~229 Kč / 500 ml',
  },
  {
    key: 'rajcata plechovka',
    patterns: ['krájená rajčata', 'loupaná rajčata', 'rajčatový protlak', 'passata'],
    packHint: 'běžně ~34,90 Kč / 400 g',
  },
  {
    key: 'kokosove mleko',
    patterns: ['kokosové mléko'],
    exclude: ['šampon', 'sprchov', 'krém'],
    packHint: 'běžně ~49,90 Kč / 400 ml',
  },
  {
    key: 'tunak',
    patterns: ['tuňák', 'tunak'],
    exclude: ['salát', 'pomazánk', 'kapsičk', 'kočič', 'psí'],
    packHint: 'běžně ~59,90 Kč / 160 g',
  },
  {
    key: 'fazole',
    patterns: ['červené fazole', 'cizrna', 'kukuřice steril', 'kukuřice sladká'],
    exclude: ['chips', 'křupk', 'kaše', 'mouka', 'lupínk'],
    packHint: 'běžně ~29,90 Kč / 400 g',
  },
  {
    key: 'pesto',
    patterns: ['pesto'],
    exclude: ['chips', 'baget', 'sýr'],
    packHint: 'běžně ~59,90 Kč / 190 g',
  },
  {
    key: 'zeli',
    patterns: ['kysané zelí'],
    packHint: 'běžně ~34,90 Kč / 500 g',
  },
];

function ruleMatchesText(rule: MatcherRule, text: string): boolean {
  const low = text.toLowerCase();
  if (!rule.patterns.some((p) => low.includes(p))) return false;
  if (rule.exclude && rule.exclude.some((ex) => low.includes(ex))) return false;
  return true;
}

export function mapShopNameToStoreId(shop: string): StoreId | 'other' {
  const s = shop.toLowerCase();
  if (s.includes('lidl')) return 'lidl';
  if (s.includes('kaufland')) return 'kaufland';
  if (s.includes('albert')) return 'albert';
  if (s.includes('billa')) return 'billa';
  if (s.includes('tesco')) return 'tesco';
  if (s.includes('penny')) return 'penny';
  if (s.includes('rohlík') || s.includes('rohlik')) return 'rohlik';
  return 'other';
}

export function getIngredientKey(name: string): string | null {
  for (const m of INGREDIENT_MATCHERS) {
    if (ruleMatchesText(m, name)) {
      return m.key;
    }
  }
  return null;
}

export function getPackHint(name: string): string | undefined {
  for (const m of INGREDIENT_MATCHERS) {
    if (ruleMatchesText(m, name)) {
      return m.packHint;
    }
  }
  return undefined;
}

export function parsePriceRaw(priceRaw: string): {
  priceNum: number;
  unitAmount: number;
  baseUnit: 'g' | 'ml' | 'ks';
  unitPricePerBase: number;
} {
  const cleaned = priceRaw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const priceMatch = cleaned.match(/([\d\s]+[.,]\d+|[\d\s]+)\s*Kč/i);
  const priceNum = priceMatch
    ? parseFloat(priceMatch[1].replace(/\s+/g, '').replace(',', '.')) || 0
    : 0;

  let unitAmount = 1;
  let baseUnit: 'g' | 'ml' | 'ks' = 'ks';

  const slashIdx = cleaned.indexOf('/');
  const unitPart = slashIdx >= 0 ? cleaned.slice(slashIdx + 1).toLowerCase() : '';

  const multiMatch = unitPart.match(/(\d+)\s*[x×]\s*([\d.,]+)\s*(kg|g|ml|l|ks)/i);
  const singleMatch = unitPart.match(/([\d.,]+)\s*(kg|g|ml|l|ks)/i);

  let qty = 1;
  let unit = 'ks';
  if (multiMatch) {
    qty = (parseFloat(multiMatch[1]) || 1) * (parseFloat(multiMatch[2].replace(',', '.')) || 1);
    unit = multiMatch[3];
  } else if (singleMatch) {
    qty = parseFloat(singleMatch[1].replace(',', '.')) || 1;
    unit = singleMatch[2];
  }

  if (unit === 'kg') {
    unitAmount = qty * 1000;
    baseUnit = 'g';
  } else if (unit === 'g') {
    unitAmount = qty;
    baseUnit = 'g';
  } else if (unit === 'l') {
    unitAmount = qty * 1000;
    baseUnit = 'ml';
  } else if (unit === 'ml') {
    unitAmount = qty;
    baseUnit = 'ml';
  } else {
    unitAmount = qty;
    baseUnit = 'ks';
  }

  const unitPricePerBase = unitAmount > 0 ? priceNum / unitAmount : priceNum;
  return { priceNum, unitAmount, baseUnit, unitPricePerBase };
}

export function matchDealKeywords(productName: string, unitAmount = 0, baseUnit: 'g' | 'ml' | 'ks' = 'g'): string[] {
  const keys: string[] = [];
  for (const m of INGREDIENT_MATCHERS) {
    if (!ruleMatchesText(m, productName)) continue;
    if (m.maxGramOrMl && (baseUnit === 'g' || baseUnit === 'ml') && unitAmount > m.maxGramOrMl) {
      continue;
    }
    keys.push(m.key);
  }
  return keys;
}

export function detectThemesFromData(deals: LiveDeal[], flyers: LiveFlyer[]): ThemeWeekId[] {
  const counts = new Map<ThemeWeekId, number>();

  for (const f of flyers) {
    const t = f.title.toLowerCase();
    for (const tw of Object.values(THEME_WEEKS)) {
      if (tw.keywords.some((kw) => t.includes(kw))) {
        f.detectedTheme = tw.id;
        counts.set(tw.id, (counts.get(tw.id) ?? 0) + 5);
      }
    }
  }

  for (const d of deals) {
    const n = d.name.toLowerCase();
    for (const tw of Object.values(THEME_WEEKS)) {
      if (tw.keywords.some((kw) => n.includes(kw))) {
        counts.set(tw.id, (counts.get(tw.id) ?? 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .filter(([, score]) => score >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

// Offline baseline strictly filtered to the selected store(s)
export function createSnapshotDeals(store: StoreId, selectedStores?: StoreId[]): DealsCache {
  const allowed = selectedStores && selectedStores.length > 0 ? selectedStores : [store];
  const raw: { shop: string; name: string; priceRaw: string; discountPct: string; validity: string }[] = [
    { shop: 'Lidl', name: 'Kuřecí prsní řízky', priceRaw: '99,90 Kč / 1 kg', discountPct: '–41 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Vepřová plec bez kosti', priceRaw: '59,90 Kč / 1 kg', discountPct: '–50 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Vepřová panenská svíčková', priceRaw: '149,90 Kč / 1 kg', discountPct: '–32 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Krůtí prsa', priceRaw: '179,90 Kč / 1 kg', discountPct: '–22 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Losos obecný filety', priceRaw: '28,90 Kč / 100 g', discountPct: '–35 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Maso mleté vepřové', priceRaw: '89,90 Kč / 1 kg', discountPct: '–35 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Paprika červená', priceRaw: '69,90 Kč / 1 kg', discountPct: '–22 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Vejce z podestýlky M', priceRaw: '44,90 Kč / 20 ks', discountPct: '–45 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Mléko trvanlivé Pilos 3,5 %', priceRaw: '11,90 Kč / 1 l', discountPct: '–40 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Smetana ke šlehání Olma 33 %', priceRaw: '19,90 Kč / 200 g', discountPct: '–33 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Balkánský sýr Pilos', priceRaw: '89,90 Kč / 3x 200 g', discountPct: '–30 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Bílý jogurt řecký Pilos', priceRaw: '13,90 Kč / 140 g', discountPct: '–30 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Sýr Mozzarella Pilos', priceRaw: '15,90 Kč / 220 g', discountPct: '–36 %', validity: 'aktuální leták' },
    { shop: 'Lidl', name: 'Sýr Eidam 30 % Pilos', priceRaw: '84,90 Kč / 650 g', discountPct: '–35 %', validity: 'aktuální leták' },
    { shop: 'Kaufland', name: 'Máslo Jihočeské Madeta', priceRaw: '34,90 Kč / 250 g', discountPct: '–42 %', validity: 'aktuální leták' },
    { shop: 'Kaufland', name: 'Mléko trvanlivé Pragolaktos 1,5 %', priceRaw: '9,90 Kč / 1 l', discountPct: '–50 %', validity: 'aktuální leták' },
    { shop: 'Kaufland', name: 'Salátové brambory 2 kg', priceRaw: '36,90 Kč / 2 kg', discountPct: '–30 %', validity: 'aktuální leták' },
    { shop: 'Kaufland', name: 'Sýr Gouda plátky', priceRaw: '14,90 Kč / 100 g', discountPct: '–31 %', validity: 'aktuální leták' },
    { shop: 'BILLA', name: 'Kuřecí prsní řízky', priceRaw: '89,90 Kč / 1 kg', discountPct: '–47 %', validity: 'aktuální leták' },
    { shop: 'BILLA', name: 'Vepřová panenka', priceRaw: '129,90 Kč / 1 kg', discountPct: '–38 %', validity: 'aktuální leták' },
    { shop: 'BILLA', name: 'Losos filety čerstvé', priceRaw: '29,90 Kč / 100 g', discountPct: '–33 %', validity: 'aktuální leták' },
    { shop: 'Tesco', name: 'Vepřová pečeně bez kosti', priceRaw: '69,90 Kč / 1 kg', discountPct: '–64 %', validity: 'aktuální leták' },
    { shop: 'Albert', name: 'Těstoviny semolinové Barilla', priceRaw: '25,90 Kč / 500 g', discountPct: '–35 %', validity: 'aktuální leták' },
    { shop: 'Penny', name: 'Mleté maso mix 500 g', priceRaw: '69,90 Kč / 500 g', discountPct: '–30 %', validity: 'aktuální leták' },
  ];

  const deals: LiveDeal[] = raw
    .map((r, idx) => {
      const parsed = parsePriceRaw(r.priceRaw);
      const storeId = mapShopNameToStoreId(r.shop);
      return {
        id: `snap-${idx}`,
        shop: r.shop,
        storeId,
        name: r.name,
        priceRaw: r.priceRaw,
        ...parsed,
        discountPct: r.discountPct,
        validity: r.validity,
        matchedKeys: matchDealKeywords(r.name, parsed.unitAmount, parsed.baseUnit),
      };
    })
    .filter((d) => d.storeId !== 'other' && allowed.includes(d.storeId));

  return {
    fetchedAt: Date.now(),
    isLive: false,
    store,
    deals,
    flyers: allowed.map((sid) => ({
      shop: sid,
      title: `Akční leták ${sid.toUpperCase()}`,
      url: `https://www.kupi.cz/letaky/${sid === 'penny' ? 'penny-market' : sid}`,
    })),
    detectedThemes: [],
  };
}

const REMOTE_FEED_URL = 'https://madyczeek.github.io/mnamplan/akce.json';

interface RawFeedDeal {
  shop: string;
  name: string;
  priceRaw: string;
  discountPct: string;
  validity: string;
}

interface StaticFeedPayload {
  schemaVersion?: number;
  fetchedAt?: number;
  stores?: Record<
    string,
    {
      fetchedAt?: number;
      deals?: RawFeedDeal[];
      flyers?: { shop: string; title: string; url: string }[];
    }
  >;
}

function normalizeRawDeals(
  rawDeals: RawFeedDeal[],
  rawFlyers: { shop: string; title: string; url: string }[],
  stores: StoreId[],
  fetchedAt: number
): DealsCache {
  const primary = stores[0] ?? 'lidl';
  const deals: LiveDeal[] = rawDeals
    .map((d, idx) => {
      const parsed = parsePriceRaw(d.priceRaw || '');
      const storeId = mapShopNameToStoreId(d.shop || '');
      return {
        id: `live-${idx}-${(d.name || '').slice(0, 12)}`,
        shop: d.shop || '',
        storeId,
        name: d.name || '',
        priceRaw: d.priceRaw || '',
        ...parsed,
        discountPct: d.discountPct || '',
        validity: d.validity || '',
        matchedKeys: matchDealKeywords(d.name || '', parsed.unitAmount, parsed.baseUnit),
      };
    })
    .filter((d) => d.storeId !== 'other' && stores.includes(d.storeId));

  const flyers: LiveFlyer[] = rawFlyers.map((f) => ({
    shop: f.shop,
    title: f.title,
    url: f.url,
  }));

  const detectedThemes = detectThemesFromData(deals, flyers);

  return {
    fetchedAt,
    isLive: true,
    store: primary,
    deals,
    flyers,
    detectedThemes,
  };
}

async function tryStaticDealsFeed(url: string, stores: StoreId[], timeoutMs: number): Promise<DealsCache | null> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}t=${Math.floor(Date.now() / 60000)}`, {
      cache: 'no-cache',
      signal: controller?.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as StaticFeedPayload;
    if (!data || !data.stores) return null;

    const rawDeals: RawFeedDeal[] = [];
    const rawFlyers: { shop: string; title: string; url: string }[] = [];
    let latestFetch = data.fetchedAt ?? Date.now();

    for (const sid of stores) {
      const bucket = data.stores[sid];
      if (!bucket) continue;
      if (Array.isArray(bucket.deals)) rawDeals.push(...bucket.deals);
      if (Array.isArray(bucket.flyers)) rawFlyers.push(...bucket.flyers);
      if (bucket.fetchedAt && bucket.fetchedAt > latestFetch) {
        latestFetch = bucket.fetchedAt;
      }
    }

    if (rawDeals.length === 0) return null;
    return normalizeRawDeals(rawDeals, rawFlyers, stores, latestFetch);
  } catch {
    return null;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

function fetchViaAndroidBridge(stores: StoreId[]): Promise<DealsCache | null> {
  const csv = stores.join(',');
  return new Promise((resolve) => {
    if (!window.AndroidBridge?.fetchLiveDeals) {
      resolve(null);
      return;
    }

    const cbId = `deals_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 12000);

    const prevHandler = window.__mnamOnDeals;
    window.__mnamOnDeals = (id: string, jsonStr: string) => {
      if (id !== cbId) {
        prevHandler?.(id, jsonStr);
        return;
      }
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);

      try {
        const payload = JSON.parse(jsonStr) as {
          ok?: boolean;
          fetchedAt?: number;
          deals?: RawFeedDeal[];
          flyers?: { shop: string; title: string; url: string }[];
        };

        if (!payload.ok || !Array.isArray(payload.deals) || payload.deals.length === 0) {
          resolve(null);
          return;
        }
        resolve(normalizeRawDeals(payload.deals, payload.flyers ?? [], stores, payload.fetchedAt ?? Date.now()));
      } catch {
        resolve(null);
      }
    };

    try {
      window.AndroidBridge.fetchLiveDeals(csv, cbId);
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

export async function fetchLiveDealsFromAndroid(stores: StoreId[]): Promise<DealsCache> {
  const primary = stores[0] ?? 'lidl';
  const isAndroidWebView =
    typeof window !== 'undefined' && window.location.hostname === 'appassets.androidplatform.net';

  // 1) In PWA/Web, try same-origin daily ./akce.json first (instant, CORS-free, works on iPhone!)
  if (!isAndroidWebView) {
    const localFeed = await tryStaticDealsFeed('./akce.json', stores, 4500);
    if (localFeed) return localFeed;
  }

  // 2) Try remote GitHub Pages daily feed (fast single JSON file, fixed centrally without app update)
  const remoteFeed = await tryStaticDealsFeed(REMOTE_FEED_URL, stores, 4000);
  if (remoteFeed && Date.now() - remoteFeed.fetchedAt < 48 * 60 * 60 * 1000) {
    return remoteFeed;
  }

  // 3) Fallback in Android APK: native direct Kupi.cz fetcher
  if (window.AndroidBridge?.fetchLiveDeals) {
    const nativeRes = await fetchViaAndroidBridge(stores);
    if (nativeRes) return nativeRes;
  }

  // 4) Fallback to bundled ./akce.json inside APK assets (works completely offline!)
  const bundledFeed = await tryStaticDealsFeed('./akce.json', stores, 2500);
  if (bundledFeed) return bundledFeed;

  return createSnapshotDeals(primary, stores);
}

// Strictly filter deals to ONLY the user's selected store(s)
export function filterDealsForStores(deals: LiveDeal[], allowedStores: StoreId[]): LiveDeal[] {
  return deals.filter((d) => d.storeId !== 'other' && allowedStores.includes(d.storeId));
}

// Find best live deal matching an ingredient STRICTLY within the user's selected store(s)!
export function findBestDealForIngredient(
  ingredientName: string,
  ingredientUnit: string,
  deals: LiveDeal[],
  preferredStore: StoreId,
  allowedStores?: StoreId[]
): LiveDeal | undefined {
  const key = getIngredientKey(ingredientName);
  if (!key || deals.length === 0) return undefined;

  const allowed = allowedStores && allowedStores.length > 0 ? allowedStores : [preferredStore];

  // STRICT: ONLY deals from the user's selected store(s) — NEVER JIP/Ratio/other unselected stores!
  const matching = deals.filter(
    (d) =>
      d.storeId !== 'other' &&
      allowed.includes(d.storeId) &&
      d.matchedKeys.includes(key) &&
      d.priceNum > 0
  );
  if (matching.length === 0) return undefined;

  const wantBase: 'g' | 'ml' | 'ks' =
    ingredientUnit === 'g' || ingredientUnit === 'kg'
      ? 'g'
      : ingredientUnit === 'ml' || ingredientUnit === 'l'
      ? 'ml'
      : 'ks';

  const compatible = matching.filter((d) => d.baseUnit === wantBase);
  const finalPool = compatible.length > 0 ? compatible : matching;

  return [...finalPool].sort((a, b) => a.unitPricePerBase - b.unitPricePerBase)[0];
}

export function computeIngredientRealPrice(
  ing: Ingredient,
  servings: number,
  storeMultiplier: number,
  deals: LiveDeal[],
  preferredStore: StoreId,
  allowedStores?: StoreId[]
): { priceCzk: number; regularPriceCzk: number; deal?: LiveDeal } {
  const regular = Math.max(2, Math.round(ing.priceCzk * servings * storeMultiplier));
  const deal = findBestDealForIngredient(ing.name, ing.unit, deals, preferredStore, allowedStores);
  if (!deal) {
    return { priceCzk: regular, regularPriceCzk: regular };
  }

  let scaledAmount = ing.amount * servings;
  if (ing.unit === 'kg') scaledAmount *= 1000;
  if (ing.unit === 'l') scaledAmount *= 1000;

  const ingBase: 'g' | 'ml' | 'ks' =
    ing.unit === 'g' || ing.unit === 'kg'
      ? 'g'
      : ing.unit === 'ml' || ing.unit === 'l'
      ? 'ml'
      : 'ks';

  if (deal.baseUnit === ingBase && deal.unitPricePerBase > 0) {
    const promo = Math.max(2, Math.round(deal.unitPricePerBase * scaledAmount));
    if (promo < regular && promo >= Math.round(regular * 0.25)) {
      return { priceCzk: promo, regularPriceCzk: regular, deal };
    }
  }

  const pctMatch = deal.discountPct.match(/(\d+)/);
  if (pctMatch) {
    const pct = Math.min(60, Math.max(10, Number(pctMatch[1])));
    const promo = Math.max(2, Math.round(regular * (1 - pct / 100)));
    return { priceCzk: promo, regularPriceCzk: regular, deal };
  }

  return { priceCzk: Math.max(2, Math.round(regular * 0.85)), regularPriceCzk: regular, deal };
}

export function getRecipeDealsSummary(
  recipe: Recipe,
  deals: LiveDeal[],
  store: StoreId,
  allowedStores?: StoreId[]
): { matchedDeals: LiveDeal[]; storeMatches: number } {
  const seen = new Set<string>();
  const matchedDeals: LiveDeal[] = [];
  let storeMatches = 0;

  for (const ing of recipe.ingredients) {
    const d = findBestDealForIngredient(ing.name, ing.unit, deals, store, allowedStores);
    if (d && !seen.has(d.id)) {
      seen.add(d.id);
      matchedDeals.push(d);
      if (d.storeId === store) storeMatches++;
    }
  }
  return { matchedDeals, storeMatches };
}
