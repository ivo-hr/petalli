import { describe, expect, it } from 'vitest';
import type { DailyLog } from '../types';
import { content as realContent } from './content';
import { buildWellnessContext, type WellnessContext } from './context';
import { pickTip, stableHash } from './pick';
import { careNoteFor, isAllowed } from './safety';
import { TIP_CATEGORIES, type WellnessContent, type WellnessTip } from './types';

const TODAY = '2026-12-14';
const ctx = (over: Partial<WellnessContext> = {}): WellnessContext => ({
  today: TODAY,
  physical: [],
  moods: [],
  heavyFlow: false,
  loggedWhen: 'none',
  ...over,
});

const tip = (id: string, over: Partial<WellnessTip> = {}): WellnessTip => ({
  id,
  category: 'comfort',
  text: { en: { title: id, body: id }, es: { title: id, body: id } },
  sourceIds: ['s'],
  evidence: 'supported',
  ...over,
});
const db = (tips: WellnessTip[], retiredTipIds: string[] = []): WellnessContent => ({ version: 1, sources: [], foods: [], tips, retiredTipIds });

describe('pickTip ranking', () => {
  it('a logged symptom beats a phase match', () => {
    const c = db([tip('phase-only', { relevantPhases: ['menstruation'] }), tip('cramps', { relevantSymptoms: ['cramps'] })]);
    const got = pickTip(c, 'comfort', ctx({ phase: 'menstruation', physical: ['cramps'], loggedWhen: 'today' }), []);
    expect(got?.tip.id).toBe('cramps');
    expect(got?.reason).toEqual({ kind: 'symptom', symptom: 'cramps', when: 'today' });
  });

  it('matches mood and energy, and says which', () => {
    const c = db([tip('plain'), tip('anxious', { relevantMoods: ['anxious'] }), tip('tired', { relevantEnergy: ['low'] })]);
    expect(pickTip(c, 'comfort', ctx({ moods: ['anxious'], loggedWhen: 'recent' }), [])).toMatchObject({
      tip: { id: 'anxious' },
      reason: { kind: 'mood', mood: 'anxious', when: 'recent' },
    });
    expect(pickTip(c, 'comfort', ctx({ energy: 'low', loggedWhen: 'today' }), [])).toMatchObject({
      tip: { id: 'tired' },
      reason: { kind: 'energy', energy: 'low' },
    });
    // Mood outranks energy.
    expect(pickTip(c, 'comfort', ctx({ moods: ['anxious'], energy: 'low', loggedWhen: 'today' }), [])?.tip.id).toBe('anxious');
  });

  it('uses the phase when nothing is logged', () => {
    const c = db([tip('plain'), tip('luteal', { relevantPhases: ['luteal'] })]);
    expect(pickTip(c, 'comfort', ctx({ phase: 'luteal' }), [])).toMatchObject({ tip: { id: 'luteal' }, reason: { kind: 'phase', phase: 'luteal' } });
  });

  it('gives general tips with the general reason when there is no cycle data and nothing logged', () => {
    const c = db([tip('a', { relevantSymptoms: ['cramps'] }), tip('b', { relevantPhases: ['luteal'] })]);
    const got = pickTip(c, 'comfort', ctx(), []);
    expect(got?.reason).toEqual({ kind: 'general' });
  });

  it('avoidWhen and retired tips are filtered out, and a phase match cannot bring them back', () => {
    const c = db(
      [
        tip('hard', { relevantPhases: ['menstruation'], relevantEnergy: ['low'], avoidWhen: ['lowEnergy'] }),
        tip('bloat-no', { relevantPhases: ['menstruation'], avoidWhen: ['bloating'] }),
        tip('heavy-no', { relevantPhases: ['menstruation'], avoidWhen: ['heavyFlow'] }),
        tip('gone', { relevantPhases: ['menstruation'], relevantSymptoms: ['cramps'] }),
        tip('safe'),
      ],
      ['gone'],
    );
    const got = pickTip(c, 'comfort', ctx({ phase: 'menstruation', energy: 'low', physical: ['bloating', 'cramps'], heavyFlow: true }), []);
    expect(got?.tip.id).toBe('safe');
    expect(pickTip(db([tip('only', { avoidWhen: ['lowEnergy'] })]), 'comfort', ctx({ energy: 'low' }), [])).toBeNull();
  });

  it('keeps tips fresh within a chat, then rotates from the one shown longest ago', () => {
    const c = db([tip('a', { relevantSymptoms: ['cramps'] }), tip('b'), tip('c')]);
    const k = ctx({ physical: ['cramps'], loggedWhen: 'today' });
    const shown: string[] = [];
    for (let i = 0; i < 3; i++) shown.push(pickTip(c, 'comfort', k, shown)!.tip.id);
    expect(shown[0]).toBe('a'); // the match first
    expect(new Set(shown).size).toBe(3); // no repeats until the category runs out
    expect(pickTip(c, 'comfort', k, shown)?.tip.id).toBe(shown[0]); // then round again, oldest first
    expect(pickTip(c, 'comfort', k, [...shown, shown[0]!])?.tip.id).toBe(shown[1]);
  });

  it('is deterministic: same inputs, same tip; the tie-break changes with the date', () => {
    const c = db(Array.from({ length: 8 }, (_, i) => tip(`t${i}`)));
    const once = pickTip(c, 'comfort', ctx(), [])?.tip.id;
    for (let i = 0; i < 5; i++) expect(pickTip(c, 'comfort', ctx(), [])?.tip.id).toBe(once);
    const days = new Set(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((d) => pickTip(c, 'comfort', ctx({ today: d }), [])?.tip.id));
    expect(days.size).toBeGreaterThan(1);
    expect(stableHash('abc')).toBe(stableHash('abc'));
  });

  it('only picks from the asked category', () => {
    const c = db([tip('calm-one', { category: 'calm', relevantSymptoms: ['cramps'] }), tip('comfort-one')]);
    expect(pickTip(c, 'comfort', ctx({ physical: ['cramps'] }), [])?.tip.id).toBe('comfort-one');
  });
});

