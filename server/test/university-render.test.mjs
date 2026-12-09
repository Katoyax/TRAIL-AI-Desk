import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const native = require('react-native-web');

// Loads the actual board against React Native Web's renderer, with unrelated controls isolated.
async function loadBoard() {
  const modules = {
    react: React, 'react/jsx-runtime': require('react/jsx-runtime'),
    'react-native': { ...native, useWindowDimensions: () => ({ width: 390, height: 800 }) },
    './app-text': { AppText: native.Text }, './desk-icon': { DeskIcon: () => null },
    './source-card': { SourceCard: () => null },
    './ui-controls': {
      ActionButton: ({ label }) => React.createElement(native.Text, null, label),
      FormField: ({ label }) => React.createElement(native.Text, null, label),
    },
  };
  // Transpiles local TypeScript only; no Expo startup, browser, database or provider is contacted.
  const loadModule = async (path) => {
    const source = await readFile(new URL('../../' + path, import.meta.url), 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
    const exports = {};
    new Function('require', 'exports', code)((name) => {
      assert.ok(modules[name], 'Unexpected renderer dependency: ' + name);
      return modules[name];
    }, exports);
    return exports;
  };
  modules['../constants/brand'] = await loadModule('src/constants/brand.ts');
  modules['../constants/typography'] = await loadModule('src/constants/typography.ts');
  modules['../services/university-information'] = await loadModule('src/services/university-information.ts');
  return (await loadModule('src/components/university-information-board.tsx')).default;
}

test('university empty, loading, error and demo states render without raw View text warnings', async (t) => {
  const Board = await loadBoard();
  const errors = [];
  t.mock.method(console, 'error', (...args) => { errors.push(args.map(String).join(' ')); });
  for (const state of [{}, { loading: true }, { error: 'Synthetic unavailable service' }, { demo: true }]) {
    const html = renderToStaticMarkup(React.createElement(Board, { entries: [], loading: false, error: '', onRefresh() {}, ...state }));
    assert.match(html, /UNIVERSITY INFORMATION/);
  }
  assert.deepEqual(errors.filter((message) => message.includes('Unexpected text node')), []);
});
