import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  MONGODB_TARGET,
  validateConfig,
  validateMongoConfig,
} from '../src/config.mjs';
import { connectMongo } from '../src/db/mongo.mjs';
import { isolateTestEnvironment } from './helpers/test-environment.mjs';

// Standalone configuration tests must not inherit developer database, provider or seeding settings.
isolateTestEnvironment();

const approvedUri =
  'mongodb+srv://trail_db:test-password@cluster1.9duxxbp.mongodb.net/';

const localUri = 'mongodb://127.0.0.1:27017/trail_db?replicaSet=rs0&directConnection=true';
const localConfig = {
  MONGODB_TARGET: 'local', NODE_ENV: 'development', MONGODB_DATABASE: 'trail_db', MONGODB_URI: localUri,
};

test('startup accepts the explicit development target on either loopback host and preserves Atlas', () => {
  for (const uri of [localUri, localUri.replace('127.0.0.1', 'localhost')]) {
    const config = { ...localConfig, MONGODB_URI: uri };
    assert.equal(validateConfig(config), config);
    assert.deepEqual(validateMongoConfig(config), { mode: 'live', uri, databaseName: 'trail_db' });
  }
  assert.equal(validateMongoConfig({
    MONGODB_TARGET: 'atlas', NODE_ENV: 'production', MONGODB_DATABASE: 'trail_db', MONGODB_URI: approvedUri,
  }).mode, 'live');
});

test('local validation fails closed for incorrect targets, environments and connection options', () => {
  for (const override of [
    { MONGODB_TARGET: undefined }, { MONGODB_TARGET: 'unknown' },
    { NODE_ENV: 'production' }, { NODE_ENV: undefined }, { MONGODB_URI: approvedUri },
    { MONGODB_URI: undefined, MONGODB_DATABASE: undefined }, { MONGODB_DATABASE: 'other' },
    ...[
      localUri.replace('127.0.0.1', 'other.example'), localUri.replace('127.0.0.1', 'localhost,other.example'),
      localUri.replace('27017', '27018'), localUri.replace('trail_db', 'other'),
      localUri.replace('rs0', 'rs1'), localUri.replace('replicaSet=rs0&', ''),
      localUri.replace('&directConnection=true', ''), localUri.replace('true', 'false'),
      localUri + '&replicaSet=other', localUri + '&proxyHost=other.example',
    ].map((uri) => ({ MONGODB_URI: uri })),
  ]) {
    assert.throws(() => validateConfig({ ...localConfig, ...override }), /MongoDB|MONGODB/);
  }
});

test('MongoDB validation preserves explicit demo mode only when live settings are absent', () => {
  assert.deepEqual(validateMongoConfig({}), {
    mode: 'demo',
    uri: null,
    databaseName: null,
  });
  assert.throws(
    () => validateMongoConfig({}, { allowDemo: false }),
    /Live MongoDB configuration is required/,
  );
  assert.throws(
    () => validateMongoConfig({ MONGODB_DATABASE: 'trail_db' }),
    /MONGODB_URI is required/,
  );
});

test('demo knowledge configuration is explicit, Boolean-string validated and forbidden in production', () => {
  for (const NODE_ENV of ['development', 'test']) assert.doesNotThrow(() => validateConfig({ NODE_ENV, KNOWLEDGE_DEMO_ENABLED: 'true' }));
  for (const NODE_ENV of ['production', undefined, 'staging']) assert.throws(() => validateConfig({ NODE_ENV, KNOWLEDGE_DEMO_ENABLED: 'true' }), /Demo knowledge/);
  for (const value of ['yes', true, '']) assert.throws(() => validateConfig({ KNOWLEDGE_DEMO_ENABLED: value }), /KNOWLEDGE_DEMO_ENABLED/);
  assert.doesNotThrow(() => validateConfig({ NODE_ENV: 'production', KNOWLEDGE_DEMO_ENABLED: 'false' }));
});

test('MongoDB validation requires the approved explicit database name', () => {
  assert.throws(
    () => validateMongoConfig({ MONGODB_URI: approvedUri }),
    /MONGODB_DATABASE is required/,
  );

  for (const databaseName of ['trail_ai_desk', 'trail_ai_desk_dev']) {
    assert.throws(
      () => validateMongoConfig({
        MONGODB_URI: approvedUri,
        MONGODB_DATABASE: databaseName,
      }),
      /MONGODB_DATABASE must be trail_db/,
    );
  }

  const target = validateMongoConfig({
    MONGODB_URI: approvedUri,
    MONGODB_DATABASE: 'trail_db',
  });
  assert.equal(target.mode, 'live');
  assert.equal(target.databaseName, MONGODB_TARGET.databaseName);
});

