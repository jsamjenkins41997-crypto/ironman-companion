import assert from 'node:assert/strict';
import test from 'node:test';
import { coxScout, invocations, raidLevel, raidTier, recommendToa, setInvocation, toaPresets } from '../raid-advice.js';

test('all invocation presets total the advertised raid levels and enable required parents',()=>{
  assert.deepEqual(toaPresets.map(preset=>raidLevel(preset.ids)),[0,50,150,200,300,300]);
  const known=new Set(invocations.map(invocation=>invocation.id));
  for(const preset of toaPresets){
    for(const id of preset.ids){
      assert.ok(known.has(id));
      const item=invocations.find(invocation=>invocation.id===id);
      if(item.requires)assert.ok(preset.ids.includes(item.requires));
    }
  }
  assert.deepEqual([149,150,299,300].map(raidTier),['Entry','Normal','Normal','Expert']);
});

test('invocation choices respect exclusive groups and add or clear dependencies',()=>{
  assert.deepEqual(setInvocation(['try','walkTimer'],'softcore',true),['walkTimer','softcore']);
  assert.deepEqual(setInvocation(['someHelp'],'noHelp',true),['noHelp']);
  assert.deepEqual(setInvocation([],'insanity',true),['clock','clock2','insanity']);
  assert.deepEqual(setInvocation(['clock','clock2','insanity','mud'],'clock',false),['mud']);
  assert.deepEqual(setInvocation(['head','spray','thinners'],'head',false),[]);
});

test('ToA advice uses gear coverage and never raises the default to expert based on KC alone',()=>{
  assert.equal(recommendToa({kc:0,ready:true}),'zero');
  assert.equal(recommendToa({kc:50,ready:true}),'150');
  assert.equal(recommendToa({kc:50,ready:false,comfort:'expert'}),'300_no_insanity');
  assert.equal(recommendToa({kc:50,ready:false}),'50');
  assert.equal(recommendToa({ready:true,comfort:'normal'}),'200');
  assert.equal(recommendToa({ready:true,comfort:'expert'}),'300_no_insanity');
});

test('CoX scouting reacts to party, gear and supply sources, and distinguishes Challenge Mode',()=>{
  const learner=coxScout({roomNames:['Great Olm','Skeletal Mystics','Vespula']});
  assert.ok(learner.lookFor['Skeletal Mystics']);
  assert.ok(learner.skip.Tekton);
  assert.deepEqual(learner.selectedRisk,['Vespula']);
  assert.match(learner.supply,/Vespula/);
  const regular=coxScout({hasCrush:true,team:'team',roomNames:['Guardians'],canMakeOverload:true});
  assert.ok(regular.lookFor.Tekton);
  assert.ok(regular.lookFor.Vanguards);
  assert.match(regular.supply,/make your own/);
  const challenge=coxScout({challenge:true,roomNames:['Vasa Nistirio']});
  assert.deepEqual(challenge.skip,{});
  assert.match(challenge.note,/fixed encounter route/);
  assert.match(challenge.supply,/Vasa Nistirio/);
});
