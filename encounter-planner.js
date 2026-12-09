import { bossDirectory, extraStyles, guideUrl, learningDifficulty, styleNames } from './encounters.js';
import { buildLoadout, gearKey, gearProgression, inventoryPlan, inventorySlots, kerisPlan, loggedGear, matchupEffects, parseGearEntry, parseTempleLog, percentageChange, templeUrl, tripInventory, weaponAmmo, weaponSuggestions } from './loadouts.js';
import { bankItems, equipmentOwned, equipmentSource, itemWikiUrl, loadItemCatalog, parseBankExport, searchItems } from './item-catalog.js';
import { equipmentIndex, setupMaxHit } from './combat-preview.js';
import { defenceTypes, encounterPhaseStyle, encounterTargets, loadTargetCatalog, preferredTargetStyle, raidPhaseAdvice, targetSource } from './target-matchups.js';
import { raidSupplyPlan, runePlans, stockedBlowpipeDart, tripStock } from './trip-stock.js';

import { coxScout, invocations, raidLevel, raidTier, recommendToa, setInvocation, toaPresets } from './raid-advice.js';

function labelledSelect(parent,label,entries,value,handler){
  const control=input(parent,label,'select');
  for(const [key,name] of entries)option(control,key,name);
  control.value=value;
  control.onchange=()=>handler(control.value);
  return control;
}

function bullets(parent,items){
  const list=element(parent,'ul','');
  for(const item of items)element(list,'li',item);
}

function renderCoxAdvice(parent,state,entry,planner){
  const details=element(parent,'details','');
  details.open=true;
  element(details,'summary','Scout a CoX layout');
  const challenge=entry.id==='chambers_of_xeric_challenge_mode';
  const preferences=planner.cox??={comfort:'learn',team:'solo'};
  if(!challenge){
    labelledSelect(details,'Party',['solo','team'].map(key=>[key,key==='solo'?'Solo':'Team']),preferences.team,value=>{
      preferences.team=value;
      refresh();
    });
    labelledSelect(details,'Run goal',[['learn','First clears and supplies'],['repeat','Repeat clears']],preferences.comfort,value=>{
      preferences.comfort=value;
      refresh();
    });
  }
  const body=element(details,'div','');
  function refresh(){
    const chosen=[...(planner.rooms[entry.id]??[])];
    const advice=coxScout({
      comfort:preferences.comfort,team:preferences.team,roomNames:chosen,challenge,
      hasCrush:!!buildLoadout(state,entry.id,'crush')[0].item,
      hasStab:!!buildLoadout(state,entry.id,'stab')[0].item,
      canMakeOverload:(state.levels?.Herblore??0)>=90
    });
    body.replaceChildren();
    element(body,'h3',advice.mode);
    element(body,'p','CoX uses party scaling instead of invocation levels. '+advice.note);
    if(!challenge){
      for(const [label,rooms] of [['Look for',advice.lookFor],['Rescout or learn later',advice.skip]]){
        element(body,'h4',label);
        bullets(body,Object.entries(rooms).map(([name,hint])=>name+' · '+hint));
      }
      if(advice.selectedRisk.length)element(body,'p','In your scout: '+advice.selectedRisk.join(', ')+'. Allow time to practise or rescout.');
    }
    element(body,'p',advice.supply);
  }
  refresh();
  return refresh;
}

function renderToaAdvice(parent,state,entry,planner){
  const details=element(parent,'details','');
  details.open=true;
  element(details,'summary','Invocation planner');
  const settings=planner.toa??={comfort:'auto',ids:null,preset:null};
  const normalKc=Math.max(0,state.kc?.tombs_of_amascut??0);
  const expertKc=Math.max(0,state.kc?.tombs_of_amascut_expert??0);
  const hasStab=buildLoadout(state,entry.id,'stab')[0].item||kerisPlan(state,entry.id);
  const ready=Boolean(hasStab&&['ranged','magic'].every(style=>buildLoadout(state,entry.id,style)[0].item));
  const recommend=()=>recommendToa({kc:Math.max(normalKc,expertKc),ready,comfort:settings.comfort});
  const getPreset=id=>toaPresets.find(preset=>preset.id===id);
  function load(id){
    const preset=getPreset(id);
    settings.preset=id;
    settings.ids=[...preset.ids];
  }
  if(!settings.ids)load(recommend());
  labelledSelect(details,'Raid experience',[
    ['auto','Use tracked completions'],['first','Learning the rooms'],['entry','Comfortable in entry mode'],
    ['normal','Comfortable at 150'],['expert','Ready to try 300'],['insanity','Practised Insanity']
  ],settings.comfort,value=>{
    settings.comfort=value;
    load(recommend());
    refresh();
  });
  element(details,'small','Tracked clears · ToA: '+normalKc.toLocaleString()+' · Expert: '+expertKc.toLocaleString()+'. '+(ready?'Your tracked gear covers all three styles.':'Lower gear can work. Missing or untracked style switches may mean longer kills and more supplies.'));
  const selector=labelledSelect(details,'Invocation preset',[['custom','Custom'],...toaPresets.map(preset=>[
    preset.id,raidLevel(preset.ids)+' · '+preset.name
  ])],settings.preset,value=>{
    if(value==='custom')settings.preset=value;else load(value);
    refresh();
  });
  const headline=element(details,'h3','');
  const difficulty=element(details,'p','');
  const note=element(details,'p','');
  const summary=element(details,'p','');
  summary.setAttribute('role','status');
  const edit=element(details,'details','');
  element(edit,'summary','Edit invocations');
  const toggles=new Map();
  let group=null;
  let category;
  for(const invocation of invocations){
    if(invocation.category!==category){
      category=invocation.category;
      group=element(edit,'fieldset','');
      element(group,'legend',category);
    }
    const label=element(group,'label','');
    label.className='check-row';
    const toggle=element(label,'input','');
    toggle.type='checkbox';
    element(label,'span',invocation.name+' (+'+invocation.points+')');
    element(group,'small',invocation.hint);
    toggles.set(invocation.id,toggle);
    toggle.onchange=()=>{
      settings.ids=setInvocation(settings.ids,invocation.id,toggle.checked);
      settings.preset='custom';
      refresh();
    };
  }
  function refresh(){
    const level=raidLevel(settings.ids);
    const suggested=getPreset(recommend());
    headline.textContent='Raid level '+level+' · '+raidTier(level);
    const learning=learningDifficulty(entry,level);
    difficulty.textContent='For new players: '+learning.label+'. '+learning.note;
    selector.value=settings.preset;
    for(const [id,toggle] of toggles)toggle.checked=settings.ids.includes(id);
    note.textContent=(getPreset(settings.preset)?.note??'Custom invocation set.')+' Recommended starting point: '+raidLevel(suggested.ids)+' · '+suggested.name+'.';
    const active=invocations.filter(invocation=>settings.ids.includes(invocation.id));
    summary.textContent=active.length?'Enable in game: '+active.map(invocation=>invocation.name+' (+'+invocation.points+')').join(', ')+'.':'Leave all invocations off in game.';
  }
  refresh();
}
function otherRaidAdvice(parent,entry,kc){
 const details=element(parent,'details','');
 element(details,'summary','Suggested raid mode and route');
 if(entry.id.startsWith('theatre_of_blood')){
   element(details,'p',entry.id.endsWith('hard_mode')
     ?'Practise regular clears with your team before attempting Hard Mode. Confirm freezer and Nylocas roles.'
     :kc?'Use Regular with a learner-friendly team if your Entry clears are consistent. Learn the fixed room order and role calls.'
       :'Try Entry Mode to practise the fixed room order and Verzik before a Regular raid.');
 }else{
   element(details,'p','Start with Archive Guardian and end with Ocellus. Choose one branch encounter at each middle junction. For learner trips, pick the branch your group already knows and check that everyone has its required style switches.');
 }
}

