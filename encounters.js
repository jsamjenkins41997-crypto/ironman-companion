// Style suggestions are practical starting points. Each entry links to its encounter guide.
export const styleNames={stab:'Stab melee',slash:'Slash melee',crush:'Crush melee',ranged:'Ranged',heavy:'Crossbow ranged',light:'Light ranged',magic:'Magic',air:'Air spells',water:'Water spells',fire:'Fire spells',earth:'Earth spells',freeze:'Ancient Magicks freezes',pickaxe:'Pickaxe'};
const rooms = entries=>entries.map(([name,styles,tip])=>({name,styles:styles.split(' ').filter(Boolean),tip}));
const chambers=rooms([
 ['Great Olm','slash magic ranged','Bring melee and magic for the hands and ranged for the head. Confirm your team role.'],
 ['Tekton','crush','A defence-reduction special can help.'],['Vasa Nistirio','ranged stab','Range Vasa and stab the healing crystal.'],
 ['Vespula','ranged fire','Attack the portal. Check the prayer restoration your method needs.'],
 ['Skeletal Mystics','ranged','Consider Salve amulet(ei) if owned.'],['Lizardman Shamans','ranged','Pack antipoison.'],
 ['Muttadiles','ranged','Keep supplies for the large Muttadile and follow the team’s tree plan.'],['Vanguards','stab ranged magic','Balance damage to avoid a health reset.'],
 ['Guardians','pickaxe','Set your pickaxe to crush. An iron pickaxe spawns in the room.'],['Ice Demon','fire','Pack fire runes. Light the braziers first.'],
 ['Tightrope','ranged','Range the guards if clearing the puzzle.'],['Jewelled Crabs','stab ranged magic','Change crab colours with style switches. A hammer is available in the room.'],
 ['Corrupted Scavenger','','This is a Thieving puzzle. Use the room’s supplies.']
]);
const theatre=rooms([
 ['Maiden of Sugadinti','slash ranged freeze','If assigned freezer, bring Ancient Magicks and your spell runes.'],
 ['Pestilent Bloat','slash','Attack during the down phase. Consider Salve amulet(e).'],['Nylocas','slash ranged magic','Pack fast switches for all three styles.'],
 ['Sotetseg','slash ranged','Coordinate maze and damage sharing.'],['Xarpus','ranged slash','Ranged gives learners room to move.'],
 ['Verzik Vitur','slash ranged','Follow the phase-one staff rotation. Bring a poison or venom option for the purple Nylocas.']
]);
const tombs=rooms([
 ['Akkha','stab ranged magic','Switch styles as protection rotates.'],['Ba-Ba','stab ranged','Use ranged for boulders.'],
 ['Kephri','stab','Coordinate how to handle swarms and scarabs.'],['Zebak','ranged','Keep an escape route around poison.'],
 ['Wardens','stab ranged magic','Plan for the protected Warden, melee core, and final phases.']
]);
const archive=rooms([
 ['Archive Guardian','crush heavy fire','Coordinate elemental damage and defence reduction.'],
 ['Ezekiel','crush','Position the boss for the swords.'],['Bork and the Smorks','crush ranged','Keep a ranged switch.'],
 ['Dreadnoth the Jellied','ranged magic','Check the spell switch for your role.'],['Moia','magic ranged','Check spellbook and team roles.'],
 ['Xarth','crush ranged','Coordinate the pillars.'],['Dagon’hai Trio','magic ranged','Coordinate target order and spellbook.'],
 ['Ocellus','ranged crush earth','Check phase roles and who charges the guardians.']
]);
const raids={
 chambers_of_xeric:['Chambers of Xeric',chambers,'Chambers_of_Xeric/Strategies'],
 chambers_of_xeric_challenge_mode:['Chambers of Xeric (Challenge Mode)',chambers,'Chambers_of_Xeric/Challenge_Mode/Strategies'],
 theatre_of_blood:['Theatre of Blood',theatre,'Theatre_of_Blood/Strategies'],
 theatre_of_blood_hard_mode:['Theatre of Blood (Hard Mode)',theatre,'Theatre_of_Blood/Hard_Mode'],
 tombs_of_amascut:['Tombs of Amascut',tombs,'Tombs_of_Amascut/Strategies'],
 tombs_of_amascut_expert:['Tombs of Amascut (Expert)',tombs,'Tombs_of_Amascut/Strategies'],
 the_fractured_archive:['The Fractured Archive',archive,'The_Fractured_Archive/Strategies']
};
const byStyle={
 slash:'abyssal_sire dagannoth_supreme duke_sucellus grotesque_guardians hespori lunar_chests shellbane_gryphon skotizo the_royal_titans thermonuclear_smoke_devil vardorvis yama',
 stab:'corporeal_beast giant_mole',
 crush:'amoxliatl araxxor calvarion cerberus kalphite_queen mad_angel maggot_king nightmare phosanis_nightmare sarachnis spindel the_hueycoatl venenatis vetion',
 ranged:'alchemical_hydra callisto chaos_elemental chaos_fanatic commander_zilyana dagannoth_prime doom_of_mokhaiotl general_graardor kreearra kril_tsutsaroth phantom_muspah sol_heredit the_leviathan tzkal_zuk tztok_jad',
 heavy:'king_black_dragon nex vorkath',
 magic:'artio crazy_archaeologist dagannoth_rex deranged_archaeologist kraken scorpia the_whisperer zulrah',
 air:'barrows_chests',
 inside:'tempoross the_gauntlet the_corrupted_gauntlet wintertodt zalcano',
 any:'brutus bryophyta mimic obor scurrius'
};
const names={barrows_chests:'Barrows',lunar_chests:'Perilous Moons',tzkal_zuk:'Inferno / TzKal-Zuk',tztok_jad:'Fight Caves / TzTok-Jad',sol_heredit:'Fortis Colosseum / Sol Heredit',calvarion:'Calvar’ion',vetion:'Vet’ion',kreearra:'Kree’arra',kril_tsutsaroth:'K’ril Tsutsaroth',phosanis_nightmare:'Phosani’s Nightmare',mimic:'The Mimic'};
const tips={
 scurrius:'Rat bone weapons add 10 to max hit against rats and avoid the usual attack delay on summoned giant rats.',
 abyssal_sire:'Bring a shadow spell for the respiratory systems.',alchemical_hydra:'Lead Hydra through the vents and bring Slayer protection.',
 amoxliatl:'Fast multi-hit crush is useful against its low flat armour.',bryophyta:'Bring an axe or secateurs for growthlings.',
 corporeal_beast:'Use a Corporeal Beast-appropriate spear. Most weapons deal reduced damage.',
 barrows_chests:'Use Wind spells for the brothers’ air weakness. Bring a ranged switch for Ahrim and restore prayer between fights.',
 artio:'Bring a freeze option and limit Wilderness risk.',scorpia:'Bring a freeze option and limit Wilderness risk.',
 duke_sucellus:'Make the poison needed to start the encounter.',grotesque_guardians:'Bring a ranged switch for Dawn.',
 hespori:'Bring a fast switch for the flowers.',kalphite_queen:'Bring a ranged or magic switch for the second form.',
 lunar_chests:'Choose the attack style for each moon. Make supplies in the dungeon.',
 nightmare:'Pack a magic switch for pillars.',phosanis_nightmare:'Pack a magic switch for pillars.',
 shellbane_gryphon:'Check your armour weight and bring a Tortugan shield if available.',
 doom_of_mokhaiotl:'Pack switches for larvae on deeper delves.',the_leviathan:'Plan an Ancient Magicks stun switch.',
 the_royal_titans:'Bring a ranged switch for the sections fought at distance.',
 sol_heredit:'This ranged setup is for the waves. Use melee for Sol himself.',
 the_gauntlet:'Gather resources and craft your gear inside. Bank gear cannot enter.',
 the_corrupted_gauntlet:'Gather resources and craft your gear inside. Bank gear cannot enter.',
 tempoross:'Bring fishing tools as needed. Use arena supplies.',wintertodt:'Plan warm clothing and warmth recovery.',
 zalcano:'Bring an eligible pickaxe or use available tools. Refine tephra before mining the boss.',
 yama:'Bring magic for the Judge or for learning Yama. Confirm your phase plan.',
 vorkath:'Bring dragonfire protection and a Crumble Undead switch.',
 king_black_dragon:'Bring dragonfire protection.',zulrah:'Bring a ranged switch if using rotations that call for it. Plan venom protection.'
};
export const extraStyles={abyssal_sire:['magic'],barrows_chests:['ranged'],grotesque_guardians:['ranged'],kalphite_queen:['ranged'],nightmare:['magic'],phosanis_nightmare:['magic'],the_leviathan:['freeze'],the_royal_titans:['ranged'],sol_heredit:['slash'],yama:['magic'],zulrah:['ranged']};
const title=id=>id.replaceAll('_',' ').replace(/\b\w/g,m=>m.toUpperCase());
export function bossDirectory(kc={}){
 const list=Object.entries(byStyle).flatMap(([style,ids])=>ids.split(' ').map(id=>({id,name:names[id]??title(id),style,tip:tips[id],kind:'Boss'})));
 list.push(...Object.entries(raids).map(([id,[name,rooms,source]])=>({id,name,rooms,source,kind:'Raid'})));
 const known=new Set(list.map(e=>e.id));
 for(const id of Object.keys(kc))if(!known.has(id))list.push({id,name:title(id),style:'any',kind:'Boss'});
 return list.sort((a,b)=>a.name.localeCompare(b.name));
}
export function guideUrl(entry){
 const pages={scurrius:'Scurrius/Strategies',tzkal_zuk:'Inferno/Strategies',tztok_jad:'TzHaar_Fight_Cave/Strategies',sol_heredit:'Fortis_Colosseum/Strategies',doom_of_mokhaiotl:'Doom_of_Mokhaiotl/Strategies'};
 const page=entry.source??pages[entry.id];
 return page?'https://oldschool.runescape.wiki/w/'+page:'https://oldschool.runescape.wiki/w/Special:Search?search='+encodeURIComponent(entry.name+' strategy');
}
export const objectiveBoss={Colosseum:'sol_heredit',Doom:'doom_of_mokhaiotl',ToA:'tombs_of_amascut',CoX:'chambers_of_xeric',Inferno:'tzkal_zuk','Smoke devils':'thermonuclear_smoke_devil',Araxxor:'araxxor',Yama:'yama',Graardor:'general_graardor',Zulrah:'zulrah',Hydra:'alchemical_hydra','K’ril':'kril_tsutsaroth',ToB:'theatre_of_blood',Cerberus:'cerberus',Muspah:'phantom_muspah',Zilyana:'commander_zilyana',Vardorvis:'vardorvis'};

