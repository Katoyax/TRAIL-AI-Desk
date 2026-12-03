import { createServer } from 'node:http';
import { Buffer } from 'node:buffer';
import { createEmbedder } from './ai/embeddings.mjs';
import { generateAnswer } from './ai/generate.mjs';
import { createAuthService } from './auth/service.mjs';
import { createKnowledgeStore } from './db/knowledge-store.mjs';
import { createOfficeStore } from './db/office-store.mjs';
import { createAssignmentStore } from './db/assignment-store.mjs';
import { createOfficeKnowledgeStore } from './db/office-knowledge-store.mjs';
import { demoKnowledge, isUsableKnowledgeRecord, toPublicKnowledge } from './knowledge.mjs';
import { hasCurrentEventEvidence, isTimeSensitive, noAnnouncementAnswer } from './rag/freshness.mjs';
import { buildRetrievedContext, isOutOfScope, normalizeQuestion, rankKnowledge, selectContext } from './rag/retrieval.mjs';
import { createRateLimiter } from './security/rate-limit.mjs';


const personalAnswer = 'TRAIL AI Desk does not access personal student records, grades, class schedules, enrolled subjects, accounts, or financial information. Please use PRISMS or contact the appropriate university office.';
const noAnswer = 'I could not find relevant verified information in the current knowledge base. Please check official USTP channels or contact the appropriate university office.';

async function readBody(request, limit = 24000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request body is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  if (!size) return {};
  let parsed;
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Object.assign(new Error('Request body must be a JSON object.'), { status: 400 });
  return parsed;
}