const anyStyles=['crush','ranged','magic'];
function element(parent,tag,text){
  const item=document.createElement(tag);
  if(text)item.textContent=text;
  parent.append(item);
  return item;
}
function input(parent,label,type){
  const wrapper=element(parent,'label',label);
  return element(wrapper,type==='select'?'select':'input');
}
function option(select,value,label){
  const e=element(select,'option',label);
  e.value=value;
}
function check(parent,label,checked,onChange){
  const row=element(parent,'label','');
  row.className='check-row';
  const box=element(row,'input','');
  box.type='checkbox';
  box.checked=checked;
  element(row,'span',label);
  box.onchange=()=>onChange(box.checked);
}
function action(parent,label,callback){
  const button=element(parent,'button',label);
  button.type='button';
  button.onclick=callback;
  return button;
}
function link(parent,label,href){
  const a=element(parent,'a',label);
  a.href=href;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}
function formatPercent(value){
  return (value>0?'+':'')+new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(value)+'%';
}
const gearSlots = [
  ['Head',2,1],['Cape',1,2],['Neck',2,2],['Ammo',3,2],
  ['Weapon',1,3],['Body',2,3],['Offhand',3,3],
  ['Legs',2,4],['Hands',1,5],['Feet',2,5],['Ring',3,5]
];

function slotReadout(panel,text){
  const readout=element(panel,'div','');
  readout.className='slot-readout';
  const status=element(readout,'p',text);
  status.setAttribute('role','status');
  const wiki=link(readout,'View item on the OSRS Wiki','');
  wiki.hidden=true;
  const stats=element(readout,'div','');
  return {status,wiki,stats};
}

function selectSlot(layout,button,readout,text,name){
  for(const old of layout.querySelectorAll('[aria-pressed=true]'))old.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  readout.status.textContent=text;
  const url=itemWikiUrl(name);
  readout.wiki.hidden=!url;
  if(url)readout.wiki.href=url;
  else readout.wiki.removeAttribute('href');
  readout.stats.replaceChildren();
  if(!name)return;
  const effect=itemEffect(name);
  if(effect)element(readout.stats,'p',effect);
  const target=element(readout.stats,'div','');
  getEquipmentIndex().then(lookup=>{
    if(!target.isConnected)return;
    const item=lookup(name);
    if(item)drawItemStats(target,item);
  }).catch(()=>{});
}

let equipmentRequest;
function getEquipmentIndex(){
  equipmentRequest??=loadItemCatalog().then(items=>equipmentIndex(items,gearKey)).catch(error=>{
    equipmentRequest=undefined;
    throw error;
  });
  return equipmentRequest;
}

function itemEffect(name){
  const value=name.toLowerCase();
  if(/bone (mace|staff|shortbow)/.test(value))return 'Ratbane adds 10 max hit against rats.';
  if(/scorching bow|emberlight|arclight|darklight/.test(value))return 'Demonbane increases effectiveness against susceptible demons.';
  if(value==='purging staff')return 'Boosts Demonbane spells and extends Mark of Darkness.';
  if(/dragon hunter/.test(value))return 'Dragonbane boosts effectiveness against draconic targets.';
  if(/keris/.test(value))return 'Keris weapons gain damage against susceptible kalphites and scarabs. Fitted gems have separate effects.';
  if(/bowfa|faerdhinen/.test(value))return 'Generates its own arrows. Crystal armour boosts its accuracy and damage.';
  if(/blessing/.test(value))return 'Worn in the ammo slot. Check its Prayer bonus and God Wars affiliation.';
  if(/divine rune pouch/.test(value))return 'Stores four rune types, up to 16,000 of each.';
  if(/rune pouch/.test(value))return 'Stores three rune types, up to 16,000 of each.';
  if(/overload/.test(value))return 'CoX raid potion. Boosts combat stats and refreshes the boost while active.';
  if(/revitalisation|super restore/.test(value))return 'Restores Prayer and reduced stats.';
  if(/xeric.s aid|saradomin brew/.test(value))return 'Heals and boosts Defence while lowering other combat stats.';
  if(/prayer enhance/.test(value))return 'CoX raid potion. Restores Prayer over time.';
  if(/prayer potion/.test(value))return 'Restores Prayer points.';
  return '';
}

