import { bankItems, equipmentOwned } from './item-catalog.js';

const stockKey=name=>String(name).toLowerCase().replace(/[’']/g,'')
  .replace(/\s+(?=\()/g,'').replace(/ (runes|darts)$/,match=>match.slice(0,-1))
  .replace(/^zulrahs scales$/,'zulrahs scale').trim();
const aliases=new Map([
  ['sharks','shark'],['karambwans','cooked karambwan'],['stamina(4)','stamina potion(4)'],
  ['super combat(4)','super combat potion(4)'],['zulrah scales','zulrahs scale']
]);

export function tripStock(state){
  const counts=new Map();
  for(const {name,quantity} of bankItems(state)){
    const key=stockKey(name);
    counts.set(key,(counts.get(key)??0)+quantity);
  }
  const manual=new Map(Object.entries(state.supplies??{}).map(([name,count])=>{
    const key=stockKey(name);
    return [aliases.get(key)??key,count];
  }));
  const imported=Boolean(state.bank?.items?.length);
  return name=>{
    const key=stockKey(name);
    const canonical=aliases.get(key)??key;
    if(counts.has(canonical))return counts.get(canonical);
    if(imported)return 0;
    return manual.get(key)??manual.get(canonical);
  };
}

export const food=['Anglerfish','Dark crab','Manta ray','Sea turtle','Shark','Cooked karambwan','Monkfish','Swordfish','Lobster','Salmon','Trout'];
export const prayer=['Super restore','Prayer potion','Sanfew serum'];
export const doseOrder=bases=>[4,3,2,1].flatMap(dose=>bases.map(base=>base+'('+dose+')'));
export function stockedBlowpipeDart(stock,budget){
  const tiers=budget?['Rune','Amethyst','Adamant','Dragon','Mithril','Steel','Bronze']:
    ['Dragon','Amethyst','Rune','Adamant','Mithril','Steel','Bronze'];
  return tiers.map(tier=>tier+' dart').find(name=>stock(name)>0);
}
const normalSpells = {
  air:[[81,'Wind Surge',7,0,'Wrath'],[62,'Wind Wave',5,0,'Blood'],[41,'Wind Blast',3,0,'Death'],[17,'Wind Bolt',2,0,'Chaos'],[1,'Wind Strike',1,0,'Mind']],
  water:[[85,'Water Surge',7,10,'Wrath'],[65,'Water Wave',5,7,'Blood'],[47,'Water Blast',3,3,'Death'],[23,'Water Bolt',2,2,'Chaos'],[5,'Water Strike',1,1,'Mind']],
  earth:[[90,'Earth Surge',7,10,'Wrath'],[70,'Earth Wave',5,7,'Blood'],[53,'Earth Blast',3,4,'Death'],[29,'Earth Bolt',2,3,'Chaos'],[9,'Earth Strike',1,2,'Mind']],
  fire:[[95,'Fire Surge',7,10,'Wrath'],[75,'Fire Wave',5,7,'Blood'],[59,'Fire Blast',4,5,'Death'],[35,'Fire Bolt',3,4,'Chaos'],[13,'Fire Strike',2,3,'Mind']]
};
const ice=[
  {level:94,name:'Ice Barrage',runes:{Water:6,Blood:2,Death:4}},
  {level:82,name:'Ice Blitz',runes:{Water:3,Blood:2,Death:2}},
  {level:70,name:'Ice Burst',runes:{Water:4,Chaos:4,Death:2}},
  {level:58,name:'Ice Rush',runes:{Water:2,Chaos:2,Death:2}}
];
const demonbane=[
  {level:82,name:'Dark Demonbane',runes:{Fire:7,Soul:2}},
  {level:62,name:'Superior Demonbane',runes:{Fire:5,Soul:1}},
  {level:44,name:'Inferior Demonbane',runes:{Fire:3,Chaos:1}}
];
const powered=/shadow|sanguinesti|trident|eye of ayak|bone staff|warped sceptre/i;
const capital=name=>name[0].toUpperCase()+name.slice(1);
const combinations={
  Air:['Dust','Mist','Smoke'], Water:['Mud','Mist','Steam'], Earth:['Dust','Mud','Lava'],
  Fire:['Smoke','Lava','Steam'], Soul:['Aether'], Cosmic:['Aether']
};

export function runePlans(state,{styles,loadouts,encounter,budget=false},stock=tripStock(state)){
  const level=state.levels?.Magic??1;
  const owned=new Set(equipmentOwned(state).map(stockKey));
  const pouch=owned.has('divine rune pouch')||owned.has('divine rune pouch(l)')?
    'Divine rune pouch':owned.has('rune pouch')||owned.has('rune pouch(l)')?'Rune pouch':null;
  const capacity=pouch==='Divine rune pouch'?4:pouch?3:0;
  const available=(rune,count)=>(stock(rune+' rune')??Infinity)>=count;
  const choices=[];
  const spells=[];
  const chargeWeapons=new Set();
  const unavailable=[];
  const add=(candidates,book,casts,free)=>{
    const usable=candidates.filter(recipe=>recipe.level<=level).map(recipe=>{
      const runes={};
      for(const [rune,count] of Object.entries(recipe.runes)){
        if(rune===free)continue;
        const substitute=available(rune,count)?rune:combinations[rune]?.find(name=>available(name,count))??rune;
        runes[substitute]=Math.max(runes[substitute]??0,count);
      }
      return {...recipe,book,casts,runes};
    });
    const feasible=recipe=>Object.entries(recipe.runes).every(([rune,count])=>available(rune,count));
    const chosen=usable.find(feasible)??usable[0];
    if(chosen)choices.push(chosen);
    else if(candidates[0])unavailable.push(candidates[candidates.length-1].name+' requires '+candidates[candidates.length-1].level+' Magic.');
  };
  for(const style of styles){
    const before=choices.length;
    const weapon=loadouts[style]?.[0]?.item?.name??'';
    if(weapon==='Toxic blowpipe'){
      const darts=stockedBlowpipeDart(stock,budget);
      const scales=stock("Zulrah's scale");
      chargeWeapons.add('Toxic blowpipe · '+(darts?stock(darts).toLocaleString()+' '+darts+'s in bank':'check loaded darts')+
        (scales>0?' · '+scales.toLocaleString()+' Zulrah’s scales in bank':' · check loaded scales'));
    }
    if(style==='magic'&&powered.test(weapon)){chargeWeapons.add(weapon);continue;}
    if(style==='magic'&&/purging staff|slayer.s staff/i.test(weapon)&&
        (encounter.id==='doom_of_mokhaiotl'||/purging staff/i.test(weapon))){
      const spells=encounter.id==='doom_of_mokhaiotl'||budget?demonbane.slice(1):demonbane;
      add(spells,'Arceuus',encounter.id==='doom_of_mokhaiotl'?20:50);
      if(choices.length>before)spellForStyle(style);
      continue;
    }
    if(style==='freeze'){
      add(ice,'Ancient Magicks',20,weapon==='Kodai wand'?'Water':undefined);
      if(choices.length>before)spellForStyle(style);
      continue;
    }
    if(style==='magic'&&/iban/i.test(weapon)){
      add([{level:50,name:'Iban Blast',runes:{Fire:5,Death:1}}],'Standard',50);
      if(choices.length>before)spellForStyle(style);
      chargeWeapons.add(weapon);
      continue;
    }
    const element=normalSpells[style]?style:style==='magic'&&/staff|wand/i.test(weapon)?'air':null;
    if(!element)continue;
    const title=capital(element);
    const free=['Air','Water','Earth','Fire'].find(name=>new RegExp('\\b'+name+'\\b','i').test(weapon));
    const recipes=normalSpells[element].map(([level,name,air,other,catalyst])=>({
      level,name,runes:{Air:air,...(other?{[title]:other}:{}),[catalyst]:1}
    }));
    if(budget)recipes.push(...recipes.splice(0,1));
    add(recipes,'Standard',50,free);
    if(choices.length>before)spellForStyle(style);
  }
  function spellForStyle(style){spells.push({style,name:choices.at(-1).name});}
  if(encounter.id==='vorkath')
    add([{level:39,name:'Crumble Undead',runes:{Air:2,Earth:2,Chaos:1}}],'Standard',10);
  if(encounter.id==='doom_of_mokhaiotl'&&level>=80&&choices.some(recipe=>recipe.book==='Arceuus')&&
      available('Blood',1)&&available('Death',1)&&(available('Soul',1)||available('Aether',1)))
    add([{level:80,name:'Death Charge (if unlocked)',runes:{Blood:1,Death:1,Soul:1}}],'Arceuus',8);
  const runeTotals=new Map();
  const missing=new Set();
  const limited=new Set();
  for(const recipe of choices){
    for(const [rune,cost] of Object.entries(recipe.runes)){
      const name=rune+' rune';
      runeTotals.set(name,(runeTotals.get(name)??0)+cost*recipe.casts);
    }
  }
  const stacks=[];
  for(const [name,desired] of runeTotals){
    const count=stock(name);
    if(count===0){missing.add(name);continue;}
    if(count!==undefined&&count<desired)limited.add(name);
    stacks.push({name,count:Math.min(desired,count??desired),verified:count!==undefined});
  }
  const inside=stacks.slice(0,capacity);
  const outside=stacks.slice(capacity);
  const spellbooks=[...new Set(choices.map(entry=>entry.book))];
  const notes=choices.map(recipe=>recipe.name+' · '+recipe.book+' · plan for '+recipe.casts+' casts');
  if(spellbooks.length>1)notes.push('These spells use different spellbooks. Confirm which spellbook or player role you will use.');
  if(missing.size)notes.push('Missing from bank snapshot: '+[...missing].join(', ')+'.');
  if(limited.size)notes.push('Bank stock is below the planned casts for '+[...limited].join(', ')+'.');
  for(const weapon of chargeWeapons)notes.push('Check charges · '+weapon+'.');
  return {pouch,inside,outside,spells,notes:[...notes,...unavailable]};
}

export function raidSupplyPlan(encounter, roomNames=[]){
  if(encounter.startsWith('chambers_of_xeric')){
    const olm=roomNames.includes('Great Olm');
    return {
      stages:olm?[['entry','Entering the raid'],['olm','Before Great Olm']]:[['entry','Entering the raid']],
      defaultStage:olm?'olm':'entry',
      notes:[
        'At Olm, use Xeric’s aid and Revitalisation for healing and prayer. Take Overload and Prayer enhance from raid drops or prep.',
        'Overload (+) can come from rooms such as Tekton and Muttadiles, or from a teammate with 90 Herblore. Strong healing and prayer potions require 78 Herblore.'
      ]
    };
  }
  if(encounter.startsWith('tombs_of_amascut'))return {
    stages:[['entry','Before the first two paths'],['spirit','After the Helpful Spirit']],
    defaultStage:'entry',
    notes:['Bring entry supplies for the first two paths. The Helpful Spirit offers a Supplies bag after two paths and again after all four.',
      'Use Smelling salts for refreshed combat boosts. Reserve Ambrosia from Life and Liquid adrenaline from Power for later phases if you take those packs.']
  };
  if(encounter.startsWith('theatre_of_blood'))return {
    stages:[],notes:['Bring supplies for the first rooms. The chests after Pestilent Bloat and Sotetseg let you spend earned points on items such as brews, restores, food and stamina. Entry Mode provides bandages at those checkpoints.']
  };
  if(encounter==='the_fractured_archive')return {
    stages:[],notes:['Bring starting supplies. Use earned Supply Credits at the Quartermaster for top-ups such as brews, restores or food.']
  };
  return null;
}
