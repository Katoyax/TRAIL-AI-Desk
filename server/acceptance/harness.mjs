import { realpath } from 'node:fs/promises';
import { win32 } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { LOCAL_ACCEPTANCE_TARGET, validateConfig } from '../src/config.mjs';
import { connectMongo } from '../src/db/mongo.mjs';

export const ACCEPTANCE_DATA_DIRECTORY = 'C:\\Users\\Rensel\\AppData\\Local\\TRAIL-Acceptance\\P01B-LIVE-MONGODB-ACCEPTANCE-01\\data';
const quiet = { info() {}, warn() {}, error() {} };
const endpoint = /^(?:localhost|127\.0\.0\.1):27018$/;

// Emits only a fixed diagnostic, never a driver response or fixture content.
function requireSafety(condition, message) {
  if (!condition) throw new Error(message);
}

// Rejects path traversal, aliases and different physical directories without reading their contents.
export async function verifyDataDirectory(directory, resolvePath = realpath) {
  requireSafety(typeof directory === 'string' && !directory.split(/[\\/]/).includes('..') &&
    win32.isAbsolute(directory) && win32.normalize(directory).toLowerCase() === ACCEPTANCE_DATA_DIRECTORY.toLowerCase(),
  'The fixed acceptance data directory is required.');
  const canonical = await resolvePath(directory);
  requireSafety(typeof canonical === 'string' && win32.normalize(canonical).toLowerCase() === ACCEPTANCE_DATA_DIRECTORY.toLowerCase(),
    'Acceptance data directory aliases or junctions are not permitted.');
  return ACCEPTANCE_DATA_DIRECTORY;
}

// Validates all opt-ins before importing a driver or touching a database.
export function validateHarnessOptions(config, options) {
  requireSafety(config.MONGODB_TARGET === LOCAL_ACCEPTANCE_TARGET.name, 'The harness requires local-acceptance.');
  validateConfig(config);
  requireSafety(options?.execute === true, 'Explicit --execute authorization is required.');
  requireSafety(['preflight', 'scenarios'].includes(options.mode), 'Choose preflight or scenarios mode.');
  requireSafety(options.mode === 'scenarios' ? options.allowFixtures === true : !options.allowFixtures,
    'Only scenarios mode requires the separate --allow-fixtures opt-in.');
  requireSafety(Object.keys(options).every((key) => ['execute', 'mode', 'allowFixtures', 'dataDirectory'].includes(key)),
    'Unsupported harness option.');
}

// Imports the backend-resolved driver only after the caller has passed the offline safety gates.
async function createAcceptanceClient(uri) {
  const { MongoClient } = await import('mongodb');
  return new MongoClient(uri, {
    directConnection: true, replicaSet: 'trailAcceptance01', family: 4,
    serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 5000,
  });
}

// Inspects only read-only server identity commands before any application initialization.
export async function verifyDatabaseIdentity(client, directory, resolvePath = realpath) {
  requireSafety(client.options?.directConnection === true && client.options?.replicaSet === 'trailAcceptance01',
    'The client must use the fixed direct replica-set connection.');
  const database = client.db('trail_db');
  requireSafety(database.databaseName === 'trail_db', 'The acceptance database identity does not match.');
  const admin = client.db('admin');
  const hello = await admin.command({ hello: 1, maxTimeMS: 5000 });
  requireSafety(hello.ok === 1 && hello.setName === 'trailAcceptance01' && hello.isWritablePrimary === true &&
    endpoint.test(hello.me) && endpoint.test(hello.primary) && hello.hosts?.length === 1 && endpoint.test(hello.hosts[0]) &&
    !hello.passives?.length && !hello.arbiters?.length && hello.msg !== 'isdbgrid',
  'Acceptance must be a writable, single-member loopback replica set.');
  const result = await admin.command({ getCmdLineOpts: 1, maxTimeMS: 5000 });
  const parsed = result.parsed;
  requireSafety(result.ok === 1 && parsed?.net?.port === 27018 && parsed.net.bindIp === '127.0.0.1' &&
    parsed.net.bindIpAll !== true && parsed.replication?.replSetName === 'trailAcceptance01',
  'Acceptance server binding or replica-set configuration does not match.');
  await verifyDataDirectory(directory, resolvePath);
  await verifyDataDirectory(parsed.storage?.dbPath, resolvePath);
  const replica = await admin.command({ replSetGetConfig: 1, maxTimeMS: 5000 });
  requireSafety(replica.ok === 1 && replica.config?._id === 'trailAcceptance01' && replica.config.members?.length === 1 &&
    endpoint.test(replica.config.members[0].host) && replica.config.members[0].arbiterOnly !== true,
  'Acceptance replica-set membership does not match.');
  return { host: '127.0.0.1', port: 27018, database: 'trail_db', replicaSet: 'trailAcceptance01',
    dataDirectory: directory, writablePrimary: true, directConnection: true };
}

