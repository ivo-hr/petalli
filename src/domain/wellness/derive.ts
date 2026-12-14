import { EU_ALLERGENS, type EuAllergen, type Food, type WellnessContent, type WellnessTip } from './types';

/**
 * Food-tip details come from the foods table, never typed by hand: fix a food
 * once and every tip that uses it is fixed.
 */
export interface FoodDetails {
  foods: Food[];
  /** Union of the linked foods' allergens, in the regulation's order. */
  allergens: EuAllergen[];
  /** Linked foods suitable for vegans. */
  vegan: Food[];
  /** Linked foods suitable for vegetarians (vegan ones included). */
  vegetarian: Food[];
}

export function foodDetails(content: Pick<WellnessContent, 'foods'>, tip: WellnessTip): FoodDetails {
  const byId = new Map(content.foods.map((f) => [f.id, f]));
  const foods = (tip.foodIds ?? []).map((id) => byId.get(id)).filter((f): f is Food => !!f);
  const present = new Set(foods.flatMap((f) => f.allergens));
  return {
    foods,
    allergens: EU_ALLERGENS.filter((a) => present.has(a)),
    vegan: foods.filter((f) => f.diet === 'vegan'),
    vegetarian: foods.filter((f) => f.diet === 'vegan' || f.diet === 'vegetarian'),
  };
}
