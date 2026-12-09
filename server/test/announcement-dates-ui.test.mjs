import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const exports = {};
new Function('exports', ts.transpileModule(await readFile(new URL('../../src/services/announcements.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText)(exports);
const { manilaToday, announcementDateError, announcementIsCurrent, nextManilaDayDelay } = exports;
const dates = { dateIssued: '2026-12-07', effectiveFrom: '2026-12-07', effectiveTo: '2026-12-08' };

test('announcement form dates reject impossible dates and reversed periods while accepting leap days', () => {
  for (const overrides of [{ dateIssued: '' }, { effectiveFrom: '2026-02-30' }, { effectiveTo: '2026-12-06' }, { dateIssued: '2026-12-09' }]) {
    assert.ok(announcementDateError({ ...dates, ...overrides }));
  }
  assert.equal(announcementDateError({ dateIssued: '2024-02-29', effectiveFrom: '2024-02-29', effectiveTo: '2024-02-29' }), '');
});

test('student announcement periods use inclusive Philippine days regardless of device timezone', () => {
  assert.equal(manilaToday(new Date('2026-12-06T16:00:00Z')), '2026-12-07');
  assert.equal(announcementIsCurrent(dates, new Date('2026-12-06T15:59:59.999Z')), false);
  assert.equal(announcementIsCurrent(dates, new Date('2026-12-06T16:00:00Z')), true);
  assert.equal(announcementIsCurrent(dates, new Date('2026-12-08T15:59:59.999Z')), true);
  assert.equal(announcementIsCurrent(dates, new Date('2026-12-08T16:00:00Z')), false);
  assert.equal(announcementIsCurrent({}), false);
});

test('mounted student list refreshes just after Philippine midnight rather than device-local midnight', () => {
  assert.equal(nextManilaDayDelay(new Date('2026-12-07T15:59:59.999Z')), 51);
  assert.equal(nextManilaDayDelay(new Date('2026-12-07T16:00:00Z')), 86400050);
});
