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
const concern = (id = uuid) => ({ id, subject: 'TEST ONLY private concern', category: 'Documents', officeId: 'office-a', officeName: 'Synthetic Office', studentName: 'Synthetic Student', status: 'saved', createdAt: '2026-12-09T10:00:00Z', updatedAt: '2026-12-09T10:00:00Z', revision: 0, closedAt: null, expiresAt: null, details: 'Synthetic private concern text.', events: [] });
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
  const universityExports = {};
  new Function('exports', ts.transpileModule(await readFile(new URL('src/services/university-information.ts', root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(universityExports);
  const announcementExports = {};
  new Function('exports', ts.transpileModule(await readFile(new URL('src/services/announcements.ts', root), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(announcementExports);
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const modules = {
    '../../assets/images/ustp-logo.jpg': 'synthetic-logo',
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { ActivityIndicator: 'Spinner', Image: 'Image', Modal: 'Modal', Switch: 'Switch', KeyboardAvoidingView: 'KeyboardAvoidingView', Platform: { OS: env.platform ?? 'web' }, Pressable: 'Pressable', ScrollView: 'ScrollView', TextInput: 'Input', View: 'View', StyleSheet: { create: (value) => value }, useWindowDimensions: () => ({ width: env.width ?? 1200 }) },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
    'expo-router': { Redirect: 'Redirect', router: { push: (value) => env.pushes.push(value), replace: (value) => env.pushes.push(value) }, useLocalSearchParams: () => env.params, useNavigation: () => env.navigation, useIsFocused: () => true },
    'expo-clipboard': { setStringAsync: async () => true },
    '../components/app-text': { AppText: 'Text' },
    '../components/login-layout': { LoginLayout: 'LoginLayout' },
    '../components/desk-form': { DeskForm: 'DeskForm', FormButton: 'FormButton', formStyles: {} },
    '../components/ui-controls': { FormField: 'FormField', ActionButton: 'ActionButton', StatusBadge: 'StatusBadge' },
    '../components/source-card': { SourceCard: 'SourceCard' },
    '../services/university-information': universityExports,
    '../components/university-information-board': { __esModule: true, default: 'UniversityInformationBoard' },
    '../components/announcement-board': { __esModule: true, default: 'AnnouncementBoard' },
    '../components/student-resource-layout': { __esModule: true, default: 'StudentResourceLayout' },
    '../components/admin-workspace-layout': { __esModule: true, default: 'AdminWorkspaceLayout' },
    '../components/kbm-workspace-layout': { __esModule: true, default: 'KbmWorkspaceLayout' },
    '../components/office-content-workspace': { __esModule: true, default: 'OfficeContentWorkspace' },
    '../components/staff-profile': { __esModule: true, default: 'StaffProfile' },
    '../components/concern-workspace': { __esModule: true, default: 'ConcernWorkspace' },
    '../components/concern-preview': { __esModule: true, default: 'ConcernPreview' },
    '../data/demo-knowledge': { demoKnowledge: [] },
    '../components/desk-icon': { DeskIcon: 'Icon' },
    '../components/dashboard-ui': { DashboardError: 'DashboardError', DashboardNavItem: 'DashboardNavItem', MetricCard: 'MetricCard' },
    './app-text': { AppText: 'Text' }, './desk-icon': { DeskIcon: 'Icon' },
    './student-resource-layout': { __esModule: true, default: 'StudentResourceLayout' },
    './ui-controls': { ActionButton: 'ActionButton', FormField: 'FormField', StatusBadge: 'StatusBadge' },
    './kbm-workspace-layout': { __esModule: true, default: 'KbmWorkspaceLayout' },
    './source-card': { SourceCard: 'SourceCard', SourceCheckCard: 'SourceCheckCard' },
    './chat-answer': { ChatAnswer: 'ChatAnswer' },
    '../constants/brand': brandExports,
    '../constants/typography': typographyExports,
    '../services/latest-request': gateExports,
    '../services/announcements': announcementExports,
    '../services/api': { ApiError },
    '../services/concerns': {
      concernCategories: ['Enrollment', 'Documents', 'Campus', 'Other'],
      concernStatusLabels: { saved: 'Saved by TRAIL', in_progress: 'In progress', closed: 'Closed in TRAIL' },
      concernRequestId: () => uuid,
      listConcernOffices: async () => [{ id: 'office-a', name: 'Synthetic Office' }],
      listConcerns: async () => ({ office: { id: 'office-a', name: 'Synthetic Office' }, items: [], nextCursor: null }),
      getConcern: async () => concern(),
      submitConcern: async () => ({ concern: concern(), duplicate: false, receipt: 'Saved by TRAIL. This does not confirm official university receipt.' }),
      updateConcern: async () => ({ ...concern(), status: 'in_progress', revision: 1 }),
    },
    '../services/document-import': { pickKnowledgeDocument: async () => null },
    '../services/auth': {
      useSession: () => env.session, getSession: () => env.session, validEmail: () => true, hasConfiguredApi: true, signOut: () => { env.session = null; },
      signIn: async (...args) => { env.signIns.push(args); },
      forgotPassword: async (email) => { env.recoveryCalls.push({ role: 'student', email }); return { message: 'Generic assistance confirmation.' }; },
      forgotManagerPassword: async (email) => { env.recoveryCalls.push({ role: 'knowledge_manager', email }); return { message: 'Generic assistance confirmation.' }; },
    },
    '../services/assignments': { listOfficeOccupancy: async (ids) => ids.map((officeId) => ({ officeId, occupied: env.occupiedOffices?.includes(officeId) || false })), getAssignedOffice: async () => env.office, listAssignments: async (id) => env.assignments.filter((item) => item.userId === id), assignOffice: async () => {}, endAssignment: async () => {} },
    '../services/staff': { listKnowledgeManagers: async () => env.managers },
    '../services/knowledge': {
      listKnowledge: async () => [],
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
    '../components/admin-activity-record': { __esModule: true, default: 'ActivityRecord' },
    '../services/activity-logs': { listAdminActivities: async () => ({ items: [], nextCursor: null }) },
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
  const render = () => { cursor = 0; const tree = exports.default(env.props); for (const effect of effects.splice(0)) effect(); return tree; };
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
const workspace = (overrides) => screen('src/components/office-content-workspace.tsx', 'knowledge_manager', overrides);
async function ready(view) { view.render(); await settle(); return view.render(); }

const documentFixture = { filename: 'Synthetic reference.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 400, content: 'TEST ONLY: synthetic extracted institutional content.' };
const documentUpload = { filename: documentFixture.filename, mimeType: documentFixture.mimeType, data: 'synthetic-only' };
const workspaceField = (tree, label) => nodes(tree).find((node) => node.type === 'FormField' && node.props.label === label).props;
const boardProps = (tree) => nodes(tree).find((node) => node.type === 'AnnouncementBoard').props;
const studentLayoutProps = (tree) => nodes(tree).find((node) => node.type === 'StudentResourceLayout').props;
const universityEntry = (id, category = 'University information') => ({ id, title: 'TEST ONLY ' + id, category,
  content: 'Synthetic public guidance.\n1. Read the official requirements.\n2. Contact the issuing Office.',
  issuingOffice: 'Synthetic Registrar', dataStatus: 'verified', verificationStatus: 'verified', isActive: true,
  metadata: { publicationMethod: 'office_manager_publication', publishedAt: '2026-12-07T16:00:00.000Z', publishedBy: 'synthetic-manager' } });
const informationCards = (tree) => nodes(tree).filter((node) => node.type === 'ActionButton' && node.props.accessibilityLabel?.startsWith('View information:'));

test('university cards search actual content, Office and category labels while excluding unrelated or ineligible entries', async () => {
  const entries = [universityEntry('Overview'), universityEntry('Policy', 'Policies'), universityEntry('Procedure', 'Procedures'), universityEntry('Checklist', 'Requirements'),
    universityEntry('Announcement', 'Announcements'), universityEntry('Office directory', 'Offices'),
    { ...universityEntry('Chatbot policy', 'Policies'), contentType: 'knowledge' },
    { ...universityEntry('Unknown type'), contentType: 'unexpected' },
    { ...universityEntry('Private'), verificationStatus: 'draft', dataStatus: 'unverified' }, { ...universityEntry('Inactive'), isActive: false }];
  const view = await screen('src/components/university-information-board.tsx', 'student', { props: { entries, loading: false, error: '', onRefresh() {} } });
  let tree = view.render(); assert.equal(informationCards(tree).length, 4);
  assert.doesNotMatch(text(tree), /TEST ONLY Announcement|TEST ONLY Private|TEST ONLY Inactive/);
  button(tree, 'Category: Policies').onPress(); tree = view.render(); assert.equal(informationCards(tree).length, 1); assert.match(text(tree), /TEST ONLY Policy/);
  button(tree, 'Category: All information').onPress(); tree = view.render();
  for (const query of ['official requirements', 'synthetic registrar', 'About USTP']) {
    workspaceField(tree, 'Search university information').onChangeText(query); tree = view.render();
    assert.equal(informationCards(tree).length, query === 'About USTP' ? 1 : 4);
  }
  workspaceField(tree, 'Search university information').onChangeText('unmatched'); tree = view.render();
  assert.match(text(tree), /No information matches your search/); button(tree, 'Clear search and filters').onPress(); tree = view.render();
  assert.equal(informationCards(tree).length, 4); view.unmount();
});

test('university details preserve full plain text and source identity, and close on refresh, filtering or a replacement response', async () => {
  const entry = universityEntry('Procedure', 'Procedures'); entry.content += '\n' + 'Synthetic long text. '.repeat(40);
  let refreshes = 0;
  const view = await screen('src/components/university-information-board.tsx', 'student', { width: 390, props: { entries: [entry], loading: false, error: '', onRefresh() { refreshes++; } } });
  let tree = view.render(); assert.ok(!text(tree).includes(entry.content));
  button(tree, 'View information: TEST ONLY Procedure').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
  assert.equal(nodes(tree).find((node) => node.type === 'SourceCard').props.source, entry);
  assert.ok(nodes(tree).some((node) => node.props.selectable && node.props.children === entry.content));
  assert.match(text(tree), /Published Dec 8, 2026/);
  button(tree, 'Close details').onPress(); tree = view.render(); assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  button(tree, 'View information: TEST ONLY Procedure').onPress(); view.render();
  view.env.props = { ...view.env.props, entries: [{ ...entry, content: 'A newer public response' }] }; tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false, 'old details cannot outlive the response they came from');
  button(tree, 'View information: TEST ONLY Procedure').onPress(); tree = view.render();
  button(tree, 'Category: Policies').onPress(); tree = view.render(); assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  button(tree, 'Category: All information').onPress(); tree = view.render();
  button(tree, 'View information: TEST ONLY Procedure').onPress(); tree = view.render();
  button(tree, 'Refresh information').onPress(); tree = view.render(); assert.equal(refreshes, 1);
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false); view.unmount();
});

test('university board distinguishes loading, failed, empty and explicitly unverified demo responses', async () => {
  let retries = 0;
  const view = await screen('src/components/university-information-board.tsx', 'student', { props: { entries: [], loading: true, error: '', onRefresh() { retries++; } } });
  let tree = view.render(); assert.ok(nodes(tree).some((node) => node.type === 'Spinner'));
  view.env.props = { ...view.env.props, loading: false, error: 'Synthetic information outage' }; tree = view.render();
  assert.match(text(tree), /Synthetic information outage/); button(tree, 'Try again').onPress(); assert.equal(retries, 1);
  view.env.props = { ...view.env.props, error: '' }; tree = view.render(); assert.match(text(tree), /No published university information available/);
  const entry = { ...universityEntry('Sample'), dataStatus: 'demo_unverified', verificationStatus: 'pending_verification', demo: true };
  view.env.props = { ...view.env.props, entries: [entry], demo: false }; tree = view.render(); assert.equal(informationCards(tree).length, 0);
  view.env.props = { ...view.env.props, demo: true }; tree = view.render(); assert.equal(informationCards(tree).length, 1);
  assert.match(text(tree), /Sample entries are unverified/); assert.equal(button(tree, 'Refresh information').disabled, true); view.unmount();
});

test('Student university page loads the existing eligible catalog and discards stale sessions and refresh responses', async () => {
  const pending = deferred(); const calls = []; let count = 0;
  const view = await screen('src/app/information.tsx', 'student', { modules: { '../services/knowledge': {
    listKnowledge: async (category, signal, contentType) => { calls.push([category, contentType]); return ++count === 1 ? pending.promise : [universityEntry('Current', 'Policies')]; },
  } } });
  let tree = view.render(); let board = nodes(tree).find((node) => node.type === 'UniversityInformationBoard').props;
  assert.equal(board.loading, true); board.onRefresh(); tree = await ready(view);
  pending.resolve([universityEntry('Stale')]); tree = await ready(view);
  board = nodes(tree).find((node) => node.type === 'UniversityInformationBoard').props;
  assert.deepEqual(board.entries.map((entry) => entry.id), ['Current']); assert.deepEqual(calls, [[undefined, 'university_information'], [undefined, 'university_information']]);
  view.env.session = { ...view.env.session, token: 'replacement-session' }; tree = view.render();
  assert.deepEqual(nodes(tree).find((node) => node.type === 'UniversityInformationBoard').props.entries, []); view.unmount();
});

test('KBM University Information route creates Office-bound categorized drafts through the existing knowledge API', async () => {
  const wrapper = await screen('src/app/kb-university-information.tsx', 'knowledge_manager');
  assert.equal(wrapper.render().props.initialView, 'university'); wrapper.unmount();
  const saved = [];
  const view = await workspace({ props: { initialView: 'university' }, sources: [source('Other'), { ...source('Policy'), category: 'Policies' }, { ...source('Announcement'), category: 'Announcements' }], modules: { '../services/knowledge': {
    createKnowledgeManagerSource: async (input) => { saved.push(input); return { ...source('Created'), ...input, draftStatus: 'draft' }; },
  } } });
  let tree = await ready(view); await settle(); tree = view.render();
  assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.equal(tree.props.section, 'university');
  assert.deepEqual(nodes(tree).filter((node) => node.props.accessibilityLabel?.startsWith('Open university entry:')).map((node) => node.props.accessibilityLabel), ['Open university entry: Policy']);
  assert.equal(workspaceField(tree, 'Issuing office').value, 'Synthetic Office'); assert.equal(workspaceField(tree, 'Issuing office').editable, false);
  workspaceField(tree, 'Document title').onChangeText('TEST ONLY university procedure'); tree = view.render();
  workspaceField(tree, 'Official supporting reference URL').onChangeText('https://www.ustp.edu.ph/'); tree = view.render();
  workspaceField(tree, 'Institutional content').onChangeText('Synthetic public procedure for isolated tests only.'); tree = view.render();
  button(tree, 'Information category: Procedures').onPress(); tree = view.render();
  button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.equal(saved.length, 1); assert.equal(saved[0].category, 'Procedures'); assert.equal(saved[0].issuingOffice, 'Synthetic Office');
  assert.equal(saved[0].contentType, 'university_information');
  assert.match(text(tree), /saved as a private draft/); assert.equal(saved[0].isActive, undefined);
  tree.props.onNavigate('/kb-announcements'); tree = view.render();
  assert.equal(view.env.pushes.at(-1), '/kb-announcements'); view.unmount();
});

test('KBM University Information preserves dirty navigation decisions and rejects a mismatched source detail', async () => {
  const view = await workspace({ props: { initialView: 'university' }, sources: [{ ...source('Policy'), category: 'Policies' }], modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => ({ ...source('Policy'), category: 'Announcements' }),
  } } });
  let tree = await ready(view); await settle(); tree = view.render();
  button(tree, 'Open university entry: Policy').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /outside University Information/); assert.equal(workspaceField(tree, 'Document title').value, '');
  workspaceField(tree, 'Document title').onChangeText('Unsaved university draft'); tree = view.render();
  tree.props.onNavigate('/knowledge-source-management'); tree = view.render();
  assert.match(text(tree), /Unsaved draft changes/); button(tree, 'Cancel switching').onPress(); tree = view.render();
  assert.equal(workspaceField(tree, 'Document title').value, 'Unsaved university draft'); assert.deepEqual(view.env.pushes, []);
  tree.props.onNavigate('/knowledge-source-management'); tree = view.render(); button(tree, 'Discard and continue').onPress();
  assert.deepEqual(view.env.pushes, ['/knowledge-source-management']); view.unmount();
});

test('KBM content menus remain distinct even when entries share a category, and new knowledge saves keep their destination', async () => {
  const sources = [{ ...source('Chatbot'), category: 'Policies', contentType: 'knowledge' },
    { ...source('Portal'), category: 'Policies', contentType: 'university_information' }];
  const saved = [];
  const view = await workspace({ sources, modules: { '../services/knowledge': {
    createKnowledgeManagerSource: async (input) => { saved.push(input); return { ...source('Created'), ...input }; },
  } } });
  let tree = await ready(view); await settle(); tree = view.render();
  assert.match(text(tree), /Chatbot/); assert.doesNotMatch(text(tree), /Portal/);
  workspaceField(tree, 'Document title').onChangeText('TEST ONLY chatbot policy'); tree = view.render();
  workspaceField(tree, 'Issuing office').onChangeText('Synthetic Office'); tree = view.render();
  workspaceField(tree, 'Official supporting reference URL').onChangeText('https://www.ustp.edu.ph/'); tree = view.render();
  workspaceField(tree, 'Institutional content').onChangeText('Synthetic scholarship policy for isolated testing.'); tree = view.render();
  workspaceField(tree, 'Category').onChangeText('Policies'); tree = view.render();
  button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.equal(saved.length, 1); assert.equal(saved[0].contentType, 'knowledge'); assert.equal(saved[0].category, 'Policies');
  assert.match(text(tree), /saved as a private draft/); view.unmount();
  const university = await workspace({ props: { initialView: 'university' }, sources });
  let portalTree = await ready(university); await settle(); portalTree = university.render();
  assert.match(text(portalTree), /Portal/); assert.doesNotMatch(text(portalTree), /Chatbot/); university.unmount();
});

test('restoring a historical destination clears the other editor and directs the KBM to the matching menu', async () => {
  const view = await workspace({ modules: { '../services/knowledge': {
    getKnowledgeManagerVersion: async () => ({ id: 'old', version: 1, metadata: { title: 'Historical portal entry', contentType: 'university_information' }, content: 'Synthetic historical content', verificationStatus: 'draft', restorable: true }),
    restoreKnowledgeManagerVersion: async () => ({ ...source('A'), category: 'Policies', contentType: 'university_information' }),
  } } });
  let tree = await ready(view); button(tree, 'Open knowledge source: A').onPress(); await settle(); tree = view.render();
  button(tree, 'View version 1').onPress(); await settle(); tree = view.render();
  button(tree, 'Restore as New Version').onPress(); tree = view.render();
  button(tree, 'Confirm restoration').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Open its University Information menu/);
  assert.equal(workspaceField(tree, 'Document title').value, '');
  assert.equal(nodes(tree).some((node) => node.props.accessibilityLabel === 'Open knowledge source: A'), false);
  view.unmount();
});

test('Admin activity viewer keeps its frame, truthful empty state and applies exact filters only on request', async () => {
  const calls = [];
  const view = await screen('src/app/admin-activity-logs.tsx', 'admin', { modules: {
    '../services/activity-logs': { listAdminActivities: async (filters, cursor) => { calls.push({ filters, cursor }); return { items: [], nextCursor: null }; } },
  } });
  let tree = await ready(view);
  assert.equal(tree.type, 'AdminWorkspaceLayout'); assert.equal(tree.props.activeRoute, '/admin-activity-logs');
  assert.match(text(tree), /No activity matches these filters/);
  assert.match(text(tree), /Earlier actions are not backfilled/);
  button(tree, 'Offices').onPress(); tree = view.render();
  workspaceField(tree, 'From date (YYYY-MM-DD)').onChangeText('2026-12-07'); tree = view.render();
  assert.equal(calls.length, 1, 'editing does not issue a query');
  button(tree, 'Apply filters').onPress(); tree = await ready(view);
  assert.equal(calls.at(-1).filters.category, 'offices'); assert.equal(calls.at(-1).filters.from, '2026-12-07');
  button(tree, 'Clear filters').onPress(); tree = await ready(view);
  assert.equal(calls.at(-1).filters.category, ''); assert.equal(calls.at(-1).filters.from, '');
  button(tree, 'Refresh activity').onPress(); await ready(view); assert.equal(calls.length, 4);
  view.unmount();
});

test('Admin activity viewer handles errors and retries without displaying fake events', async () => {
  let failed = true;
  const view = await screen('src/app/admin-activity-logs.tsx', 'admin', { modules: {
    '../services/activity-logs': { listAdminActivities: async () => { if (failed) throw new Error('Synthetic activity outage'); return { items: [], nextCursor: null }; } },
  } });
  let tree = await ready(view); assert.match(text(tree), /Synthetic activity outage/);
  assert.equal(nodes(tree).some((node) => node.type === 'ActivityRecord'), false);
  failed = false; button(tree, 'Try again').onPress(); tree = await ready(view);
  assert.doesNotMatch(text(tree), /Synthetic activity outage/); assert.match(text(tree), /No activity matches/);
  view.unmount();
});

test('Admin activity pagination prevents repeated requests and deduplicates rows', async () => {
  const pending = deferred(); let calls = 0;
  const item = { id: 'event-one' }; const next = { id: 'event-two' };
  const view = await screen('src/app/admin-activity-logs.tsx', 'admin', { modules: {
    '../services/activity-logs': { listAdminActivities: async (filters, cursor) => { calls++; return cursor ? pending.promise : { items: [item], nextCursor: 'synthetic-cursor' }; } },
  } });
  let tree = await ready(view);
  button(tree, 'Load more activity').onPress(); button(tree, 'Load more activity').onPress(); tree = view.render();
  assert.equal(calls, 2); assert.equal(button(tree, 'Load more activity').loading, true);
  pending.resolve({ items: [item, next], nextCursor: null }); tree = await ready(view);
  assert.deepEqual(nodes(tree).filter((node) => node.type === 'ActivityRecord').map((node) => node.props.item.id), ['event-one', 'event-two']);
  view.unmount();
});

test('Admin activity ignores a stale filter response and discards protected rows on session replacement or logout', async () => {
  const pending = deferred(); let calls = 0;
  const view = await screen('src/app/admin-activity-logs.tsx', 'admin', { modules: {
    '../services/activity-logs': { listAdminActivities: async () => { calls++; return calls === 1 ? pending.promise : { items: [{ id: 'current-event' }], nextCursor: null }; } },
  } });
  view.render(); await settle(); let tree = view.render(); button(tree, 'Apply filters').onPress(); tree = await ready(view);
  pending.resolve({ items: [{ id: 'stale-event' }], nextCursor: null }); tree = await ready(view);
  assert.deepEqual(nodes(tree).filter((node) => node.type === 'ActivityRecord').map((node) => node.props.item.id), ['current-event']);
  view.env.session = { ...view.env.session, token: 'replacement-session' }; tree = view.render();
  assert.equal(nodes(tree).some((node) => node.type === 'ActivityRecord'), false);
  view.env.session = null; assert.equal(view.render(), null); view.unmount();
});

test('activity page has no protected content or requests for Student, KBM or demo sessions', async () => {
  for (const role of ['student', 'knowledge_manager', 'admin']) {
    let calls = 0;
    const view = await screen('src/app/admin-activity-logs.tsx', role, { session: { token: 'synthetic', demo: role === 'admin', user: { role } }, modules: {
      '../services/activity-logs': { listAdminActivities: async () => { calls++; return { items: [], nextCursor: null }; } },
    } });
    assert.equal(await ready(view), null); assert.equal(calls, 0); view.unmount();
  }
});

test('activity record shows Manila time, safe reference details and an explicit unconfirmed-result caution', async () => {
  const item = { id: 'synthetic-event', occurredAt: '2026-12-07T16:00:00.000Z', actor: { id: 'synthetic-admin', name: 'Synthetic Administrator' }, action: 'student.status', target: { type: 'student', id: uuid, active: false }, outcome: 'unconfirmed' };
  const view = await screen('src/components/admin-activity-record.tsx', 'admin', { props: { item } });
  let tree = view.render(); assert.match(text(tree), /Dec 8, 2026/); assert.match(text(tree), /Unconfirmed/); assert.match(text(tree), /Inactive/);
  assert.doesNotMatch(text(tree), /Admin reference:/);
  button(tree, 'View details').onPress(); tree = view.render();
  assert.match(text(tree), /Admin reference: synthetic-admin/); assert.match(text(tree), /Inspect the affected record before repeating/);
  button(tree, 'Hide details').onPress(); tree = view.render(); assert.doesNotMatch(text(tree), /Admin reference:/); view.unmount();
});

test('announcement cards search message, Office and topic; issue-month choices distinguish years', async () => {
  const entries = [
    { id: 'one', title: 'TEST ONLY enrollment', content: 'Synthetic registration message.', office: 'Synthetic Registrar', announcementTopic: 'academic', dateIssued: '2026-12-07' },
    { id: 'two', title: 'TEST ONLY event', content: 'Synthetic workshop message.', office: 'Synthetic Events Office', announcementTopic: 'events', dateIssued: '2025-12-07' },
  ];
  const view = await screen('src/components/announcement-board.tsx', 'student', { props: { entries, loading: false, error: '', onRefresh() {} } });
  let tree = view.render();
  const search = (value) => { nodes(tree).find((node) => node.type === 'Input').props.onChangeText(value); tree = view.render(); };
  assert.match(text(tree), /2 announcements/);
  for (const term of ['registration', 'registrar', 'academic']) {
    search(term);
    assert.match(text(tree), /TEST ONLY enrollment/);
    assert.doesNotMatch(text(tree), /TEST ONLY event/);
  }
  search('');
  button(tree, 'Filter announcements by issue month').onPress(); tree = view.render();
  assert.ok(button(tree, 'December 2026'));
  assert.ok(button(tree, 'December 2025'));
  button(tree, 'December 2025').onPress(); tree = view.render();
  assert.match(text(tree), /TEST ONLY event/);
  assert.doesNotMatch(text(tree), /TEST ONLY enrollment/);
  search('unmatched synthetic query');
  assert.match(text(tree), /No announcements match these filters/);
  view.unmount();
});

test('announcement details show the full current record and disappear after refresh, filtering or removal', async () => {
  let refreshes = 0;
  const entry = { id: 'one', title: 'TEST ONLY notice', content: 'A complete synthetic announcement message.', announcementTopic: 'advisories', dateIssued: '2026-12-07', effectiveFrom: '2026-12-07', effectiveTo: '2026-12-09', issuingOffice: 'Synthetic Office', sourceUrl: 'https://example.test/reference' };
  const view = await screen('src/components/announcement-board.tsx', 'student', { width: 390, props: { entries: [entry], loading: false, error: '', onRefresh() { refreshes++; } } });
  let tree = view.render();
  button(tree, 'View details: TEST ONLY notice').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
  assert.equal(nodes(tree).find((node) => node.type === 'SourceCard').props.source, entry);
  assert.match(text(tree), /Effective 2026-12-07 through 2026-12-09/);
  button(tree, 'Close announcement details').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  button(tree, 'View details: TEST ONLY notice').onPress(); tree = view.render();
  nodes(tree).find((node) => node.type === 'Input').props.onChangeText('unmatched'); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  nodes(tree).find((node) => node.type === 'Input').props.onChangeText(''); tree = view.render();
  button(tree, 'View details: TEST ONLY notice').onPress(); tree = view.render();
  button(tree, 'Refresh announcements').onPress(); tree = view.render();
  assert.equal(refreshes, 1);
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  button(tree, 'View details: TEST ONLY notice').onPress(); view.render();
  view.env.props = { ...view.env.props, entries: [] }; tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  assert.equal(nodes(tree).some((node) => node.type === 'SourceCard'), false);
  assert.match(text(tree), /An empty list does not confirm/);
  view.env.props = { ...view.env.props, error: 'Synthetic load failure' }; tree = view.render();
  button(tree, 'Try again').onPress();
  assert.equal(refreshes, 2);
  view.env.props = { ...view.env.props, loading: true }; tree = view.render();
  assert.ok(nodes(tree).some((node) => node.type === 'Spinner'));
  view.unmount();
});

test('resource sidebar uses real chat, profile, settings and resource routes with a compact drawer', async () => {
  let started = 0;
  const view = await screen('src/components/student-resource-layout.tsx', 'student', { width: 390, props: { title: 'Official announcements', children: 'Synthetic page' }, modules: {
    '../services/conversations': { useConversations: () => ({ pendingId: null, start() { started++; } }) },
  } });
  let tree = view.render();
  button(tree, 'Open navigation').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
  for (const [label, panel] of [['View chat history', 'history'], ['Profile', 'profile'], ['Settings', 'settings'], ['Create new chat', 'assistant']]) {
    button(tree, label).onPress(); tree = view.render();
    assert.deepEqual(view.env.pushes.at(-1), { pathname: '/dashboard', params: { panel } });
  }
  assert.equal(started, 1);
  assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
  button(tree, 'University Information').onPress();
  assert.deepEqual(view.env.pushes.at(-1), { pathname: '/information', params: { section: 'University information' } });
  button(tree, 'My Concerns').onPress();
  assert.equal(view.env.pushes.at(-1), '/ticket');
  button(tree, 'Log out').onPress();
  assert.equal(view.env.session, null);
  assert.equal(view.env.pushes.at(-1), '/');
  view.unmount();
});

test('every Student information section keeps the same navigation frame and its own data', async (t) => {
  const calls = [];
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const sections = [
    ['University information', 'University information'], ['Offices', 'Offices'],
    ['Procedures & requirements', 'Procedures'], ['Academic calendar', 'Academic calendar'],
    ['Official announcements', 'Announcements'], ['About / Help', null],
  ];
  const view = await screen('src/app/information.tsx', 'student', { modules: { '../services/knowledge': {
    listKnowledge: async (category) => { calls.push(category); return [{ id: category, title: 'Synthetic ' + category, category, content: 'Synthetic published content.', dateIssued: today, effectiveFrom: today, effectiveTo: today }]; },
  } } });
  t.after(() => view.unmount());
  for (const [section, category] of sections) {
    view.env.params = { section };
    const tree = await ready(view);
    assert.equal(tree.type, 'StudentResourceLayout');
    assert.equal(studentLayoutProps(tree).activeSection, section);
    assert.equal(studentLayoutProps(tree).title, section);
    if (category === 'Announcements') assert.deepEqual(boardProps(tree).entries.map((entry) => entry.id), ['Announcements']);
    else if (category === 'University information') assert.ok(nodes(tree).some((node) => node.type === 'UniversityInformationBoard'));
    else if (category) assert.equal(nodes(tree).find((node) => node.type === 'SourceCard').props.source.category, category);
    else assert.match(text(tree), /What TRAIL can help with/);
    assert.doesNotMatch(text(tree), /Information desk/);
  }
  assert.deepEqual(calls, [undefined, 'Offices', 'Procedures', 'Academic calendar', 'Announcements']);
});

test('Student resource loading, failure and retry keep the shared sidebar frame', async (t) => {
  const pending = deferred(); let calls = 0;
  const view = await screen('src/app/information.tsx', 'student', { params: { section: 'Offices' }, modules: { '../services/knowledge': {
    listKnowledge: () => ++calls === 1 ? pending.promise : Promise.resolve([]),
  } } });
  t.after(() => view.unmount());
  let tree = view.render();
  assert.equal(tree.type, 'StudentResourceLayout');
  assert.ok(nodes(tree).some((node) => node.type === 'Spinner'));
  pending.reject(new Error('Synthetic information failure')); await settle(); tree = view.render();
  assert.equal(studentLayoutProps(tree).activeSection, 'Offices');
  assert.match(text(tree), /Synthetic information failure/);
  button(tree, 'Try again').onPress(); view.render(); await settle(); tree = view.render();
  assert.equal(tree.type, 'StudentResourceLayout');
  assert.match(text(tree), /No reviewed entries available/);
});

test('shared Student navigation highlights each resource and supports desktop collapse and mobile dismissal', async () => {
  const resources = [
    ['University Information', 'University information'], ['Offices and Services', 'Offices'],
    ['Procedures & Requirements', 'Procedures & requirements'], ['Academic Calendar', 'Academic calendar'],
    ['Official Announcements', 'Official announcements'], ['About / Help', 'About / Help'],
  ];
  for (const width of [1280, 390]) {
    const view = await screen('src/components/student-resource-layout.tsx', 'student', { width, props: { title: 'University information', activeSection: 'University information', children: 'Synthetic resource' } });
    let tree = view.render();
    for (const [label, section] of resources) {
      view.env.props = { ...view.env.props, title: section, activeSection: section }; tree = view.render();
      for (const [otherLabel] of resources) assert.equal(button(tree, otherLabel).accessibilityState.selected, otherLabel === label);
      const before = view.env.pushes.length;
      button(tree, label).onPress(); tree = view.render();
      assert.equal(view.env.pushes.length, before);
    }
    if (width < 900) {
      button(tree, 'Open navigation').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
      button(tree, 'University Information').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
      assert.deepEqual(view.env.pushes.at(-1), { pathname: '/information', params: { section: 'University information' } });
      button(tree, 'Open navigation').onPress(); tree = view.render();
      button(tree, 'Dismiss navigation').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
    } else {
      button(tree, 'Collapse sidebar').onPress(); tree = view.render();
      assert.ok(nodes(tree).some((node) => node.type === 'SafeAreaView' && Array.isArray(node.props.style) && node.props.style.some((style) => style?.width === 80)));
      assert.ok(button(tree, 'University Information'));
      button(tree, 'Expand sidebar').onPress(); tree = view.render();
      assert.ok(button(tree, 'Collapse sidebar'));
    }
    view.unmount();
  }
});

test('shared Student frame delegates local account/chat actions and blocks a new chat while an answer is pending', async () => {
  const panels = []; let delegated = 0; let started = 0;
  const history = { pendingId: null, start() { started++; } };
  const view = await screen('src/components/student-resource-layout.tsx', 'student', { props: { title: 'AI Assistant', activePanel: 'assistant', scroll: false, children: 'Synthetic chat', onPanelChange: (panel) => panels.push(panel), onNewChat: () => delegated++ }, modules: {
    '../services/conversations': { useConversations: () => history },
  } });
  let tree = view.render();
  assert.equal(button(tree, 'AI Assistant').accessibilityState.selected, true);
  for (const label of ['Profile', 'Settings', 'View chat history', 'AI Assistant']) button(tree, label).onPress();
  assert.deepEqual(panels, ['profile', 'settings', 'history', 'assistant']);
  assert.equal(view.env.pushes.length, 0);
  button(tree, 'Create new chat').onPress();
  assert.equal(delegated, 1); assert.equal(started, 0);
  history.pendingId = 'synthetic-pending'; tree = view.render();
  assert.equal(button(tree, 'Create new chat').disabled, true);
  button(tree, 'Create new chat').onPress();
  assert.equal(delegated, 1);
  assert.equal(nodes(tree).some((node) => node.type === 'ScrollView' && node.props.keyboardShouldPersistTaps === 'handled'), false);
  view.unmount();
});

test('My Concerns keeps the shared frame and truthful preview-only wording through preview and edit', async () => {
  const view = await screen('src/components/concern-preview.tsx', 'student');
  let tree = view.render();
  assert.equal(studentLayoutProps(tree).activeSection, 'My concerns');
  assert.equal(studentLayoutProps(tree).scroll, false);
  for (const [label, value] of [['Your name', 'Synthetic tester'], ['Email address', 'tester@example.test'], ['Concern details', 'Synthetic preview only.']]) {
    nodes(tree).find((node) => node.props.accessibilityLabel === label).props.onChangeText(value); tree = view.render();
  }
  button(tree, 'Preview concern →').onPress(); tree = view.render();
  assert.match(text(tree), /Review your concern/);
  assert.match(text(tree), /does not send, save, or create a support ticket/);
  assert.equal(studentLayoutProps(tree).title, 'My concerns');
  button(tree, 'Edit concern').onPress(); tree = view.render();
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Concern details').props.value, 'Synthetic preview only.');
  assert.equal(view.env.pushes.length, 0);
  view.unmount();
});

test('concern routes keep demos on preview and real accounts inside the matching shared workspace', async () => {
  const route = await screen('src/app/ticket.tsx', 'student');
  assert.equal(route.render().type, 'ConcernWorkspace');
  route.env.session.demo = true; assert.equal(route.render().type, 'ConcernPreview'); route.unmount();
  const manager = await screen('src/app/kb-concerns.tsx', 'knowledge_manager');
  assert.equal(manager.render().props.manager, true); manager.unmount();
  const view = await screen('src/components/concern-workspace.tsx', 'student');
  const tree = await ready(view);
  assert.equal(tree.type, 'StudentResourceLayout'); assert.match(text(tree), /not official university receipt/);
  assert.match(text(tree), /90 days/); assert.match(text(tree), /No concerns match/);
  assert.ok(button(tree, 'Submit private concern')); view.unmount();
});

test('private concern submission validates input, blocks repeat clicks and preserves its retry reference after an uncertain save', async () => {
  const wait = deferred(); const calls = []; let ids = 0;
  const view = await screen('src/components/concern-workspace.tsx', 'student', { modules: { '../services/concerns': {
    concernRequestId: () => 'retry-' + ++ids,
    submitConcern: async (input) => { calls.push(input); if (calls.length === 1) return wait.promise; return { concern: concern(), receipt: 'Saved by TRAIL. This does not confirm official university receipt.', duplicate: false }; },
  } } });
  let tree = await ready(view); button(tree, 'Submit private concern').onPress(); tree = view.render();
  assert.match(text(tree), /Choose an Office/); assert.equal(calls.length, 0);
  button(tree, 'Send to Office: Synthetic Office').onPress(); tree = view.render();
  workspaceField(tree, 'Subject').onChangeText('TEST ONLY certificate request'); tree = view.render();
  workspaceField(tree, 'Concern details').onChangeText('Synthetic private concern details.'); tree = view.render();
  const submit = button(tree, 'Submit private concern').onPress; submit(); submit(); assert.equal(calls.length, 1);
  wait.reject(new Error('Synthetic lost acknowledgement')); await settle(); tree = view.render();
  assert.match(text(tree), /Check your history/); assert.equal(workspaceField(tree, 'Concern details').value, 'Synthetic private concern details.');
  button(tree, 'Submit private concern').onPress(); await settle(); tree = view.render();
  assert.equal(calls.length, 2); assert.equal(ids, 1); assert.equal(calls[0].submissionKey, calls[1].submissionKey);
  assert.match(text(tree), /Saved by TRAIL/); assert.match(text(tree), /TRAIL reference/); assert.doesNotMatch(text(tree), /Prototype only/); view.unmount();
});

test('Office KBM updates require closure confirmation, preserve the common frame and show recorded replies and expiry', async () => {
  const calls = []; const wait = deferred();
  const view = await screen('src/components/concern-workspace.tsx', 'knowledge_manager', { props: { manager: true }, modules: { '../services/concerns': {
    listConcerns: async () => ({ office: { id: 'office-a', name: 'Synthetic Office' }, items: [concern()], nextCursor: null }),
    updateConcern: async (...args) => { calls.push(args); return wait.promise; },
  } } });
  let tree = await ready(view); assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.equal(tree.props.section, 'concerns');
  button(tree, 'View concern: TEST ONLY private concern').onPress(); await settle(); tree = view.render();
  workspaceField(tree, 'Reply or closing explanation').onChangeText('Synthetic closing explanation.'); tree = view.render();
  button(tree, 'Set status: Closed in TRAIL').onPress(); tree = view.render();
  button(tree, 'Save Office update').onPress(); tree = view.render(); assert.equal(calls.length, 0);
  assert.match(text(tree), /90 days after closing/);
  button(tree, 'Cancel closing').onPress(); tree = view.render();
  button(tree, 'Save Office update').onPress(); tree = view.render();
  const confirm = button(tree, 'Confirm close in TRAIL').onPress; confirm(); confirm(); assert.equal(calls.length, 1);
  assert.equal(calls[0][0], true); assert.equal(calls[0][2].status, 'closed'); assert.equal(calls[0][2].expectedRevision, 0);
  wait.resolve({ ...concern(), status: 'closed', revision: 1, expiresAt: '2027-03-09T10:00:00Z', events: [{ id: 'reply', actorRole: 'knowledge_manager', actorName: 'Synthetic KBM', at: '2026-12-09T10:00:00Z', body: 'Synthetic closing explanation.', status: 'closed' }] });
  await settle(); tree = view.render(); assert.match(text(tree), /Synthetic closing explanation/); assert.match(text(tree), /not a statement of official university resolution/);
  assert.equal(nodes(tree).some((node) => node.props.label === 'Save Office update'), false); view.unmount();
});

test('concern details and unsaved text cannot reappear after a replacement session or out-of-order selection', async () => {
  const stale = deferred(); let reads = 0;
  const view = await screen('src/components/concern-workspace.tsx', 'student', { modules: { '../services/concerns': {
    listConcerns: async () => ({ items: [concern('old'), { ...concern('current'), subject: 'TEST ONLY current concern' }], nextCursor: null }),
    getConcern: async () => ++reads === 1 ? stale.promise : { ...concern('current'), details: 'Current synthetic private content' },
  } } });
  let tree = await ready(view); button(tree, 'View concern: TEST ONLY private concern').onPress(); tree = view.render();
  button(tree, 'View concern: TEST ONLY current concern').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Current synthetic private content/);
  stale.resolve({ ...concern('old'), details: 'STALE PRIVATE CONTENT' }); await settle(); tree = view.render(); assert.doesNotMatch(text(tree), /STALE PRIVATE CONTENT/);
  workspaceField(tree, 'Your reply').onChangeText('Unsaved private reply'); tree = view.render();
  view.env.session = { ...view.env.session, token: 'replacement-token' }; tree = view.render();
  assert.doesNotMatch(text(tree), /Current synthetic private content|Unsaved private reply/); await settle(); tree = view.render();
  assert.equal(workspaceField(tree, 'Concern details').value, ''); view.unmount();
});

test('concern workspace keeps failures truthful, supports retry and preserves pending replies before KBM navigation', async () => {
  let fail = true;
  const view = await screen('src/components/concern-workspace.tsx', 'knowledge_manager', { props: { manager: true }, modules: { '../services/concerns': {
    listConcerns: async () => { if (fail) throw new Error('Synthetic concern service unavailable'); return { office: { id: 'office-a', name: 'Synthetic Office' }, items: [concern()], nextCursor: null }; },
  } } });
  let tree = await ready(view); assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.match(text(tree), /Synthetic concern service unavailable/);
  fail = false; button(tree, 'Refresh concerns').onPress(); tree = await ready(view);
  button(tree, 'View concern: TEST ONLY private concern').onPress(); await settle(); tree = view.render();
  workspaceField(tree, 'Reply or closing explanation').onChangeText('Unsaved private reply'); tree = view.render();
  tree.props.onNavigate('/kb-announcements'); tree = view.render(); assert.match(text(tree), /Keep your unsaved text/); assert.deepEqual(view.env.pushes, []);
  button(tree, 'Keep writing').onPress(); tree = view.render(); assert.equal(workspaceField(tree, 'Reply or closing explanation').value, 'Unsaved private reply');
  tree.props.onNavigate('/kb-announcements'); tree = view.render(); button(tree, 'Discard unsaved text and continue').onPress();
  assert.deepEqual(view.env.pushes, ['/kb-announcements']); view.unmount();
});

test('concern pagination cannot merge an old Office inbox into a newly assigned KBM Office', async () => {
  let calls = 0;
  const view = await screen('src/components/concern-workspace.tsx', 'knowledge_manager', { props: { manager: true }, modules: { '../services/concerns': {
    listConcerns: async () => ++calls === 1 ? { office: { id: 'office-a', name: 'Synthetic Office' }, items: [concern()], nextCursor: 'next' } : { office: { id: 'office-b', name: 'New Office' }, items: [{ ...concern('new'), subject: 'NEW OFFICE CONCERN', officeId: 'office-b', officeName: 'New Office' }], nextCursor: null },
  } } });
  let tree = await ready(view); button(tree, 'View concern: TEST ONLY private concern').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Synthetic private concern text/);
  button(tree, 'Load more concerns').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Office assignment changed/); assert.match(text(tree), /NEW OFFICE CONCERN/);
  assert.doesNotMatch(text(tree), /Synthetic private concern text|TEST ONLY private concern/); view.unmount();
});

test('a failed concern refresh retains the unsent reply and allows a safe detail retry without discarding text', async () => {
  let reads = 0;
  const view = await screen('src/components/concern-workspace.tsx', 'student', { modules: { '../services/concerns': {
    listConcerns: async () => ({ items: [concern()], nextCursor: null }),
    getConcern: async () => { if (++reads === 2) throw new Error('Synthetic interrupted refresh'); return concern(); },
  } } });
  let tree = await ready(view); button(tree, 'View concern: TEST ONLY private concern').onPress(); await settle(); tree = view.render();
  workspaceField(tree, 'Your reply').onChangeText('Keep this synthetic unsent reply'); tree = view.render();
  button(tree, 'Refresh this concern').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Synthetic interrupted refresh/);
  button(tree, 'Retry concern details').onPress(); await settle(); tree = view.render();
  assert.equal(workspaceField(tree, 'Your reply').value, 'Keep this synthetic unsent reply'); view.unmount();
});

