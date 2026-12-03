const productionOrigin = 'https://jsamjenkins41997-crypto.github.io';
const productionScope = '/ironman-companion/';
const stagingOrigin = 'https://ironman-companion-staging.pages.dev';
const productionProject = 'uifbypnmarhfpsrfjmha';
const developmentProject = 'lxswwnspqvwrqcjsklke';

export function resolveEnvironment(location, deployment) {
  const { origin, pathname, protocol, hostname } = new URL(location);
  const production = origin === productionOrigin &&
    (pathname === productionScope || pathname === productionScope + 'index.html');
  const loopback = protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  const development = (origin === stagingOrigin || loopback) &&
    ['/', '/index.html'].includes(pathname);

  const expectedName = production ? 'production' : development ? 'development' : 'local';
  const project = production ? productionProject : development ? developmentProject : null;
  const expectedUrl = project && 'https://' + project + '.supabase.co';
  const cloud = expectedUrl && deployment?.name === expectedName && deployment.url === expectedUrl &&
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(deployment.key) ? deployment : null;

  const name = cloud ? expectedName : 'local';
  const live = name === 'production';
  return {
    name,
    cloud,
    storageKey: live ? 'ironman-v1' : 'ironman-companion:' + name + ':progress',
    authStorageKey: live ? 'sb-' + productionProject + '-auth-token' :
      'ironman-companion:' + name + ':auth',
    redirectTo: cloud ? origin + (production ? productionScope : '/') : null
  };
}
