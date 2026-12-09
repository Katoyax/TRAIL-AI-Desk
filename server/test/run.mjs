import { isolateTestEnvironment } from './helpers/test-environment.mjs';

// Establish isolation before importing tests or services that use process configuration defaults.
isolateTestEnvironment();

await import('./config.test.mjs');
await import('./acceptance-config.test.mjs');
await import('./acceptance-harness.test.mjs');
await import('./acceptance-scenarios.test.mjs');
await import('./rag.test.mjs');
await import('./mobile-network.test.mjs');
await import('./auth.test.mjs');
await import('./verified-rag.test.mjs');
await import('./knowledge.test.mjs');
await import('./offices.test.mjs');
await import('./web-session.test.mjs');
await import('./assignments.test.mjs');
await import('./office-knowledge.test.mjs');
await import('./document-upload.test.mjs');
await import('./publication.test.mjs');
await import('./announcements.test.mjs');
await import('./permanent-removal.test.mjs');
await import('./draft-deletion.test.mjs');
await import('./student-chat-auth.test.mjs');
await import('./conversations.test.mjs');
await import('./concerns.test.mjs');
await import('./concern-client.test.mjs');
await import('./public-documents.test.mjs');

await import('./activity-logs.test.mjs');
await import('./activity-client.test.mjs');
