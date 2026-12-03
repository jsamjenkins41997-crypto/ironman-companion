import { bossDirectory, extraStyles, guideUrl, learningDifficulty, styleNames } from './encounters.js';
import { buildLoadout, gearProgression, inventoryPlan, inventorySlots, kerisPlan, loggedGear, matchupEffects, parseGearEntry, parseTempleLog, percentageChange, templeUrl, tripInventory, weaponSuggestions } from './loadouts.js';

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
}
function formatPercent(value){
  return (value>0?'+':'')+new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(value)+'%';
}
const gearSlots = [
  ['Head',2,1],['Cape',1,2],['Neck',2,2],['Ammo',3,2],
  ['Weapon',1,3],['Body',2,3],['Offhand',3,3],
  ['Legs',2,4],['Hands',1,5],['Feet',2,5],['Ring',3,5]
];

const glyphBySlot={Head:'helm',Cape:'cape',Neck:'amulet',Ammo:'ammo',Weapon:'blade',Body:'body',Offhand:'shield',Legs:'legs',Hands:'gloves',Feet:'boots',Ring:'ring'};

function gearGlyph(slot,name=''){
  const variants=[
    [/defender/i,'defender'],[/bow|faerdhinen|blowpipe/i,'bow'],[/staff|trident|sceptre|shadow|ayak/i,'staff'],
    [/helm|faceguard|coif|hood|mask/i,'helm'],[/boots|treads/i,'boots'],[/chaps|platelegs|tassets|skirt/i,'legs'],
    [/platebody|chestplate|robe top|robe-top|d.hide body/i,'body'],[/pickaxe/i,'pick'],
    [/potion|brew|restore|stamina|antipoison|super attack|super strength/i,'potion'],[/shark|karambwan|food/i,'fish'],
    [/runes|rune pouch/i,'runes'],[/bolt|arrow|dart|ammo/i,'ammo'],[/teleport/i,'exit']
  ];
  return variants.find(([pattern])=>pattern.test(name))?.[1]??glyphBySlot[slot]??'bag';
}

function slotIcon(parent,glyph,tone){
  const icon=element(parent,'span','');
  icon.className='item-glyph';
  icon.dataset.glyph=glyph;
  icon.dataset.tone=tone;
  icon.setAttribute('aria-hidden','true');
}

function slotReadout(panel,text){
  const readout=element(panel,'p',text);
  readout.className='slot-readout';
  readout.setAttribute('role','status');
  return readout;
}

function selectSlot(layout,button,readout,text){
  for(const old of layout.querySelectorAll('[aria-pressed=true]'))old.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  readout.textContent=text;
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
    slotIcon(button,pick?'pick':gearGlyph(slot,item?.name),item?'gear':'empty');
    element(button,'small',slot);
    const upgrade=upgrades.find(entry=>entry.slot===slot);
    button.onclick=()=>selectSlot(layout,button,readout,slot+' · '+description+(upgrade?' · Recommended next: '+upgrade.next:''));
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
    readout.textContent='Tap a packed slot to inspect it.';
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
      slotIcon(button,gearGlyph('',item.name),item.kind==='Switch'?'gear':item.kind==='Exit'?'exit':'supply');
      button.onclick=()=>selectSlot(preview,button,readout,item.name+' · '+item.kind);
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
    quantity.max='28';
    quantity.step='1';
    quantity.value=quantities[item.name]??item.quantity;
    quantity.oninput=()=>{
      quantities[item.name]=Math.max(0,Math.min(28,Math.floor(quantity.valueAsNumber)||0));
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
    const {added,custom}=parseGearEntry(names.value,state.owned,catalog);
    if(!added.length)return;
    commit(()=>state.owned.push(...added),'Equipment added: '+added.join(', '));
    status('Added '+added.length+' owned item'+(added.length===1?'':'s')+(custom.length?'. '+custom.length+' custom item'+(custom.length===1?' was':'s were')+' recorded. Loadout suggestions use supported gear.':'.'));
  });
  const update=()=>{
    const {added,custom}=parseGearEntry(names.value,state.owned,catalog);
    add.disabled=!added.length;
    preview.textContent=added.length?added.length+' new item'+(added.length===1?'':'s')+(custom.length?' · '+custom.length+' custom':'')+'.':
      names.value.trim()?'No new item names found.':'';
  };
  names.oninput=update;
  update();
}