function slotItem(button,name,detail){
  element(button,'span',name??'Empty').className='slot-item-name';
  if(!name)return;
  let tooltip;
  button.onpointerenter=async event=>{
    if(event.pointerType==='touch')return;
    tooltip=element(button,'span','');
    tooltip.className='slot-hover';
    tooltip.setAttribute('aria-hidden','true');
    element(tooltip,'strong',name);
    const effect=detail||itemEffect(name);
    if(effect)element(tooltip,'span',effect);
    const box=button.getBoundingClientRect();
    tooltip.style.left=Math.max(8,Math.min(box.left,window.innerWidth-288))+'px';
    tooltip.style.top=(box.bottom+8)+'px';
    const shown=tooltip;
    try{
      const item=(await getEquipmentIndex())(name);
      if(tooltip===shown&&item){
        const bonuses=damageStats.map(([key,label])=>label+' '+(item.bonuses[key]??0)+(key==='magic_str'?'%':''));
        element(shown,'span',bonuses.join(' · '));
        element(shown,'span',attackStats.map(([key,label])=>label+' '+item.offensive[key]+'/'+item.defensive[key]).join(' · '));
        if(item.speed>0)element(shown,'span','Base speed '+item.speed+' ticks');
      }
    }catch{}
    if(tooltip===shown&&shown.getBoundingClientRect().bottom>window.innerHeight){
      shown.style.top='auto';
      shown.style.bottom=(window.innerHeight-box.top+8)+'px';
    }
  };
  button.onpointerleave=()=>{
    tooltip?.remove();
    tooltip=undefined;
  };
}

function equipmentPanel(parent,style,loadout,upgrades){
  const panel=element(parent,'div','');
  panel.className='slot-panel';
  element(panel,'div','Equipment · '+styleNames[style]).className='slot-title';
  const layout=element(panel,'div','');
  layout.className='gear-layout';
  layout.setAttribute('aria-label',styleNames[style]+' equipment');
  const equipped=new Map(loadout.map(slot=>[slot.slot,slot.item]));
  const pick=style==='pickaxe';
  const readout=slotReadout(panel,pick?'Use the room’s pickaxe spawn if needed.':'Tap an equipment slot to inspect it.');
  const weapon=equipped.get('Weapon')?.name;
  for(const [slot,column,row] of pick?[['Tool',2,1]]:gearSlots){
    const item=equipped.get(slot);
    const description=item?item.name+(item.confirmed?'':' · Check bank'):'Empty';
    const button=element(layout,'button','');
    button.type='button';
    button.className='gear-slot'+(item?' filled':'');
    button.style.gridColumn=column;
    button.style.gridRow=row;
    button.setAttribute('aria-label',slot+': '+description);
    button.setAttribute('aria-pressed','false');
    element(button,'small',slot);
    slotItem(button,item?.name);
    const upgrade=upgrades.find(entry=>entry.slot===slot);
    const reason=!item&&slot==='Ammo'?(weaponAmmo(weapon)?' · No compatible ammo tracked':' · Add an owned blessing'):
      !item&&slot!=='Offhand'?' · No eligible owned item matched':'';
    button.onclick=()=>selectSlot(layout,button,readout,slot+' · '+description+reason+(upgrade?' · Recommended next: '+upgrade.next:''),item?.name);
    if(item&&(slot==='Weapon'||pick))button.onclick();
  }
}

function packingPanel(parent,items,quantities){
  const panel=element(parent,'div','');
  panel.className='slot-panel';
  element(panel,'div','Inventory').className='slot-title';
  const intro=element(panel,'p','');
  intro.className='slot-capacity';
  intro.setAttribute('role','status');
  const preview=element(panel,'ol','');
  preview.className='bag-grid';
  preview.setAttribute('aria-label','28 inventory slots');
  const readout=slotReadout(panel,'Tap a packed slot to inspect it.');
  function draw(){
    preview.replaceChildren();
    const {slots,total,extra}=inventorySlots(items,quantities);
    intro.textContent=extra?total+' items planned · remove '+extra+' to fit 28 slots.':total+' of 28 slots planned';
    intro.classList.toggle('over-capacity',extra>0);
    readout.status.textContent='Tap a packed slot to inspect it.';
    readout.wiki.hidden=true;
    readout.wiki.removeAttribute('href');
    readout.stats.replaceChildren();
    for(let i=0;i<28;i++){
      const item=slots[i];
      const tile=element(preview,'li','');
      tile.className='bag-slot'+(item?' filled':'');
      tile.setAttribute('aria-label','Slot '+(i+1)+': '+(item?.name??'Empty'));
      if(!item)continue;
      const button=element(tile,'button','');
      button.type='button';
      button.setAttribute('aria-label','Inspect '+item.name+' in slot '+(i+1));
      button.setAttribute('aria-pressed','false');
      slotItem(button,item.name,item.detail);
      button.onclick=()=>selectSlot(preview,button,readout,item.name+' · '+item.kind+(item.detail?' · '+item.detail:''),item.name);
    }
  }
  const editing=element(parent,'details','');
  element(editing,'summary','Adjust packed amounts');
  const rows=element(editing,'div','');
  rows.className='planner-controls bag-quantities';
  for(const item of items){
    const quantity=input(rows,item.name,'number');
    quantity.type='number';
    quantity.min='0';
    const limit=['Rune pouch','Rune stack'].includes(item.kind)||item.name==='Supplies bag'?1:28;
    quantity.max=String(limit);
    quantity.step='1';
    quantity.value=quantities[item.name]??item.quantity;
    quantity.oninput=()=>{
      quantities[item.name]=Math.max(0,Math.min(limit,Math.floor(quantity.valueAsNumber)||0));
      draw();
    };
  }
  draw();
}

function compare(parent){
  const details=element(parent,'details','');
  element(details,'summary','Compare DPS and percentage change');
  element(details,'p','Use the same boss phase, scaling, boosts, and prayers for both setups. Enter DPS from the calculator to compare them.');
  link(details,'Open OSRS Wiki DPS calculator','https://dps.osrs.wiki/');
  const form=element(details,'div','');
  form.className='planner-controls';
  const current=input(form,'Current setup DPS','number');
  const upgrade=input(form,'Candidate setup DPS','number');
  current.type=upgrade.type='number';
  current.min=upgrade.min='0';
  current.step=upgrade.step='any';
  const recommendation=element(details,'strong','');
  recommendation.className='recommendation';
  const result=element(details,'p','');
  result.setAttribute('role','status');
  function calculate(){
    const change=percentageChange(current.valueAsNumber,upgrade.valueAsNumber);
    recommendation.textContent=change===null||change===0?'':change>0?'Recommended by DPS: candidate setup':'Recommended by DPS: current setup';
    result.textContent=change===null?'Enter a current DPS greater than zero and a candidate DPS.':
      upgrade.valueAsNumber.toLocaleString()+' total DPS per player · '+formatPercent(change)+' vs. current setup';
  }
  current.oninput=upgrade.oninput=calculate;
  calculate();
}

