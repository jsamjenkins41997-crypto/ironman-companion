const catalogPath = 'weirdgloop/osrs-dps-calc/main/cdn/json/equipment.json';
export const equipmentSource = 'https://github.com/weirdgloop/osrs-dps-calc/blob/main/cdn/json/equipment.json';
let request;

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

export function parseBankExport(paste) {
  const [header, ...lines] = paste.trim().split(/\r?\n/);
  if (header.toLowerCase() !== 'item id\titem name\titem quantity')
    throw new Error('Paste the full item table copied from RuneLite Bank Memory, including its header.');
  const byId = new Map();
  for (const line of lines) {
    if (!line.trim()) continue;
    const [idText, rawName, countText, ...extra] = line.split('\t');
    const name = rawName?.trim();
    const id = Number(idText);
    const quantity = Number(countText);
    if (extra.length || !/^\d+$/.test(idText) || !Number.isSafeInteger(id) || id < 1 ||
        !name || !/^\d+$/.test(countText ?? '') || !Number.isSafeInteger(quantity))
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
