import assert from 'node:assert/strict';
import test from 'node:test';
import { cloudInventoryChanges, mergeCloudProgress } from '../progress.js';

const local = {
  rsn:'TheHardDong', levels:{Mining:90}, xp:{Mining:100,Attack:40}, kc:{zulrah:50},
  owned:['Local bow'], supplies:{Sharks:0,Brews:20}, history:[], sync:{wom:'2026-12-03T15:00:00Z'}
};
const cloud = {
  levels:{Mining:89,Attack:80}, objectives:{xp:{Mining:90,Attack:45}},
  boss_kc:{zulrah:49,hydra:4}, equipment:{owned:['Cloud bow']}, supplies:{Sharks:10},
  sync_metadata:{wom:'2026-12-03T14:00:00Z'}
};

test('load preserves newer XP, KC and levels, and keeps inventory by default', () => {
  const merged = mergeCloudProgress({levels:{Mining:88}}, local, cloud, false);
  assert.deepEqual(merged.levels, {Mining:90,Attack:80});
  assert.deepEqual(merged.xp, {Mining:100,Attack:45});
  assert.deepEqual(merged.kc, {zulrah:50,hydra:4});
  assert.deepEqual(merged.owned, local.owned);
  assert.deepEqual(merged.supplies, {Sharks:0,Brews:20});
  assert.equal(merged.sync.wom, local.sync.wom);
});

test('review describes inventory differences and applies them only when chosen', () => {
  assert.deepEqual(cloudInventoryChanges(local, cloud), [
    'Cloud adds Cloud bow', 'Cloud removes Local bow', 'Sharks · This device: 0 · Cloud: 10'
  ]);
  const merged = mergeCloudProgress({levels:{}}, local, cloud, true);
  assert.deepEqual(merged.owned, ['Cloud bow']);
  assert.deepEqual(merged.supplies, {Sharks:10,Brews:20});
});

test('older snapshots with omitted inventory and counters preserve existing local progress', () => {
  assert.deepEqual(cloudInventoryChanges(local, {}), []);
  const merged = mergeCloudProgress({levels:{}}, local, {}, true);
  for (const key of ['owned','supplies','levels','xp','kc']) assert.deepEqual(merged[key], local[key]);
});
