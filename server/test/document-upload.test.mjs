import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApiServer } from '../src/app.mjs';
import { decodeKnowledgeDocument, previewKnowledgeDocument, requireDocumentOffice, DOCX_MIME, DOCUMENT_UPLOAD_LIMIT } from '../src/ingestion/document-upload.mjs';
import { createMemoryKnowledgeConnection, seedManagerOffice } from './helpers/memory-knowledge.mjs';

const require = createRequire(import.meta.url);
// Reuse the Word parser's ZIP dependency to construct synthetic documents only.
const JSZip = createRequire(require.resolve('mammoth'))('jszip');
const evidence = 'TEST ONLY: document request form is required. This is synthetic office evidence.';
const upload = (bytes, filename = 'test.pdf', mimeType = 'application/pdf') => ({ filename, mimeType, data: bytes.toString('base64') });

// Builds an actual minimal PDF without reading private files or contacting providers.
function pdf(text = evidence) {
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let result = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(result)); result += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const start = Buffer.byteLength(result);
  result += `xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(result);
}

// Builds modern Word fixtures, including unsafe archives that must be rejected before conversion.
async function word(text = evidence, extras = {}) {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`);
  for (const [name, content] of Object.entries(extras)) zip.file(name, content);
  return upload(await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }), 'test.docx', DOCX_MIME);
}

// Applies the legacy PDF cipher, which current OpenSSL builds no longer provide; synthetic fixtures only.
function rc4(key, bytes) {
  const state = Array.from({ length: 256 }, (_, index) => index);
  for (let i = 0, j = 0; i < 256; i++) { j = (j + state[i] + key[i % key.length]) & 255; [state[i], state[j]] = [state[j], state[i]]; }
  let i = 0, j = 0;
  return Buffer.from(bytes.map((byte) => {
    i = (i + 1) & 255; j = (j + state[i]) & 255; [state[i], state[j]] = [state[j], state[i]];
    return byte ^ state[(state[i] + state[j]) & 255];
  }));
}

// Builds an encrypted PDF; an empty open password still permits reading, while any other value locks it.
function encryptedPdf(openPassword) {
  const md5 = (...parts) => createHash('md5').update(Buffer.concat(parts)).digest();
  const padding = Buffer.from('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a', 'hex');
  const padded = (password) => Buffer.concat([Buffer.from(password, 'latin1'), padding]).subarray(0, 32);
  const id = Buffer.alloc(16, 7), permissions = Buffer.alloc(4);
  permissions.writeInt32LE(-4);
  const owner = rc4(md5(padded('synthetic-owner')).subarray(0, 5), padded(openPassword));
  const key = md5(padded(openPassword), owner, permissions, id).subarray(0, 5);
  const streamKey = md5(key, Buffer.from([5, 0, 0, 0, 0])).subarray(0, 10);
  const stream = rc4(streamKey, Buffer.from(`BT /F1 12 Tf 72 720 Td (${evidence}) Tj ET`)).toString('latin1');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    `<< /Filter /Standard /V 1 /R 2 /P -4 /O <${owner.toString('hex')}> /U <${rc4(key, padding).toString('hex')}> >>`];
  let result = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => { offsets.push(result.length); result += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const start = result.length;
  result += `xref\n0 7\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size 7 /Root 1 0 R /Encrypt 6 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>] >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(result, 'latin1');
}

// Previews uploads in a separate Node process, because watch mode and native crashes cannot be observed in this one.
async function previewInNewProcess(inputs, nodeOptions = []) {
  const directory = await mkdtemp(join(tmpdir(), 'trail-preview-'));
  const script = join(directory, 'preview.mjs');
  const moduleUrl = new URL('../src/ingestion/document-upload.mjs', import.meta.url).href;
  await writeFile(script, `import { previewKnowledgeDocument } from ${JSON.stringify(moduleUrl)};
console.log('RESULT started');
for (const input of ${JSON.stringify(inputs)}) {
  try { await previewKnowledgeDocument(input); console.log('RESULT accepted'); }
  catch (error) { console.log('RESULT rejected ' + error.message); }
}
console.log('RESULT finished');`);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [...nodeOptions, script], { env, stdio: ['ignore', 'pipe', 'ignore'] });
      let output = '', finished = false;
      timer = setTimeout(() => child.kill(), 30000);
      child.stdout.on('data', (chunk) => {
        output += chunk;
        // A watching process never exits by itself, so stop it only after its script reports completion.
        if (!finished && nodeOptions.includes('--watch') && /Completed running|Failed running/.test(output)) { finished = true; child.kill(); }
      });
      child.once('error', reject);
      child.once('close', (code) => {
        const lines = output.split(/\r?\n/).filter((line) => line.startsWith('RESULT '));
        // Watch mode may restart once when it notices the newly written script, so report only the final run.
        resolve({ code, results: lines.slice(lines.lastIndexOf('RESULT started') + 1) });
      });
    });
  } finally { clearTimeout(timer); await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
}

// Creates a read-only preview API with synthetic authorization and in-memory Office parents.
async function api({ role = 'knowledge_manager', onRecheck } = {}) {
  const connection = createMemoryKnowledgeConnection();
  const actor = { id: randomUUID(), role };
  const officeId = seedManagerOffice(connection, actor);
  let calls = 0;
  const server = createApiServer({ connection, config: {}, aiConfig: {}, logger: { error() {}, warn() {}, info() {} },
    authService: { requireKnowledgeManager: async (authorization) => {
      if (!authorization) throw Object.assign(new Error('Authentication required.'), { status: 401 });
      if (role !== 'knowledge_manager') throw Object.assign(new Error('Manager required.'), { status: 403 });
      if (++calls > 1) onRecheck?.(connection, actor);
      return actor;
    } },
  });
  server.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  return { connection, actor, officeId,
    post: (body, authorization = 'Bearer synthetic-test') => fetch(`http://127.0.0.1:${server.address().port}/api/knowledge-manager/document-preview`, {
      method: 'POST', headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) }, body: JSON.stringify(body),
    }),
    close: () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }),
  };
}

