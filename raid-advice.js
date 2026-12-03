// Amended invocation values and dependencies follow the OSRS Wiki strategies tables.
const row=(id,name,points,category,hint,requires,exclusive)=>({id,name,points,category,hint,requires,exclusive});
export const invocations=[
 row('try','Try Again',5,'Attempts','Ten attempts.',null,'attempts'),
 row('persistence','Persistence',10,'Attempts','Five attempts.',null,'attempts'),
 row('softcore','Softcore Run',15,'Attempts','Three attempts.',null,'attempts'),
 row('hardcore','Hardcore Run',25,'Attempts','One attempt. Leave off when learning.',null,'attempts'),
 row('walkTimer','Walk for It',10,'Timer','40-minute target. Missing it lowers the final raid level.',null,'timer'),
 row('jogTimer','Jog for It',15,'Timer','35-minute target. Missing it lowers the final raid level.',null,'timer'),
 row('runTimer','Run for It',20,'Timer','30-minute target. Missing it lowers the final raid level.',null,'timer'),
 row('sprintTimer','Sprint for It',25,'Timer','25-minute target. Missing it lowers the final raid level.',null,'timer'),
 row('someHelp','Need Some Help?',15,'Supplies','Helpful Spirit can offer fewer supplies.',null,'help'),
 row('lessHelp','Need Less Help?',25,'Supplies','Helpful Spirit offers about one-third of usual supplies.',null,'help'),
 row('noHelp','No Help Needed',40,'Supplies','Helpful Spirit offers about one-tenth of usual supplies.',null,'help'),
 row('walkPath','Walk the Path',50,'Paths','Clearing rooms levels up some of the remaining paths.'),
 row('deadly','Deadly Prayers',20,'Supplies','Taking damage also drains Prayer.'),
 row('diet','On a Diet',15,'Supplies','Food is disabled. Plan healing potions.'),
 row('dehydration','Dehydration',30,'Supplies','Healing potions are disabled. Add only with a tested heal plan.'),
 row('overly','Overly Draining',15,'Supplies','Special attacks cost 100% energy without adrenaline.'),
 row('larvae','Lively Larvae',5,'Kephri','Kephri launches more eggs.'),
 row('mud','Blowing Mud',10,'Kephri','Dung Strike targets two players in teams. No added effect solo.'),
 row('aerial','Aerial Assault',10,'Kephri','Move further from Kephri’s enlarged attack splash.'),
 row('overlords','More Overlords',15,'Kephri','Adds scarabs in shield transitions. Slower when solo.'),
 row('medic','Medic!',15,'Kephri','More scarab swarms. Add when your team can reliably handle them.'),
 row('head','Not Just a Head',15,'Zebak','Adds blood magic. Pray Magic against the blood attack.'),
 row('spray','Arterial Spray',10,'Zebak','Larger blood magic area and more healing.','head'),
 row('thinners','Blood Thinners',5,'Zebak','More blood clouds.','head'),
 row('upset','Upset Stomach',15,'Zebak','Larger acid area and smaller water splash. Practise the jugs first.'),
 row('keepBack','Keep Back',10,'Akkha','Adds a melee hit if you stand next to certain attacks.'),
 row('vigilant','Stay Vigilant',15,'Akkha','Expect more frequent specials and protection switches.'),
 row('feeling','Feeling Special?',20,'Akkha','Memory quadrants advance faster and more orbs appear.'),
 row('double','Double Trouble',20,'Akkha','Two specials at once. Add only after practising them.'),
 row('faith','Gotta Have Faith',10,'Ba-Ba','Opened sarcophagi can hurt more when Prayer is low.'),
 row('japes','Jungle Japes',5,'Ba-Ba','Avoid banana peels after baboons die.'),
 row('shaking','Shaking Things Up',10,'Ba-Ba','Ba-Ba’s slam covers a larger area.'),
 row('boulder','Boulderdash',10,'Ba-Ba','Rolling boulders spawn twice as fast.'),
 row('gap','Mind the Gap!',10,'Ba-Ba','The pit can kill you at knockback thresholds. Practise safe positioning.'),
 row('haste','Ancient Haste',10,'Wardens','Phase-one Wardens charge faster.'),
 row('accel','Acceleration',10,'Wardens','Phase two attacks and obelisk charge come faster.'),
 row('penetration','Penetration',10,'Wardens','Successful obelisk attacks deal more damage and disable overheads briefly.'),
 row('clock','Overclocked',10,'Wardens','Final phase slams are one tick faster.'),
 row('clock2','Overclocked 2',10,'Wardens','Final phase slams are two ticks faster.','clock'),
 row('insanity','Insanity',50,'Wardens','Faster slams, tighter skull timing and faster floor loss.','clock2')
];

