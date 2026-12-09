import { ensureActivityLogIndexes } from './activity-log-store.mjs';
import { ensureConcernIndexes } from './concern-store.mjs';
import { MongoClient } from 'mongodb';
import dns from 'node:dns';
import { ensureAuthIndexes } from '../auth/store.mjs';
import { ensureOfficeIndexes } from './office-store.mjs';
import { ensureAssignmentIndexes } from './assignment-store.mjs';
import { LOCAL_ACCEPTANCE_TARGET, validateMongoConfig } from '../config.mjs';
import { demoKnowledge } from '../knowledge.mjs';

// Validates the selected configuration before connecting and initializing the existing indexes.
export async function connectMongo({
  config = process.env,
  uri = config.MONGODB_URI,
  databaseName = config.MONGODB_DATABASE,
  mongoTarget = config.MONGODB_TARGET,
  nodeEnv = config.NODE_ENV,
  timeoutMS = 5000,
  logger = console,
  clientFactory = (clientUri, options) => new MongoClient(clientUri, options),
} = {}) {
  const target = validateMongoConfig({
    ...config,
    MONGODB_URI: uri,
    MONGODB_DATABASE: databaseName,
    MONGODB_TARGET: mongoTarget,
    NODE_ENV: nodeEnv,
  });

  if (target.mode === 'demo') {
    logger.info('MONGODB_URI is unset; using bundled demo knowledge in read-only mode.');
    return null;
  }

  let client;

  try {
    // Optional DNS configuration for MongoDB Atlas
    const dnsServer = config.MONGODB_DNS_SERVER?.trim();

    if (!['local', LOCAL_ACCEPTANCE_TARGET.name].includes(mongoTarget) && dnsServer) {
      dns.setServers([dnsServer]);
    }

    // MongoDB connection settings
    client = clientFactory(target.uri, {
      serverSelectionTimeoutMS: timeoutMS,
      ...(config.MONGODB_IPV4_ONLY === 'true'
        ? { family: 4 }
        : {}),
    });

    await client.connect();

    const database = client.db(target.databaseName);
    const knowledge = database.collection('knowledge');

    // Knowledge indexes
    await knowledge.createIndex({ category: 1, active: 1 });
    await knowledge.createIndex({ keywords: 1 });
    await knowledge.createIndex({ dataStatus: 1, active: 1 });

    // Knowledge source indexes
    const sources = database.collection('knowledge_sources');

    await sources.createIndex({
      isActive: 1,
      verificationStatus: 1,
      sourceType: 1,
      nextCheck: 1,
    });

    await sources.createIndex({ category: 1, isActive: 1 });
    await sources.createIndex({ createdBy: 1, draftStatus: 1, lastUpdated: -1 });
    await sources.createIndex({ officeId: 1, lastUpdated: -1 });
    await sources.createIndex(
      { sourceUrl: 1 },
      { sparse: true }
    );

    // Manual announcement records have their own collection; version and chunk identities remain shared.
    const announcements = database.collection('announcements');
    await announcements.createIndex({ officeId: 1, lastUpdated: -1 });
    await announcements.createIndex({ category: 1, isActive: 1, verificationStatus: 1 });

    // Knowledge version indexes
    await database.collection('knowledge_versions').createIndex(
      { sourceId: 1, version: 1 },
      { unique: true }
    );

    // Knowledge chunk indexes
    const chunks = database.collection('knowledge_chunks');

    await chunks.createIndex(
      { versionId: 1, index: 1 },
      { unique: true }
    );

    await chunks.createIndex({ sourceId: 1, versionId: 1 });

    await chunks.createIndex(
      { title: 'text', content: 'text', keywords: 'text' },
      {
        weights: { title: 4, keywords: 3, content: 1 },
        name: 'knowledge_chunk_text',
      }
    );

    await chunks.createIndex({ embeddingModel: 1 });

    // Student chat history is private and is never indexed as institutional knowledge.
    const conversations = database.collection('conversations');
    await conversations.createIndex({ userId: 1, id: 1 }, { unique: true });
    await conversations.createIndex({ userId: 1, updatedAt: -1, id: 1 });

    // Preserve existing authentication indexes
    await ensureActivityLogIndexes(database);
    await ensureAuthIndexes(database);
    await ensureOfficeIndexes(database);
    await ensureAssignmentIndexes(database);
    await ensureConcernIndexes(database);

    // Only seed demo records when explicitly enabled
    if (
      mongoTarget !== LOCAL_ACCEPTANCE_TARGET.name && config.MONGODB_SEED_DEMO === 'true' &&
      (await knowledge.estimatedDocumentCount()) === 0
    ) {
      await knowledge.insertMany(
        demoKnowledge.map((record) => ({ ...record }))
      );

      logger.info(
        'Seeded the knowledge collection with clearly labeled demo records.'
      );
    }

    logger.info('MongoDB connected.');

    return { client, database };

  } catch (error) {
    if (['ASSIGNMENT_INTEGRITY_CONFLICT', 'ASSIGNMENT_INDEX_SETUP_FAILED'].includes(error.code)) {
      logger.error(error.message);
      await client?.close().catch(() => {});
      throw error;
    }
    logger.error('MongoDB live connection failed; configured live mode was not replaced with demo mode.');

    await client?.close().catch(() => {});

    throw new Error('MongoDB live connection failed.');
  }
}

export async function closeMongo(connection) {
  await connection?.client?.close();
}
