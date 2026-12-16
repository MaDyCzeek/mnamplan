import type { Aisle, Appliance, Category, DayKey, DietaryFilter, StoreId, ThemeWeekId, UserPreferences } from '../types';

export const DAYS: { key: DayKey; short: string; label: string }[] = [
  { key: 'mon', short: 'Po', label: 'Pondělí' },
  { key: 'tue', short: 'Út', label: 'Úterý' },
  { key: 'wed', short: 'St', label: 'Středa' },
  { key: 'thu', short: 'Čt', label: 'Čtvrtek' },
  { key: 'fri', short: 'Pá', label: 'Pátek' },
  { key: 'sat', short: 'So', label: 'Sobota' },
  { key: 'sun', short: 'Ne', label: 'Neděle' },
];

export const STORES: Record<
  StoreId,
  { id: StoreId; name: string; multiplier: number; badgeBg: string; badgeFg: string; note: string }
> = {
  lidl: {
    id: 'lidl',
    name: 'Lidl',
    multiplier: 0.94,
    badgeBg: '#0050AA',
    badgeFg: '#FFF000',
    note: 'Výhodné privátní značky a tematické týdny',
  },
  kaufland: {
    id: 'kaufland',
    name: 'Kaufland',
    multiplier: 0.95,
    badgeBg: '#E10915',
    badgeFg: '#FFFFFF',
    note: 'Skvělý poměr cena/výběr',
  },
  penny: {
    id: 'penny',
    name: 'Penny',
    multiplier: 0.93,
    badgeBg: '#D81E05',
    badgeFg: '#FFD100',
    note: 'Nízké každodenní ceny',
  },
  tesco: {
    id: 'tesco',
    name: 'Tesco',
    multiplier: 1.0,
    badgeBg: '#00539F',
    badgeFg: '#FFFFFF',
    note: 'Běžné ceny s Clubcard',
  },
  albert: {
    id: 'albert',
    name: 'Albert',
    multiplier: 1.04,
    badgeBg: '#009FE3',
    badgeFg: '#FFFFFF',
    note: 'Čerstvé potraviny po ruce',
  },
  billa: {
    id: 'billa',
    name: 'Billa',
    multiplier: 1.07,
    badgeBg: '#FFD100',
    badgeFg: '#D71920',
    note: 'Široká nabídka uzenin a sýrů',
  },
  rohlik: {
    id: 'rohlik',
    name: 'Rohlík.cz',
    multiplier: 1.14,
    badgeBg: '#6EB43F',
    badgeFg: '#FFFFFF',
    note: 'Rozvoz až ke dveřím',
  },
};

export const THEME_WEEKS: Record<
  ThemeWeekId,
  {
    id: ThemeWeekId;
    title: string;
    emoji: string;
    subtitle: string;
    lidlBrand: string;
    keywords: string[];
    badgeBg: string;
    badgeFg: string;
  }
> = {
  greek: {
    id: 'greek',
    title: 'Řecký týden',
    emoji: '🇬🇷',
    subtitle: 'Gyros, souvlaki, feta, olivy, tzatziki a pita',
    lidlBrand: 'Eridanous',
    keywords: ['řeck', 'reck', 'eridanous', 'gyros', 'souvlaki', 'tzatziki', 'feta', 'halloumi', 'pita', 'musaka', 'olivy'],
    badgeBg: '#E3F2FD',
    badgeFg: '#0D47A1',
  },
  italian: {
    id: 'italian',
    title: 'Italský týden',
    emoji: '🇮🇹',
    subtitle: 'Těstoviny, parmezán, mozzarella, pesto a rizoto',
    lidlBrand: 'Italiamo',
    keywords: ['italsk', 'italiamo', 'parmez', 'grana padano', 'prosciutto', 'gnocchi', 'lasagne', 'pesto', 'mozzarella', 'mascarpone'],
    badgeBg: '#E8F5E9',
    badgeFg: '#1B5E20',
  },
  asian: {
    id: 'asian',
    title: 'Asijský týden',
    emoji: '🥢',
    subtitle: 'Wok nudle, pad thai, ramen, kokosové mléko a kari',
    lidlBrand: 'Vitasia',
    keywords: ['asij', 'vitasia', 'wok', 'ramen', 'udon', 'kokosov', 'sójov', 'sojov', 'teriyaki', 'kari', 'rýžové nudle'],
    badgeBg: '#FFF3E0',
    badgeFg: '#BF360C',
  },
  mexican: {
    id: 'mexican',
    title: 'Mexický týden',
    emoji: '🌮',
    subtitle: 'Tortilly, fajitas, tacos, quesadilla, čedar a fazole',
    lidlBrand: 'El Tequito',
    keywords: ['mexic', 'tequito', 'tortill', 'tacos', 'fajita', 'jalapen', 'guacamole', 'chili', 'salsa'],
    badgeBg: '#FBE9E7',
    badgeFg: '#B71C1C',
  },
  american: {
    id: 'american',
    title: 'Americký týden',
    emoji: '🍔',
    subtitle: 'Smash burgery, briošky, čedar, nugetky a hranolky',
    lidlBrand: 'McEnnedy',
    keywords: ['americ', 'mcennedy', 'burger', 'brioš', 'čedar', 'cheddar', 'bbq', 'hranolky'],
    badgeBg: '#EDE7F6',
    badgeFg: '#311B92',
  },
  czech: {
    id: 'czech',
    title: 'Český / Sváteční týden',
    emoji: '🇨🇿',
    subtitle: 'Svíčková, guláš, řízek, výpečky a poctivé omáčky',
    lidlBrand: 'Pikok / Pilos / Deluxe',
    keywords: ['česk', 'cesk', 'vánoč', 'vanoc', 'deluxe', 'sváteč', 'guláš', 'svíčkov', 'knedlík', 'zelí'],
    badgeBg: '#FFF8E1',
    badgeFg: '#8D4E00',
  },
};