test('preview extracts actual PDF and Word bytes as plain text without saving', async () => {
  for (const input of [upload(pdf()), await word()]) {
    const result = await previewKnowledgeDocument(input);
    assert.match(result.content, /TEST ONLY: document request form is required/);
    assert.equal(result.mimeType, input.mimeType);
    assert.ok(result.size > 0);
    assert.equal('data' in result, false);
  }
});

test('upload validation rejects unsupported types, spoofed bytes, privileged fields and invalid base64', () => {
  const valid = upload(pdf());
  for (const input of [null, [], { ...valid, sourceId: 'unexpected' }, { ...valid, filename: 'test.doc' },
    { ...valid, mimeType: 'text/html' }, { ...valid, data: 'abcd\n' }, { ...valid, data: 'YQ==' },
    { ...valid, filename: 'x'.repeat(201) + '.pdf' }, { ...valid, data: valid.data.slice(1) }]) {
    assert.throws(() => decodeKnowledgeDocument(input), { status: 400 });
  }
  assert.throws(() => decodeKnowledgeDocument(upload(Buffer.alloc(DOCUMENT_UPLOAD_LIMIT + 1))), { status: 413 });
  assert.equal(decodeKnowledgeDocument({ ...valid, filename: '../private/secret.pdf' }).filename.includes('/'), false);
});

test('parser rejects malformed, empty and oversized expanded documents with sanitized errors', async () => {
  const zip = new JSZip(); zip.file('unrelated.txt', evidence);
  const invalidWord = upload(await zip.generateAsync({ type: 'nodebuffer' }), 'test.docx', DOCX_MIME);
  for (const input of [upload(Buffer.from('%PDF-invalid')), invalidWord, await word('short'),
    await word(evidence, { 'word/vbaProject.bin': 'macro' }),
    await word(evidence, { 'word/other.xml': Buffer.from('<!DOCTYPE test><test/>', 'utf16le') }),
    await word(evidence, { 'word/other.xml': '<!DOCTYPE test [<!ENTITY attack "test">]><test/>' })]) {
    await assert.rejects(previewKnowledgeDocument(input), (error) => error.status === 400 && !error.message.includes(evidence));
  }
  for (const input of [await word(evidence, { 'word/large.xml': 'a'.repeat(8 * 1024 * 1024 + 1) }), await word('a'.repeat(750001))]) {
    await assert.rejects(previewKnowledgeDocument(input), { status: 413 });
  }
  await assert.rejects(previewKnowledgeDocument(upload(pdf(''))), /No readable text/);
});

test('watch mode used by npm run dev accepts PDF and Word uploads', async () => {
  const { results } = await previewInNewProcess([upload(pdf()), await word()], ['--watch']);
  assert.deepEqual(results, ['RESULT accepted', 'RESULT accepted', 'RESULT finished']);
});

test('repeated uploads in fresh processes do not crash Node when parser workers exit', async () => {
  // The native crash is intermittent, so several new processes are needed to detect a regression reliably.
  for (let run = 0; run < 5; run++) {
    const { code, results } = await previewInNewProcess([upload(pdf()), upload(pdf()), upload(pdf())]);
    assert.deepEqual(results, ['RESULT accepted', 'RESULT accepted', 'RESULT accepted', 'RESULT finished']);
    assert.equal(code, 0);
  }
});

