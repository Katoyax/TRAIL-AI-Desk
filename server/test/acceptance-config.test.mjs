import test from 'node:test';
import assert from 'node:assert/strict';
import dns from 'node:dns';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validateConfig, validateMongoConfig, demoKnowledgeEnabled } from '../src/config.mjs';
import { connectMongo } from '../src/db/mongo.mjs';
import { createKnowledgeStore } from '../src/db/knowledge-store.mjs';
import { startServer } from '../src/server.mjs';
import { runAcceptance } from '../src/acceptance.mjs';
import { isolateTestEnvironment } from './helpers/test-environment.mjs';

isolateTestEnvironment();
const uri = 'mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true';
const safeConfig = () => ({ MONGODB_TARGET: 'local-acceptance', NODE_ENV: 'development', MONGODB_URI: uri, MONGODB_DATABASE: 'trail_db',
  PORT: '3001', MONGODB_SEED_DEMO: 'false', KNOWLEDGE_DEMO_ENABLED: 'false', SOURCE_REFRESH_ENABLED: 'false' });
const logger = { info() {}, warn() {}, error() {} };

// Captures actual startup decisions without opening an HTTP socket or constructing a database client.
function startupSpies(config) {
  const calls = { bindings: [], signals: new Map(), connected: 0, created: 0, closed: 0, emailJobs: 0, exits: [] };
  const connection = { client: { close: async () => { calls.closed++; } } };
  const server = {
    listen: (...args) => { calls.bindings.push(args.slice(0, 2)); args[2](); },
    close: (done) => done(),
    authService: { waitForEmailJobs: async () => { calls.emailJobs++; } },
  };
  return { calls, server, options: { config, logger,
    connect: async (options) => { calls.connected++; calls.connectionOptions = options; return connection; },
    createServer: (options) => { calls.created++; calls.serverOptions = options; return server; },
    runtimeProcess: { on: (signal, work) => calls.signals.set(signal, work), exit: (code) => calls.exits.push(code) },
  } };
}

// Gives subprocess rejection tests only OS essentials and explicit fictional acceptance settings.
function childEnvironment(overrides) {
  const env = { ...safeConfig(), ...overrides };
  for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP']) if (process.env[key]) env[key] = process.env[key];
  return env;
}

test('acceptance validates the exact development URI and its two allowed query options without connecting', () => {
  for (const value of [uri, uri.replace('replicaSet=trailAcceptance01&directConnection=true', 'directConnection=true&replicaSet=trailAcceptance01')]) {
    const config = { ...safeConfig(), MONGODB_URI: value };
    assert.equal(validateConfig(config), config);
    assert.deepEqual(validateMongoConfig(config), { mode: 'live', uri: value, databaseName: 'trail_db' });
  }
});

test('acceptance rejects production, test and missing environments even when the unit runner itself uses test mode', () => {
  for (const NODE_ENV of ['production', 'test', 'staging', undefined, '']) {
    assert.throws(() => validateConfig({ ...safeConfig(), NODE_ENV }), /NODE_ENV=development/);
  }
});

