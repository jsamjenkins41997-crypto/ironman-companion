import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import production from '../deployment.js';
import { resolveEnvironment } from '../environment.js';

const live = 'https://jsamjenkins41997-crypto.github.io/ironman-companion/';
const stage = 'https://ironman-companion-staging.pages.dev/';
const local = 'http://localhost:8080/';
const development = {
  name: 'development',
  url: 'https://lxswwnspqvwrqcjsklke.supabase.co',
  key: 'sb_publishable_test'
};

test('production reuses the existing progress and session and canonicalizes auth redirects', () => {
  const env = resolveEnvironment(live + 'index.html?code=value', production);
  assert.equal(env.cloud, production);
  assert.equal(env.storageKey, 'ironman-v1');
  assert.equal(env.authStorageKey, 'sb-uifbypnmarhfpsrfjmha-auth-token');
  assert.equal(env.redirectTo, live);
});

test('staging and loopback use isolated development keys', () => {
  for (const location of [stage, local, 'http://127.0.0.1:8080/', 'http://[::1]:8080/']) {
    const env = resolveEnvironment(location, development);
    assert.equal(env.cloud, development);
    assert.equal(env.storageKey, 'ironman-companion:development:progress');
    assert.equal(env.authStorageKey, 'ironman-companion:development:auth');
    assert.equal(env.redirectTo, location);
  }
});

test('wrong artifact, project, key, or URL cannot open cloud access', () => {
  for (const [location, config] of [
    [live, development],
    [stage, production],
    [local, production],
    [live, { ...production, url: development.url }],
    [stage, { ...development, url: production.url }],
    [stage, { ...development, key: 'sb_secret_example' }],
    [stage, undefined],
    ['https://example.com/', development],
    [stage + 'nested/', development],
    [live.replace('/ironman-companion/', '/other-app/'), production],
    [live.replace('https:', 'http:'), production]
  ]) {
    const env = resolveEnvironment(location, config);
    assert.equal(env.cloud, null);
    assert.equal(env.storageKey, 'ironman-companion:local:progress');
  }
});

const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');

function setupWorker(scope) {
  const handlers = {};
  const deleted = [];
  const precached = [];
  const opened = [];
  const owns = 'ironman-companion:' + encodeURIComponent(scope) + ':';
  const caches = {
    keys: async () => [owns + 'v2', owns + 'v22', owns + 'v23', 'ironman-v2', 'unrelated-app'],
    delete: async key => deleted.push(key),
    open: async key => {
      opened.push(key);
      return {
        addAll: async urls => precached.push(...urls),
        match: async request => 'cached ' + (request.url ?? request)
      };
    }
  };
  vm.runInNewContext(worker, {
    URL, caches, fetch: async () => { throw new Error('offline'); },
    self: { registration: { scope }, addEventListener: (type, handler) => { handlers[type] = handler; } }
  });
  function fire(type, request) {
    let done;
    const receive = promise => { done = promise; };
    handlers[type]({ request, waitUntil: receive, respondWith: receive });
    return done;
  }
  return { deleted, precached, opened, owns, fire };
}

test('worker precaches each deployment and deletes only its own old cache names', async () => {
  for (const scope of [live, stage]) {
    const worker = setupWorker(scope);
    await worker.fire('install');
    assert.equal(worker.precached.length, 17);
    assert.ok(worker.precached.every(url => url.startsWith(scope)));
    assert.ok(worker.precached.includes(scope + 'deployment.js'));
    assert.ok(worker.precached.includes(scope + 'target-matchups.js'));
    assert.ok(worker.precached.includes(scope + 'trip-stock.js'));
    assert.ok(worker.precached.includes(scope + 'combat-preview.js'));
    await worker.fire('activate');
    assert.deepEqual(worker.deleted, [worker.owns + 'v2', worker.owns + 'v22']);
    assert.deepEqual(worker.opened, [worker.owns + 'v23']);
  }
});

test('offline navigation uses its scoped cache; remote requests and unrelated pages bypass it', async () => {
  const worker = setupWorker(live);
  assert.equal(await worker.fire('fetch', { method: 'GET', mode: 'navigate', url: live + '?code=x' }), 'cached ' + live);
  assert.deepEqual(worker.opened, [worker.owns + 'v23']);
  for (const url of [stage, development.url + '/auth/v1/token', live + 'other', new URL('/other-app/', live).href]) {
    assert.equal(worker.fire('fetch', { method: 'GET', mode: 'navigate', url }), undefined);
  }
  assert.equal(worker.fire('fetch', { method: 'POST', url: live }), undefined);
});

test('the shipped HTML contains a syntactically valid application module', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const script = html.match(/<script type="module">([\s\S]+?)<\/script>/)?.[1];
  assert.ok(script);
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: script, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
