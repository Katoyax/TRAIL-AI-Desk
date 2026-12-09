import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { ACCEPTANCE_DATA_DIRECTORY, runHarness, initializeAcceptanceIndexes } from '../acceptance/harness.mjs';
import { parseHarnessArguments, harnessMain } from '../acceptance/cli.mjs';
import { createFixturePlan, trackFixtureConnection } from '../acceptance/fixtures.mjs';
import { createMemoryKnowledgeConnection } from './helpers/memory-knowledge.mjs';
import { isolateTestEnvironment } from './helpers/test-environment.mjs';

isolateTestEnvironment();
const config = () => ({ NODE_ENV: 'development', MONGODB_TARGET: 'local-acceptance', PORT: '3001',
  MONGODB_URI: 'mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true',
  MONGODB_DATABASE: 'trail_db', MONGODB_SEED_DEMO: 'false', KNOWLEDGE_DEMO_ENABLED: 'false', SOURCE_REFRESH_ENABLED: 'false' });
const options = (mode = 'preflight') => ({ execute: true, mode, dataDirectory: ACCEPTANCE_DATA_DIRECTORY, ...(mode === 'scenarios' ? { allowFixtures: true } : {}) });

// Records every connection, read-only identity command, index mutation and fixture callback in memory.
function fakeHarness() {
  const calls = [];
  const indexes = new Map();
  const identity = {
    hello: { ok: 1, setName: 'trailAcceptance01', isWritablePrimary: true, me: 'localhost:27018', primary: 'localhost:27018', hosts: ['localhost:27018'] },
    getCmdLineOpts: { ok: 1, parsed: { net: { port: 27018, bindIp: '127.0.0.1' }, replication: { replSetName: 'trailAcceptance01' }, storage: { dbPath: ACCEPTANCE_DATA_DIRECTORY } } },
    replSetGetConfig: { ok: 1, config: { _id: 'trailAcceptance01', members: [{ _id: 0, host: 'localhost:27018' }] } },
  };
  const state = { occupied: false, badIndex: false };
  const database = { databaseName: 'trail_db', listCollections: () => ({ toArray: async () => [...indexes.keys()].map((name) => ({ name })) }),
    collection(name) {
      if (!indexes.has(name)) indexes.set(name, []);
      return {
        findOne: async () => state.occupied ? { _id: 'synthetic-existing-row' } : null,
        aggregate: () => ({ toArray: async () => [] }),
        createIndex: async (key, settings = {}) => {
          calls.push('write:index');
          const text = Object.values(key).includes('text');
          indexes.get(name).push({ key: text ? { _fts: 'text', _ftsx: 1 } : key, ...settings,
            ...(text ? { weights: Object.fromEntries(Object.keys(key).map((field) => [field, settings.weights?.[field] || 1])) } : {}) });
        },
        listIndexes: () => ({ toArray: async () => state.badIndex ? [] : indexes.get(name) }),
      };
    },
  };
  const client = { options: { directConnection: true, replicaSet: 'trailAcceptance01' },
    connect: async () => { calls.push('connect:mock'); }, close: async () => { calls.push('close:mock'); },
    db(name) {
      return name === 'admin' ? { command: async (command) => {
        const key = Object.keys(command)[0]; calls.push(`read:${key}`);
        assert.ok(['hello', 'getCmdLineOpts', 'replSetGetConfig'].includes(key));
        return identity[key];
      } } : database;
    },
  };
  return { client, calls, identity, indexes, state, database,
    dependencies: { clientFactory: async (uri) => { assert.equal(uri, config().MONGODB_URI); calls.push('factory:mock'); return client; },
      resolvePath: async (path) => path, scenarios: async () => { calls.push('write:fixtures'); return { scenarios: ['mocked'], manifest: [] }; } },
  };
}

test('harness preflight validates identity read-only and closes the injected client without indexes or fixtures', async () => {
  const f = fakeHarness();
  const result = await runHarness({ config: config(), options: options(), ...f.dependencies });
  assert.equal(result.writes, false);
  assert.equal(result.identity.database, 'trail_db');
  assert.deepEqual(f.calls, ['factory:mock', 'connect:mock', 'read:hello', 'read:getCmdLineOpts', 'read:replSetGetConfig', 'close:mock']);
});

test('harness requires explicit execution, fixture-write opt-in and a closed option set before client construction', async () => {
  for (const settings of [undefined, {}, { ...options(), execute: false }, { ...options(), allowFixtures: true },
    { ...options('scenarios'), allowFixtures: false }, { ...options(), mode: 'cleanup' }, { ...options(), drop: true }]) {
    const f = fakeHarness();
    await assert.rejects(runHarness({ config: config(), options: settings, ...f.dependencies }));
    assert.equal(f.calls.length, 0);
  }
});