test('MongoDB validation accepts only the approved Atlas usernames', () => {
  const uriFor = (username) => approvedUri.replace('//trail_db:', `//${username}:`);
  const validate = (uri) => validateMongoConfig({ MONGODB_URI: uri, MONGODB_DATABASE: 'trail_db' });

  assert.deepEqual(MONGODB_TARGET.usernames, ['trail_db', 'edjill']);
  assert.equal(Object.isFrozen(MONGODB_TARGET.usernames), true);
  for (const username of ['trail_db', 'edjill']) {
    const uri = uriFor(username);
    assert.deepEqual(validate(uri), { mode: 'live', uri, databaseName: 'trail_db' });
  }
  for (const username of ['other', 'EDJILL', 'edjill2', 'edill', 'trail_db,edjill', '']) {
    assert.throws(() => validate(uriFor(username)), /does not match the approved target/);
  }

  // Every other target check must still apply to the added username.
  for (const uri of [
    uriFor('edjill').replace('mongodb+srv:', 'mongodb:'),
    uriFor('edjill').replace('cluster1.9duxxbp.mongodb.net', 'other.example.net'),
    uriFor('edjill').replace('test-password', 'password'),
    uriFor('edjill').replace(':test-password', ''),
    uriFor('edjill') + 'trail_ai_desk',
  ]) {
    assert.throws(() => validate(uri), /does not match the approved target/);
  }
});

test('MongoDB validation enforces the approved SRV host, username, password, and URI database', () => {
  const invalidUris = [
    'mongodb://trail_db:test-password@cluster1.9duxxbp.mongodb.net/',
    'mongodb+srv://trail_db:test-password@other.example.net/',
    'mongodb+srv://other:test-password@cluster1.9duxxbp.mongodb.net/',
    'mongodb+srv://trail_db@cluster1.9duxxbp.mongodb.net/',
    'mongodb+srv://trail_db:YOUR_URL_ENCODED_PASSWORD@cluster1.9duxxbp.mongodb.net/',
    'mongodb+srv://trail_db:test-password@cluster1.9duxxbp.mongodb.net/trail_ai_desk',
  ];

  for (const uri of invalidUris) {
    let error;
    try {
      validateMongoConfig({ MONGODB_URI: uri, MONGODB_DATABASE: 'trail_db' });
    } catch (caught) {
      error = caught;
    }
    assert.ok(error instanceof Error);
    assert.match(error.message, /MongoDB connection configuration/);
    assert.equal(error.message.includes(uri), false);
    assert.equal(error.message.includes('test-password'), false);
  }
});

test('MongoDB connection initialization selects only the validated trail_db target', async () => {
  let selectedDatabase;
  let connected = false;
  const collection = {
    createIndex: async () => 'test-index',
    aggregate: () => ({ toArray: async () => [] }),
    estimatedDocumentCount: async () => 1,
    insertMany: async () => {
      throw new Error('Demo seeding was not expected.');
    },
  };
  const database = { collection: () => collection };
  const clientFactory = () => ({
    connect: async () => { connected = true; },
    db: (name) => {
      selectedDatabase = name;
      return database;
    },
    close: async () => {},
  });

  for (const [mongoTarget, uri] of [['atlas', approvedUri], ['local', localUri]]) {
    connected = false;
    selectedDatabase = undefined;
    const connection = await connectMongo({
      uri,
      mongoTarget,
      nodeEnv: 'development',
      databaseName: 'trail_db',
      logger: { info() {}, error() {} },
      clientFactory,
    });

    assert.equal(connected, true);
    assert.equal(selectedDatabase, 'trail_db');
    assert.equal(connection.database, database);
  }
});

test('assignment startup failures retain actionable sanitized diagnostics and close the client', async () => {
  for (const duplicate of [true, false]) {
    let closed = false; const messages = [];
    const database = { collection: (name) => ({
      createIndex: async () => { if (!duplicate && name === 'officeAssignments') throw new Error('sensitive test failure'); },
      aggregate: () => ({ toArray: async () => duplicate ? [{ _id: 'private fixture', count: 2 }] : [] }),
    }) };
    await assert.rejects(connectMongo({ uri: approvedUri, databaseName: 'trail_db', mongoTarget: 'atlas', logger: { error: (message) => messages.push(message) },
      clientFactory: () => ({ connect: async () => {}, db: () => database, close: async () => { closed = true; } }),
    }), { code: duplicate ? 'ASSIGNMENT_INTEGRITY_CONFLICT' : 'ASSIGNMENT_INDEX_SETUP_FAILED' });
    assert.equal(closed, true);
    assert.equal(messages.length, 1);
    assert.match(messages[0], /assignment/i);
    assert.equal(messages[0].includes('private fixture'), false);
    assert.equal(messages[0].includes('sensitive test failure'), false);
  }
});

test('Admin provisioning rejects a legacy database target before password input or database work', () => {
  const serverDirectory = fileURLToPath(new URL('..', import.meta.url));
  const result = spawnSync(
    process.execPath,
    [
      'src/auth/provision.mjs',
      '--email', 'admin@example.test',
      '--name', 'Test Admin',
      '--role', 'admin',
    ],
    {
      cwd: serverDirectory,
      env: {
        ...process.env,
        MONGODB_URI: approvedUri,
        MONGODB_DATABASE: 'trail_ai_desk',
      },
      encoding: 'utf8',
      timeout: 5000,
    },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /MONGODB_DATABASE must be trail_db/);
  assert.equal(result.stdout.includes('New password'), false);
  assert.equal(result.stderr.includes(approvedUri), false);
  assert.equal(result.stderr.includes('test-password'), false);
});
