import { createMemoryActivityStore } from './helpers/memory-activity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { createOfficeStore, ensureOfficeIndexes, officeCollation } from '../src/db/office-store.mjs';
import { createApiServer } from '../src/app.mjs';
import { createAuthService, hashToken } from '../src/auth/service.mjs';
import { createMemoryAuthStore } from './helpers/memory-auth.mjs';

// Simulates MongoDB projection, uniqueness and atomic updates without a database.
function fixture() {
  const records = [];
  const indexes = [];
  const sameName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'accent' }) === 0;
  const check = (record, skip) => {
    if (records.some((item) => item !== skip && (item.id === record.id || sameName(item.name, record.name)))) {
      throw Object.assign(new Error('synthetic duplicate'), { code: 11000 });
    }
  };
  const collection = {
    createIndex: async (keys, options) => { indexes.push({ keys, options }); },
    async insertOne(record) { check(record); record._id = new ObjectId(); records.push({ ...structuredClone(record), _id: record._id }); },
    find(filter) {
      let result = records.filter((item) => !filter.name || new RegExp(filter.name.$regex, filter.name.$options).test(item.name));
      return {
        collation(value) { assert.deepEqual(value, officeCollation); return this; },
        sort() { result.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)); return this; },
        limit(value) { result = result.slice(0, value); return this; },
        async toArray() { return result.map(({ _id, ...safe }) => structuredClone(safe)); },
      };
    },
    async findOneAndUpdate({ id }, update) {
      const existing = records.find((item) => item.id === id);
      if (!existing) return null;
      const next = { ...existing, ...update.$set };
      for (const key of Object.keys(update.$unset || {})) delete next[key];
      check(next, existing); Object.assign(existing, next);
      for (const key of Object.keys(update.$unset || {})) delete existing[key];
      const { _id, ...safe } = next;
      return structuredClone(safe);
    },
  };
  return { records, indexes, collection, connection: {
    client: { startSession: () => ({ withTransaction: (work) => work(), endSession: async () => {} }) },
    database: { collection(name) { if (name === 'officeAssignments') return { updateMany: async () => ({}) }; assert.equal(name, 'offices'); return collection; } },
  } };
}

test('Office indexes use application UUID uniqueness and explicit case-insensitive name collation', async () => {
  const f = fixture();
  await ensureOfficeIndexes(f.connection.database);
  assert.deepEqual(f.indexes, [
    { keys: { id: 1 }, options: { unique: true } },
    { keys: { name: 1 }, options: { unique: true, collation: officeCollation } },
    { keys: { active: 1, name: 1, id: 1 }, options: { collation: officeCollation } },
  ]);
});

test('Office storage preserves ObjectId/UUID identities, dates and reserved names under concurrent creation', async () => {
  const f = fixture();
  const store = createOfficeStore(f.connection);
  const results = await Promise.allSettled([store.create({ name: ' TEST Office ' }), store.create({ name: 'test office' })]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.find((result) => result.status === 'rejected').reason.status, 409);
  const record = f.records[0];
  assert.ok(record._id instanceof ObjectId);
  assert.match(record.id, /^[a-f0-9-]{36}$/);
  assert.ok(record.createdAt instanceof Date); assert.ok(record.updatedAt instanceof Date);
  assert.equal(record.active, true); assert.equal(record.name, 'TEST Office');
  assert.equal(Object.hasOwn((await store.list())[0], '_id'), false);
  await store.update(record.id, { active: false }, true);
  assert.equal((await store.list())[0].active, false);
  await assert.rejects(store.create({ name: 'TEST OFFICE' }), { status: 409 });
  assert.equal((await store.list('test office')).length, 1);
  assert.equal((await store.list('.*')).length, 0);
});

