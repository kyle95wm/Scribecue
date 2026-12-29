// Deploys the relay: `npm run deploy`. With SCRIBECUE_RELAY set in the .env file in the main
// folder, it's served there, with the settings below in place of the ones in wrangler.toml.
// They go into wrangler.local.toml, which git ignores and each deploy writes again, so an
// update to wrangler.toml still reaches it. scripts/docker-addresses.sh reads the same
// settings for the app.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// wrangler.toml with this copy's settings, or null when it has none.
export function localConfig(toml, env) {
  const get = (name) => String(env[name] || '').trim();
  const address = (name, value, protocol, example) => {
    let u = null;
    try { u = new URL(value); } catch { /* said below */ }
    if (!u || u.protocol !== protocol || u.username || u.search || u.hash) throw new Error(`In .env: ${name} should look like ${example}`);
    return u;
  };
  const relay = get('SCRIBECUE_RELAY');
  if (!relay) {
    if (get('SCRIBECUE_WEB_APP') || get('SCRIBECUE_ORIGINS')) throw new Error('In .env: the other addresses need SCRIBECUE_RELAY too');
    return null;
  }
  const url = address('SCRIBECUE_RELAY', relay, 'wss:', 'wss://share.example.com');
  if (url.port || url.pathname !== '/') throw new Error('In .env: SCRIBECUE_RELAY should be only a host, such as wss://share.example.com');
  const web = get('SCRIBECUE_WEB_APP');
  const origins = web ? [address('SCRIBECUE_WEB_APP', web, 'https:', 'https://scribecue.example.com/').origin] : [];
  for (const o of get('SCRIBECUE_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean)) {
    origins.push(address('SCRIBECUE_ORIGINS', o, 'https:', 'https://scribecue.example.com, with commas between').origin);
  }
  const client = get('SCRIBECUE_GOOGLE_CLIENT_ID');
  if (!/^[\w.-]*$/.test(client)) throw new Error('In .env: SCRIBECUE_GOOGLE_CLIENT_ID has a character it should not');
  const put = (text, pattern, value) => {
    if (!pattern.test(text)) throw new Error(`wrangler.toml has changed: ${pattern} isn't in it`);
    return text.replace(pattern, (_, before) => `${before}"${value}"`);
  };
  let out = put(toml, /^(routes = \[\{ pattern = )"[^"]*"/m, url.hostname);
  out = put(out, /^(ORIGINS = )"[^"]*"/m, [...new Set(origins)].join(','));
  out = put(out, /^(GOOGLE_CLIENT_ID = )"[^"]*"/m, client);
  return { toml: `# Written by deploy.mjs from .env. Change that instead.\n${out}`, host: url.hostname, origins: [...new Set(origins)] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = here('../.env');
  const args = [];
  try {
    // As in Docker Compose, the shell's own settings win over the file's.
    const env = { ...(existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}), ...process.env };
    const local = localConfig(readFileSync(here('wrangler.toml'), 'utf8'), env);
    if (local) {
      writeFileSync(here('wrangler.local.toml'), local.toml);
      args.push('--config', 'wrangler.local.toml');
      console.log(`The relay for ${local.host}, from .env. Pages that may use it: ${['localhost', ...local.origins].join(', ')}`);
    }
  } catch (e) { console.error(e.message); process.exit(1); }
  const r = spawnSync(process.execPath, [here('node_modules/wrangler/bin/wrangler.js'), 'deploy', ...args, ...process.argv.slice(2)], { cwd: here('.'), stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
