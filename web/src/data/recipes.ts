import { RECIPES_PART_1 } from './recipesPart1';
import { RECIPES_PART_2 } from './recipesPart2';
import { RECIPES_THEMES } from './recipesThemes';
import { pickBestDishPhoto } from './images';
import type { Recipe, ThemeWeekId } from '../types';

function inferThemes(r: Recipe): ThemeWeekId[] {
  if (r.themes && r.themes.length > 0) return r.themes;
  const themes: ThemeWeekId[] = [];
  const text = `${r.name} ${r.subtitle} ${r.tags.join(' ')}`.toLowerCase();
  if (text.includes('gyros') || text.includes('tzatziki') || text.includes('řeck') || text.includes('feta')) {
    themes.push('greek');
  }
  if (
    text.includes('carbonara') ||
    text.includes('boloň') ||
    text.includes('gnocchi') ||
    text.includes('rizoto') ||
    text.includes('lasagne') ||
    text.includes('pesto')
  ) {
    themes.push('italian');
  }
  if (
    text.includes('wok') ||
    text.includes('pad thai') ||
    text.includes('ramen') ||
    text.includes('kari') ||
    text.includes('smažená rýže') ||
    text.includes('čína') ||
    text.includes('teriyaki')
  ) {
    themes.push('asian');
  }
  if (
    text.includes('fajita') ||
    text.includes('tacos') ||
    text.includes('quesadilla') ||
    text.includes('chili')
  ) {
    themes.push('mexican');
  }
  if (text.includes('burger') || text.includes('big mac') || text.includes('nugetky')) {
    themes.push('american');
  }
  if (r.categories.includes('czech')) {
    themes.push('czech');
  }
  return themes;
}

export const BUILTIN_RECIPES: Recipe[] = [...RECIPES_PART_1, ...RECIPES_PART_2, ...RECIPES_THEMES].map(
  (r) => {
    const themes = inferThemes(r);
    return {
      ...r,
      themes,
      image: pickBestDishPhoto(
        r.name,
        r.subtitle,
        r.ingredients.map((i) => i.name),
        themes
      ),
    };
  }
);
