import { unknownNutrients, type Diet, type EuAllergen, type Food, type FoodCategory } from '../types';

/**
 * Foods that tips mention. Tips quote no amounts, so every nutrient value is
 * unknown (null): the only reusable per-food figures found came from USDA,
 * which Petalli doesn't use. `sourceId` is the page that backs what tips say
 * about the food (e.g. "lentils contain iron"). Allergens follow the 14
 * groups of Regulation (EU) 1169/2011 (oats count as a gluten cereal).
 */
const food = (
  id: string,
  en: string,
  es: string,
  category: FoodCategory,
  diet: Diet,
  allergens: EuAllergen[],
  sourceId: string,
): Food => ({ id, name: { en, es }, category, diet, allergens, per100g: unknownNutrients(), sourceId, completeness: 0 });

export const foods: readonly Food[] = [
  // Iron (MedlinePlus: Iron)
  food('lentils', 'lentils', 'lentejas', 'legume', 'vegan', [], 'mlp-iron'),
  food('white-beans', 'white beans', 'alubias blancas', 'legume', 'vegan', [], 'mlp-iron'),
  food('kidney-beans', 'kidney beans', 'alubias rojas', 'legume', 'vegan', [], 'mlp-iron'),
  food('peas', 'peas', 'guisantes', 'legume', 'vegan', [], 'mlp-iron'),
  food('spinach', 'spinach', 'espinacas', 'vegetable', 'vegan', [], 'mlp-iron'),
  food('tree-nuts', 'nuts (walnuts, almonds…)', 'frutos secos (nueces, almendras…)', 'nutSeed', 'vegan', ['nuts'], 'mlp-iron'),
  food('lean-meat', 'lean meat', 'carne magra', 'meat', 'omnivore', [], 'mlp-iron'),
  food('poultry', 'chicken or turkey', 'pollo o pavo', 'meat', 'omnivore', [], 'mlp-iron'),
  // Fibre (MedlinePlus: Dietary Fiber)
  food('oats', 'oats', 'copos de avena', 'grain', 'vegan', ['gluten'], 'mlp-fiber'),
  food('wholemeal-bread', 'wholemeal bread', 'pan integral', 'grain', 'vegan', ['gluten'], 'mlp-fiber'),
  food('brown-rice', 'brown rice', 'arroz integral', 'grain', 'vegan', [], 'mlp-fiber'),
  food('apple', 'an apple', 'una manzana', 'fruit', 'vegan', [], 'mlp-fiber'),
  food('pear', 'a pear', 'una pera', 'fruit', 'vegan', [], 'mlp-fiber'),
  food('berries', 'berries', 'frutos rojos', 'fruit', 'vegan', [], 'mlp-fiber'),
  food('carrots', 'carrots', 'zanahorias', 'vegetable', 'vegan', [], 'mlp-fiber'),
  food('pumpkin-seeds', 'pumpkin seeds', 'pipas de calabaza', 'nutSeed', 'vegan', [], 'mlp-fiber'),
  // Protein and a balanced plate (MedlinePlus: Nutrition)
  food('chickpeas', 'chickpeas', 'garbanzos', 'legume', 'vegan', [], 'mlp-nutrition'),
  food('fish', 'fish', 'pescado', 'fish', 'omnivore', ['fish'], 'mlp-nutrition'),
  food('yogurt', 'plain yogurt', 'yogur natural', 'dairy', 'vegetarian', ['milk'], 'mlp-nutrition'),
  // Drinks (MedlinePlus: Dehydration, Gas)
  food('water', 'water', 'agua', 'drink', 'vegan', [], 'mlp-dehydration'),
  food('herbal-infusion', 'a warm herbal infusion', 'una infusión templada', 'drink', 'vegan', [], 'mlp-gas'),
];
