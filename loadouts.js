import { equipmentOwned } from './item-catalog.js';
import { doseOrder, food, prayer, runePlans, tripStock } from './trip-stock.js';

export const xpAtLevel = level => {
  let total = 0;
  for(let n=1;n<level;n++) total += Math.floor(n + 300 * 2 ** (n / 7));
  return Math.floor(total / 4);
};

export function skillProgress(level, experience, target) {
  const goal = xpAtLevel(target);
  const current = Math.max(xpAtLevel(level || 1), experience || 0);
  return { percent: goal ? Math.min(100, 100 * current / goal) : 100, remaining:Math.max(0,goal-current) };
}

// Ordered candidates within a style. These are matchup presets, not a combat simulator.
const weapons = {
  stab:[["Osmumten's fang",82],['Ghrazi rapier',80],['Dragon hunter lance',78],['Zamorakian hasta',70],['Dragon sword',60],['Rune sword',40],['Steel sword',5],['Bronze sword',1]],
  slash:[['Scythe of vitur',80],['Soulreaper axe',80],['Noxious halberd',80],['Blade of saeldor',80],['Abyssal tentacle',75],['Abyssal whip',70],['Zombie axe',65],['Dragon scimitar',60],['Rune scimitar',40],['Adamant scimitar',30],['Mithril scimitar',20],['Steel scimitar',5],['Bronze sword',1]],
  crush:[['Inquisitor’s mace',80],['Dual macuahuitl',75],['Zombie axe',65],['Dragon mace',60],['Glacial temotli',55],['Rune mace',40],['Adamant mace',30],['Steel mace',5],['Bronze mace',1]],
  ranged:[['Corrupted Bowfa',80],['Bow of faerdhinen',80],['Toxic blowpipe',75],['Scorching bow',77],['Rune crossbow',61],['Magic shortbow (i)',50],['Magic shortbow',50],['Yew shortbow',40],['Maple shortbow',30],['Oak shortbow',5],['Shortbow',1]],
  light:[['Toxic blowpipe',75],['Dragon dart',60],['Amethyst dart',50],['Rune dart',40],['Adamant dart',30],['Mithril dart',20],['Steel dart',5],['Bronze dart',1]],
  heavy:[['Dragon hunter crossbow',70],['Zaryte crossbow',80],['Armadyl crossbow',70],['Dragon crossbow',64],['Rune crossbow',61],['Adamant crossbow',46],['Steel crossbow',31]],
  magic:[["Tumeken's shadow",85],['Sanguinesti staff',82],['Eye of Ayak',83],['Trident of the swamp',78],['Trident of the seas',75],["Warped sceptre",62],['Iban’s staff (u)',50],['Mystic fire staff',40],['Staff of fire',1],['Staff of air',1]],
  air:[['Harmonised nightmare staff',82],['Mystic air staff',40],['Air battlestaff',30],['Staff of air',1]],
  water:[['Harmonised nightmare staff',82],['Mystic water staff',40],['Water battlestaff',30],['Staff of water',1]],
  fire:[['Harmonised nightmare staff',82],['Mystic fire staff',40],['Fire battlestaff',30],['Staff of fire',1]],
  earth:[['Harmonised nightmare staff',82],['Mystic earth staff',40],['Earth battlestaff',30],['Staff of earth',1]],
  freeze:[['Kodai wand',80],['Ancient sceptre',70],['Ancient staff',50]],
  pickaxe:[['Crystal pickaxe',71],['Dragon pickaxe',61],['Rune pickaxe',41],['Adamant pickaxe',31],['Iron pickaxe',1]]
};

const defenderLevels = {
  'Avernic defender':70,'Dragon defender':60,'Rune defender':40,'Adamant defender':30,
  'Mithril defender':20,'Black defender':10,'Steel defender':5,'Iron defender':1,'Bronze defender':1
};
const armour = {
 melee:{Head:['Torva full helm','Oathplate helm','Neitiznot faceguard','Helm of neitiznot','Berserker helm','Rune full helm','Adamant full helm','Mithril full helm'],Body:['Torva platebody','Oathplate chestplate','Bandos chestplate','Blood Moon chestplate','Fighter torso','Rune platebody'],Legs:['Torva platelegs','Oathplate legs','Oathplate legplates','Bandos tassets','Blood Moon tassets','Rune platelegs'],Neck:['Amulet of rancour','Amulet of torture','Amulet of fury','Amulet of strength'],Cape:['Infernal cape','Fire cape','Ardougne cloak 1'],Hands:['Ferocious gloves','Barrows gloves','Combat bracelet'],Feet:['Primordial boots','Dragon boots','Climbing boots'],Ring:['Ultor ring','Berserker ring (i)'],Offhand:[...Object.keys(defenderLevels),'Rune kiteshield','Adamant kiteshield','Mithril kiteshield','Steel kiteshield']},
 ranged:{Head:['Masori mask','Blessed coif','Black d’hide coif'],Body:['Masori body','Blessed d’hide body','Black d’hide body','Red d’hide body','Green d’hide body','Leather body'],Legs:['Masori chaps','Blessed chaps','Black d’hide chaps','Red d’hide chaps','Green d’hide chaps','Leather chaps'],Neck:['Necklace of anguish','Amulet of fury','Amulet of glory'],Cape:["Dizana's quiver","Ava’s assembler","Ava’s accumulator","Ava’s attractor"],Hands:['Barrows gloves','Black d’hide vambraces'],Offhand:['Twisted buckler','Odium ward','Book of law']},
 magic:{Head:['Ancestral hat','Virtus mask','Ahrim’s hood','Mystic hat','Blue wizard hat'],Body:['Ancestral robe top','Virtus robe top','Ahrim’s robetop','Mystic robe top','Blue wizard robe'],Legs:['Ancestral robe bottom','Virtus robe bottom','Ahrim’s robeskirt','Mystic robe bottom'],Neck:['Occult necklace','Amulet of fury','Amulet of magic'],Cape:['Imbued god cape','God cape'],Hands:['Tormented bracelet','Confliction gauntlets','Barrows gloves'],Offhand:["Elidinis’ ward (f)","Elidinis’ ward","Malediction ward","Mage’s book","Book of the dead"]}
};
const gods = ['Ancient','Armadyl','Bandos','Guthix','Saradomin','Zamorak'];
const blessings = ["Rada's blessing 4","Rada's blessing 3","Rada's blessing 2",'Holy blessing','Unholy blessing',
  'Honourable blessing','War blessing','Ancient blessing','Peaceful blessing',"Rada's blessing 1"];
