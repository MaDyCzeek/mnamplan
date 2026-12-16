import mascotImg from '../assets/images/mascot.webp';
import pastaImg from '../assets/images/pasta.webp';
import burgerImg from '../assets/images/burger.webp';
import curryImg from '../assets/images/curry.webp';
import czechImg from '../assets/images/czech.webp';
import fitnessImg from '../assets/images/fitness.webp';
import tacosImg from '../assets/images/tacos.webp';
import wokImg from '../assets/images/wok.webp';
import goulashImg from '../assets/images/goulash.webp';
import chickenImg from '../assets/images/chicken.webp';
import risottoImg from '../assets/images/risotto.webp';
import paprikaImg from '../assets/images/paprika.webp';
import schnitzelImg from '../assets/images/schnitzel.webp';
import moussakaImg from '../assets/images/moussaka.webp';
import shakshukaImg from '../assets/images/shakshuka.webp';
import padthaiImg from '../assets/images/padthai.webp';
import ramenImg from '../assets/images/ramen.webp';
import lasagneImg from '../assets/images/lasagne.webp';
import bologneseImg from '../assets/images/bolognese.webp';
import friedriceImg from '../assets/images/friedrice.webp';
import chiliImg from '../assets/images/chili.webp';
import meatballsImg from '../assets/images/meatballs.webp';
import pestoImg from '../assets/images/pesto.webp';
import tunaPastaImg from '../assets/images/tuna_pasta.webp';
import chickpeaImg from '../assets/images/chickpea.webp';
import lentilsImg from '../assets/images/lentils.webp';
import soupImg from '../assets/images/soup.webp';
import souvlakiImg from '../assets/images/souvlaki.webp';
import halloumiImg from '../assets/images/halloumi.webp';
import porkRoastImg from '../assets/images/pork_roast.webp';
import sweetFruitImg from '../assets/images/sweet_fruit.webp';

export const IMAGES: Record<string, string> = {
  './images/mascot.webp': mascotImg,
  './images/pasta.webp': pastaImg,
  './images/burger.webp': burgerImg,
  './images/curry.webp': curryImg,
  './images/czech.webp': czechImg,
  './images/fitness.webp': fitnessImg,
  './images/tacos.webp': tacosImg,
  './images/wok.webp': wokImg,
  './images/goulash.webp': goulashImg,
  './images/chicken.webp': chickenImg,
  './images/risotto.webp': risottoImg,
  './images/paprika.webp': paprikaImg,
  './images/schnitzel.webp': schnitzelImg,
  './images/moussaka.webp': moussakaImg,
  './images/shakshuka.webp': shakshukaImg,
  './images/padthai.webp': padthaiImg,
  './images/ramen.webp': ramenImg,
  './images/lasagne.webp': lasagneImg,
  './images/bolognese.webp': bologneseImg,
  './images/friedrice.webp': friedriceImg,
  './images/chili.webp': chiliImg,
  './images/meatballs.webp': meatballsImg,
  './images/pesto.webp': pestoImg,
  './images/tuna_pasta.webp': tunaPastaImg,
  './images/chickpea.webp': chickpeaImg,
  './images/lentils.webp': lentilsImg,
  './images/soup.webp': soupImg,
  './images/souvlaki.webp': souvlakiImg,
  './images/halloumi.webp': halloumiImg,
  './images/pork_roast.webp': porkRoastImg,
  './images/sweet_fruit.webp': sweetFruitImg,
};

export const PHOTO_GALLERY: { id: string; label: string; src: string }[] = [
  { id: 'paprika', label: 'Kuře na paprice', src: paprikaImg },
  { id: 'schnitzel', label: 'Řízek s kaší', src: schnitzelImg },
  { id: 'czech', label: 'Svíčková', src: czechImg },
  { id: 'goulash', label: 'Guláš', src: goulashImg },
  { id: 'pork_roast', label: 'Vepřová pečeně', src: porkRoastImg },
  { id: 'meatballs', label: 'Kuličky / Rajská', src: meatballsImg },
  { id: 'soup', label: 'Polévka / Bramboračka', src: soupImg },
  { id: 'lentils', label: 'Čočka', src: lentilsImg },
  { id: 'burger', label: 'Smash Burger', src: burgerImg },
  { id: 'pasta', label: 'Krémové těstoviny', src: pastaImg },
  { id: 'bolognese', label: 'Boloňské špagety', src: bologneseImg },
  { id: 'lasagne', label: 'Lasagne', src: lasagneImg },
  { id: 'pesto', label: 'Pesto těstoviny', src: pestoImg },
  { id: 'risotto', label: 'Rizoto / Gnocchi', src: risottoImg },
  { id: 'curry', label: 'Kuřecí kari', src: curryImg },
  { id: 'chickpea', label: 'Cizrna / Veg', src: chickpeaImg },
  { id: 'fitness', label: 'Losos / Fitness', src: fitnessImg },
  { id: 'chicken', label: 'Pečené kuře / Fritéza', src: chickenImg },
  { id: 'tacos', label: 'Tortilly / Fajitas', src: tacosImg },
  { id: 'chili', label: 'Chili con Carne', src: chiliImg },
  { id: 'wok', label: 'Asie / Wok', src: wokImg },
  { id: 'padthai', label: 'Pad Thai', src: padthaiImg },
  { id: 'friedrice', label: 'Smažená rýže', src: friedriceImg },
  { id: 'ramen', label: 'Ramen', src: ramenImg },
  { id: 'souvlaki', label: 'Řecké Souvlaki', src: souvlakiImg },
  { id: 'moussaka', label: 'Řecká Musaka', src: moussakaImg },
  { id: 'halloumi', label: 'Halloumi / Feta', src: halloumiImg },
  { id: 'shakshuka', label: 'Shakshuka / Vejce', src: shakshukaImg },
  { id: 'tuna_pasta', label: 'Tuňák / Salát', src: tunaPastaImg },
  { id: 'sweet_fruit', label: 'Sladké / Noky', src: sweetFruitImg },
];