describe('care notes', () => {
  it('symptom cards show only when that symptom or mood was logged; general ones always', () => {
    const pain = tip('p', { careNote: 'periodPain' });
    expect(careNoteFor(pain, ctx())).toBeUndefined();
    expect(careNoteFor(pain, ctx({ physical: ['cramps'] }))).toBe('periodPain');
    expect(careNoteFor(pain, ctx({ physical: ['pain'] }))).toBe('periodPain');
    expect(careNoteFor(tip('h', { careNote: 'heavyBleeding' }), ctx({ heavyFlow: true }))).toBe('heavyBleeding');
    expect(careNoteFor(tip('h', { careNote: 'heavyBleeding' }), ctx())).toBeUndefined();
    expect(careNoteFor(tip('d', { careNote: 'headache' }), ctx({ physical: ['headache'] }))).toBe('headache');
    expect(careNoteFor(tip('m', { careNote: 'lowMood' }), ctx({ moods: ['sad'] }))).toBe('lowMood');
    expect(careNoteFor(tip('m', { careNote: 'lowMood' }), ctx({ moods: ['happy'] }))).toBeUndefined();
    expect(careNoteFor(tip('e', { careNote: 'exercise' }), ctx())).toBe('exercise');
    expect(careNoteFor(tip('n', { careNote: 'newSymptoms' }), ctx())).toBe('newSymptoms');
    expect(careNoteFor(tip('x'), ctx({ physical: ['cramps'] }))).toBeUndefined();
  });

  it('pickTip attaches the card for the context', () => {
    const c = db([tip('heat', { relevantSymptoms: ['cramps'], careNote: 'periodPain' })]);
    expect(pickTip(c, 'comfort', ctx({ physical: ['cramps'] }), [])?.careNote).toBe('periodPain');
    expect(pickTip(c, 'comfort', ctx(), [])?.careNote).toBeUndefined();
  });
});

