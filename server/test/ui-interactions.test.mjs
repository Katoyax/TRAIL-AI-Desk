import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = new URL('../../', import.meta.url);
const uuid = '00000000-0000-4000-8000-000000000001';
const student = { id: uuid, name: 'Synthetic Student', email: 'student@example.test', studentIdNumber: '00123', active: true };
const source = (id, officeId = 'office-a') => ({ id, officeId, sourceType: 'office_verified_information', verificationStatus: 'pending_verification', title: id, content: 'Synthetic institutional content for testing.', issuingOffice: 'Synthetic Office', supportingReferenceUrl: 'https://example.test/reference', documentNumber: '', category: 'Test', draftStatus: 'draft', draftVersion: id + '-version', createdBy: 'manager', revision: 1 });
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const settle = async () => { await new Promise((resolve) => setTimeout(resolve, 5)); };

// Runs actual screen handlers with isolated hooks, JSX and service dependencies; this is not browser rendering.
async function screen(file, role, overrides = {}) {
  const slots = [], effects = [];
  let cursor = 0;
  const env = {
    session: { token: 'synthetic-session', demo: false, user: { id: 'manager', role, name: 'Synthetic account' } },
    params: {},
    pushes: [],
    signIns: [],
    recoveryCalls: [],
    officeCalls: [],
    offices: [],
    managers: [],
    assignments: [],
    navigation: { addListener: () => () => {}, dispatch: () => {} },
    office: { id: 'office-a', name: 'Synthetic Office' },
    sources: [source('A'), source('B')],
    ...overrides,
  };
  const depsEqual = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const react = {
    createElement(type, props, ...children) { return { type, props: { ...props, children } }; },
    useState(initial) { const i = cursor++; if (!slots[i]) slots[i] = { value: initial }; return [slots[i].value, (value) => { slots[i].value = typeof value === 'function' ? value(slots[i].value) : value; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
    useCallback(callback, deps) { const i = cursor++; if (!depsEqual(slots[i]?.deps, deps)) slots[i] = { callback, deps }; return slots[i].callback; },
    useEffect(callback, deps) { const i = cursor++; if (!depsEqual(slots[i]?.deps, deps)) { slots[i]?.cleanup?.(); slots[i] = { deps }; effects.push(() => { slots[i].cleanup = callback(); }); } },
  };
  class ApiError extends Error { constructor(message, status) { super(message); this.status = status; } }
  const gateCode = ts.transpileModule(await readFile(new URL('src/services/latest-request.ts', root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const gateExports = {};
  new Function('exports', gateCode)(gateExports);
  const brandExports = {};
  new Function('exports', ts.transpileModule(await readFile(new URL('src/constants/brand.ts', root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(brandExports);
  const typographyExports = {};
  new Function('exports', 'require', ts.transpileModule(await readFile(new URL('src/constants/typography.ts', root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(typographyExports, () => ({ Platform: { select: (values) => values.web } }));
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const modules = {
    '../../assets/images/ustp-logo.jpg': 'synthetic-logo',
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { ActivityIndicator: 'Spinner', Image: 'Image', Modal: 'Modal', Switch: 'Switch', KeyboardAvoidingView: 'KeyboardAvoidingView', Platform: { OS: env.platform ?? 'web' }, Pressable: 'Pressable', ScrollView: 'ScrollView', TextInput: 'Input', View: 'View', StyleSheet: { create: (value) => value }, useWindowDimensions: () => ({ width: env.width ?? 1200 }) },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-router': { Redirect: 'Redirect', router: { push: (value) => env.pushes.push(value), replace: (value) => env.pushes.push(value) }, useLocalSearchParams: () => env.params, useNavigation: () => env.navigation, useIsFocused: () => true },
    'expo-clipboard': { setStringAsync: async () => true },
    '../components/app-text': { AppText: 'Text' },
    '../components/login-layout': { LoginLayout: 'LoginLayout' },
    '../components/desk-form': { DeskForm: 'DeskForm', FormButton: 'FormButton', formStyles: {} },
    '../components/ui-controls': { FormField: 'FormField', ActionButton: 'ActionButton', StatusBadge: 'StatusBadge' },
    '../components/desk-icon': { DeskIcon: 'Icon' },
    '../components/dashboard-ui': { DashboardError: 'DashboardError', DashboardNavItem: 'DashboardNavItem', MetricCard: 'MetricCard' },
    './app-text': { AppText: 'Text' }, './desk-icon': { DeskIcon: 'Icon' },
    './source-card': { SourceCard: 'SourceCard', SourceCheckCard: 'SourceCheckCard' },
    '../constants/brand': brandExports,
    '../constants/typography': typographyExports,
    '../services/latest-request': gateExports,
    '../services/api': { ApiError },
    '../services/auth': {
      useSession: () => env.session, getSession: () => env.session, validEmail: () => true, hasConfiguredApi: true, signOut: () => { env.session = null; },
      signIn: async (...args) => { env.signIns.push(args); },
      forgotPassword: async (email) => { env.recoveryCalls.push({ role: 'student', email }); return { message: 'Generic assistance confirmation.' }; },
      forgotManagerPassword: async (email) => { env.recoveryCalls.push({ role: 'knowledge_manager', email }); return { message: 'Generic assistance confirmation.' }; },
    },
    '../services/assignments': { listOfficeOccupancy: async (ids) => ids.map((officeId) => ({ officeId, occupied: env.occupiedOffices?.includes(officeId) || false })), getAssignedOffice: async () => env.office, listAssignments: async (id) => env.assignments.filter((item) => item.userId === id), assignOffice: async () => {}, endAssignment: async () => {} },
    '../services/staff': { listKnowledgeManagers: async () => env.managers },
    '../services/knowledge': {
      listKnowledgeManagerSources: async () => env.sources,
      getKnowledgeManagerSource: async (id) => source(id),
      listKnowledgeManagerSourceVersions: async (id) => [{ id: id + '-version', version: 1, verificationStatus: 'unverified' }],
      createKnowledgeManagerSource: async () => source('created'),
      updateKnowledgeManagerSource: async (id) => ({ ...source(id), revision: 2 }),
      changeKnowledgePublication: async (id) => ({ ...source(id), draftStatus: '', isActive: true, publication: { state: 'published', versionId: id + '-version', generation: 'synthetic-generation' } }),
    },
    '../services/students': { listStudents: async () => [student] },
    '../services/chat': { askTrail: async () => ({ answer: 'Synthetic answer', sources: [] }) },
    '../services/conversations': { useConversations: () => ({ active: null, activeId: null, conversations: [], pendingId: null, start: () => 'conversation', begin: () => true, append: () => {}, finish: () => {}, select: () => {} }) },
    '../services/offices': {
      listOffices: async (query) => { env.officeCalls.push({ type: 'list', query }); return env.offices.filter((office) => office.name.toLowerCase().includes(query.toLowerCase())); },
      saveOffice: async (input, id) => {
        env.officeCalls.push({ type: 'save', input, id });
        const saved = { ...input, id: id || uuid, active: true };
        env.offices = [...env.offices.filter((office) => office.id !== saved.id), saved];
        return saved;
      },
      updateOfficeStatus: async (id, active) => {
        env.officeCalls.push({ type: 'status', id, active });
        const saved = { ...env.offices.find((office) => office.id === id), active };
        env.offices = env.offices.map((office) => office.id === id ? saved : office);
        return saved;
      },
    },
    '../services/password-requests': { listPasswordResetRequests: async () => ({ items: [{ id: 'request', studentId: uuid, accountRole: 'student', studentName: student.name, studentEmail: student.email, requestedAt: new Date(0).toISOString(), status: 'pending' }], pendingCount: 1 }) },
  };
  for (const [name, value] of Object.entries(env.modules ?? {})) Object.assign(modules[name], value);
  const code = ts.transpileModule(await readFile(new URL(file, root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  new Function('require', 'exports', code)((name) => {
    assert.ok(modules[name], 'Unexpected screen dependency: ' + name);
    return modules[name];
  }, exports);
  const render = () => { cursor = 0; const tree = exports.default(); for (const effect of effects.splice(0)) effect(); return tree; };
  const unmount = () => { for (const slot of slots) slot?.cleanup?.(); };
  return { env, render, unmount, ApiError };
}

// Traverses synthetic JSX to locate controls and visible strings without a device renderer.
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  const aliases = [];
  if (tree.type === 'FormField') aliases.push({ ...tree, type: 'Input', props: { ...tree.props, accessibilityLabel: tree.props.accessibilityLabel || tree.props.label, style: [{ minWidth: 0 }, tree.props.style] } });
  return [tree, ...aliases, ...nodes(tree.props.children)];
}
function text(tree) {
  if (Array.isArray(tree)) return tree.map(text).join(' ').replace(/\s+/g, ' ');
  if (!tree || typeof tree === 'boolean') return '';
  return typeof tree === 'object' ? text(tree.props.children) : String(tree);
}
function button(tree, label) {
  const result = nodes(tree).find((node) => ['Pressable', 'ActionButton', 'DashboardNavItem'].includes(node.type) && (text(node).trim() === label || node.props.accessibilityLabel === label || node.props.label === label));
  assert.ok(result, 'Missing button: ' + label);
  return { ...result.props, style: result.props.style || { minHeight: 44 }, accessibilityState: result.props.accessibilityState || { busy: Boolean(result.props.loading), disabled: Boolean(result.props.disabled) } };
}
const workspace = (overrides) => screen('src/app/knowledge-source-management.tsx', 'knowledge_manager', overrides);
async function ready(view) { view.render(); await settle(); return view.render(); }

test('Student chat handlers preserve answer/citations only for the session that asked the question', async () => {
  const pending = deferred(), appended = [], finished = [];
  const answer = { answer: 'Synthetic verified answer', sources: [{ title: 'Synthetic citation' }] };
  const view = await screen('src/components/student-desk.tsx', 'student', { params: { question: 'Document requirements' }, modules: {
    '../services/chat': { askTrail: () => pending.promise },
    '../services/conversations': { useConversations: () => ({ active: null, activeId: null, conversations: [], pendingId: null,
      start: () => 'conversation', begin: () => true, append: (_id, message) => appended.push(message), finish: (id) => finished.push(id) }) },
  } });
  const sending = button(view.render(), 'Send question').onPress();
  pending.resolve(answer); await sending;
  assert.equal(appended[0].sender, 'user');
  assert.equal(appended[1].text, answer.answer); assert.deepEqual(appended[1].sources, answer.sources);
  assert.deepEqual(finished, ['conversation']); view.unmount();
});

test('Student chat handlers discard delayed answers and errors after logout or session replacement', async () => {
  for (const rejected of [false, true]) {
    const pending = deferred(), appended = [], finished = [];
    const view = await screen('src/components/student-desk.tsx', 'student', { params: { question: 'Document requirements' }, modules: {
      '../services/chat': { askTrail: () => pending.promise },
      '../services/conversations': { useConversations: () => ({ active: null, activeId: null, conversations: [], pendingId: null,
        start: () => 'conversation', begin: () => true, append: (_id, message) => appended.push(message), finish: (id) => finished.push(id) }) },
    } });
    const sending = button(view.render(), 'Send question').onPress();
    view.env.session = rejected ? null : { user: { id: 'another-student', role: 'student' } };
    if (rejected) pending.reject(new Error('Rejected session')); else pending.resolve({ answer: 'Delayed answer', sources: [] });
    await sending;
    assert.equal(appended.length, 1); assert.equal(appended[0].sender, 'user');
    assert.deepEqual(finished, ['conversation']); view.unmount();
  }
});

test('View Student passes UUID and the target displays the actual authorized account', async () => {
  const requests = await screen('src/app/password-requests.tsx', 'admin');
  button(await ready(requests), 'View Student').onPress();
  const destination = requests.env.pushes[0];
  assert.equal(destination.pathname, '/student-management');
  assert.equal(destination.params.studentId, uuid);
  const target = await screen('src/app/student-management.tsx', 'admin', { params: destination.params });
  assert.match(text(await ready(target)), /Selected Student.*Synthetic Student.*00123/s);
  requests.unmount(); target.unmount();
});

test('Student references handle absent, malformed, repeated and unavailable UUIDs', async () => {
  for (const [params, expected] of [
    [{}, /Existing Students/],
    [{ studentId: 'bad-id' }, /reference is invalid/],
    [{ studentId: [uuid, uuid] }, /reference is invalid/],
    [{ studentId: '00000000-0000-4000-8000-000000000099' }, /not available in the current authorized list/],
  ]) {
    const view = await screen('src/app/student-management.tsx', 'admin', { params });
    assert.match(text(await ready(view)), expected);
    view.unmount();
  }
});

test('Student target retries a list error and remains unavailable to non-Admins', async () => {
  let failed = true;
  const view = await screen('src/app/student-management.tsx', 'admin', { params: { studentId: uuid }, modules: { '../services/students': { listStudents: async () => { if (failed) throw new Error('Synthetic failure'); return [student]; } } } });
  assert.match(text(await ready(view)), /selected Student could not be loaded/);
  failed = false;
  button(view.render(), 'Refresh list').onPress(); view.render(); await settle();
  assert.match(text(view.render()), /Selected Student.*Synthetic Student/s);
  view.unmount();
  const denied = await screen('src/app/student-management.tsx', 'student', { params: { studentId: uuid } });
  assert.equal(await ready(denied), null); denied.unmount();
});

test('Rapid source switching rejects late detail and version responses and cancels old reads', async () => {
  const a = deferred(), av = deferred(), b = deferred(), bv = deferred();
  const signals = [];
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: (id, signal) => { signals.push(signal); return id === 'A' ? a.promise : b.promise; },
    listKnowledgeManagerSourceVersions: (id) => id === 'A' ? av.promise : bv.promise,
  } } });
  let tree = await ready(view);
  const rows = () => nodes(tree).filter((node) => node.type === 'Pressable' && /Synthetic Office/.test(text(node)));
  const first = rows()[0].props.onPress();
  tree = view.render();
  assert.equal(nodes(tree).filter((node) => node.type === 'Input').every((node) => !node.props.editable), true);
  const second = rows()[1].props.onPress();
  assert.equal(signals[0].aborted, true);
  b.resolve(source('B')); bv.resolve([{ id: 'B-v', version: 22, verificationStatus: 'unverified' }]);
  await second; await settle();
  a.resolve(source('A')); av.resolve([{ id: 'A-v', version: 99, verificationStatus: 'unverified' }]); await first;
  await settle();
  tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'B');
  assert.match(text(tree), /Version 22/); assert.doesNotMatch(text(tree), /Version 99/);
  view.unmount();
});

test('Office refresh invalidates old details and clears prior selection and versions', async () => {
  const pending = deferred();
  const view = await workspace({ modules: { '../services/knowledge': { getKnowledgeManagerSource: () => pending.promise } } });
  let tree = await ready(view);
  const open = nodes(tree).find((node) => node.type === 'Pressable' && /Synthetic Office/.test(text(node))).props.onPress();
  view.env.office = { id: 'office-b', name: 'New Office' }; view.env.sources = [];
  await button(view.render(), 'Refresh Office and sources').onPress();
  await settle(); pending.resolve(source('A')); await open; await settle();
  tree = view.render(); assert.match(text(tree), /Assigned Office: New Office/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, '');
  assert.doesNotMatch(text(tree), /Version 1/);
  view.unmount();
});

test('Out-of-order scope responses cannot restore the previous Office or its sources', async () => {
  let calls = 0;
  const oldOffice = deferred();
  const view = await workspace({ modules: { '../services/assignments': { getAssignedOffice: async () => ++calls === 2 ? oldOffice.promise : { id: calls >= 3 ? 'office-b' : 'office-a', name: calls >= 3 ? 'New Office' : 'Synthetic Office' } } } });
  await ready(view);
  button(view.render(), 'Refresh Office and sources').onPress();
  view.env.sources = [];
  button(view.render(), 'Refresh Office and sources').onPress(); await settle();
  oldOffice.resolve({ id: 'office-a', name: 'Old Office' }); await settle();
  assert.match(text(view.render()), /Assigned Office: New Office/);
  assert.doesNotMatch(text(view.render()), /Assigned Office: Old Office/);
  view.unmount();
});

test('Scope errors show retry feedback and successful refresh restores the workspace', async () => {
  let failed = true;
  const view = await workspace({ modules: { '../services/assignments': { getAssignedOffice: async () => { if (failed) throw new Error('Synthetic scope failure'); return { id: 'office-a', name: 'Recovered Office' }; } } } });
  let tree = await ready(view);
  assert.match(text(tree), /Synthetic scope failure/);
  assert.equal(button(tree, 'New draft').disabled, true);
  failed = false; button(tree, 'Refresh Office and sources').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Assigned Office: Recovered Office/);
  assert.doesNotMatch(text(tree), /Synthetic scope failure/);
  assert.equal(button(tree, 'New draft').disabled, false);
  view.unmount();
});

test('A stale access-denied response cannot clear a newer successful source selection', async () => {
  const old = deferred();
  const view = await workspace({ modules: { '../services/knowledge': { getKnowledgeManagerSource: async (id) => id === 'A' ? old.promise : source(id) } } });
  let tree = await ready(view);
  const row = (id) => nodes(tree).find((node) => node.type === 'Pressable' && text(node).startsWith(id + ' '));
  row('A').props.onPress(); tree = view.render(); row('B').props.onPress(); await settle();
  old.reject(new view.ApiError('Synthetic old denial', 403)); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'B');
  assert.doesNotMatch(text(tree), /Synthetic old denial/);
  view.unmount();
});

test('Source detail errors can retry; leaving the session rejects pending completions', async () => {
  let failed = true;
  const pending = deferred();
  const view = await workspace({ modules: { '../services/knowledge': { getKnowledgeManagerSource: async (id) => { if (failed) throw new Error('Synthetic detail failure'); return id === 'A' ? source(id) : pending.promise; } } } });
  let tree = await ready(view);
  const row = (id) => nodes(tree).find((node) => node.type === 'Pressable' && text(node).startsWith(id + ' '));
  await row('A').props.onPress(); await settle(); tree = view.render(); assert.match(text(tree), /Synthetic detail failure/);
  failed = false; await row('A').props.onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'A');
  const open = row('B').props.onPress(); view.env.session = null; pending.resolve(source('B')); await open; await settle();
  assert.equal(view.render(), null); view.unmount();
});

test('Create, edit, versions and saved-revision submission remain connected and block conflicting actions', async () => {
  const view = await workspace();
  let tree = await ready(view);
  for (const [label, value] of [['Document title', 'Draft'], ['Issuing office', 'Office'], ['Official supporting reference URL', 'https://example.test/reference'], ['Institutional content', 'Synthetic institutional content for testing.']]) {
    nodes(tree).find((node) => node.props.accessibilityLabel === label).props.onChangeText(value);
  }
  tree = view.render(); await button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /source was saved as a private draft/);
  await button(tree, 'Save new version').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /new draft version was saved/);
  button(tree, 'Publish Knowledge').onPress(); tree = view.render();
  const submit = button(tree, 'Confirm publication').onPress(); tree = view.render();
  assert.equal(nodes(tree).filter((node) => node.type === 'Input').every((node) => !node.props.editable), true);
  assert.equal(button(tree, 'Refresh Office and sources').disabled, true);
  await submit; await settle(); tree = view.render();
  assert.match(text(tree), /published and indexed/);
  assert.equal(nodes(tree).filter((node) => node.type === 'Input').every((node) => !node.props.editable), true);
  view.unmount();
});

// Flattens declared React Native styles for source-level layout assertions, not pixel measurements.
const styleFor = (value) => Object.assign({}, ...(Array.isArray(value) ? value.flat(Infinity).filter(Boolean) : [value]));

test('Knowledge panels stack within narrow widths and retain desktop column configuration', async () => {
  for (const width of [320, 360, 768, 1200]) {
    const view = await workspace({ width });
    const tree = await ready(view);
    const views = nodes(tree).filter((node) => node.type === 'View');
    const panels = views.filter((node) => (Array.isArray(node.props.style) ? node.props.style : [node.props.style]).some((style) => [300, 560].includes(style?.flexBasis)));
    assert.equal(panels.length, 2);
    for (const panel of panels) {
      const style = styleFor(panel.props.style);
      assert.equal(style.minWidth, 0);
      assert.equal(style.maxWidth, '100%');
      if (width < 900) { assert.equal(style.width, '100%'); assert.equal(style.flexBasis, 'auto'); }
    }
    const columns = views.find((node) => styleFor(node.props.style).gap === 18);
    assert.equal(styleFor(columns.props.style).flexDirection, width < 900 ? 'column' : 'row');
    for (const node of nodes(tree).filter((node) => node.type === 'Input')) {
      assert.ok(node.props.accessibilityLabel);
      assert.equal(styleFor(node.props.style).minWidth, 0);
    }
    view.unmount();
  }
});

test('Knowledge workspace configures keyboard avoidance, scrolling and accessible controls', async () => {
  for (const [platform, behavior] of [['ios', 'padding'], ['android', 'height'], ['web', undefined]]) {
    const view = await workspace({ platform });
    const tree = await ready(view);
    assert.equal(tree.type, 'KeyboardAvoidingView');
    assert.equal(tree.props.behavior, behavior);
    const scroll = nodes(tree).find((node) => node.type === 'ScrollView');
    assert.equal(scroll.props.keyboardShouldPersistTaps, 'handled');
    const refresh = button(tree, 'Refresh Office and sources');
    assert.ok(styleFor(refresh.style).minHeight >= 44);
    assert.equal(typeof refresh.accessibilityState.busy, 'boolean');
    const row = nodes(tree).find((node) => node.props.accessibilityLabel === 'Open knowledge source: A');
    assert.equal(row.props.accessibilityRole, 'button');
    assert.equal(row.props.accessibilityState.disabled, false);
    view.unmount();
  }
});

test('Web Staff selection uses a labeled native select and preserves role-matched login and recovery', async () => {
  const view = await screen('src/app/staff-login.tsx', 'admin', { session: null });
  let tree = view.render();
  const selectFor = () => nodes(tree.props.preFormFields).find((node) => node.type === 'select');
  assert.equal(selectFor().props['aria-label'], 'Login as');
  assert.equal(selectFor().props['aria-labelledby'], 'staff-login-role-label');
  assert.deepEqual(nodes(selectFor()).filter((node) => node.type === 'option').map((node) => node.props.value), ['admin', 'knowledge_manager']);
  assert.equal(selectFor().props.value, 'admin');
  assert.equal(tree.props.onForgotPassword, undefined);
  tree.props.onEmailChange('staff@example.test'); tree.props.onPasswordChange('synthetic password');
  tree = view.render(); await tree.props.onSubmit();
  assert.equal(view.env.signIns.at(-1)[2].requiredRole, 'admin');
  tree = view.render(); selectFor().props.onChange({ currentTarget: { value: 'knowledge_manager' } });
  tree = view.render();
  assert.equal(selectFor().props.value, 'knowledge_manager');
  tree.props.onForgotPassword();
  assert.deepEqual(view.env.pushes.at(-1), { pathname: '/forgot-password', params: { accountType: 'knowledge_manager' } });
  tree.props.onPasswordChange('synthetic password'); tree = view.render(); await tree.props.onSubmit();
  assert.equal(view.env.signIns.at(-1)[2].requiredRole, 'knowledge_manager');
  tree = view.render(); selectFor().props.onChange({ currentTarget: { value: 'admin' } }); tree = view.render();
  assert.equal(tree.props.onForgotPassword, undefined);
  view.unmount();
});

test('Native Staff menu announces checked roles, updates immediately and preserves protected redirects', async () => {
  const view = await screen('src/app/staff-login.tsx', 'admin', { session: null, platform: 'ios' });
  let tree = view.render();
  assert.equal(button(tree.props.preFormFields, 'Login as').accessibilityValue.text, 'Admin');
  button(tree.props.preFormFields, 'Login as').onPress(); tree = view.render();
  const roles = nodes(tree.props.preFormFields).filter((node) => node.props.accessibilityRole === 'radio');
  assert.equal(roles.length, 2);
  assert.equal(roles[0].props.accessibilityState.checked, true);
  assert.equal(roles[1].props.accessibilityState.checked, false);
  assert.ok(styleFor(roles[1].props.style({ pressed: false })).minHeight >= 44);
  roles[1].props.onPress(); tree = view.render(); assert.equal(typeof tree.props.onForgotPassword, 'function');
  button(tree.props.preFormFields, 'Login as').onPress(); tree = view.render();
  button(tree.props.preFormFields, 'Admin').onPress(); tree = view.render();
  assert.equal(tree.props.onForgotPassword, undefined);
  view.unmount();
  for (const [role, mustChangePassword, path] of [['admin', false, '/admin-dashboard'], ['knowledge_manager', false, '/kb-manager-dashboard'], ['knowledge_manager', true, '/change-initial-password']]) {
    const signedIn = await screen('src/app/staff-login.tsx', role, { session: { demo: false, user: { role, mustChangePassword } } });
    const redirect = signedIn.render(); assert.equal(redirect.type, 'Redirect'); assert.equal(redirect.props.href, path); signedIn.unmount();
  }
});

test('Web focus rules include the native select and preserve visible keyboard outlines', async () => {
  const css = await readFile(new URL('src/global.css', root), 'utf8');
  assert.match(css, /input, textarea, select\s*\{\s*font-family/);
  assert.match(css, /select\):focus-visible\s*\{\s*outline: 3px solid/);
});

test('Shared recovery field preserves Student and Manager submission paths and generic confirmations', async () => {
  for (const role of ['student', 'knowledge_manager']) {
    const view = await screen('src/app/forgot-password.tsx', role, { session: null, params: role === 'student' ? {} : { accountType: role } });
    let tree = view.render();
    const field = nodes(tree).find((node) => node.type === 'FormField');
    assert.equal(tree.props.backHref, role === 'student' ? '/' : '/staff-login');
    assert.equal(field.props.label, 'Registered email');
    assert.equal(field.props.keyboardType, 'email-address');
    field.props.onChangeText('registered@example.test'); tree = view.render();
    await nodes(tree).find((node) => node.type === 'FormButton').props.onPress(); tree = view.render();
    assert.deepEqual(view.env.recoveryCalls, [{ role, email: 'registered@example.test' }]);
    assert.match(text(tree), /Generic assistance confirmation/);
    view.unmount();
  }
});

const syntheticOffice = { id: uuid, name: 'Synthetic Office', active: true, location: 'Synthetic building', contactInformation: { email: 'office@example.test', phone: 'Public contact', websiteUrl: 'https://example.test/office' } };
const officeView = (overrides) => screen('src/app/office-management.tsx', 'admin', overrides);
// Waits for the real existing 250ms directory debounce without live requests.
async function readyOffice(view) { view.render(); await new Promise((resolve) => setTimeout(resolve, 270)); return view.render(); }
function officeAction(tree, label) {
  const result = nodes(tree).find((node) => node.type === 'ActionButton' && (node.props.label === label || node.props.accessibilityLabel === label));
  assert.ok(result, 'Missing Office action: ' + label);
  return result.props;
}
function officeField(tree, label) {
  const result = nodes(tree).find((node) => node.type === 'FormField' && node.props.label === label);
  assert.ok(result, 'Missing Office field: ' + label);
  return result.props;
}

test('Office forms use shared labels and reject missing names or invalid nonempty websites before saving', async () => {
  const view = await officeView();
  let tree = await readyOffice(view);
  officeAction(tree, 'Create Office').onPress(); tree = view.render();
  assert.match(officeField(tree, 'Official Office name (required)').error, /official Office name/);
  officeField(tree, 'Official Office name (required)').onChangeText('Synthetic Office');
  for (const url of ['not a URL', 'javascript:alert(1)', 'https://user:password@example.test/']) {
    tree = view.render(); officeField(tree, 'Public website URL (optional)').onChangeText(url); tree = view.render();
    officeAction(tree, 'Create Office').onPress(); tree = view.render();
    assert.match(officeField(tree, 'Public website URL (optional)').error, /HTTP or HTTPS/);
  }
  assert.equal(view.env.officeCalls.filter((call) => call.type === 'save').length, 0);
  view.unmount();
});

test('Office creation permits blank websites and editing can clear an existing URL using the same UUID', async () => {
  const view = await officeView();
  let tree = await readyOffice(view);
  officeField(tree, 'Official Office name (required)').onChangeText('Synthetic Office'); tree = view.render();
  officeAction(tree, 'Create Office').onPress(); await settle(); tree = view.render();
  assert.equal(view.env.officeCalls.find((call) => call.type === 'save').input.contactInformation.websiteUrl, '');
  assert.match(text(tree), /Office saved successfully/);
  officeField(tree, 'Public website URL (optional)').onChangeText('https://example.test/office'); tree = view.render();
  officeAction(tree, 'Save changes').onPress(); await settle(); tree = view.render();
  assert.equal(view.env.officeCalls.filter((call) => call.type === 'save').at(-1).id, uuid);
  officeField(tree, 'Public website URL (optional)').onChangeText(''); tree = view.render();
  officeAction(tree, 'Save changes').onPress(); await settle();
  const last = view.env.officeCalls.filter((call) => call.type === 'save').at(-1);
  assert.equal(last.id, uuid); assert.equal(last.input.contactInformation.websiteUrl, '');
  view.unmount();
});

test('Office save loading state and synchronous guard prevent duplicate submissions', async () => {
  const pending = deferred();
  let calls = 0;
  const view = await officeView({ modules: { '../services/offices': { saveOffice: () => { calls++; return pending.promise; } } } });
  let tree = await readyOffice(view);
  officeField(tree, 'Official Office name (required)').onChangeText('Synthetic Office'); tree = view.render();
  const save = officeAction(tree, 'Create Office').onPress;
  save(); save(); tree = view.render();
  assert.equal(calls, 1); assert.equal(officeAction(tree, 'Saving Office…').loading, true);
  assert.equal(officeField(tree, 'Official Office name (required)').editable, false);
  pending.resolve(syntheticOffice); await settle(); tree = view.render();
  assert.equal(officeAction(tree, 'Save changes').disabled, false);
  view.unmount();
});

test('Office duplicate-name and storage failures show useful form feedback without retries', async () => {
  let calls = 0;
  let failure;
  const view = await officeView({ modules: { '../services/offices': { saveOffice: async () => { calls++; throw failure; } } } });
  let tree = await readyOffice(view);
  officeField(tree, 'Official Office name (required)').onChangeText('Synthetic Office'); tree = view.render();
  failure = new view.ApiError('An Office with this name already exists.', 409);
  officeAction(tree, 'Create Office').onPress(); await settle(); tree = view.render();
  assert.match(officeField(tree, 'Official Office name (required)').error, /already exists/);
  failure = new Error('Synthetic storage failure');
  officeAction(tree, 'Create Office').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Refresh and inspect the list before submitting again/); assert.equal(calls, 2);
  view.unmount();
});

test('Office status keeps inline confirmation, cancel, UUID request and immediate badge updates', async () => {
  const view = await officeView({ offices: [syntheticOffice] });
  let tree = await readyOffice(view);
  officeAction(tree, 'Deactivate Synthetic Office').onPress(); tree = view.render();
  assert.match(text(tree), /Manager accounts remain active/);
  assert.match(text(tree), /Reactivation will not restore assignments/);
  officeAction(tree, 'Cancel deactivation of Synthetic Office').onPress(); tree = view.render();
  assert.equal(view.env.officeCalls.some((call) => call.type === 'status'), false);
  officeAction(tree, 'Deactivate Synthetic Office').onPress(); tree = view.render();
  const confirm = officeAction(tree, 'Confirm deactivation of Synthetic Office').onPress;
  confirm(); confirm(); await settle(); tree = view.render();
  assert.deepEqual(view.env.officeCalls.filter((call) => call.type === 'status'), [{ type: 'status', id: uuid, active: false }]);
  assert.ok(nodes(tree).some((node) => node.type === 'StatusBadge' && node.props.label === 'Inactive'));
  officeAction(tree, 'Activate Synthetic Office').onPress(); await settle(); tree = view.render();
  assert.ok(nodes(tree).some((node) => node.type === 'StatusBadge' && node.props.label === 'Active'));
  view.unmount();
});

test('Office status errors stay near the target and do not claim successful changes', async () => {
  const pending = deferred();
  const view = await officeView({ offices: [syntheticOffice], modules: { '../services/offices': { updateOfficeStatus: () => pending.promise } } });
  let tree = await readyOffice(view);
  officeAction(tree, 'Deactivate Synthetic Office').onPress(); tree = view.render();
  officeAction(tree, 'Confirm deactivation of Synthetic Office').onPress(); tree = view.render();
  assert.equal(officeAction(tree, 'Confirm deactivation of Synthetic Office').loading, true);
  assert.equal(officeAction(tree, 'Cancel deactivation of Synthetic Office').disabled, true);
  pending.reject(new Error('Synthetic transaction unavailable')); await settle(); tree = view.render();
  assert.match(text(tree), /Refresh the directory to confirm its current status/);
  assert.doesNotMatch(text(tree), /Office deactivated\./);
  assert.ok(nodes(tree).some((node) => node.type === 'StatusBadge' && node.props.label === 'Active'));
  view.unmount();
});

test('Office directory preserves debounced search, contact text, empty/error/retry and non-Admin protection', async () => {
  let fails = true;
  const view = await officeView({ width: 320, offices: [syntheticOffice], modules: { '../services/offices': { listOffices: async (query) => { view.env.officeCalls.push({ type: 'list', query }); if (fails) throw new Error('Synthetic list failure'); return query ? [] : [syntheticOffice]; } } } });
  let tree = await readyOffice(view); assert.match(text(tree), /Synthetic list failure/);
  fails = false; officeAction(tree, 'Refresh directory').onPress(); tree = await readyOffice(view);
  assert.match(text(tree), /Email: office@example.test/); assert.match(text(tree), /Website: https:\/\/example.test\/office/);
  officeField(tree, 'Search Office names').onChangeText('missing'); tree = await readyOffice(view);
  assert.match(text(tree), /No Offices match your search/);
  assert.equal(view.env.officeCalls.at(-1).query, 'missing');
  officeAction(tree, 'Clear search').onPress(); tree = await readyOffice(view);
  assert.equal(view.env.officeCalls.at(-1).query, '');
  view.unmount();
  for (const role of ['student', 'knowledge_manager']) {
    const denied = await officeView({ session: { token: 'synthetic', demo: false, user: { role } } });
    assert.equal(denied.render(), null); assert.equal(denied.env.officeCalls.length, 0); denied.unmount();
  }
});

// Opens an authorized source and changes one field through its actual input callback.
async function editSource(view) {
  let tree = await ready(view);
  button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((node) => node.type === 'Input' && node.props.accessibilityLabel === 'Document title').props.onChangeText('Edited A');
  return view.render();
}

test('Unsaved source switches support Cancel and Discard without writing credentials or drafts', async () => {
  const view = await workspace();
  let tree = await editSource(view);
  assert.match(text(tree), /Unsaved changes/);
  assert.equal(button(tree, 'Publish Knowledge').disabled, true);
  button(tree, 'Open knowledge source: B').onPress(); tree = view.render();
  assert.match(text(tree), /Unsaved draft changes/);
  button(tree, 'Cancel switching').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Edited A');
  button(tree, 'Open knowledge source: B').onPress(); tree = view.render();
  button(tree, 'Discard and continue').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'B');
  assert.doesNotMatch(text(tree), /Unsaved changes/);
  view.unmount();
});

test('Save and continue uses the saved revision once before switching sources', async () => {
  const pending = deferred(); let calls = 0;
  const view = await workspace({ modules: { '../services/knowledge': { updateKnowledgeManagerSource: (id, input, revision) => { calls++; assert.equal(id, 'A'); assert.equal(revision, 1); assert.equal(input.title, 'Edited A'); return pending.promise; } } } });
  let tree = await editSource(view);
  button(tree, 'Open knowledge source: B').onPress(); tree = view.render();
  const save = button(tree, 'Save and continue').onPress;
  save(); save(); await settle(); tree = view.render();
  assert.equal(calls, 1); assert.equal(button(tree, 'Discard and continue').disabled, true);
  pending.resolve({ ...source('A'), title: 'Edited A', revision: 2 }); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'B');
  view.unmount();
});

test('Failed or invalid saves keep edits and do not continue to another source', async () => {
  const view = await workspace({ modules: { '../services/knowledge': { updateKnowledgeManagerSource: async () => { throw new Error('Synthetic save failure'); } } } });
  let tree = await editSource(view);
  button(tree, 'Open knowledge source: B').onPress(); tree = view.render();
  button(tree, 'Save and continue').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Synthetic save failure/); assert.match(text(tree), /Unsaved draft changes/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Edited A');
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText(''); tree = view.render();
  button(tree, 'Save and continue').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /at least 5 characters/); assert.match(text(tree), /Unsaved draft changes/);
  view.unmount();
});

test('Office reassignment or revision conflict blocks stale saves and explains recovery', async () => {
  let calls = 0;
  const view = await workspace({ modules: { '../services/knowledge': { updateKnowledgeManagerSource: async () => { calls++; return source('A'); } } } });
  let tree = await editSource(view);
  view.env.office = { id: 'office-b', name: 'Different Office' };
  button(tree, 'Save new version').onPress(); await settle(); tree = view.render();
  assert.equal(calls, 0); assert.match(text(tree), /Office assignment changed or ended/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, '');
  view.unmount();
  let conflict;
  const conflicted = await workspace({ modules: { '../services/knowledge': { updateKnowledgeManagerSource: async () => { throw conflict; } } } });
  conflict = new conflicted.ApiError('Revision conflict', 409);
  tree = await editSource(conflicted); button(tree, 'Save new version').onPress(); await settle(); tree = conflicted.render();
  assert.match(text(tree), /newer revision/); assert.equal(button(tree, 'Save new version').disabled, true);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Edited A');
  conflicted.unmount();
});

test('Dirty refresh/new draft/back actions warn; route removal is intercepted without blocking logout', async () => {
  let listener, dispatched = 0;
  const navigation = { addListener: (_, callback) => { listener = callback; return () => {}; }, dispatch: () => dispatched++ };
  const view = await workspace({ navigation }); let tree = await editSource(view);
  for (const label of ['Refresh Office and sources', 'New draft', 'Back to dashboard']) {
    button(tree, label).onPress(); tree = view.render(); assert.match(text(tree), /Unsaved draft changes/);
    button(tree, 'Cancel switching').onPress(); tree = view.render();
  }
  let blocked = 0; listener({ preventDefault: () => blocked++, data: { action: { type: 'BACK' } } }); tree = view.render();
  assert.equal(blocked, 1); button(tree, 'Discard and continue').onPress(); assert.equal(dispatched, 1);
  view.env.session = null; listener({ preventDefault: () => blocked++, data: {} }); assert.equal(blocked, 1);
  view.unmount();
});

test('Admin management links preserve real routes and selected Student remains visible under search', async () => {
  const admin = await screen('src/app/admin-dashboard.tsx', 'admin'); let tree = await ready(admin);
  for (const [label, route] of [['Student accounts', '/student-management'], ['KB Manager accounts', '/staff-management'], ['Password requests', '/password-requests'], ['University offices', '/office-management'], ['Office assignments', '/office-assignments']]) {
    button(tree, label).onPress(); assert.equal(admin.env.pushes.at(-1), route);
  }
  admin.unmount();
  const selected = await screen('src/app/student-management.tsx', 'admin', { params: { studentId: uuid } }); tree = await ready(selected);
  nodes(tree).find((node) => node.type === 'FormField' && node.props.label === 'Search Students in current list').props.onChangeText('does not match');
  tree = selected.render(); assert.match(text(tree), /Selected Student.*Synthetic Student/s); selected.unmount();
});

test('Assignment alternatives exclude the current Office, clear on Manager change and retain confirmations', async () => {
  const manager = { id: uuid, name: 'Manager One', email: 'manager@example.test', active: true };
  const view = await screen('src/app/office-assignments.tsx', 'admin', { managers: [manager, { ...manager, id: 'second-manager', name: 'Manager Two' }], offices: [{ id: 'a', name: 'Office A', active: true }, { id: 'b', name: 'Office B', active: true }], assignments: [{ id: 'assignment', userId: uuid, officeId: 'a', status: 'active', assignedAt: new Date(0).toISOString(), assignedBy: 'synthetic-admin' }] });
  let tree = await ready(view);
  nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Manager One')).props.onPress(); view.render(); await settle(); tree = view.render();
  assert.equal(nodes(tree).some((node) => node.type === 'Pressable' && text(node).trim() === 'Office A'), false);
  nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Office B')).props.onPress(); tree = view.render();
  assert.equal(button(tree, 'Reassign Office').disabled, false); button(tree, 'Reassign Office').onPress(); tree = view.render();
  assert.match(text(tree), /previous active assignment will end/); button(tree, 'Cancel').onPress();
  tree = view.render(); nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Manager Two')).props.onPress(); view.render(); await settle(); tree = view.render();
  assert.equal(button(tree, 'Assign Office').disabled, true);
  view.unmount();
});

test('assignment occupancy disables occupied Offices and synchronous confirmation prevents duplicate requests', async () => {
  let calls = 0; const pending = deferred();
  const view = await screen('src/app/office-assignments.tsx', 'admin', {
    managers: [{ id: uuid, name: 'Manager', active: true }],
    offices: [{ id: 'occupied', name: 'Occupied Office', active: true }, { id: 'free', name: 'Free Office', active: true }], occupiedOffices: ['occupied'],
    modules: { '../services/assignments': { assignOffice: async () => { calls++; return pending.promise; } } },
  });
  let tree = await ready(view);
  nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Manager ·')).props.onPress(); view.render(); await settle(); tree = view.render();
  const occupied = nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Occupied Office'));
  assert.equal(occupied.props.disabled, true);
  occupied.props.onPress(); tree = view.render(); assert.equal(button(tree, 'Assign Office').disabled, true);
  nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('Free Office')).props.onPress(); tree = view.render();
  button(tree, 'Assign Office').onPress(); tree = view.render();
  const confirm = button(tree, 'Confirm').onPress; confirm(); confirm(); assert.equal(calls, 1);
  pending.resolve({}); await settle(); view.unmount();
});

test('missing occupancy fails closed rather than showing Offices as vacant', async () => {
  const view = await screen('src/app/office-assignments.tsx', 'admin', { offices: [{ id: 'a', name: 'Office A', active: true }],
    modules: { '../services/assignments': { listOfficeOccupancy: async () => [] } },
  });
  const tree = await ready(view); assert.match(text(tree), /could not be loaded/);
  assert.equal(nodes(tree).some((node) => node.type === 'Pressable' && text(node).includes('Office A')), false); view.unmount();
});

test('inherited Office draft exposes editing, submission, versions and Trash without impersonating the creator', async () => {
  let saves = 0;
  const inherited = { ...source('A'), createdBy: 'previous-manager', version: 0, isActive: false };
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => inherited,
    updateKnowledgeManagerSource: async () => { saves++; return { ...inherited, revision: 2 }; },
    getKnowledgeManagerVersion: async () => ({ id: 'v', version: 1, metadata: { title: 'A' }, content: inherited.content, createdBy: 'previous-manager', verificationStatus: 'draft', restorable: true }),
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Original creator ID: previous-manager/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.editable, true);
  assert.equal(button(tree, 'Save new version').disabled, false);
  assert.equal(button(tree, 'Move to Trash').disabled, false);
  button(tree, 'Publish Knowledge').onPress(); tree = view.render(); assert.equal(button(tree, 'Confirm publication').disabled, false);
  button(tree, 'Cancel').onPress(); tree = view.render();
  button(tree, 'View version 1').onPress(); await settle(); tree = view.render(); assert.equal(button(tree, 'Restore as New Version').disabled, false);
  button(tree, 'Save new version').onPress(); await settle(); assert.equal(saves, 1); view.unmount();
});

test('Manager lifecycle confirmation stays inside the selected row and disables repeat actions while updating', async () => {
  const pending = deferred();
  const manager = { id: uuid, name: 'Synthetic Manager', email: 'manager@example.test', active: true };
  const view = await screen('src/app/staff-management.tsx', 'admin', { managers: [manager], modules: { '../services/staff': { updateKnowledgeManagerStatus: () => pending.promise } } });
  let tree = await ready(view);
  button(tree, 'Deactivate Synthetic Manager').onPress(); tree = view.render();
  const row = nodes(tree).find((node) => node.type === 'View' && node.props.children?.some?.((child) => child?.type === 'ActionButton' && child.props.accessibilityLabel === 'Deactivate Synthetic Manager'));
  assert.ok(row); assert.match(text(row), /Deactivate.*Synthetic Manager/s);
  button(tree, 'Confirm').onPress(); tree = view.render();
  assert.equal(button(tree, 'Confirm').loading, true); assert.equal(button(tree, 'Cancel').disabled, true);
  pending.resolve({ user: { ...manager, active: false } }); await settle(); tree = view.render();
  assert.ok(nodes(tree).some((node) => node.type === 'StatusBadge' && node.props.label === 'Inactive'));
  view.unmount();
});

test('Student resources, settings and logout retain the chat-focused navigation', async () => {
  const view = await screen('src/components/student-desk.tsx', 'student', { width: 1200 }); let tree = view.render();
  button(tree, 'Offices and Services').onPress();
  assert.deepEqual(view.env.pushes.at(-1), { pathname: '/information', params: { section: 'Offices' } });
  button(tree, 'My Concerns').onPress(); assert.equal(view.env.pushes.at(-1), '/ticket');
  button(tree, 'Settings').onPress(); tree = view.render(); assert.match(text(tree), /sign-in is restored only after/);
  button(tree, 'Logout').onPress(); assert.equal(view.env.session, null); assert.equal(view.env.pushes.at(-1), '/');
  view.unmount();
});

// Historical viewing leaves edits intact; confirmation saves or discards only through explicit actions.
test('version viewer preserves edits and restoration supports Cancel, failed restore, Save and confirmed restore', async () => {
  let calls = 0; let failRestore = true; let revision;
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerVersion: async () => ({ id: 'A-version', version: 1, metadata: { title: 'Historical' }, content: 'Historical saved content', verificationStatus: 'draft', restorable: true }),
    restoreKnowledgeManagerVersion: async (id, versionId, expected) => { calls++; revision = expected; if (failRestore) throw new Error('Storage unavailable'); return { ...source(id), title: 'Historical', revision: 3 }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.onChangeText('Local edits'); tree = view.render();
  button(tree, 'View version 1').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.value, 'Local edits');
  assert.match(text(tree), /Historical saved content/);
  assert.equal(nodes(tree).some((n) => n.type === 'Input' && n.props.value === 'Historical saved content'), false);
  button(tree, 'Restore as New Version').onPress(); tree = view.render();
  button(tree, 'Cancel restoration').onPress(); tree = view.render(); assert.equal(calls, 0);
  button(tree, 'Restore as New Version').onPress(); tree = view.render();
  button(tree, 'Discard edits and restore').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.value, 'Local edits');
  button(tree, 'Save edits first').onPress(); await settle(); tree = view.render();
  failRestore = false;
  const confirm = button(tree, 'Confirm restoration').onPress; confirm(); confirm(); await settle(); tree = view.render();
  assert.equal(calls, 2); assert.equal(revision, 2);
  assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.value, 'Historical');
  view.unmount();
});

