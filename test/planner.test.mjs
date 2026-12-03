import assert from 'node:assert/strict';
import test from 'node:test';
import { bossDirectory } from '../encounters.js';
import { buildLoadout, inventoryPlan, loggedGear, parseTempleLog, percentageChange, skillProgress, xpAtLevel } from '../loadouts.js';

test('directory includes all current raids, room switches and newly tracked boss ids',()=>{
  const entries=bossDirectory({unknown_boss:12});
  assert.ok(entries.length>=65);
  for(const [id,count] of [['chambers_of_xeric',13],['theatre_of_blood',6],['tombs_of_amascut',5],['the_fractured_archive',8]]) {
    assert.equal(entries.find(entry=>entry.id===id).rooms.length,count);
  }
  assert.equal(entries.find(entry=>entry.id==='unknown_boss').style,'any');
});

const account={rsn:'TestIron',levels:{Attack:55,Strength:55,Magic:60,Ranged:60,Defence:40},owned:['Rune mace','Rune defender','Shortbow'],supplies:{Sharks:0,Karambwans:20}};

test('TempleOSRS unlocks stay separate from held items until confirmed',()=>{
  const payload={data:{player:'TestIron',items:[{id:1,name:'Bone mace',count:1},{id:2,name:'Toxic blowpipe',count:0},{id:3,name:'Abyssal whip',count:1}]}};
  const state={...account,collectionLog:parseTempleLog(payload,account.rsn)};
  assert.deepEqual(loggedGear(state),['Abyssal whip','Bone mace']);
  assert.equal(buildLoadout(state,'scurrius','crush')[0].item.name,'Rune mace');
  assert.deepEqual(buildLoadout(state,'scurrius','crush',true)[0].item,{name:'Bone mace',confirmed:false});
  assert.equal(buildLoadout(state,'obor','slash',true)[0].item,null);
  assert.throws(()=>parseTempleLog(payload,'Different player'),/different account/i);
});

test('loadouts retain one-handed offhands and exclude them for two-handed weapons',()=>{
  const state={...account,levels:{...account.levels,Ranged:99,Agility:80,Defence:80},owned:[...account.owned,'Corrupted Bowfa','Crystal body','Book of law']};
  assert.equal(buildLoadout(state,'scurrius','crush').find(result=>result.slot==='Offhand').item.name,'Rune defender');
  const ranged=buildLoadout(state,'tzkal_zuk','ranged');
  assert.equal(ranged[0].item.name,'Corrupted Bowfa');
  assert.equal(ranged.find(result=>result.slot==='Body').item.name,'Crystal body');
  assert.equal(ranged.some(result=>result.slot==='Offhand'),false);
});

test('inventory combines room tools, style consumables, and tracked supplies including zero',()=>{
  const bag=inventoryPlan(account,'chambers_of_xeric',['fire','pickaxe'],['Ice Demon','Guardians']);
  assert.match(bag.rows[0].detail,/Sharks × 0/);
  assert.ok(bag.prep.some(item=>item.includes('Standard spellbook')));
  assert.ok(bag.prep.some(item=>item.includes('Pickaxe for Guardians')));
});

test('percentages distinguish target XP progress from a relative DPS change',()=>{
  const target=xpAtLevel(92), current=xpAtLevel(88);
  assert.equal(skillProgress(88,0,92).remaining,target-current);
  assert.equal(skillProgress(99,0,92).percent,100);
  assert.equal(percentageChange(4,5),25);
  assert.equal(percentageChange(4,3),-25);
  assert.equal(percentageChange(0,5),null);
});