const attackStats = [['stab','Stab'],['slash','Slash'],['crush','Crush'],['magic','Magic'],['ranged','Ranged']];
const damageStats = [['str','Melee strength'],['ranged_str','Ranged strength'],['magic_str','Magic damage'],['prayer','Prayer']];

function drawItemStats(parent,item){
  const table=element(parent,'table','');
  table.className='item-stats';
  const row=element(element(table,'thead',''),'tr','');
  for(const name of ['Style','Attack','Defence'])element(row,'th',name).scope='col';
  const body=element(table,'tbody','');
  const format=(value,suffix='')=>Number.isFinite(value)?(value>0?'+':'')+value+suffix:'—';
  for(const [key,name] of attackStats){
    const line=element(body,'tr','');
    element(line,'th',name).scope='row';
    element(line,'td',format(item.offensive[key]));
    element(line,'td',format(item.defensive[key]));
  }
  const bonuses=damageStats.map(([key,name])=>name+' '+format(item.bonuses[key],key==='magic_str'?'%':''));
  if(item.speed>0)bonuses.push('Base attack speed '+item.speed+' ticks');
  element(parent,'p',bonuses.join(' · '));
}

export function renderItemFinder(parent,state,{commit,status,entry},open=false){
  const panel=element(parent,'details','');
  panel.className='gear-entry';
  panel.open=open||Boolean(entry.query);
  element(panel,'summary','Find items and view stats');
  const search=input(panel,'Search the item catalog','search');
  search.type='search';
  search.placeholder='e.g. dragon defender, nezzy helm';
  search.value=entry.query??'';
  const messages=element(panel,'p','');
  messages.setAttribute('role','status');
  const results=element(panel,'div','');
  results.className='item-search-results';
  link(panel,'Equipment stats from the OSRS Wiki DPS Calculator',equipmentSource);
  const owned=new Set(equipmentOwned(state).map(gearKey));
  let items,error=false;
  function draw(){
    results.replaceChildren();
    if(!search.value.trim()){
      messages.textContent='';
      return;
    }
    if(!items){
      messages.textContent=error?'Item stats are temporarily unavailable. Try again or use Quick add owned gear.':'Loading item stats…';
      return;
    }
    const matches=searchItems(items,search.value,gearKey);
    messages.textContent=matches.length?'':'No equipment matched. Use Quick add owned gear for items such as Keris jewels and supplies.';
    for(const item of matches){
      const detail=element(results,'details','');
      const label=[item.name,item.version].filter(Boolean).join(' · ');
      element(detail,'summary',label+' · '+item.slot+(item.isTwoHanded?' (two-handed)':''));
      detail.open=entry.selected===item.id;
      detail.ontoggle=()=>{if(detail.open)entry.selected=item.id;};
      drawItemStats(detail,item);
      const added=owned.has(gearKey(item.name));
      const add=action(detail,added?'Owned':'Add to owned gear',()=>{
        commit(()=>state.owned.push(item.name),'Equipment added: '+item.name);
        status('Added '+item.name+' to owned gear.');
      });
      add.disabled=added;
    }
  }
  async function refresh(){
    draw();
    if(items||!search.value.trim())return;
    try{items=await loadItemCatalog();}catch{error=true;}
    if(search.isConnected)draw();
  }
  search.oninput=()=>{
    entry.query=search.value;
    entry.selected=null;
    error=false;
    refresh();
  };
  refresh();
}

export function renderBankImport(parent,state,{commit,status}){
  const panel=element(parent,'details','');
  panel.className='gear-entry';
  element(panel,'summary','Import RuneLite bank');
  element(panel,'p','Data Export: enable Include bank and Include export button in the plugin settings. Open your in-game bank, then click Export on the Bank card in the plugin sidebar.');
  element(panel,'p','Bank Memory: in the plugin’s Saved banks tab, right-click your Current bank row and choose “Copy item data to clipboard.”');
  const label=element(panel,'label','Bank export');
  const paste=element(label,'textarea','');
  paste.rows=4;
  paste.maxLength=500000;
  const file=input(panel,'Open bank export file','file');
  file.type='file';
  file.accept='.tsv,.txt,.csv,.json,text/tab-separated-values,text/plain,text/csv,application/json';
  const summary=element(panel,'p','');
  summary.setAttribute('role','status');
  let items;
  const save=action(panel,'Import bank snapshot',()=>{
    if(!items?.length)return;
    commit(()=>{state.bank={at:new Date().toISOString(),items};},'Bank snapshot imported: '+items.length+' item types');
    status('Imported '+items.length+' bank item types for '+state.rsn+'.');
  });
  save.disabled=true;
  function preview(){
    items=undefined;
    summary.textContent='';
    if(paste.value.trim()){
      try{
        if(paste.value.length>paste.maxLength)throw new Error('Bank export file is too large.');
        items=parseBankExport(paste.value);
        summary.textContent='Ready to import '+items.length+' item types for '+state.rsn+' · '+
          items.slice(0,4).map(item=>item.name+' × '+item.quantity.toLocaleString()).join(', ')+
          (items.length>4?', …':'')+'. Import replaces the previous bank snapshot.';
      }catch(error){summary.textContent=error.message;}
    }
    save.disabled=!items;
  }
  paste.oninput=preview;
  file.onchange=async()=>{
    const selected=file.files[0];
    if(!selected)return;
    try{
      if(selected.size>paste.maxLength)throw new Error('Bank export file is too large.');
      paste.value=await selected.text();
      preview();
    }catch(error){items=undefined;save.disabled=true;summary.textContent=error.message;}
  };
  if(!bankItems(state).length)return;
  const saved=element(parent,'details','');
  saved.className='gear-entry';
  element(saved,'summary','Bank snapshot · '+bankItems(state).length+' item types');
  element(saved,'p','Imported '+new Date(state.bank.at).toLocaleString()+'.');
  const filter=input(saved,'Search bank quantities','search');
  filter.type='search';
  const list=element(saved,'ul','');
  function showRows(){
    list.replaceChildren();
    const matches=bankItems(state).filter(item=>gearKey(item.name).includes(gearKey(filter.value)));
    for(const item of matches.slice(0,30))element(list,'li',item.name+' × '+item.quantity.toLocaleString());
    if(matches.length>30)element(list,'li','Search to narrow '+matches.length+' matching item types.');
    if(!matches.length)element(list,'li','No matching bank items.');
  }
  filter.oninput=showRows;
  showRows();
}

