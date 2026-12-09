import { createMemoryActivityStore } from './helpers/memory-activity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createAssignmentStore, ensureAssignmentIndexes } from '../src/db/assignment-store.mjs';
import { createOfficeStore } from '../src/db/office-store.mjs';
import { createMongoAuthStore } from '../src/auth/store.mjs';
import { createApiServer } from '../src/app.mjs';

// Serializes synthetic transactions and rolls them back to model atomic fixture behavior.
function fixture() {
  let data = { users: [], offices: [], officeAssignments: [] };
  let pending = Promise.resolve();
  let failInsert = false;
  let failEnd = false;
  const indexes = [];
  const matches = (record, filter) => Object.entries(filter).every(([key, value]) => typeof value === 'object' && value !== null ? record[key] !== value.$ne : record[key] === value);
  const safe = (record, projection) => record && (projection ? Object.fromEntries(Object.entries(record).filter(([key]) => projection[key] === 1)) : structuredClone(record));
  const apply = (record, update) => {
    Object.assign(record, update.$set || {});
    for (const [key, increment] of Object.entries(update.$inc || {})) record[key] = (record[key] || 0) + increment;
  };
  const database = { collection(name) {
    data[name] ||= [];
    return {
      createIndex: async (keys, options) => indexes.push({ name, keys, options }),
      aggregate(pipeline) {
        const field = pipeline[1].$group._id.slice(1);
        const counts = new Map();
        for (const row of data[name].filter((item) => item.status === 'active')) counts.set(row[field], (counts.get(row[field]) || 0) + 1);
        return { toArray: async () => [...counts].filter(([, count]) => count > 1).slice(0, 1).map(([id, count]) => ({ _id: id, count })) };
      },
      async findOne(filter, options = {}) { return safe(data[name].find((record) => matches(record, filter)), options.projection); },
      find(filter, options = {}) {
        let rows = data[name].filter((record) => matches(record, filter));
        return { sort() { rows.sort((a, b) => a.status.localeCompare(b.status)); return this; }, limit(count) { rows = rows.slice(0, count); return this; }, toArray: async () => rows.map((record) => safe(record, options.projection)) };
      },
      async updateOne(filter, update, options) {
        assert.ok(options.session, 'parent synchronization participates in transaction');
        const record = data[name].find((item) => matches(item, filter));
        if (record) apply(record, update);
        return { matchedCount: record ? 1 : 0 };
      },
      async findOneAndUpdate(filter, update, options) {
        if (update.$set?.active === false) assert.ok(options.session);
        const record = data[name].find((item) => matches(item, filter));
        if (!record) return null;
        apply(record, update); return safe(record, options.projection);
      },
      async updateMany(filter, update, options) {
        assert.ok(options.session);
        if (failEnd) throw new Error('synthetic termination failure');
        for (const record of data[name].filter((item) => matches(item, filter))) apply(record, update);
      },
      async insertOne(record, options) {
        assert.ok(options.session);
        if (failInsert) throw new Error('synthetic transaction failure');
        if (data[name].some((item) => (item.userId === record.userId || item.officeId === record.officeId) && item.status === 'active')) throw Object.assign(new Error('synthetic conflict'), { code: 11000 });
        data[name].push(structuredClone(record));
      },
    };
  } };
  const connection = { database, client: { startSession: () => ({
    async withTransaction(work) {
      const previous = pending;
      let release; pending = new Promise((resolve) => { release = resolve; });
      await previous;
      const before = structuredClone(data);
      try { return await work(); } catch (error) { data = before; throw error; } finally { release(); }
    }, endSession: async () => {},
  }) } };
  const actor = { id: randomUUID(), role: 'admin' };
  const manager = { id: randomUUID(), role: 'knowledge_manager', active: true, credentialVersion: 1 };
  const office = { id: randomUUID(), name: 'TEST Office', active: true };
  data.users.push(manager); data.offices.push(office);
  return { connection, actor, manager, office, indexes, data: () => data, fail: (value) => { failInsert = value; }, failEnd: () => { failEnd = true; } };
}

test('assignment indexes enforce one active Manager and support roster/history', async () => {
  const f = fixture(); await ensureAssignmentIndexes(f.connection.database);
  assert.equal(f.indexes.length, 5);
  assert.deepEqual(f.indexes[2], { name: 'officeAssignments', keys: { officeId: 1 }, options: { unique: true, partialFilterExpression: { status: 'active' } } });
  assert.deepEqual(f.indexes[1].options, { unique: true, partialFilterExpression: { status: 'active' } });
});

