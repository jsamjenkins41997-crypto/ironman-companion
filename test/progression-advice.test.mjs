import assert from 'node:assert/strict';
import test from 'node:test';
import { craftChecklist } from '../progression-advice.js';

test('gauntlets require real supplies and skill levels in addition to the drops',()=>{
  const state={owned:['Tormented bracelet','Mokhaiotl cloth'],levels:{Crafting:90,Smithing:69},supplies:{}};
  assert.deepEqual(craftChecklist('Confliction gauntlets',state).missing,[
    '70 Smithing (69 recorded) · train or boost','10,000 demon tears · bank count untracked'
  ]);
  state.levels.Smithing=70;
  state.supplies['Demon tears']=9_999;
  assert.deepEqual(craftChecklist('Confliction gauntlets',state).missing,['1 more demon tear']);
  state.supplies['Demon tears']=10_000;
  assert.deepEqual(craftChecklist('Confliction gauntlets',state).missing,[]);
});

test('rancour recognises either fang name and lance has no creation level',()=>{
  const state={owned:['Etched araxyte fang','Amulet of torture','Hydra’s claw','Zamorakian hasta'],levels:{Crafting:86}};
  assert.deepEqual(craftChecklist('Amulet of rancour',state).missing,[]);
  assert.deepEqual(craftChecklist('Dragon hunter lance',state).missing,[]);
  assert.equal(craftChecklist('Dragon hunter lance',state).wear,'78 Attack to wield');
  assert.equal(craftChecklist('Infernal cape',state),null);
});