const approachable = new Set(['scurrius','brutus','obor','bryophyta','giant_mole','barrows_chests','hespori','tempoross','wintertodt']);
const demanding = new Set([
  'alchemical_hydra','araxxor','callisto','corporeal_beast','doom_of_mokhaiotl','nex',
  'nightmare','phosanis_nightmare','phantom_muspah','sol_heredit','the_corrupted_gauntlet',
  'the_leviathan','the_whisperer','tzkal_zuk','vardorvis','venenatis','yama','zulrah'
]);
const reasons = {
  scurrius:'A good place to learn prayer switches and dodging. Rune armour and a rune scimitar are viable before you earn a rat bone weapon.',
  barrows_chests:'The crypt fights are short. Plan for prayer drain and bring a switch for Ahrim.',
  obor:'The fight is short, but knockback can punish poor positioning.',
  the_gauntlet:'You make the equipment inside. Practise the prep route and prayer changes.',
  the_corrupted_gauntlet:'Tighter prep and harder Hunllef attacks make mistakes more costly.',
  corporeal_beast:'Damage reduction and heavy hits reward suitable weapons, supplies, and a team plan.',
  tzkal_zuk:'The long wave run and shield management make mistakes costly.',
  sol_heredit:'Learn wave stacks, terrain, and Sol’s movement before trying fast clears.',
  doom_of_mokhaiotl:'Start on early delves to learn movement. Later delves add switch and supply pressure.'
};

