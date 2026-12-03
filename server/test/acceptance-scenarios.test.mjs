import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { runScenarios, verifyPersistenceReceipt } from '../acceptance/scenarios.mjs';
import { createMemoryKnowledgeConnection } from './helpers/memory-knowledge.mjs';
import { isolateTestEnvironment } from './helpers/test-environment.mjs';

isolateTestEnvironment();
const safeConfig = { NODE_ENV: 'development', MONGODB_TARGET: 'local-acceptance', PORT: '3001',
  MONGODB_URI: 'mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true',
  MONGODB_DATABASE: 'trail_db', MONGODB_SEED_DEMO: 'false', KNOWLEDGE_DEMO_ENABLED: 'false', SOURCE_REFRESH_ENABLED: 'false' };

// Adapts the existing transactional memory helper for auth/Office calls; never constructs a real client.
function scenarioMemory() {
  const connection = createMemoryKnowledgeConnection();
  const collection = connection.database.collection.bind(connection.database);
  connection.database.collection = (name) => {
    const result = collection(name);
    const insert = result.insertOne;
    result.insertOne = (document) => { document._id ??= randomUUID(); return insert(document); };
    result.findOneAndUpdate = async (filter, patch) => {
      const before = await result.findOne(filter);
      if (!before) return null;
      await result.updateOne(filter, patch);
      return result.findOne({ _id: before._id });
    };
    return result;
  };
  return connection;
}

test('future lifecycle scenarios execute against transactional memory only and emit no credentials', async (t) => {
  t.mock.method(MongoClient.prototype, 'connect', () => { throw new Error('Real MongoDB connection is forbidden'); });
  t.mock.method(globalThis, 'fetch', () => { throw new Error('External HTTP/provider requests are forbidden'); });
  const connection = scenarioMemory();
  const events = [];
  let result;
  try { result = await runScenarios(connection, safeConfig, { evidence: (event) => events.push(event) }); }
  catch { assert.fail(`Mocked scenario failed at ${events.at(-1)?.stage}`); }
  assert.equal(result.scenarios.length, 8);
  assert.ok(result.manifest.some((item) => item.collection === 'knowledge_versions'));
  assert.ok(result.manifest.some((item) => item.collection === 'knowledge_chunks'));
  assert.equal(connection.collections.get('users').length, 5);
  assert.equal(connection.collections.get('offices').length, 2);
  assert.equal(connection.collections.get('knowledge_sources').filter((item) => item.permanentRemoval?.state === 'complete').length, 2);
  const serialized = JSON.stringify({ events, result });
  assert.equal(/password|tokenHash|Bearer |source content/i.test(serialized), false);
  for (const user of connection.collections.get('users')) assert.equal(serialized.includes(user.passwordHash), false);
  assert.deepEqual(await verifyPersistenceReceipt(connection, result.persistence), { persistence: 'matched' });
  await assert.rejects(verifyPersistenceReceipt(connection, { ...result.persistence, generation: randomUUID() }));
});

test('scenario failure reports only its stage and tracked identifiers without raw storage errors or cleanup', async (t) => {
  t.mock.method(MongoClient.prototype, 'connect', () => { throw new Error('Real MongoDB connection is forbidden'); });
  const connection = scenarioMemory();
  connection.controls.failWrites = true;
  const events = [];
  await assert.rejects(runScenarios(connection, safeConfig, { evidence: (event) => events.push(event) }),
    { message: 'A synthetic acceptance scenario failed; inspect the sanitized stage and tracked identifiers.' });
  assert.equal(events.at(-1).stage, 'accounts');
  assert.equal(events.at(-1).manifest.length, 1);
  assert.equal(connection.collections.get('users').length, 0);
});
