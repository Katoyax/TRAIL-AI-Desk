import { Worker } from 'node:worker_threads';
// Keeps pdf-parse's native canvas library loaded on the main thread. If only a worker loads it, Node can crash
// when that worker exits. Documents are still parsed only inside the worker.
import 'pdf-parse';

export const DOCUMENT_UPLOAD_LIMIT = 5 * 1024 * 1024;
export const DOCUMENT_BODY_LIMIT = Math.ceil(DOCUMENT_UPLOAD_LIMIT / 3) * 4 + 4096;
export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const fail = (status, message) => Object.assign(new Error(message), { status });
let activeParsers = 0;

// Checks a preview upload without trusting a filename, MIME type, or client size alone.
export function decodeKnowledgeDocument(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some((key) => !['filename', 'mimeType', 'data'].includes(key))) {
    throw fail(400, 'Provide only the document filename, type and file data.');
  }
  const { filename, mimeType, data } = input;
  if (typeof filename !== 'string' || !filename.trim() || filename.length > 200) throw fail(400, 'A document filename of up to 200 characters is required.');
  const pdf = /\.pdf$/i.test(filename) && mimeType === 'application/pdf';
  const docx = /\.docx$/i.test(filename) && mimeType === DOCX_MIME;
  if (!pdf && !docx) throw fail(400, 'Choose a PDF or Word (.docx) file. Convert older .doc files to .docx first.');
  if (typeof data !== 'string' || !data.length || data.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw fail(400, 'The document data is invalid. Select the file again.');
  if (data.length > Math.ceil(DOCUMENT_UPLOAD_LIMIT / 3) * 4) throw fail(413, 'Documents must be 5 MiB or smaller.');
  const bytes = Buffer.from(data, 'base64');
  if (bytes.length > DOCUMENT_UPLOAD_LIMIT) throw fail(413, 'Documents must be 5 MiB or smaller.');
  if (!bytes.length || bytes.toString('base64') !== data) throw fail(400, 'The document data is invalid.');
  if (pdf ? bytes.subarray(0, 5).toString() !== '%PDF-' : !bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
    throw fail(400, 'The document contents do not match the selected file type.');
  }
  return { bytes, mimeType, filename: filename.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/^\.+/, '').slice(0, 120) || (pdf ? 'document.pdf' : 'document.docx') };
}

// Resolves current Office authority using reads only, before and after document processing.
export async function requireDocumentOffice(connection, actor) {
  if (actor?.role !== 'knowledge_manager') throw fail(403, 'Knowledge-Base Manager access is required.');
  if (!connection?.database) throw fail(503, 'Office storage is unavailable.');
  try {
    const database = connection.database;
    const manager = await database.collection('users').findOne({ id: actor.id, role: 'knowledge_manager', active: true, mustChangePassword: { $ne: true } });
    if (!manager) throw fail(403, 'Knowledge-Base Manager access is unavailable.');
    const assignments = await database.collection('officeAssignments').find({ userId: actor.id, status: 'active' }).limit(2).toArray();
    if (assignments.length > 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile assignments.');
    const assignment = assignments[0];
    const office = assignment && await database.collection('offices').findOne({ id: assignment.officeId, active: true });
    if (!office) throw fail(403, 'No Active Office Assignment. Ask the Admin to assign an active Office.');
    const occupants = await database.collection('officeAssignments').find({ officeId: office.id, status: 'active' }).limit(2).toArray();
    if (occupants.length !== 1) throw fail(409, 'Office assignment conflict. Ask the Admin to reconcile assignments.');
    return office.id;
  } catch (error) {
    if ([403, 409, 503].includes(error.status)) throw error;
    throw fail(503, 'Office access could not be verified. Please try again.');
  }
}

// Keeps untrusted parsing off the API thread with a deadline and bounded concurrency/memory.
export async function previewKnowledgeDocument(input, { signal, timeoutMs = 15000 } = {}) {
  const document = decodeKnowledgeDocument(input);
  if (signal?.aborted) throw fail(408, 'Document processing was cancelled.');
  if (activeParsers >= 2) throw fail(503, 'Document processing is busy. Please try again shortly.');
  activeParsers++;
  let worker;
  try {
    return await new Promise((resolve, reject) => {
      worker = new Worker(new URL('./document-worker.mjs', import.meta.url), {
        workerData: { bytes: document.bytes, mimeType: document.mimeType },
        resourceLimits: { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32 },
        stdout: true, stderr: true,
      });
      // Parser diagnostics can contain document text; never forward them to application logs.
      worker.stdout.resume();
      worker.stderr.resume();
      let settled = false;
      const finish = (error, result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        if (error) reject(error);
        else resolve({ filename: document.filename, mimeType: document.mimeType, size: document.bytes.length, content: result.content });
      };
      const abort = () => finish(fail(408, 'Document processing was cancelled.'));
      const timer = setTimeout(() => finish(fail(408, 'Document processing took too long. Try a smaller or simpler document.')), timeoutMs);
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
      // Node's watch mode also posts module-tracking messages here; only the parser's own result may settle the request.
      worker.on('message', (result) => typeof result?.ok !== 'boolean' ? undefined : result.ok ? finish(null, result) : finish(fail(result.status === 413 ? 413 : 400, result.reason === 'empty' ? 'No readable text was found. Scanned PDFs need OCR before importing.' : result.status === 413 ? 'The document expands to too much content. Try a smaller document.' : 'The document could not be read. Use an unencrypted PDF or valid Word (.docx) file.')));
      worker.once('error', () => finish(fail(400, 'The document could not be processed. Try a smaller or simpler file.')));
      worker.once('exit', () => finish(fail(400, 'Document processing stopped before completion.')));
    });
  } finally {
    try { await worker?.terminate(); }
    finally { activeParsers--; }
  }
}
