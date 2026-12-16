import type {
  Aisle,
  Appliance,
  Category,
  CookStep,
  Ingredient,
  LiveDeal,
  Macros,
  Recipe,
  ThemeWeekId,
  UserPreferences,
} from '../types';
import { pickBestDishPhoto } from '../data/images';
import { DIETARY_FILTERS, STORES, THEME_WEEKS } from '../data/constants';
import { matchesDietaryFilters } from './dietary';

interface ProteinSpec {
  id: string;
  matchKeys: string[];
  labelNom: string; // e.g. "Kuřecí prsa"
  labelGen: string; // e.g. "kuřecího masa"
  labelIns: string; // e.g. "s kuřecím masem"
  ing: Ingredient;
  macros: Macros;
  prepStep: string;
  searMin: number;
  bakeMin: number;
  airfryMin: number;
  image: string;
  isFitness?: boolean;
  isMeat: boolean;
}

interface StyleSpec {
  id: string;
  titleSuffix: string;
  subtitle: string;
  theme?: ThemeWeekId;
  category: Category;
  imageOverride?: string;
  extraIngredients: Ingredient[];
  macrosAdd: Macros;
  prepStep: string;
  cookMethod: 'pan' | 'oven' | 'airfryer' | 'pot';
  buildCookSteps: (protein: ProteinSpec, side: SideSpec) => CookStep[];
  chefTip: string;
}

interface SideSpec {
  id: string;
  label: string;
  labelWith: string; // "s jasmínovou rýží"
  ing: Ingredient;
  macros: Macros;
  prepStep: string;
  cookStep: CookStep;
  appliance: Appliance;
}

const PROTEINS: ProteinSpec[] = [
  {
    id: 'kureci-prsa',
    matchKeys: ['kureci prsa'],
    labelNom: 'Kuřecí prsa',
    labelGen: 'kuřecích prsou',
    labelIns: 's kuřecím masem',
    ing: { name: 'Kuřecí prsa', amount: 160, unit: 'g', aisle: 'meat', priceCzk: 27 },
    macros: { kcal: 185, protein: 36, carbs: 0, fat: 4 },
    prepStep: 'Kuřecí prsa osuš papírovou utěrkou, odstraň blány a nakrájej na rovnoměrné kostky nebo nudličky, aby se propekla stejně rychle.',
    searMin: 6,
    bakeMin: 22,
    airfryMin: 13,
    image: './images/chicken.webp',
    isFitness: true,
    isMeat: true,
  },
  {
    id: 'kureci-stehna',
    matchKeys: ['kureci stehna'],
    labelNom: 'Kuřecí stehenní řízky',
    labelGen: 'šťavnatých kuřecích stehen',
    labelIns: 's kuřecími stehny',
    ing: { name: 'Kuřecí stehenní řízky', amount: 170, unit: 'g', aisle: 'meat', priceCzk: 28 },
    macros: { kcal: 245, protein: 31, carbs: 0, fat: 13 },
    prepStep: 'Kuřecí stehenní řízky očisti, nakrájej na větší kousky a důkladně osol i opepři z obou stran.',
    searMin: 8,
    bakeMin: 28,
    airfryMin: 16,
    image: './images/chicken.webp',
    isFitness: true,
    isMeat: true,
  },
  {
    id: 'kruti-prsa',
    matchKeys: ['kruti prsa'],
    labelNom: 'Krůtí prsa',
    labelGen: 'libového krůtího masa',
    labelIns: 's krůtím masem',
    ing: { name: 'Krůtí prsa', amount: 165, unit: 'g', aisle: 'meat', priceCzk: 33 },
    macros: { kcal: 180, protein: 38, carbs: 0, fat: 3 },
    prepStep: 'Krůtí prsa nakrájej přes vlákno na plátky nebo medailonky a lehce je promíchej se lžičkou oleje, aby zůstala šťavnatá.',
    searMin: 6,
    bakeMin: 22,
    airfryMin: 13,
    image: './images/fitness.webp',
    isFitness: true,
    isMeat: true,
  },
  {
    id: 'veprova-panenka',
    matchKeys: ['veprove'],
    labelNom: 'Vepřová panenka / pečeně',
    labelGen: 'vepřového masa',
    labelIns: 's vepřovým masem',
    ing: { name: 'Vepřová panenka nebo plec', amount: 160, unit: 'g', aisle: 'meat', priceCzk: 34 },
    macros: { kcal: 240, protein: 34, carbs: 0, fat: 11 },
    prepStep: 'Vepřové maso očisti od blan, nakrájej na 2 cm silné medailonky nebo nudličky a nech 5 minut v pokojové teplotě.',
    searMin: 7,
    bakeMin: 25,
    airfryMin: 14,
    image: './images/czech.webp',
    isMeat: true,
  },
  {
    id: 'mlete-hovezi',
    matchKeys: ['mlete hovezi', 'hovezi'],
    labelNom: 'Mleté hovězí / mix',
    labelGen: 'mletého masa',
    labelIns: 's mletým masem',
    ing: { name: 'Mleté hovězí maso', amount: 145, unit: 'g', aisle: 'meat', priceCzk: 37 },
    macros: { kcal: 280, protein: 28, carbs: 0, fat: 18 },
    prepStep: 'Mleté maso vyndej z lednice 10 minut předem, osol, opepři a promíchej se špetkou sušeného česneku.',
    searMin: 7,
    bakeMin: 24,
    airfryMin: 14,
    image: './images/goulash.webp',
    isMeat: true,
  },
  {
    id: 'losos',
    matchKeys: ['losos'],
    labelNom: 'Filet z lososa',
    labelGen: 'čerstvého lososa',
    labelIns: 's lososem',
    ing: { name: 'Filet z lososa', amount: 140, unit: 'g', aisle: 'meat', priceCzk: 60 },
    macros: { kcal: 290, protein: 29, carbs: 0, fat: 19 },
    prepStep: 'Filet z lososa důkladně osuš utěrkou, zkontroluj kůstky, osol a zakápni citronovou šťávou.',
    searMin: 6,
    bakeMin: 15,
    airfryMin: 10,
    image: './images/fitness.webp',
    isFitness: true,
    isMeat: true,
  },
  {
    id: 'halloumi-feta',
    matchKeys: ['halloumi', 'feta', 'eidam', 'cedar', 'mozzarella'],
    labelNom: 'Grilovaný sýr / Feta',
    labelGen: 'sýra na gril',
    labelIns: 'se sýrem',
    ing: { name: 'Sýr Halloumi', amount: 100, unit: 'g', aisle: 'dairy', priceCzk: 38 },
    macros: { kcal: 310, protein: 23, carbs: 2, fat: 24 },
    prepStep: 'Sýr nakrájej na 1 cm silné plátky nebo kostky a jemně osuš, aby na pánvi vytvořil zlatavou křupavou kůrku.',
    searMin: 4,
    bakeMin: 14,
    airfryMin: 9,
    image: './images/risotto.webp',
    isFitness: false,
    isMeat: false,
  },
  {
    id: 'vejce-tvaroh',
    matchKeys: ['vejce', 'tvaroh', 'cottage'],
    labelNom: 'Vaječná / proteinová pánev',
    labelGen: 'vajec a sýra',
    labelIns: 's vejci',
    ing: { name: 'Vejce', amount: 2.5, unit: 'ks', aisle: 'dairy', priceCzk: 15 },
    macros: { kcal: 195, protein: 16, carbs: 1, fat: 13 },
    prepStep: 'Vejce rozklepni do misky, zlehka osol, opepři a přichystej si nakrájenou zeleninu, ať jde vše na pánev hned za sebou.',
    searMin: 5,
    bakeMin: 16,
    airfryMin: 10,
    image: './images/goulash.webp',
    isFitness: true,
    isMeat: false,
  },
];