test('in-flight option mutation cannot turn a read-only preflight into fixture execution', async () => {
  const f = fakeHarness(); const settings = options(); const configuration = config();
  const result = await runHarness({ config: configuration, options: settings, ...f.dependencies,
    resolvePath: async (path) => {
      settings.mode = 'scenarios'; settings.allowFixtures = true;
      configuration.GEMINI_API_KEY = 'synthetic-never-use';
      return path;
    },
  });
  assert.equal(result.mode, 'preflight');
  assert.equal(f.calls.some((call) => call.startsWith('write:')), false);
});

test('harness rejects missing, normal Local, Atlas, remote, port, replica-set, database and unsafe profile settings before connection', async () => {
  const uri = config().MONGODB_URI;
  for (const patch of [{ MONGODB_TARGET: undefined }, { MONGODB_TARGET: 'local' }, { MONGODB_TARGET: 'atlas' },
    { NODE_ENV: 'production' }, { NODE_ENV: 'test' }, { MONGODB_URI: '' }, { MONGODB_DATABASE: 'different' },
    { MONGODB_URI: uri.replace('127.0.0.1', 'remote.example.test') }, { MONGODB_URI: uri.replace('27018', '27017') },
    { MONGODB_URI: uri.replace('trailAcceptance01', 'rs0') }, { MONGODB_URI: 'mongodb+srv://example.test/trail_db' },
    { MONGODB_URI: uri.replace('directConnection=true', 'directConnection=false') }, { MONGODB_SEED_DEMO: 'true' },
    { KNOWLEDGE_DEMO_ENABLED: 'true' }, { SOURCE_REFRESH_ENABLED: 'true' }, { GEMINI_API_KEY: 'synthetic-never-use' }]) {
    const f = fakeHarness();
    await assert.rejects(runHarness({ config: { ...config(), ...patch }, options: options(), ...f.dependencies }));
    assert.equal(f.calls.length, 0);
  }
});

test('harness rejects unapproved directories, traversal and physical aliases before connection', async () => {
  for (const path of [undefined, '', 'C:\\data', ACCEPTANCE_DATA_DIRECTORY + '\\..\\data', 'relative/data']) {
    const f = fakeHarness();
    await assert.rejects(runHarness({ config: config(), options: { ...options(), dataDirectory: path }, ...f.dependencies }));
    assert.equal(f.calls.length, 0);
  }
  const f = fakeHarness();
  await assert.rejects(runHarness({ config: config(), options: options(), ...f.dependencies, resolvePath: async () => 'C:\\existing-database' }));
  assert.equal(f.calls.length, 0);
});

test('identity mismatches and permission errors prevent every index and fixture write', async () => {
  const mutations = [
    (f) => { f.identity.hello.setName = 'rs0'; }, (f) => { f.identity.hello.isWritablePrimary = false; },
    (f) => { f.identity.hello.hosts = ['remote.example.test:27018']; }, (f) => { f.identity.hello.me = 'localhost:27017'; },
    (f) => { f.identity.hello.primary = 'remote.example.test:27018'; }, (f) => { f.identity.hello.arbiters = ['localhost:27017']; },
    (f) => { f.identity.getCmdLineOpts.ok = 0; }, (f) => { f.identity.getCmdLineOpts.parsed.net.port = 27017; },
    (f) => { f.identity.getCmdLineOpts.parsed.net.bindIp = '0.0.0.0'; },
    (f) => { f.identity.getCmdLineOpts.parsed.storage.dbPath = 'C:\\real-data'; },
    (f) => { f.identity.getCmdLineOpts.parsed.replication.replSetName = 'rs0'; },
    (f) => { f.identity.replSetGetConfig.config.members.push({ host: 'localhost:27017' }); },
    (f) => { f.client.options.directConnection = false; }, (f) => { f.database.databaseName = 'other'; },
  ];
  for (const mutate of mutations) {
    const f = fakeHarness(); mutate(f);
    await assert.rejects(runHarness({ config: config(), options: options('scenarios'), ...f.dependencies }));
    assert.equal(f.calls.some((call) => call.startsWith('write:')), false);
    assert.equal(f.calls.at(-1), 'close:mock');
  }
});