test('Office validation rejects injected fields, malformed text, IDs, contacts and status values', async () => {
  const store = createOfficeStore(fixture().connection);
  for (const input of [{}, { name: '' }, { name: 1 }, { name: 'x', id: randomUUID() }, { name: 'x', active: false },
    { name: 'x', officeCode: 'NO' }, { name: 'x', contactInformation: { secret: 'no' } },
    { name: 'x', contactInformation: { email: 'invalid' } }, { name: 'x', contactInformation: { websiteUrl: 'javascript:alert(1)' } },
    { name: 'x', contactInformation: { websiteUrl: 'https://user:pass@example.test' } }, { name: 'x'.repeat(201) }]) {
    await assert.rejects(store.create(input), { status: 400 });
  }
  await assert.rejects(store.update('not-a-uuid', { name: 'Test' }), { status: 400 });
  await assert.rejects(store.update(randomUUID(), { active: 'false' }, true), { status: 400 });
  await assert.rejects(store.update(randomUUID(), { active: true, role: 'admin' }, true), { status: 400 });
  await assert.rejects(store.update(randomUUID(), {}), { status: 400 });
  await assert.rejects(store.update(randomUUID(), { name: 'Test' }), { status: 404 });
});

test('Office edits preserve identity and optional-field removal; status changes preserve details', async () => {
  const f = fixture(); const store = createOfficeStore(f.connection);
  const created = await store.create({ name: 'TEST A', description: 'Test description', location: 'Test location',
    contactInformation: { email: 'office@example.test', phone: 'Test phone', websiteUrl: 'https://example.test/' } });
  const updated = await store.update(created.id, { name: 'TEST B', description: '', contactInformation: {} });
  assert.equal(updated.id, created.id); assert.deepEqual(updated.createdAt, created.createdAt);
  assert.equal(updated.description, undefined); assert.equal(updated.contactInformation, undefined);
  assert.equal(updated.location, 'Test location');
  await store.update(created.id, { active: false }, true);
  await store.update(created.id, { active: false }, true);
  const active = await store.update(created.id, { active: true }, true);
  assert.equal(active.name, 'TEST B'); assert.equal(active.active, true);
  const other = await store.create({ name: 'TEST C' });
  await assert.rejects(store.update(other.id, { name: 'test b' }), { status: 409 });
});

test('Office website is optional on creation and nonempty values retain URL security validation', async () => {
  const f = fixture(); const store = createOfficeStore(f.connection);
  for (const [index, contactInformation] of [undefined, {}, { websiteUrl: '' }, { websiteUrl: '   ' }, { email: 'office@example.test' }].entries()) {
    const office = await store.create({ name: 'TEST optional ' + index, ...(contactInformation ? { contactInformation } : {}) });
    assert.equal(office.contactInformation?.websiteUrl, undefined);
    assert.equal(f.records[index].contactInformation?.websiteUrl, undefined);
  }
  for (const websiteUrl of ['https://example.test/', 'http://example.test/office']) {
    const office = await store.create({ name: 'TEST ' + websiteUrl, contactInformation: { websiteUrl } });
    assert.equal(office.contactInformation.websiteUrl, websiteUrl);
  }
  for (const websiteUrl of ['invalid', 'javascript:alert(1)', 'ftp://example.test/', 'https://user:password@example.test/']) {
    await assert.rejects(store.create({ name: 'TEST invalid', contactInformation: { websiteUrl } }), { status: 400 });
  }
});

test('Office website can be preserved or cleared without losing other submitted contact details', async () => {
  const f = fixture(); const store = createOfficeStore(f.connection);
  const created = await store.create({ name: 'TEST website editing', contactInformation: { email: 'office@example.test', websiteUrl: 'https://example.test/' } });
  const edited = await store.update(created.id, { location: 'Test location' });
  assert.equal(edited.contactInformation.websiteUrl, 'https://example.test/');
  await assert.rejects(store.update(created.id, { contactInformation: { websiteUrl: 'invalid' } }), { status: 400 });
  const cleared = await store.update(created.id, { contactInformation: { email: 'office@example.test', websiteUrl: '  ' } });
  assert.deepEqual(cleared.contactInformation, { email: 'office@example.test' });
  assert.equal(f.records[0].contactInformation.websiteUrl, undefined);
  const noContact = await store.update(created.id, { contactInformation: { websiteUrl: '' } });
  assert.equal(noContact.contactInformation, undefined);
  assert.equal(f.records[0].contactInformation, undefined);
  assert.equal((await store.list())[0].contactInformation, undefined);
  assert.equal((await store.update(created.id, { description: 'Still editable' })).id, created.id);
});