export function renderEncounterPlanner(parent,state,planner,{commit,getState,status}){
  element(parent,'h2','Bosses & Raids');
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
      const styleChooser=input(section,'Primary combat style','select');
      for(const style of anyStyles.concat(['stab','slash','heavy']))option(styleChooser,style,styleNames[style]);
      const styles=entry.id==='scurrius'?['crush','ranged','magic','slash']:anyStyles;
      const ratbane=entry.id==='scurrius'?styles.find(style=>/^Bone /.test(buildLoadout(state,entry.id,style)[0].item?.name??'')):null;
      const preferred=entry.style==='any'?(ratbane??styles.find(style=>buildLoadout(state,entry.id,style)[0].item)??'crush'):entry.style;
      styleChooser.value=planner.styles[entry.id]??preferred;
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
      const styles=entry.rooms?[...new Set(selected.flatMap(room=>room.styles))]:
        [...new Set([planner.styles[entry.id]??section.querySelector('select').value,...(extraStyles[entry.id]??[])])];
      if(entry.rooms&&!selected.length){
        element(output,'p','Select a room to see the switches and packing list.');
        return;
      }
      if(selected.length){
        const notes=element(output,'ul','');
        for(const room of selected)element(notes,'li',room.name+' · '+room.tip);
      }
      if(!styles.length)element(output,'p','This room uses its own supplies.');
      if(styles.length){
        const selectedRooms=selected.map(room=>room.name);
        const keris=kerisPlan(state,entry.id,selectedRooms);
        const choiceKey=entry.id+'|'+selectedRooms.join('|');
        const selections=planner.keris??={};
        const selectedKey=selections[choiceKey]??keris?.recommended;
        const kerisItem=keris?.options.find(variant=>variant.key===selectedKey);
        const allLoadouts=Object.fromEntries(styles.map(style=>[style,buildLoadout(state,entry.id,style,planner.preview,kerisItem)]));
        const mainStyle=styles.find(style=>style!=='pickaxe')??styles[0];
        const planKey=entry.id+'|'+selectedRooms.join('|')+'|'+styles.join('|');
        const activeStyles=planner.gearStyle??={};
        const activeStyle=styles.includes(activeStyles[planKey])?activeStyles[planKey]:mainStyle;
        element(output,'h3','Gear to bring');
        if(styles.length>1){
          const stylePicker=input(output,'Show equipment for','select');
          stylePicker.dataset.gearStyle='true';
          for(const style of styles)option(stylePicker,style,styleNames[style]);
          stylePicker.value=activeStyle;
          stylePicker.onchange=()=>{
            activeStyles[planKey]=stylePicker.value;
            drawLoadouts();
            output.querySelector('[data-gear-style]')?.focus();
          };
        }
        const chosenWeapon=allLoadouts[activeStyle][0].item;
        const suggestions=weaponSuggestions(state,entry.id,activeStyle,chosenWeapon);
        if(chosenWeapon)element(output,'p','Recommended from your gear: '+chosenWeapon.name+(chosenWeapon.confirmed?'':' · Check bank'));
        else element(output,'p','No matching item is tracked for this style. Use a suitable item you have or try another style.');
        if(suggestions.reference&&suggestions.reference!==chosenWeapon?.name){
          element(output,'p','Upgrade to compare: '+suggestions.reference+'.');
        }
        if(suggestions.alternatives.length)element(output,'p','Other owned options: '+suggestions.alternatives.join(', ')+'.');
        if(suggestions.budget)element(output,'p','Lower-level option: '+suggestions.budget.name+' ('+suggestions.budget.level+' '+suggestions.budget.skill+').');
        const upgrades=gearProgression(entry.id,activeStyle,allLoadouts[activeStyle]);
        equipmentPanel(output,activeStyle,allLoadouts[activeStyle],upgrades);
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
        const effects=matchupEffects(entry.id,allLoadouts[activeStyle],kerisItem,selectedRooms);
        if(effects.length){
          element(output,'h3','Matchup bonuses');
          const list=element(output,'ul','');
          for(const effect of effects)element(list,'li',effect);
        }
        element(output,'h3','Inventory preview');
        element(output,'p','Starts with your '+styleNames[mainStyle].toLowerCase()+' setup equipped. Switches and suggested supplies use bag slots.');
        const packingData=planner.quantities??={};
        const quantities=packingData[planKey]??={};
        packingPanel(output,tripInventory(state,{styles,loadouts:allLoadouts,primary:mainStyle,kerisItem,encounter:entry}),quantities);
        element(output,'h3','Inventory checklist');
        const bag=inventoryPlan(state,entry.id,styles,selectedRooms);
        const packed=planner.packed[entry.id]??=new Set();
        for(const row of bag.rows)check(output,row.label+' · '+row.detail,packed.has(row.label),checked=>{
          if(checked)packed.add(row.label);else packed.delete(row.label);
        });
        if(kerisItem){
          const worn=allLoadouts[mainStyle][0]?.item?.name===kerisItem.name;
          bag.prep.unshift((worn?'Equip ':'Keris switch: ')+kerisItem.name);
        }
        for(const label of bag.prep)check(output,label,packed.has(label),checked=>{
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
}
