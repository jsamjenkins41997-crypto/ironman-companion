import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { parseGearEntry } from '../loadouts.js';

test('quick add resolves common aliases, deduplicates ownership and keeps custom items',()=>{
  const result=parseGearEntry("whip, abyssal WHIP\n- keris sun\n• Jewel of the Sun; Custom blade\tcustom BLADE",['Abyssal whip']);
  assert.deepEqual(result.added,['Keris partisan of the sun','Jewel of the Sun','Custom blade']);
  assert.deepEqual(result.custom,['Custom blade']);
  assert.deepEqual(parseGearEntry('Keris\nKeris partisan',[]).added,['Keris','Keris partisan']);
});

test('background refresh preserves focused gear input and does not duplicate history',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const source=html.slice(html.indexOf('let refreshing=null;'),html.indexOf('async function getClient()'));
  const profile={rsn:'TestIron', levels:{Attack:70},xp:{},kc:{},history:[],sync:{}};
  let saved=0;
  let painted=0;
  const snapshot={createdAt:'2026-12-03T15:00:00Z',data:{skills:{attack:{level:71,experience:850000}},bosses:{scurrius:{kills:4}}}};
  const context=vm.createContext({
    s:profile, tab:'Dashboard', document:{activeElement:{matches:()=>true}},
    fetch:async()=>({ok:true,json:async()=>({latestSnapshot:snapshot})}),
    save:()=>saved++,render:()=>painted++,say(){}
  });
  vm.runInContext(source,context);
  await context.wom(true);
  await context.wom(true);
  assert.equal(profile.levels.Attack,71);
  assert.equal(profile.history.length,1);
  assert.equal(saved,1);
  assert.equal(painted,0);
});
