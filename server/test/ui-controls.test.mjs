import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = new URL('../../', import.meta.url);

// Loads real shared components with isolated platform primitives, without a renderer or network.
function components() {
  let nextId = 0;
  const cache = new Map();
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const mocks = {
    react: { useId: () => `test-field-${++nextId}`, useState: (value) => [typeof value === 'function' ? value() : value, () => {}] },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { Text: 'Text', View: 'View', TextInput: 'Input', Pressable: 'Pressable', ActivityIndicator: 'Spinner', KeyboardAvoidingView: 'KeyboardAvoidingView', ScrollView: 'ScrollView', Platform: { OS: 'web', select: (value) => value.web ?? value.default }, StyleSheet: { create: (value) => value } },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
    'expo-router': { router: { replace: () => {} } },
    '../services/api': { apiUrl: 'https://synthetic.example.test' },
  };
  const load = (file) => {
    const url = new URL(file, root);
    if (cache.has(url.href)) return cache.get(url.href);
    const exports = {};
    cache.set(url.href, exports);
    const code = ts.transpileModule(readFileSync(url, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
    new Function('require', 'exports', code)((name) => {
      if (mocks[name]) return mocks[name];
      const dependency = new URL(name, url);
      const extension = /constants/.test(dependency.pathname) ? '.ts' : '.tsx';
      return load(dependency.href + extension);
    }, exports);
    return exports;
  };
  const opened = [];
  mocks['react-native'].Linking = { openURL: async (url) => { opened.push(url); } };
  return { ui: load('src/components/ui-controls.tsx'), dashboard: load('src/components/dashboard-ui.tsx'), form: load('src/components/desk-form.tsx'), tokens: load('src/constants/brand.ts'), sources: load('src/components/source-card.tsx'), answer: load('src/components/chat-answer.tsx'), opened };
}

// Expands pure component boundaries to inspect final native props and invoke real callbacks.
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  if (typeof tree.type === 'function') return nodes(tree.type(tree.props));
  return [tree, ...nodes(tree.props.children)];
}
function text(tree) {
  if (Array.isArray(tree)) return tree.map(text).join(' ');
  if (!tree || typeof tree === 'boolean') return '';
  if (typeof tree === 'object') return typeof tree.type === 'function' ? text(tree.type(tree.props)) : text(tree.props.children);
  return String(tree);
}
const flatten = (value) => Object.assign({}, ...(Array.isArray(value) ? value.flat(Infinity).filter(Boolean) : [value]));

test('Shared button has a named action, growing touch target and pressed/disabled behavior', () => {
  const { ui, tokens } = components();
  let calls = 0;
  const tree = ui.ActionButton({ label: 'A long action label that must remain readable', onPress: () => calls++ });
  const button = nodes(tree).find((node) => node.type === 'Pressable');
  assert.equal(button.props.accessibilityRole, 'button');
  assert.equal(button.props.accessibilityLabel, 'A long action label that must remain readable');
  const style = flatten(button.props.style({ pressed: false }));
  assert.ok(style.minHeight >= 44); assert.equal(style.maxWidth, '100%'); assert.equal(style.height, undefined);
  assert.equal(flatten(button.props.style({ pressed: true })).opacity, tokens.DeskControl.pressedOpacity);
  button.props.onPress(); assert.equal(calls, 1);
  const disabled = ui.ActionButton({ label: 'Disabled', disabled: true, onPress: () => calls++ });
  disabled.props.onPress(); assert.equal(calls, 1); assert.equal(disabled.props.disabled, true);
});

test('Loading and missing-handler actions cannot fire and retain accessible feedback', () => {
  const { ui } = components();
  let calls = 0;
  const loading = ui.ActionButton({ label: 'Saving', loading: true, onPress: () => calls++ });
  assert.deepEqual(loading.props.accessibilityState, { disabled: true, busy: true });
  assert.ok(nodes(loading).some((node) => node.type === 'Spinner'));
  loading.props.onPress(); assert.equal(calls, 0);
  const missing = ui.ActionButton({ label: 'Unavailable' });
  assert.equal(missing.props.disabled, true); missing.props.onPress();
});

test('Shared field preserves input behavior, readable tokens, labels and error announcements', () => {
  const { ui } = components();
  let changed = '';
  const tree = ui.FormField({ label: 'Registered email', value: 'synthetic@example.test', onChangeText: (value) => { changed = value; }, autoComplete: 'email', keyboardType: 'email-address', error: 'Enter a valid email.', hint: 'Use your registered address.' });
  const input = nodes(tree).find((node) => node.type === 'Input');
  assert.equal(input.props.accessibilityLabel, 'Registered email');
  assert.ok(input.props['aria-labelledby']); assert.equal(input.props['aria-invalid'], true);
  assert.equal(input.props.keyboardType, 'email-address'); assert.equal(input.props.autoComplete, 'email');
  assert.equal(input.props.value, 'synthetic@example.test');
  input.props.onChangeText('changed@example.test'); assert.equal(changed, 'changed@example.test');
  const style = flatten(input.props.style);
  assert.equal(style.minWidth, 0); assert.equal(style.fontSize, 16); assert.equal(style.lineHeight, 24);
  assert.ok(nodes(tree).some((node) => node.props.accessibilityRole === 'alert'));
  const readOnly = nodes(ui.FormField({ label: 'Read only', editable: false })).find((node) => node.type === 'Input');
  assert.equal(readOnly.props.editable, false);
});

test('Status badges retain explicit text and shared status colors without hidden truncation', () => {
  const { ui, tokens } = components();
  for (const tone of ['success', 'warning', 'error', 'neutral']) {
    const tree = ui.StatusBadge({ label: 'Explicit status', tone });
    assert.match(text(tree), /Explicit status/);
    assert.equal(flatten(tree.props.style).backgroundColor, tokens.DeskStatus[tone].surface);
    assert.equal(nodes(tree).find((node) => node.type === 'Text').props.numberOfLines, undefined);
  }
});

test('Dashboard retry/logout remain connected; planned and disconnected cards stay unavailable', () => {
  const { dashboard } = components();
  let calls = 0;
  const error = dashboard.DashboardError({ message: 'Synthetic service failure', onRetry: () => calls++ });
  assert.equal(error.props.accessibilityRole, 'alert');
  nodes(error).find((node) => node.type === 'Pressable').props.onPress(); assert.equal(calls, 1);
  const header = dashboard.DashboardHeader({ workspace: 'Admin', name: 'Test', email: 'test@example.test', onLogout: () => calls++ });
  nodes(header).find((node) => node.type === 'Pressable').props.onPress(); assert.equal(calls, 2);
  const planned = dashboard.DashboardCard({ icon: 'settings', title: 'Planned', description: 'Unavailable', actionLabel: 'Open', planned: true, onPress: () => calls++ });
  const plannedButton = nodes(planned).find((node) => node.type === 'Pressable');
  assert.equal(plannedButton.props.disabled, true); plannedButton.props.onPress(); assert.equal(calls, 2);
  assert.match(text(planned), /PLANNED/);
  const disconnected = dashboard.DashboardCard({ icon: 'settings', title: 'No handler', description: '', actionLabel: 'Open' });
  assert.equal(nodes(disconnected).find((node) => node.type === 'Pressable').props.disabled, true);
  assert.match(text(dashboard.MetricCard({ label: 'Count', value: null, loading: false, description: '' })), /—/);
});

test('Existing FormButton API retains comfortable sizing and prevents loading submissions', () => {
  const { form } = components();
  let calls = 0;
  const button = nodes(form.FormButton({ label: 'Request Password Reset', onPress: () => calls++ })).find((node) => node.type === 'Pressable');
  assert.equal(flatten(button.props.style({ pressed: false })).minHeight, 52);
  button.props.onPress(); assert.equal(calls, 1);
  const loading = nodes(form.FormButton({ label: 'Submitting', onPress: () => calls++, loading: true })).find((node) => node.type === 'Pressable');
  loading.props.onPress(); assert.equal(calls, 1);
});

test('Shared dark-rail navigation keeps Planned/selected items disabled and real handlers connected', () => {
  const { dashboard } = components(); let calls = 0;
  for (const props of [{ planned: true }, { selected: true }]) {
    const item = dashboard.DashboardNavItem({ label: 'Unavailable', icon: 'settings', onPress: () => calls++, ...props });
    assert.equal(item.props.disabled, true); item.props.onPress();
  }
  assert.equal(calls, 0);
  const item = dashboard.DashboardNavItem({ label: 'Student accounts', icon: 'profile', onPress: () => calls++ });
  item.props.onPress(); assert.equal(calls, 1); assert.equal(item.props.accessibilityLabel, 'Student accounts');
});

test('Student citation controls open real safe URLs and omit unsafe links', async () => {
  const { sources, opened } = components();
  const card = sources.SourceCard({ source: { title: 'Synthetic evidence', demo: true, sourceUrl: 'https://example.test/evidence' } });
  const link = nodes(card).find((node) => node.type === 'Pressable' && node.props.accessibilityRole === 'link');
  assert.ok(link); await link.props.onPress(); assert.deepEqual(opened, ['https://example.test/evidence']);
  const invalid = sources.SourceCard({ source: { title: 'Invalid source', demo: true, sourceUrl: 'javascript:alert(1)' } });
  assert.equal(nodes(invalid).some((node) => node.props.accessibilityRole === 'link'), false);
});

test('Source cards show a citation number only when the chat supplies one', () => {
  const { sources } = components();
  const source = { title: 'Synthetic evidence', demo: true };
  const numbered = sources.SourceCard({ source, citation: 2 });
  assert.ok(nodes(numbered).some((node) => node.props.accessibilityLabel === 'Source 2'));
  assert.match(text(numbered), /\[\s*2\s*\]/);
  assert.doesNotMatch(text(sources.SourceCard({ source })), /\[/);
});

test('Chat answers render bold, bullets and the written step numbers as native text', () => {
  const { answer } = components();
  const tree = answer.ChatAnswer({ text: 'Intro. [1]\r\n\r\n**New students:**\n- **PSA** copy [1]\n* Form 137 [2]\n\n3. Pay the fee [1]' });
  const texts = nodes(tree).filter((node) => node.type === 'Text');
  assert.deepEqual(texts.filter((node) => flatten(node.props.style).fontWeight === '700').map(text), ['New students:', 'PSA']);
  assert.deepEqual(texts.map(text).filter((value) => /^(•|\d+\.)$/.test(value)), ['•', '•', '3.']);
  const shown = text(tree);
  assert.doesNotMatch(shown, /\*/);
  for (const part of ['Intro. [1]', 'copy [1]', 'Form 137 [2]', 'Pay the fee [1]']) assert.ok(shown.includes(part), part);
});

test('Chat answers leave HTML, links, unmatched markers and ordinary numbers as plain text', () => {
  const { answer } = components();
  for (const value of ['<b onclick="x()">Hi</b><script>alert(1)</script>', '[Open](javascript:alert(1))', '**unfinished', '2 * 3 * 4', '-5 degrees', '2026. Next year', '1.5 units']) {
    const tree = answer.ChatAnswer({ text: value });
    assert.equal(text(tree), value);
    assert.ok(nodes(tree).every((node) => ['View', 'Text'].includes(node.type) && !node.props.onPress && !node.props.dangerouslySetInnerHTML));
  }
});

test('Office publications show their actual publication date without fabricating independent verification', () => {
  const { sources } = components();
  const tree = sources.SourceCard({ source: { title: 'Synthetic Office source', verificationStatus: 'verified', isActive: true, dataStatus: 'verified',
    metadata: { publicationMethod: 'office_manager_publication', publishedBy: 'synthetic-manager', publishedAt: '2026-12-02T00:00:00Z' } } });
  assert.match(text(tree), /Published by Office/); assert.match(text(tree), /Published on/); assert.doesNotMatch(text(tree), /Verified on/);
});
