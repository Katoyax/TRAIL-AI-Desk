import { parentPort, workerData } from 'node:worker_threads';
import yauzl from 'yauzl';
import mammoth from 'mammoth';
import { cleanText, extractText } from './extract.mjs';

const fail = (status) => Object.assign(new Error('Invalid document.'), { status });

// Reads ZIP entries within strict limits before Word conversion can expand them in memory.
async function validateWordArchive(bytes) {
  await new Promise((resolve, reject) => {
    yauzl.fromBuffer(bytes, { lazyEntries: true, validateEntrySizes: true, strictFileNames: true }, (error, zip) => {
      if (error) return reject(fail(400));
      let total = 0;
      let stopped = false;
      const names = new Set();
      const stop = (failure) => {
        if (stopped) return;
        stopped = true;
        zip.close();
        reject(failure);
      };
      zip.on('error', () => stop(fail(400)));
      zip.on('entry', (entry) => {
        if (stopped) return;
        if (names.size >= 500 || names.has(entry.fileName) || (entry.generalPurposeBitFlag & 1) ||
            ![0, 8].includes(entry.compressionMethod) || /vbaProject\.bin$/i.test(entry.fileName)) return stop(fail(400));
        names.add(entry.fileName);
        if (entry.uncompressedSize > 8 * 1024 * 1024 || total + entry.uncompressedSize > 20 * 1024 * 1024) return stop(fail(413));
        if (entry.fileName.endsWith('/')) return zip.readEntry();
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError) return stop(fail(400));
          if (stopped) { stream.destroy(); return; }
          let entrySize = 0;
          let xml = '';
          const isXml = /\.(xml|rels)$/i.test(entry.fileName);
          stream.on('error', () => stop(fail(400)));
          stream.on('data', (chunk) => {
            entrySize += chunk.length;
            total += chunk.length;
            if (entrySize > 8 * 1024 * 1024 || total > 20 * 1024 * 1024) { stream.destroy(); stop(fail(413)); return; }
            // Reject NUL-bearing encodings so XML declaration checks cannot be bypassed with UTF-16.
            if (isXml && chunk.includes(0)) { stream.destroy(); stop(fail(400)); return; }
            if (isXml) xml += chunk.toString('utf8');
          });
          stream.on('end', () => {
            if (stopped) return;
            if (isXml && /<!DOCTYPE|<!ENTITY/i.test(xml)) return stop(fail(400));
            zip.readEntry();
          });
        });
      });
      zip.on('end', () => names.has('[Content_Types].xml') && names.has('word/document.xml') ? resolve() : reject(fail(400)));
      zip.readEntry();
    });
  });
}

// Extracts plain text only; no file paths, HTML rendering, remote resources or AI requests are used.
async function parseDocument() {
  const bytes = Buffer.from(workerData.bytes);
  let content;
  if (workerData.mimeType === 'application/pdf') {
    content = (await extractText(bytes, 'application/pdf')).text;
  } else {
    await validateWordArchive(bytes);
    content = cleanText((await mammoth.extractRawText({ buffer: bytes }, { externalFileAccess: false })).value);
  }
  if (content.length < 20) throw Object.assign(fail(400), { reason: 'empty' });
  // Leave room for the source metadata inside the existing one-megabyte JSON save limit.
  if (content.length > 750000 || Buffer.byteLength(JSON.stringify(content)) > 900000) throw fail(413);
  parentPort.postMessage({ ok: true, content });
}

try {
  await parseDocument();
} catch (error) {
  parentPort.postMessage({ ok: false, status: error.status === 413 ? 413 : 400,
    reason: error.reason === 'empty' || /No readable document text/.test(error.message) ? 'empty' : 'invalid' });
}