export function resolveImg(path: string): string {
  return IMAGES[path] ?? path;
}

// Smart culinary photo matcher: prioritizes the main dish NAME first, then subtitle/ingredients
export function pickBestDishPhoto(
  name: string,
  subtitle = '',
  ingredientNames: string[] = [],
  themes: string[] = []
): string {
  const n = name.toLowerCase();
  const txt = `${n} ${subtitle.toLowerCase()}`;
  const ings = ingredientNames.join(' ').toLowerCase();

  const matchByText = (s: string): string | null => {
    if (s.includes('paprice')) return paprikaImg;
    if (s.includes('řízek') || s.includes('rizek') || s.includes('nuget')) {
      if (s.includes('pekáč') || s.includes('plech') || s.includes('fritéz') || s.includes('zelenin')) return chickenImg;
      return schnitzelImg;
    }
    if (s.includes('svíčkov') || s.includes('svickov')) return czechImg;
    if (s.includes('guláš') || s.includes('gulas')) return goulashImg;
    if (s.includes('musak') || s.includes('moussak')) return moussakaImg;
    if (s.includes('shakshuk') || s.includes('vejce v rajčat')) return shakshukaImg;
    if (s.includes('ramen')) return ramenImg;
    if (s.includes('pad thai')) return padthaiImg;
    if (s.includes('smažená rýže') || s.includes('čína') || s.includes('cina')) return friedriceImg;
    if (s.includes('lasagn')) return lasagneImg;
    if (s.includes('boloň') || s.includes('bologn')) return bologneseImg;
    if (s.includes('chili') || s.includes('chilli')) return chiliImg;
    if (s.includes('kuličk') || s.includes('rajská') || s.includes('rajska') || s.includes('sekaná')) return meatballsImg;
    if (s.includes('pesto')) return pestoImg;
    if (s.includes('tuňák') || s.includes('tunak')) return tunaPastaImg;
    if (s.includes('cizrn')) return chickpeaImg;
    if (s.includes('čočk') || s.includes('cock')) return lentilsImg;
    if (s.includes('polévk') || s.includes('bramboračk') || s.includes('česnečk')) return soupImg;
    if (s.includes('souvlaki') || s.includes('gyros') || s.includes('po řecku')) return souvlakiImg;
    if (s.includes('halloumi') || (s.includes('feta') && !s.includes('kuře'))) return halloumiImg;
    if (s.includes('tvarohové noky') || s.includes('palačink') || s.includes('sladk')) return sweetFruitImg;
    if (s.includes('burger') || s.includes('big mac')) return burgerImg;
    if (s.includes('losos') || s.includes('krůtí fitness') || s.includes('quino')) return fitnessImg;
    if (s.includes('kari') || s.includes('tikka') || s.includes('kokosov')) return curryImg;
    if (s.includes('fajita') || s.includes('quesadilla') || s.includes('tacos') || s.includes('wrap') || s.includes('mexick')) return tacosImg;
    if (s.includes('wok') || s.includes('asijsk') || s.includes('teriyaki') || s.includes('nudl')) return wokImg;
    if (s.includes('rizot') || s.includes('gnocchi') || s.includes('noky')) return risottoImg;
    if (s.includes('carbonara') || s.includes('špaget') || s.includes('smetanové') || s.includes('česnekovo-smetan')) return pastaImg;
    if (s.includes('výpečk') || s.includes('vepřov') || s.includes('panenk') || s.includes('na české cibulce')) return porkRoastImg;
    if (s.includes('bramborák')) return schnitzelImg;
    if (s.includes('koprov')) return paprikaImg;
    if (s.includes('pekáč') || s.includes('troub') || s.includes('fritéz') || s.includes('plech') || s.includes('kuřecí') || s.includes('kuře')) return chickenImg;
    if (s.includes('těstovin')) return pastaImg;
    return null;
  };

  // 1. Check main dish name first!
  const byName = matchByText(n);
  if (byName) return byName;

  // 2. Fallback to subtitle
  const byFull = matchByText(txt);
  if (byFull) return byFull;

  // 3. Theme / ingredient fallback
  if (themes.includes('greek')) return souvlakiImg;
  if (themes.includes('asian')) return wokImg;
  if (themes.includes('mexican')) return tacosImg;
  if (themes.includes('italian')) return pastaImg;
  if (themes.includes('american')) return burgerImg;
  if (ings.includes('losos')) return fitnessImg;
  if (ings.includes('vepřov')) return porkRoastImg;
  if (ings.includes('mleté')) return meatballsImg;
  if (ings.includes('vejce')) return shakshukaImg;
  if (ings.includes('halloumi') || ings.includes('feta')) return halloumiImg;

  return chickenImg;
}