test('Student desk accepts only known route panels and keeps ordinary panel navigation working', async () => {
  const view = await screen('src/components/student-desk.tsx', 'student', { params: { panel: 'history' } });
  let tree = view.render();
  assert.ok(nodes(tree).some((node) => node.props.accessibilityRole === 'header' && text(node) === 'Chat History'));
  studentLayoutProps(tree).onPanelChange('profile'); tree = view.render();
  assert.ok(nodes(tree).some((node) => node.props.accessibilityRole === 'header' && text(node) === 'Profile'));
  view.env.params = { panel: 'settings' }; tree = view.render();
  assert.ok(nodes(tree).some((node) => node.props.accessibilityRole === 'header' && text(node) === 'Settings'));
  view.env.params = { panel: 'untrusted-value' }; tree = view.render();
  assert.ok(nodes(tree).some((node) => node.props.accessibilityLabel === 'Ask TRAIL a question'));
  view.unmount();
});

test('new announcement derives its Office, previews without saving and saves complete dated metadata explicitly', async () => {
  const writes = [];
  const view = await workspace({ props: { initialView: 'announcements' }, sources: [], modules: { '../services/knowledge': {
    createKnowledgeManagerSource: async (input) => { writes.push(input); return { ...source('announcement'), ...input, announcementStatus: 'Draft' }; },
  } } });
  let tree = await ready(view);
  button(tree, 'New announcement').onPress(); tree = view.render();
  assert.equal(workspaceField(tree, 'Issuing office').value, 'Synthetic Office');
  assert.equal(workspaceField(tree, 'Issuing office').editable, false);
  assert.equal(nodes(tree).some((node) => node.props.label === 'Category'), false);
  const today = workspaceField(tree, 'Issue date').value;
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(nodes(tree).some((node) => node.props.label === 'Upload PDF or Word'), false);
  button(tree, 'Academic').onPress(); tree = view.render();
  for (const [label, value] of [['Announcement title', 'TEST ONLY notice'], ['Announcement message', 'TEST ONLY announcement message.'], ['Official supporting reference URL', 'https://www.ustp.edu.ph/'], ['Effective start', today], ['Effective end', today]]) {
    workspaceField(tree, label).onChangeText(value); tree = view.render();
  }
  button(tree, 'Preview announcement').onPress(); tree = view.render();
  assert.match(text(tree), /Announcement preview.*not a publication/);
  assert.match(text(tree), /TEST ONLY announcement message/);
  assert.equal(writes.length, 0);
  button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].category, 'Announcements');
  assert.equal(writes[0].announcementTopic, 'academic');
  assert.equal(writes[0].dateIssued, today);
  assert.equal(writes[0].effectiveTo, today);
  assert.equal(button(tree, 'Publish announcement').disabled, false);
  view.unmount();
});

