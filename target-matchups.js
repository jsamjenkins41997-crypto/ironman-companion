const dataset='https://raw.githubusercontent.com/weirdgloop/osrs-dps-calc/main/cdn/json/monsters.json';
export const targetSource='https://github.com/weirdgloop/osrs-dps-calc/blob/main/cdn/json/monsters.json';
let catalogRequest;
const key = name=>String(name).toLowerCase().replace(/[^a-z0-9]/g,'');
const targetNames={
  tztok_jad:['TzTok-Jad'],tzkal_zuk:['TzKal-Zuk'],sol_heredit:['Sol Heredit'],
  barrows_chests:['Ahrim the Blighted','Dharok the Wretched','Guthan the Infested',
    'Karil the Tainted','Torag the Corrupted','Verac the Defiled'],
  lunar_chests:['Blood Moon','Blue Moon','Eclipse Moon'],mimic:['The Mimic','Mimic'],
  nightmare:['The Nightmare'],phosanis_nightmare:["Phosani's Nightmare"],
  grotesque_guardians:['Dusk','Dawn'],
  the_royal_titans:['Branda the Fire Queen','Eldric the Ice King']
};
const roomNames={
  'Great Olm':['Great Olm'],
  'Guardians':['Guardian (Chambers of Xeric)'], 'Tightrope':['Deathly ranger','Deathly mage'],
  'Skeletal Mystics':['Skeletal Mystic'],'Lizardman Shamans':['Lizardman shaman (Chambers of Xeric)'],
  'Muttadiles':['Muttadile'],'Maiden of Sugadinti':['The Maiden of Sugadinti'],
  'Bork and the Smorks':['Bork','The Smorks'],'Dagon’hai Trio':["Dagon'hai Elder","Dagon'hai Monk"],
  'Vanguards':['Vanguard'], 'Nylocas':['Nylocas Vasilias'],
  'Wardens':['Elidinis’ Warden','Tumeken’s Warden'], 'Kephri':['Kephri'],
  'Ba-Ba':['Ba-Ba'], 'Corrupted Scavenger':[], 'Jewelled Crabs':[]
};
export const defenceTypes = [
  ['stab','Stab'],['slash','Slash'],['crush','Crush'],['magic','Magic'],
  ['light','Light ranged'],['standard','Standard ranged'],['heavy','Heavy ranged']
];

export function loadTargetCatalog(){
  catalogRequest??=fetch(dataset,{credentials:'omit',signal:AbortSignal.timeout(12000)})
    .then(response=>{
      if(!response.ok)throw Error('Target catalog unavailable');
      return response.json();
    }).then(rows=>{
      if(!Array.isArray(rows)||!rows.length)throw Error('Target catalog unavailable');
      const byName=new Map();
      for(const row of rows){
        if(!row.name||!row.defensive)continue;
        const name=key(row.name);
        const matches=byName.get(name)??[];
        matches.push(row);
        byName.set(name,matches);
      }
      return byName;
    }).catch(error=>{catalogRequest=undefined;throw error;});
  return catalogRequest;
}

export function encounterTargets(catalog,entry,room){
  if(!catalog)return [];
  const names=room?(roomNames[room]??[room]):(targetNames[entry.id]??[entry.name,entry.id]);
  const matches=[...new Set(names.map(key))].flatMap(name=>catalog.get(name)??[]);
  const postQuest=matches.filter(row=>row.version?.toLowerCase()==='post-quest');
  return postQuest.length&&entry.id==='vorkath'?postQuest:matches;
}

export function preferredTargetStyle(targets,preferred,available){
  if(!targets.length)return preferred;
  if(['stab','slash','crush'].includes(preferred)){
    if(targets.some(row=>row.attributes?.some(attribute=>['demon','dragon','kalphite','rat'].includes(attribute))))return preferred;
    const options=[preferred,...['stab','slash','crush'].filter(style=>style!==preferred)]
      .filter(style=>available.has(style)&&targets.every(row=>Number.isFinite(row.defensive[style])));
    const score=style=>targets.reduce((sum,row)=>sum+row.defensive[style],0);
    // Use a subtype only when every matched phase agrees. Strategy prescriptions
    // and phases that disagree keep their curated starting style.
    const ranked=options.filter(style=>targets.every(row=>row.defensive[style]<=row.defensive[preferred]))
      .sort((a,b)=>score(a)-score(b));
    return ranked[0]??preferred;
  }
  if(preferred==='magic'){
    const element=targets[0].weakness?.element;
    if(available.has(element)&&targets.every(row=>row.weakness?.element===element))return element;
  }
  if(preferred==='ranged'){
    const matches=['light','heavy'].filter(style=>available.has(style)&&targets.every(row=>
      Number.isFinite(row.defensive[style])&&row.defensive[style]<row.defensive.standard));
    if(matches.length===1)return matches[0];
  }
  return preferred;
}

export function encounterPhaseStyle(encounter,target,preferred,available){
  const phase=target?.version?.toLowerCase()??'';
  let alternate, reason;
  if(encounter==='zulrah'){
    if(/tanzanite|blue/.test(phase)){
      alternate='ranged';
      reason='Use the ranged switch during the tanzanite form.';
    }else if(/serpentine|magma|green|red/.test(phase)){
      alternate='magic';
      reason='Use magic against the serpentine or magma form.';
    }
  }
  if(encounter==='kalphite_queen'){
    if(phase==='airborne'){
      alternate='ranged';
      reason='Use your ranged switch on the airborne form, or use a supported flinch method.';
    }else if(phase==='grounded'){
      alternate='crush';
      reason='Use melee on the grounded form. Compare a Keris partisan or another strong crush option.';
    }
  }
  if(encounter==='grotesque_guardians'&&target){
    alternate=target.name==='Dawn'?'ranged':'slash';
    reason=target.name==='Dawn'?'Use a ranged switch for Dawn.':'Attack Dusk with your melee weapon.';
  }
  return {style:available.has(alternate)?alternate:preferred,reason};
}

export function raidPhaseAdvice(room,target){
  const phase=target.version?.toLowerCase()??'';
  if(room==='Great Olm'){
    if(phase.includes('left claw'))return {style:'slash',reason:'Use melee on the left claw. Dragon hunter lance is a strong four-tick option if you have it.'};
    if(phase.includes('right claw'))return {style:'magic',reason:'Use magic on the right claw. Confirm your spell or staff charges before entering.'};
    if(phase.includes('head'))return {style:'ranged',reason:'Use ranged on the head in the final phase.'};
  }
  if(room==='Wardens'&&phase==='core-ejected')
    return {style:'stab',reason:'Attack the exposed core with melee. Plan special attack energy for the core.'};
  if(room==='Verzik Vitur'&&/phase (?:1|one)|^p1\b/.test(phase))
    return {reason:'Use the room-provided Dawnbringer for Verzik’s first phase, according to your team rotation.'};
  return {};
}