export function renderGearEntry(parent,state,{commit,status,catalog=[]},open=false){
  const panel=element(parent,'details','');
  panel.className='gear-entry';
  panel.open=open;
  element(panel,'summary','Quick add owned gear');
  element(panel,'p','Paste item names, one per line or separated by commas. Add items you currently have.');
  const label=element(panel,'label','Item names');
  const names=element(label,'textarea','');
  names.rows=4;
  names.placeholder='Abyssal whip, Keris partisan, Jewel of the Sun';
  names.maxLength=20000;
  const preview=element(panel,'p','');
  preview.setAttribute('aria-live','polite');
  const add=action(panel,'Add gear',()=>{
    const {added,custom}=parseGearEntry(names.value,equipmentOwned(state),catalog);
    if(!added.length)return;
    commit(()=>state.owned.push(...added),'Equipment added: '+added.join(', '));
    status('Added '+added.length+' owned item'+(added.length===1?'':'s')+(custom.length?'. '+custom.length+' custom item'+(custom.length===1?' was':'s were')+' recorded. Loadout suggestions use supported gear.':'.'));
  });
  const update=()=>{
    const {added,custom}=parseGearEntry(names.value,equipmentOwned(state),catalog);
    add.disabled=!added.length;
    preview.textContent=added.length?added.length+' new item'+(added.length===1?'':'s')+(custom.length?' · '+custom.length+' custom':'')+'.':
      names.value.trim()?'No new item names found.':'';
  };
  names.oninput=update;
  update();
}