const SIDES: SideSpec[] = [
  {
    id: 'ryze',
    label: 'Jasmínová rýže',
    labelWith: 's jasmínovou rýží',
    ing: { name: 'Jasmínová rýže', amount: 75, unit: 'g', aisle: 'pantry', priceCzk: 6 },
    macros: { kcal: 265, protein: 5, carbs: 59, fat: 0 },
    prepStep: 'Rýži dvakrát propláchni ve studené vodě, aby se zbavila přebytečného škrobu a nebyla rozvařená.',
    cookStep: { text: 'Dej vařit rýži v poměru 1 díl rýže : 1,5 dílu osolené vody pod pokličkou na mírném plameni.', timerMin: 12 },
    appliance: 'pot',
  },
  {
    id: 'brambory-trouba',
    label: 'Pečené brambory z trouby',
    labelWith: 's pečenými bramborami',
    ing: { name: 'Brambory', amount: 240, unit: 'g', aisle: 'produce', priceCzk: 7 },
    macros: { kcal: 205, protein: 5, carbs: 44, fat: 2 },
    prepStep: 'Brambory omyj, nakrájej na měsíčky a promíchej v misce se lžičkou oleje, solí a kmínem.',
    cookStep: { text: 'Upeč brambory v troubě předehřáté na 205 °C dozlatova, v polovině obrať.', timerMin: 22 },
    appliance: 'oven',
  },
  {
    id: 'brambory-hrnec',
    label: 'Vařené máslové brambory',
    labelWith: 's vařeným bramborem',
    ing: { name: 'Brambory', amount: 240, unit: 'g', aisle: 'produce', priceCzk: 7 },
    macros: { kcal: 195, protein: 5, carbs: 43, fat: 1 },
    prepStep: 'Brambory oloupej a nakrájej na menší kostky, ať jsou rychle měkké.',
    cookStep: { text: 'Uvař brambory v osolené vodě s trochou kmínu do měkka, slij a zjemni kouskem másla.', timerMin: 16 },
    appliance: 'pot',
  },
  {
    id: 'brambory-friteza',
    label: 'Křupavé brambory z fritézy',
    labelWith: 's křupavými bramborami z fritézy',
    ing: { name: 'Brambory', amount: 240, unit: 'g', aisle: 'produce', priceCzk: 7 },
    macros: { kcal: 205, protein: 5, carbs: 44, fat: 2 },
    prepStep: 'Brambory omyj, nakrájej na stejné kostky a promíchej se lžičkou oleje, solí a kmínem.',
    cookStep: { text: 'Upeč brambory v horkovzdušné fritéze na 195 °C dozlatova, v polovině protřepej.', timerMin: 16 },
    appliance: 'airfryer',
  },
  {
    id: 'testoviny',
    label: 'Těstoviny penne',
    labelWith: 's těstovinami',
    ing: { name: 'Kolínka nebo penne', amount: 90, unit: 'g', aisle: 'pantry', priceCzk: 6 },
    macros: { kcal: 315, protein: 11, carbs: 64, fat: 1 },
    prepStep: 'Dej si do rychlovarné konvice ohřát vodu na těstoviny, ušetříš tím 5 minut času.',
    cookStep: { text: 'Uvař těstoviny v dobře osolené vodě al dente a před slitím si schovej půl hrnku škrobové vody do omáčky.', timerMin: 9 },
    appliance: 'pot',
  },
  {
    id: 'gnocchi',
    label: 'Opečené gnocchi',
    labelWith: 's křupavými gnocchi',
    ing: { name: 'Bramborové gnocchi', amount: 150, unit: 'g', aisle: 'pantry', priceCzk: 15 },
    macros: { kcal: 255, protein: 6, carbs: 53, fat: 2 },
    prepStep: 'Gnocchi vybal přímo z balíčku — nemusíš je předem vařit, na pánvi krásně zezlátnou a zůstanou vláčné.',
    cookStep: { text: 'Na kapce oleje nebo másla opeč gnocchi na pánvi dozlatova ze všech stran a odlož bokem.', timerMin: 5 },
    appliance: 'pan',
  },
  {
    id: 'pita-tortilla',
    label: 'Opečená pita / tortilla',
    labelWith: 's teplou pitou',
    ing: { name: 'Pita chléb', amount: 1, unit: 'ks', aisle: 'bakery', priceCzk: 15 },
    macros: { kcal: 220, protein: 7, carbs: 44, fat: 2 },
    prepStep: 'Pitu nebo tortillu si nech připravenou u sporáku — nahřeješ ji na posledních 60 sekund na suché pánvi.',
    cookStep: { text: 'Krátce prohřej pitu (nebo tortillu) na suché pánvi z obou stran, aby byla vláčná a voňavá.', timerMin: 2 },
    appliance: 'pan',
  },
];

