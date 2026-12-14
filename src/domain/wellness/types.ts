import type { IsoDate } from '../dates';
import type { Energy, Locale, Mood, PhaseKey, PhysicalSymptom } from '../types';

/**
 * The Wellness tips database: plain data shipped with the app (no fetching),
 * shaped like small relational tables with stable string ids. Tests in
 * content.test.ts reject any record that breaks the rules below.
 * Ids are never reused or deleted: a withdrawn tip moves to `retiredTipIds`.
 */

/** The four kinds of tip, in button order. */
export const TIP_CATEGORIES = ['food', 'move', 'comfort', 'calm'] as const;
export type TipCategory = (typeof TIP_CATEGORIES)[number];

/** A reference. Tips link to it; its short name is the label on the bubble. */
export interface Source {
  id: string;
  /** Shown on the bubble's source label: 'MedlinePlus'. */
  shortName: string;
  title: string;
  /** The page title in other languages, where that page exists. */
  titleByLocale?: Partial<Record<Locale, string>>;
  organisation: string;
  /** The page, in English. */
  url: string;
  /** The same page in other languages, where it exists (checked by hand). */
  urlByLocale?: Partial<Record<Locale, string>>;
  /** "Last updated / reviewed" date shown on the page (English version). */
  publishedOrReviewed?: IsoDate;
  /** When someone last opened the page and checked the tip against it. */
  lastChecked: IsoDate;
  /** Reuse terms and anything worth knowing about the evidence. */
  evidenceNotes?: string;
}

/** The 14 allergen groups of Regulation (EU) No 1169/2011, Annex II. */
export const EU_ALLERGENS = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soy',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
] as const;
export type EuAllergen = (typeof EU_ALLERGENS)[number];

export type FoodCategory = 'legume' | 'grain' | 'vegetable' | 'fruit' | 'nutSeed' | 'dairy' | 'fish' | 'meat' | 'drink';
export type Diet = 'vegan' | 'vegetarian' | 'omnivore';

/** Nutrients per 100 g, with their units. Unknown is null, never 0. */
export const NUTRIENT_UNITS = {
  energy: 'kcal',
  protein: 'g',
  carbohydrates: 'g',
  sugars: 'g',
  totalFat: 'g',
  saturatedFat: 'g',
  fibre: 'g',
  iron: 'mg',
  magnesium: 'mg',
  calcium: 'mg',
  potassium: 'mg',
  zinc: 'mg',
  sodium: 'mg',
  vitaminB12: 'µg',
  vitaminD: 'µg',
  vitaminB6: 'mg',
  folate: 'µg',
  vitaminC: 'mg',
  vitaminE: 'mg',
  omega3: 'g',
} as const;
export type NutrientKey = keyof typeof NUTRIENT_UNITS;
export type Nutrients = Record<NutrientKey, number | null>;

/** Only foods that tips mention; not a food-composition table. */
export interface Food {
  id: string;
  name: Record<Locale, string>;
  category: FoodCategory;
  diet: Diet;
  /** [] means "checked, none of the 14". */
  allergens: EuAllergen[];
  /** Every key present; a value only when copied from a reusable source (never USDA). */
  per100g: Nutrients;
  /** The source that backs what tips say about this food (and any nutrient value). */
  sourceId: string;
  sourceFoodCode?: string;
  /** Share of nutrient keys that are non-null (0–1). */
  completeness: number;
}

/** How strong the backing is; the wording has to match. */
export type Evidence = 'established' | 'supported' | 'limited' | 'comfort';

/** "When to get help" cards (texts live in the i18n dictionaries). */
export const CARE_NOTES = ['periodPain', 'heavyBleeding', 'bleedingBetween', 'headache', 'lowMood', 'newSymptoms', 'exercise'] as const;
export type CareNoteId = (typeof CARE_NOTES)[number];

export interface TipText {
  title: string;
  body: string;
  steps?: string[];
  precautions?: string;
}

export interface WellnessTip {
  id: string;
  category: TipCategory;
  text: Record<Locale, TipText>;
  /** At least one; the first is shown on the bubble's label. */
  sourceIds: [string, ...string[]];
  evidence: Evidence;
  durationMinutes?: number;
  difficulty?: 'gentle' | 'moderate';
  relevantSymptoms?: PhysicalSymptom[];
  relevantMoods?: Mood[];
  relevantEnergy?: Energy[];
  /** A secondary signal only: logged symptoms always come first. */
  relevantPhases?: PhaseKey[];
  avoidWhen?: Array<PhysicalSymptom | 'heavyFlow' | 'lowEnergy'>;
  /** The "when to get help" card that follows this tip. */
  careNote?: CareNoteId;
  /** Food tips: the foods it suggests (allergens and diet options come from these). */
  foodIds?: string[];
}

export interface WellnessContent {
  version: number;
  sources: readonly Source[];
  foods: readonly Food[];
  tips: readonly WellnessTip[];
  retiredTipIds: readonly string[];
}

/** A nutrient object with every value unknown. */
export const unknownNutrients = (): Nutrients =>
  Object.fromEntries(Object.keys(NUTRIENT_UNITS).map((k) => [k, null])) as Nutrients;
