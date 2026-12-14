import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { createBackup, parseBackup } from './backup';
import { PetalliDB } from './db';
import { createRepositories } from './repositories';

let n = 0;
const names: string[] = [];
const fresh = () => {
  const name = `saved-tips-test-${++n}`;
  names.push(name);
  return name;
};
afterEach(async () => {
  for (const name of names.splice(0)) await Dexie.delete(name);
});

describe('Dexie v2 → v3 migration', () => {
  it('adds the savedTips table and keeps every existing record', async () => {
    const name = fresh();
    // A database exactly as 0.3.4 left it (schema v2), with real-looking data.
    const old = new Dexie(name);
    old.version(1).stores({
      dailyLogs: 'date, updatedAt',
      cycleEvents: 'id, date, type',
      customSymptoms: 'id, category',
      prefs: 'id',
      modelSnapshots: 'id',
    });
    old.version(2).stores({ logMeta: 'date', pending: 'key', syncRecords: 'key', syncState: 'id' });
    await old.open();
    const logs = [
      { date: '2026-11-20', flow: 'heavy', physical: ['cramps'], mood: ['sad'], notes: 'ouch', updatedAt: 1, rev: 3 },
      { date: '2026-11-21', flow: 'medium', energy: 'low', customSymptoms: ['c1'], updatedAt: 2, rev: 1 },
    ];
    const events = [{ id: 'e1', type: 'period_start', date: '2026-11-20', source: 'user', updatedAt: 1, rev: 1 }];
    const customs = [{ id: 'c1', label: 'Back ache', category: 'physical', createdAt: 1, updatedAt: 1 }];
    const prefs = { id: 'prefs', onboarded: true, locale: 'es', mascot: { kind: 'koala', name: 'Mochi' }, updatedAt: 5 };
    await old.table('dailyLogs').bulkPut(logs);
    await old.table('cycleEvents').bulkPut(events);
    await old.table('customSymptoms').bulkPut(customs);
    await old.table('prefs').put(prefs);
    await old.table('logMeta').put({ date: '2026-11-20', fieldTimes: { flow: 1 } });
    await old.table('pending').put({ key: 'daily_log:2026-11-21', kind: 'daily_log', localId: '2026-11-21', changedAt: 2, stamp: 's' });
    await old.table('syncState').put({ id: 'sync', deviceId: 'd', cursor: 7, initialDone: true });
    old.close();

    const db = new PetalliDB(name);
    await db.open();
    expect(db.verno).toBe(3);
    expect(await db.dailyLogs.toArray()).toEqual(logs);
    expect(await db.cycleEvents.toArray()).toEqual(events);
    expect(await db.customSymptoms.toArray()).toEqual(customs);
    expect(await db.prefs.get('prefs')).toEqual(prefs);
    expect(await db.logMeta.count()).toBe(1);
    expect(await db.pending.count()).toBe(1);
    expect((await db.syncState.get('sync'))?.cursor).toBe(7);
    expect(await db.savedTips.count()).toBe(0);
    await createRepositories(db).saveTip('calm-slow-breathing');
    expect(await db.savedTips.count()).toBe(1);
    db.close();
  });
});

describe('saved tips repository', () => {
  it('saves, lists newest first, unsaves with a tombstone, and undo saves again', async () => {
    const db = new PetalliDB(fresh());
    const repo = createRepositories(db);
    await repo.saveTip('a', 1000);
    await repo.saveTip('b', 2000);
    expect((await repo.listSavedTips()).map((t) => t.tipId)).toEqual(['b', 'a']);
    // Saving again keeps the first save time.
    await repo.saveTip('a', 3000);
    expect((await db.savedTips.get('a'))?.savedAt).toBe(1000);
    expect((await db.pending.get('saved_tip:a'))?.deletedAt).toBeUndefined();

    const removed = await repo.unsaveTip('a');
    expect(removed?.tipId).toBe('a');
    expect(await db.savedTips.get('a')).toBeUndefined();
    expect((await db.pending.get('saved_tip:a'))?.deletedAt).toBeGreaterThan(0);
    expect(await repo.unsaveTip('a')).toBeUndefined(); // nothing to remove

    await repo.saveTip(removed!.tipId, removed!.savedAt); // undo
    expect((await repo.listSavedTips()).map((t) => t.tipId)).toEqual(['b', 'a']);
    expect((await db.savedTips.get('a'))?.savedAt).toBe(1000);
    db.close();
  });

  it('delete everything clears saved tips too', async () => {
    const db = new PetalliDB(fresh());
    const repo = createRepositories(db);
    await repo.saveTip('a');
    await repo.deleteEverything();
    expect(await db.savedTips.count()).toBe(0);
    db.close();
  });
});

describe('backups with saved tips', () => {
  it('exports and restores saved tips', async () => {
    const a = new PetalliDB(fresh());
    const repoA = createRepositories(a);
    await repoA.savePrefs({ onboarded: true });
    await repoA.saveTip('food-hydration', 1234);
    const backup = parseBackup(JSON.stringify(await repoA.exportBackup()));
    expect(backup.savedTips).toEqual([expect.objectContaining({ tipId: 'food-hydration', savedAt: 1234 })]);

    const b = new PetalliDB(fresh());
    const repoB = createRepositories(b);
    await repoB.saveTip('calm-box-breathing');
    await repoB.restoreBackup(backup);
    expect((await repoB.listSavedTips()).map((t) => t.tipId)).toEqual(['food-hydration']);
    // The dropped one is deleted in the cloud too.
    expect((await b.pending.get('saved_tip:calm-box-breathing'))?.deletedAt).toBeGreaterThan(0);
    a.close();
    b.close();
  });

  it('still imports a 0.3 backup without saved tips', async () => {
    const old = createBackup({ dailyLogs: [], cycleEvents: [], customSymptoms: [], prefs: null });
    expect('savedTips' in old).toBe(false);
    const parsed = parseBackup(JSON.stringify(old));
    const db = new PetalliDB(fresh());
    await createRepositories(db).restoreBackup(parsed);
    expect(await db.savedTips.count()).toBe(0);
    db.close();
  });

  it('rejects malformed saved tips', () => {
    const bad = { ...createBackup({ dailyLogs: [], cycleEvents: [], customSymptoms: [], prefs: null }), savedTips: [{ tipId: 5 }] };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow();
  });
});