test('identity is rechecked on the same client before initialization and every requested startup index is verified before scenarios', async () => {
  const f = fakeHarness();
  const result = await runHarness({ config: config(), options: options('scenarios'), ...f.dependencies });
  assert.ok(result.indexes.verifiedDefinitions > 20);
  assert.equal(f.calls.filter((call) => call === 'factory:mock').length, 1);
  assert.equal(f.calls.filter((call) => call === 'read:hello').length, 3);
  assert.ok(f.calls.indexOf('write:index') > f.calls.indexOf('read:replSetGetConfig'));
  assert.equal(f.calls.at(-2), 'write:fixtures');
});

test('populated acceptance databases and missing indexes fail closed without fixture insertion', async () => {
  for (const mode of ['populated', 'index']) {
    const f = fakeHarness(); f.database.collection('users');
    f.state.occupied = mode === 'populated'; f.state.badIndex = mode === 'index';
    await assert.rejects(runHarness({ config: config(), options: options('scenarios'), ...f.dependencies }));
    assert.equal(f.calls.includes('write:fixtures'), false);
    if (mode === 'populated') assert.equal(f.calls.includes('write:index'), false);
  }
});

test('index initialization cannot bypass its supplied identity gate', async () => {
  const f = fakeHarness();
  await assert.rejects(initializeAcceptanceIndexes(f.client, config(), async () => { throw new Error('Identity changed'); }));
  assert.equal(f.calls.some((call) => call.startsWith('write:')), false);
});

test('fixture plans are clearly synthetic and identifier tracking retains no credentials or source content', async () => {
  const plan = createFixturePlan();
  assert.equal(plan.accounts.filter((item) => item.role === 'admin').length, 1);
  for (const role of ['student', 'knowledge_manager']) assert.equal(plan.accounts.filter((item) => item.role === role).length, 2);
  assert.equal(plan.offices.length, 2);
  assert.ok(plan.accounts.every((item) => item.email.endsWith('@example.test') && item.name.startsWith('ACCEPTANCE ONLY')));
  assert.ok(plan.offices.every((item) => item.name.includes(plan.runId)));
  assert.equal(JSON.stringify(plan).includes('password'), false);
  const manifest = [], events = [];
  const connection = trackFixtureConnection(createMemoryKnowledgeConnection(), manifest, (value) => events.push(value));
  await connection.database.collection('users').insertOne({ id: plan.runId, passwordHash: 'synthetic-private-value' });
  assert.deepEqual(manifest, [{ collection: 'users', key: 'id', id: plan.runId }]);
  assert.equal(JSON.stringify(events).includes('synthetic-private-value'), false);
  assert.throws(() => connection.database.collection('unrelated').deleteMany({}), /unapproved/);
});

test('CLI parsing and failure reporting reject ambiguous switches and never print raw errors', async () => {
  for (const args of [['--execute', '--execute'], ['--mode'], ['--cleanup'], ['--env-file=x']]) assert.throws(() => parseHarnessArguments(args));
  const output = [];
  assert.equal(await harnessMain({ execArgs: [], args: ['--execute', '--mode', 'preflight'], run: async () => { throw new Error('synthetic-private-value'); }, output: (value) => output.push(value) }), 1);
  assert.equal(JSON.stringify(output).includes('synthetic-private-value'), false);
});

test('all harness unit paths use injected clients; importing CLI and scenarios cannot execute with opt-in inherited in argv', async (t) => {
  t.mock.method(MongoClient.prototype, 'connect', () => { throw new Error('Real MongoDB connections are forbidden in unit tests'); });
  const f = fakeHarness();
  await runHarness({ config: config(), options: options('scenarios'), ...f.dependencies });
  const script = `import { MongoClient } from 'mongodb';
    MongoClient.prototype.connect = () => { process.exit(91); };
    const net = await import('node:net'); net.Socket.prototype.connect = () => { process.exit(92); };
    process.argv.push('--execute', '--mode', 'scenarios', '--allow-fixtures');
    await import('./server/acceptance/cli.mjs'); await import('./server/acceptance/scenarios.mjs');`;
  const environment = { ...config() };
  for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP']) if (process.env[key]) environment[key] = process.env[key];
  // Resolve the child imports from the repository even when npm runs this suite inside server/.
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: fileURLToPath(new URL('../..', import.meta.url)), env: environment, encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, result.stderr);
});

test('ordinary backend runner imports only mocked harness tests and never invokes the live CLI', async () => {
  const runner = await readFile(new URL('./run.mjs', import.meta.url), 'utf8');
  assert.equal(runner.includes('acceptance/cli.mjs'), false);
  assert.equal(runner.includes('runHarness('), false);
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts.test, 'node test/run.mjs');
  assert.equal(pkg.scripts['test:acceptance'], 'node acceptance/cli.mjs');
});