const STYLES: StyleSpec[] = [
  {
    id: 'greek-tzatziki',
    titleSuffix: 'po řecku s fetou a tzatziki',
    subtitle: 'Voňavé oregáno, citron, chladivý jogurtový dip a čerstvá zelenina',
    theme: 'greek',
    category: 'everyday',
    imageOverride: './images/chicken.webp',
    extraIngredients: [
      { name: 'Řecký jogurt', amount: 70, unit: 'g', aisle: 'dairy', priceCzk: 11 },
      { name: 'Sýr Feta / Balkánský', amount: 35, unit: 'g', aisle: 'dairy', priceCzk: 13 },
      { name: 'Salátová okurka', amount: 0.4, unit: 'ks', aisle: 'produce', priceCzk: 7 },
      { name: 'Cherry rajčata', amount: 70, unit: 'g', aisle: 'produce', priceCzk: 11 },
      { name: 'Citrón', amount: 0.3, unit: 'ks', aisle: 'produce', priceCzk: 3 },
      { name: 'Česnek', amount: 1, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
    ],
    macrosAdd: { kcal: 155, protein: 11, carbs: 8, fat: 9 },
    prepStep: 'Nastrouhej okurku nahrubo, lehce ji osol a po 2 minutách vymačkej přebytečnou vodu. Prolisuj česnek a smíchej s řeckým jogurtem a kapkou olivového oleje na poctivé tzatziki.',
    cookMethod: 'pan',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: `Promíchej ${protein.labelNom.toLowerCase()} s olivovým olejem, citronovou šťávou, oregánem, solí a pepřem.` },
      { text: `Rozpal pánev a zprudka opékej ${protein.labelNom.toLowerCase()} dozlatova, aby se pěkně zatáhlo a zůstalo šťavnaté.`, timerMin: protein.searMin },
      { text: 'Přidej rozpůlená cherry rajčata na poslední minutu prohřát, stáhni z ohně a navrch rozdrob fetu.' },
      { text: `Podávej ${side.labelWith} a pořádnou lžící čerstvého tzatziki.` },
    ],
    chefTip: 'Vymačkání vody z okurky je klíč k hustému řeckému tzatziki, které neteče.',
  },
  {
    id: 'creamy-garlic-spinach',
    titleSuffix: 'v krémové česnekovo-smetanové omáčce',
    subtitle: 'Rychlá hebká omáčka se špenátem, česnekem a parmezánem z jedné pánve',
    theme: 'italian',
    category: 'quick',
    imageOverride: './images/pasta.webp',
    extraIngredients: [
      { name: 'Smetana na vaření (12 %)', amount: 85, unit: 'ml', aisle: 'dairy', priceCzk: 10 },
      { name: 'Baby špenát', amount: 55, unit: 'g', aisle: 'produce', priceCzk: 12 },
      { name: 'Parmezán', amount: 20, unit: 'g', aisle: 'dairy', priceCzk: 14 },
      { name: 'Česnek', amount: 1.5, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
      { name: 'Máslo', amount: 10, unit: 'g', aisle: 'dairy', priceCzk: 3 },
    ],
    macrosAdd: { kcal: 210, protein: 10, carbs: 6, fat: 16 },
    prepStep: 'Česnek nakrájej na tenké plátky (neprolisovávej, ať na pánvi nezhořkne), špenát propláchni a parmezán nastrouhej najemno.',
    cookMethod: 'pan',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: `Na másle s kapkou oleje zprudka opeč ${protein.labelNom.toLowerCase()} dozlatova a na chvíli odlož na talíř.`, timerMin: protein.searMin },
      { text: 'Do výpeku vhoď plátky česneku (30 vteřin), zalij smetanou a nech 4 minuty zredukovat do krémova.', timerMin: 4 },
      { text: 'Vmíchej parmezán, baby špenát (zavadne za minutu) a vrať maso/sýr zpět i se šťávou.' },
      { text: `Dochuť čerstvě mletým pepřem a ihned servíruj ${side.labelWith}.` },
    ],
    chefTip: 'Trocha škrobové vody z těstovin nebo vývaru omáčku krásně spojí, takže obalí každé sousto.',
  },
  {
    id: 'asian-honey-soy',
    titleSuffix: 'na asijský způsob z woku s brokolicí',
    subtitle: 'Lesklá medovo-sójová glazura, křupavá brokolice a jarní cibulka',
    theme: 'asian',
    category: 'quick',
    imageOverride: './images/wok.webp',
    extraIngredients: [
      { name: 'Brokolice', amount: 110, unit: 'g', aisle: 'produce', priceCzk: 12 },
      { name: 'Sójová omáčka', amount: 22, unit: 'ml', aisle: 'spices', priceCzk: 4 },
      { name: 'Med', amount: 12, unit: 'g', aisle: 'spices', priceCzk: 3 },
      { name: 'Jarní cibulka', amount: 1, unit: 'ks', aisle: 'produce', priceCzk: 4 },
      { name: 'Česnek', amount: 1, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
    ],
    macrosAdd: { kcal: 105, protein: 5, carbs: 19, fat: 1 },
    prepStep: 'Brokolici rozeber na malé růžičky, jarní cibulku nakrájej našikmo a v hrnečku rozmíchej sójovou omáčku, med, 2 lžíce vody a půl lžičky škrobu.',
    cookMethod: 'pan',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: `Na hodně rozpálené pánvi zprudka orestuj ${protein.labelNom.toLowerCase()} do zlatavých okrajů.`, timerMin: protein.searMin },
      { text: 'Přidej růžičky brokolice a česnek, podlij 2 lžícemi vody, přiklop a nech 3 minuty na skus.', timerMin: 3 },
      { text: 'Vlij připravenou medovo-sójovou glazuru a za stálého míchání 1 minutu zhoustni, až bude krásně lesklá.', timerMin: 1 },
      { text: `Zasyp jarní cibulkou a podávej ${side.labelWith}.` },
    ],
    chefTip: 'Pánev musí být opravdu horká — maso se opeče místo dušení a brokolice zůstane jasně zelená.',
  },
  {
    id: 'czech-onion-mustard',
    titleSuffix: 'na české cibulce s hořčicí a majoránkou',
    subtitle: 'Poctivá domácí šťáva z karamelizované cibule a kremžské/plnotučné hořčice',
    theme: 'czech',
    category: 'czech',
    imageOverride: './images/czech.webp',
    extraIngredients: [
      { name: 'Cibule', amount: 1, unit: 'ks', aisle: 'produce', priceCzk: 5 },
      { name: 'Plnotučná hořčice', amount: 15, unit: 'g', aisle: 'spices', priceCzk: 3 },
      { name: 'Máslo', amount: 15, unit: 'g', aisle: 'dairy', priceCzk: 5 },
      { name: 'Kyselá okurka', amount: 1, unit: 'ks', aisle: 'pantry', priceCzk: 4 },
      { name: 'Česnek', amount: 1, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
    ],
    macrosAdd: { kcal: 155, protein: 2, carbs: 11, fat: 12 },
    prepStep: 'Cibuli nakrájej na jemné kostičky a česnek nasekej najemno. Připrav si horkou vodu nebo vývar na podlití.',
    cookMethod: 'pan',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: 'Na troše oleje pomalu restuj cibuli do zlatohnědé barvy — dá šťávě poctivou českou chuť.', timerMin: 6 },
      { text: `Přidej ${protein.labelNom.toLowerCase()}, zprudka zatáhni, vmíchej lžíci hořčice a kmín.`, timerMin: protein.searMin },
      { text: 'Podlij 100 ml horké vody a nech 8 minut probublávat do silné šťávy.', timerMin: 8 },
      { text: `Na závěr zjemni kouskem studeného másla, přidej majoránku a podávej ${side.labelWith} a kyselou okurkou.` },
    ],
    chefTip: 'Kousek studeného másla vmíchaný až po vypnutí plotny udělá ze šťávy sametovou restaurační omáčku.',
  },
  {
    id: 'mexican-skillet',
    titleSuffix: 'v mexické pánvi s čedarem a paprikou',
    subtitle: 'Barevná paprika, kukuřice, římský kmín a rozteklý čedar ze 1 pánve',
    theme: 'mexican',
    category: 'quick',
    imageOverride: './images/tacos.webp',
    extraIngredients: [
      { name: 'Paprika (mix barev)', amount: 0.5, unit: 'ks', aisle: 'produce', priceCzk: 12 },
      { name: 'Kukuřice (konzerva)', amount: 50, unit: 'g', aisle: 'pantry', priceCzk: 8 },
      { name: 'Sýr čedar (strouhaný)', amount: 35, unit: 'g', aisle: 'dairy', priceCzk: 13 },
      { name: 'Zakysaná smetana', amount: 40, unit: 'g', aisle: 'dairy', priceCzk: 6 },
      { name: 'Uzená paprika a římský kmín', amount: 4, unit: 'g', aisle: 'spices', priceCzk: 3 },
    ],
    macrosAdd: { kcal: 235, protein: 12, carbs: 16, fat: 15 },
    prepStep: 'Papriku nakrájej na proužky, kukuřici slij z nálevu a připrav si nastrouhaný čedar.',
    cookMethod: 'pan',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: `Okořeň ${protein.labelNom.toLowerCase()} uzenou paprikou, římským kmínem a solí a zprudka orestuj na pánvi.`, timerMin: protein.searMin },
      { text: 'Přidej papriku a kukuřici a opékej ještě 4 minuty, aby zelenina zůstala lehce křupavá.', timerMin: 4 },
      { text: 'Zasyp čedarem, přiklop na 1 minutu, než se sýr rozteče, a servíruj se zakysanou smetanou.' },
      { text: `Podávej horké ${side.labelWith}.` },
    ],
    chefTip: 'Pár kapek limetky nebo citronu těsně před podáváním rozjasní všechny mexické chutě.',
  },
  {
    id: 'curry-coconut',
    titleSuffix: 'v jemném kokosovém kari s hráškem',
    subtitle: 'Voňavá zlatavá omáčka s rajčaty, kari kořením a sladkým hráškem',
    theme: 'asian',
    category: 'everyday',
    imageOverride: './images/curry.webp',
    extraIngredients: [
      { name: 'Kokosové mléko', amount: 100, unit: 'ml', aisle: 'pantry', priceCzk: 14 },
      { name: 'Krájená rajčata (plechovka)', amount: 90, unit: 'g', aisle: 'pantry', priceCzk: 8 },
      { name: 'Mražený hrášek', amount: 45, unit: 'g', aisle: 'frozen', priceCzk: 5 },
      { name: 'Cibule', amount: 0.5, unit: 'ks', aisle: 'produce', priceCzk: 3 },
      { name: 'Kari koření', amount: 5, unit: 'g', aisle: 'spices', priceCzk: 3 },
    ],
    macrosAdd: { kcal: 230, protein: 5, carbs: 14, fat: 18 },
    prepStep: 'Nakrájej cibuli nadrobno, otevři kokosové mléko a krájená rajčata, ať máš vše po ruce.',
    cookMethod: 'pot',
    buildCookSteps: (protein, side) => [
      side.cookStep,
      { text: 'V hlubší pánvi zpěň cibuli a na 30 vteřin přisyp kari koření, aby se krásně rozvonělo.' },
      { text: `Přidej ${protein.labelNom.toLowerCase()} a 4 minuty zprudka opékej.`, timerMin: 4 },
      { text: 'Vlij rajčata i kokosové mléko, přisyp hrášek a nech 9 minut probublávat do zhoustnutí.', timerMin: 9 },
      { text: `Dosol podle chuti a podávej ${side.labelWith}.` },
    ],
    chefTip: 'Kari koření vždy krátce orestuj v tuku před dolitím tekutiny — uvolní dvojnásobek aroma.',
  },
  {
    id: 'oven-sheetpan',
    titleSuffix: 'z jednoho pekáče v troubě se zeleninou',
    subtitle: 'Minimum nádobí — křupavé bylinkové maso i zelenina upečené společně v troubě',
    category: 'fitness',
    imageOverride: './images/chicken.webp',
    extraIngredients: [
      { name: 'Cherry rajčata', amount: 80, unit: 'g', aisle: 'produce', priceCzk: 12 },
      { name: 'Paprika (mix barev)', amount: 0.5, unit: 'ks', aisle: 'produce', priceCzk: 12 },
      { name: 'Řecký jogurt', amount: 50, unit: 'g', aisle: 'dairy', priceCzk: 8 },
      { name: 'Olivový olej', amount: 10, unit: 'ml', aisle: 'spices', priceCzk: 4 },
      { name: 'Česnek', amount: 1, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
    ],
    macrosAdd: { kcal: 155, protein: 6, carbs: 9, fat: 11 },
    prepStep: 'Rozehřej troubu na 200 °C. Zeleninu nakrájej na větší kusy, ať se při pečení nevysuší, a vše promíchej v pekáči s olejem, solí a tymiánem.',
    cookMethod: 'oven',
    buildCookSteps: (protein, side) => [
      side.appliance === 'oven'
        ? { text: `Vlož nakrájené brambory a papriku s olejem do pekáče a předpeč v troubě na 200 °C.`, timerMin: 10 }
        : side.cookStep,
      { text: `Polož do pekáče okořeněné ${protein.labelNom.toLowerCase()} spolu se zeleninou a peč dozlatova.`, timerMin: protein.bakeMin },
      { text: 'Na posledních 6 minut přidej cherry rajčata, krásně prasknou a zesládnou.', timerMin: 6 },
      { text: 'Mezitím smíchej řecký jogurt s česnekem, solí a pepřem na rychlý dip a ihned podávej.' },
    ],
    chefTip: 'Rozprostři suroviny na plech v jedné vrstvě s malými rozestupy — místo dušení se nádherně opečou dozlatova.',
  },
  {
    id: 'airfryer-crispy',
    titleSuffix: 'z horkovzdušné fritézy se zeleninou',
    subtitle: 'Minimum oleje — křupavé bylinkové maso i příloha z fritézy za pár minut',
    category: 'fitness',
    imageOverride: './images/chicken.webp',
    extraIngredients: [
      { name: 'Cherry rajčata', amount: 80, unit: 'g', aisle: 'produce', priceCzk: 12 },
      { name: 'Paprika (mix barev)', amount: 0.5, unit: 'ks', aisle: 'produce', priceCzk: 12 },
      { name: 'Řecký jogurt', amount: 50, unit: 'g', aisle: 'dairy', priceCzk: 8 },
      { name: 'Olivový olej', amount: 10, unit: 'ml', aisle: 'spices', priceCzk: 4 },
      { name: 'Česnek', amount: 1, unit: 'stroužek', aisle: 'produce', priceCzk: 2 },
    ],
    macrosAdd: { kcal: 155, protein: 6, carbs: 9, fat: 11 },
    prepStep: 'Předehřej horkovzdušnou fritézu na 195 °C. Zeleninu nakrájej na větší kusy a vše promíchej se lžičkou oleje a tymiánem.',
    cookMethod: 'airfryer',
    buildCookSteps: (protein, side) => [
      { text: `Vlož ${side.label.toLowerCase()} a papriku do koše horkovzdušné fritézy a začni péct při 195 °C.`, timerMin: 8 },
      { text: `Přidej okořeněné ${protein.labelNom.toLowerCase()} a peč společně dozlatova (v polovině otoč).`, timerMin: protein.airfryMin },
      { text: 'Na poslední 4 minuty přidej cherry rajčata.', timerMin: 4 },
      { text: 'Mezitím smíchej řecký jogurt s česnekem, solí a pepřem na rychlý dip a ihned podávej.' },
    ],
    chefTip: 'Koš horkovzdušné fritézy nepřeplňuj — horký vzduch musí proudit kolem každého kousku pro maximální křupavost.',
  },
];