test('password-locked PDFs are rejected while encryption without an open password stays readable', async () => {
  assert.match((await previewKnowledgeDocument(upload(encryptedPdf('')))).content, /TEST ONLY/);
  await assert.rejects(previewKnowledgeDocument(upload(encryptedPdf('synthetic-lock'))), { status: 400, message: /Use an unencrypted PDF/ });
});

test('deadline and cancellation stop parsers and release capacity for the next request', async () => {
  await assert.rejects(previewKnowledgeDocument(upload(pdf()), { timeoutMs: 1 }), { status: 408 });
  const controller = new AbortController(); controller.abort();
  await assert.rejects(previewKnowledgeDocument(upload(pdf()), { signal: controller.signal }), { status: 408 });
  const second = new AbortController();
  const pending = previewKnowledgeDocument(upload(pdf()), { signal: second.signal });
  second.abort();
  await assert.rejects(pending, { status: 408 });
  assert.match((await previewKnowledgeDocument(await word())).content, /TEST ONLY/);
});

test('parser concurrency is bounded and cancellation frees both occupied slots', async () => {
  const controllers = [new AbortController(), new AbortController()];
  const waiting = Promise.allSettled(controllers.map((controller) => previewKnowledgeDocument(upload(pdf()), { signal: controller.signal })));
  await assert.rejects(previewKnowledgeDocument(upload(pdf())), { status: 503 });
  controllers.forEach((controller) => controller.abort());
  for (const result of await waiting) { assert.equal(result.status, 'rejected'); assert.equal(result.reason.status, 408); }
});

test('preview Office checks fail closed for missing, inactive and ambiguous authority', async () => {
  for (const mode of ['unassigned', 'inactiveManager', 'inactiveOffice', 'passwordChange', 'duplicateManager', 'duplicateOffice', 'storage']) {
    const connection = createMemoryKnowledgeConnection();
    const actor = { id: randomUUID(), role: 'knowledge_manager' };
    seedManagerOffice(connection, actor);
    if (mode === 'unassigned') connection.collections.get('officeAssignments')[0].status = 'inactive';
    if (mode === 'inactiveManager') connection.collections.get('users')[0].active = false;
    if (mode === 'inactiveOffice') connection.collections.get('offices')[0].active = false;
    if (mode === 'passwordChange') connection.collections.get('users')[0].mustChangePassword = true;
    if (mode.startsWith('duplicate')) connection.collections.get('officeAssignments').push({ ...connection.collections.get('officeAssignments')[0], id: randomUUID(), [mode === 'duplicateManager' ? 'officeId' : 'userId']: randomUUID() });
    if (mode === 'storage') connection.controls.failReads = true;
    await assert.rejects(requireDocumentOffice(connection, actor), { status: mode === 'storage' ? 503 : mode.startsWith('duplicate') ? 409 : 403 });
  }
});

test('HTTP preview authenticates before parsing and does not write any knowledge or Office data', async () => {
  for (const role of ['student', 'admin', 'knowledge_manager']) {
    const fixture = await api({ role });
    try {
      assert.equal((await fixture.post({}, '')).status, 401);
      const before = structuredClone([...fixture.connection.collections]);
      const response = await fixture.post(role === 'knowledge_manager' ? await word() : { data: 'invalid' });
      assert.equal(response.status, role === 'knowledge_manager' ? 200 : 403);
      if (role === 'knowledge_manager') {
        const result = await response.json();
        assert.equal(result.officeId, fixture.officeId);
        assert.match(result.document.content, /TEST ONLY/);
      }
      // Collection handles may be opened, but no rows or parent revisions may change.
      for (const [name, rows] of fixture.connection.collections) assert.deepEqual(rows, new Map(before).get(name) || []);
    } finally { await fixture.close(); }
  }
});

test('HTTP preview rechecks credentials and Office assignment after parsing', async () => {
  for (const revoke of [true, false]) {
    const fixture = await api({ onRecheck: (connection) => {
      if (revoke) connection.collections.get('users')[0].active = false;
      else {
        const officeId = randomUUID();
        connection.collections.get('offices').push({ id: officeId, active: true });
        connection.collections.get('officeAssignments')[0].officeId = officeId;
      }
    } });
    try {
      const response = await fixture.post(await word());
      assert.equal(response.status, revoke ? 403 : 409);
      assert.equal('document' in await response.json(), false);
    } finally { await fixture.close(); }
  }
});

test('HTTP preview rejects malformed JSON uploads and limits repeated attempts', async () => {
  const fixture = await api();
  try {
    for (let count = 0; count < 10; count++) assert.equal((await fixture.post({})).status, 400);
    assert.equal((await fixture.post({})).status, 429);
  } finally { await fixture.close(); }
});