export const APPLIANCES: { id: Appliance; label: string; emoji: string }[] = [
  { id: 'pan', label: 'Pánev / sporák', emoji: '🍳' },
  { id: 'pot', label: 'Hrnec', emoji: '🍲' },
  { id: 'oven', label: 'Trouba', emoji: '🔥' },
  { id: 'airfryer', label: 'Horkovzdušná fritéza', emoji: '💨' },
  { id: 'microwave', label: 'Mikrovlnka', emoji: '⚡' },
  { id: 'blender', label: 'Mixér', emoji: '🥤' },
];

export const CATEGORIES: { id: Category; label: string; short: string; emoji: string; color: string }[] = [
  { id: 'everyday', label: 'Oblíbené hity', short: 'Hity', emoji: '🍔', color: '#FF6B3D' },
  { id: 'czech', label: 'Česká klasika', short: 'Česká', emoji: '🥘', color: '#E89B2D' },
  { id: 'quick', label: 'Rychlovky do 25 min', short: 'Rychlovky', emoji: '⚡', color: '#3CA370' },
  { id: 'fitness', label: 'High-Protein / Fitness', short: 'Fitness', emoji: '💪', color: '#3E7CB1' },
];

export const AISLES: { id: Aisle; label: string; emoji: string; order: number }[] = [
  { id: 'produce', label: 'Ovoce a zelenina', emoji: '🥦', order: 1 },
  { id: 'meat', label: 'Maso a ryby', emoji: '🥩', order: 2 },
  { id: 'dairy', label: 'Mléčné výrobky a vejce', emoji: '🧀', order: 3 },
  { id: 'bakery', label: 'Pečivo a knedlíky', emoji: '🥖', order: 4 },
  { id: 'pantry', label: 'Trvanlivé, rýže a těstoviny', emoji: '🍝', order: 5 },
  { id: 'spices', label: 'Koření, oleje a omáčky', emoji: '🧂', order: 6 },
  { id: 'frozen', label: 'Mražené a ostatní', emoji: '🧊', order: 7 },
];

export const DIETARY_FILTERS: { id: DietaryFilter; label: string; emoji: string; desc: string }[] = [
  { id: 'gluten_free', label: 'Bez lepku', emoji: '🌾', desc: 'Vynechá mouku, těstoviny, pečivo a tortilly' },
  { id: 'lactose_free', label: 'Bez laktózy', emoji: '🥛', desc: 'Vynechá mléko, smetanu, máslo, jogurt a sýry' },
  { id: 'nut_free', label: 'Bez ořechů', emoji: '🥜', desc: 'Vynechá ořechy, arašídy, mandle i pesto' },
  { id: 'vegetarian', label: 'Vegetariánské', emoji: '🥗', desc: 'Bez masa, uzenin a ryb' },
  { id: 'no_mushrooms', label: 'Bez hub', emoji: '🍄', desc: 'Vynechá žampiony, hlívu i lesní houby' },
  { id: 'no_fish', label: 'Bez ryb', emoji: '🐟', desc: 'Vynechá lososa, tuňáka, tresku i mořské plody' },
  { id: 'kid_friendly', label: 'Nepálivé / pro děti', emoji: '👶', desc: 'Vynechá chilli, jalapeño, srirachu a ostrá jídla' },
];

export { PHOTO_GALLERY as FOOD_IMAGES } from './images';

export const DEFAULT_PREFERENCES: UserPreferences = {
  onboarded: false,
  servings: 2,
  weeklyBudgetCzk: 2400,
  store: 'lidl',
  cookDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  planLunches: true,
  planDinners: true,
  appliances: ['pan', 'pot', 'oven', 'airfryer'],
  preferredCategories: ['everyday', 'czech', 'quick', 'fitness'],
  activeThemeOverride: null,
  mealPrepTwoDays: false,
  darkMode: false,
  dietaryFilters: [],
};