test('acceptance rejects alternate hosts, ports, credentials, databases, replica sets and URI options without disclosing the URI', () => {
  const invalid = [
    uri.replace('127.0.0.1', 'localhost'), uri.replace('127.0.0.1', '127.1'), uri.replace('127.0.0.1', '[::1]'),
    uri.replace('127.0.0.1', 'remote.example.test'), uri.replace('127.0.0.1', '127.0.0.1,remote.example.test'),
    uri.replace('27018', '27017'), uri.replace('27018', '27019'), uri.replace('/trail_db', '/another_db'),
    uri.replace('/trail_db', '/'), uri.replace('/trail_db', '/trail%5fdb'), uri.replace('trailAcceptance01', 'rs0'),
    uri.replace('&directConnection=true', ''), uri.replace('directConnection=true', 'directConnection=false'),
    uri.replace('replicaSet=trailAcceptance01&', ''), uri.replace('trailAcceptance01', 'trail%41cceptance01'),
    uri + '&replicaSet=trailAcceptance01', uri + '&directConnection=true', uri + '&tls=false', uri + '&proxyHost=remote.example.test',
    uri + '#fragment', uri + '?other=value', uri.replace('127.0.0.1', 'fixture:fictional-password@127.0.0.1'),
    'mongodb+srv://fixture:fictional-password@cluster1.9duxxbp.mongodb.net/trail_db', 'invalid URI',
    'mongodb+srv://trail_db:test-password@cluster1.9duxxbp.mongodb.net/',
  ];
  for (const value of invalid) {
    let error;
    try { validateConfig({ ...safeConfig(), MONGODB_URI: value }); } catch (caught) { error = caught; }
    assert.ok(error instanceof Error); assert.match(error.message, /MongoDB/);
    assert.equal(error.message.includes(value), false); assert.equal(error.message.includes('fictional-password'), false);
  }
});

test('acceptance requires complete database, exact API port and explicit disabled seeding, fallback and refresh', () => {
  for (const field of ['MONGODB_URI', 'MONGODB_DATABASE', 'PORT', 'MONGODB_SEED_DEMO', 'KNOWLEDGE_DEMO_ENABLED', 'SOURCE_REFRESH_ENABLED']) {
    for (const value of [undefined, '', true, false]) assert.throws(() => validateConfig({ ...safeConfig(), [field]: value }));
  }
  for (const field of ['MONGODB_SEED_DEMO', 'KNOWLEDGE_DEMO_ENABLED', 'SOURCE_REFRESH_ENABLED']) {
    assert.throws(() => validateConfig({ ...safeConfig(), [field]: 'true' }));
  }
  for (const PORT of ['3000', '8082', '03001', '3001 ', 3001]) assert.throws(() => validateConfig({ ...safeConfig(), PORT }));
  assert.throws(() => validateConfig({ ...safeConfig(), MONGODB_DATABASE: 'another_db' }));
});

test('acceptance rejects provider configuration and Node preloads without exposing their values', () => {
  for (const name of ['GEMINI_API_KEY', 'GEMINI_MODEL', 'OPENAI_API_KEY', 'OPENAI_BASE_URL', 'RESEND_API_KEY', 'NODE_OPTIONS']) {
    assert.throws(() => validateConfig({ ...safeConfig(), [name]: 'fictional-sensitive-value' }), (error) => {
      assert.equal(error.message.includes('fictional-sensitive-value'), false); return true;
    });
  }
  assert.doesNotThrow(() => validateConfig({ ...safeConfig(), GEMINI_API_KEY: '', OPENAI_API_KEY: '', RESEND_API_KEY: '' }));
});

test('acceptance API startup binds exactly loopback 3001 and preserves timeout and shutdown behavior', async () => {
  const fixture = startupSpies(safeConfig());
  assert.equal(await startServer(fixture.options), fixture.server);
  assert.deepEqual(fixture.calls.bindings, [[3001, '127.0.0.1']]);
  assert.equal(fixture.server.requestTimeout, 15000);
  assert.equal(Object.isFrozen(fixture.calls.serverOptions.config), true);
  assert.equal(fixture.calls.serverOptions.aiConfig, fixture.calls.serverOptions.config);
  assert.deepEqual([...fixture.calls.signals.keys()], ['SIGINT', 'SIGTERM']);
  await fixture.calls.signals.get('SIGINT')();
  assert.equal(fixture.calls.closed, 1); assert.equal(fixture.calls.emailJobs, 1); assert.deepEqual(fixture.calls.exits, [0]);
});