test('announcement save rejects missing or impossible dates while preserving content and normal unsaved-change decisions', async () => {
  let writes = 0;
  const view = await workspace({ props: { initialView: 'announcements' }, modules: { '../services/knowledge': { createKnowledgeManagerSource: async () => { writes++; return source('created'); } } } });
  let tree = await ready(view);
  workspaceField(tree, 'Announcement title').onChangeText('Unsaved announcement draft'); tree = view.render();
  button(tree, 'New announcement').onPress(); tree = view.render();
  button(tree, 'Cancel switching').onPress(); tree = view.render();
  assert.equal(workspaceField(tree, 'Announcement title').value, 'Unsaved announcement draft');
  button(tree, 'New announcement').onPress(); tree = view.render();
  button(tree, 'Discard and continue').onPress(); tree = view.render();
  for (const [label, value] of [['Announcement title', 'TEST notice'], ['Announcement message', 'Retain this private announcement edit.'], ['Official supporting reference URL', 'https://www.ustp.edu.ph/']]) {
    workspaceField(tree, label).onChangeText(value); tree = view.render();
  }
  button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Enter issue, effective start and effective end dates/);
  workspaceField(tree, 'Effective start').onChangeText('2026-02-30'); tree = view.render();
  workspaceField(tree, 'Effective end').onChangeText('2026-12-31'); tree = view.render();
  button(tree, 'Save draft').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /actual calendar dates/);
  assert.equal(writes, 0);
  assert.equal(workspaceField(tree, 'Announcement message').value, 'Retain this private announcement edit.');
  view.unmount();
});