test('assignment and reassignment retain history, are idempotent, and reject occupied Offices', async () => {
  const f = fixture(); const store = createAssignmentStore(f.connection);
  const first = await store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor);
  assert.equal(first.assignedBy, f.actor.id);
  assert.equal((await store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor)).id, first.id);
  const office = { id: randomUUID(), active: true }; f.data().offices.push(office);
  await store.assign({ userId: f.manager.id, officeId: office.id }, f.actor);
  assert.equal(f.data().officeAssignments[0].status, 'inactive');
  assert.equal(f.data().officeAssignments[0].endReason, 'reassigned');
  assert.equal((await store.list(f.manager.id)).length, 2);
  const manager = { id: randomUUID(), role: 'knowledge_manager', active: true }; f.data().users.push(manager);
  await assert.rejects(store.assign({ userId: manager.id, officeId: office.id }, f.actor), { status: 409 });
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active').length, 1);
  const active = (await store.list(f.manager.id))[0];
  await store.end(active.id, f.actor); await store.end(active.id, f.actor);
  assert.equal((await store.list(f.manager.id))[1].endedBy, f.actor.id);
});

test('inactive or wrong-role parents and injected fields fail without partial writes', async () => {
  const f = fixture(); const store = createAssignmentStore(f.connection);
  for (const field of ['offices', 'users']) {
    f.data()[field][0].active = false;
    await assert.rejects(store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor), { status: 409 });
    f.data()[field][0].active = true;
  }
  f.data().users[0].role = 'admin';
  await assert.rejects(store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor), { status: 409 });
  await assert.rejects(store.assign({ userId: f.manager.id, officeId: f.office.id, status: 'active' }, f.actor), { status: 400 });
  await assert.rejects(store.end('bad', f.actor), { status: 400 });
  assert.equal(f.data().officeAssignments.length, 0);
});

test('Office/Manager deactivation ends assignments atomically and reactivation does not restore them', async () => {
  for (const target of ['office', 'manager']) {
    const f = fixture(); const store = createAssignmentStore(f.connection);
    await store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor);
    if (target === 'office') {
      await createOfficeStore(f.connection).update(f.office.id, { active: false }, true, f.actor);
      await createOfficeStore(f.connection).update(f.office.id, { active: true }, true, f.actor);
    } else {
      await createMongoAuthStore(f.connection).updateKnowledgeManagerActive({ userId: f.manager.id, active: false, actor: f.actor });
      assert.equal(f.data().users[0].credentialVersion, 2);
      // Reactivation is represented here without restoring any relationship.
      f.data().users[0].active = true;
    }
    assert.equal(f.data().officeAssignments[0].status, 'inactive');
    assert.equal(f.data().officeAssignments[0].endedBy, f.actor.id);
  }
});

test('Office deactivation handles zero, one and multiple Managers without changing accounts or losing history', async () => {
  for (const count of [0, 1, 3]) {
    const f = fixture(); const assignments = createAssignmentStore(f.connection);
    for (let index = 0; index < count; index++) {
      const manager = index === 0 ? f.manager : { id: randomUUID(), role: 'knowledge_manager', active: true, credentialVersion: 1 };
      if (index > 0) f.data().users.push(manager);
      if (index === 0) await assignments.assign({ userId: manager.id, officeId: f.office.id }, f.actor);
      else f.data().officeAssignments.push({ id: randomUUID(), userId: manager.id, officeId: f.office.id, assignedBy: f.actor.id, assignedAt: new Date(), status: 'active' }); // Legacy conflict fixture; new assignment API forbids this.
    }
    const usersBefore = structuredClone(f.data().users);
    const ids = f.data().officeAssignments.map((item) => item.id);
    const offices = createOfficeStore(f.connection);
    assert.equal((await offices.update(f.office.id, { active: false }, true, f.actor)).active, false);
    assert.deepEqual(f.data().users, usersBefore);
    assert.deepEqual(f.data().officeAssignments.map((item) => item.id), ids);
    assert.equal(f.data().officeAssignments.length, count);
    for (const record of f.data().officeAssignments) {
      assert.equal(record.status, 'inactive'); assert.equal(record.endedBy, f.actor.id);
      assert.equal(record.endReason, 'office_deactivated'); assert.ok(record.endedAt instanceof Date);
    }
    const history = structuredClone(f.data().officeAssignments);
    await offices.update(f.office.id, { active: true }, true, f.actor);
    assert.deepEqual(f.data().officeAssignments, history);
  }
});

