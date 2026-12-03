export function mergeCounters(...sources) {
  const counters = new Map();
  for (const source of sources) {
    for (const [name, value] of Object.entries(source ?? {})) {
      if (Number.isFinite(value) && value >= 0) {
        counters.set(name, Math.max(counters.get(name) ?? 0, value));
      }
    }
  }
  return Object.fromEntries(counters);
}

export function cloudInventoryChanges(local, cloud) {
  const changes = [];
  const cloudBank = cloud.equipment?.bank;
  if (Array.isArray(cloudBank?.items) && JSON.stringify(cloudBank) !== JSON.stringify(local.bank)) {
    changes.push('Cloud bank snapshot · ' + cloudBank.items.length + ' item types');
  }
  if (Array.isArray(cloud.equipment?.owned)) {
    const localItems = new Set(local.owned);
    const cloudItems = new Set(cloud.equipment.owned);
    const added = [...cloudItems].filter(item => !localItems.has(item));
    const removed = [...localItems].filter(item => !cloudItems.has(item));
    if (added.length) changes.push('Cloud adds ' + added.join(', '));
    if (removed.length) changes.push('Cloud removes ' + removed.join(', '));
  }
  for (const [item, count] of Object.entries(cloud.supplies ?? {})) {
    if (Number.isFinite(count) && count >= 0 && local.supplies[item] !== count) {
      changes.push(item + ' · This device: ' + (local.supplies[item] ?? '—') + ' · Cloud: ' + count);
    }
  }
  return changes;
}

export function mergeCloudProgress(defaults, local, cloud, useCloudInventory) {
  const cloudSupplies = Object.fromEntries(Object.entries(cloud.supplies ?? {})
    .filter(([, count]) => Number.isFinite(count) && count >= 0));
  const history = new Map();
  for (const entry of [...local.history, ...(cloud.objectives?.history ?? [])]) {
    history.set(JSON.stringify([entry.at, entry.msg]), entry);
  }
  const sync = { ...local.sync, ...cloud.sync_metadata };
  const snapshots = [local.sync?.wom, cloud.sync_metadata?.wom].filter(value => Number.isFinite(Date.parse(value)));
  if (snapshots.length) sync.wom = snapshots.sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  return {
    ...local,
    rsn: cloud.rsn || local.rsn,
    levels: mergeCounters(defaults.levels, local.levels, cloud.levels),
    xp: mergeCounters(local.xp, cloud.objectives?.xp),
    kc: mergeCounters(local.kc, cloud.boss_kc),
    owned: useCloudInventory && Array.isArray(cloud.equipment?.owned) ? [...cloud.equipment.owned] : local.owned,
    bank: useCloudInventory && Array.isArray(cloud.equipment?.bank?.items) ? cloud.equipment.bank : local.bank,
    supplies: useCloudInventory ? { ...local.supplies, ...cloudSupplies } : local.supplies,
    hours: cloud.preferences?.afk_hours || local.hours,
    attention: cloud.preferences?.attention || local.attention,
    focus: cloud.preferences?.focus || local.focus,
    collectionLog: local.collectionLog ?? cloud.objectives?.collection_log,
    deferred: cloud.objectives?.deferred ?? local.deferred,
    history: [...history.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    sync
  };
}