test('announcement withdrawal requires the existing reason and explicit confirmation without deleting history', async () => {
  const calls = [];
  const record = { ...source('A'), category: 'Announcements', dateIssued: '2026-12-07', effectiveFrom: '2026-12-07', effectiveTo: '2026-12-08',
    draftStatus: '', draftVersion: null, activeVersion: 'A-version', isActive: true, verificationStatus: 'verified', announcementStatus: 'Current',
    publication: { state: 'published', versionId: 'A-version', generation: 'g' } };
  const view = await workspace({ props: { initialView: 'announcements' }, sources: [record], modules: { '../services/knowledge': {
    getKnowledgeManagerSource: async () => record,
    changeKnowledgePublication: async (...args) => { calls.push(args); return { ...record, isActive: false, announcementStatus: 'Withdrawn', publication: { ...record.publication, state: 'unpublished' } }; },
  } } });
  let tree = await ready(view);
  button(tree, 'Open announcement: A').onPress(); await settle(); tree = view.render();
  button(tree, 'Withdraw announcement').onPress(); tree = view.render();
  assert.equal(button(tree, 'Confirm unpublication').disabled, true);
  workspaceField(tree, 'Unpublication reason (required)').onChangeText('TEST correction required'); tree = view.render();
  button(tree, 'Confirm unpublication').onPress(); await settle(); tree = view.render();
  assert.deepEqual(calls, [['A', 'unpublish', 1, { reason: 'TEST correction required' }]]);
  assert.match(text(tree), /Announcement withdrawn/);
  assert.match(text(tree), /Public announcement status: Withdrawn/);
  assert.ok(nodes(tree).some((node) => node.props.label === 'View version 1'));
  view.unmount();
});