test('same-Office repeat preserves assignment history exactly and a different Office creates one new relationship', async () => {
  const f = fixture(); const store = createAssignmentStore(f.connection);
  const input = { userId: f.manager.id, officeId: f.office.id };
  const first = await store.assign(input, f.actor);
  const before = structuredClone(f.data().officeAssignments);
  const repeat = await store.assign(input, { id: randomUUID(), role: 'admin' });
  assert.equal(repeat.id, first.id);
  assert.deepEqual(f.data().officeAssignments, before);
  const other = { id: randomUUID(), active: true }; f.data().offices.push(other);
  await store.assign({ ...input, officeId: other.id }, f.actor);
  assert.equal(f.data().officeAssignments.length, 2);
  assert.equal(f.data().officeAssignments[0].status, 'inactive');
  assert.equal(f.data().officeAssignments[1].officeId, other.id);
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active').length, 1);
});

test('concurrent synthetic assignment/deactivation orders preserve invariants and failed reassignment rolls back', async () => {
  for (const deactivateFirst of [true, false]) {
    const f = fixture(); const store = createAssignmentStore(f.connection);
    const assign = () => store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor);
    const deactivate = () => createOfficeStore(f.connection).update(f.office.id, { active: false }, true, f.actor);
    await Promise.allSettled(deactivateFirst ? [deactivate(), assign()] : [assign(), deactivate()]);
    assert.equal(f.data().officeAssignments.some((item) => item.status === 'active'), false);
  }
  const f = fixture(); const store = createAssignmentStore(f.connection);
  await store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor);
  const other = { id: randomUUID(), active: true }; f.data().offices.push(other);
  f.fail(true);
  await assert.rejects(store.assign({ userId: f.manager.id, officeId: other.id }, f.actor), { status: 503 });
  assert.equal(f.data().officeAssignments.length, 1);
  assert.equal(f.data().officeAssignments[0].status, 'active');
  await assert.rejects(createAssignmentStore({ database: f.connection.database }).assign({ userId: f.manager.id, officeId: other.id }, f.actor), { status: 503 });
});

test('failed parent deactivation rolls back credentials, status and assignment termination', async () => {
  for (const target of ['office', 'manager']) {
    const f = fixture();
    await createAssignmentStore(f.connection).assign({ userId: f.manager.id, officeId: f.office.id }, f.actor);
    f.failEnd();
    const work = target === 'office'
      ? createOfficeStore(f.connection).update(f.office.id, { active: false }, true, f.actor)
      : createMongoAuthStore(f.connection).updateKnowledgeManagerActive({ userId: f.manager.id, active: false, actor: f.actor });
    await assert.rejects(work, { status: 503 });
    assert.equal(f.data().offices[0].active, true);
    assert.equal(f.data().users[0].active, true);
    assert.equal(f.data().users[0].credentialVersion, 1);
    assert.equal(f.data().officeAssignments[0].status, 'active');
  }
});

test('concurrent Manager deactivation and competing assignments preserve one eligible active relationship', async () => {
  const f = fixture(); const store = createAssignmentStore(f.connection);
  const other = { id: randomUUID(), active: true }; f.data().offices.push(other);
  await Promise.allSettled([
    store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor),
    store.assign({ userId: f.manager.id, officeId: other.id }, f.actor),
  ]);
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active').length, 1);
  await Promise.allSettled([
    createMongoAuthStore(f.connection).updateKnowledgeManagerActive({ userId: f.manager.id, active: false, actor: f.actor }),
    store.assign({ userId: f.manager.id, officeId: f.office.id }, f.actor),
  ]);
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active').length, 0);
});