const utilityRings = ['Lightbearer','Ring of suffering (i)','Ring of the gods (i)','Ring of suffering','Ring of the gods',"Explorer's ring 4","Explorer's ring 3","Explorer's ring 2","Explorer's ring 1"];
const blessedPieces = slot=>gods.map(god=>god+(['coif','chaps'].includes(slot)?' ':" d’hide ")+slot);
const rankedArmour = {
  melee:{
    Head:['Torva full helm','Oathplate helm','Neitiznot faceguard','Helm of neitiznot','Blood Moon helm',...armour.melee.Head.slice(4)],
    Body:[...armour.melee.Body,'Dragon platebody','Adamant platebody','Mithril platebody','Steel platebody','Iron platebody','Bronze platebody'],
    Legs:[...armour.melee.Legs,'Dragon platelegs','Adamant platelegs','Mithril platelegs','Steel platelegs','Iron platelegs','Bronze platelegs'],
    Feet:['Avernic treads','Primordial boots','Dragon boots','Rune boots','Climbing boots'],
    Ring:['Ultor ring','Berserker ring (i)','Berserker ring','Brimstone ring',...utilityRings]
  },
  ranged:{
    Head:['Masori mask (f)','Masori mask','Eclipse Moon helm',...blessedPieces('coif'),'Black d’hide coif','Snakeskin bandana','Coif','Leather cowl'],
    Body:['Masori body (f)','Masori body','Eclipse Moon chestplate',...blessedPieces('body'),...armour.ranged.Body.slice(2,4),'Blue d’hide body',...armour.ranged.Body.slice(4)],
    Legs:['Masori chaps (f)','Masori chaps','Eclipse Moon tassets',...blessedPieces('chaps'),...armour.ranged.Legs.slice(2,4),'Blue d’hide chaps',...armour.ranged.Legs.slice(4)],
    Feet:['Avernic treads','Pegasian boots','Ranger boots',...blessedPieces('boots'),'Mixed hide boots','Snakeskin boots','Leather boots'],
    Ring:['Venator ring','Archers ring (i)','Archers ring','Brimstone ring',...utilityRings]
  },
  magic:{
    Head:['Ancestral hat','Virtus mask','Blue Moon helm','Ahrim’s hood','Mystic hat','Blue wizard hat'],
    Body:['Ancestral robe top','Virtus robe top','Blue Moon chestplate','Ahrim’s robetop','Mystic robe top','Blue wizard robe'],
    Legs:['Ancestral robe bottom','Virtus robe bottom','Blue Moon tassets','Ahrim’s robeskirt','Mystic robe bottom','Zamorak monk bottom'],
    Feet:['Avernic treads','Eternal boots','Infinity boots','Mystic boots','Mystic boots (light)','Mystic boots (dark)'],
    Ring:['Magus ring','Seers ring (i)','Ring of shadows','Brimstone ring','Seers ring',...utilityRings]
  }
};
const arrows = ['Bronze arrow','Iron arrow','Steel arrow','Mithril arrow','Adamant arrow','Rune arrow','Amethyst arrow','Dragon arrow'];
const arrowCaps = {'Shortbow':1,'Oak shortbow':2,'Maple shortbow':4,'Yew shortbow':5,'Magic shortbow':6,
  'Magic shortbow (i)':6,'Bone shortbow':6,'Scorching bow':7,'Twisted bow':7};
const bolts = [['Bronze bolts'],['Iron bolts'],['Steel bolts'],['Mithril bolts'],
  ['Diamond bolts (e)','Ruby bolts (e)','Adamant bolts'],['Runite bolts'],
  ['Diamond dragon bolts (e)','Ruby dragon bolts (e)','Dragon bolts']];
const boltCaps = {'Steel crossbow':2,'Adamant crossbow':4,'Rune crossbow':5,
  'Dragon crossbow':6,'Dragon hunter crossbow':6,'Armadyl crossbow':6,'Zaryte crossbow':6};