test('student announcements show only current entries newest first and reject a previous session response', async (t) => {
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const current = (title, issued) => ({ id: title, title, category: 'Announcements', dateIssued: issued, effectiveFrom: today, effectiveTo: today, content: title + ' message' });
  const pending = deferred(), replacement = deferred(); let calls = 0;
  const view = await screen('src/app/information.tsx', 'student', { params: { section: 'Announcements' }, modules: { '../services/knowledge': {
    listKnowledge: () => ++calls === 1 ? Promise.resolve([current('Older notice', '2020-01-01'), current('Current notice', today), { ...current('Expired notice', '2020-01-01'), effectiveTo: '2020-01-02' }, { ...current('Scheduled notice', today), effectiveFrom: '2099-01-01', effectiveTo: '2099-01-02' }]) : calls === 2 ? pending.promise : replacement.promise,
  } } });
  t.after(() => view.unmount());
  let tree = await ready(view);
  assert.deepEqual(boardProps(tree).entries.map((entry) => entry.title), ['Current notice', 'Older notice']);
  boardProps(tree).onRefresh(); tree = view.render();
  view.env.session = { ...view.env.session, token: 'new-student-session' }; view.render();
  pending.resolve([current('Previous session notice', today)]); await settle(); tree = view.render();
  assert.deepEqual(boardProps(tree).entries, []);
  replacement.resolve([current('Replacement session notice', today)]); await settle(); tree = view.render();
  assert.deepEqual(boardProps(tree).entries.map((entry) => entry.title), ['Replacement session notice']);
});

test('student announcement errors permit retry and an empty list does not claim no university updates exist', async (t) => {
  let fail = true;
  const view = await screen('src/app/information.tsx', 'student', { params: { section: 'Announcements' }, modules: { '../services/knowledge': {
    listKnowledge: async () => { if (fail) throw new Error('Synthetic service error'); return []; },
  } } });
  t.after(() => view.unmount());
  let tree = await ready(view);
  assert.match(boardProps(tree).error, /Synthetic service error/);
  fail = false;
  boardProps(tree).onRefresh(); tree = view.render(); await settle(); tree = view.render();
  assert.deepEqual(boardProps(tree).entries, []);
  assert.equal(boardProps(tree).error, '');
  view.unmount();
});

test('document import previews first, preserves metadata and requires explicit use and save', async () => {
  const writes = [];
  const view = await workspace({ sources: [], modules: {
    '../services/document-import': { pickKnowledgeDocument: async () => documentUpload },
    '../services/knowledge': {
      previewKnowledgeManagerDocument: async () => ({ document: documentFixture, officeId: 'office-a' }),
      createKnowledgeManagerSource: async (input) => { writes.push(input); return { ...source('created'), ...input }; },
    },
  } });
  let tree = await ready(view);
  for (const [label, value] of [['Document title', 'Existing title'], ['Issuing office', 'Official Office'], ['Official supporting reference URL', 'https://www.ustp.edu.ph/'], ['Institutional content', 'Original local text.']]) {
    workspaceField(tree, label).onChangeText(value); tree = view.render();
  }
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /TEST ONLY: synthetic extracted/);
  assert.equal(workspaceField(tree, 'Institutional content').value, 'Original local text.');
  assert.equal(writes.length, 0);
  button(tree, 'Use extracted text').onPress(); tree = view.render();
  assert.equal(workspaceField(tree, 'Institutional content').value, documentFixture.content);
  assert.equal(workspaceField(tree, 'Document title').value, 'Existing title');
  assert.equal(workspaceField(tree, 'Official supporting reference URL').value, 'https://www.ustp.edu.ph/');
  assert.equal(writes.length, 0);
  button(tree, 'Save draft').onPress(); await settle(); view.render();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].content, documentFixture.content);
  assert.equal(writes[0].sourceType, 'office_verified_information');
  assert.equal('data' in writes[0], false);
  view.unmount();
});

test('picker cancellation, parse failure and discarded preview retain unsaved text', async () => {
  for (const mode of ['cancel', 'error', 'discard']) {
    const view = await workspace({ sources: [], modules: {
      '../services/document-import': { pickKnowledgeDocument: async () => mode === 'cancel' ? null : documentUpload },
      '../services/knowledge': { previewKnowledgeManagerDocument: async () => {
        if (mode === 'error') throw new Error('Synthetic unreadable document.');
        return { document: documentFixture, officeId: 'office-a' };
      } },
    } });
    let tree = await ready(view);
    workspaceField(tree, 'Institutional content').onChangeText('Retain my private edit.'); tree = view.render();
    button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
    if (mode === 'discard') { button(tree, 'Discard document preview').onPress(); tree = view.render(); }
    if (mode === 'error') assert.match(text(tree), /Synthetic unreadable document/);
    assert.equal(workspaceField(tree, 'Institutional content').value, 'Retain my private edit.');
    assert.equal(button(tree, 'Upload PDF or Word').disabled, false);
    assert.equal(nodes(tree).some((node) => node.props.label === 'Use extracted text'), false);
    view.unmount();
  }
});

test('document import errors appear directly below the upload button and clear on retry or a new draft', async () => {
  let fail = true;
  const view = await workspace({ sources: [], modules: {
    '../services/document-import': { pickKnowledgeDocument: async () => documentUpload },
    '../services/knowledge': { previewKnowledgeManagerDocument: async () => {
      if (fail) throw new Error('Synthetic unreadable document.');
      return { document: documentFixture, officeId: 'office-a' };
    } },
  } });
  const alerts = (tree) => nodes(tree).filter((node) => node.props.accessibilityRole === 'alert' && /Synthetic unreadable document/.test(text(node)));
  let tree = await ready(view);
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  assert.equal(alerts(tree).length, 1);
  // The message must follow the button and come before the form fields, not sit at the top of the page.
  const order = nodes(tree);
  const uploadIndex = order.findIndex((node) => node.props.label === 'Upload PDF or Word');
  const alertIndex = order.indexOf(alerts(tree)[0]);
  const titleIndex = order.findIndex((node) => node.props.accessibilityLabel === 'Document title');
  assert.ok(uploadIndex < alertIndex && alertIndex < titleIndex);

  button(tree, 'New draft').onPress(); await settle(); tree = view.render();
  assert.equal(alerts(tree).length, 0);
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  assert.equal(alerts(tree).length, 1);
  fail = false;
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  assert.equal(alerts(tree).length, 0);
  assert.ok(button(tree, 'Use extracted text'));
  view.unmount();
});