test('assignment HTTP mutations retain the existing Admin authorization boundary', async () => {
  const f = fixture();
  const authService = { requireAdmin: async (header) => {
    if (header !== 'Bearer synthetic-admin') throw Object.assign(new Error('Denied'), { status: header ? 403 : 401 });
    return f.actor;
  } };
  const activityStore = createMemoryActivityStore();
  const server = createApiServer({ activityStore, connection: f.connection, authService, knowledgeStore: {}, config: {}, logger: { error() {} } });
  server.listen(0, '127.0.0.1'); await new Promise((resolve) => server.once('listening', resolve));
  const call = (suffix, method, body, token) => fetch('http://127.0.0.1:' + server.address().port + '/api/admin/office-assignments' + suffix, {
    method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    for (const token of [undefined, 'synthetic-student', 'synthetic-manager']) {
      assert.ok([401, 403].includes((await call('', 'POST', {}, token)).status));
      assert.ok([401, 403].includes((await call('/' + randomUUID() + '/end', 'POST', {}, token)).status));
    }
    assert.equal((await call('', 'POST', { userId: f.manager.id, officeId: f.office.id }, 'synthetic-admin')).status, 201);
    assert.equal((await call('', 'GET', null, 'synthetic-admin')).status, 200);
    const occupancy = await (await call('/occupancy?officeIds=' + f.office.id, 'GET', null, 'synthetic-admin')).json();
    assert.deepEqual(occupancy.items, [{ officeId: f.office.id, occupied: true }]);
    assert.equal((await call('/occupancy?officeIds=invalid', 'GET', null, 'synthetic-admin')).status, 400);
    assert.equal((await call('/occupancy?officeIds=' + f.office.id, 'GET', null, 'synthetic-manager')).status, 403);
    assert.equal((await call('/' + f.data().officeAssignments[0].id + '/end', 'POST', {}, 'synthetic-admin')).status, 200);
    const logs = (await activityStore.list()).items;
    assert.deepEqual(logs.map((item) => item.action).sort(), ['assignment.assign', 'assignment.end']);
    assert.ok(logs.every((item) => item.outcome === 'success' && item.target.userId === f.manager.id && item.target.officeId === f.office.id));
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test('legacy duplicate active assignments stop index setup without altering records', async () => {
  for (const field of ['officeId', 'userId']) {
    const f = fixture();
    const one = { id: randomUUID(), userId: f.manager.id, officeId: f.office.id, status: 'active' };
    f.data().officeAssignments.push(one, { ...one, id: randomUUID(), [field === 'officeId' ? 'userId' : 'officeId']: randomUUID() });
    const before = structuredClone(f.data());
    await assert.rejects(ensureAssignmentIndexes(f.connection.database), { code: 'ASSIGNMENT_INTEGRITY_CONFLICT' });
    assert.deepEqual(f.data(), before);
    assert.equal(f.indexes.length, 0);
  }
  const database = { collection: () => ({ aggregate: () => ({ toArray: async () => [] }), createIndex: async () => { throw new Error('synthetic sensitive storage error'); } }) };
  await assert.rejects(ensureAssignmentIndexes(database), (error) => error.code === 'ASSIGNMENT_INDEX_SETUP_FAILED' && !error.message.includes('sensitive'));
});

test('competing Managers cannot claim one Office and a rejected reassignment preserves the old assignment', async () => {
  const f = fixture(); const store = createAssignmentStore(f.connection);
  const other = { id: randomUUID(), role: 'knowledge_manager', active: true }; f.data().users.push(other);
  const results = await Promise.allSettled([f.manager, other].map((manager) => store.assign({ userId: manager.id, officeId: f.office.id }, f.actor)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active').length, 1);
  const loser = f.data().officeAssignments[0].userId === other.id ? f.manager : other;
  const secondOffice = { id: randomUUID(), active: true }; f.data().offices.push(secondOffice);
  const retained = await store.assign({ userId: loser.id, officeId: secondOffice.id }, f.actor);
  await assert.rejects(store.assign({ userId: loser.id, officeId: f.office.id }, f.actor), { status: 409 });
  assert.equal((await store.list(loser.id))[0].id, retained.id);
  assert.equal((await store.list(loser.id))[0].status, 'active');
  await store.end(f.data().officeAssignments.find((item) => item.officeId === f.office.id).id, f.actor);
  await store.assign({ userId: loser.id, officeId: f.office.id }, f.actor);
  assert.equal(f.data().officeAssignments.filter((item) => item.status === 'active' && item.officeId === f.office.id).length, 1);
  assert.equal(f.data().officeAssignments.find((item) => item.id === retained.id).status, 'inactive');
});