// Refuses fixture runs on any populated database, including partial earlier runs or unknown collections.
export async function requireEmptyFixtureDatabase(database) {
  for (const { name } of await database.listCollections({}, { nameOnly: true }).toArray()) {
    requireSafety(!name.startsWith('system.'), 'System collections require separate acceptance review.');
    requireSafety(!await database.collection(name).findOne({}, { projection: { _id: 1 } }),
      'Fixture scenarios require an empty acceptance database; no automatic cleanup is permitted.');
  }
}

// Compares server index definitions with those requested by the existing application initializer.
function indexMatches(actual, key, options = {}) {
  const textFields = Object.entries(key).filter(([, value]) => value === 'text').map(([field]) => field).sort();
  const sameKey = textFields.length
    ? actual.key?._fts === 'text' && isDeepStrictEqual(Object.keys(actual.weights || {}).sort(), textFields)
    : isDeepStrictEqual(actual.key, key);
  return sameKey && (!options.name || actual.name === options.name) &&
    Boolean(actual.unique) === Boolean(options.unique) && Boolean(actual.sparse) === Boolean(options.sparse) &&
    isDeepStrictEqual(actual.partialFilterExpression, options.partialFilterExpression) &&
    actual.expireAfterSeconds === options.expireAfterSeconds &&
    (!options.weights || Object.entries(options.weights).every(([field, weight]) => actual.weights?.[field] === weight)) &&
    (!options.collation || Object.entries(options.collation).every(([field, value]) => actual.collation?.[field] === value));
}

// Reuses startup index definitions and the same verified client; this is the first write boundary.
export async function initializeAcceptanceIndexes(client, config, recheckIdentity) {
  const expected = [];
  const database = client.db('trail_db');
  const recordedDatabase = new Proxy(database, { get(target, property) {
    if (property !== 'collection') return typeof target[property] === 'function' ? target[property].bind(target) : target[property];
    return (name) => {
      const collection = target.collection(name);
      return new Proxy(collection, { get(store, method) {
        if (method === 'createIndex') return async (key, options) => {
          expected.push({ collection: name, key, options });
          return store.createIndex(key, options);
        };
        return typeof store[method] === 'function' ? store[method].bind(store) : store[method];
      } });
    };
  } });
  await connectMongo({ config, logger: quiet, clientFactory: () => ({
    connect: recheckIdentity, db: () => recordedDatabase,
    // The harness owns the one real client and closes it in its finalizer.
    close: async () => {},
  }) });
  for (const item of expected) {
    const indexes = await database.collection(item.collection).listIndexes().toArray();
    requireSafety(indexes.some((index) => indexMatches(index, item.key, item.options)),
      'Acceptance startup index verification failed. No fixtures were inserted.');
  }
  return { verifiedDefinitions: expected.length };
}

// Separates read-only identity inspection from explicitly authorized index and fixture mutations.
export async function runHarness({ config = process.env, options, clientFactory = createAcceptanceClient,
  resolvePath = realpath, scenarios, evidence = () => {} } = {}) {
  const snapshot = Object.freeze({ ...config });
  const settings = Object.freeze({ ...options });
  validateHarnessOptions(snapshot, settings);
  const directory = await verifyDataDirectory(settings.dataDirectory, resolvePath);
  let client;
  let stage = 'connection';
  try {
    client = await clientFactory(snapshot.MONGODB_URI);
    await client.connect();
    const recheck = () => verifyDatabaseIdentity(client, directory, resolvePath);
    stage = 'identity';
    const identity = await recheck();
    evidence({ stage, status: 'passed', identity });
    if (settings.mode === 'preflight') return { mode: 'preflight', identity, writes: false };
    stage = 'empty-database';
    await requireEmptyFixtureDatabase(client.db('trail_db'));
    stage = 'indexes';
    const indexes = await initializeAcceptanceIndexes(client, snapshot, recheck);
    evidence({ stage, status: 'passed', ...indexes });
    stage = 'scenarios';
    await recheck();
    await requireEmptyFixtureDatabase(client.db('trail_db'));
    const runScenarios = scenarios || (await import('./scenarios.mjs')).runScenarios;
    const result = await runScenarios({ client, database: client.db('trail_db') }, snapshot, { evidence });
    return { mode: 'scenarios', identity, indexes, ...result };
  } catch {
    // Assertion errors can contain passwords or source snapshots; expose only the fixed stage.
    evidence({ stage, status: 'failed' });
    throw new Error(`Acceptance ${stage} failed. Stop and review redacted evidence; no automatic cleanup or retry was performed.`);
  } finally { await client?.close(); }
}