export function renderEncounterPlanner(parent,state,planner,{commit,getState,status,entry={}}){
  element(parent,'h2','Bosses & Raids');
  renderItemFinder(parent,state,{commit,status,entry});
  renderGearEntry(parent,state,{commit,status});
  const catalog=bossDirectory(state.kc);
  const controls=element(parent,'div','');
  controls.className='planner-controls';
  const query=input(controls,'Find an encounter','search');
  query.type='search';
  query.value=planner.search??'';
  const select=input(controls,'Encounter','select');
  const section=element(parent,'section','');
  section.className='encounter';

  function options(){
    select.replaceChildren();
    const results=catalog.filter(e=>e.name.toLowerCase().includes(query.value.trim().toLowerCase()));
    for(const item of results) option(select,item.id,item.name+(item.kind==='Raid'?' · Raid':''));
    select.disabled=!results.length;
    const current=results.find(e=>e.id===planner.encounter)??results[0];
    if(current)select.value=current.id;
    renderEntry(current);
  }
  function renderEntry(entry){
    section.replaceChildren();
    if(!entry){element(section,'p','No encounters match this search.'); return;}
    element(section,'h2',entry.name);
    const kc=state.kc?.[entry.id];
    if(Number.isFinite(kc)&&kc>=0)element(section,'small',kc.toLocaleString()+' tracked completions');
    if(!entry.id.startsWith('tombs_of_amascut')){
      const learning=learningDifficulty(entry);
      element(section,'strong','For new players: '+learning.label);
      element(section,'p',learning.note);
    }
    if(entry.tip)element(section,'p',entry.tip);
    link(section,'Encounter strategy',guideUrl(entry));
    if(entry.style==='inside'){
      element(section,'h3','Gear and inventory');
      element(section,'p','Follow the encounter’s preparation rules and bring any permitted tools listed in the guide.');
      return;
    }

    const doom=entry.id==='doom_of_mokhaiotl';
    const knownTargets=encounterTargets(planner.targetCatalog,entry);
    const targetKeys=planner.targetKeys??={};
    const targetKey=row=>row.id+'|'+row.version;
    let focusedTarget=knownTargets.find(row=>targetKey(row)===targetKeys[entry.id]);
    const combatStyles=anyStyles.concat(['stab','slash','heavy','light','air','water','fire','earth']);
    const available=new Set(combatStyles.filter(style=>buildLoadout(state,entry.id,style)[0].item));
    let styleChooser,defaultStyle;
    const recommendedStyle=()=>{
      if(doom||['scurrius','corporeal_beast'].includes(entry.id))return defaultStyle;
      const {style,reason}=encounterPhaseStyle(entry.id,focusedTarget,defaultStyle,available);
      return reason?style:preferredTargetStyle(focusedTarget?[focusedTarget]:knownTargets,style,available);
    };
    const budgets=planner.budgets??={};
    let budget=budgets[entry.id]??false;
    let deeper=planner.doomDeeper??true;
    const tier=input(section,'Loadout','select');
    option(tier,'best','Best owned');
    option(tier,'budget','Budget owned');
    tier.value=budget?'budget':'best';
    tier.onchange=()=>{budget=budgets[entry.id]=tier.value==='budget';drawLoadouts();};
    if(doom){
      check(section,'Pack melee and magic switches for deeper delves',deeper,checked=>{
        deeper=planner.doomDeeper=checked;
        drawLoadouts();
      });
    }
    if(!entry.rooms&&knownTargets.length>1){
      const targetPicker=input(section,'Phase / target','select');
      option(targetPicker,'','Whole encounter');
      for(const row of knownTargets)option(targetPicker,targetKey(row),[row.name,row.version].filter(Boolean).join(' · '));
      targetPicker.value=focusedTarget?targetKey(focusedTarget):'';
      targetPicker.onchange=()=>{
        targetKeys[entry.id]=targetPicker.value;
        focusedTarget=knownTargets.find(row=>targetKey(row)===targetPicker.value);
        if(!planner.styles[entry.id])styleChooser.value=recommendedStyle();
        drawLoadouts();
      };
    }
    let refreshRaidNotes;
    if(entry.rooms){
      if(entry.id.startsWith('chambers_of_xeric'))refreshRaidNotes=renderCoxAdvice(section,state,entry,planner);
      else if(entry.id.startsWith('tombs_of_amascut'))renderToaAdvice(section,state,entry,planner);
      else otherRaidAdvice(section,entry,kc);
      const roomGroup=element(section,'fieldset','');
      element(roomGroup,'legend','Select rooms for your trip');
      const roomList=element(roomGroup,'div','');
      roomList.className='planner-room-list';
      const fixedRoute=entry.id==='chambers_of_xeric_challenge_mode';
      const chosen=planner.rooms[entry.id]??=new Set(fixedRoute?entry.rooms.map(room=>room.name):[entry.rooms[0].name]);
      for(const room of entry.rooms){
        if(fixedRoute)element(roomList,'span',room.name);
        else check(roomList,room.name,chosen.has(room.name),checked=>{
          if(checked)chosen.add(room.name);else chosen.delete(room.name);
          refreshRaidNotes?.();
          drawLoadouts();
        });
      }
      refreshRaidNotes?.();
    }else{
      styleChooser=input(section,'Primary combat style','select');
      for(const style of combatStyles)option(styleChooser,style,styleNames[style]);
      const styles=entry.id==='scurrius'?['crush','ranged','magic','slash']:anyStyles;
      const ratbane=entry.id==='scurrius'?styles.find(style=>/^Bone /.test(buildLoadout(state,entry.id,style)[0].item?.name??'')):null;
      const preferred=entry.style==='any'?(ratbane??styles.find(style=>buildLoadout(state,entry.id,style)[0].item)??'crush'):entry.style;
      defaultStyle=preferred;
      styleChooser.value=planner.styles[entry.id]??recommendedStyle();
      styleChooser.onchange=()=>{planner.styles[entry.id]=styleChooser.value;drawLoadouts();};
    }

    const gearOptions=element(section,'details','');
    element(gearOptions,'summary','Collection log and currently owned gear');
    element(gearOptions,'p','A collection log shows what you received. Confirm gear you still have before treating it as available.');
    const temple=action(gearOptions,'Refresh TempleOSRS log',async()=>{
      temple.disabled=true;
      status('Reading the TempleOSRS collection log…');
      try{
        const response=await fetch(templeUrl(state.rsn),{signal:AbortSignal.timeout(12000)});
        if(!response.ok)throw Error('TempleOSRS returned '+response.status);
        saveLog(await response.json());
      }catch(error){
        status('TempleOSRS could not be read in this browser. Open the JSON link and paste or import its response. '+error.message);
      }finally{temple.disabled=false;}
    });
    link(gearOptions,'Open this account’s TempleOSRS JSON',templeUrl(state.rsn));
    const pasteBox=element(gearOptions,'details','');
    element(pasteBox,'summary','Paste TempleOSRS JSON');
    const pasteLabel=element(pasteBox,'label','Collection-log JSON');
    const pasteInput=element(pasteLabel,'textarea','');
    pasteInput.rows=4;
    action(pasteBox,'Import pasted log',()=>{
      try{saveLog(JSON.parse(pasteInput.value));}catch(error){status(error.message);}
    });
    const importFile=input(gearOptions,'Import TempleOSRS JSON','file');
    importFile.type='file';
    importFile.accept='.json,application/json';
    importFile.onchange=async()=>{
      try{if(importFile.files[0])saveLog(JSON.parse(await importFile.files[0].text()));}
      catch(error){status(error.message);}
    };
    function saveLog(payload){
      const log=parseTempleLog(payload,state.rsn);
      if(getState()!==state)return;
      commit(()=>{state.collectionLog=log;},'Imported collection log for '+state.rsn);
      status(log.unlocked.length.toLocaleString()+' collection-log unlocks imported.');
    }
    const unconfirmed=loggedGear(state);
    if(unconfirmed.length){
      check(gearOptions,'Preview unconfirmed collection-log gear',planner.preview,checked=>{
        planner.preview=checked;
        drawLoadouts();
      });
      const items=element(gearOptions,'div','');
      items.className='planner-room-list';
      for(const name of unconfirmed)check(items,'Confirm owned: '+name,false,checked=>{
        if(checked)commit(()=>state.owned.push(name),'Equipment confirmed from log: '+name);
      });
    }else{
      element(gearOptions,'p',state.collectionLog?'No unconfirmed tracked gear in this log.':'Import the log to see gear you can review.');
    }
    const output=element(section,'div','');
    drawLoadouts();

    function drawLoadouts(){
      output.replaceChildren();
      const selected=entry.rooms?.filter(room=>planner.rooms[entry.id].has(room.name))??[];
      const styles=doom&&deeper?[...new Set([planner.styles[entry.id]??'ranged','ranged','slash','magic'])]:
        entry.rooms?[...new Set(selected.flatMap(room=>room.styles))]:
        [...new Set([styleChooser.value,...(extraStyles[entry.id]??[])])];
      if(entry.rooms&&!selected.length){
        element(output,'p','Select a room to see the switches and packing list.');
        return;
      }
      if(selected.length){
        const notes=element(output,'ul','');
        for(const room of selected)element(notes,'li',room.name+' · '+room.tip);
      }
      const sourceGroups=entry.rooms?selected.map(room=>({name:room.name,targets:encounterTargets(planner.targetCatalog,entry,room.name),styles:room.styles})):
        [{name:entry.name,targets:focusedTarget?[focusedTarget]:knownTargets,styles}];
      const roomProfile=selected.length===1?sourceGroups[0]:null;
      const roomTargetKeys=planner.roomTargetKeys??={};
      const roomKey=entry.id+'|'+roomProfile?.name;
      const roomTarget=roomProfile?.targets.find(row=>targetKey(row)===roomTargetKeys[roomKey]);
      const roomPhase=roomTarget?raidPhaseAdvice(roomProfile.name,roomTarget):{};
      if(roomProfile?.targets.length>1){
        const chooser=input(output,'Room phase / target','select');
        chooser.dataset.roomPhase='true';
        option(chooser,'','Whole room');
        for(const row of roomProfile.targets)option(chooser,targetKey(row),[row.name,row.version].filter(Boolean).join(' · '));
        chooser.value=roomTarget?targetKey(roomTarget):'';
        chooser.onchange=()=>{
          roomTargetKeys[roomKey]=chooser.value;
          drawLoadouts();
          output.querySelector('[data-room-phase]')?.focus();
        };
      }
      const attributesFor=style=>{
        const relevant=sourceGroups.filter(group=>group.styles.includes(style));
        if(!relevant.length||relevant.some(group=>!group.targets.length))return [];
        const targets=relevant.flatMap(group=>group.targets);
        return (targets[0].attributes??[]).filter(attribute=>targets.every(row=>row.attributes?.includes(attribute)));
      };
      const profiles=sourceGroups.filter(group=>group.targets.length);
      if(profiles.length){
        const matchups=element(output,'details','');
        element(matchups,'summary','Target weaknesses and defences');
        element(matchups,'p','Lower defence bonuses can help accuracy. Use the encounter strategy for protection, immunity and phase changes.');
        for(const group of profiles){
          if(entry.rooms)element(matchups,'h4',group.name);
          const rows=element(matchups,'ul','');
          for(const row of group.targets){
            const stats=defenceTypes.filter(([id])=>Number.isFinite(row.defensive[id])).map(([id,name])=>name+' '+row.defensive[id]);
            if(row.weakness)stats.push(row.weakness.element+' weakness '+row.weakness.severity+'%');
            if(row.defensive.flat_armour)stats.push('flat armour '+row.defensive.flat_armour);
            if(row.max_hit)stats.push('boss max hit '+String(row.max_hit).replace(/<br\s*\/?\s*>/gi,', ').replace(/<[^>]+>/g,''));
            if(row.attributes?.length)stats.push('traits '+row.attributes.join(', '));
            element(rows,'li',[row.name,row.version,...stats].filter(Boolean).join(' · '));
          }
        }
        if(profiles.length<sourceGroups.length)
          element(matchups,'p','No exact stat match for '+sourceGroups.filter(group=>!group.targets.length).map(group=>group.name).join(', ')+'. The room’s strategy still applies.');
        link(matchups,'OSRS Wiki target data',targetSource);
      }
      if(!styles.length)element(output,'p','This room uses its own supplies.');
      if(styles.length){
        const selectedRooms=selected.map(room=>room.name);
        const keris=kerisPlan(state,entry.id,selectedRooms);
        const choiceKey=entry.id+'|'+selectedRooms.join('|');
        const selections=planner.keris??={};
        const selectedKey=selections[choiceKey]??keris?.recommended;
        const kerisItem=keris?.options.find(variant=>variant.key===selectedKey);
        const allLoadouts=Object.fromEntries(styles.map(style=>[style,buildLoadout(state,entry.id,style,planner.preview,kerisItem,budget,attributesFor(style))]));
        const mainStyle=styles.find(style=>style!=='pickaxe')??styles[0];
        const planKey=entry.id+'|'+selectedRooms.join('|')+'|'+styles.join('|')+'|'+tier.value;
        const styleKey=planKey+'|'+(roomTarget?targetKey(roomTarget):'');
        const activeStyles=planner.gearStyle??={};
        const activeStyle=styles.includes(activeStyles[styleKey])?activeStyles[styleKey]:
          styles.includes(roomPhase.style)?roomPhase.style:mainStyle;
        element(output,'h3','Gear to bring');
        if(budget)element(output,'p','Prefers cheaper tracked gear and ammunition. Your stronger item stays selected when there is no suitable budget replacement.');
        if(doom){
          element(output,'p','Use ranged for the main fight. Scorching bow also works against the shield and ranged larvae. If using a Twisted bow, bring Scorching bow as the ranged demonbane switch if owned.');
          const ranged=allLoadouts.ranged?.[0].item?.name;
          if(ranged&&!['Scorching bow','Twisted bow'].includes(ranged))
            element(output,'p','Your main ranged weapon needs a separate demonbane switch for the shield. Keep an appropriate answer for each larva style on deeper delves.');
          if(deeper){
            const melee=allLoadouts.slash?.[0].item?.name;
            const magic=allLoadouts.magic?.[0].item?.name;
            element(output,'p','Deeper delves · Melee larvae: '+(melee??'add a demonbane melee weapon')+
              ' · Magic larvae: '+(magic??'add a staff that autocasts Arceuus demonbane')+'. Use Arceuus demonbane spells with the staff.');
          }
        }
        if(styles.length>1){
          const stylePicker=input(output,'Show equipment for','select');
          stylePicker.dataset.gearStyle='true';
          for(const style of styles)option(stylePicker,style,styleNames[style]);
          stylePicker.value=activeStyle;
          stylePicker.onchange=()=>{
            activeStyles[styleKey]=stylePicker.value;
            drawLoadouts();
            output.querySelector('[data-gear-style]')?.focus();
          };
        }
        const chosenWeapon=allLoadouts[activeStyle][0].item;
        const suggestions=weaponSuggestions(state,entry.id,activeStyle,chosenWeapon,attributesFor(activeStyle));
        if(chosenWeapon)element(output,'p',(budget?'Budget pick from your gear: ':'Recommended from your gear: ')+chosenWeapon.name+(chosenWeapon.confirmed?'':' · Check bank'));
        else element(output,'p','No matching item is tracked for this style. Use a suitable item you have or try another style.');
        if(suggestions.reference&&suggestions.reference!==chosenWeapon?.name){
          element(output,'p','Upgrade to compare: '+suggestions.reference+'.');
        }
        if(suggestions.alternatives.length)element(output,'p','Other owned options: '+suggestions.alternatives.join(', ')+'.');
        if(suggestions.budget)element(output,'p','Lower-level option: '+suggestions.budget.name+' ('+suggestions.budget.level+' '+suggestions.budget.skill+').');
        const upgrades=gearProgression(entry.id,activeStyle,allLoadouts[activeStyle],attributesFor(activeStyle));
        equipmentPanel(output,activeStyle,allLoadouts[activeStyle],upgrades);
        const phaseHelp=roomPhase.reason??encounterPhaseStyle(entry.id,focusedTarget,activeStyle,available).reason;
        if(phaseHelp)element(output,'p',phaseHelp);
        const runes=runePlans(state,{styles,loadouts:allLoadouts,encounter:entry,budget});
        const max=element(output,'p','Loading estimated setup max hit…');
        const maxNote='Normal single hit at base levels, with prayers and boosts off. Special attacks and unmodelled phase effects can change it.';
        if(activeStyle==='pickaxe')max.hidden=true;
        else getEquipmentIndex().then(lookup=>{
          if(!max.isConnected)return;
          const targets=roomTarget?[roomTarget]:sourceGroups.filter(group=>group.styles.includes(activeStyle)).flatMap(group=>group.targets);
          const result=setupMaxHit({levels:state.levels??{},style:activeStyle,loadout:allLoadouts[activeStyle],lookup,
            spells:runes.spells,targets,encounter:entry.id,
            plannedDart:chosenWeapon?.name==='Toxic blowpipe'?stockedBlowpipeDart(tripStock(state),budget):undefined});
          max.textContent=result.hit===undefined?'Max hit estimate unavailable. '+result.reason:
            'Estimated max hit '+result.hit+' · '+result.assumption+'. '+maxNote;
        }).catch(()=>{max.textContent='Max hit estimate unavailable. Equipment stats could not load.';});
        if(weaponAmmo(chosenWeapon?.name,entry.id,state.levels,budget)&&!allLoadouts[activeStyle].some(({slot})=>slot==='Ammo'))
          element(output,'p','Add compatible arrows or bolts in Equipment, or import your bank to fill the ammo slot.');
        if(upgrades.length){
          const upgradePanel=element(output,'details','');
          element(upgradePanel,'summary','Recommended gear progression');
          const steps=element(upgradePanel,'ul','');
          for(const step of upgrades){
            element(steps,'li',step.slot+' · '+(step.current?step.current+' → ':'')+step.next+(step.note?' · '+step.note:''));
          }
        }
        if(keris){
          const panel=element(output,'div','');
          element(panel,'h3','Keris for this trip');
          const choice=input(panel,'Partisan or jewel to bring','select');
          option(choice,'none','Skip Keris');
          for(const variant of keris.options)option(choice,variant.key,variant.name+(variant.key===keris.recommended?' · Recommended':''));
          choice.value=selectedKey;
          choice.onchange=()=>{
            selections[choiceKey]=choice.value;
            drawLoadouts();
            output.querySelector('[data-keris-choice]')?.focus();
          };
          choice.dataset.kerisChoice='true';
          if(kerisItem){
            element(panel,'p',kerisItem.tip);
            if(kerisItem.needsSocket)element(panel,'small','Fit '+kerisItem.jewel+' before the trip. Plan one fitted jewel per partisan.');
          }
        }
        const effects=matchupEffects(entry.id,allLoadouts[activeStyle],kerisItem,selectedRooms,attributesFor(activeStyle));
        if(effects.length){
          element(output,'h3','Matchup bonuses');
          const list=element(output,'ul','');
          for(const effect of effects)element(list,'li',effect);
        }
        element(output,'h3','Inventory preview');
        element(output,'p','Starts with your '+styleNames[mainStyle].toLowerCase()+' setup equipped. Switches and suggested supplies use bag slots.');
        const resupply=raidSupplyPlan(entry.id,selectedRooms);
        const stages=planner.supplyStages??={};
        const stage=resupply?.stages.some(([id])=>id===stages[entry.id])?stages[entry.id]:resupply?.defaultStage;
        if(resupply?.stages.length>1){
          const stagePicker=input(output,'Packing stage','select');
          stagePicker.dataset.packingStage='true';
          for(const [id,label] of resupply.stages)option(stagePicker,id,label);
          stagePicker.value=stage;
          stagePicker.onchange=()=>{
            stages[entry.id]=stagePicker.value;
            drawLoadouts();
            output.querySelector('[data-packing-stage]')?.focus();
          };
        }
        if(resupply){
          const note=element(output,'details','');
          element(note,'summary','Supplies obtained inside the raid');
          for(const text of resupply.notes)element(note,'p',text);
        }
        const packingData=planner.quantities??={};
        const quantities=packingData[planKey+'|'+(stage??'entry')]??={};
        const supplies=tripInventory(state,{styles,loadouts:allLoadouts,primary:mainStyle,kerisItem,encounter:entry,budget,stage,runes});
        packingPanel(output,supplies,quantities);
        if(runes.notes.length){
          const details=element(output,'details','');
          element(details,'summary','Spell runes and charges');
          const list=element(details,'ul','');
          for(const note of runes.notes)element(list,'li',note);
          const pouch=supplies.find(item=>item.kind==='Rune pouch');
          if(pouch)element(list,'li',pouch.name+' · '+pouch.detail);
          for(const stack of supplies.filter(item=>item.kind==='Rune stack'))element(list,'li','Loose stack · '+stack.detail);
        }
        element(output,'h3','Inventory checklist');
        const bag=inventoryPlan(state,entry.id,styles,selectedRooms);
        const packed=planner.packed[entry.id]??=new Set();
        for(const row of stage==='olm'?[]:bag.rows)check(output,row.label+' · '+row.detail,packed.has(row.label),checked=>{
          if(checked)packed.add(row.label);else packed.delete(row.label);
        });
        if(kerisItem){
          const worn=allLoadouts[mainStyle][0]?.item?.name===kerisItem.name;
          bag.prep.unshift((worn?'Equip ':'Keris switch: ')+kerisItem.name);
        }
        const prep=(stage==='olm'||stage==='spirit')?bag.prep.filter(label=>label!=='Melee boost if you use one'&&
          (stage!=='olm'||label!=='Teleport out or another exit plan')):bag.prep;
        if(stage==='olm')prep.unshift('Collect raid potions before entering Great Olm');
        for(const label of prep)check(output,label,packed.has(label),checked=>{
          if(checked)packed.add(label);else packed.delete(label);
        });
        compare(output);
      }
    }
  }
  select.onchange=()=>{
    planner.encounter=select.value;
    renderEntry(catalog.find(item=>item.id===planner.encounter));
  };
  query.oninput=()=>{planner.search=query.value;options();};
  options();
  if(!planner.targetCatalog)loadTargetCatalog().then(catalog=>{
    planner.targetCatalog=catalog;
    if(section.isConnected&&!section.contains(document.activeElement)) options();
  }).catch(()=>{});
}
