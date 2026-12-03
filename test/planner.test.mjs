import assert from 'node:assert/strict';
import test from 'node:test';
import { bossDirectory, learningDifficulty } from '../encounters.js';
import { applyConfirmedAccountGear, buildLoadout, inventoryPlan, kerisPlan, loggedGear, matchupEffects, inventorySlots, tripInventory, parseTempleLog, percentageChange, skillProgress, weaponSuggestions, xpAtLevel } from '../loadouts.js';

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

test('Keris variants use confirmed jewels, meet Attack requirements and stay in their encounters',()=>{
  const state={...account,levels:{Attack:85},owned:['Keris partisan','Breach of the Scarab','Jewel of the Sun','Eye of the Corruptor','Jewel of Amascut']};
  assert.equal(kerisPlan(state,'tombs_of_amascut',['Kephri']).recommended,'breach');
  const raid=kerisPlan(state,'tombs_of_amascut_expert',['Kephri','Wardens']);
  assert.equal(raid.recommended,'sun');
  assert.equal(raid.options.find(item=>item.key==='amascut').needsSocket,true);
  assert.deepEqual(kerisPlan(state,'kalphite_queen').options.map(item=>item.key),['breach','partisan']);
  assert.equal(kerisPlan(state,'vorkath'),null);
  assert.deepEqual(kerisPlan({...state,levels:{Attack:65}},'tombs_of_amascut').options.map(item=>item.key),['partisan']);
  assert.equal(kerisPlan({...state,owned:['Jewel of the Sun'],collectionLog:{rsn:state.rsn,unlocked:['Keris partisan']}},'tombs_of_amascut'),null);
  const fitted=kerisPlan({...state,owned:['Keris partisan of the sun']},'tombs_of_amascut');
  assert.equal(fitted.options[0].needsSocket,false);
});

test('TheHardDong confirmed inventory update runs once and leaves other accounts alone',()=>{
  const state={rsn:'TheHardDong',owned:['Abyssal whip','Breach of the Scarab']};
  assert.equal(applyConfirmedAccountGear(state),true);
  assert.equal(state.owned.length,6);
  state.owned=state.owned.filter(name=>name!=='Keris partisan');
  assert.equal(applyConfirmedAccountGear(state),false);
  assert.equal(state.owned.includes('Keris partisan'),false);
  assert.equal(applyConfirmedAccountGear({rsn:'Other',owned:[]}),false);
});

test('matchup effects apply only in context and account for fitted armour',()=>{
  const bone=[{slot:'Weapon',item:{name:'Bone mace',confirmed:true}}];
  assert.match(matchupEffects('scurrius',bone)[0],/adds 10/);
  assert.deepEqual(matchupEffects('obor',bone),[]);
  const bow=[{slot:'Weapon',item:{name:'Corrupted Bowfa'}},{slot:'Body',item:{name:'Crystal body'}},{slot:'Legs',item:{name:'Crystal legs'}}];
  assert.match(matchupEffects('tzkal_zuk',bow)[0],/\+25% accuracy and \+12\.5% damage/);
  const breach={key:'breach'};
  assert.equal(matchupEffects('tombs_of_amascut',[],breach,['Kephri']).length,2);
  assert.deepEqual(matchupEffects('tombs_of_amascut',[],breach,['Wardens']),[]);
  assert.match(matchupEffects('tombs_of_amascut',[],{key:'amascut'},['Kephri'])[0],/reduced/);
});

test('trip preview excludes worn gear, counts nonstackable supplies, and flags overflow',()=>{
  const main=[{slot:'Weapon',item:{name:'Rune mace',confirmed:true}},{slot:'Cape',item:{name:'Fire cape',confirmed:true}}];
  const range=[{slot:'Weapon',item:{name:'Shortbow',confirmed:true}},{slot:'Cape',item:{name:'Fire cape',confirmed:true}}];
  const bag=tripInventory(account,{
    styles:['crush','ranged'],loadouts:{crush:main,ranged:range},primary:'crush',
    encounter:{id:'scurrius',kind:'Boss'},kerisItem:{name:'Keris partisan'}
  });
  assert.equal(bag.some(item=>item.name==='Fire cape'),false);
  assert.ok(bag.some(item=>item.name==='Shortbow'&&item.kind==='Switch'));
  assert.equal(bag.find(item=>item.name==='Karambwans').quantity,8);
  assert.ok(bag.some(item=>item.name==='Keris partisan'));
  const full=inventorySlots(bag,{Karambwans:28});
  assert.equal(full.slots.length,28);
  assert.ok(full.extra>0);
  const cleared=inventorySlots(bag,{Karambwans:0});
  assert.ok(cleared.slots.every(item=>item.name!=='Karambwans'));
});

test('Keris can fill an empty stab slot and is not packed again if equipped',()=>{
  const state={...account,levels:{Attack:85},owned:['Keris partisan','Jewel of the Sun']};
  const encounter={id:'tombs_of_amascut',kind:'Raid'};
  const plan=kerisPlan(state,encounter.id,['Wardens']);
  const kerisItem=plan.options.find(item=>item.key===plan.recommended);
  const stab=buildLoadout(state,encounter.id,'stab',false,kerisItem);
  assert.equal(stab[0].item.name,'Keris partisan of the sun');
  const bag=tripInventory(state,{styles:['stab'],loadouts:{stab},primary:'stab',kerisItem,encounter});
  assert.equal(bag.some(item=>item.name===kerisItem.name),false);
});

test('new-player difficulty follows encounter mechanics and ToA raid level rather than equipment',()=>{
  assert.equal(learningDifficulty({id:'scurrius'}).label,'Approachable');
  assert.equal(learningDifficulty({id:'tzkal_zuk'}).label,'Difficult');
  assert.equal(learningDifficulty({id:'tombs_of_amascut'},50).label,'Approachable');
  assert.equal(learningDifficulty({id:'tombs_of_amascut'},300).label,'Difficult');
});

test('weapon advice keeps basic owned gear usable and offers a budget option without claiming ownership',()=>{
  const basic={...account,levels:{Attack:45},owned:['Rune mace','Adamant mace']};
  const selected=buildLoadout(basic,'scurrius','crush')[0].item;
  assert.deepEqual(selected,{name:'Rune mace',confirmed:true});
  const suggestions=weaponSuggestions(basic,'scurrius','crush',selected);
  assert.equal(suggestions.reference,'Bone mace');
  assert.deepEqual(suggestions.alternatives,['Adamant mace']);
  assert.equal(suggestions.budget.name,'Steel mace');
  const empty={...basic,owned:[]};
  assert.equal(buildLoadout(empty,'scurrius','crush')[0].item,null);
  assert.deepEqual(weaponSuggestions(empty,'scurrius','crush').budget,{name:'Rune mace',level:40,skill:'Attack'});
});
