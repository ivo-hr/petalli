import { describe, expect, it } from 'vitest';
import { en } from '../../../i18n/en';
import { es } from '../../../i18n/es';
import { foodDetails } from '../derive';
import { CARE_NOTES, EU_ALLERGENS, NUTRIENT_UNITS, TIP_CATEGORIES, type TipText, type WellnessTip } from '../types';
import { CONTENT_VERSION, content } from './index';

const LOCALES = ['en', 'es'] as const;
const sourceIds = new Set(content.sources.map((s) => s.id));
const foodIds = new Set(content.foods.map((f) => f.id));
const tipsIn = (c: string) => content.tips.filter((t) => t.category === c);

/** Words a tip may not use unless its evidence is strong (and none should, really). */
const CERTAINTY = [
  /\bcures?\b/i,
  /\bfix(es)?\b/i,
  /balances? (your )?hormones/i,
  /\bguarantee/i,
  /\bdetox/i,
  /\bcura(n|r)?\b/i,
  /equilibra(r)? (las|tus) hormonas/i,
  /\bgarantiza/i,
  /\belimina\b/i,
  /\bdesintoxica/i,
];
const allText = (t: TipText) => [t.title, t.body, ...(t.steps ?? []), t.precautions ?? ''].join(' ');

describe('wellness content', () => {
  it('has a version and about 12–20 tips per category', () => {
    expect(CONTENT_VERSION).toBeGreaterThanOrEqual(1);
    for (const c of TIP_CATEGORIES) {
      expect(tipsIn(c).length, c).toBeGreaterThanOrEqual(12);
      expect(tipsIn(c).length, c).toBeLessThanOrEqual(20);
    }
  });

  it('never reuses an id, and retired ids are not live', () => {
    for (const table of [content.tips, content.foods, content.sources]) {
      const ids = table.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const live = new Set(content.tips.map((t) => t.id));
    for (const id of content.retiredTipIds) expect(live.has(id), id).toBe(false);
  });

  it.each(content.tips.map((t) => [t.id, t] as const))('%s: both languages, same shape, real sources', (_, tip) => {
    for (const l of LOCALES) {
      expect(tip.text[l].title.trim(), l).not.toBe('');
      expect(tip.text[l].body.trim(), l).not.toBe('');
      for (const s of tip.text[l].steps ?? []) expect(s.trim()).not.toBe('');
    }
    expect(tip.text.es.steps?.length).toBe(tip.text.en.steps?.length);
    expect(!!tip.text.es.precautions).toBe(!!tip.text.en.precautions);
    expect(tip.text.en.steps?.length ?? 0).toBeLessThanOrEqual(4);
    expect(tip.sourceIds.length).toBeGreaterThanOrEqual(1);
    for (const id of tip.sourceIds) expect(sourceIds.has(id), id).toBe(true);
    for (const id of tip.foodIds ?? []) expect(foodIds.has(id), id).toBe(true);
    if (tip.careNote) {
      expect(en[`care.${tip.careNote}.title`]).toBeTruthy();
      expect(es[`care.${tip.careNote}.title`]).toBeTruthy();
    }
  });

  it('every food tip links several foods, with vegetarian and vegan options', () => {
    for (const tip of tipsIn('food')) {
      const d = foodDetails(content, tip);
      expect(d.foods.length, tip.id).toBeGreaterThanOrEqual(2);
      expect(d.vegan.length, tip.id).toBeGreaterThanOrEqual(1);
      expect(d.vegetarian.length, tip.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('every move tip has a duration, a difficulty and when to stop', () => {
    for (const tip of tipsIn('move')) {
      expect(tip.durationMinutes, tip.id).toBeGreaterThan(0);
      expect(tip.difficulty, tip.id).toBeDefined();
      for (const l of LOCALES) expect(tip.text[l].precautions, `${tip.id} ${l}`).toMatch(l === 'en' ? /stop/i : /para/i);
    }
  });

  it('weaker evidence never sounds certain', () => {
    const weak = (t: WellnessTip) => t.evidence === 'limited' || t.evidence === 'comfort';
    for (const tip of content.tips.filter(weak))
      for (const l of LOCALES) for (const re of CERTAINTY) expect(allText(tip.text[l]), `${tip.id} ${l}`).not.toMatch(re);
  });

  it('no tip promises to treat, cure or balance anything', () => {
    for (const tip of content.tips)
      for (const l of LOCALES) for (const re of CERTAINTY) expect(allText(tip.text[l]), `${tip.id} ${l}`).not.toMatch(re);
  });

  it('every food has allergens checked, a source and a full nutrient object (unknown = null)', () => {
    const keys = Object.keys(NUTRIENT_UNITS).sort();
    for (const f of content.foods) {
      expect(Array.isArray(f.allergens), f.id).toBe(true);
      for (const a of f.allergens) expect(EU_ALLERGENS, f.id).toContain(a);
      expect(sourceIds.has(f.sourceId), f.id).toBe(true);
      expect(Object.keys(f.per100g).sort(), f.id).toEqual(keys);
      for (const v of Object.values(f.per100g)) expect(v === null || (typeof v === 'number' && v >= 0), f.id).toBe(true);
      const known = Object.values(f.per100g).filter((v) => v !== null).length;
      expect(f.completeness, f.id).toBeCloseTo(known / keys.length);
      expect(f.name.en.trim() && f.name.es.trim(), f.id).toBeTruthy();
    }
  });

  it('every source has a short name, a URL and a checked date; none is USDA, NHS or BEDCA', () => {
    for (const s of content.sources) {
      expect(s.shortName.trim(), s.id).not.toBe('');
      expect(s.url, s.id).toMatch(/^https:\/\//);
      for (const u of Object.values(s.urlByLocale ?? {})) expect(u, s.id).toMatch(/^https:\/\//);
      expect(s.lastChecked, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const where = `${s.url} ${s.organisation} ${s.shortName}`;
      expect(where, s.id).not.toMatch(/usda|nhs\.uk|\bNHS\b|bedca/i);
      // A.D.A.M. encyclopedia pages are copyrighted and forbid AI use.
      expect(s.url, s.id).not.toMatch(/\/ency\//);
    }
  });

  it('every care note exists in both languages', () => {
    for (const id of CARE_NOTES)
      for (const dict of [en, es]) {
        expect(dict[`care.${id}.title`], id).toBeTruthy();
        expect(dict[`care.${id}.body`], id).toBeTruthy();
      }
  });

  it('every allergen has a name in both languages', () => {
    for (const a of EU_ALLERGENS) for (const dict of [en, es]) expect(dict[`allergen.${a}`], a).toBeTruthy();
  });
});

describe('food-tip details come from the foods table', () => {
  const tip = (foodIds: string[]): WellnessTip => ({
    id: 't',
    category: 'food',
    text: { en: { title: 'x', body: 'x' }, es: { title: 'x', body: 'x' } },
    sourceIds: ['mlp-iron'],
    evidence: 'established',
    foodIds,
  });

  it('unions allergens in the regulation order and splits diet options', () => {
    const d = foodDetails(content, tip(['yogurt', 'oats', 'tree-nuts', 'lentils', 'fish']));
    expect(d.allergens).toEqual(['gluten', 'fish', 'milk', 'nuts']);
    expect(d.vegan.map((f) => f.id)).toEqual(['oats', 'tree-nuts', 'lentils']);
    expect(d.vegetarian.map((f) => f.id)).toEqual(['yogurt', 'oats', 'tree-nuts', 'lentils']);
  });

  it('ignores unknown food ids and has no allergens when none apply', () => {
    const d = foodDetails(content, tip(['lentils', 'nope']));
    expect(d.foods.map((f) => f.id)).toEqual(['lentils']);
    expect(d.allergens).toEqual([]);
  });
});