describe('with the real content', () => {
  it('the examples from the brief', () => {
    const pick = (category: Parameters<typeof pickTip>[1], k: Partial<WellnessContext>) =>
      pickTip(realContent, category, ctx({ loggedWhen: 'today', ...k }), [])!;
    // Cramps + Comfort: heat, rest, gentle movement.
    expect(['comfort-heat', 'comfort-warm-bath', 'comfort-rest-position']).toContain(pick('comfort', { physical: ['cramps'] }).tip.id);
    // Bloating + Food: digestive comfort.
    expect(pick('food', { physical: ['bloating'] }).tip.id).toBe('food-bloating-gentle');
    // Low energy + Move: gentle, never a hard workout.
    const tired = pick('move', { energy: 'low' }).tip;
    expect(tired.difficulty).toBe('gentle');
    // Anxious + Calm: breathing or grounding.
    expect(pick('calm', { moods: ['anxious'] }).tip.relevantMoods).toContain('anxious');
    // Headache + Comfort: self-care, then when to get it checked.
    const head = pick('comfort', { physical: ['headache'] });
    expect(head.tip.id).toBe('comfort-headache-pause');
    expect(head.careNote).toBe('headache');
  });

  it('low energy never gets a moderate workout, in any order of taps', () => {
    const k = ctx({ energy: 'low', loggedWhen: 'today' });
    const shown: string[] = [];
    for (let i = 0; i < 20; i++) {
      const got = pickTip(realContent, 'move', k, shown)!;
      expect(got.tip.avoidWhen ?? []).not.toContain('lowEnergy');
      shown.push(got.tip.id);
    }
  });

  it('every category always has something to say, whatever was logged', () => {
    const worst = ctx({ physical: ['cramps', 'pain', 'bloating', 'headache', 'breastTenderness', 'acne'], energy: 'low', heavyFlow: true, moods: ['sad', 'anxious'] });
    for (const c of TIP_CATEGORIES) expect(pickTip(realContent, c, worst, []), c).not.toBeNull();
  });

  it('isAllowed is the same filter the picker uses', () => {
    const retired = new Set<string>();
    expect(isAllowed(realContent.tips.find((t) => t.id === 'move-brisk-walk')!, ctx({ energy: 'low' }), retired)).toBe(false);
  });
});

describe('buildWellnessContext', () => {
  const log = (date: string, patch: Partial<DailyLog>): DailyLog => ({ date, updatedAt: 0, rev: 1, ...patch });

  it("uses today's log when it has something logged", () => {
    const k = buildWellnessContext(
      [log(TODAY, { physical: ['cramps'], mood: ['calm'], energy: 'low', flow: 'heavy', sleepHours: 6 }), log('2026-12-13', { physical: ['headache'] })],
      TODAY,
      { phase: 'menstruation', stale: false },
    );
    expect(k).toEqual({
      today: TODAY,
      phase: 'menstruation',
      physical: ['cramps'],
      moods: ['calm'],
      energy: 'low',
      heavyFlow: true,
      sleepHours: 6,
      loggedWhen: 'today',
    });
  });

  it('falls back to the two days before, merged, with the latest energy', () => {
    const k = buildWellnessContext(
      [
        log(TODAY, { notes: 'only a note' }),
        log('2026-12-13', { physical: ['bloating'], energy: 'normal' }),
        log('2026-12-12', { physical: ['bloating', 'acne'], mood: ['sad'], energy: 'low' }),
        log('2026-12-11', { physical: ['headache'] }), // too old
      ],
      TODAY,
    );
    expect(k.physical).toEqual(['bloating', 'acne']);
    expect(k.moods).toEqual(['sad']);
    expect(k.energy).toBe('normal');
    expect(k.loggedWhen).toBe('recent');
  });

  it('nothing logged and no cycle data: an empty context', () => {
    const k = buildWellnessContext([], TODAY, null);
    expect(k).toMatchObject({ physical: [], moods: [], heavyFlow: false, loggedWhen: 'none' });
    expect(k.phase).toBeUndefined();
    expect(k.energy).toBeUndefined();
  });

  it('ignores a stale cycle and custom symptoms', () => {
    const k = buildWellnessContext([log(TODAY, { customSymptoms: ['cramps'] })], TODAY, { phase: 'luteal', stale: true });
    expect(k.phase).toBeUndefined();
    expect(k.physical).toEqual([]);
  });
});