// Generate rich, culinary-accurate recipes tailored specifically to live selected deals, active theme & ENABLED APPLIANCES!
export function generateRecipesFromDeals(
  selectedDeals: LiveDeal[],
  allDeals: LiveDeal[],
  prefs: UserPreferences,
  activeTheme: ThemeWeekId | null,
  count = 6,
  seedOffset = 0
): Recipe[] {
  const focusDeals = selectedDeals.length > 0 ? selectedDeals : allDeals.filter((d) => d.matchedKeys.length > 0);
  const focusKeys = new Set<string>();
  const storeFocusKeys = new Set<string>();

  for (const d of focusDeals) {
    for (const k of d.matchedKeys) {
      focusKeys.add(k);
      if (d.storeId === prefs.store) storeFocusKeys.add(k);
    }
  }

  // STRICTLY filter styles & sides to ONLY appliances the user has enabled!
  const allowedStyles = STYLES.filter((s) => prefs.appliances.includes(s.cookMethod));
  const usableStyles = allowedStyles.length > 0 ? allowedStyles : STYLES.filter((s) => s.cookMethod !== 'airfryer');

  const allowedSides = SIDES.filter((s) => prefs.appliances.includes(s.appliance));
  const usableSides = allowedSides.length > 0 ? allowedSides : SIDES.filter((s) => s.appliance !== 'airfryer');

  // Score proteins by how well they match selected/live deals
  const rankedProteins = [...PROTEINS].sort((a, b) => {
    const aSel = a.matchKeys.some((k) => focusKeys.has(k)) ? 10 : 0;
    const bSel = b.matchKeys.some((k) => focusKeys.has(k)) ? 10 : 0;
    const aStore = a.matchKeys.some((k) => storeFocusKeys.has(k)) ? 8 : 0;
    const bStore = b.matchKeys.some((k) => storeFocusKeys.has(k)) ? 8 : 0;
    return bSel + bStore - (aSel + aStore);
  });

  // Score allowed styles by active theme
  const rankedStyles = [...usableStyles].sort((a, b) => {
    const aTheme = activeTheme && a.theme === activeTheme ? 25 : 0;
    const bTheme = activeTheme && b.theme === activeTheme ? 25 : 0;
    return bTheme - aTheme;
  });

  const generated: Recipe[] = [];
  const usedCombos = new Set<string>();

  const topP = rankedProteins.slice(0, Math.min(6, rankedProteins.length));
  const topS = rankedStyles;

  let attempts = 0;
  const activeDiet = prefs.dietaryFilters ?? [];
  while (generated.length < count && attempts < 140) {
    const idx = attempts + seedOffset * 5;
    const protein = topP[idx % topP.length];
    const style = topS[(Math.floor(idx / 2) + (idx % 3)) % topS.length];
    const side = usableSides[(idx + style.id.length) % usableSides.length];
    attempts++;

    const comboKey = `${protein.id}__${style.id}__${side.id}`;
    if (usedCombos.has(comboKey)) continue;
    // Avoid awkward combinations (e.g. eggs + coconut curry)
    if (protein.id === 'vejce-tvaroh' && style.id === 'curry-coconut') continue;
    if (protein.id === 'losos' && style.id === 'czech-onion-mustard') continue;

    const dealNames = focusDeals
      .filter((d) => d.matchedKeys.some((k) => protein.matchKeys.includes(k)))
      .map((d) => `${d.name} (${d.shop}: ${d.priceRaw})`)
      .slice(0, 2);

    const ingredients: Ingredient[] = [protein.ing, side.ing, ...style.extraIngredients];
    const macros: Macros = {
      kcal: protein.macros.kcal + side.macros.kcal + style.macrosAdd.kcal,
      protein: protein.macros.protein + side.macros.protein + style.macrosAdd.protein,
      carbs: protein.macros.carbs + side.macros.carbs + style.macrosAdd.carbs,
      fat: protein.macros.fat + side.macros.fat + style.macrosAdd.fat,
    };

    const appliances: Appliance[] = Array.from(new Set([style.cookMethod, side.appliance]));
    const prepSteps = [protein.prepStep, side.prepStep, style.prepStep];
    const cookSteps = style.buildCookSteps(protein, side);
    const prepMin = Math.max(15, Math.min(35, 10 + protein.searMin + (side.cookStep.timerMin ?? 8)));

    const categories: Category[] = [style.category];
    if (prepMin <= 25 && !categories.includes('quick')) categories.push('quick');
    if (macros.protein >= 35 && !categories.includes('fitness')) categories.push('fitness');

    const dishName = `${protein.labelNom} ${style.titleSuffix}`;
    const dishSub = `${style.subtitle} · podávané ${side.labelWith}`;
    const imgSrc = pickBestDishPhoto(
      dishName,
      dishSub,
      ingredients.map((i) => i.name),
      style.theme ? [style.theme] : []
    );

    const candidate: Recipe = {
      id: `gen-${protein.id}-${style.id}-${side.id}-${Date.now()}-${generated.length}`,
      name: dishName,
      subtitle: dishSub,
      image: imgSrc,
      categories,
      themes: style.theme ? [style.theme] : undefined,
      mealTypes: ['lunch', 'dinner'],
      prepMin,
      appliances,
      macros,
      tags: [
        'Ze slev',
        ...(style.theme ? [THEME_WEEKS[style.theme].title] : []),
        ...(macros.protein >= 35 ? [`${macros.protein}g B`] : []),
      ],
      ingredients,
      prepSteps,
      steps: cookSteps,
      chefTip: style.chefTip,
      isGenerated: true,
      isCustom: true,
      dealSourceNames: dealNames,
    };

    if (activeDiet.length > 0 && !matchesDietaryFilters(candidate, activeDiet)) {
      continue;
    }

    usedCombos.add(comboKey);
    generated.push(candidate);
  }

  return generated;
}