export function learningDifficulty(entry, level) {
  if(entry.id.startsWith('tombs_of_amascut')){
    if(level>=300)return {label:'Difficult',note:'Expert mechanics and higher enemy stats punish mistakes. A lower invocation is a useful practice run.'};
    if(level>=150)return {label:'Moderate',note:'Normal mode adds pressure. Practise the mechanics in Entry if your gear or supplies make learning slow.'};
    return {label:'Approachable',note:'Entry is a good learning mode with basic switches, food, and an untimed run.'};
  }
  if(entry.id==='chambers_of_xeric_challenge_mode')return {label:'Difficult',note:'The fixed route tests every room and adds pressure at Olm.'};
  if(entry.id==='chambers_of_xeric')return {label:'Difficult solo',note:'A learner team can make a normal scout more manageable. You can bring basic switches and prepare supplies inside.'};
  if(entry.id.startsWith('theatre_of_blood'))return {label:'Difficult',note:'Start in Entry Mode to practise roles, equipment switches, and the fixed room order.'};
  if(entry.id==='the_fractured_archive')return {label:'Difficult',note:'Practice with a team. Assign styles and branch encounters before starting.'};
  if(approachable.has(entry.id))return {label:'Approachable',note:reasons[entry.id]??'Expect a shorter learning curve. Bring affordable supplies and learn the main mechanic.'};
  if(demanding.has(entry.id))return {label:'Difficult',note:reasons[entry.id]??'Expect several mechanics and longer fights with budget gear. Learn one phase at a time.'};
  return {label:'Moderate',note:reasons[entry.id]??'Allow time to learn attacks, prayer switches, and positioning. A basic matchup weapon can still be useful.'};
}
