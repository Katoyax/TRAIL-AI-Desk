import { pathToFileURL } from 'node:url';
import { runHarness } from './harness.mjs';

// Parses a closed option set; neither importing this module nor omitting opt-in can connect.
export function parseHarnessArguments(args) {
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const name = args[index];
    const key = { '--execute': 'execute', '--allow-fixtures': 'allowFixtures', '--mode': 'mode', '--data-directory': 'dataDirectory' }[name];
    if (!key || Object.hasOwn(options, key)) throw new Error('Unknown or duplicate harness argument.');
    options[key] = ['execute', 'allowFixtures'].includes(key) ? true : args[++index];
    if (options[key] === undefined) throw new Error('A harness argument value is missing.');
  }
  return options;
}

// Uses only process settings and prints allowlisted evidence, never raw exception details.
export async function harnessMain({ args = process.argv.slice(2), config = process.env, execArgs = process.execArgv,
  run = runHarness, output = (event) => console.log(JSON.stringify(event)) } = {}) {
  try {
    if (execArgs.length) throw new Error('Use bare Node without preload or environment-file options.');
    const result = await run({ config, options: parseHarnessArguments(args), evidence: output });
    output({ status: 'completed', ...result });
    return 0;
  } catch {
    output({ status: 'failed', message: 'Acceptance stopped. Check explicit opt-ins, fixed target/data path and the last completed evidence stage. No automatic cleanup was run.' });
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await harnessMain();