test('cancelling a pending import releases the editor and late results cannot replace a newer preview', async () => {
  const pending = deferred(); let calls = 0;
  const view = await workspace({ modules: {
    '../services/document-import': { pickKnowledgeDocument: async () => documentUpload },
    '../services/knowledge': { previewKnowledgeManagerDocument: () => ++calls === 1 ? pending.promise : Promise.resolve({ document: documentFixture, officeId: 'office-a' }) },
  } });
  let tree = await ready(view);
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  assert.equal(button(tree, 'Working…').disabled, true);
  button(tree, 'Cancel document import').onPress(); tree = view.render();
  assert.equal(button(tree, 'Upload PDF or Word').disabled, false);
  button(tree, 'Upload PDF or Word').onPress(); await settle(); tree = view.render();
  pending.resolve({ document: { ...documentFixture, content: 'Obsolete document content must never be shown.' }, officeId: 'office-a' });
  await settle(); tree = view.render();
  assert.doesNotMatch(text(tree), /Obsolete document content/);
  assert.match(text(tree), /TEST ONLY: synthetic extracted/);
  view.unmount();
});

test('Office mismatch and session replacement discard pending document previews', async () => {
  for (const mode of ['office', 'session', 'unmount']) {
    const pending = deferred();
    const view = await workspace({ modules: {
      '../services/document-import': { pickKnowledgeDocument: async () => documentUpload },
      '../services/knowledge': { previewKnowledgeManagerDocument: () => pending.promise },
    } });
    let tree = await ready(view);
    button(tree, 'Upload PDF or Word').onPress(); await settle();
    if (mode === 'session') { view.env.session = { ...view.env.session, token: 'replacement' }; view.render(); }
    if (mode === 'unmount') view.unmount();
    pending.resolve({ document: documentFixture, officeId: mode === 'office' ? 'office-b' : 'office-a' });
    await settle(); tree = view.render();
    assert.equal(nodes(tree).some((node) => node.props.label === 'Use extracted text'), false);
    if (mode === 'office') assert.match(text(tree), /Office access changed/);
    view.unmount();
  }
});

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

test('Student chat numbers source cards to match cited answers and leaves uncited replies unnumbered', async () => {
  const sources = [{ title: 'Synthetic A' }, { title: 'Synthetic B' }];
  const active = { title: 'Synthetic chat', messages: [
    { id: 'cited', sender: 'ai', text: 'Form [1]. Pay [2].', sources }, { id: 'policy', sender: 'ai', text: 'Outside the project scope.', sources: [{ title: 'Synthetic policy' }] },
  ] };
  const view = await screen('src/components/student-desk.tsx', 'student', { modules: {
    '../services/conversations': { useConversations: () => ({ active, activeId: 'conversation', conversations: [], pendingId: null }) },
  } });
  const cards = nodes(view.render()).filter((node) => node.type === 'SourceCard').map((node) => [node.props.source.title, node.props.citation]);
  assert.deepEqual(cards, [['Synthetic A', 1], ['Synthetic B', 2], ['Synthetic policy', undefined]]);
  view.unmount();
});