const doom='doom_of_mokhaiotl';
const doomWeapons={
  ranged:[['Twisted bow',85],['Scorching bow',77]],
  slash:[['Emberlight',77],['Arclight',75],['Darklight',1]],
  magic:[['Purging staff',77],['Slayer’s staff',50]]
};
const doomBudget={
  ranged:[['Scorching bow',77],['Rune crossbow',61]],
  slash:[['Darklight',1],['Arclight',75],['Emberlight',77]],
  magic:[['Slayer’s staff',50],['Purging staff',77]]
};
const demons=new Set([doom,'abyssal_sire','cerberus','duke_sucellus','kril_tsutsaroth','skotizo','yama']);
const dragons=new Set(['alchemical_hydra','king_black_dragon','vorkath','the_hueycoatl']);
const demonWeapons={slash:doomWeapons.slash,ranged:[['Scorching bow',77]],magic:doomWeapons.magic};
const dragonWeapons={stab:[['Dragon hunter lance',78]],heavy:[['Dragon hunter crossbow',70]],magic:[['Dragon hunter wand',65]]};
const eliteVoid = {Head:'Void ranger helm',Body:'Elite void top',Legs:'Elite void robe',Hands:'Void knight gloves'};
const lowCostWeapon=/^(rune |adamant |mithril |steel |bronze |iron |magic shortbow|oak shortbow|shortbow|maple shortbow|yew shortbow|dragon (scimitar|mace|sword)|zombie axe|iban|warped sceptre|mystic |staff of |bone )/i;
const lowCostArmour=/^(rune |adamant |mithril |steel |iron |bronze |helm of neitiznot|blood moon|blue moon|eclipse moon|berserker helm|fighter torso|dragon boots|climbing boots|mystic |leather |coif$|snakeskin |green d|blue d|red d|black d|blessed |mixed hide|amulet of (glory|strength|magic)|explorer|ardy|ardougne)/i;
const special = {
  [doom]:doomWeapons,
  scurrius:{crush:[['Bone mace',50]],ranged:[['Bone shortbow',50]],magic:[['Bone staff',50]]},
  corporeal_beast:{stab:[['Zamorakian spear',70],['Dragon spear',60],['Rune spear',40]]},
  vorkath:{heavy:[['Dragon hunter crossbow',70]],stab:[['Dragon hunter lance',78]]},
  tztok_jad:{ranged:[['Twisted bow',85]]},tzkal_zuk:{ranged:[['Twisted bow',85]]},
  commander_zilyana:{ranged:[['Twisted bow',85]]},phantom_muspah:{ranged:[['Twisted bow',85]]},
  yama:{slash:[['Emberlight',77],['Arclight',75]],magic:[['Purging staff',77]]},
  skotizo:{slash:[['Emberlight',77],['Arclight',75]]},
  maggot_king:{crush:[['Scythe of vitur',80]]},
  kril_tsutsaroth:{ranged:[['Scorching bow',77]],slash:[['Emberlight',77],['Arclight',75]]}
};
const normalise = name => String(name).toLowerCase().replace(/[’‘']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const spellingAliases = {
  'corrupted bow of faerdhinen':'corrupted bowfa','avernic defender l':'avernic defender',
  'bow of faerdhinen c':'corrupted bowfa','bowfa c':'corrupted bowfa','bow of faerdhinen charged':'bow of faerdhinen',
  'oathplate chestplate':'oathplate chest','oathplate legplates':'oathplate legs',
  'nezzy':'helm of neitiznot','nezzy helm':'helm of neitiznot','neitiznot helm':'helm of neitiznot',
  'nietznot':'helm of neitiznot','nietznot helm':'helm of neitiznot','helm of nietznot':'helm of neitiznot',
  'neiznot helm':'helm of neitiznot','nietznot faceguard':'neitiznot faceguard',
  'dragon def':'dragon defender','d def':'dragon defender','d defender':'dragon defender',
  'rune def':'rune defender','avernic':'avernic defender','avernic def':'avernic defender'
};
export function gearKey(name){
  const key=normalise(name).replace(/^((?:blood|blue|eclipse) moon (?:helm|chestplate|tassets)) used$/,'$1')
    .replace(/^((?:ancient|armadyl|bandos|guthix|saradomin|zamorak)) dhide (coif|chaps)$/,'$1 $2')
    .replace(/^((?:ahrims (?:hood|robetop|robeskirt)))(?: (?:100|75|50|25))$/,'$1')
    .replace(/^(bronze|iron|steel|mithril|adamant|rune|amethyst|dragon|seeking dragon) arrows$/,'$1 arrow');
  return Object.hasOwn(spellingAliases,key)?spellingAliases[key]:key;
}
export function matchesGearSearch(name,query){
  const search=gearKey(query);
  return gearKey(name).includes(search)||normalise(name).includes(normalise(query));
}
export function uniqueEquipmentNames(names){
  const standard=new Map(gearCatalog.map(name=>[gearKey(name),name]));
  const found=new Map();
  for(const name of names){
    const key=gearKey(name);
    if(!found.has(key))found.set(key,standard.get(key)??name);
  }
  return [...found.values()];
}
const melee = new Set(['stab','slash','crush']);
const spellStyle = new Set(['magic','air','water','fire','earth','freeze']);
const rangedStyles = new Set(['ranged','heavy','light']);
const crystal = ['Crystal helm','Crystal body','Crystal legs'];
const twoHanded = name => /scythe|soulreaper|halberd|bowfa|faerdhinen|blowpipe|shortbow|scorching bow|twisted bow|tumeken|macuahuitl|spear|temotli/i.test(name);
const armourLevels = {
  'Torva full helm':80,'Torva platebody':80,'Torva platelegs':80,
  'Helm of neitiznot':55,'Neitiznot faceguard':70,'Oathplate helm':78,'Berserker helm':45,
  'Adamant full helm':30,'Mithril full helm':20,'Rune kiteshield':40,'Adamant kiteshield':30,'Mithril kiteshield':20,'Steel kiteshield':5,
  'Oathplate chestplate':78,'Oathplate legplates':78,'Oathplate legs':78,
  'Bandos chestplate':65,'Bandos tassets':65,'Rune platebody':40,'Rune platelegs':40,'Rune full helm':40,
  'Crystal helm':70,'Crystal body':70,'Crystal legs':70,'Masori mask':30,'Masori body':30,'Masori chaps':30,
  'Black d’hide body':40,'Green d’hide body':40,'Ancestral hat':65,'Ancestral robe top':65,'Ancestral robe bottom':65,
  'Virtus mask':75,'Virtus robe top':75,'Virtus robe bottom':75,'Mystic robe top':20,'Mystic robe bottom':20,'Mystic hat':20
};

export const gearCatalog = [...new Set([
  ...Object.values(weapons).flat().map(([name])=>name),
  ...Object.values(special).flatMap(styles=>Object.values(styles).flat().map(([name])=>name)),
  ...Object.values(dragonWeapons).flat().map(([name])=>name),
  ...Object.values(armour).flatMap(slots=>Object.values(slots).flat()),
  ...Object.values(rankedArmour).flatMap(slots=>Object.values(slots).flat()),...crystal,
  ...blessings,...arrows,...bolts.flat(),'Seeking dragon arrow','Broad bolts',...Object.values(eliteVoid),
  'Keris','Keris partisan','Keris partisan of breaching','Keris partisan of the sun','Keris partisan of corruption','Keris partisan of Amascut',
  'Breach of the Scarab','Jewel of the Sun','Eye of the Corruptor','Jewel of Amascut',
  'Tortugan shield','Anti-dragon shield','Dragonfire shield','Dragonfire ward','Salve amulet(e)','Salve amulet(ei)'
])].sort((a,b)=>a.localeCompare(b));

export function percentageChange(baseline, candidate) {
  return Number.isFinite(baseline) && baseline > 0 && Number.isFinite(candidate) && candidate >= 0 ?
    100 * (candidate - baseline) / baseline : null;
}

export function templeUrl(rsn) {
  const params=new URLSearchParams({player:rsn,categories:'all',onlyitems:'1',includenames:'1'});
  return 'https://templeosrs.com/api/collection-log/player_collection_log.php?'+params;
}

export function parseTempleLog(payload, rsn) {
  const data=payload?.data;
  if (!data?.items || typeof data.items !== 'object') throw Error('No TempleOSRS collection log was returned.');
  const player=data.player_name_with_capitalization??data.player;
  if (!player || normalise(player)!==normalise(rsn)) throw Error('This log is for a different account.');
  const unlocked=new Map();
  function read(items){
    for(const item of Object.values(items)){
      if(!item||typeof item!=='object')continue;
      if(typeof item.name==='string'){
        if(item.count==null||Number(item.count)>0)unlocked.set(gearKey(item.name),item.name);
      }else if(!('id' in item)){
        read(item);
      }
    }
  }
  read(data.items);
  if (!unlocked.size && Number(data.total_collections_in_response)>0) throw Error('TempleOSRS did not include item names. Import a response with includenames=1.');
  return {rsn,unlocked:[...unlocked.values()],checked:data.last_checked??null};
}

export function loggedGear(state){
  const log=state.collectionLog;
  if (!log || normalise(log.rsn)!==normalise(state.rsn)) return [];
  const catalog=new Map(gearCatalog.map(name=>[gearKey(name),name]));
  const owned=new Set(equipmentOwned(state).map(gearKey));
  return [...new Set(log.unlocked.map(name=>catalog.get(gearKey(name))).filter(name=>name&&!owned.has(gearKey(name))))].sort();
}


function weaponCandidates(encounter,style,attributes=[]){
  const encounterChoices=[...(special[encounter]?.[style]??[])];
  if(encounter!==doom&&(demons.has(encounter)||attributes.includes('demon')))encounterChoices.push(...(demonWeapons[style]??[]));
  if(dragons.has(encounter)||attributes.includes('dragon'))encounterChoices.push(...(dragonWeapons[style]??[]));
  return (encounter==='corporeal_beast'&&style==='stab')||(encounter===doom&&['slash','magic'].includes(style))?
    encounterChoices:[...encounterChoices,...(weapons[style]??[])];
}

function weaponRequirements(state,style){
  const levels=state.levels??{};
  const skill=melee.has(style)?'Attack':spellStyle.has(style)?'Magic':style==='pickaxe'?'Mining':'Ranged';
  return {skill,level:levels[skill]??1,agility:levels.Agility??1,
    attack:levels.Attack??1,slayer:levels.Slayer??1};
}

function meetsWeaponRequirements([name,required],requirements){
  return requirements.level>=required&&(!/bowfa|faerdhinen/i.test(name)||requirements.agility>=70)&&
    (name!=='Purging staff'||requirements.attack>=50)&&
    (name!=='Slayer’s staff'||requirements.slayer>=55);
}

const extraArmourLevels={
  'Avernic treads':80,'Primordial boots':75,'Dragon boots':60,'Rune boots':40,'Pegasian boots':75,
  'Snakeskin boots':30,'Snakeskin bandana':30,'Mixed hide boots':50,'Eternal boots':75,
  'Infinity boots':25,'Mystic boots':20,'Mystic boots (light)':20,'Mystic boots (dark)':20,'Coif':20
};

function canEquipArmour(name,levels){
  const min=(skill,level)=>(levels[skill]??1)>=level;
  if(!min('Defence',armourLevels[name]??extraArmourLevels[name]??1))return false;
  const moon=/^(Blood|Blue|Eclipse) Moon /.exec(name)?.[1];
  if(moon&&(!min('Defence',50)||!min({Blood:'Strength',Blue:'Magic',Eclipse:'Ranged'}[moon],75)))return false;
  const defenderLevel=defenderLevels[name];
  if(defenderLevel&&!min('Attack',defenderLevel))return false;
  if(defenderLevel&&!min('Defence',defenderLevel))return false;
  if(crystal.includes(name)&&!min('Agility',50))return false;
  if(name.startsWith('Masori')&&(!min('Ranged',80)||!min('Defence',name.endsWith('(f)')?80:30)))return false;
  const dragonhide=/^(Ancient|Armadyl|Bandos|Guthix|Saradomin|Zamorak|Black|Red|Blue|Green) (?:d’hide )?(coif|chaps|body|boots|vambraces)$/.exec(name);
  if(dragonhide){
    const [,type,piece]=dragonhide;
    if(!min('Ranged',{Green:40,Blue:50,Red:60}[type]??70))return false;
    if(['body','boots','coif'].includes(piece)&&!min('Defence',40))return false;
  }
  const bootRange={'Pegasian boots':75,'Ranger boots':40,'Mixed hide boots':60,'Snakeskin boots':30,'Snakeskin bandana':30,'Coif':20};
  if(bootRange[name]&&!min('Ranged',bootRange[name]))return false;
  const magicLevel=/^Ancestral/.test(name)?75:/^Virtus/.test(name)?78:/^Ahrim/.test(name)?70:
    /^Mystic (hat|robe|boots)/.test(name)?40:name==='Eternal boots'?75:name==='Infinity boots'?50:1;
  if(!min('Magic',magicLevel)||(/^Ahrim/.test(name)&&!min('Defence',70)))return false;
  const material=/^(Dragon|Adamant|Mithril|Steel) plate(?:body|legs)$/.exec(name)?.[1];
  return !material||min('Defence',{Dragon:60,Adamant:30,Mithril:20,Steel:5}[material]);
}

export function weaponAmmo(weapon,encounter,levels={},budget=false){
  if(Object.hasOwn(arrowCaps,weapon)){
    const candidates=arrows.slice(0,arrowCaps[weapon]+1).reverse();
    if(budget){
      const economical=candidates.filter(arrow=>!['Dragon arrow','Amethyst arrow'].includes(arrow));
      return [...economical,...candidates.filter(arrow=>!economical.includes(arrow))];
    }
    return encounter===doom&&arrowCaps[weapon]===7?['Seeking dragon arrow',...candidates]:candidates;
  }
  if(!Object.hasOwn(boltCaps,weapon))return null;
  const cap=boltCaps[weapon];
  const candidates=bolts.slice(0,cap+1).reverse().flat();
  if(cap>=5&&(levels.Slayer??1)>=55)candidates.splice(candidates.indexOf('Adamant bolts'),0,'Broad bolts');
  if(!budget)return candidates;
  return [...candidates.filter(bolt=>!bolt.toLowerCase().includes('dragon')),...candidates.filter(bolt=>bolt.toLowerCase().includes('dragon'))];
}

export function weaponSuggestions(state,encounter,style,selectedItem,attributes){
  const candidates=weaponCandidates(encounter,style,attributes);
  const requirements=weaponRequirements(state,style);
  const owned=new Set(equipmentOwned(state).map(gearKey));
  const reference=candidates[0]?.[0]??null;
  const seen=new Set([gearKey(selectedItem?.name??'')]);
  const alternatives=[];
  for(const candidate of candidates){
    const [name,required]=candidate,key=gearKey(name);
    if(seen.has(key)||!meetsWeaponRequirements(candidate,requirements)||!owned.has(key))continue;
    seen.add(key);
    alternatives.push(name);
  }
  const budget=candidates.find(candidate=>candidate[1]<=60&&meetsWeaponRequirements(candidate,requirements)&&
    gearKey(candidate[0])!==gearKey(selectedItem?.name??'')&&gearKey(candidate[0])!==gearKey(reference??'')&&!owned.has(gearKey(candidate[0])));
  return {reference,alternatives:alternatives.slice(0,3),budget:budget?{name:budget[0],level:budget[1],skill:requirements.skill}:null};
}

export function buildLoadout(state, encounter, style, preview=false, kerisItem=null, budget=false, attributes=[]) {
  const levels=state.levels??{};
  const confirmed=new Set(equipmentOwned(state).map(gearKey));
  const possible=new Set(preview ? loggedGear(state).map(gearKey) : []);
  const equipment = name => {
    if (confirmed.has(gearKey(name))) return {name, confirmed:true};
    if (name==='Helm of neitiznot'&&confirmed.has('helm of neitiznot or')) return {name:'Helm of Neitiznot (or)',confirmed:true};
    if (possible.has(gearKey(name))) return {name, confirmed:false};
    return null;
  };
  const group=melee.has(style)?'melee':spellStyle.has(style)?'magic':'ranged';
  const requirements=weaponRequirements(state,style);
  let candidates=weaponCandidates(encounter,style,attributes);
  if(budget&&encounter===doom&&doomBudget[style])candidates=[...doomBudget[style],...candidates];
  else if(budget&&encounter!=='corporeal_beast'){
    const specialised=special[encounter]?.[style]??[];
    candidates=[...specialised,...candidates.filter(([name])=>lowCostWeapon.test(name)),...candidates];
  }
  const fallback=style==='stab'&&kerisItem?{name:kerisItem.name,confirmed:true}:null;
  const weapon=candidates.filter(candidate=>meetsWeaponRequirements(candidate,requirements)).map(([name])=>equipment(name)).find(Boolean)??fallback;
  const slots=[{slot:style==='pickaxe'?'Tool':'Weapon',item:weapon??null}];
  if(style==='pickaxe') return slots;
  const bowfa=/bowfa|faerdhinen/i.test(weapon?.name??'');
  const exactAmmo=weaponAmmo(weapon?.name,encounter,levels,budget);
  const ammo=(exactAmmo??blessings).map(equipment).find(item=>item?.confirmed);
  if(ammo)slots.push({slot:'Ammo',item:ammo});
  const completeVoid=(confirmed.has(gearKey('Elite Void ranged'))||Object.values(eliteVoid).every(name=>confirmed.has(gearKey(name))))&&
    ['Attack','Strength','Magic','Defence','Ranged','Hitpoints'].every(skill=>(levels[skill]??1)>=42)&&(levels.Prayer??1)>=22;
  const useVoid=encounter===doom&&group==='ranged'&&!bowfa&&completeVoid&&
    (budget||weapon?.name==='Scorching bow'||weapon?.name==='Twisted bow');
  const groupArmour={...armour[group],...rankedArmour[group]};
  for(const [slot,options] of Object.entries(groupArmour)){
    if(slot==='Offhand'&&twoHanded(weapon?.name??''))continue;
    if(useVoid&&Object.hasOwn(eliteVoid,slot)){
      slots.push({slot,item:{name:eliteVoid[slot],confirmed:true}});
      continue;
    }
    let choices=options;
    if(budget)choices=[...options.filter(name=>lowCostArmour.test(name)),...options];
    if(bowfa&&['Head','Body','Legs'].includes(slot)) choices=[crystal[['Head','Body','Legs'].indexOf(slot)],...choices];
    if(encounter===doom&&slot==='Ring')choices=['Lightbearer',...choices];
    if(slot==='Offhand'&&['king_black_dragon','vorkath'].includes(encounter))choices=['Dragonfire ward','Dragonfire shield','Anti-dragon shield',...choices];
    if(slot==='Offhand'&&encounter==='shellbane_gryphon')choices=['Tortugan shield',...choices];
    if(slot==='Neck'&&(encounter==='vorkath'||(encounter!=='barrows_chests'&&attributes.includes('undead'))))
      choices=['Salve amulet(ei)',...(group==='melee'?['Salve amulet(e)']:[]),...choices];
    const item=choices.filter(name=>canEquipArmour(name,levels)).map(equipment).find(Boolean);
    if(item) slots.push({slot,item});
  }
  return slots;
}

const partisan = 'Keris partisan';
const kerisJewels = [
  {key:'breach', jewel:'Breach of the Scarab', name:'Keris partisan of breaching', tip:'Kephri and Kalphite Queen accuracy switch.'},
  {key:'sun', jewel:'Jewel of the Sun', name:'Keris partisan of the sun', tip:'Raid sustain switch. Save special attack and Prayer for the heal.'},
  {key:'corruption', jewel:'Eye of the Corruptor', name:'Keris partisan of corruption', tip:'Coordinate the damage-amplifying special with your team.'},
  {key:'amascut', jewel:'Jewel of Amascut', name:'Keris partisan of Amascut', tip:'Offensive stab option inside ToA. Compare it against your main weapon at your invocation level.'}
];

export function applyConfirmedAccountGear(state) {
  const update = 'keris-and-toa-jewels';
  if (normalise(state.rsn)!=='theharddong' || state.confirmedGearUpdates?.includes(update)) return false;
  const owned = new Set(state.owned.map(gearKey));
  for (const item of [partisan, ...kerisJewels.map(entry=>entry.jewel)]) {
    if (!owned.has(gearKey(item))) state.owned.push(item);
  }
  state.confirmedGearUpdates = [...(state.confirmedGearUpdates??[]),update];
  return true;
}

export function kerisPlan(state,id,roomNames=[]) {
  const toa = id==='tombs_of_amascut'||id==='tombs_of_amascut_expert';
  if (!toa&&id!=='kalphite_queen') return null;
  const level=state.levels?.Attack??1;
  const owned=new Set(equipmentOwned(state).map(gearKey));
  const has=name=>owned.has(gearKey(name));
  const canFit=has(partisan);
  const options=[];
  if (level>=80) {
    for (const entry of kerisJewels) {
      if (toa||entry.key==='breach') {
        if (has(entry.name)||(canFit&&has(entry.jewel))) options.push({...entry,needsSocket:!has(entry.name)});
      }
    }
  }
  if (level>=65&&canFit) options.push({key:'partisan',name:partisan,tip:'Use the base partisan for its Kalphite and Scabarite damage bonus.'});
  if (level>=50&&has('Keris')) options.push({key:'dagger',name:'Keris',tip:'Use the base Keris for its Kalphite and Scabarite damage bonus.'});
  if (!options.length) return null;
  const onlyKephri=roomNames.length===1&&roomNames[0]==='Kephri';
  const preferred=toa&&!onlyKephri?['sun','amascut','corruption','partisan','dagger']:['breach','partisan','dagger','amascut','sun','corruption'];
  return {options,recommended:preferred.find(key=>options.some(entry=>entry.key===key))??options[0].key,toa};
}

const stockGroups=[
  ['Food',['Sharks','Karambwans']],
  ['Prayer restoration',['Super restore(4)','Prayer potion(4)']],
  ['Healing potions',['Saradomin brew(4)']]
];
const protection={
  zulrah:'Antivenom or another venom plan',vorkath:'Dragonfire protection and Crumble Undead runes',
  king_black_dragon:'Dragonfire protection',kreearra:'Check your tanking and healing supplies',
  kril_tsutsaroth:'Antipoison',scorpia:'Antipoison',kalphite_queen:'Antipoison if needed',
  [doom]:'Anti-venom and Arceuus demonbane spell runes for deeper delves'
};
export function inventoryPlan(state, id, styles, roomNames=[]) {
  const stock=tripStock(state);
  const hasBank=Boolean(state.bank?.items?.length);
  const rows=stockGroups.map(([label,names])=>{
    const bankNames=label==='Food'?food:label==='Prayer restoration'?doseOrder(prayer):doseOrder(['Saradomin brew']);
    const tracked=hasBank?bankNames.filter(name=>stock(name)>0):names.filter(name=>stock(name)!==undefined);
    return {label,detail:tracked.length?tracked.map(name=>name+' × '+stock(name).toLocaleString()).join(' · '):
      hasBank?'None in bank snapshot':'Check bank stock'};
  });
  const prep=new Set(['Teleport out or another exit plan']);
  if(styles.some(style=>melee.has(style)))prep.add('Melee boost if you use one');
  if(styles.some(style=>rangedStyles.has(style)))prep.add('Compatible ammo or weapon charges, if required');
  if(styles.some(style=>spellStyle.has(style)))prep.add('Runes or charges for your chosen spellbook and weapon');
  for(const element of ['air','water','fire','earth']){
    if(styles.includes(element))prep.add(element[0].toUpperCase()+element.slice(1)+' spell runes and the Standard spellbook');
  }
  if(styles.includes('freeze'))prep.add('Ancient Magicks freeze runes');
  if(styles.includes('pickaxe'))prep.add('Pickaxe for Guardians, or use the room spawn');
  if(roomNames.some(room=>/Vespula|Shamans/i.test(room)))prep.add('Antipoison and extra prayer restoration as needed for the selected room');
  if(/chambers_of_xeric|commander_zilyana/.test(id))prep.add('Stamina or another run-energy plan');
  if(protection[id])prep.add(protection[id]);
  return {rows,prep:[...prep]};
}

export function matchupEffects(id,loadout,kerisItem,roomNames=[],attributes=[]) {
  const weapon=loadout.find(entry=>entry.slot==='Weapon')?.item?.name??'';
  const items=new Set(loadout.map(entry=>entry.item?.name));
  const effects=[];
  if(id==='scurrius'&&['Bone mace','Bone shortbow','Bone staff'].includes(weapon)){
    effects.push('Ratbane adds 10 to max hit against rats and removes the usual attack delay when hitting Scurrius’s summoned giant rats.');
  }
  if(/bowfa|faerdhinen/i.test(weapon)){
    const bonuses=[['Crystal helm',5,2.5],['Crystal body',15,7.5],['Crystal legs',10,5]];
    const [accuracy,damage]=bonuses.filter(([name])=>items.has(name))
      .reduce(([a,d],[,x,y])=>[a+x,d+y],[0,0]);
    if(accuracy) effects.push('The crystal pieces in this setup give the bow +'+accuracy+'% accuracy and +'+damage+'% damage.');
  }
  if((dragons.has(id)||attributes.includes('dragon'))&&/dragon hunter/i.test(weapon)){
    effects.push('Dragonbane boosts damage and accuracy against this draconic target.');
  }
  if((demons.has(id)||attributes.includes('demon'))&&/emberlight|arclight|darklight|scorching bow|purging staff|slayer.s staff/i.test(weapon)){
    if(id===doom)effects.push('Demonbane interrupts Doom’s shield charge and handles larvae vulnerable to this style.');
    else if(id==='duke_sucellus')effects.push('Duke is demonic and resists part of the demonbane bonus.');
    else effects.push('Demonbane applies against susceptible demons. For a staff, cast the matching Arceuus spell.');
  }
  if(kerisItem && (id==='kalphite_queen'||roomNames.includes('Kephri'))){
    if(kerisItem.key==='amascut'){
      effects.push('Amascut’s higher raid stats come with reduced Kalphite and Scabarite bonus damage. Compare it at your raid level.');
    }else{
      effects.push('Keris gives +33% damage against Kalphites and Scabarites, with a rare triple-damage hit.');
      if(kerisItem.key==='breach') effects.push('Breach of the Scarab also gives +33% accuracy against Kalphites and Scabarites.');
    }
  }
  return effects;
}

// Quantities are suggested items to pack; tracked bank stock is shown separately.
export function tripInventory(state,{styles,loadouts,primary,kerisItem,encounter,budget=false,stage='entry',
  runes=runePlans(state,{styles,loadouts,encounter,budget})}) {
  const items=new Map();
  const add=(name,quantity=1,kind='Supply',detail)=>{
    if (quantity>0 && !items.has(name)) items.set(name,{name,quantity,kind,...(detail?{detail}:{})});
  };
  const stock=tripStock(state);
  const bankImported=Boolean(state.bank?.items?.length);
  const supply=(names,quantity)=>{
    let remaining=quantity;
    for(const name of names){
      const count=Math.min(remaining,stock(name)??0);
      add(name,count);
      remaining-=count;
    }
    if(remaining===quantity&&!bankImported&&stock(names[0])===undefined)add(names[0],quantity,'Check bank');
  };
  const worn=new Set((loadouts[primary]??[]).map(slot=>slot.item?.name));
  if(encounter.id===doom&&loadouts[primary]?.[0]?.item?.name==='Twisted bow'&&equipmentOwned(state).some(name=>gearKey(name)==='scorching bow'))
    add('Scorching bow',1,'Switch');
  for(const style of styles){
    if(style===primary)continue;
    for(const {slot,item} of loadouts[style]){
      if(encounter.id===doom&&slot!=='Weapon'&&slot!=='Ammo')continue;
      if(slot==='Ammo'&&item&&!weaponAmmo(loadouts[style][0]?.item?.name,encounter.id,state.levels))continue;
      if(item&&!worn.has(item.name))add(item.name,1,item.confirmed?'Switch':'Check bank');
    }
  }
  if(kerisItem&&!worn.has(kerisItem.name)) add(kerisItem.name,1,'Switch');
  if(styles.includes('pickaxe')&&!loadouts.pickaxe?.[0]?.item)add('Pickaxe or room spawn',1,'Check room');
  const runeDetail=entry=>entry.count.toLocaleString()+' '+entry.name+(entry.count===1?'':'s')+
    (entry.verified?'':' (check stock)');
  if(runes.pouch&&runes.inside.length)add(runes.pouch,1,'Rune pouch',runes.inside.map(runeDetail).join(' · '));
  for(const stack of runes.outside)add(stack.name,1,'Rune stack',runeDetail(stack));
  const olm=encounter.id.startsWith('chambers_of_xeric')&&stage==='olm';
  const spirit=encounter.id.startsWith('tombs_of_amascut')&&stage==='spirit';
  if(olm){
    add('Overload (+)',1,'Raid supply','Get from a room drop or prepare before entering Olm.');
    add('Prayer enhance (+)',1,'Raid supply','Get from a room drop or prepare inside the raid.');
    supply(doseOrder(['Stamina potion']),1);
    const space=Math.max(0,28-[...items.values()].reduce((sum,item)=>sum+item.quantity,0));
    const restores=Math.min(3,Math.ceil(space/3));
    add('Revitalisation (+)',restores,'Raid supply');
    add('Xeric’s aid (+)',Math.min(7,space-restores),'Raid supply');
  }else if(spirit){
    add('Supplies bag',1,'Raid supply','Open the Helpful Spirit’s bag. Contents depend on your pack and raid settings.');
  }
  if(!olm){
    supply(bankImported?food:['Sharks','Karambwans','Food'],spirit?2:styles.length>2?4:8);
    supply(doseOrder(prayer),spirit?2:4);
    if(encounter.kind==='Raid'||[doom,'tzkal_zuk','sol_heredit'].includes(encounter.id)) supply(doseOrder(['Saradomin brew']),3);
  }
  if(!olm&&!spirit&&styles.some(style=>melee.has(style))&&(encounter.id!==doom||melee.has(primary))){
    const boost=doseOrder(['Divine super combat potion','Super combat potion']);
    if(boost.some(name=>stock(name)>0))supply(boost,1);
    else {supply(doseOrder(['Super attack']),1);supply(doseOrder(['Super strength']),1);}
  }
  if(styles.some(style=>rangedStyles.has(style))){
    if(!olm&&!spirit)supply(doseOrder(budget?['Ranging potion','Divine ranging potion']:['Divine ranging potion','Ranging potion']),1);
    const rangedSets=styles.filter(style=>rangedStyles.has(style)).map(style=>loadouts[style]);
    if(rangedSets.some(set=>weaponAmmo(set[0]?.item?.name,encounter.id,state.levels)&&!set.some(({slot})=>slot==='Ammo')))
      add('Compatible ammo',1,'Check bank');
  }
  if(!olm&&encounter.id.startsWith('chambers_of_xeric'))supply(doseOrder(['Stamina potion']),1);
  if([doom,'zulrah','vorkath'].includes(encounter.id))supply(doseOrder(['Extended anti-venom+','Anti-venom+','Anti-venom']),1);
  if(['vorkath','king_black_dragon'].includes(encounter.id))
    supply(doseOrder(['Extended super antifire','Super antifire potion','Extended antifire','Antifire potion']),1);
  if(['kril_tsutsaroth','scorpia','kalphite_queen'].includes(encounter.id))
    supply(doseOrder(['Antidote++','Superantipoison','Antipoison']),1);
  const exits=['Teleport to house','Varrock teleport','Lumbridge teleport','Falador teleport','Camelot teleport',
    'Ring of dueling(8)','Ring of dueling(7)','Ring of dueling(6)','Ring of dueling(5)','Ring of dueling(4)',
    'Ring of dueling(3)','Ring of dueling(2)','Ring of dueling(1)','Royal seed pod'];
  if(!olm)add(exits.find(name=>stock(name)>0)??'Teleport out',1,'Exit');
  return [...items.values()];
}

export function inventorySlots(items,quantities={}) {
  const packed=[];
  let total=0;
  for(const item of items){
    const count=quantities[item.name]??item.quantity;
    const cap=['Rune pouch','Rune stack'].includes(item.kind)||item.name==='Supplies bag'?1:28;
    const actual=Number.isInteger(count)?Math.max(0,Math.min(cap,count)):0;
    total+=actual;
    for(let i=0;i<actual&&packed.length<28;i++)packed.push(item);
  }
  return {slots:packed,total,extra:Math.max(0,total-28)};
}


export function parseGearEntry(text, owned, additionalNames=[]) {
  const canonical=new Map(uniqueEquipmentNames([...gearCatalog,...additionalNames]).map(name=>[gearKey(name),name]));
  const known=new Set(owned.map(gearKey));
  const aliases={
    whip:'Abyssal whip', fang:"Osmumten's fang", bowfa:'Bow of faerdhinen', blowpipe:'Toxic blowpipe',
    'keris sun':'Keris partisan of the sun', 'keris breach':'Keris partisan of breaching',
    'keris amascut':'Keris partisan of Amascut', 'keris corruption':'Keris partisan of corruption'
  };
  const added=[];
  const custom=[];
  for(const raw of text.split(/[\r\n,;\t]+/)){
    const typed=raw.trim().replace(/^[-*•]\s+/,'');
    if(!typed)continue;
    const inputKey=gearKey(typed);
    const matched=Object.hasOwn(aliases,inputKey)?aliases[inputKey]:canonical.get(inputKey);
    const item=matched??typed;
    const key=gearKey(item);
    if(!key||known.has(key)||item.length>100)continue;
    known.add(key);
    added.push(item);
    if(!matched)custom.push(item);
  }
  return {added,custom};
}


const upgradeNotes={
  'Helm of neitiznot':'55 Defence and The Fremennik Isles',
  'Neitiznot faceguard':'70 Defence, The Fremennik Exiles, and a Basilisk jaw',
  'Dragon defender':'60 Attack and Defence; Warriors’ Guild basement Cyclopes',
  'Avernic defender':'70 Attack and Defence; upgrade a Dragon defender with an Avernic defender hilt from Theatre of Blood'
};

export function gearProgression(encounter,style,loadout,attributes){
  if(style==='pickaxe')return [];
  const group=melee.has(style)?'melee':spellStyle.has(style)?'magic':'ranged';
  const worn=new Map(loadout.map(({slot,item})=>[slot,item?.name]));
  const weapon=worn.get('Weapon')??'';
  const head=/bowfa|faerdhinen/i.test(weapon)?['Crystal helm',...rankedArmour.ranged.Head]:rankedArmour[group].Head;
  const offhand=twoHanded(weapon)?[]:armour[group].Offhand??[];
  const preferredArmour={...armour[group],...rankedArmour[group]};
  const paths=[['Weapon',weaponCandidates(encounter,style,attributes).map(([name])=>name)],
    ['Head',head],...['Body','Legs','Feet','Ring'].map(slot=>[slot,preferredArmour[slot]]),['Offhand',offhand]];
  return paths.flatMap(([slot,path])=>{
    const distinct=[...new Set(path)];
    const current=worn.get(slot);
    const index=distinct.findIndex(name=>gearKey(name)===gearKey(current??''));
    if(!distinct.length||index===0||(current&&index<0))return [];
    const next=distinct[index<0?distinct.length-1:index-1];
    const note=upgradeNotes[next]??(defenderLevels[next]?
      defenderLevels[next]+' Attack and Defence; Warriors’ Guild':null);
    return [{slot,current,next,note}];
  });
}

