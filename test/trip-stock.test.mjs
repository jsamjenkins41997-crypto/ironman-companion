import assert from 'node:assert/strict';
import test from 'node:test';
import { inventoryPlan, inventorySlots, tripInventory } from '../loadouts.js';
import { raidSupplyPlan, runePlans, tripStock } from '../trip-stock.js';

const bank=stock=>({items:Object.entries(stock).map(([name,quantity],i)=>({id:i+1,name,quantity}))});
const weapon=name=>[{slot:'Weapon',item:{name,confirmed:true}}];

test('packing uses actual bank food and dose counts ahead of manual totals',()=>{
  const state={owned:[],bank:bank({Monkfish:2,'Dark crab':3,'Super restore(2)':2,'Prayer potion(3)':3}),
    supplies:{Sharks:3000,'Super restore(4)':600}};
  assert.equal(tripStock(state)('Sharks'),0);
  assert.equal(tripStock({...state,bank:undefined})('Shark'),3000);
  const options={styles:['ranged'],primary:'ranged',loadouts:{ranged:weapon('Corrupted Bowfa')},encounter:{id:'tztok_jad'}};
  const items=tripInventory(state,options);
  assert.equal(items.find(item=>item.name==='Monkfish')?.quantity,2);
  assert.equal(items.find(item=>item.name==='Dark crab')?.quantity,3);
  assert.equal(items.find(item=>item.name==='Prayer potion(3)')?.quantity,3);
  assert.equal(items.find(item=>item.name==='Super restore(2)')?.quantity,1);
  assert.ok(!items.some(item=>/shark|restore\(4\)/i.test(item.name)));
  assert.match(inventoryPlan(state,'tztok_jad',['ranged']).rows[0].detail,/Monkfish × 2/);
});

test('Doom puts banked demonbane and Death Charge runes in a divine pouch',()=>{
  const state={levels:{Magic:94},owned:[],bank:bank({'Divine rune pouch':1,'Fire rune':700,
    'Aether rune':50,'Death rune':100,'Blood rune':100})};
  const options={styles:['ranged','magic'],primary:'ranged',encounter:{id:'doom_of_mokhaiotl'},
    loadouts:{ranged:weapon('Scorching bow'),magic:weapon('Purging staff')}};
  const plan=runePlans(state,options);
  assert.equal(plan.pouch,'Divine rune pouch');
  assert.deepEqual(plan.inside.map(({name,count})=>[name,count]),[
    ['Fire rune',100],['Aether rune',28],['Blood rune',8],['Death rune',8]
  ]);
  assert.equal(plan.outside.length,0);
  assert.match(plan.notes.join(' '),/Superior Demonbane/);
  const trip=tripInventory(state,{...options,runes:plan});
  assert.match(trip.find(item=>item.name==='Divine rune pouch')?.detail,/Aether/);
  assert.equal(inventorySlots(trip,{'Divine rune pouch':9}).slots.filter(item=>item.name==='Divine rune pouch').length,1);
});

test('runes beyond pouch capacity occupy separate slots and charged weapons avoid loose cast runes',()=>{
  const state={levels:{Magic:95},owned:['Rune pouch'],bank:bank({'Air rune':1000,'Earth rune':100,
    'Chaos rune':100,'Wrath rune':100})};
  const options={styles:['fire'],primary:'fire',encounter:{id:'vorkath'},loadouts:{fire:weapon('Staff of fire')}};
  const plan=runePlans(state,options);
  assert.equal(plan.inside.length,3);
  assert.equal(plan.outside.length,1);
  const loose=tripInventory(state,{...options,runes:plan}).find(item=>item.kind==='Rune stack');
  assert.equal(loose.quantity,1);
  const charged=runePlans(state,{styles:['magic'],loadouts:{magic:weapon('Trident of the seas')},encounter:{id:'zulrah'}});
  assert.deepEqual(charged.inside,[]);
  assert.deepEqual(charged.outside,[]);
  assert.match(charged.notes[0],/Check charges.*Trident/);
});

test('Olm packs raid potions and switches while CoX entry uses bank supplies',()=>{
  const state={levels:{Magic:80},owned:['Rune pouch'],bank:bank({Shark:50,'Super restore(4)':12,
    'Ranging potion(4)':2,'Super strength(4)':2,'Stamina potion(4)':2})};
  const encounter={id:'chambers_of_xeric',kind:'Raid'};
  const options={styles:['slash','magic','ranged'],primary:'slash',encounter,
    loadouts:{slash:weapon('Abyssal whip'),magic:weapon('Trident of the seas'),ranged:weapon('Corrupted Bowfa')}};
  assert.equal(raidSupplyPlan(encounter.id,['Great Olm']).defaultStage,'olm');
  assert.equal(raidSupplyPlan(encounter.id,['Tekton']).defaultStage,'entry');
  const prep=tripInventory(state,{...options,stage:'entry'});
  assert.ok(prep.some(item=>item.name==='Shark'));
  const olm=tripInventory(state,{...options,stage:'olm'});
  assert.deepEqual(olm.filter(item=>item.kind==='Raid supply').map(item=>item.name),[
    'Overload (+)','Prayer enhance (+)','Revitalisation (+)','Xeric’s aid (+)'
  ]);
  assert.ok(olm.some(item=>item.name==='Stamina potion(4)'));
  assert.ok(olm.some(item=>item.name==='Trident of the seas'));
  assert.ok(!olm.some(item=>/shark|super strength|ranging potion|super restore/i.test(item.name)));
  const extraSwitches=Array.from({length:20},(_,i)=>({slot:'Body',item:{name:'Switch '+i,confirmed:true}}));
  const tighter=tripInventory(state,{...options,stage:'olm',loadouts:{
    ...options.loadouts,magic:[...options.loadouts.magic,...extraSwitches]
  }});
  assert.ok(inventorySlots(tighter).total<=28);
  assert.ok(tighter.some(item=>item.name==='Overload (+)'));
  const toa=tripInventory(state,{...options,stage:'spirit',encounter:{id:'tombs_of_amascut',kind:'Raid'}});
  assert.equal(toa.find(item=>item.name==='Supplies bag')?.quantity,1);
});