test('Office storage errors are sanitized and no demo storage is invented', async () => {
  await assert.rejects(createOfficeStore(null).list(), { status: 503 });
  const f = fixture(); f.collection.insertOne = async () => { throw new Error('synthetic private storage details'); };
  await assert.rejects(createOfficeStore(f.connection).create({ name: 'TEST' }), (error) => error.status === 503 && !error.message.includes('private'));
});

test('Office HTTP routes require real active Admin sessions and support safe CRUD without deletion', async () => {
  const f = fixture();
  const memory = createMemoryAuthStore();
  const auth = createAuthService({ store: memory, config: {} });
  // Sessions are synthetic: no real account or database is accessed.
  const tokens = {};
  for (const [key, role, active, expired, revoked] of [
    ['admin', 'admin', true, false, false], ['student', 'student', true, false, false],
    ['manager', 'knowledge_manager', true, false, false], ['inactive', 'admin', false, false, false],
    ['expired', 'admin', true, true, false], ['revoked', 'admin', true, false, true],
  ]) {
    const id = randomUUID(); const token = randomBytes(32).toString('base64url'); tokens[key] = token;
    await memory.insertUser({ id, name: 'TEST', email: key + '@example.test', role, active, credentialVersion: 1 });
    await memory.createSession({ tokenHash: hashToken(token), userId: id, credentialVersion: revoked ? 0 : 1,
      createdAt: new Date(), expiresAt: new Date(Date.now() + (expired ? -60000 : 60000)) });
  }
  const server = createApiServer({ activityStore: createMemoryActivityStore(), connection: f.connection, authService: auth, knowledgeStore: {}, logger: { error() {} }, config: {} });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const request = async (path, method = 'GET', body, token = tokens.admin) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/admin/offices' + path, {
      method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  };
  try {
    for (const token of ['', 'demo-student', 'invalid', tokens.student, tokens.manager, tokens.inactive, tokens.expired, tokens.revoked]) {
      for (const [path, method, body] of [['', 'GET'], ['', 'POST', { name: 'Forbidden' }], ['/' + randomUUID(), 'PATCH', { name: 'Forbidden' }], ['/' + randomUUID() + '/status', 'PATCH', { active: false }]]) {
        assert.ok([401, 403].includes((await request(path, method, body, token)).status));
      }
    }
    assert.equal(f.records.length, 0);
    const created = await request('', 'POST', { name: 'TEST HTTP' }); assert.equal(created.status, 201);
    const id = created.body.office.id;
    assert.equal(created.body.office._id, undefined);
    assert.equal(created.body.office.contactInformation?.websiteUrl, undefined);
    assert.equal((await request('/' + id, 'PATCH', { contactInformation: { websiteUrl: 'https://example.test/' } })).body.office.contactInformation.websiteUrl, 'https://example.test/');
    assert.equal((await request('/' + id, 'PATCH', { location: 'Test location' })).body.office.contactInformation.websiteUrl, 'https://example.test/');
    assert.equal((await request('/' + id, 'PATCH', { contactInformation: { websiteUrl: '' } })).body.office.contactInformation, undefined);
    assert.equal((await request('/' + id, 'PATCH', { contactInformation: { websiteUrl: 'invalid' } })).status, 400);
    assert.equal((await request('', 'POST', { name: 'test http' })).status, 409);
    assert.equal((await request('', 'POST', { name: 'x', role: 'admin' })).status, 400);
    assert.equal((await request('/' + id, 'PATCH', { location: 'Test location' })).status, 200);
    assert.equal((await request('/' + id + '/status', 'PATCH', { active: false })).body.office.active, false);
    assert.equal((await request('')).body.items[0].active, false);
    assert.equal((await request('?query=nomatch')).body.items.length, 0);
    assert.equal((await request('/' + randomUUID(), 'PATCH', { name: 'Missing' })).status, 404);
    assert.equal((await request('/bad-id/status', 'PATCH', { active: true })).status, 400);
    assert.equal((await request('/' + id, 'DELETE')).status, 404);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
