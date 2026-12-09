import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const code = ts.transpileModule(await readFile(new URL('../../src/services/document-import.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

// Exercises the real picker adapter with synthetic web/native file APIs, without a renderer.
function picker({ platform = 'web', canceled = false, asset = {}, nativeUri = 'file:///cache/test.pdf' } = {}) {
  const deleted = [], options = [];
  class BrowserReader {
    readAsDataURL(file) { this.result = 'data:application/pdf;base64,' + file.data; this.onload(); }
  }
  class NativeFile {
    constructor() { this.uri = nativeUri; this.size = asset.size ?? 20; }
    async base64() { return 'JVBERi0='; }
    delete() { deleted.push(this.uri); }
  }
  const modules = {
    'react-native': { Platform: { OS: platform } },
    'expo-document-picker': { getDocumentAsync: async (input) => {
      options.push(input);
      return canceled ? { canceled: true } : { canceled: false, assets: [{ name: 'test.pdf', uri: nativeUri, mimeType: 'application/pdf', size: 20, file: { data: 'JVBERi0=', size: 20 }, ...asset }] };
    } },
    'expo-file-system': { File: NativeFile, Paths: { cache: { uri: 'file:///cache' } } },
  };
  const exports = {};
  new Function('require', 'exports', 'FileReader', code)((name) => { assert.ok(modules[name], name); return modules[name]; }, exports, BrowserReader);
  return { ...exports, deleted, options };
}

test('web document picker reads one PDF or DOCX and cancellation returns no upload', async () => {
  for (const extension of ['pdf', 'docx']) {
    const mimeType = extension === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const adapter = picker({ asset: { name: 'test.' + extension, mimeType } });
    assert.deepEqual(await adapter.pickKnowledgeDocument(), { filename: 'test.' + extension, mimeType, data: 'JVBERi0=' });
    assert.equal(adapter.options[0].multiple, false);
    assert.equal(adapter.options[0].base64, false);
  }
  assert.equal(await picker({ canceled: true }).pickKnowledgeDocument(), null);
});

test('picker rejects oversized, mismatched, unsupported and unreadable browser files', async () => {
  for (const asset of [{ size: 5 * 1024 * 1024 + 1 }, { mimeType: 'text/html' }, { name: 'test.doc' }, { file: undefined }, { name: '' }]) {
    await assert.rejects(picker({ asset }).pickKnowledgeDocument());
  }
});

test('native adapter uses Expo File base64 and deletes only its cache copy', async () => {
  for (const nativeUri of ['file:///cache/test.pdf', 'file:///documents/original.pdf', 'file:///cache-other/original.pdf', 'file:///cache/../documents/original.pdf', 'file:///cache/%2e%2e/documents/original.pdf']) {
    const adapter = picker({ platform: 'android', nativeUri });
    assert.equal((await adapter.pickKnowledgeDocument()).data, 'JVBERi0=');
    assert.deepEqual(adapter.deleted, nativeUri === 'file:///cache/test.pdf' ? [nativeUri] : []);
  }
});
