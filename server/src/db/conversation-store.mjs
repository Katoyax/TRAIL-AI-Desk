import { randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';

const fail = (status, message) => Object.assign(new Error(message), { status });
const publicConversation = ({ id, title, createdAt, updatedAt, revision, messages }) => ({ id, title, createdAt, updatedAt, revision, messages });

// Restricts client identifiers to scalar values before using them in owner-scoped queries.
export function validateConversationId(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(id)) throw fail(400, 'Invalid conversation ID.');
  return id;
}

// Stores private Student transcripts separately from institutional knowledge and retrieval indexes.
export function createConversationStore(connection, { now = () => new Date() } = {}) {
  // No memory fallback: a live-history request must fail visibly if persistence is unavailable.
  const collection = () => {
    if (!connection?.database) throw fail(503, 'Saved chat history is unavailable.');
    return connection.database.collection('conversations');
  };
  return {
    // Loads only the authenticated Student's transcript, never another account's record.
    async get(userId, id) {
      validateConversationId(id);
      const record = await collection().findOne({ userId, id });
      if (!record) throw fail(404, 'Conversation not found.');
      return publicConversation(record);
    },
    // Pages metadata without returning every saved transcript in the list response.
    async list(userId, cursor) {
      let after;
      if (cursor) {
        try {
          if (typeof cursor !== 'string' || cursor.length > 500) throw new Error();
          after = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
          validateConversationId(after.id);
          if (typeof after.updatedAt !== 'string' || new Date(after.updatedAt).toISOString() !== after.updatedAt) throw new Error();
        } catch { throw fail(400, 'Invalid history cursor.'); }
      }
      const filter = { userId, ...(after ? { $or: [{ updatedAt: { $lt: after.updatedAt } }, { updatedAt: after.updatedAt, id: { $gt: after.id } }] } : {}) };
      const rows = await collection().find(filter, { projection: { id: 1, title: 1, updatedAt: 1, revision: 1, messageCount: 1 } }).sort({ updatedAt: -1, id: 1 }).limit(21).toArray();
      const items = rows.slice(0, 20).map(({ id, title, updatedAt, revision, messageCount }) => ({ id, title, updatedAt, revision, messageCount }));
      const last = items.at(-1);
      return { items, nextCursor: rows.length > 20 ? Buffer.from(JSON.stringify({ updatedAt: last.updatedAt, id: last.id })).toString('base64url') : null };
    },
    // Accepts the expected revision before generation; existing content supplies follow-up context.
    async prepare(userId, id, revision) {
      validateConversationId(id);
      if (!Number.isSafeInteger(revision) || revision < 0) throw fail(400, 'A valid conversation revision is required.');
      const record = await collection().findOne({ userId, id });
      if ((!record && revision !== 0) || (record && record.revision !== revision)) throw fail(409, 'Chat history changed. Reopen the conversation before sending again.');
      if ((record?.messages.length || 0) >= 100) throw fail(413, 'This conversation is full. Start a new chat.');
      return record || { id, userId, revision: 0, messages: [] };
    },
    // Commits the complete exchange before acknowledging success; compare-and-set prevents lost updates.
    async save(record, question, result) {
      const timestamp = now().toISOString();
      const messages = [...record.messages,
        { id: randomUUID(), sender: 'user', text: question, contextEligible: !result.refused },
        { id: randomUUID(), sender: 'ai', text: result.answer, sources: result.sources || [], ...(result.verification ? { verification: result.verification } : {}), contextEligible: !result.refused },
      ];
      const next = { ...record, title: record.title || question.slice(0, 80), createdAt: record.createdAt || timestamp,
        updatedAt: timestamp, revision: record.revision + 1, messages, messageCount: messages.length };
      if (Buffer.byteLength(JSON.stringify(next), 'utf8') > 1024 * 1024) throw fail(413, 'This conversation is full. Start a new chat.');
      if (record.revision === 0) {
        try { await collection().insertOne({ ...next, _id: randomUUID() }); }
        catch (error) { if (error.code === 11000) throw fail(409, 'Chat history changed. Reopen the conversation before sending again.'); throw error; }
      } else {
        const saved = await collection().replaceOne({ userId: record.userId, id: record.id, revision: record.revision }, next);
        if (saved.matchedCount !== 1) throw fail(409, 'Chat history changed. Reopen the conversation before sending again.');
      }
      return publicConversation(next);
    },
    // Explicit deletion is owner-scoped and never upserts a missing conversation.
    async remove(userId, id) {
      validateConversationId(id);
      const result = await collection().deleteOne({ userId, id });
      if (!result.deletedCount) throw fail(404, 'Conversation not found.');
      return { deleted: true };
    },
  };
}