// Runs Trash confirmation and unsaved-edit decisions through actual screen handlers.
test('Trash confirms, preserves edits on failure, prevents duplicate clicks and restores read-only drafts', async () => {
  let record = { ...source('A'), version: 0, isActive: false }; let calls = 0; let fail = true;
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSources: async () => record.deletedAt ? [] : [record],
    getKnowledgeManagerSource: async () => record,
    listKnowledgeTrash: async () => record.deletedAt ? [record] : [],
    getKnowledgeTrash: async () => record,
    changeKnowledgeTrash: async (id, revision, restore) => { calls++; if (fail) throw new Error('Synthetic failure'); record = { ...record, revision: revision + 1, deletedAt: restore ? null : '2026-12-02T00:00:00Z', deletedBy: restore ? null : 'manager' }; return record; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.onChangeText('Local edit'); tree = view.render();
  button(tree, 'Open Trash').onPress(); tree = view.render(); button(tree, 'Cancel switching').onPress(); tree = view.render();
  button(tree, 'Move to Trash').onPress(); tree = view.render(); button(tree, 'Cancel Trash action').onPress(); tree = view.render(); assert.equal(calls, 0);
  button(tree, 'Move to Trash').onPress(); tree = view.render(); button(tree, 'Discard edits and move to Trash').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.value, 'Local edit');
  fail = false; const confirm = button(tree, 'Discard edits and move to Trash').onPress; confirm(); confirm(); await settle(); tree = view.render(); assert.equal(calls, 2);
  button(tree, 'Open Trash').onPress(); await settle(); tree = view.render(); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.editable, false);
  assert.equal(button(tree, 'Save new version').disabled, true);
  button(tree, 'Restore from Trash').onPress(); tree = view.render(); button(tree, 'Confirm restore from Trash').onPress(); await settle(); tree = view.render();
  assert.equal(record.deletedAt, null); assert.match(text(tree), /No deleted drafts/); view.unmount();
});