test('ordinary local, Atlas and unconfigured API listening behavior remains unchanged', async () => {
  for (const config of [{},
    { MONGODB_TARGET: 'local', NODE_ENV: 'development', PORT: '4000', MONGODB_DATABASE: 'trail_db', MONGODB_URI: 'mongodb://127.0.0.1:27017/trail_db?replicaSet=rs0&directConnection=true' },
    { MONGODB_TARGET: 'atlas', NODE_ENV: 'production', MONGODB_DATABASE: 'trail_db', MONGODB_URI: 'mongodb+srv://trail_db:test-password@cluster1.9duxxbp.mongodb.net/' },
  ]) {
    const fixture = startupSpies(config); await startServer(fixture.options);
    assert.deepEqual(fixture.calls.bindings, [[Number(config.PORT || 3000), '0.0.0.0']]);
    assert.equal(fixture.calls.serverOptions.config, config);
  }
});

test('acceptance startup rejects unsafe settings before constructing either a database client or HTTP API', async () => {
  for (const patch of [{ PORT: '3000' }, { NODE_ENV: 'production' }, { MONGODB_URI: undefined }, { GEMINI_API_KEY: 'synthetic-never-use' }, { MONGODB_SEED_DEMO: 'true' }]) {
    const fixture = startupSpies({ ...safeConfig(), ...patch });
    await assert.rejects(startServer(fixture.options));
    assert.equal(fixture.calls.connected, 0); assert.equal(fixture.calls.created, 0); assert.deepEqual(fixture.calls.bindings, []);
  }
});

test('acceptance runtime snapshot cannot inherit providers or demo settings added while startup awaits a connection', async () => {
  const config = safeConfig(); const fixture = startupSpies(config);
  fixture.options.connect = async () => { config.GEMINI_API_KEY = 'synthetic-never-use'; config.KNOWLEDGE_DEMO_ENABLED = 'true'; return {}; };
  await startServer(fixture.options);
  assert.equal(fixture.calls.serverOptions.aiConfig.GEMINI_API_KEY, undefined);
  assert.equal(fixture.calls.serverOptions.config.KNOWLEDGE_DEMO_ENABLED, 'false');
});

test('acceptance MongoDB initialization uses only the injected client, retains indexes and never seeds or changes DNS', async (t) => {
  let factoryCalls = 0, connected = 0, seeded = 0, selected;
  const indexes = [];
  t.mock.method(dns, 'setServers', () => { throw new Error('Acceptance must not change DNS'); });
  t.after(() => { process.env.MONGODB_SEED_DEMO = 'false'; });
  const database = { collection: (name) => ({
    createIndex: async (key, options) => { indexes.push({ name, key, options }); },
    aggregate: () => ({ toArray: async () => [] }),
    estimatedDocumentCount: async () => { throw new Error('Acceptance must not inspect demo seed conditions'); },
    insertMany: async () => { seeded++; throw new Error('Acceptance must not seed'); },
  }) };
  const connection = await connectMongo({ config: { ...safeConfig(), MONGODB_DNS_SERVER: '203.0.113.1' }, logger,
    clientFactory: (address) => {
      factoryCalls++; assert.equal(address, uri);
      return { connect: async () => { connected++; process.env.MONGODB_SEED_DEMO = 'true'; },
        db: (name) => { selected = name; return database; }, close: async () => {} };
    },
  });
  assert.equal(factoryCalls, 1); assert.equal(connected, 1); assert.equal(selected, 'trail_db'); assert.equal(seeded, 0);
  assert.equal(connection.database, database);
  assert.ok(indexes.some((index) => index.name === 'officeAssignments' && index.key.officeId === 1 && index.options.unique && index.options.partialFilterExpression.status === 'active'));
  assert.ok(indexes.some((index) => index.name === 'knowledge_versions' && index.options?.unique));
});

