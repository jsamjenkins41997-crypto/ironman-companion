import { copyFile, mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveEnvironment } from '../environment.js';
import production from '../deployment.js';

const target = process.argv[2];
if (!['production', 'development'].includes(target)) {
  throw new Error('Usage: node scripts/build.mjs production|development');
}

const hosts = {
  production: 'https://jsamjenkins41997-crypto.github.io/ironman-companion/',
  development: 'https://ironman-companion-staging.pages.dev/'
};
const development = {
  name: 'development',
  url: 'https://lxswwnspqvwrqcjsklke.supabase.co',
  key: process.env.IRONMAN_DEV_SUPABASE_KEY
};
const deployment = target === 'production' ? production : development;
if (!resolveEnvironment(hosts[target], deployment).cloud) {
  throw new Error('Invalid ' + target + ' configuration. Development requires IRONMAN_DEV_SUPABASE_KEY.');
}
const other = target === 'production' ? 'development' : 'production';
if (resolveEnvironment(hosts[other], deployment).cloud) {
  throw new Error('Deployment was accepted on the wrong host');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
await mkdir(dist, { recursive: true });
// Build in a new directory and publish it only after all checks pass.
const candidate = await mkdtemp(join(dist, '.build-'));
const assets = ['index.html', 'sw.js', 'environment.js', 'progress.js', 'encounters.js', 'loadouts.js', 'encounter-planner.js', 'progression-advice.js', 'raid-advice.js', 'manifest.json', 'icon.svg', 'gear-slots.css', 'item-catalog.js', 'combat-preview.js', 'target-matchups.js', 'trip-stock.js'];
const keyPattern = /sb_(?:publishable|secret)_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;
for (const name of assets) {
  const source = join(root, name);
  if (keyPattern.test(await readFile(source, 'utf8'))) {
    throw new Error('Unexpected embedded API key in ' + name);
  }
  await copyFile(source, join(candidate, name));
}
await writeFile(join(candidate, 'deployment.js'), 'export default ' + JSON.stringify(deployment, null, 2) + ';\n');
const output = join(dist, target);
try {
  await rename(candidate, output);
} catch (error) {
  throw new Error('Could not publish ' + output + '. Move or remove the previous output before rebuilding.', { cause: error });
}
console.log(output);