test('Save before Trash stops after an invalid or failed save and uses the latest saved revision', async () => {
  let revision; let failed = true;
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => ({ ...source('A'), version: 0, isActive: false }),
    updateKnowledgeManagerSource: async () => { if (failed) throw new Error('Synthetic failed save'); return { ...source('A'), version: 0, isActive: false, revision: 2 }; },
    changeKnowledgeTrash: async (id, expectedRevision) => { revision = expectedRevision; return { ...source(id), deletedAt: 'test' }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.onChangeText(''); tree = view.render();
  button(tree, 'Move to Trash').onPress(); tree = view.render(); button(tree, 'Save before Trash').onPress(); await settle(); tree = view.render(); assert.equal(revision, undefined);
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.onChangeText('Edited'); tree = view.render(); button(tree, 'Save before Trash').onPress(); await settle(); tree = view.render();
  assert.equal(revision, undefined); assert.equal(nodes(tree).find((n) => n.props.accessibilityLabel === 'Document title').props.value, 'Edited');
  failed = false; button(tree, 'Save before Trash').onPress(); await settle(); tree = view.render();
  button(tree, 'Confirm move to Trash').onPress(); await settle(); assert.equal(revision, 2); view.unmount();
});

test('short draft saves but submission explains the separate twenty-character requirement', async () => {
  let saves = 0; let submissions = 0;
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => ({ ...source('A'), content: 'abcde' }),
    updateKnowledgeManagerSource: async (id, form) => { saves++; return { ...source(id), content: form.content, revision: 2 }; },
    changeKnowledgePublication: async () => { submissions++; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Publish Knowledge').onPress(); tree = view.render(); assert.match(text(tree), /at least 20 characters/); assert.equal(submissions, 0);
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Institutional content').props.onChangeText('abcd'); tree = view.render();
  button(tree, 'Save new version').onPress(); await settle(); tree = view.render(); assert.equal(saves, 0);
  nodes(tree).find((n) => n.props.accessibilityLabel === 'Institutional content').props.onChangeText('abcde'); tree = view.render();
  button(tree, 'Save new version').onPress(); await settle(); assert.equal(saves, 1); view.unmount();
});

test('pending-review publication and return-to-draft require explicit saved-version confirmation', async () => {
  const calls = [];
  const pending = { ...source('A'), draftStatus: 'pending_review' };
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => pending,
    changeKnowledgePublication: async (...args) => { calls.push(args); return { ...pending, draftStatus: 'draft', revision: 2 }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.editable, false);
  button(tree, 'Publish Knowledge').onPress(); tree = view.render(); assert.match(text(tree), /supporting reference is official/);
  assert.equal(calls.length, 0); button(tree, 'Cancel').onPress(); tree = view.render();
  button(tree, 'Return to draft').onPress(); tree = view.render(); button(tree, 'Confirm return to draft').onPress(); await settle(); tree = view.render();
  assert.deepEqual(calls[0], ['A', 'revise', 1, {}]);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.editable, true);
  view.unmount();
});

test('unpublication requires a reason and publication confirmation rejects dirty or duplicate operations', async () => {
  let calls = 0; const wait = deferred();
  const published = { ...source('A'), draftStatus: '', activeVersion: 'A-version', isActive: true, verificationStatus: 'verified', publication: { state: 'published', versionId: 'A-version', generation: 'g' } };
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => published,
    changeKnowledgePublication: async (id, action, revision, details) => { calls++; assert.equal(action, 'unpublish'); assert.equal(details.reason, 'Correct the guidance'); return wait.promise; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Unpublish Knowledge').onPress(); tree = view.render(); assert.equal(button(tree, 'Confirm unpublication').disabled, true);
  nodes(tree).find((node) => node.props.label === 'Unpublication reason (required)').props.onChangeText('Correct the guidance'); tree = view.render();
  const confirm = button(tree, 'Confirm unpublication').onPress; confirm(); confirm(); assert.equal(calls, 1);
  wait.resolve({ ...published, isActive: false, draftStatus: 'draft', publication: { ...published.publication, state: 'unpublished' } }); await settle(); tree = view.render();
  assert.match(text(tree), /New retrieval is blocked/);
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Unsaved private edit'); tree = view.render();
  assert.equal(button(tree, 'Publish Knowledge').disabled, true); view.unmount();
});

test('failed publication reports no success and preserves unsaved-navigation protection', async () => {
  const view = await workspace({ modules: { '../services/knowledge': { changeKnowledgePublication: async () => { throw new Error('Indexing unavailable'); } } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Publish Knowledge').onPress(); tree = view.render(); button(tree, 'Confirm publication').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Indexing unavailable/); assert.doesNotMatch(text(tree), /published and indexed/);
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Unsaved correction'); tree = view.render();
  button(tree, 'Open Trash').onPress(); tree = view.render(); assert.match(text(tree), /Unsaved draft changes/); view.unmount();
});

test('permanent removal requires categorical reason and irreversible confirmation, cancels safely and blocks duplicate clicks', async () => {
  const calls = []; const wait = deferred(); let records;
  const published = { ...source('A'), draftStatus: '', activeVersion: 'A-version', isActive: true, verificationStatus: 'verified', publication: { state: 'published', versionId: 'A-version', generation: 'g' } };
  records = [published];
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSources: async () => records,
    getKnowledgeManagerSource: async () => published,
    permanentlyDeleteKnowledgeSource: async (...args) => { calls.push(args); await wait.promise; records = []; return { sourceId: 'A', state: 'complete' }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Permanently Delete Knowledge').onPress(); tree = view.render();
  assert.match(text(tree), /cannot be undone through Trash or Version History/);
  assert.equal(button(tree, 'Confirm irreversible permanent deletion').disabled, true);
  button(tree, 'Cancel permanent deletion').onPress(); tree = view.render(); assert.equal(calls.length, 0);
  button(tree, 'Permanently Delete Knowledge').onPress(); tree = view.render();
  button(tree, 'invalid information').onPress(); tree = view.render();
  const confirm = button(tree, 'Confirm irreversible permanent deletion').onPress;
  confirm(); confirm(); assert.deepEqual(calls, [['A', 1, 'g', 'invalid_information']]);
  wait.resolve(); await settle(); tree = view.render();
  assert.match(text(tree), /Knowledge permanently removed/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, '');
  assert.equal(nodes(tree).some((node) => node.props.label === 'Permanently Delete Knowledge'), false);
  view.unmount();
});

test('removal blocks unsaved edits and failed cleanup requires refresh before an explicit content-free retry', async () => {
  let calls = 0; let fail = true;
  const published = { ...source('A'), activeVersion: 'A-version', isActive: true, verificationStatus: 'verified', publication: { state: 'published', versionId: 'A-version', generation: 'g' } };
  const stub = { ...source('A'), title: 'Permanent removal pending', content: '', supportingReferenceUrl: '', issuingOffice: '', draftStatus: '', draftVersion: null, revision: 2, permanentRemoval: { state: 'pending', reason: 'invalid_information', generation: 'g' } };
  let record = published;
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSources: async () => [record], getKnowledgeManagerSource: async () => record,
    listKnowledgeManagerSourceVersions: async () => [],
    permanentlyDeleteKnowledgeSource: async () => { calls++; if (fail) { record = stub; throw new Error('Retrieval was revoked; cleanup failed.'); } return { sourceId: 'A', state: 'complete' }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Unsaved private edit'); tree = view.render();
  assert.equal(button(tree, 'Permanently Delete Knowledge').disabled, true);
  button(tree, 'Permanently Delete Knowledge').onPress(); tree = view.render(); assert.equal(calls, 0);
  button(tree, 'Refresh Office and sources').onPress(); tree = view.render(); button(tree, 'Cancel switching').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Unsaved private edit');
  button(tree, 'Refresh Office and sources').onPress(); tree = view.render(); button(tree, 'Discard and continue').onPress(); await settle(); tree = view.render();
  button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Permanently Delete Knowledge').onPress(); tree = view.render(); button(tree, 'invalid information').onPress(); tree = view.render();
  button(tree, 'Confirm irreversible permanent deletion').onPress(); await settle(); tree = view.render();
  assert.equal(calls, 1); assert.match(text(tree), /cleanup failed/); assert.doesNotMatch(text(tree), /Knowledge permanently removed/);
  assert.equal(button(tree, 'Permanently Delete Knowledge').disabled, true);
  button(tree, 'Refresh Office and sources').onPress(); await settle(); tree = view.render();
  button(tree, 'Open knowledge source: Permanent removal pending').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Content and versions are hidden/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.editable, false);
  button(tree, 'Retry permanent cleanup').onPress(); tree = view.render();
  assert.equal(button(tree, 'Selected: invalid information').disabled, true);
  fail = false; button(tree, 'Confirm irreversible permanent deletion').onPress(); await settle(); assert.equal(calls, 2);
  view.unmount();
});

test('historical draft deletion confirms irreversibility, preserves unsaved edits and advances the saved revision once', async () => {
  const calls = []; const wait = deferred(); let deleted = false;
  const history = [{ id: 'older', version: 1, verificationStatus: 'archived_draft', deletable: true }, { id: 'A-version', version: 2, verificationStatus: 'draft', isDraft: true, deletable: false }];
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSourceVersions: async () => deleted ? history.slice(1) : history,
    deleteKnowledgeDraftVersion: async (...args) => { calls.push(args); await wait.promise; deleted = true; return { sourceId: 'A', versionId: 'older', revision: 2 }; },
    updateKnowledgeManagerSource: async (id, form, revision) => { calls.push(['save', revision, form.title]); return { ...source(id), title: form.title, revision: revision + 1 }; },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).some((node) => node.props.label === 'Delete version 2'), false);
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Unsaved title'); tree = view.render();
  assert.match(text(tree), /save a version before publishing/);
  assert.doesNotMatch(text(tree), /before submitting for review/);
  button(tree, 'Delete version 1').onPress(); tree = view.render(); assert.match(text(tree), /does not save or discard/);
  button(tree, 'Cancel draft deletion').onPress(); tree = view.render(); assert.equal(calls.length, 0);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Unsaved title');
  button(tree, 'Delete version 1').onPress(); tree = view.render();
  const confirm = button(tree, 'Confirm permanent version deletion').onPress; confirm(); confirm(); assert.deepEqual(calls, [['A', 'older', 1]]);
  wait.resolve(); await settle(); tree = view.render();
  assert.match(text(tree), /Remaining version numbers and local edits are unchanged/);
  assert.match(text(tree), /Unsaved changes/);
  assert.equal(nodes(tree).some((node) => node.props.label === 'View version 1'), false);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Unsaved title');
  button(tree, 'Save new version').onPress(); await settle(); assert.deepEqual(calls[1], ['save', 2, 'Unsaved title']);
  view.unmount();
});

test('failed or stale version deletion preserves local editor and version viewer without blind retry', async () => {
  let calls = 0;
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSourceVersions: async () => [{ id: 'older', version: 1, verificationStatus: 'archived_draft', deletable: true }],
    getKnowledgeManagerVersion: async () => ({ id: 'older', version: 1, verificationStatus: 'archived_draft', content: 'Saved historical content', metadata: {}, restorable: false }),
    deleteKnowledgeDraftVersion: async () => { calls++; throw new Error('Synthetic stale revision or transaction failure'); },
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'View version 1').onPress(); await settle(); tree = view.render();
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Unsaved after viewing'); tree = view.render();
  button(tree, 'Delete version 1').onPress(); tree = view.render(); button(tree, 'Confirm permanent version deletion').onPress(); await settle(); tree = view.render();
  assert.equal(calls, 1); assert.match(text(tree), /Synthetic stale revision/); assert.match(text(tree), /Saved historical content/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Unsaved after viewing');
  assert.equal(button(tree, 'Delete version 1').disabled, true);
  button(tree, 'Refresh Office and sources').onPress(); tree = view.render(); button(tree, 'Cancel switching').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Unsaved after viewing');
  assert.equal(calls, 1); view.unmount();
});

test('successful version deletion reports history-refresh failure accurately and keeps local edits', async () => {
  let reads = 0;
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeManagerSourceVersions: async () => { if (++reads > 1) throw new Error('Synthetic history unavailable'); return [{ id: 'older', version: 1, verificationStatus: 'archived_draft', deletable: true }]; },
    deleteKnowledgeDraftVersion: async () => ({ sourceId: 'A', versionId: 'older', revision: 2 }),
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.onChangeText('Local retained edit'); tree = view.render();
  button(tree, 'Delete version 1').onPress(); tree = view.render(); button(tree, 'Confirm permanent version deletion').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Version was deleted, but history could not refresh/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'Local retained edit');
  assert.equal(button(tree, 'Save new version').disabled, true); view.unmount();
});

test('Trash draft permanent deletion requires a category, keeps Restore and clears all local source content only on success', async () => {
  let calls = 0; let fail = true; let erased = false; const wait = deferred();
  const trash = { ...source('A'), version: 0, isActive: false, deletedAt: '2026-12-02T00:00:00Z', canPermanentlyDeleteDraft: true };
  const view = await workspace({ modules: { '../services/knowledge': {
    listKnowledgeTrash: async () => erased ? [] : [trash], getKnowledgeTrash: async () => trash,
    listKnowledgeManagerSourceVersions: async () => [{ id: 'older', version: 1, verificationStatus: 'draft', deletable: false }],
    permanentlyDeleteTrashDraft: async (id, revision, reason) => { calls++; assert.deepEqual([id, revision, reason], ['A', 1, 'unauthorized_information']); if (fail) throw new Error('Synthetic draft cleanup failure'); await wait.promise; erased = true; return { sourceId: 'A', state: 'complete' }; },
  } } });
  let tree = await ready(view); button(tree, 'Open Trash').onPress(); await settle(); tree = view.render(); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.equal(button(tree, 'Restore from Trash').disabled, false);
  assert.equal(nodes(tree).some((node) => node.props.label === 'Delete version 1'), false);
  button(tree, 'Permanently Delete Draft').onPress(); tree = view.render(); assert.match(text(tree), /every saved version/);
  assert.equal(button(tree, 'Confirm permanent draft deletion').disabled, true);
  button(tree, 'Cancel draft deletion').onPress(); tree = view.render(); assert.equal(calls, 0);
  button(tree, 'Permanently Delete Draft').onPress(); tree = view.render(); button(tree, 'unauthorized information').onPress(); tree = view.render();
  button(tree, 'Confirm permanent draft deletion').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Synthetic draft cleanup failure/); assert.doesNotMatch(text(tree), /Draft permanently deleted with/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, 'A');
  button(tree, 'Refresh Office and sources').onPress(); await settle(); tree = view.render(); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  fail = false; button(tree, 'Permanently Delete Draft').onPress(); tree = view.render(); button(tree, 'unauthorized information').onPress(); tree = view.render();
  const confirm = button(tree, 'Confirm permanent draft deletion').onPress; confirm(); confirm(); assert.equal(calls, 2);
  wait.resolve(); await settle(); tree = view.render(); assert.match(text(tree), /Draft permanently deleted with all saved versions/);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Document title').props.value, '');
  assert.equal(nodes(tree).some((node) => node.props.label === 'Permanently Delete Draft'), false);
  view.unmount();
});

test('draft deletion controls remain hidden without explicit backend eligibility', async () => {
  const view = await workspace();
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  assert.equal(nodes(tree).some((node) => /^Delete version/.test(node.props.label || '')), false);
  assert.equal(nodes(tree).some((node) => node.props.label === 'Permanently Delete Draft'), false);
  view.unmount();
});