test('Student chat formats only successful AI answers and keeps student messages and errors plain', async () => {
  const active = { title: 'Synthetic chat', messages: [
    { id: 'question', sender: 'user', text: '**my question**' }, { id: 'answer', sender: 'ai', text: '- Form [1]', sources: [] }, { id: 'failed', sender: 'ai', text: '- Connection failed', error: true },
  ] };
  const view = await screen('src/components/student-desk.tsx', 'student', { modules: {
    '../services/conversations': { useConversations: () => ({ active, activeId: 'conversation', conversations: [], pendingId: null }) },
  } });
  const rendered = nodes(view.render());
  assert.deepEqual(rendered.filter((node) => node.type === 'ChatAnswer').map((node) => node.props.text), ['- Form [1]']);
  const plain = rendered.filter((node) => node.type === 'Text').map((node) => node.props.children);
  assert.ok(plain.includes('**my question**')); assert.ok(plain.includes('- Connection failed'));
  view.unmount();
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

test('saved history lists metadata, opens through an authenticated read and requires confirmation before deletion', async () => {
  const calls = [];
  const history = { pendingId: null, loading: false, conversations: [{ id: 'saved-chat-one', title: 'Synthetic saved conversation', messageCount: 2, messages: [], revision: 1, updatedAt: '2026-12-07T00:00:00.000Z' }], nextCursor: 'next-page',
    select: (...args) => calls.push(['select', ...args]), remove: (id) => calls.push(['remove', id]), refresh: () => calls.push(['refresh']), loadMore: () => calls.push(['more']) };
  const view = await screen('src/components/student-desk.tsx', 'student', { params: { panel: 'history' }, modules: { '../services/conversations': { useConversations: () => history } } });
  let tree = view.render(); assert.match(text(tree), /2 messages/); assert.doesNotMatch(text(tree), /Your conversations start here/);
  button(tree, 'Refresh history').onPress(); button(tree, 'Load older chats').onPress();
  button(tree, 'Delete chat: Synthetic saved conversation').onPress(); tree = view.render();
  assert.equal(calls.some((call) => call[0] === 'remove'), false); button(tree, 'Cancel').onPress(); tree = view.render();
  button(tree, 'Delete chat: Synthetic saved conversation').onPress(); tree = view.render(); button(tree, 'Confirm delete').onPress();
  assert.deepEqual(calls.at(-1), ['remove', 'saved-chat-one']);
  tree = view.render(); nodes(tree).find((node) => node.type === 'Pressable' && text(node).includes('2 messages')).props.onPress();
  assert.deepEqual(calls.at(-1), ['select', 'saved-chat-one', true]); assert.equal(studentLayoutProps(view.render()).activePanel, 'assistant'); view.unmount();
});

test('saved transcript loading and uncertainty block sending and expose a read-only recovery action', async () => {
  const reopened = [];
  const history = { activeId: 'saved-chat-one', active: null, pendingId: null, conversations: [], detailLoadingId: 'saved-chat-one', detailError: '', select: (...args) => reopened.push(args) };
  const view = await screen('src/components/student-desk.tsx', 'student', { params: { question: 'Synthetic unsent question' }, modules: { '../services/conversations': { useConversations: () => history } } });
  let tree = view.render(); assert.match(text(tree), /Loading saved conversation/); assert.equal(button(tree, 'Send question').disabled, true);
  history.detailLoadingId = null; history.detailError = 'Saving this exchange was not confirmed.'; tree = view.render();
  assert.equal(button(tree, 'Send question').disabled, true); button(tree, 'Reopen saved chat').onPress();
  assert.deepEqual(reopened, [['saved-chat-one', true]]); view.unmount();
});

test('Student chat accepts the saved canonical exchange once and marks failures unconfirmed', async () => {
  for (const failure of [false, true]) {
    const appended = [], accepted = [], requests = []; let uncertain = 0;
    const canonical = { id: 'saved-chat-one', revision: 3, messages: [{ sender: 'user', text: 'Synthetic question' }, { sender: 'ai', text: 'Synthetic answer' }] };
    const history = { activeId: 'saved-chat-one', active: { revision: 2, messages: [] }, conversations: [], pendingId: null, begin: () => true,
      append: (_id, message) => appended.push(message), accept: (item) => accepted.push(item), uncertain: () => { uncertain++; }, finish() {} };
    const view = await screen('src/components/student-desk.tsx', 'student', { params: { question: 'Synthetic question' }, modules: {
      '../services/conversations': { useConversations: () => history },
      '../services/chat': { askTrail: async (...args) => { requests.push(args); if (failure) throw new Error('Synthetic unavailable'); return { answer: 'Synthetic answer', conversation: canonical }; } },
    } });
    await button(view.render(), 'Send question').onPress();
    assert.deepEqual(requests[0][2], { conversationId: 'saved-chat-one', expectedRevision: 2 });
    if (failure) { assert.equal(uncertain, 1); assert.equal(accepted.length, 0); }
    else { assert.deepEqual(accepted, [canonical]); assert.equal(appended.length, 1); }
    view.unmount();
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
    assert.equal(tree.type, 'KbmWorkspaceLayout');
    assert.equal(tree.props.scroll, false);
    const keyboard = nodes(tree).find((node) => node.type === 'KeyboardAvoidingView');
    assert.equal(keyboard.props.behavior, behavior);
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
  const admin = await screen('src/components/admin-workspace-layout.tsx', 'admin', { props: { name: 'Synthetic Administrator', onLogout() {} } }); let tree = await ready(admin);
  for (const [label, route] of [['Student accounts', '/student-management'], ['KB Manager accounts', '/staff-management'], ['Password requests', '/password-requests'], ['University offices', '/office-management'], ['Office assignments', '/office-assignments']]) {
    button(tree, label).onPress(); assert.equal(admin.env.pushes.at(-1), route);
  }
  admin.unmount();
  const selected = await screen('src/app/student-management.tsx', 'admin', { params: { studentId: uuid } }); tree = await ready(selected);
  nodes(tree).find((node) => node.type === 'FormField' && node.props.label === 'Search Students in current list').props.onChangeText('does not match');
  tree = selected.render(); assert.match(text(tree), /Selected Student.*Synthetic Student/s); selected.unmount();
});

test('KBM Student/Admin-style menu keeps sections selected, replaces routes and marks unfinished sections Planned', async () => {
  const destinations = [['dashboard', 'Dashboard', '/kb-manager-dashboard'], ['knowledge', 'Knowledge Base', '/knowledge-source-management'], ['university', 'University Information', '/kb-university-information'], ['announcements', 'Announcements', '/kb-announcements'], ['concerns', 'Student Concerns', '/kb-concerns'], ['profile', 'My Profile', { pathname: '/kb-manager-dashboard', params: { panel: 'profile' } }]];
  for (const width of [1280, 390]) {
    for (const [section, selected] of destinations) {
      const view = await screen('src/components/kbm-workspace-layout.tsx', 'knowledge_manager', { width, props: { section, children: 'Synthetic workspace' } });
      let tree = view.render();
      assert.equal(button(tree, selected).accessibilityState.selected, true);
      assert.equal(nodes(tree).some((node) => ['Upload Documents', 'Open announcement workspace'].includes(node.props.accessibilityLabel) || node.props.accessibilityLabel?.startsWith('Activity Logs')), false);
      button(tree, selected).onPress(); assert.equal(view.env.pushes.length, 0);
      assert.equal(nodes(tree).some((node) => node.props.accessibilityLabel?.startsWith('Archived Content')), false);
      for (const label of ['Settings']) {
        const planned = button(tree, `${label} — Planned`);
        assert.equal(planned.disabled, true); assert.equal(planned.onPress, undefined);
      }
      for (const [target, label, route] of destinations) {
        if (target === section) continue;
        button(tree, label).onPress(); assert.deepEqual(view.env.pushes.at(-1), route);
      }
      if (width < 900) {
        button(tree, 'Open navigation').onPress(); tree = view.render();
        assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
        button(tree, 'Close navigation').onPress(); tree = view.render();
        assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
        button(tree, 'Open navigation').onPress(); tree = view.render();
        button(tree, 'Dismiss navigation').onPress(); tree = view.render();
        assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
      } else {
        button(tree, 'Collapse sidebar').onPress(); tree = view.render();
        assert.equal(button(tree, selected).accessibilityState.selected, true);
        assert.ok(button(tree, 'Expand sidebar'));
        button(tree, 'Expand sidebar').onPress(); tree = view.render();
        assert.ok(button(tree, 'Collapse sidebar'));
      }
      button(tree, 'Logout').onPress(); assert.equal(view.env.session, null); assert.equal(view.env.pushes.at(-1), '/staff-login');
      view.unmount();
    }
  }
});

test('KBM selection, sidebar and avatar use the same appearance as Student and Admin', async () => {
  const results = [];
  for (const [file, role, props, selected] of [
    ['kbm-workspace-layout', 'knowledge_manager', { section: 'dashboard' }, 'Dashboard'],
    ['admin-workspace-layout', 'admin', {}, 'Dashboard'],
    ['student-resource-layout', 'student', { title: 'University information', activeSection: 'University information' }, 'University Information'],
  ]) {
    const view = await screen(`src/components/${file}.tsx`, role, { props }); const tree = view.render();
    const active = button(tree, selected); const selection = styleFor(active.style({ pressed: false }));
    const sidebar = nodes(tree).find((node) => node.type === 'SafeAreaView');
    const avatar = nodes(tree).find((node) => node.props.accessibilityLabel?.startsWith('Signed in as') || node.props.accessibilityLabel === 'View profile');
    results.push([styleFor(sidebar.props.style).backgroundColor, selection.backgroundColor, selection.borderLeftColor, styleFor(avatar.props.style).backgroundColor]);
    view.unmount();
  }
  assert.deepEqual(results[0], results[1]); assert.deepEqual(results[0], results[2]);
});

test('KBM menu delegates editor navigation and logout before taking any route action', async () => {
  const calls = [];
  const view = await screen('src/components/kbm-workspace-layout.tsx', 'knowledge_manager', { props: { section: 'knowledge', onNavigate: (route) => calls.push(route), onLogout: () => calls.push('logout') } });
  const tree = view.render();
  button(tree, 'Announcements').onPress(); button(tree, 'Logout').onPress();
  assert.deepEqual(calls, ['/kb-announcements', 'logout']); assert.deepEqual(view.env.pushes, []); assert.ok(view.env.session); view.unmount();
});

test('KBM sidebar transitions retain unsaved edits until Cancel or Discard resolves them', async () => {
  for (const action of ['navigate', 'logout']) {
    const view = await workspace(); let tree = await editSource(view);
    const proceed = () => action === 'navigate' ? tree.props.onNavigate('/kb-announcements') : tree.props.onLogout();
    proceed(); tree = view.render(); assert.match(text(tree), /Unsaved draft changes/); assert.deepEqual(view.env.pushes, []);
    button(tree, 'Cancel switching').onPress(); tree = view.render();
    assert.ok(view.env.session); assert.equal(workspaceField(tree, 'Document title').value, 'Edited A');
    proceed(); tree = view.render(); button(tree, 'Discard and continue').onPress();
    assert.equal(view.env.pushes.at(-1), action === 'navigate' ? '/kb-announcements' : '/staff-login');
    assert.equal(Boolean(view.env.session), action !== 'logout'); view.unmount();
  }
});

test('KBM sidebar Save and continue stops after failure and navigates once after a successful save', async () => {
  let fail = true, saves = 0;
  const view = await workspace({ modules: { '../services/knowledge': { updateKnowledgeManagerSource: async (id, input) => {
    saves++; if (fail) throw new Error('Synthetic save failure');
    return { ...source(id), ...input, revision: 2 };
  } } } });
  let tree = await editSource(view); tree.props.onNavigate('/kb-announcements'); tree = view.render();
  button(tree, 'Save and continue').onPress(); await settle(); tree = view.render();
  assert.equal(saves, 1); assert.deepEqual(view.env.pushes, []); assert.match(text(tree), /Synthetic save failure/);
  assert.equal(workspaceField(tree, 'Document title').value, 'Edited A');
  fail = false; button(tree, 'Save and continue').onPress(); await settle();
  assert.equal(saves, 2); assert.deepEqual(view.env.pushes, ['/kb-announcements']); view.unmount();
});

test('KBM knowledge and announcement routes keep separate lists and uploading stays inside Knowledge Base', async () => {
  for (const [file, initialView] of [['knowledge-source-management', 'knowledge'], ['kb-announcements', 'announcements']]) {
    const alias = await screen(`src/app/${file}.tsx`, 'knowledge_manager');
    const wrapper = alias.render(); assert.equal(wrapper.type, 'OfficeContentWorkspace'); assert.equal(wrapper.props.initialView, initialView); alias.unmount();
    const view = await workspace({ props: { initialView }, sources: [source('Document'), { ...source('Announcement'), category: 'Announcements' }] });
    const tree = await ready(view);
    assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.equal(tree.props.section, initialView); assert.equal(tree.props.scroll, false);
    const listed = nodes(tree).filter((node) => /^Open (knowledge source|announcement):/.test(node.props.accessibilityLabel || '')).map((node) => node.props.accessibilityLabel);
    assert.deepEqual(listed, [initialView === 'announcements' ? 'Open announcement: Announcement' : 'Open knowledge source: Document']);
    if (initialView === 'announcements') {
      assert.equal(workspaceField(tree, 'Issuing office').value, 'Synthetic Office');
      assert.equal(nodes(tree).some((node) => node.props.label === 'Category'), false);
      assert.doesNotMatch(text(tree), /Source format|Knowledge Source Management/);
      assert.ok(button(tree, 'New announcement'));
    } else {
      assert.equal(workspaceField(tree, 'Category').value, 'General information');
      assert.equal(nodes(tree).some((node) => node.props.label === 'New announcement'), false);
    }
    assert.equal(nodes(tree).some((node) => node.props.label === 'Upload PDF or Word'), initialView !== 'announcements');
    view.unmount();
  }
  const legacy = await screen('src/app/knowledge-document-upload.tsx', 'knowledge_manager');
  const redirect = legacy.render(); assert.equal(redirect.type, 'Redirect'); assert.equal(redirect.props.href, '/knowledge-source-management'); legacy.unmount();
});

test('KBM dashboard and read-only profile retain the same frame and current Office identity', async () => {
  for (const panel of [undefined, 'profile', 'unknown']) {
    const view = await screen('src/app/kb-manager-dashboard.tsx', 'knowledge_manager', { params: { panel } });
    const tree = await ready(view);
    assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.equal(tree.props.section, panel === 'profile' ? 'profile' : 'dashboard');
    if (panel === 'profile') {
      const card = nodes(tree).find((node) => node.type === 'StaffProfile');
      assert.equal(card.props.office, 'Synthetic Office'); assert.equal(card.props.account, 'Knowledge-Base Manager');
      assert.equal(card.props.name, view.env.session.user.name); assert.equal(tree.props.scroll, false);
    } else { assert.match(text(tree), /Synthetic Office/); assert.ok(button(tree, 'Open source management')); }
    view.unmount();
  }
});

test('staff profile cards use the Student card layout with read-only safe account fields and responsive spacing', async () => {
  for (const width of [1280, 390]) {
    for (const account of ['Administrator', 'Knowledge-Base Manager']) {
      const view = await screen('src/components/staff-profile.tsx', 'admin', { width, props: { name: 'Synthetic Staff', email: 'staff@example.test', account, ...(account === 'Knowledge-Base Manager' ? { office: 'Synthetic Office' } : {}) } });
      const tree = view.render(); assert.equal(tree.type, 'ScrollView');
      const page = styleFor(tree.props.contentContainerStyle); assert.equal(page.maxWidth, 820); assert.equal(page.padding, width < 600 ? 20 : 40);
      assert.match(text(tree), /My Profile/); assert.match(text(tree), /NAME Synthetic Staff EMAIL staff@example.test ACCOUNT/);
      assert.ok(text(tree).includes(account)); assert.equal(nodes(tree).some((node) => ['Input', 'FormField', 'Pressable'].includes(node.type)), false);
      assert.equal(text(tree).includes('ASSIGNED OFFICE'), account === 'Knowledge-Base Manager');
      const avatar = nodes(tree).find((node) => node.props.accessibilityLabel === 'Synthetic Staff initials');
      assert.equal(styleFor(avatar.props.style).width, 60); assert.equal(text(avatar), 'SS'); view.unmount();
    }
  }
});

test('Admin profile shows only the current Admin display fields and clears on logout or role change', async () => {
  const view = await screen('src/app/admin-profile.tsx', 'admin', { session: { token: 'synthetic-private-token', demo: false, user: { id: 'admin-one', role: 'admin', name: 'Synthetic Admin', email: 'admin@example.test' } } });
  let tree = view.render(); assert.equal(tree.type, 'AdminWorkspaceLayout'); assert.equal(tree.props.activeRoute, '/admin-profile'); assert.equal(tree.props.scroll, false);
  let card = nodes(tree).find((node) => node.type === 'StaffProfile');
  assert.deepEqual(card.props, { name: 'Synthetic Admin', email: 'admin@example.test', account: 'Administrator' });
  view.env.session = { ...view.env.session, user: { ...view.env.session.user, name: 'Replacement Admin', email: 'replacement@example.test' } };
  tree = view.render(); card = nodes(tree).find((node) => node.type === 'StaffProfile'); assert.equal(card.props.email, 'replacement@example.test');
  for (const session of [null, { demo: true, user: { role: 'admin' } }, { demo: false, user: { role: 'student' } }, { demo: false, user: { role: 'knowledge_manager' } }]) {
    view.env.session = session; assert.equal(view.render(), null);
  }
  view.unmount();
});

test('Admin and KBM profile avatars navigate through their existing menu guards', async () => {
  const admin = await screen('src/components/admin-workspace-layout.tsx', 'admin', { props: { activeRoute: '/admin-profile' } });
  let tree = admin.render(); button(tree, 'View profile').onPress(); assert.deepEqual(admin.env.pushes, []);
  admin.env.props = { activeRoute: '/admin-dashboard' }; tree = admin.render(); button(tree, 'View profile').onPress(); assert.equal(admin.env.pushes.at(-1), '/admin-profile'); admin.unmount();
  const calls = [];
  const manager = await screen('src/components/kbm-workspace-layout.tsx', 'knowledge_manager', { props: { section: 'knowledge', onNavigate: (route) => calls.push(route) } });
  tree = manager.render(); button(tree, 'View profile').onPress();
  assert.deepEqual(calls, [{ pathname: '/kb-manager-dashboard', params: { panel: 'profile' } }]); assert.deepEqual(manager.env.pushes, []); manager.unmount();
});

test('KBM profile never displays an Office assignment from a previous session', async () => {
  const view = await screen('src/app/kb-manager-dashboard.tsx', 'knowledge_manager', { params: { panel: 'profile' }, session: { token: 'first', demo: false, user: { role: 'knowledge_manager', name: 'First Manager', email: 'first@example.test' } } });
  let tree = await ready(view); assert.equal(nodes(tree).find((node) => node.type === 'StaffProfile').props.office, 'Synthetic Office');
  view.env.session = { token: 'second', demo: false, user: { role: 'knowledge_manager', name: 'Second Manager', email: 'second@example.test' } };
  tree = view.render(); const card = nodes(tree).find((node) => node.type === 'StaffProfile');
  assert.equal(card.props.name, 'Second Manager'); assert.equal(card.props.office, 'Loading Office assignment…');
  view.env.session = null; assert.equal(view.render(), null); view.unmount();
});

test('KBM workspaces retain navigation during loading, empty lists and recoverable service failures', async () => {
  for (const initialView of ['knowledge', 'announcements']) {
    let fail = true;
    const view = await workspace({ props: { initialView }, modules: { '../services/knowledge': { listKnowledgeManagerSources: async () => {
      if (fail) throw new Error('Synthetic list failure'); return [];
    } } } });
    let tree = view.render(); assert.equal(tree.type, 'KbmWorkspaceLayout'); assert.equal(tree.props.section, initialView);
    await settle(); tree = view.render(); assert.match(text(tree), /Synthetic list failure/); assert.equal(tree.type, 'KbmWorkspaceLayout');
    fail = false; button(tree, initialView === 'announcements' ? 'Refresh announcements' : 'Refresh Office and sources').onPress();
    await settle(); tree = view.render(); assert.equal(tree.type, 'KbmWorkspaceLayout');
    assert.match(text(tree), initialView === 'announcements' ? /No announcements are stored/ : /No knowledge sources are stored/); view.unmount();
  }
});

test('Knowledge Base preserves edits and redirects announcement classification to the separate menu', async () => {
  const view = await workspace(); let tree = await editSource(view);
  workspaceField(tree, 'Category').onChangeText(' Announcements '); tree = view.render();
  assert.equal(workspaceField(tree, 'Category').value, 'Test'); assert.equal(workspaceField(tree, 'Document title').value, 'Edited A');
  assert.match(text(tree), /Announcements menu.*draft is retained/);
  assert.equal(nodes(tree).some((node) => node.props.label === 'New announcement'), false); view.unmount();
});

test('KBM knowledge dashboard counts and previews exclude announcements', async () => {
  const view = await screen('src/app/kb-manager-dashboard.tsx', 'knowledge_manager', { sources: [source('Document'), { ...source('Announcement'), category: 'Announcements' }] });
  const tree = await ready(view);
  assert.equal(nodes(tree).find((node) => node.type === 'MetricCard' && node.props.label === 'Total sources shown').props.value, 1);
  const previews = nodes(tree).filter((node) => node.props.source).map((node) => node.props.source.id);
  assert.deepEqual(previews, ['Document']); view.unmount();
});

test('Admin workspace retains accessible destinations when collapsed and closes mobile navigation on selection or dismissal', async () => {
  for (const width of [1280, 390]) {
    let logouts = 0;
    const view = await screen('src/components/admin-workspace-layout.tsx', 'admin', { width, props: { name: 'Synthetic Administrator', onLogout() { logouts++; } } });
    let tree = view.render();
    assert.equal(typeof button(tree, 'Activity Logs').onPress, 'function');
    assert.equal(button(tree, 'Activity Logs').accessibilityState.selected, false);
    assert.equal(nodes(tree).some((node) => node.props.accessibilityLabel === 'Manage Student accounts'), false);
    assert.equal(button(tree, 'Dashboard').accessibilityState.selected, true);
    assert.equal(button(tree, 'Settings').disabled, true);
    if (width < 900) {
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
      button(tree, 'Open navigation').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, true);
      button(tree, 'University offices').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
      assert.equal(view.env.pushes.at(-1), '/office-management');
      button(tree, 'Open navigation').onPress(); tree = view.render(); button(tree, 'Dismiss navigation').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
      button(tree, 'Open navigation').onPress(); tree = view.render(); button(tree, 'Close navigation').onPress(); tree = view.render();
      assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
    } else {
      button(tree, 'Collapse sidebar').onPress(); tree = view.render();
      assert.equal(button(tree, 'Expand sidebar').accessibilityState.expanded, false);
      button(tree, 'Student accounts').onPress(); assert.equal(view.env.pushes.at(-1), '/student-management');
      assert.equal(button(tree, 'Settings').disabled, true);
      button(tree, 'Expand sidebar').onPress(); tree = view.render(); assert.equal(button(tree, 'Collapse sidebar').accessibilityState.expanded, true);
    }
    button(tree, 'Sign out').onPress(); assert.equal(logouts, 1); view.unmount();
  }
});

test('every Admin menu destination renders the common frame, keeping its existing form scroller and page content', async () => {
  for (const [route, heading] of [
    ['/admin-dashboard', 'Welcome back, Admin!'], ['/student-management', 'Student Account Management'], ['/staff-management', 'Knowledge-Base Manager Accounts'],
    ['/password-requests', 'Password Reset Requests'], ['/office-management', 'University Office Management'], ['/office-assignments', 'Office Assignments'],
  ]) {
    const view = await screen(`src/app${route}.tsx`, 'admin');
    const tree = await ready(view), frame = nodes(tree).find((node) => node.type === 'AdminWorkspaceLayout');
    assert.ok(frame, 'Missing shared menu frame on ' + route);
    assert.equal(frame.props.activeRoute || '/admin-dashboard', route);
    assert.ok(text(tree).includes(heading));
    if (route !== '/admin-dashboard') {
      assert.equal(frame.props.scroll, false);
      assert.equal(nodes(tree).filter((node) => node.type === 'ScrollView').length, 1);
      assert.doesNotMatch(text(tree), /Administrator Workspace|TRAIL AI DESK/);
    }
    view.unmount();
  }
});

test('Admin menu highlights each real section, returns to Dashboard and replaces departing pages without reopening the selected form', async () => {
  const destinations = [['Dashboard', '/admin-dashboard'], ['Student accounts', '/student-management'], ['KB Manager accounts', '/staff-management'], ['Password requests', '/password-requests'], ['University offices', '/office-management'], ['Office assignments', '/office-assignments'], ['Activity Logs', '/admin-activity-logs'], ['My Profile', '/admin-profile']];
  for (const [label, route] of destinations) {
    const calls = [];
    const view = await screen('src/components/admin-workspace-layout.tsx', 'admin', { width: 390, props: { activeRoute: route, children: 'Synthetic workspace content', scroll: false }, modules: {
      'expo-router': { router: { replace: (path) => calls.push(['replace', path]), push: (path) => calls.push(['push', path]) } },
    } });
    let tree = view.render(); assert.equal(button(tree, label).accessibilityState.selected, true);
    for (const [otherLabel, otherRoute] of destinations) if (otherRoute !== route) assert.equal(button(tree, otherLabel).accessibilityState.selected, false);
    assert.ok(text(tree).includes(label)); assert.ok(text(tree).includes('Synthetic workspace content'));
    button(tree, 'Open navigation').onPress(); tree = view.render(); button(tree, label).onPress(); tree = view.render();
    assert.equal(calls.length, 0); assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
    const [nextLabel, nextRoute] = destinations.find(([, next]) => next !== route);
    button(tree, 'Open navigation').onPress(); tree = view.render(); button(tree, nextLabel).onPress(); tree = view.render();
    assert.deepEqual(calls.at(-1), ['replace', nextRoute]); assert.equal(nodes(tree).find((node) => node.type === 'Modal').props.visible, false);
    button(tree, 'Sign out').onPress(); assert.equal(view.env.session, null); assert.deepEqual(calls.at(-1), ['replace', '/staff-login']);
    assert.equal(button(tree, 'Settings').disabled, true); view.unmount();
  }
});

test('Student management retains one-time credential clearing when using its relocated Back to dashboard action', async () => {
  const view = await screen('src/app/student-management.tsx', 'admin', { modules: {
    '../services/students': { createStudent: async () => ({ user: { ...student, role: 'student' }, initialPassword: 'synthetic-test-only-value' }) },
  } });
  let tree = await ready(view);
  for (const [label, value] of [['Full Name', 'Synthetic Student'], ['Student ID Number', 'synthetic-123'], ['Institutional Email', 'student@example.test']]) {
    nodes(tree).find((node) => node.type === 'FormField' && node.props.label === label).props.onChangeText(value);
  }
  tree = view.render(); button(tree, 'Create Student Account').onPress(); await settle(); tree = view.render();
  assert.match(text(tree), /Student credentials — shown once/);
  button(tree, 'Back to dashboard').onPress(); tree = view.render();
  assert.doesNotMatch(text(tree), /Student credentials — shown once/); assert.equal(view.env.pushes.at(-1), '/admin-dashboard'); view.unmount();
});

test('restyled Admin dashboard preserves account filters, search, real counts, management routes and logout', async () => {
  const accounts = [{ ...student, id: 'student-one', name: 'Synthetic Alpha' }, { ...student, id: 'student-two', name: 'Synthetic Beta' }];
  const manager = { id: 'manager-one', role: 'knowledge_manager', name: 'Synthetic Manager', email: 'manager@example.test', active: true };
  const view = await screen('src/app/admin-dashboard.tsx', 'admin', { modules: {
    '../services/students': { listStudents: async () => accounts },
    '../services/staff': { listKnowledgeManagers: async () => [manager] },
    '../services/password-requests': { listPasswordResetRequests: async () => ({ pendingCount: 2 }) },
  } });
  let tree = await ready(view);
  const metrics = nodes(tree).filter((node) => node.type === 'MetricCard'); assert.deepEqual(metrics.map((node) => node.props.value), [2, 1, 2]);
  const search = nodes(tree).find((node) => node.type === 'Input'); search.props.onChangeText('Alpha'); tree = view.render(); assert.match(text(tree), /Showing 1 of 1 matching accounts/);
  button(tree, 'Manage students').onPress(); assert.equal(view.env.pushes.at(-1), '/student-management');
  search.props.onChangeText(''); button(tree, 'KB Managers').onPress(); tree = view.render();
  assert.match(text(tree), /Showing 1 of 1 accounts/); button(tree, 'Manage KB managers').onPress(); assert.equal(view.env.pushes.at(-1), '/staff-management');
  const layout = nodes(tree).find((node) => node.type === 'AdminWorkspaceLayout'); layout.props.onLogout();
  assert.equal(view.env.session, null); assert.equal(view.env.pushes.at(-1), '/staff-login'); view.unmount();
});

test('Admin dashboard keeps partial failures truthful and reloads them through its existing retry action', async () => {
  let fail = true;
  const view = await screen('src/app/admin-dashboard.tsx', 'admin', { modules: {
    '../services/students': { listStudents: async () => { if (fail) throw new Error('Synthetic list failure'); return [student]; } },
    '../services/password-requests': { listPasswordResetRequests: async () => ({ pendingCount: 0 }) },
  } });
  let tree = await ready(view);
  assert.equal(nodes(tree).find((node) => node.type === 'MetricCard').props.value, null);
  const error = nodes(tree).find((node) => node.type === 'DashboardError'); assert.match(error.props.message, /Student accounts could not be loaded/);
  assert.match(text(tree), /account list is unavailable/); fail = false; error.props.onRetry(); tree = await ready(view);
  assert.equal(nodes(tree).find((node) => node.type === 'MetricCard').props.value, 1);
  assert.equal(nodes(tree).some((node) => node.type === 'DashboardError'), false); view.unmount();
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

test('Student desk shared navigation preserves Settings and starts a fresh chat with a cleared composer', async () => {
  let started = 0;
  const view = await screen('src/components/student-desk.tsx', 'student', { width: 1200, params: { question: 'Synthetic unsent message' }, modules: {
    '../services/conversations': { useConversations: () => ({ active: null, conversations: [], pendingId: null, start() { started++; } }) },
  } });
  let tree = view.render();
  assert.equal(studentLayoutProps(tree).scroll, false);
  assert.equal(studentLayoutProps(tree).activePanel, 'assistant');
  studentLayoutProps(tree).onPanelChange('settings'); tree = view.render();
  assert.equal(studentLayoutProps(tree).activePanel, 'settings');
  assert.match(text(tree), /Logout clears this screen without deleting saved chats/);
  studentLayoutProps(tree).onNewChat(); tree = view.render();
  assert.equal(studentLayoutProps(tree).activePanel, 'assistant');
  assert.equal(started, 1);
  assert.equal(nodes(tree).find((node) => node.props.accessibilityLabel === 'Ask TRAIL a question').props.value, '');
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
