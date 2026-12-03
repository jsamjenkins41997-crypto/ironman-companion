const catalogPath = 'weirdgloop/osrs-dps-calc/main/cdn/json/equipment.json';
export const equipmentSource = 'https://github.com/weirdgloop/osrs-dps-calc/blob/main/cdn/json/equipment.json';
let request;

const wikiItemNames = new Map([
  ['corrupted bowfa','Bow of faerdhinen (c)'],
  ['sharks','Shark'],
  ['karambwans','Cooked karambwan'],
  ['super combat(4)','Super combat potion(4)'],
  ['stamina(4)','Stamina potion(4)']
]);
const genericInventory = new Set(['food','ammo or charges','rune pouch or spell runes','pickaxe or room spawn','teleport out']);

export function itemWikiUrl(name) {
  if (!name || genericInventory.has(name.toLowerCase())) return null;
  const search = wikiItemNames.get(name.toLowerCase()) ?? name.replace(/[’‘]/g,"'");
  const url = new URL('https://oldschool.runescape.wiki/w/Special:Search');
  url.searchParams.set('search',search);
  url.searchParams.set('go','Go');
  return url.href;
}

export function loadItemCatalog() {
  request ??= fetch('https://raw.githubusercontent.com/' + catalogPath, {
    credentials: 'omit', signal: AbortSignal.timeout(10000)
  }).then(async response => {
    if (!response.ok) throw new Error('Equipment catalog unavailable');
    const items = await response.json();
    if (!Array.isArray(items) || !items.length) throw new Error('Equipment catalog unavailable');
    return items.filter(item => item.name && item.slot && item.offensive && item.defensive && item.bonuses);
  }).catch(error => {
    request = undefined;
    throw error;
  });
  return request;
}

export function searchItems(items, query, key, limit = 12) {
  const search = key(query);
  if (!search) return [];
  const words = search.split(' ');
  const matches = items.map(item => {
    const name = key(item.name);
    const label = key([item.name, item.version].filter(Boolean).join(' '));
    const rank = name === search || label === search ? 0 : name.startsWith(search) ? 1 :
      label.includes(search) ? 2 : words.every(word => label.includes(word)) ? 3 : 4;
    return {item, rank};
  }).filter(match => match.rank < 4);
  matches.sort((a, b) => a.rank - b.rank || Number(Boolean(a.item.version)) - Number(Boolean(b.item.version)) ||
    a.item.name.localeCompare(b.item.name));
  const seen = new Set();
  return matches.filter(({item}) => {
    const display = item.name + '|' + (item.version ?? '');
    if (seen.has(display)) return false;
    seen.add(display);
    return true;
  }).slice(0, limit).map(match => match.item);
}

function exportRows(paste) {
  const content = paste.trim();
  const [first, ...rest] = content.split(/\r?\n/);
  const lines = [first, ...rest].filter(line => line.trim());
  try {
    if (first.startsWith('[')) return JSON.parse(content);
    if (first.startsWith('{')) return lines.map(line => JSON.parse(line));
  } catch {
    throw new Error('The Data Export JSON is incomplete or invalid. Export the Bank card again.');
  }
  if (first.toLowerCase() === 'item id\titem name\titem quantity') {
    return rest.filter(line => line.trim()).map(line => {
      const [id, name, quantity, ...extra] = line.split('\t');
      return extra.length ? null : {id, name, quantity};
    });
  }
  if (/^\d+,\d+,/.test(first)) {
    return lines.map(line => {
      const match = /^(\d+),(\d+),(.+)$/.exec(line);
      return match ? {id:match[1], quantity:match[2], name:match[3]} : null;
    });
  }
  throw new Error('Paste a RuneLite Bank Memory table including its header, or export the Bank card from Data Export.');
}

export function parseBankExport(paste) {
  const rows = exportRows(paste);
  const byId = new Map();
  const integerField = value => typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value));
  for (const row of rows) {
    const name = typeof row?.name === 'string' ? row.name.trim() : '';
    const id = Number(row?.id);
    const quantity = Number(row?.quantity);
    if (!integerField(row?.id) || !Number.isSafeInteger(id) || id < 1 ||
        !name || !integerField(row?.quantity) || !Number.isSafeInteger(quantity) || quantity < 0)
      throw new Error('The bank export contains an invalid item row. Copy the full table again.');
    if (!quantity) continue;
    const previous = byId.get(id);
    const total = quantity + (previous?.quantity ?? 0);
    if ((previous && previous.name !== name) || !Number.isSafeInteger(total))
      throw new Error('The bank export contains inconsistent item IDs.');
    byId.set(id, {id, name, quantity: total});
  }
  if (!byId.size) throw new Error('The bank export contains no items with positive quantities.');
  return [...byId.values()];
}

export function bankItems(state) {
  return Array.isArray(state.bank?.items) ? state.bank.items : [];
}

export function equipmentOwned(state) {
  return [...state.owned, ...bankItems(state).map(item => item.name)];
}