const byId=new Map(invocations.map(entry=>[entry.id,entry]));
const fifty=['larvae','mud','faith','japes','shaking','haste'];
const normal=[...fifty,'softcore','head','spray','thinners','aerial','accel','penetration','clock','vigilant'];
const twoHundred=[...normal,'walkPath'];
export const toaPresets=[
 {id:'zero',name:'First clear',ids:[],note:'Bank a full mechanics run with unlimited attempts and no timer.'},
 {id:'50',name:'Entry practice',ids:fifty,note:'Adds several small room mechanics. Keep your attempt count and time unrestricted.'},
 {id:'150',name:'First normal clear',ids:normal,note:'Three attempts. Practise protecting against blood magic and the faster Warden rhythm.'},
 {id:'200',name:'Push normal',ids:twoHundred,note:'Adds Walk the Path. Expect later paths to have tougher bosses.'},
 {id:'300_no_insanity',name:'First expert without Insanity',ids:[...twoHundred,'clock2','feeling','upset','boulder','gap','someHelp','deadly'],note:'Keeps the Warden timing below Insanity. Practise the faster Akkha memory and smaller Zebak jug splash. Bring Prayer supplies.'},
 {id:'300_insanity',name:'Expert with Insanity',ids:[...twoHundred,'clock2','insanity','feeling','boulder','gap'],note:'Practise Insanity skulls and floor loss before relying on this setup.'}
];

export function raidLevel(ids){
 return [...new Set(ids)].reduce((sum,id)=>sum+(byId.get(id)?.points??0),0);
}

export function raidTier(level){
 return level>=300?'Expert':level>=150?'Normal':'Entry';
}

export function setInvocation(ids,id,enabled){
 const entry=byId.get(id);
 if(!entry)return [...new Set(ids)];
 const next=new Set(ids);
 if(enabled){
   if(entry.exclusive)for(const selected of next)if(byId.get(selected)?.exclusive===entry.exclusive)next.delete(selected);
   if(entry.requires)for(const dependency of setInvocation(next,entry.requires,true))next.add(dependency);
   next.add(id);
 }else{
   next.delete(id);
   for(const option of invocations){
     if(option.requires===id && next.has(option.id)){
       const stillAllowed=new Set(setInvocation(next,option.id,false));
       for(const selected of next)if(!stillAllowed.has(selected))next.delete(selected);
     }
   }
 }
 return [...next];
}

export function recommendToa({kc=0,ready=false,comfort='auto'}){
 if(comfort==='first'||(comfort==='auto'&&!kc))return 'zero';
 if(comfort==='entry')return '50';
 if(comfort==='normal')return '200';
 if(comfort==='expert')return '300_no_insanity';
 if(comfort==='insanity')return '300_insanity';
 return ready?'150':'50';
}

const overloadSources=new Set(['Tekton','Vanguards','Vespula','Vasa Nistirio','Muttadiles']);
const learnerLookFor={
 'Guardians':'Predictable pickaxe room. Grab the room pickaxe if needed.',
 'Skeletal Mystics':'Simple ranged switch. Wear Salve amulet(ei) if you have one.',
 'Lizardman Shamans':'Use ranged. Take antipoison and leave space to move.',
 'Jewelled Crabs':'A low-supply puzzle once your team knows the colours.'
};
const learnerSkip={
 'Vespula':'Save the portal and prayer method for a practice run.',
 'Vanguards':'You need three switches and balanced damage to avoid a reset.',
 'Vasa Nistirio':'The ranged and stab crystal check is a rough first scout.',
 'Ice Demon':'Adds fire spell prep and can slow a first clear.',
 'Muttadiles':'Can drain supplies when healing at the tree.'
};
export function coxScout({comfort='learn',team='solo',roomNames=[],challenge=false,hasCrush=false,hasStab=false,canMakeOverload=false}={}){
 const lookFor={...learnerLookFor};
 const skip={...learnerSkip};
 if(hasCrush){
   lookFor.Tekton='A crush loadout gives you an overload-dropping combat room to look for.';
 }else{
   skip.Tekton='A strong crush weapon helps. With lower gear, plan a longer fight or scout a different room.';
 }
 if(comfort==='repeat'||team==='team'){
   delete skip.Vanguards;
   lookFor.Vanguards='Useful potion drops if the group can balance damage and avoid resets.';
   lookFor.Tightrope='Quick once the group knows its guard and crossing plan.';
 }
 if(comfort==='repeat'&&hasStab){
   delete skip['Vasa Nistirio'];
   lookFor['Vasa Nistirio']='Your stab switch can handle the crystals. Vasa can supply an overload.';
 }
 const selectedSources=roomNames.filter(room=>overloadSources.has(room));
 const supply=selectedSources.length?'Overload-drop room selected: '+selectedSources.join(', ')+'.':
   canMakeOverload?'Plan to make your own overload if the scout has no drop source.':
   'No overload-drop room selected. Scout one or confirm who can make the overloads.';
 return {
   mode:challenge?'Challenge Mode · fixed route':'Regular CoX · standard scale',
   note:challenge?'Challenge Mode includes the fixed encounter route. Prepare for every room.':
     team==='solo'?'Use an unscaled solo for practice and scout a regular layout. Olm is always last.':
       'Start at your actual party size. Scout a regular layout you can complete without adding extra scale.',
   lookFor:challenge?{}:lookFor,
   skip:challenge?{}:skip,
   supply,
   selectedRisk:challenge?[]:roomNames.filter(room=>Object.hasOwn(skip,room))
 };
}
