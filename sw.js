const scope = new URL(self.registration.scope);
const cachePrefix = 'ironman-companion:' + encodeURIComponent(scope.href) + ':';
const cache = cachePrefix + 'v23';
const shell = ['./', './index.html', './environment.js', './progress.js', './encounters.js', './loadouts.js', './encounter-planner.js', './progression-advice.js', './raid-advice.js', './deployment.js', './manifest.json', './icon.svg', './gear-slots.css', './item-catalog.js', './combat-preview.js', './target-matchups.js', './trip-stock.js']
  .map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cache).then(store => store.addAll(shell)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(cachePrefix) && key !== cache)
      .map(key => caches.delete(key))
  )));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const navigation = event.request.mode === 'navigate' && shell.slice(0, 2).includes(url.origin + url.pathname);
  if (!navigation && !shell.includes(url.href)) return;

  event.respondWith(fetch(event.request).catch(async () => {
    const store = await caches.open(cache);
    return (await store.match(navigation ? shell[0] : event.request)) || Response.error();
  }));
});
