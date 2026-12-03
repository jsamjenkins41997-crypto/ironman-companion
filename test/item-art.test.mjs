import assert from 'node:assert/strict';
import test from 'node:test';
import { itemIllustration } from '../item-art.js';

test('weapon illustrations follow the item instead of the slot', () => {
  const names = ['Abyssal whip','Keris partisan','Corrupted Bowfa','Rune crossbow','Toxic blowpipe','Trident of the seas'];
  assert.deepEqual(names.map(name=>itemIllustration(name,'Weapon').shape),[
    'whip','fang','bow','crossbow','blowpipe','trident'
  ]);
  assert.deepEqual(itemIllustration('Abyssal whip'),itemIllustration('Abyssal whip','Weapon'));
  assert.notDeepEqual(itemIllustration('Dragon defender'),itemIllustration('Rune defender'));
  assert.equal(itemIllustration('Unfamiliar helmet','Head').shape,'helm');
  assert.equal(itemIllustration(undefined,'Head'),null);
});

test('inventory distinguishes supplies and keeps generic choices generic', () => {
  assert.equal(itemIllustration('Sharks').shape,'shark');
  assert.equal(itemIllustration('Karambwans').shape,'fish');
  assert.equal(itemIllustration('Teleport out').shape,'exit');
  assert.notDeepEqual(itemIllustration('Super restore(4)'),itemIllustration('Prayer potion(4)'));
  assert.notDeepEqual(itemIllustration('Super restore(4)'),itemIllustration('Saradomin brew(4)'));
  assert.notDeepEqual(itemIllustration('Super attack(4)'),itemIllustration('Super strength(4)'));
  assert.equal(itemIllustration('Unfamiliar supply'),null);
});