test('unsafe acceptance MongoDB settings never construct a client and configured connection failures remain fail closed', async () => {
  let factoryCalls = 0, closed = false;
  for (const patch of [{ MONGODB_URI: uri.replace('27018', '27017') }, { MONGODB_SEED_DEMO: 'true' }, { SOURCE_REFRESH_ENABLED: undefined }, { OPENAI_API_KEY: 'synthetic-never-use' }]) {
    await assert.rejects(connectMongo({ config: { ...safeConfig(), ...patch }, logger, clientFactory: () => { factoryCalls++; throw new Error('Unexpected client'); } }));
  }
  assert.equal(factoryCalls, 0);
  await assert.rejects(connectMongo({ config: safeConfig(), logger, clientFactory: () => ({
    connect: async () => { throw new Error('fictional-sensitive-driver-detail'); }, close: async () => { closed = true; },
  }) }), { message: 'MongoDB live connection failed.' });
  assert.equal(closed, true);
});

test('acceptance knowledge reads cannot use demo fallback even if a direct caller forges demo opt-in', async () => {
  for (const config of [safeConfig(), { ...safeConfig(), KNOWLEDGE_DEMO_ENABLED: 'true' }, { NODE_ENV: 'production', KNOWLEDGE_DEMO_ENABLED: 'true' }]) {
    assert.equal(demoKnowledgeEnabled(config), false);
    const connection = { database: { collection: () => { throw new Error('Fictional storage outage'); } } };
    const store = createKnowledgeStore(connection, { config, logger });
    await assert.rejects(store.list(), { status: 503 }); assert.equal(store.databaseStatus, 'unavailable');
  }
  assert.equal(demoKnowledgeEnabled({ NODE_ENV: 'development', KNOWLEDGE_DEMO_ENABLED: 'true' }), true);
});

test('acceptance launchers require the explicit profile and dispatch only bare Node entry points with isolated configuration', () => {
  const launched = [];
  const launch = (...args) => { launched.push(args); return { status: 0 }; };
  for (const config of [{}, { ...safeConfig(), MONGODB_TARGET: 'local' }, { ...safeConfig(), PORT: '3000' }]) {
    assert.throws(() => runAcceptance({ config, args: ['start'], launch }));
  }
  for (const args of [[], ['unknown'], ['start', '--env-file=forbidden']]) assert.throws(() => runAcceptance({ config: safeConfig(), args, launch }));
  assert.equal(launched.length, 0);
  for (const args of [['start'], ['provision', '--email', 'admin@example.test', '--name', 'Synthetic Admin', '--role', 'admin']]) {
    assert.equal(runAcceptance({ config: safeConfig(), args, launch }), 0);
    const [executable, fields, options] = launched.at(-1);
    assert.equal(executable, process.execPath); assert.equal(fields.some((field) => field.includes('--env-file')), false);
    assert.match(fields[0], args[0] === 'start' ? /server\.mjs$/ : /auth[\\/]provision\.mjs$/);
    assert.equal(options.env.MONGODB_URI, uri); assert.equal(options.stdio, 'inherit');
  }
  assert.equal(runAcceptance({ config: safeConfig(), args: ['start'], launch: () => ({ status: 7 }) }), 7);
});

test('acceptance entry points reject unsafe process settings before any server launch or provisioning password prompt', async () => {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  for (const [entry, args] of [['server/src/server.mjs', []], ['server/src/acceptance.mjs', ['start']],
    ['server/src/auth/provision.mjs', ['--email', 'admin@example.test', '--name', 'Synthetic Admin', '--role', 'admin']]]) {
    const result = spawnSync(process.execPath, [entry, ...args], { cwd: root, env: childEnvironment({ PORT: '3000' }), encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 1, result.error?.message);
    assert.match(result.stderr, /PORT=3001/); assert.equal(result.stdout.includes('New password'), false); assert.equal(result.stdout.includes('listening'), false);
    assert.equal(result.stderr.includes(uri), false);
  }
  const scripts = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).scripts;
  assert.equal(scripts['start:acceptance'], 'node src/acceptance.mjs start');
  assert.equal(scripts['provision:acceptance'], 'node src/acceptance.mjs provision');
  for (const name of ['start', 'dev', 'provision']) assert.match(scripts[name], /--env-file-if-exists=\.env/);
});
