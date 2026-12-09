import { createActivityLogStore } from '../../src/db/activity-log-store.mjs';
import { createMemoryKnowledgeConnection } from './memory-knowledge.mjs';

// Supplies a real journal service over isolated synthetic storage for existing Admin HTTP fixtures.
export function createMemoryActivityStore() {
  return createActivityLogStore(createMemoryKnowledgeConnection(), { logger: { error() {} } });
}
