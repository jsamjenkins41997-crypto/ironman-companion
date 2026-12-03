import assert from 'node:assert/strict';
import test from 'node:test';
import { itemPixels, paintItemPixels } from '../item-pixels.js';

test('common gear and supplies use valid miniature artwork', () => {
  const names = [
    'Abyssal whip','Helm of Neitiznot','Neitiznot faceguard','Mystic hood','Dragon defender',
    'Dragon sword','Keris partisan','Bone mace','Rune halberd','Purging staff','Trident of the seas',
    'Toxic blowpipe','Corrupted Bowfa','Rune crossbow','Anti-dragon shield','Torva platebody',
    'Bandos tassets','Fire cape','Amulet of fury','Berserker ring','Barrows gloves','Dragon boots',
    'Super restore(4)','Saradomin brew(4)','Sharks','Karambwans','Rune pouch or spell runes',
    'Ammo or charges','Teleport out'
  ];
  for (const name of names) {
    const art = itemPixels(name,'Weapon');
    assert.equal(art.rows.length,12,name);
    assert.ok(art.rows.every(row=>/^[.1-4]{12}$/.test(row)),name);
  }
  assert.notDeepEqual(itemPixels('Abyssal whip').rows,itemPixels('Dragon sword','Weapon').rows);
  assert.notDeepEqual(itemPixels('Helm of Neitiznot').rows,itemPixels('Neitiznot faceguard').rows);
  assert.notDeepEqual(itemPixels('Dragon defender').colors,itemPixels('Rune defender').colors);
  assert.notDeepEqual(itemPixels('Super restore(4)').colors,itemPixels('Prayer potion(4)').colors);
  assert.equal(itemPixels('Food'),null);
});

test('drawing uses the same item art in an equipment slot and a packed switch', () => {
  const coords = [];
  const ctx = {fillRect(...args){coords.push(args);}};
  const canvas = {getContext:()=>ctx};
  const art = itemPixels('Abyssal whip','Weapon');
  assert.deepEqual(art,itemPixels('Abyssal whip'));
  assert.equal(paintItemPixels(canvas,art),true);
  assert.equal(canvas.width,12);
  assert.equal(canvas.height,12);
  assert.equal(coords.length,art.rows.join('').replaceAll('.','').length);
});
