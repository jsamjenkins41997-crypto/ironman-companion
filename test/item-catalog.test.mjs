import assert from 'node:assert/strict';
import test from 'node:test';
import { equipmentOwned, itemWikiUrl, parseBankExport, searchItems } from '../item-catalog.js';
import { buildLoadout, gearKey } from '../loadouts.js';
import { cloudInventoryChanges, mergeCloudProgress } from '../progress.js';

const header = 'Item id\tItem name\tItem quantity';
const firstExport = header + '\r\n10828\tHelm of Neitiznot\t1\r\n4151\tAbyssal whip\t1\r\n385\tShark\t100\r\n385\tShark\t25\r\n13263\tAbyssal bludgeon\t0\r\n';

test('slot links look up the named item or dose on the OSRS Wiki', () => {
  const query = name => new URL(itemWikiUrl(name)).searchParams.get('search');
  assert.equal(query('Abyssal whip'),'Abyssal whip');
  assert.equal(query('Helm of neitiznot'),'Helm of neitiznot');
  assert.equal(query('Karambwans'),'Cooked karambwan');
  assert.equal(query('Stamina(4)'),'Stamina potion(4)');
  assert.equal(query('Iban’s staff (u)'),"Iban's staff (u)");
  assert.equal(itemWikiUrl('Teleport out'),null);
  assert.equal(itemWikiUrl(undefined),null);
  assert.equal(new URL(itemWikiUrl('https://example.com/')).origin,'https://oldschool.runescape.wiki');
});

test('equipment search ranks exact aliases and item variants', () => {
  const helm = {id:10828,name:'Helm of Neitiznot'};
  const ornate = {id:28070,name:'Helm of Neitiznot (or)'};
  const faceguard = {id:24271,name:'Neitiznot faceguard'};
  const items = [ornate,faceguard,helm,helm];
  assert.deepEqual(searchItems(items,'nezzy helm',gearKey),[helm,ornate]);
  assert.deepEqual(searchItems(items,'neitiznot helm or',gearKey),[ornate]);
  assert.deepEqual(searchItems(items,'',gearKey),[]);
});

test('Bank Memory rows retain untradeables, quantities and stable item IDs', () => {
  assert.deepEqual(parseBankExport(firstExport),[
    {id:10828,name:'Helm of Neitiznot',quantity:1},
    {id:4151,name:'Abyssal whip',quantity:1},
    {id:385,name:'Shark',quantity:125}
  ]);
  assert.throws(()=>parseBankExport('Abyssal whip, Shark'),/header/);
  assert.throws(()=>parseBankExport(header+'\n385\tShark\t-4'),/invalid item row/);
  assert.throws(()=>parseBankExport(header+'\n385\tShark\t0'),/no items/);
  assert.throws(()=>parseBankExport(header+'\n385\tShark\t1\n385\tAbyssal whip\t1'),/inconsistent/);
});

test('Data Export clipboard JSON and saved bank files produce the same snapshot', () => {
  const rows = [
    {id:10828,quantity:1,name:'Helm of Neitiznot'},
    {id:385,quantity:125,name:'Shark'},
    {id:200000,quantity:1,name:'Item name, with comma'}
  ];
  assert.deepEqual(parseBankExport(JSON.stringify(rows)),rows);
  assert.deepEqual(parseBankExport(rows.map(row=>JSON.stringify(row)).join('\r\n')),rows);
  assert.deepEqual(parseBankExport(rows.map(row=>[row.id,row.quantity,row.name].join(',')).join('\n')),rows);
  assert.throws(()=>parseBankExport('[{"id":385'),/incomplete or invalid/);
  assert.throws(()=>parseBankExport('[{"id":385,"quantity":[3],"name":"Shark"}]'),/invalid item row/);
  assert.throws(()=>parseBankExport('{"bank":[{"id":385,"quantity":3,"name":"Shark"}]}'),/invalid item row/);
});

test('a bank snapshot feeds confirmed gear while later imports can replace only the snapshot', () => {
  const state={owned:['Dragon defender'],levels:{Attack:85,Defence:85},bank:{items:parseBankExport(firstExport)}};
  const loadout=buildLoadout(state,'scurrius','slash');
  assert.deepEqual(loadout[0].item,{name:'Abyssal whip',confirmed:true});
  assert.deepEqual(loadout.find(slot=>slot.slot==='Head').item,{name:'Helm of neitiznot',confirmed:true});
  assert.ok(loadout.some(slot=>slot.item.name==='Dragon defender'));
  state.bank={items:parseBankExport(header+'\n385\tShark\t80')};
  assert.deepEqual(equipmentOwned(state),['Dragon defender','Shark']);
  assert.equal(buildLoadout(state,'scurrius','slash')[0].item,null);
});

test('cloud load reviews a different snapshot and preserves local bank data by default', () => {
  const bank={at:'2026-12-03T19:00:00Z',items:parseBankExport(firstExport)};
  const local={owned:['Dragon defender'],history:[],supplies:{},bank};
  const defaults={levels:{}};
  const older={equipment:{owned:[]}};
  const remoteBank={at:'2026-12-03T20:00:00Z',items:parseBankExport(header+'\n385\tShark\t80')};
  const remote={equipment:{owned:local.owned,bank:remoteBank}};
  assert.deepEqual(cloudInventoryChanges(local,remote),['Cloud bank snapshot · 1 item types']);
  assert.equal(mergeCloudProgress(defaults,local,remote,false).bank,bank);
  assert.equal(mergeCloudProgress(defaults,local,remote,true).bank,remoteBank);
  assert.equal(mergeCloudProgress(defaults,local,older,true).bank,bank);
});
