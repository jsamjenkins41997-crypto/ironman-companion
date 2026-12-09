const aliases = new Map([
  ['corrupted bowfa','Bow of faerdhinen (c)'],
  ['imbued god cape','Imbued saradomin cape'],
  ['god cape','Saradomin cape']
]);
const melee = new Set(['stab','slash','crush']);
const ranged = new Set(['light','ranged','heavy']);
const powered = new Map([
  ['trident of the seas',-5],['trident of the swamp',-2],['sanguinesti staff',0],['tumekens shadow',1],
  ['eye of ayak',-6],['bone staff',5]
]);
// Standard swords omitted from the calculator's equipment list. Bonuses are
// published in the OSRS Wiki Sword table and on the Dragon sword item page.
const standardSwords = [
  ['Bronze sword',4,3,5],['Steel sword',11,8,12],['Rune sword',38,26,39],['Dragon sword',65,55,63]
];
const fixedSpells = {
  'Iban Blast':25,'Ice Rush':16,'Ice Burst':22,'Ice Blitz':26,'Ice Barrage':30,
  'Inferior Demonbane':16,'Superior Demonbane':23,'Dark Demonbane':30
};
const spellTiers = {
  Strike:[2,[5,9,13],2], Bolt:[9,[23,29,35],1], Blast:[13,[47,53,59],1],
  Wave:[17,[65,70,75],1], Surge:[21,[85,90,95],1]
};

export function equipmentIndex(items,key){
  const byName=new Map();
  for(const item of items){
    const name=key(item.name);
    const current=byName.get(name);
    const rank=version=>/inactive|uncharged|broken/i.test(version)?3:
      /active|charged/i.test(version)?0:version?2:1;
    if(!current||rank(item.version??'')<rank(current.version??''))byName.set(name,item);
  }
  for(const [name,stab,slash,str] of standardSwords){
    if(byName.has(key(name)))continue;
    byName.set(key(name),{name,speed:4,offensive:{stab,slash,crush:-2,magic:0,ranged:0},
      defensive:{stab:0,slash:2,crush:1,magic:0,ranged:0},bonuses:{str,ranged_str:0,magic_str:0,prayer:0}});
  }
  return name=>byName.get(key(aliases.get(key(name))??name)) ??
    (key(name)==='corrupted bowfa'?byName.get(key('Bow of faerdhinen')):undefined);
}

function spellBase(spell,level){
  if(!spell)return null;
  if(Object.hasOwn(fixedSpells,spell))return fixedSpells[spell];
  const tier=spellTiers[spell.split(' ').at(-1)];
  if(!tier)return null;
  const [minimum,levels,increase]=tier;
  return minimum+levels.filter(required=>level>=required).length*increase;
}

export function setupMaxHit({levels,style,loadout,lookup,spells=[],targets=[],encounter,plannedDart}){
  const equipment=loadout.filter(({item})=>item);
  const name=equipment.find(entry=>entry.slot==='Weapon')?.item.name;
  const weapon=name?.toLowerCase().replace(/[’']/g,'');
  if(!weapon)return {reason:'Equip a weapon to estimate max hit.'};
  const hits=equipment.map(({item})=>({name:item.name,stats:lookup(item.name)}));
  const missing=hits.filter(({stats})=>!stats).map(({name})=>name);
  if(missing.length)return {reason:'Combat stats unavailable for '+missing.join(', ')+'.'};
  const total=stat=>hits.reduce((sum,{stats})=>sum+(stats.bonuses[stat]??0),0);
  const worn=new Set(equipment.map(({item})=>item.name.toLowerCase()));
  const base=(level,bonus)=>Math.floor(0.5+level*(64+bonus)/640);
  if(melee.has(style)){
    if(!Number.isFinite(levels.Strength))return {reason:'Strength level is missing.'};
    let hit=base(levels.Strength+8,total('str'));
    if(/^bone mace$/.test(weapon)&&encounter==='scurrius')hit+=10;
    return {hit,assumption:'Melee, neutral stance'};
  }
  if(ranged.has(style)){
    if(!Number.isFinite(levels.Ranged))return {reason:'Ranged level is missing.'};
    const isBlowpipe=weapon==='toxic blowpipe';
    const dart=isBlowpipe&&plannedDart?lookup(plannedDart):null;
    if(/blowpipe|atlatl/.test(weapon)&&!dart)return {reason:'Confirm the loaded darts to calculate max hit for this weapon.'};
    if(/bow|crossbow/.test(weapon)&&!/bowfa|faerdhinen|crystal bow/.test(weapon)&&
      !equipment.some(({slot,item})=>slot==='Ammo'&&/arrow|bolt/.test(item.name.toLowerCase())))
      return {reason:'Equip compatible ammo to estimate max hit.'};
    const elite=['void ranger helm','elite void top','elite void robe','void knight gloves'].every(item=>worn.has(item));
    const regular=['void ranger helm','void knight top','void knight robe','void knight gloves'].every(item=>worn.has(item));
    let hit=base(Math.floor((levels.Ranged+8)*(elite?1.125:regular?1.1:1)),total('ranged_str')+(dart?.bonuses.ranged_str??0));
    if(/bowfa|faerdhinen|crystal bow/.test(weapon)){
      const pieces=[['crystal helm',1],['crystal legs',2],['crystal body',3]];
      const bonus=pieces.reduce((sum,[item,value])=>sum+(worn.has(item)?value:0),0);
      hit=Math.floor(hit*(40+bonus)/40);
    }
    if(weapon==='scorching bow'&&encounter!=='duke_sucellus'&&targets.length&&targets.every(row=>row.attributes?.includes('demon')))
      hit=Math.floor(hit*13/10);
    if(weapon==='bone shortbow'&&encounter==='scurrius')hit+=10;
    return {hit,assumption:dart?'Rapid stance if loaded with '+plannedDart.toLowerCase()+'s':'Ranged, rapid stance'};
  }
  if(!Number.isFinite(levels.Magic))return {reason:'Magic level is missing.'};
  if(weapon==='bone staff'&&encounter!=='scurrius'&&!targets.some(row=>row.attributes?.includes('rat')))
    return {reason:'The bone staff can only attack rats with its built-in spell.'};
  const spell=spells.find(entry=>entry.style===style)?.name;
  const spellHit=weapon==='warped sceptre'?Math.floor((8*levels.Magic+96)/37):
    powered.has(weapon)?Math.floor(levels.Magic/3)+powered.get(weapon):spellBase(spell,levels.Magic);
  if(spellHit===null)return {reason:'This spell or powered weapon needs a verified damage formula.'};
  const multiplier=weapon==='tumekens shadow'?(encounter?.startsWith('tombs_of_amascut')?4:3):1;
  const damage=Math.min(100,total('magic_str')*multiplier);
  let hit=Math.floor(spellHit*(1+damage/100));
  const element=spell?.startsWith('Wind ')?'air':spell?.split(' ')[0].toLowerCase();
  const weakness=targets[0]?.weakness;
  if(weakness&&weakness.element===element&&targets.every(row=>row.weakness?.element===element&&row.weakness?.severity===weakness.severity))
    hit+=Math.floor(spellHit*weakness.severity/100);
  return {hit,assumption:spell??'Powered spell'};
}