function validateConversation(conversation) {
  if (conversation === undefined) return [];
  if (!Array.isArray(conversation) || conversation.length > 12) throw Object.assign(new Error('Conversation must contain at most 12 messages.'), { status: 400 });
  if (conversation.some((item) => !item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string')) throw Object.assign(new Error('Each conversation message needs a user or assistant role and text content.'), { status: 400 });
  return conversation.map((item) => ({ role: item.role, content: item.content.slice(0, 1500) }));
}

function sourceFor(record) {
  const publicRecord = toPublicKnowledge(record);
  const { content, keywords, metadata, embedding, score, lexicalScore, vectorScore, ...source } = publicRecord;
  return { ...source, metadata: { verifiedAt: metadata?.verifiedAt, verifiedBy: metadata?.verifiedBy,
    verificationMethod: metadata?.verificationMethod, contentVerifiedAt: metadata?.contentVerifiedAt,
    publicationMethod: metadata?.publicationMethod, publishedAt: metadata?.publishedAt, publishedBy: metadata?.publishedBy } };
}

// Creates the native HTTP API with authentication, knowledge, and abuse controls.
export function createApiServer({ connection = null, logger = console, aiConfig = process.env, config = aiConfig, knowledgeStore, authService, now = () => new Date(), rateLimitNow = Date.now, answerGenerator = generateAnswer } = {}) {
  const embed = createEmbedder(aiConfig);
  const store = knowledgeStore || createKnowledgeStore(connection, { logger, config, embed });
  store.setEmbeddingFunction?.(embed);
  const auth = authService || createAuthService({ connection, config, logger });
  const rateLimit = createRateLimiter({ now: rateLimitNow });
  const origins = (config.CORS_ORIGINS || 'http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006').split(',').map((item) => item.trim());

  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    const headers = {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
      'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'", 'vary': 'Origin',
      'access-control-allow-headers': 'content-type,authorization',
      'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
      ...(origin && origins.includes(origin) ? { 'access-control-allow-origin': origin } : {}),
    };
    const send = (status, data, responseHeaders = {}) => {
      response.writeHead(status, { ...headers, ...responseHeaders });
      response.end(JSON.stringify(data));
    };
    try {
      if (origin && !origins.includes(origin)) return send(403, { error: 'This application origin is not allowed.' });
      if (request.method === 'OPTIONS') { response.writeHead(204, headers); response.end(); return; }
      const url = new URL(request.url || '/', 'http://localhost');
      const ip = request.socket.remoteAddress || 'unknown'; // Do not trust arbitrary forwarded headers.
      rateLimit(`general:${ip}`, { limit: 120 });
      const isForgotPassword = request.method === 'POST' && ['/api/auth/forgot-password', '/api/auth/forgot-manager-password'].includes(url.pathname);
      if (isForgotPassword) rateLimit(`forgot-password:${ip}`, { limit: 40, windowMs: 15 * 60000 });
      else if (url.pathname.startsWith('/api/auth/')) rateLimit(`auth:${ip}`, { limit: 20, windowMs: 15 * 60000 });
      if (url.pathname === '/api/chat') rateLimit(`chat:${ip}`, { limit: 30 });

      if (request.method === 'GET' && url.pathname === '/health') return send(200, { status: 'ok', database: store.databaseStatus,
        auth: auth.configured ? 'database-backed' : 'demo-only', ai: aiConfig.GEMINI_API_KEY ? 'gemini-configured' : aiConfig.OPENAI_API_KEY ? 'legacy-provider-configured' : 'extractive', email: auth.passwordResetConfigured ? 'configured' : 'unconfigured' });

      if (request.method === 'POST' && url.pathname === '/api/auth/demo') {
        const body = await readBody(request);
        if (typeof body.email !== 'string' || typeof body.password !== 'string') return send(400, { error: 'Email and password are required.' });
        if (body.email.trim().toLowerCase() !== 'student@ustp.edu.ph' || body.password !== 'student123') return send(401, { error: 'The demo email or password is incorrect.' });
        return send(200, { user: { id: 'demo-student', name: 'Demo Student', email: 'student@ustp.edu.ph', role: 'student' }, demo: true });
      }
      const authActions = { '/api/auth/login': 'login', '/api/auth/forgot-password': 'forgotPassword', '/api/auth/forgot-manager-password': 'forgotManagerPassword', '/api/auth/reset-password': 'resetPassword' };
      if (request.method === 'POST' && authActions[url.pathname]) return send(200, await auth[authActions[url.pathname]](await readBody(request)));
      if (request.method === 'POST' && url.pathname === '/api/auth/change-initial-password') {
        return send(200, await auth.changeInitialPassword(request.headers.authorization, await readBody(request)));
      }
      if (request.method === 'GET' && url.pathname === '/api/auth/me') return send(200, { user: await auth.getCurrentUser(request.headers.authorization) });
      if (request.method === 'POST' && url.pathname === '/api/auth/logout') return send(200, await auth.logout(request.headers.authorization));

      if (url.pathname.startsWith('/api/admin/')) {
        const actor = await auth.requireAdmin(request.headers.authorization);
        const offices = createOfficeStore(connection);
        const assignments = createAssignmentStore(connection);
        if (url.pathname === '/api/admin/office-assignments/occupancy' && request.method === 'GET') return send(200, { items: await assignments.occupancy((url.searchParams.get('officeIds') || '').split(',').filter(Boolean)) });
        if (url.pathname === '/api/admin/office-assignments' && request.method === 'GET') return send(200, { items: await assignments.list(url.searchParams.get('userId') || undefined) });
        if (url.pathname === '/api/admin/office-assignments' && request.method === 'POST') return send(201, { assignment: await assignments.assign(await readBody(request), actor) });
        const assignmentEnd = url.pathname.match(/^\/api\/admin\/office-assignments\/([^/]+)\/end$/);
        if (assignmentEnd && request.method === 'POST') {
          const body = await readBody(request);
          if (Object.keys(body).length) return send(400, { error: 'No termination fields may be supplied.' });
          return send(200, { assignment: await assignments.end(assignmentEnd[1], actor) });
        }
        if (url.pathname === '/api/admin/offices' && request.method === 'GET') {
          return send(200, { items: await offices.list(url.searchParams.get('query') || '') });
        }
        if (url.pathname === '/api/admin/offices' && request.method === 'POST') {
          return send(201, { office: await offices.create(await readBody(request, 12000)) });
        }
        const officeMatch = url.pathname.match(/^\/api\/admin\/offices\/([^/]+)(\/status)?$/);
        if (officeMatch && request.method === 'PATCH') {
          return send(200, { office: await offices.update(officeMatch[1], await readBody(request, 12000), Boolean(officeMatch[2]), actor) });
        }
        const studentResetMatch = url.pathname.match(/^\/api\/admin\/students\/([A-Za-z0-9_-]{1,100})\/reset-password$/);
        if (studentResetMatch && request.method === 'POST') {
          rateLimit(`admin-password-reset:${actor.id}`, { limit: 20, windowMs: 15 * 60_000 });
          return send(200, await auth.requestStudentPasswordReset(studentResetMatch[1]));
        }
        if (url.pathname === '/api/admin/students' && request.method === 'GET') return send(200, { items: await auth.listStudents() });
        if (url.pathname === '/api/admin/students' && request.method === 'POST') return send(201, await auth.provisionStudent(await readBody(request)));
        if (url.pathname === '/api/admin/kb-managers' && request.method === 'GET') {
          return send(200, { items: await auth.listKnowledgeManagers() });
        }
        if (url.pathname === '/api/admin/kb-managers' && request.method === 'POST') {
          return send(201, await auth.provisionKnowledgeManager(await readBody(request)));
        }
        const managerStatusMatch = url.pathname.match(/^\/api\/admin\/kb-managers\/([A-Za-z0-9_-]{1,100})\/status$/);
        if (managerStatusMatch && request.method === 'PATCH') {
          return send(200, { user: await auth.updateKnowledgeManagerStatus(managerStatusMatch[1], await readBody(request), actor) });
        }
        const studentStatusMatch = url.pathname.match(/^\/api\/admin\/students\/([A-Za-z0-9_-]{1,100})\/status$/);
        if (studentStatusMatch && request.method === 'PATCH') {
          return send(200, { user: await auth.updateStudentStatus(studentStatusMatch[1], await readBody(request)) });
        }
        if (url.pathname === '/api/admin/password-requests' && request.method === 'GET') return send(200, await auth.listPasswordResetRequests());
        const passwordRequestApprovalMatch = url.pathname.match(/^\/api\/admin\/password-requests\/([A-Za-z0-9_-]{1,100})\/approve-reset$/);
        if (passwordRequestApprovalMatch && request.method === 'POST') {
          rateLimit(`admin-password-reset:${actor.id}`, { limit: 20, windowMs: 15 * 60_000 });
          return send(200, await auth.approvePasswordResetRequest(passwordRequestApprovalMatch[1], await readBody(request), actor));
        }
        const passwordRequestMatch = url.pathname.match(/^\/api\/admin\/password-requests\/([A-Za-z0-9_-]{1,100})$/);
        if (passwordRequestMatch && request.method === 'PATCH') {
          return send(200, { request: await auth.updatePasswordResetRequest(passwordRequestMatch[1], await readBody(request), actor) });
        }
        // Legacy Admin knowledge routes are retired pending independent manager review.
        if (url.pathname === '/api/admin/sources' || url.pathname.startsWith('/api/admin/sources/')) {
          return send(404, { error: 'Administrative route not found.' });
        }
        return send(404, { error: 'Administrative route not found.' });
      }

      if (url.pathname.startsWith('/api/knowledge-manager/')) {
        const actor = await auth.requireKnowledgeManager(request.headers.authorization);
        const managerKnowledge = createOfficeKnowledgeStore(connection, { logger, config });
        const draftDeleteMatch = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/trash\/permanent-delete$/);
        if (draftDeleteMatch && request.method === 'POST') return send(200, { removal: await managerKnowledge.deleteTrashDraft(actor, draftDeleteMatch[1], await readBody(request)) });
        const versionDeleteMatch = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/versions\/([a-zA-Z0-9_-]{1,100})\/permanent-delete$/);
        if (versionDeleteMatch && request.method === 'POST') return send(200, { deletion: await managerKnowledge.deleteDraftVersion(actor, versionDeleteMatch[1], versionDeleteMatch[2], await readBody(request)) });
        const permanentDeleteMatch = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/permanent-delete$/);
        if (permanentDeleteMatch && request.method === 'POST') return send(200, { removal: await managerKnowledge.permanentDelete(actor, permanentDeleteMatch[1], await readBody(request)) });
        const publicationMatch = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/(publish|unpublish|revise)$/);
        if (publicationMatch && request.method === 'POST') return send(200, { source: await managerKnowledge.publication(actor, publicationMatch[1], publicationMatch[2], await readBody(request)) });
        if (url.pathname === '/api/knowledge-manager/office' && request.method === 'GET') return send(200, { office: await createAssignmentStore(connection).currentOffice(actor.id) });
        if (url.pathname === '/api/knowledge-manager/sources' && request.method === 'GET') {
          return send(200, {
            items: await managerKnowledge.list(actor, url.searchParams.get('query') || ''),
            database: store.databaseStatus,
            actor: { id: actor.id, role: actor.role },
          });
        }
        if (url.pathname === '/api/knowledge-manager/sources' && request.method === 'POST') {
          return send(201, { source: await managerKnowledge.create(actor, await readBody(request, 1_000_000)) });
        }
        if (url.pathname === '/api/knowledge-manager/sources/trash' && request.method === 'GET') return send(200, { items: await managerKnowledge.trashList(actor) });
        const trashDetail = url.pathname.match(/^\/api\/knowledge-manager\/sources\/trash\/([a-zA-Z0-9_-]{1,100})$/);
        if (trashDetail && request.method === 'GET') return send(200, { source: await managerKnowledge.trashGet(actor, trashDetail[1]) });
        const trashAction = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/(trash|restore-from-trash)$/);
        if (trashAction && request.method === 'POST') return send(200, { source: await managerKnowledge[trashAction[2] === 'trash' ? 'trash' : 'untrash'](actor, trashAction[1], await readBody(request)) });
        const versionMatch = url.pathname.match(/^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})\/versions\/([a-zA-Z0-9_-]{1,100})(\/restore)?$/);
        if (versionMatch) {
          const [, id, versionId, restore] = versionMatch;
          if (!restore && request.method === 'GET') return send(200, { version: await managerKnowledge.version(actor, id, versionId) });
          if (restore && request.method === 'POST') return send(200, { source: await managerKnowledge.restore(actor, id, versionId, await readBody(request)) });
        }
        const managerSourceMatch = url.pathname.match(
          /^\/api\/knowledge-manager\/sources\/([a-zA-Z0-9_-]{1,100})(?:\/(versions|submit))?$/,
        );
        if (managerSourceMatch) {
          const [, id, action] = managerSourceMatch;
          if (!action && request.method === 'GET') return send(200, { source: await managerKnowledge.get(actor, id) });
          if (!action && request.method === 'PATCH') {
            return send(200, { source: await managerKnowledge.update(actor, id, await readBody(request, 1_000_000)) });
          }
          if (action === 'versions' && request.method === 'GET') {
            return send(200, { items: await managerKnowledge.versions(actor, id) });
          }
          if (action === 'submit' && request.method === 'POST') {
            return send(410, { error: 'Review submission is retired. Inspect the saved version and explicitly publish it or return an existing pending source to draft.' });
          }
        }
        return send(404, { error: 'Knowledge-Base Manager route not found.' });
      }

      const documentMatch = url.pathname.match(/^\/api\/documents\/([a-zA-Z0-9_-]{1,100})$/);
      if (documentMatch && request.method === 'GET') {
        const file = await store.getDocumentFile(documentMatch[1]);
        if (!file) return send(404, { error: 'Verified document not available.' });
        response.writeHead(200, { ...headers, 'content-type': file.mimeType,
          'content-disposition': `attachment; filename="${file.filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`, 'content-length': file.bytes.length,
          'content-security-policy': "default-src 'none'; sandbox" });
        response.end(file.bytes); return;
      }

      if (request.method === 'GET' && ['/api/knowledge', '/api/offices', '/api/calendar'].includes(url.pathname)) {
        const category = url.pathname === '/api/offices' ? 'Offices' : url.pathname === '/api/calendar' ? 'Academic calendar' : url.searchParams.get('category') || undefined;
        const items = (await store.list({ category })).filter(isUsableKnowledgeRecord).map(toPublicKnowledge);
        return send(200, { items, verified: items.some((item) => item.dataStatus === 'verified'), database: store.databaseStatus });
      }

      if (request.method === 'POST' && url.pathname === '/api/chat') {
        // Authenticate before reading chat input or invoking retrieval, embeddings or generation.
        await auth.requireRole(request.headers.authorization, 'student');
        const body = await readBody(request);
        if (typeof body.question !== 'string') return send(400, { error: 'Question must be a string.' });
        const normalized = normalizeQuestion(body.question);
        if (!normalized.original) return send(400, { error: 'Enter a question before sending.' });
        if (normalized.original.length > 1000) return send(413, { error: 'Questions must be 1,000 characters or fewer.' });
        const conversation = validateConversation(body.conversation);
        const previousUser = [...conversation].reverse().find((item) => item.role === 'user')?.content || '';
        const followUp = /\b(it|that|those|them|there|what about|how about|where can i get|where can i request|and)\b/i.test(normalized.original);
        if (isOutOfScope(normalized.original) || (followUp && isOutOfScope(previousUser))) return send(200, { answer: personalAnswer,
          sources: [{ title: 'TRAIL AI Desk scope policy', category: 'Scope', office: 'PRISMS or the appropriate university office', source: 'Project scope boundary', lastUpdated: 'Current project policy', dataStatus: 'verified_policy' }], refused: true });
        const retrievalQuestion = followUp && previousUser ? `${previousUser} ${normalized.original}` : normalized.original;
        let selected, mode;
        if (store.searchChunks) {
          let queryEmbedding;
          if (embed.configured && store.databaseStatus === 'connected') {
            try { [queryEmbedding] = await embed([retrievalQuestion], { taskType: 'RETRIEVAL_QUERY' }); }
            catch { logger.warn('Query embedding unavailable; using lexical retrieval.'); }
          }
          const result = await store.searchChunks(retrievalQuestion, { queryEmbedding, embeddingModel: embed.model, limit: 12 });
          mode = result.mode;
          if (mode === 'demo') selected = selectContext(rankKnowledge(retrievalQuestion, result.records));
          else selected = selectContext(result.records.map((record) => ({ record, score: record.score || 1 })), { limit: 4 });
        } else {
          selected = selectContext(rankKnowledge(retrievalQuestion, await store.searchDocuments()));
          mode = store.databaseStatus === 'connected' ? 'lexical' : 'demo';
        }
        if (isTimeSensitive(retrievalQuestion)) selected = selected.filter((record) => hasCurrentEventEvidence(record, retrievalQuestion, { now: now(), intervalMs: Number(config.SOURCE_REFRESH_INTERVAL_HOURS || 24) * 3600000 }));
        if (store.revalidatePublications) selected = await store.revalidatePublications(selected);
        if (!selected.length) {
          const fresh = isTimeSensitive(retrievalQuestion) ? noAnnouncementAnswer(await store.freshnessSummary?.() || {}) : { answer: noAnswer };
          return send(200, { ...fresh, sources: [], retrieval: { normalized: normalized.normalized, count: 0, mode } });
        }
        let answer;
        const context = buildRetrievedContext(selected);
        try { answer = await answerGenerator({ question: normalized.original, context, conversation, config: aiConfig, now: now() }); }
        catch { logger.error('AI generation failed.'); const current = store.revalidatePublications ? await store.revalidatePublications(selected) : selected; return send(503, { error: 'The AI service is temporarily unavailable. Please try again or check the retrieved source directly.', sources: current.map(sourceFor) }); }
        // Discard an in-flight answer if publication was revoked while the provider was working.
        if (store.revalidatePublications && (await store.revalidatePublications(selected)).length !== selected.length) return send(409, { error: 'Knowledge availability changed while answering. Please ask again.', sources: [] });
        const warnings = selected.filter((record) => record.lastCheckError || record.freshnessStatus === 'stale').map((record) => `${record.title}: ${record.lastCheckError ? 'the latest source check failed' : 'the source is due for another check'}.`);
        const extractive = selected.map((record, index) => `[${index + 1}] ${record.content}`).join('\n\n');
        return send(200, { answer: (answer || extractive) + (warnings.length ? `\n\nFreshness note: ${warnings.join(' ')}` : ''),
          sources: selected.map(sourceFor), demo: selected.some((record) => record.dataStatus === 'demo_unverified'),
          generation: answer ? 'ai' : 'extractive', retrieval: { normalized: normalized.normalized, count: selected.length, mode } });
      }
      return send(404, { error: 'Route not found.' });
    } catch (error) {
      logger.error(`Request failed (${error.status || 503}; ${error.name || 'Error'}).`);
      const retryHeaders = error.status === 429 && Number.isInteger(error.retryAfter) && error.retryAfter > 0
        ? { 'retry-after': String(error.retryAfter) }
        : {};
      return send(error.status || 503, { error: error.status ? error.message : 'The server could not complete the request.' }, retryHeaders);
    }
  });
  server.knowledgeStore = store;
  server.authService = auth;
  return server;
}

export { demoKnowledge };

