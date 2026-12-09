import assert from 'node:assert/strict';
import test from 'node:test';
import { equipmentIndex, setupMaxHit } from '../combat-preview.js';
import { bossDirectory, extraStyles } from '../encounters.js';
import { buildLoadout, gearCatalog, gearKey, inventorySlots, tripInventory } from '../loadouts.js';
import { encounterPhaseStyle, raidPhaseAdvice } from '../target-matchups.js';
import { raidSupplyPlan } from '../trip-stock.js';

const levels={Attack:99,Strength:99,Defence:99,Magic:99,Ranged:99,Agility:99,Prayer:99,Mining:99,Slayer:99,Hitpoints:99};
const bank={items:[...gearCatalog,'Shark','Rune pouch','Fire rune','Death rune','Blood rune','Air rune','Soul rune','Super restore(4)']
  .map((name,i)=>({name,id:i+1,quantity:100}))};
const account={rsn:'Audit fixture',owned:[],levels,bank};

test('every external-gear boss and raid room builds both modes from bank-only ownership',()=>{
  const names=new Set(bank.items.map(item=>gearKey(item.name)));
  let plans=0;
  for(const encounter of bossDirectory()){
    if(encounter.style==='inside')continue;
    const targets=encounter.rooms??[{name:encounter.name,
      styles:[encounter.style==='any'?'crush':encounter.style,...(extraStyles[encounter.id]??[])]}];
    for(const room of targets){
      const styles=[...new Set(room.styles)];
      if(!styles.length)continue;
      for(const budget of [false,true]){
        const context=encounter.name+' / '+room.name+' / '+(budget?'budget':'best');
        const loadouts=Object.fromEntries(styles.map(style=>[style,buildLoadout(account,encounter.id,style,false,null,budget)]));
        for(const [style,loadout] of Object.entries(loadouts)){
          assert.ok(loadout[0].item,context+' / '+style);
          assert.equal(new Set(loadout.map(x=>x.slot)).size,loadout.length,context);
          for(const {item} of loadout)assert.ok(item.confirmed&&names.has(gearKey(item.name)),context+' / '+item.name);
        }
        const stage=raidSupplyPlan(encounter.id,[room.name])?.defaultStage;
        const supplies=tripInventory(account,{styles,loadouts,primary:styles[0],encounter,budget,stage});
        const slots=inventorySlots(supplies);
        assert.ok(slots.slots.length<=28,context);
        assert.equal(slots.total,slots.slots.length+slots.extra,context);
        plans++;
      }
    }
  }
  assert.ok(plans>=160,plans+' loadout-mode combinations');
});

test('max hit estimates use exact stats, ammo and level without assuming boosts',()=>{
  const weapons=[
    {name:'Abyssal whip',bonuses:{str:82}},
    {name:'Corrupted Bowfa',bonuses:{ranged_str:106}},
    {name:'Crystal helm',bonuses:{}},
    {name:'Crystal body',bonuses:{}},
    {name:'Crystal legs',bonuses:{}},
    {name:'Trident of the seas',bonuses:{magic_str:0}},
    {name:'Mystic air staff',bonuses:{}},
    {name:'Rune crossbow',bonuses:{}},
    {name:'Rune bolts',bonuses:{ranged_str:115}},
    {name:'Toxic blowpipe',bonuses:{ranged_str:20}},
    {name:'Amethyst dart',bonuses:{ranged_str:28}},
    {name:'Eye of Ayak',bonuses:{}},{name:'Warped sceptre',bonuses:{}}
  ];
  const lookup=equipmentIndex(weapons,gearKey);
  const load=(...pairs)=>pairs.map(([slot,name])=>({slot,item:{name}}));
  const hit=(style,loadout,extra={})=>setupMaxHit({levels,style,loadout,lookup,...extra});
  assert.equal(hit('slash',load(['Weapon','Abyssal whip'])).hit,24);
  assert.equal(hit('ranged',load(['Weapon','Corrupted Bowfa'],['Head','Crystal helm'],['Body','Crystal body'],['Legs','Crystal legs'])).hit,32);
  assert.equal(hit('magic',load(['Weapon','Trident of the seas'])).hit,28);
  assert.equal(hit('air',load(['Weapon','Mystic air staff']),{spells:[{style:'air',name:'Wind Surge'}],
    targets:[{weakness:{element:'air',severity:50}}]}).hit,36);
  assert.match(hit('heavy',load(['Weapon','Rune crossbow'])).reason,/ammo/);
  assert.equal(hit('heavy',load(['Weapon','Rune crossbow'],['Ammo','Rune bolts'])).hit,30);
  assert.match(hit('light',load(['Weapon','Toxic blowpipe'])).reason,/loaded darts/);
  assert.equal(hit('light',load(['Weapon','Toxic blowpipe']),{plannedDart:'Amethyst dart'}).hit,19);
  assert.equal(hit('stab',load(['Weapon','Dragon sword'])).hit,21);
  assert.equal(hit('magic',load(['Weapon','Eye of Ayak'])).hit,27);
  assert.equal(hit('magic',load(['Weapon','Warped sceptre'])).hit,24);
  assert.match(hit('slash',load(['Weapon','Abyssal whip'],['Ring','Unknown item'])).reason,/Unknown item/);
});

test('phase rules preserve Zulrah and Kalphite Queen switch roles',()=>{
  const available=new Set(['magic','ranged','crush']);
  assert.equal(encounterPhaseStyle('zulrah',{version:'Tanzanite'},'magic',available).style,'ranged');
  assert.equal(encounterPhaseStyle('zulrah',{version:'Magma'},'ranged',available).style,'magic');
  assert.equal(encounterPhaseStyle('kalphite_queen',{version:'Airborne'},'crush',available).style,'ranged');
  assert.equal(raidPhaseAdvice('Great Olm',{version:'Right claw (Normal)'}).style,'magic');
  assert.equal(raidPhaseAdvice('Wardens',{version:'Core-ejected'}).style,'stab');
});
