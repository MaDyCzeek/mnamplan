import type { DietaryFilter, Ingredient, Recipe } from '../types';

function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const MEAT_PATTERNS = [
  'kurec', 'kure ', 'kruti', 'veprov', 'hovez', 'mlete maso', 'panenk', 'krkovic',
  'slanin', 'sunk', 'klobas', 'parek', 'salam', 'prosciutto', 'uzene', 'uzeny',
  'losos', 'tunak', 'tresk', 'makrel', 'pstruh', 'ryb', 'krevet', 'kalamar',
  'ancovick', 'sardink', 'maso', 'bujon hovez', 'vyvar hovez', 'vyvar kurec',
  'drubez', 'kachn', 'jehnec', 'telec',
];

const FISH_PATTERNS = [
  'losos', 'tunak', 'tresk', 'makrel', 'pstruh', 'kapr', 'ryb', 'krevet',
  'kalamar', 'musl', 'sardink', 'ancovick', 'pangas', 'filet z lososa',
  'ustricov', 'worcester',
];

const MUSHROOM_PATTERNS = [
  'zampion', 'houb', 'hliv', 'hrib', 'shiitake', 'portobello', 'lisky',
];

const DAIRY_PATTERNS = [
  'smetan', 'jogurt', 'tvaroh', 'syr', 'parmez', 'parmigiano', 'grana',
  'mozzarell', 'eidam', 'gouda', 'cedar', 'cheddar', 'feta', 'balkan',
  'halloumi', 'cottage', 'ricott', 'mascarpon', 'niva', 'hermelin',
  'brynza', 'tzatziki', 'besamel', 'kefir', 'podmasli', 'zakysan',
  'gorgonzol', 'camembert', 'pecorino', 'zerve', 'lucin', 'syrovatk',
];

const GLUTEN_PATTERNS = [
  'spaget', 'penne', 'tagliatelle', 'lasagn', 'kolink', 'makaron', 'gnocchi',
  'noky', 'knedlik', 'peciv', 'rohlik', 'housk', 'briosk', 'baget', 'chleb',
  'toust', 'strouhank', 'panko', 'pita', 'naan', 'kuskus', 'bulgur', 'udon',
  'ramen', 'vajecne nudle', 'psenic', 'jecn', 'zitn', 'seitan', 'sojova omack',
  'krupick', 'krupic', 'kroup', 'bujon', 'ustricov', 'teriyaki', 'hoisin',
  'pivo', 'worcester',
];

const NUT_PATTERNS = [
  'orech', 'arasid', 'burak', 'kesu', 'mandl', 'pistaci', 'liskov',
  'vlassk', 'pekan', 'piniov', 'pesto', 'makadam',
];

const SPICY_PATTERNS = [
  'chilli', 'chili', 'jalapen', 'srirach', 'kajensk', 'tabasco',
  'paliv', 'pikant', 'habanero', 'feferonk', 'kari pasta', 'kimchi',
  'wasabi', 'chipotle', 'hariss',
];

function ingredientViolatesFilter(ing: Ingredient, filter: DietaryFilter): boolean {
  const name = fold(ing.name);

  switch (filter) {
    case 'vegetarian':
      if (ing.aisle === 'meat') return true;
      return MEAT_PATTERNS.some((p) => name.includes(p));

    case 'no_fish':
      return FISH_PATTERNS.some((p) => name.includes(p));

    case 'no_mushrooms':
      return MUSHROOM_PATTERNS.some((p) => name.includes(p));

    case 'lactose_free': {
      // Eggs live in the dairy aisle in Czech supermarkets but are 100% lactose-free
      if (name.includes('vejc') || name.includes('vajic') || name.includes('zloutk') || name.includes('bilek')) {
        return false;
      }
      if (name.includes('kokosov') || name.includes('mandlov') || name.includes('ovesn') || name.includes('sojov') || name.includes('rostlinn') || name.includes('bezlaktoz')) {
        return false;
      }
      if (name.includes('mlek') || name.includes('masl')) {
        if (name.includes('arasid') || name.includes('orech') || name.includes('kakaov')) {
          return false;
        }
        return true;
      }
      if (DAIRY_PATTERNS.some((p) => name.includes(p))) return true;
      return ing.aisle === 'dairy';
    }

    case 'gluten_free': {
      if (name.includes('bezlepk') || name.includes('kukuricn') || name.includes('ryzov') || name.includes('cockov') || name.includes('pohankov') || name.includes('cizrnov')) {
        return false;
      }
      if (name.includes('mouk') || name.includes('testovin') || name.includes('tortill')) {
        return true;
      }
      return GLUTEN_PATTERNS.some((p) => name.includes(p));
    }

    case 'nut_free':
      return NUT_PATTERNS.some((p) => name.includes(p));

    case 'kid_friendly':
      // "sladka paprika" or "uzena paprika" is mild, only spicy/chilli/jalapeno fails
      return SPICY_PATTERNS.some((p) => name.includes(p));
  }
}

export function getRecipeDietaryViolations(recipe: Recipe): DietaryFilter[] {
  const allFilters: DietaryFilter[] = [
    'gluten_free',
    'lactose_free',
    'nut_free',
    'vegetarian',
    'no_mushrooms',
    'no_fish',
    'kid_friendly',
  ];

  const metaText = fold(`${recipe.name} ${recipe.subtitle} ${recipe.tags.join(' ')}`);
  const violations: DietaryFilter[] = [];

  for (const f of allFilters) {
    let bad = recipe.ingredients.some((ing) => ingredientViolatesFilter(ing, f));
    if (!bad && f === 'kid_friendly') {
      bad = SPICY_PATTERNS.some((p) => metaText.includes(p));
    }
    if (!bad && f === 'no_mushrooms') {
      bad = MUSHROOM_PATTERNS.some((p) => metaText.includes(p));
    }
    if (bad) violations.push(f);
  }

  return violations;
}

export function matchesDietaryFilters(recipe: Recipe, filters?: DietaryFilter[]): boolean {
  if (!filters || filters.length === 0) return true;
  const violations = getRecipeDietaryViolations(recipe);
  return filters.every((f) => !violations.includes(f));
}
