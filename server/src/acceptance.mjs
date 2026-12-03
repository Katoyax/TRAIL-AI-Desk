import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOCAL_ACCEPTANCE_TARGET, validateConfig } from './config.mjs';

// Starts only the explicitly selected acceptance entry point without loading an environment file.
export function runAcceptance({ config = process.env, args = process.argv.slice(2), launch = spawnSync } = {}) {
  if (config.MONGODB_TARGET !== LOCAL_ACCEPTANCE_TARGET.name) throw new Error('The acceptance launcher requires MONGODB_TARGET=local-acceptance.');
  validateConfig(config);
  const [action, ...fields] = args;
  if (!['start', 'provision'].includes(action) || action === 'start' && fields.length) {
    throw new Error('Choose acceptance start or provision with supported provisioning fields.');
  }
  const entry = fileURLToPath(new URL(action === 'start' ? './server.mjs' : './auth/provision.mjs', import.meta.url));
  const result = launch(process.execPath, [entry, ...fields], { env: { ...config }, stdio: 'inherit' });
  if (result.error) throw new Error('The acceptance process could not start. Check the installed Node executable.');
  return result.status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = runAcceptance(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