// Optional FREE Gemini AI Chef — calls Gemini 2.5 Flash directly from Android using user's own free API key
declare global {
  interface Window {
    __mnamOnAi?: (callbackId: string, jsonStr: string) => void;
  }
}

export function generateAiRecipesFromDeals(
  apiKey: string,
  deals: LiveDeal[],
  prefs: UserPreferences,
  activeTheme: ThemeWeekId | null,
  customCraving: string
): Promise<{ ok: boolean; recipes: Recipe[]; error?: string }> {
  return new Promise((resolve) => {
    const storeName = STORES[prefs.store]?.name ?? 'Lidl';
    const dealLines = deals
      .slice(0, 18)
      .map((d) => `- ${d.name} (${d.shop}: ${d.priceRaw})`)
      .join('\n');

    const themeText = activeTheme
      ? `Aktivní tematický týden v obchodě: ${THEME_WEEKS[activeTheme].title} (${THEME_WEEKS[activeTheme].subtitle}).`
      : '';

    const dietRules = (prefs.dietaryFilters ?? [])
      .map((id) => DIETARY_FILTERS.find((d) => d.id === id)?.label)
      .filter(Boolean)
      .join(', ');

    const applianceNames = prefs.appliances.join(', ');
    const prompt = `Jsi český šéfkuchař. Vymysli 4 originální, chutné a praktické české/světové recepty (oběd nebo večeře) pro ${prefs.servings} porce z aktuálních akcí v obchodě ${storeName}.
POUŽIJ POUZE tyto spotřebiče, které má uživatel doma: ${applianceNames}. NIKDY nevymýšlej recepty pro spotřebiče, které v seznamu nejsou (např. bez horkovzdušné fritézy, pokud není uvedena).
${dietRules ? `STRIKTNÍ STRAVOVACÍ OMEZENÍ A ALERGENY (NIKDY neporuš!): ${dietRules}.` : ''}
${themeText}
${customCraving ? `Přání uživatele: ${customCraving}` : ''}
Aktuální zlevněné potraviny:
${dealLines}

Vrať POUZE čistý validní JSON objekt bez markdown bloků v přesně tomto formátu:
{
  "recipes": [
    {
      "name": "Název jídla česky",
      "subtitle": "Krátký lákavý popis",
      "imageKey": "pasta|burger|curry|czech|fitness|tacos|wok|goulash|chicken|risotto",
      "prepMin": 25,
      "macros": { "kcal": 580, "protein": 38, "carbs": 52, "fat": 20 },
      "ingredients": [
        { "name": "Název suroviny", "amount": 150, "unit": "g", "aisle": "produce|meat|dairy|bakery|pantry|spices|frozen", "priceCzk": 22 }
      ],
      "prepSteps": ["Krok přípravy surovin (krájení, marinování...)"],
      "steps": [
        { "text": "Detailní krok vaření česky", "timerMin": 8 }
      ],
      "chefTip": "Praktický tip šéfkuchaře"
    }
  ]
}
Ingredience a priceCzk vždy uveď na 1 porci (v reálných českých cenách). Každý recept musí mít alespoň 2 kroky přípravy a 4 jasné kroky vaření.`;

    const parseAiResponse = (rawText: string): { ok: boolean; recipes: Recipe[]; error?: string } => {
      try {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        const start = cleaned.indexOf('{');
        const end = cleaned.lastIndexOf('}');
        const jsonSlice = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
        const parsed = JSON.parse(jsonSlice) as { recipes?: Record<string, unknown>[] };
        if (!Array.isArray(parsed.recipes) || parsed.recipes.length === 0) {
          return { ok: false, recipes: [], error: 'AI nevrátilo žádné recepty.' };
        }
        const allowedAisles: Aisle[] = ['produce', 'meat', 'dairy', 'bakery', 'pantry', 'spices', 'frozen'];
        const recipes: Recipe[] = parsed.recipes.map((item, idx) => {
          const rawIngs = Array.isArray(item.ingredients) ? item.ingredients : [];
          const ings: Ingredient[] = rawIngs.map((x: Record<string, unknown>) => ({
            name: String(x.name || 'Surovina'),
            amount: Number(x.amount) || 100,
            unit: String(x.unit || 'g'),
            aisle: allowedAisles.includes(x.aisle as Aisle) ? (x.aisle as Aisle) : 'pantry',
            priceCzk: Math.max(2, Math.round(Number(x.priceCzk) || 15)),
          }));
          const rawSteps = Array.isArray(item.steps) ? item.steps : [];
          const steps: CookStep[] = rawSteps.map((s: Record<string, unknown>) => ({
            text: String(s.text || s || ''),
            timerMin: typeof s.timerMin === 'number' && s.timerMin > 0 ? Math.round(s.timerMin) : undefined,
          }));
          const rawPrep = Array.isArray(item.prepSteps) ? item.prepSteps.map((p) => String(p)) : [];
          const m = (item.macros as Record<string, unknown>) || {};
          const dishName = String(item.name || 'AI recept ze slev');
          const dishSub = String(item.subtitle || 'Vygenerováno na míru ze slev');
          return {
            id: `ai-${Date.now()}-${idx}`,
            name: dishName,
            subtitle: dishSub,
            image: pickBestDishPhoto(
              dishName,
              dishSub,
              ings.map((i) => i.name),
              activeTheme ? [activeTheme] : []
            ),
            categories: ['everyday', 'quick'],
            themes: activeTheme ? [activeTheme] : undefined,
            mealTypes: ['lunch', 'dinner'],
            prepMin: Math.max(10, Number(item.prepMin) || 25),
            appliances: prefs.appliances.slice(0, 2),
            macros: {
              kcal: Math.round(Number(m.kcal) || 550),
              protein: Math.round(Number(m.protein) || 32),
              carbs: Math.round(Number(m.carbs) || 50),
              fat: Math.round(Number(m.fat) || 18),
            },
            tags: ['AI šéfkuchař', 'Ze slev'],
            ingredients: ings,
            prepSteps: rawPrep,
            steps: steps.length > 0 ? steps : [{ text: 'Připrav podle ingrediencí a dochuť.' }],
            chefTip: item.chefTip ? String(item.chefTip) : undefined,
            isCustom: true,
            isGenerated: true,
          };
        });
        return { ok: true, recipes };
      } catch (e) {
        return { ok: false, recipes: [], error: `Nepodařilo se zpracovat odpověď AI (${String(e)})` };
      }
    };

    const bridge = (window as unknown as {
      AndroidBridge?: { callGemini?: (key: string, prompt: string, cbId: string) => void };
    }).AndroidBridge;

    if (bridge?.callGemini) {
      const cbId = `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let done = false;
      const timer = window.setTimeout(() => {
        if (!done) {
          done = true;
          resolve({ ok: false, recipes: [], error: 'Časový limit AI požadavku vypršel.' });
        }
      }, 25000);

      const prev = window.__mnamOnAi;
      window.__mnamOnAi = (id, resStr) => {
        if (id !== cbId) {
          prev?.(id, resStr);
          return;
        }
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        try {
          const obj = JSON.parse(resStr) as { ok?: boolean; text?: string; error?: string };
          if (!obj.ok || !obj.text) {
            resolve({ ok: false, recipes: [], error: obj.error || 'Chyba při komunikaci s Gemini API.' });
            return;
          }
          resolve(parseAiResponse(obj.text));
        } catch {
          resolve({ ok: false, recipes: [], error: 'Neplatná odpověď z AI.' });
        }
      };

      bridge.callGemini(apiKey.trim(), prompt, cbId);
      return;
    }

    // Browser direct fetch fallback
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    )
      .then((r) => r.json())
      .then((data) => {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          resolve({ ok: false, recipes: [], error: data?.error?.message || 'Chyba Gemini API.' });
        } else {
          resolve(parseAiResponse(text));
        }
      })
      .catch((err) => resolve({ ok: false, recipes: [], error: String(err) }));
  });
}
