# TRAIL AI Desk — Testing, Quality Assurance, and Acceptance Reference

## Private concerns: Student submission and current-Office KBM handling (2026-12-09)

**Approved checkpoint/exact scope:** Owner approved direct private Student -> Office KBM handling, Student-owned history/replies and no routine Admin concern access, then authorized implementation with "okay do it". Owner explicitly selected 90-day retention after closing. Implemented local source/UI/API/index definitions, isolated checks and materially affected documentation. This is a bounded D-009/FR-020-FR-023/NFR-009 checkpoint, not official institutional receipt/resolution, live Atlas durability/TTL acceptance, provider enablement or phase advancement. Knowledge review/publication rules were not changed.

**Inspected material:** AGENTS.md, CODE_STYLE.md, relevant concern API/DATABASE/SECURITY_PRIVACY sections and DESIGN/APP_FLOW/IMPLEMENTATION/PROJECT_PLAN/REQUIREMENTS_TRACEABILITY material; current preview, shared frames/route guards, authentication, native HTTP routes, conversation/assignment/Office stores, Mongo initialization and isolated memory/UI/client harnesses. Used read-only Get-Content, rg and rg --files; some bounded multi-file outputs were truncated and relevant excerpts were inspected separately. Consulted [exact Expo v57 Router documentation](https://docs.expo.dev/versions/v57.0.0/sdk/router/) before frontend changes. No .env contents, secrets or real concern/student material were read or printed.

**Changed implementation and reason:**

- server/src/db/concern-store.mjs:38 defines dedicated concerns indexes, including unique retry identity and BSON Date TTL. :48/:109/:136/:157/:166 implement private transaction-locked scope, recipient/ownership validation, duplicate/retry/rate checks, paged metadata/detail, version-checked replies/status history and terminal closure. Closed records expire at exactly closedAt + 90 days; open records have no expiry. Parent account/Office/assignment writes serialize access with handoff/deactivation. DTOs omit internal identity/retry fields; no memory fallback or institutional knowledge writes.
- server/src/app.mjs:174 adds exact Student/KBM concern routes behind existing real-role guards and bounded HTTP attempt/body limits. No Admin read route or provider operation. server/src/db/mongo.mjs:122 registers the new indexes on a later authorized startup; no live index creation happened in this task.
- src/services/concerns.ts:16/:24 provides non-secret retry IDs, current real-role transport, safe encoded paths/cursors and old-401 protection. src/components/concern-workspace.tsx:24 implements responsive shared-layout list/form/thread UI, current-session/selection checks, closure confirmation, uncertain-result text/key preservation, detail retry and Office-handoff-safe pagination. Student identity is account-derived rather than client-supplied name/email.
- src/app/ticket.tsx:6 now selects the live private workspace versus explicit demo. The previous preview was preserved as src/components/concern-preview.tsx:13. Added src/app/kb-concerns.tsx:4. src/components/kbm-workspace-layout.tsx:17 and src/app/_layout.tsx:92 add the consistent guarded KBM Student Concerns destination; the status-bar path list includes it. No Admin concern menu was added.
- server/test/concerns.test.mjs adds 12 store/HTTP/index/private-retrieval cases. server/test/concern-client.test.mjs adds three actual-client session/transport cases; server/test/run.mjs registers both. server/test/helpers/memory-knowledge.mjs adds only $and matching to the test double, not a production fallback. Expanded actual UI handlers in server/test/ui-interactions.test.mjs for live/demo routing, idempotent uncertain save, closure, stale sessions/selection, failures/unsaved navigation, Office pagination handoff and failed-detail-refresh recovery. Updated the existing preview test to its preserved component and the common desktop/mobile KBM menu test to include Student Concerns. server/acceptance/fixtures.mjs was not modified; its live harness fixture/cleanup allowlist was not expanded to seed/delete concerns.

**Commands and observed outcomes, in execution order (bounded read-only inspection interleaved):**

| Command/check | Actual result |
|---|---|
| node --test --test-isolation=none --test-reporter=spec server/test/concerns.test.mjs | PASS 12/12, exit 0 |
| npm.cmd run typecheck / npm.cmd run lint -- --no-cache | Initial checks failed: nullable session/nonexistent Brand.errorPale and ref-read-during-render/unused type. Corrected with guarded session access, existing DeskStatus token, state-based render owner and removal of unused type. Subsequent and final executions PASS, exit 0, no lint warnings/errors |
| node --test --test-isolation=none --test-reporter=spec --test-name-pattern="concern|Concern|KBM Student/Admin-style menu" server/test/ui-interactions.test.mjs | First focused run 3/6, exit 1: direct harness invocation omitted component props; added the component's default empty props. Expanded pattern to include Office KBM updates and distinguished accessible status-setting controls from list filters; next run PASS 7/7, exit 0 |
| node --test --test-isolation=none --test-reporter=spec server/test/concerns.test.mjs server/test/concern-client.test.mjs | PASS 15/15, exit 0; Node printed its existing experimental stripTypeScriptTypes warning for the isolated actual-client loader |
| node --test --test-isolation=none --test-reporter=spec server/test/university-render.test.mjs server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs | Initial full UI PASS 122/122, exit 0. After the final detail-refresh recovery fix and added case, final full UI PASS 123/123, exit 0; no failed/cancelled/skipped tests |
| npm.cmd run typecheck | Final PASS, exit 0, after the final UI recovery change |
| npm.cmd run lint -- --no-cache | Final PASS, exit 0, no warnings/errors, after the final UI recovery change; Expo printed public environment-variable names only |
| node --test --test-isolation=none --test-reporter=spec server/test/run.mjs | PASS 354/354, exit 0, no failed/cancelled/skipped tests. Ran through approved escalation for Node child-process access because earlier session checks established sandbox EPERM on required subprocess tests; no live database/provider access |
| node --test --test-isolation=none --test-reporter=spec --test-name-pattern="concern|Concern|Office KBM updates|KBM Student/Admin-style menu" server/test/ui-interactions.test.mjs | Final focused recovery/scope run PASS 9/9, exit 0 |
| npm.cmd run export:web | Earlier PASS: 27 static routes including /ticket and /kb-concerns, exit 0. Final export after the last UI recovery change: PASS, 27 static routes including /ticket and /kb-concerns, exit 0 |

Full/focused test and export outputs were redirected to temporary trail-concern*.log files and inspected by tail; type/lint output was read directly. Some passing output was truncated, but final totals and exit codes were inspected. The first combined move/add patch for ticket.tsx was rejected atomically; reissued as separate move/add operations without disturbing the prior preview. No dependency installation or format-all operation. Backend checks use synthetic stores and loopback HTTP; client/UI checks use isolated hooks/transport and the existing real RN Web warning regression. Web export proves bundling/routes, not interactive rendering or live persistence. The full backend suite passed before the final UI-only retry change; final UI/type/lint checks exercise that change.

**Documentation/boundaries:** Updated DECISIONS, CHANGE_REQUESTS, DATABASE, API, IMPLEMENTATION, APP_FLOW, DESIGN, SECURITY_PRIVACY, REQUIREMENTS_TRACEABILITY, PROJECT_PLAN, README, BUGS and TESTING, retaining history/SRS IDs. No real MongoDB connection/index/write/deletion, provider call, server startup, live fixture operation, external message, Git command/push, unrelated user-file change or phase advancement. Earlier uncommitted project work was preserved. All test data is synthetic. No private-content Admin journal copy or browser persistent storage was added. Open concern retention is until closing; closed API access ends at 90 days with asynchronous TTL physical deletion. Backup/operator purge and actual live TTL behavior remain unverified.

**Next checkpoint - not executed: owner-run browser/Atlas acceptance**

1. Restart the existing backend against the intended authorized database to initialize the concerns indexes; keep the frontend running and refresh it. This task did not perform that startup or Atlas write.
2. Use a real test Student account -> My Concerns -> choose an available Office -> create a clearly labeled TEST ONLY subject and synthetic details. The Office needs exactly one active assigned KBM with no initial-password-change requirement. Confirm Saved by TRAIL and its reference; refresh/re-sign-in and verify the owned thread remains.
3. With that Office's eligible KBM -> Student Concerns -> open the reference -> send a synthetic reply/mark In progress. Student refreshes and sees the reply, then can reply privately. Other Students/other Office KBMs/Admin must not read this thread through the API.
4. KBM selects Closed in TRAIL, supplies a synthetic explanation and confirms. Verify the thread stops accepting replies, shows its expiry date, and trail_db.concerns contains the private source record/events with BSON Date expiresAt at closedAt + 90 days. Do not change real record dates or wait 90 days as part of this local task; boundary/TTL-index definitions have isolated evidence only.
5. Confirm Student and KBM navigation stays consistent on narrow/wide windows, and concerns do not appear in institutional knowledge/chatbot retrieval. No notification email or official university acknowledgment/resolution is promised. Live testing and broader operational retention/backups remain separately authorized work.

## Shared collection with distinct KBM content destinations (2026-12-09)

**Approved checkpoint/scope:** Owner approved the supplied two-module/shared knowledge_sources diagram and requested execution. Implemented local destination metadata, separate KBM lists/details/Trash and creation defaults, destination-filtered Student University Information, unchanged shared eligible retrieval, and exact-version destination restoration. No live data migration, original-file storage change, Gemini integration, Git operation or phase advancement. Existing source/version/provenance, Office/session/role and withdrawal controls remain. Latest AGENTS independent-review requirement still conflicts with existing direct Office publication; the conflict is documented, not resolved by this batch.

**Inspection:** Consulted AGENTS.md, CODE_STYLE.md and relevant DESIGN, APP_FLOW, DATABASE, IMPLEMENTATION, API, RAG_KNOWLEDGE_BASE, SECURITY_PRIVACY, DECISIONS, REQUIREMENTS_TRACEABILITY, BUGS and TESTING material. Read the affected editor, Student board/route/service, knowledge DTO/store, Office wrapper, publication path and isolated test harnesses using bounded Get-Content/rg commands. Some multi-file inspection/passing-test output was truncated; specific implementation excerpts and final totals were inspected separately. Two early rg inspections included guessed nonexistent service paths and returned exit 1; corrected paths were found with rg --files. Consulted [exact Expo v57 documentation](https://docs.expo.dev/versions/v57.0.0/) before frontend changes. No environment-file contents were read or printed.

**Changed implementation evidence:**

- server/src/content-types.mjs:5 adds ordinary knowledge/university_information classification with read-only missing-field compatibility; explicit types override category.
- server/src/db/knowledge-store.mjs:37 validates content types/category combinations, saves them in source/version metadata, exposes them to KBM, filters public destinations after resolving snapshots at :334 and restores the saved historical destination at :597. Existing shared retrieval is retained.
- server/src/knowledge.mjs:44 exposes the effective type in public DTOs. server/src/db/office-knowledge-store.mjs:73 derives University Information issuer from active Office authority. server/src/app.mjs:252 forwards the optional public contentType filter.
- src/services/knowledge.ts:24 declares types and :91 adds the optional encoded list filter; src/services/university-information.ts:16 supplies matching client compatibility behavior.
- src/components/office-content-workspace.tsx:57 assigns creation defaults, :73 separates module lists/details/Trash and :469 handles a restored destination belonging to the other menu without leaving its content in the old editor.
- src/app/information.tsx:58 requests university_information; src/components/university-information-board.tsx:21 independently excludes explicit chatbot-only types while preserving category and eligibility checks.
- server/test/publication.test.mjs:54/:82/:96 cover shared collection identity, both-type retrieval, private drafts, snapshot-safe category/type changes and restoration, validation/legacy compatibility, and actual isolated HTTP filtering. server/test/ui-interactions.test.mjs:280/:302 cover same-category separation, creation defaults and restoration across destinations; existing university tests now check explicit type exclusion and the request filter. The real RN Web warning regression remains in the exercised suite.

**Commands actually executed, in order (read-only inspection interleaved):**

| Command | Observed result |
|---|---|
| node --test --test-isolation=none --test-reporter=spec server/test/publication.test.mjs server/test/office-knowledge.test.mjs server/test/knowledge.test.mjs server/test/announcements.test.mjs | PASS: 85/85; exit 0, before the final restoration adjustment |
| node --test --test-isolation=none --test-reporter=spec server/test/university-render.test.mjs server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs | Initial 113/114, exit 1: an old assertion expected the former University information default; corrected to the intended new General information default. Next run 115/115, exit 0 after adding destination coverage. Final expanded run initially 115/116, exit 1 because the new synthetic historical-version fixture omitted required verificationStatus; completed the fixture, then final 116/116, exit 0 |
| npm.cmd run typecheck | PASS, exit 0; run initially and again after the final production restoration adjustment |
| npm.cmd run lint -- --no-cache | PASS, exit 0, no warnings/errors; run initially and again after the final production restoration adjustment. Expo printed only the public environment-variable name, not its value |
| node --test --test-isolation=none --test-reporter=spec server/test/run.mjs | Sandbox run: 335/339, exit 1, four child-process checks blocked by spawnSync EPERM/null child exit status. Permission requested through the escalation tool and granted; unrestricted rerun: PASS 339/339, exit 0. No MongoDB/provider connection was performed |
| node --test --test-isolation=none --test-reporter=spec server/test/publication.test.mjs server/test/office-knowledge.test.mjs | PASS: 42/42, exit 0, specifically rerun after the final production restoration adjustment |

Test outputs were redirected to temporary trail-content-*.log files and inspected by tail; type/lint output was read directly. Tests are isolated memory/HTTP/hook/SSR checks, not Atlas durability or interactive browser/native acceptance. No export/build or dependency install was needed for this existing-route/data-routing change. No checks remain running for this batch. The full backend run and focused final restoration run are reported separately rather than representing the full suite as rerun after every later edit.

**Affected documentation:** Updated current-state sections in DESIGN, APP_FLOW, DATABASE, API, IMPLEMENTATION, RAG_KNOWLEDGE_BASE, SECURITY_PRIVACY, CHANGE_REQUESTS, REQUIREMENTS_TRACEABILITY, DECISIONS, README, BUGS and TESTING; retained older history and original SRS IDs. No unrelated source, fixture, credential or user-data edit, unauthorized operation or phase advancement was performed.

**Next checkpoint - not executed:** Owner/browser acceptance: restart or refresh the existing dev services; create distinct TEST ONLY private drafts in both KBM screens using the same category; verify each list and MongoDB source/version contentType; drafts must remain absent from Student browsing/chatbot evidence. Existing eligible University Information entries should appear on the Student portal; explicit knowledge entries should not appear there. Any live publication, Atlas inspection or provider test is owner-run/separately authorized. Independent-review conformance remains a separate unresolved checkpoint.

## Fix University Information raw-text rendering warning (2026-12-09)

**Scope:** Owner supplied the Expo console screenshot from the new University Information UI. Diagnosed and corrected that feature's empty-state rendering defect; no new feature or phase advancement. Read AGENTS.md, relevant CODE_STYLE/BUGS/TESTING material, the affected component/test harness and the installed React Native Web View implementation. Consulted exact Expo v57 documentation before modifying frontend code. Some bounded multi-file reads were truncated; the supported cause was inspected in the actual component and installed renderer.

**Files/evidence:** src/components/university-information-board.tsx:52 now converts the search/category condition to Boolean before using it as a JSX child. Previously the empty strings yielded a raw empty-string child; node_modules/react-native-web/dist/cjs/exports/View/index.js:62 contains the exact diagnostic supplied by the owner. No dependency source was edited. Added server/test/university-render.test.mjs:41, which transpiles the actual board and renders it with React DOM server rendering and real React Native Web View/Text. Unrelated form/button/source-card presentation is isolated. BUGS.md records symptom, supported cause, impact and remaining live-browser confirmation.

**Red/green verification:** First ran `node --test --test-isolation=none --test-reporter=spec server/test/university-render.test.mjs` before changing production code. It failed 1/1, exit 1, reproducing two exact `Unexpected text node: . A text node cannot be a child of a <View>.` warnings in the empty/default and demo cases. Applied the one-expression Boolean fix, then ran:

| Command | Actual result |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/university-render.test.mjs server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 114 tests, 114 passed, 0 failed/cancelled/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint -- --no-cache` | PASS: no warnings/errors; exit 0 |

Some passing-test output was truncated; final totals, renderer check and exit code were inspected. No build or backend suite was rerun for the single JSX-condition change. SSR warning reproduction provides evidence beyond the earlier synthetic handler checks, but is not an interactive browser/native/device test.

**Boundaries/next checkpoint:** No live database/provider call, dependency install, Git action, data/permission/governance change, unrelated edit or phase advancement occurred. SRS requirements remain unchanged; this restores the intended empty-state behavior. **Next checkpoint - not executed:** owner reloads the running Student University Information page and confirms the error overlay no longer appears, including when no published entries or filters exist.

## Remove KBM Archived Content menu item (2026-12-09)

**Approved scope:** Owner requested removal of Archived Content from the KBM UI. Removed its single shared-sidebar placeholder in src/components/kbm-workspace-layout.tsx (previously line 80). The current existing navigation test in server/test/ui-interactions.test.mjs:1333 now requires its absence while retaining the remaining Settings checks. DESIGN.md, APP_FLOW.md, CHANGE_REQUESTS.md and this report record the current menu and preserve historical sections.

**Inspection/commands:** Consulted AGENTS.md, CODE_STYLE.md, relevant DESIGN/APP_FLOW references and exact Expo v57 documentation. Bounded Get-Content/rg reads located the shared menu/test; applied the two scoped edits. Ran `node --test --test-isolation=none --test-reporter=spec --test-name-pattern="KBM Student/Admin-style menu" server/test/ui-interactions.test.mjs`: PASS, 1 test, 1 passed, 0 failed/cancelled/skipped, exit 0. The existing test exercises desktop/mobile menu states, selected destinations and routing. No new test case was added. Builds, lint and backend/database checks were not rerun for this one-item presentation removal.

**Limits/boundaries:** This is synthetic interaction evidence, not rendered browser/native acceptance. Original SRS requirements, source history/Trash, backend/data permissions and Student/Admin behavior are unchanged. No Git, live database/provider, package operation, unrelated edit, unauthorized action or phase advancement occurred. **Next checkpoint - not executed:** refresh the running KBM UI and visually confirm the shorter menu.

## Student University Information and focused KBM tab (2026-12-09)

**Approved scope/checkpoint:** Owner accepted the proposed university-portal design and requested a separate KBM menu tab for creating university information. Executed locally: Student search/category cards and full source details, protected focused KBM route/editor/category choices, existing Office/source/version/publication reuse, relevant checks, and materially affected documentation. No phase advancement or owner visual acceptance is inferred.

**Inspection and changes:** Read AGENTS.md, CODE_STYLE.md and relevant DESIGN/APP_FLOW/API/DATABASE/IMPLEMENTATION/SECURITY_PRIVACY/traceability material. Bounded Get-Content/rg inspection covered the existing information screen, shared KBM frame/controller, category DTOs, public projection, SourceCard links and synthetic test harness. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) before frontend edits. Some multi-file read outputs were truncated; affected implementation chunks were read again narrowly. Browser tool discovery returned no available automation tools.

- `src/services/university-information.ts:3`: four existing category values and display labels; `:11`, `:16`: normalized category matching and recorded Manila publication/update dates, without inventing metadata.
- `src/components/university-information-board.tsx:15`: category/search cards, Office/date labels, explicit demo/loading/error/empty states and current-response-only full plain-text details. Existing SourceCard handles actual official references and safe link opening. Other category families remain outside this board.
- `src/app/information.tsx:35`, `:66`: missing-section default correction and new board inside the unchanged Student frame. University Information reads the existing eligible public catalog; other sections retain their category queries and announcement board. Request cancellation/session keys remain.
- `src/app/kb-university-information.tsx:4`, `src/components/kbm-workspace-layout.tsx:15`, `src/app/_layout.tsx:91`: real-KBM-only route, menu selection, persistent common frame/mobile drawer/desktop rail and existing native header style.
- `src/components/office-content-workspace.tsx:63`, `:178`, `:212`, `:249`, `:316`, `:599`, `:750`: focused category/Trash lists, assigned-Office initialization, New university entry, valid category choices, wrong-kind detail rejection and existing saved-version/history/publication/unsaved decision handling. University Information is a focused view of the existing records; the general Knowledge Base remains the broader catalog, not a separate duplicate store.
- `server/test/ui-interactions.test.mjs:173`: six new meaningful checks for board filters/eligibility, current details, truthful states/demo, default-route/session/refresh handling, Office-bound categorized save and dirty navigation/wrong-kind rejection. Existing section/menu assertions now cover the new route and the unchanged Offices loading/retry branch.
- `server/test/publication.test.mjs:37`: new synthetic service regression exercises all four categories, private saves, exact public metadata during private edits, unauthorized Office access and withdrawal. No production backend source changes were required.
- DESIGN, APP_FLOW, IMPLEMENTATION, API, DATABASE, SECURITY_PRIVACY, CHANGE_REQUESTS, REQUIREMENTS_TRACEABILITY, README, BUGS and this report describe current scope and preserve historical evidence.

**Command history and corrections:** After read-only Get-Content/rg and the versioned documentation lookup, applied scoped patches/Python text edits. One editor patch attempt stopped on an assertion matching the old Category markup; the actual markup was then inspected and matched. Initial typecheck/lint exposed malformed nested JSX; that branch was corrected. Cached lint retained the earlier import parse result, so the final lint explicitly disabled its cache. An intermediate existing UI/control run passed 107/107. The first expanded run passed 111/113: one test exposed the real default-route bug (Help matched an undefined category), and one expected a success phrase different from the existing service/UI text. The route guard was fixed and the test now checks the actual private-save message without weakening the save/category assertion. The two focused reruns passed before final regression.

| Final command | Actual outcome |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 113 tests, 113 passed, 0 failed/cancelled/skipped; exit 0 |
| `node --test --test-isolation=none --test-reporter=spec server/test/publication.test.mjs server/test/office-knowledge.test.mjs server/test/announcements.test.mjs` | PASS: 56 tests, 56 passed, 0 failed/cancelled/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint -- --no-cache` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 26 static routes including kb-university-information; exit 0; output dist/trail-web |

Output budgets truncated some passing-test/source chunks; final totals and exit codes were inspected. Export emitted the existing NO_COLOR/FORCE_COLOR diagnostic. The complete backend suite was not rerun in this UI-focused checkpoint; the 335-test result below belongs to the earlier checkpoint. Current relevant backend tests use synthetic transactional storage, local HTTP fixtures and no external providers.

**Evidence/limits:** Partial implementation/isolated evidence supports information browsing, existing Office access and truthful source/version/state presentation; original FR/NFR wording, backend permission and institutional approval requirements remain unchanged. Categories use existing MongoDB source/version records. No new collection, migration, backfill, live database/provider call, real publication, package installation, Git operation, credential/environment edit, unrelated file change or phase advancement was performed. Local account/session data is not introduced into public information. No rendered browser/native visual/accessibility review or live save/restart durability check was performed; these remain Not Yet Verified. Lists/search are limited to the catalog returned by the existing bounded APIs.

**Next checkpoint - not executed:** Owner refresh/review of Student University Information and the KBM University Information tab, then an explicitly authorized public-source test entry through the existing review/publication workflow. Verify its category card/details as Student and its retained saved history as KBM. No new collection or next feature is automatically authorized.

## Admin activity journal and progress synchronization (2026-12-09)

**Approved checkpoint/scope:** Owner approved a working Admin activity log for account management, password assistance, university offices and Office assignments, excluding knowledge/announcements. The later request explicitly authorizes committing/pushing accumulated progress to the current feature branch. This batch finishes that implementation and its local verification; it does not advance a phase or claim owner acceptance.

**Inspected/changed for activity logging:** Consulted AGENTS.md/CODE_STYLE.md and relevant API, DATABASE, IMPLEMENTATION, SECURITY_PRIVACY, DESIGN, APP_FLOW, DECISIONS and traceability references. Exact Expo v57 documentation was consulted before frontend edits. Bounded Get-Content/rg reads inspected the existing Admin routes, service result shapes, stores, startup, shared frame, session API and isolated fixtures.

- `server/src/db/activity-log-store.mjs:42`: dedicated indexes; `:51` intent/result service; `:97` exact validated filters, projections and 20-row compound pagination. Sensitive data exclusion and non-atomic failure semantics are described in DATABASE.md/SECURITY_PRIVACY.md.
- `server/src/app.mjs:54`, `:110`: injectable real journal, backend Admin-only read route and capture wrappers around existing scoped business operations. Initial persistence failure blocks work; finalization failure preserves the operation response. No knowledge/announcement capture is introduced.
- `server/src/db/mongo.mjs:117`: new journal indexes requested during normal initialization. No live connection/index creation was performed by these checks.
- `src/services/activity-logs.ts:27`, `src/app/admin-activity-logs.tsx:16`, `src/components/admin-activity-record.tsx:27`: current-session read service, common-frame viewer, filters, cancellation, pagination and safe expandable references with Manila timestamps.
- `src/components/admin-workspace-layout.tsx:18`, `src/app/_layout.tsx:75`: enabled Activity Logs destination under the existing real Admin protected routes. KBM/Student navigation is unchanged by this feature.
- `server/test/activity-logs.test.mjs`, `activity-client.test.mjs`, `helpers/memory-activity.mjs`, existing auth/offices/assignments HTTP fixtures, memory-knowledge helper, run.mjs and ui-interactions tests: journal privacy/authorization/fault behavior, real route result capture, exact filter/date validation, tied-timestamp pagination, current-session client protection and UI interactions. Synthetic stores never become a production fallback.
- `server/test/acceptance-harness.test.mjs:197`: fixes an existing test-only child-process cwd that resolved server/server/acceptance when invoked through npm --prefix server. BUGS.md records the observed failure and supported cause. The original import/network-interception assertion remains intact.
- API, DATABASE, IMPLEMENTATION, SECURITY_PRIVACY, DESIGN, APP_FLOW, DECISIONS, CHANGE_REQUESTS, REQUIREMENTS_TRACEABILITY, README, BUGS and this report synchronize the feature, preserve historical sections and identify live/rendered/retention limits.

**Commands and observed results, in work order:** Initial isolated journal tests passed 12/13, with one HTTP fixture missing findOneAndUpdate; the test double was completed without weakening its assertion. Initial typecheck found invalid typography-token names and nullable state access; those were corrected. The first lint reported two React effect/ref errors and one cleanup warning; current code keys rendered data by session/filter/refresh state, starts asynchronous reads safely and aborts the captured request on cleanup. A focused journal/UI run passed 120/120 before these final lint corrections.

The first full backend command returned 328/332 passing, exit 1, due to four sandbox child-process EPERM failures. The authorized rerun outside the sandbox returned 331/332, exit 1, exposing the pre-existing cwd test defect above. After its focused fix and three additional real-client tests, the complete final checks below were executed. Intermediate process handles lost across the resumed turn were not counted as completed checks; their commands were rerun for current results.

| Final command | Observed result |
|---|---|
| `npm.cmd --prefix server test` (approved subprocess access) | PASS: 335 tests, 335 passed, 0 failed/cancelled/skipped; exit 0 |
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs server/test/announcement-dates-ui.test.mjs server/test/document-import-ui.test.mjs server/test/conversation-client.test.mjs server/test/chat-client.test.mjs` | PASS: 130 tests, 130 passed, 0 failed/cancelled/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 25 static routes including admin-activity-logs; exit 0; output dist/trail-web |
| `git diff --check` | PASS: no whitespace diagnostics; exit 0 |

Some bounded source/test output chunks were truncated; final counts and exit codes were inspected. Tests use fictional identities, isolated memory stores, synthetic local HTTP servers and provider stubs. Node emitted its existing experimental TypeScript-stripping diagnostic; an earlier export emitted NO_COLOR/FORCE_COLOR diagnostic. These are not live database or rendered browser tests. No new dependency installation, real account action, live MongoDB/provider call, migration, backfill, source-governance change or unauthorized operation occurred.

**Git preparation:** Inspected git status, current branch, remote and recent commits. origin resolves to the owner's GitHub repository and feature/my-trail-updates matched its fetched remote (0 ahead/0 behind before the new commit). Initial sandbox fetch was denied writing FETCH_HEAD; approved fetch completed with exit 0. A bounded secret-pattern scan examined 78 candidate changed/new files and found zero candidates; tracked-file inspection found no .env/private-key file selected. Local environment files, build output and node_modules remain ignored. Staging/commit/push verification is reported in the completion message after execution; this section does not fabricate a prior push.

**Evidence/remaining limits:** Code and isolated tests support scoped FR-003/NFR-007 access, NFR-009 minimization and consistent UI behavior, not complete SRS/D-010 acceptance. Intent/result writes are separate from business mutations; a crash or acknowledgment loss can leave unconfirmed results. Completed means service success, including no-op requests; rejected means a returned 4xx and does not prove rollback or delivery. No historical actions are backfilled. Physical collection/index creation, live restart durability, rendered browser/native accessibility, retention policy and tamper-resistant operational storage remain Not Yet Verified or unresolved.

**Next checkpoint - not executed:** Owner review of the new Admin Activity Logs page and one explicitly authorized synthetic action against their running system, followed by checking its journal entry. No automatic next feature, database acceptance run or phase advancement is authorized.

## Activity Logs menu moved from KBM to Admin (2026-12-07)

**Approved scope:** Owner requested removal of Activity Logs from KBM and addition to Admin amid the sidebar work. Bounded inspection found the existing Planned KBM item, with no connected log page in the inspected UI/server references. Moved that existing placeholder while retaining its truthful Planned/disabled status; no live audit service or phase advancement is claimed.

**Inspected/changed:** Consulted AGENTS.md, relevant CODE_STYLE/DESIGN/APP_FLOW references, staff frames, current UI fixtures and bounded `activity`/`audit` filenames and Activity Logs references in `src`/`server/src`. Consulted exact Expo v57 documentation before editing.

- `src/components/kbm-workspace-layout.tsx`: removes only the planned Activity Logs item; Archived Content, Settings and real destinations remain.
- `src/components/admin-workspace-layout.tsx:50`: adds disabled Activity Logs with history icon and Planned label under ADMINISTRATION. It keeps its accessible label in collapsed navigation and has no action handler.
- `server/test/ui-interactions.test.mjs:1136`, `:1340`: existing checks now require Activity Logs absent from KBM and present/disabled without a handler in Admin; no new test cases were added.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, CHANGE_REQUESTS.md and this report synchronize the requested menu placement and preserve prior history. Student UI and scrollbar rules remain unchanged.

After bounded `Get-Content`/`rg` reads, versioned documentation lookup and local patches, executed these checks on the completed implementation:

| Command | Observed outcome |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 101 tests, 101 passed, 0 failed/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 24 static routes; exit 0; output `dist/trail-web` |

Tests use synthetic sessions/services in one process. One test-output chunk was truncated; final counts, no-failure totals and exit status were inspected. Export emitted only the existing NO_COLOR/FORCE_COLOR diagnostic. No Git operation, dependency installation, backend/data permission change, log collection/event capture, live database/provider operation, real-account mutation, unauthorized action or phase advancement occurred. Existing source audit/provenance and SRS baseline remain unchanged.

**Next checkpoint — not executed:** owner refresh/review of both sidebars. Activity Logs is a planned Admin feature; an actual secure log service/viewer needs its own implementation scope. Rendered browser/native acceptance remains Not Yet Verified by this batch.

## Include Student sidebar in transparent-track styling (2026-12-07)

**Approved scope/cause:** Owner's follow-up screenshot shows the Student sidebar. The preceding change targeted only Admin/KBM IDs under the earlier instruction to preserve Student appearance, so it could not affect this scroller. This request authorizes the same narrow scrollbar styling on Student navigation. No broader Student layout/action change or phase advancement.

**Inspected/changed:** Consulted AGENTS.md, relevant CODE_STYLE/DESIGN/implementation references, StudentResourceLayout, existing scrollbar CSS and the installed React Native Web adapter. Consulted the exact Expo v57 reference before the component edit. Initial combined inspection output was partly truncated; relevant selector/scroller/adapter sections were inspected directly. No environment contents or live records were read.

- `src/components/student-resource-layout.tsx:73`: adds `id="trail-student-navigation"` to the existing navigation ScrollView only.
- `src/global.css:16`: includes that ID in every existing standard/hover/WebKit/forced-colors scrollbar selector. Student layout, menu/buttons, content scrollers and scroll handlers are unchanged.
- DESIGN.md, IMPLEMENTATION.md, BUGS.md, CHANGE_REQUESTS.md and this report record the clarified scope and source cause, preserving the previous staff-only report as history.

**Executed checks:** After bounded `Get-Content`/`rg` reads, documentation lookup and local edits, ran:

| Command | Observed outcome |
|---|---|
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 24 static routes; exit 0; output `dist/trail-web` |

Read-only adapter inspection confirmed standard IDs map to DOM IDs on the existing scroll node; a bounded `rg -o` check found the Student selector in generated CSS `global-ab5dd126bf4948684433c7afd75e5a4d.css`. Export emitted only the existing NO_COLOR/FORCE_COLOR diagnostic. No unit/interaction tests were added or rerun for this CSS/ID-only extension; previous test counts remain historical. No browser automation capability was exposed by discovery, so post-change screenshot/OS rendering is Not Yet Verified.

No Git operation, package installation, live database/provider operation, real-account mutation, unauthorized action, backend/governance change or SRS baseline amendment was performed. **Next checkpoint — not executed:** owner hard-refresh (Ctrl+Shift+R) and visual review of the Student sidebar thumb/track and scrolling in a short viewport. High-contrast mode may intentionally use system scrollbar colors.

## Transparent staff sidebar scrollbar track (2026-12-07)

**Approved scope:** Owner requested a floating-looking sidebar scrollbar without the white track shown in the screenshot. Applied only to Admin/KBM navigation, preserving the earlier instruction to leave Student appearance unchanged. No phase advancement.

**Inspected/changed:** Consulted AGENTS.md, relevant CODE_STYLE/DESIGN/APP_FLOW/implementation/testing references, `src/global.css`, staff navigation ScrollViews and the installed React Native Web DOM adapter. Consulted the exact Expo v57 reference and MDN scrollbar-color / WebKit scrollbar references. The adapter supports `id`; an initial nativeID identifier was replaced with the non-deprecated `id` prop before final verification. Some combined read output was truncated; the relevant CSS and selector/adapter lines were inspected. No browser automation capability was exposed by tool discovery.

- `src/components/admin-workspace-layout.tsx:45`, `src/components/kbm-workspace-layout.tsx:76`: scoped IDs on the existing navigation scrollers only.
- `src/global.css:15`: thin scrollbar with transparent track, visible muted thumb, brighter hover/focus feedback, legacy WebKit fallback without arrow buttons and forced-colors system override. The scroller itself and its native scrolling behavior remain; no custom drag/wheel code was added.
- DESIGN.md, IMPLEMENTATION.md, CHANGE_REQUESTS.md and this report record the requested presentation and evidence limits. Student components/content scrollbars were not modified.

**Commands/results:** Bounded `Get-Content`/`rg` reads and documentation lookup, local edits, then `npm.cmd run typecheck`, `npm.cmd run lint` and `npm.cmd run export:web`; all initially passed. After inspecting the installed adapter and switching from nativeID to id, repeated the affected checks on the final implementation:

| Command | Observed outcome |
|---|---|
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 24 static routes and generated stylesheet; exit 0; output `dist/trail-web` |

Export emitted only the existing NO_COLOR/FORCE_COLOR diagnostic. No unit/interaction tests were added or run for this presentation-only change; earlier 101/101 results below remain historical. No Git operation, dependency installation, live database/provider operation, real-account mutation, unauthorized action, backend/governance change or phase advancement was performed. SRS baseline remains unchanged; static evidence does not establish rendered NFR acceptance.

**Next checkpoint — not executed:** owner browser review of Admin/KBM sidebar scrolling, including hover/keyboard focus and a short viewport. Browser/OS scrollbar geometry and high-contrast/native visual acceptance remain Not Yet Verified. Student and main-content scrollbar appearance is outside this change.

## Read-only Admin profile and Student-style staff cards (2026-12-07)

**Approved scope:** Owner approved the proposed read-only Admin profile and requested Student-style design for Admin/KBM profiles. Implemented current-account display, shared card styling, navigation and affected verification/docs. No phase advancement.

**Inspected:** AGENTS.md, CODE_STYLE.md, relevant DESIGN/APP_FLOW/IMPLEMENTATION/security/testing/traceability references, Student profile markup/styles, staff frames, KBM profile/Office state, session types, protected route registration and synthetic UI fixtures. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [versioned Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before frontend changes. Some combined inspection output was truncated; required profile markup/styles and guards were inspected. A guessed session-state filename did not exist; observed auth.ts exports were used instead. No environment contents or live records were read. Tool discovery exposed no browser automation capability.

**Changed paths/reasons:**

- `src/components/staff-profile.tsx:14`: shared read-only safe-field card, matching inspected Student heading, dimensions, spacing, pale initials avatar and labeled account details. Optional Office display is KBM-only. One owned scroller with responsive padding; no edit/password action or account mutation.
- `src/app/admin-profile.tsx:6`: current Admin name/email/account label inside AdminWorkspaceLayout; returns null for missing/demo/non-Admin sessions. No account selector or token prop is passed to the card.
- `src/components/admin-workspace-layout.tsx:18`, `:52`, `:81`: My Profile destination under ACCOUNT above Settings, correct selected state/breadcrumb and header-avatar navigation. Existing management links, collapse/drawer and logout remain.
- `src/components/kbm-workspace-layout.tsx:111`: header-avatar profile action delegates through existing navigation handling, including unsaved editor decisions. Extended hit area preserves the existing avatar appearance.
- `src/app/kb-manager-dashboard.tsx:98`: Student-style StaffProfile replaces the plain profile panel; existing token-scoped Office loading/unavailable/unassigned handling remains. Frame uses `scroll=false` so the profile owns the only content scroller.
- `src/app/_layout.tsx:42`, `:74`: registers Admin profile inside the unchanged eligible-Admin group and matches its light-header status bar. No existing role guard was weakened.
- `server/test/ui-interactions.test.mjs:1258`, `:1273`, `:1286`, `:1296`: four new checks cover safe read-only fields/responsive layout, current-session replacement and rejection of wrong/demo/missing roles, header-avatar routing and old-token Office exclusion. Existing profile/menu checks were updated to inspect the shared card and seven Admin destinations.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, SECURITY_PRIVACY.md, CHANGE_REQUESTS.md, REQUIREMENTS_TRACEABILITY.md and this file record the approved scope/evidence. Student implementation files remain unchanged.

**Commands/results:** Bounded `Get-Content`/`rg` reads, versioned Expo documentation lookup and local patches; an initial `npm.cmd run typecheck` passed. On the final implementation, ran:

| Command | Observed outcome |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 101 tests, 101 passed, 0 failed/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 24 static routes including `/admin-profile`; exit 0; output `dist/trail-web` |

Export emitted only the existing NO_COLOR/FORCE_COLOR diagnostic. Tests use synthetic services/sessions and isolated hooks/JSX in one process, not browser rendering or live authorization certification. Final totals/completions were inspected. No Git, dependency installation, backend/database operation, migration, external AI call, real-account mutation, unauthorized action or phase advancement was performed. Existing source governance and SRS baseline remain unchanged; NFR-001/NFR-002 evidence is partial.

**Next checkpoint — not executed:** owner browser review of Admin My Profile and KBM My Profile at desktop/mobile widths, using both menu and header avatar, and confirming the surrounding sidebar remains available. Rendered/native accessibility and complete SRS acceptance remain Not Yet Verified. Staff profiles are read-only; profile editing/password changes are outside this checkpoint.

## KBM/Admin sidebar simplification (2026-12-07)

**Approved scope:** Remove a duplicate KBM Knowledge Base/Upload Documents destination and the top yellow KBM/Admin sidebar buttons. Owner explicitly required Student UI to remain unchanged. No phase advancement.

**Inspected:** AGENTS.md, relevant CODE_STYLE/DESIGN/APP_FLOW and implementation/testing references, KBM/Admin frames, upload route, shared Office editor, protected route registration and current UI fixtures. Consulted the exact Expo v57 and versioned Router references before frontend editing. Some combined inspection output was truncated; affected sections and references were inspected separately. No environment contents or live user records were read.

**Changed paths:**

- `src/components/kbm-workspace-layout.tsx:11`, `:27`: removes Upload Documents from the section type/menu and removes the top yellow announcement shortcut/unused styles. Profile menu rendering uses its section rather than a numeric destination index. Knowledge Base, Announcements, Dashboard and My Profile remain connected, with the same frame/selection/drawer/collapse/logout behavior.
- `src/components/admin-workspace-layout.tsx:23`: removes only the top yellow Manage Students shortcut and its unused styles. Regular Student accounts and other management menu links remain.
- `src/app/knowledge-document-upload.tsx:4`: redirects older protected upload URLs to Knowledge Base, avoiding a duplicate page.
- `src/components/office-content-workspace.tsx:60`: removes the duplicate upload view/title variant; PDF/Word import remains in the knowledge editor. Announcement separation and existing draft/source/version protections remain.
- `server/test/ui-interactions.test.mjs`: adapts existing menu expectations, verifies removed shortcuts/duplicate menu are absent, checks the legacy redirect, retains upload access under Knowledge Base and exercises remaining menu/unsaved actions. No new test cases were needed.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, CHANGE_REQUESTS.md, REQUIREMENTS_TRACEABILITY.md and this file synchronize the simplified navigation and preserve earlier reports as history.

**Commands/results:** After bounded `Get-Content`/`rg` reads, versioned documentation lookup and local edits, ran the following checks concurrently on the completed implementation:

| Command | Observed outcome |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 97 tests, 97 passed, 0 failed/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 23 static routes, including the legacy redirect; exit 0; output `dist/trail-web` |

Export emitted the existing NO_COLOR/FORCE_COLOR diagnostic only. Tests used synthetic services/sessions in one process; no live database/provider access occurred. Student implementation files were not modified. No Git operation, package installation, backend/database change, migration, unauthorized action or phase advancement was performed. SRS/governance/role boundaries remain unchanged; this refines partial NFR-001/NFR-002 presentation evidence only.

**Next checkpoint — not executed:** owner refresh/review of KBM and Admin menus, and a disposable PDF/Word import through Knowledge Base. Browser/native rendered acceptance and live database behavior remain Not Yet Verified by this batch.

## KBM owner correction — consistent design and separate announcements (2026-12-07)

**Approved scope:** The owner clarified that the screenshot supplies menu items only. Correct KBM to the existing Student/Admin design, keep navigation across menu pages, and separate announcements from knowledge management. This is local UI execution and verification, without phase advancement.

**Inspected:** AGENTS.md, CODE_STYLE.md, relevant DESIGN/APP_FLOW/IMPLEMENTATION/BUGS/testing/traceability/change/decision references, the three role navigation frames, KBM dashboard/editor/routes, source service types and synthetic UI fixtures. Bounded persistence/response inspection confirmed existing dedicated announcement routing and the content-free pending-cleanup projection; no backend or database edit was made. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [versioned Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router/) before frontend changes. Tool discovery exposed no browser automation capability.

**Changed paths/reasons:**

- `src/components/kbm-workspace-layout.tsx:28`: Student/Admin palette, USTP logo, dimensions, orange selection/action, yellow identity avatar, common header, desktop collapse and mobile drawer; retained the owner's menu items and unsaved-navigation/logout delegation. All working destinations use this frame, including loading/empty/error states.
- `src/constants/brand.ts`: removed six unused KBM-only theme tokens; Student/Admin tokens and frame implementations remain unchanged.
- `src/components/office-content-workspace.tsx:60`: moves the existing source/version/document/Trash/publication controller outside route files so announcements no longer import a knowledge route. Preserves Office/session/request/unsaved protections. Lines `:206`, `:306`, `:588`, `:636` separate category edits, wrong-kind detail responses, categorized source lists and creation actions. Announcement-specific list/search/form/empty wording replaces knowledge-source wording. Ordinary views exclude announcements; the announcement view has no Category or document import control. Content-free pending-cleanup records retain their existing Knowledge Base maintenance path because the API deliberately redacts their category; this UI batch does not recover or expose erased metadata.
- `src/app/knowledge-source-management.tsx:4`, `src/app/knowledge-document-upload.tsx:4`, `src/app/kb-announcements.tsx:4`: three fixed-view route adapters around the shared guarded controller; the existing protected registration remains unchanged.
- `src/app/kb-manager-dashboard.tsx:83`, `:112`: knowledge preview/counts exclude announcements. Profile and dashboard retain the frame.
- `server/test/ui-interactions.test.mjs:1165`, `:1217`, `:1252`, `:1266`, `:1274`: adds/extends checks for matching role styling, collapse/selection/menu actions, distinct routes/forms/lists, frame presence during loading/failure/empty states, reserved category handling and knowledge-only counts. Existing manual announcement save/date/preview/withdrawal tests now enter the dedicated announcement view; existing version, upload, Trash, retry and unsaved tests exercise the moved controller.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, BUGS.md, REQUIREMENTS_TRACEABILITY.md, CHANGE_REQUESTS.md and this file record the correction; earlier theme interpretation is retained as superseded history, not owner acceptance.

**Executed commands, in order:** bounded `Get-Content` and `rg` inspections plus local patches; versioned Expo documentation lookup; `npm.cmd run typecheck` passed after refactoring. `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` first ran 97 checks with 96 passing: the new appearance check assumed Student uses a passive Signed-in avatar label, but Student actually has a View profile button. The fixture locator was corrected without changing Student behavior. Final checks:

| Command | Observed outcome |
|---|---|
| `node --test --test-isolation=none --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS: 97 tests, 97 passed, 0 failed/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 23 static routes; exit 0; output `dist/trail-web` |

The Node runner uses a single process with synthetic sessions/services, without database/provider access. No elevated worker launch was needed for this command. Some inspection output was truncated; critical controller moves used a complete read, and final test/command completions were inspected. Initial Windows wildcard/missing-path `rg` lookups were corrected using observed paths and directory globs. Export emitted only the existing NO_COLOR/FORCE_COLOR diagnostic.

**Limits/alignment:** UI and synthetic evidence support partial NFR-001/NFR-002 coverage. No SRS baseline, role/Office boundary, source approval/publication authority, storage schema or collection routing changed. No Git operation, dependency installation, live database operation, migration, AI-provider call, real-account mutation, unauthorized action or phase advancement was performed. Archive, Activity Logs and Settings remain Planned/disabled. Live persistence and rendered/browser/native accessibility remain Not Yet Verified.

**Next checkpoint — not executed:** owner browser review of KBM Dashboard, Knowledge Base, Upload Documents, Announcements and My Profile; check menu selection on desktop/mobile and Cancel/Discard/Save with a disposable unsaved draft. Existing announcements should be reviewed through their dedicated menu; no live record was moved or deleted by this batch.

## Historical screenshot-theme checkpoint — superseded (2026-12-07)

**Approved scope:** Implement the owner's supplied dark KBM Portal reference across KBM work, with existing workflow links, truthful Planned entries, necessary navigation protection and affected documentation. No phase advancement or live service readiness is claimed.

**Inspection:** Consulted AGENTS.md, CODE_STYLE.md, relevant design/flow/implementation/requirements/decision/testing references, existing KBM dashboard/editor, shared navigation patterns, root protected routes, palette and UI fixtures. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [versioned Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before editing. Bounded tool discovery exposed no browser automation capability.

**Changed paths and reasons:**

- `src/components/kbm-workspace-layout.tsx:21`: common reference menu, grouped main/account links, selected state, mobile drawer, header and editor navigation/logout delegation. Archive/activity/settings remain Planned/disabled.
- `src/app/kb-manager-dashboard.tsx:40`, `:96`, `:107`: replaces duplicated chrome with the frame and adds a read-only current account/Office profile; existing source data/preview behavior remains.
- `src/app/knowledge-source-management.tsx:60`, `:175`, `:582`, `:585`: reuses the existing editor for protected upload/announcement entry views, initializes announcement defaults after Office verification, filters displayed source types locally and guards menu navigation/logout with Save / Discard / Cancel. Keyboard handling and the original page scroller remain inside the frame.
- `src/app/knowledge-document-upload.tsx:4`, `src/app/kb-announcements.tsx:4`: thin adapters for existing workflows; no new processing or persistence service.
- `src/app/_layout.tsx`: registers both adapters under the unchanged eligible-KBM guard and matches the status-bar foreground to the shared light header. `src/constants/brand.ts:27`: KBM-only palette tokens leave Student/Admin design unchanged.
- `server/test/ui-interactions.test.mjs:1127`, `:1166`, `:1179` and subsequent KBM checks: six new isolated tests cover menu routing/selection/drawer/logout, disabled placeholders, callback delegation, Cancel/Discard, failed/successful Save and continue, adapter filtering and read-only profile identity. The existing keyboard check now locates its container within the shared frame.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, BUGS.md, REQUIREMENTS_TRACEABILITY.md, CHANGE_REQUESTS.md and this file record scope and evidence limits while preserving historical reports.

**Commands and findings, in order:** Bounded `Get-Content`/`rg` inspection and local edits; initial `npm.cmd run typecheck` exposed a nullable Office check, corrected locally. Initial `node --test server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` could not spawn sandbox workers (`EPERM`, exit 1). Its approved elevated retry ran 86/87 successfully and exposed an obsolete root-container assertion; the test was updated for the frame. After adding checks the next run reached 91/92: a new assertion expected `Changed A`, while its fixture uses `Edited A`; corrected without changing product behavior. Initial lint exited 0 with a missing hook dependency warning, then the dependency was corrected. Initial export passed with 23 routes.

Final checks on the completed implementation:

| Command | Observed result |
|---|---|
| `node --test --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` (approved worker escalation) | PASS: 93 tests, 93 passed, 0 failed/skipped; exit 0 |
| `npm.cmd run typecheck` | PASS; exit 0 |
| `npm.cmd run lint` | PASS: no final warnings/errors; exit 0 |
| `npm.cmd run export:web` | PASS: 23 static routes including both adapters; exit 0; output `dist/trail-web` |

Some intermediate tool output was truncated; final totals, failures and command completion results were inspected. Export emitted the existing NO_COLOR/FORCE_COLOR diagnostic. The UI checks use synthetic sessions/services and isolated hooks/JSX, not a browser renderer. No Git operation, package installation, live MongoDB operation, external AI call, real-account mutation or unauthorized operation was performed. Backend persistence and source approval/publication rules were unchanged. NFR-001/NFR-002 evidence remains partial, with no SRS baseline amendment.

**Next checkpoint — not executed:** owner visual review of Dashboard and its four working destinations at desktop/mobile widths, including a disposable unsaved draft's Cancel/Discard/Save navigation. Rendered/native accessibility, live database behavior and complete SRS acceptance remain Not Yet Verified. This checkpoint does not implement Archive, Activity Logs, Settings or profile editing.

## Admin menu retained across all management destinations (2026-12-07)

**Approved checkpoint/scope:** Owner reported that the newly styled Admin menu disappeared after opening another menu destination and requested consistency. Expanded the existing shared frame to Student accounts, KB Manager accounts, password requests, University offices and Office assignments, in addition to Dashboard. Added selected-section/breadcrumb handling, preserved page scrollers and existing credential-clearing Back actions, removed duplicate chrome, and updated affected UI documentation. No phase advancement is claimed.

### Source cause and changed paths

Inspected AGENTS.md, CODE_STYLE.md, relevant DESIGN/APP_FLOW/BUGS/TESTING/traceability references, the Admin frame, root route guards, the five destination pages, their navigation/credential-cleanup handlers and current UI fixtures. The preceding batch wrapped only AdminDashboardScreen; the destinations still used standalone headers or partial Office menus. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before editing. Bounded tool discovery found no browser automation capability; no live rendered review was performed.

- `src/components/admin-workspace-layout.tsx:20`, `:23`, `:35`, `:37`, `:49`, `:81`: activeRoute and optional session identity/logout defaults; all six real destinations with current-section selection and matching breadcrumb; router.replace for sidebar transitions; choosing the current section only closes the drawer; optional content scroller avoids nesting page scrollers. Settings remains Planned/disabled. Header, account identity, desktop collapse and mobile drawer are shared.
- `src/app/student-management.tsx:299`, `:301`; `staff-management.tsx:164`, `:166`; `password-requests.tsx:213`, `:215`: use the common frame with the actual route and scroll=false; keep each existing page scroller and move its original Back action into the page. Credential-clearing handlers and business/data/confirmation behavior remain. The Staff assignment link now uses the secondary treatment on its light content surface.
- `src/app/office-management.tsx:106`, `office-assignments.tsx:77`: replace separate partial rails/headers with the complete shared menu, retaining all Office/assignment forms, warnings, access checks, confirmations and data behavior. Removed unused chrome imports/styles and aligned bounded content widths.
- `src/app/_layout.tsx:42`: light-header status-bar foreground for all six Admin menu routes. Stack.Protected guards and session-restoration routing remain unchanged.
- `server/test/ui-interactions.test.mjs:1152`, `:1171`, `:1191`: three new synthetic checks cover common-frame presence/content/single scroller for every destination, all selected menu items and real replace/logout/current-item behavior, and one-time Student credential clearing through the relocated Back action. Existing management/search/lifecycle/assignment checks continue to run.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, BUGS.md, REQUIREMENTS_TRACEABILITY.md, CHANGE_REQUESTS.md and this file record the corrected scope, supported cause and evidence while preserving earlier dashboard-only reports as history. AdminDashboardScreen itself already used the frame and needed no additional implementation change.

### Executed commands and outcomes

Read-only inspection used `rg`, `rg --files`, bounded UTF-8 `Get-Content` and `Select-Object`; inspected reads exited 0. Several combined outputs were truncated, so relevant source blocks were reread separately. apply_patch applied the UI/documentation changes, including bounded page-shell replacements without rewriting form/data logic. No Git command, formatter or package installation ran.

Initial `npm.cmd run typecheck` passed (exit 0). Initial `npm.cmd run lint` exited 0 with one unused Pressable import warning after removing the old Office rail; that import was removed. The first UI command could not start sandboxed workers (`spawn EPERM`, exit 1), so the identical command ran with approved escalation. That run passed 86/87; the new credential check used the nonexistent label Registered Email rather than the actual Institutional Email. Corrected only that test selector, then reran the UI suite. Final checks:

| Command from project root | Actual result |
|---|---|
| `npm.cmd run typecheck` | PASS, exit 0 |
| `npm.cmd run lint` | PASS, exit 0, no remaining reported warning |
| `npm.cmd run export:web` | PASS, exit 0; 21 static routes exported to `dist/trail-web` |
| `node --test server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS 87/87, exit 0; synthetic accounts, services and platform primitives |

Some long logs were truncated, but final counts/exit codes were observed. Export emitted NO_COLOR/FORCE_COLOR precedence warnings without failing. The final test-only selector correction did not modify production code after type/lint/export checks. No backend regression suite was run for this UI-only correction; earlier backend counts remain historical. Static export proves bundling, not a live authenticated render.

### Boundaries, remaining evidence and next checkpoint — not executed

Adds partial implementation evidence for NFR-001/NFR-002 navigation consistency without changing original SRS IDs/wording, backend roles, account/Office mutations, institutional governance or database/provider behavior. No live account operation, MongoDB read/write, provider call, credential/environment edit, Git synchronization, dependency change or phase advancement was performed. Writes were limited to the listed UI/test/documentation paths and generated web output. Actual browser/native layout, keyboard focus and assistive-technology acceptance remain NOT TESTED; no live persistence claim follows from these synthetic checks.

**One bounded next checkpoint:** Owner refreshes the Admin app, opens each of the six menu destinations, confirms the shared sidebar/header and current-item highlight, then narrows the window to check drawer opening/closing. This rendered acceptance remains pending and was not executed here. Stop for owner review rather than advancing phases automatically.

## Admin dashboard aligned with Student design (2026-12-07)

**Approved checkpoint/scope:** Owner asked to match the shown Admin dashboard's colors and design to the Student UI. Implemented its visual frame, shared color tokens, cards/search/rows/actions and responsive navigation, preserving existing account-management services and protected destinations. This is an owner-authorized local UI batch; it does not advance the project phase.

### Inspected/changed files and reasons

Consulted AGENTS.md, CODE_STYLE.md, DESIGN.md, APP_FLOW.md, relevant BUGS/traceability/testing references, the Admin and Student frames, shared dashboard/brand/typography/icon/text components, root routing and current handler fixtures. Bounded inspection also checked existing management-page headers to keep scope on the supplied dashboard. No nested AGENTS.md was found by the bounded file search. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before frontend changes. Tool discovery found no browser automation capability; no rendered screenshot or authenticated browser check was performed.

- `src/components/admin-workspace-layout.tsx:21`: new presentation component with the Student palette, white header, real initials, Admin destinations, disabled Planned Settings, desktop sidebar collapse and narrow-screen dismissible drawer. Logout delegates to the existing handler.
- `src/app/admin-dashboard.tsx:101`, `:108`, `:135`, `:182`: delegate the old shell to that frame; update metric/heading/search/row/panel/action presentation. Its data effect, token checks, search/filter calculations, bounded preview, route choices, counts, retry and logout remain in place.
- `src/constants/brand.ts:21`, `src/components/student-resource-layout.tsx:59`, `:117`: name the existing Student chrome colors once and reuse them in both frames. Student values and handlers are unchanged.
- `src/components/dashboard-ui.tsx:17`, `:78`, `:154`: optional metric icon and style props; preserve missing-count dash and loading feedback, with default callers still supported.
- `src/app/_layout.tsx:42`: dark native status-bar foreground for the Admin dashboard's light header, preserving protected-route guards.
- `server/test/ui-interactions.test.mjs:68`, `:1112`, `:1123`, `:1152`, `:1170`: mock the new frame only when testing the dashboard parent; independently execute the real frame. Retained route checks and added three synthetic cases covering desktop/mobile navigation, disabled controls, account filters/search/counts/routes/logout, and partial-error retry.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, BUGS.md, REQUIREMENTS_TRACEABILITY.md, CHANGE_REQUESTS.md and this file record the approved UI change, supported cause, evidence and remaining review. Earlier reports remain historical.

### Executed commands and observed results

Inspected with bounded `rg`, `rg --files`, UTF-8 `Get-Content` and `Select-Object` from the project root; reads exited 0. Some combined output was truncated and critical sections were read separately. One orchestration call failed to print its read results because of a result-formatting mistake; those bounded reads were repeated correctly. Edits used apply_patch, including a bounded Admin JSX/style replacement and exact Student color-token substitutions. No formatter, package installation or Git command ran.

In order, `npm.cmd run typecheck` passed, `npm.cmd run lint` passed, and the initial UI test command could not start workers under sandboxing (`spawn EPERM`, exit 1). The identical UI command then ran with approved escalation. Static export followed. Final observed results:

| Command | Actual result |
|---|---|
| `npm.cmd run typecheck` | PASS, exit 0 |
| `npm.cmd run lint` | PASS, exit 0 |
| `node --test server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` | PASS 84/84, exit 0; synthetic account/service and platform primitives |
| `npm.cmd run export:web` | PASS, exit 0; 21 static routes exported to `dist/trail-web` |

Export initially reported an incompatible Metro cache serialization and automatically completed a full crawl; no cache deletion or repair command was needed. It also emitted NO_COLOR/FORCE_COLOR precedence warnings without failing. Some passing logs were truncated by output budgets; final totals and exit codes were observed. No test assertion failed in the escalated run. Static export verifies bundling, not the rendered authenticated dashboard.

### Alignment, limits and next checkpoint — not executed

This adds partial evidence for NFR-001/NFR-002 navigation/readability. Backend role authorization, account mutations, source governance, MongoDB, announcements and chat persistence were not changed. Backend regression tests were not rerun for this UI-only batch; older backend counts elsewhere are historical, not new results. Live Atlas, live Admin account operations, external AI and rendered browser/native accessibility were NOT TESTED. No credential/environment edit, live database operation, Git synchronization, dependency change or phase advancement was performed; writes were restricted to the listed UI/test/documentation paths and generated web output.

**One bounded next checkpoint:** Owner refreshes `/admin-dashboard`, checks the Student-matching colors/cards and desktop collapse, narrows the window to check the drawer, and confirms the existing search/management links are convenient. This rendered acceptance is pending and was not performed here. Stop for owner review rather than advancing phases.

## Private persistent Student chat history (2026-12-07)

**Approved checkpoint/scope:** Owner requested a separate chat-history collection and retaining conversations after logout. Implemented private Student-owned conversation storage/index definitions, history API routes, server-confirmed chat saves, account-specific frontend restoration, paging/error recovery and explicit per-chat deletion, plus isolated checks and affected documentation. No phase/checkpoint advancement or live database acceptance is claimed.

### Files and evidence

Consulted the supplied/local AGENTS.md, CODE_STYLE.md, relevant DATABASE/API/SECURITY_PRIVACY/IMPLEMENTATION, APP_FLOW/DESIGN, planning/requirements/decisions/change-control/bug/testing references and existing chat/auth/session/test code. Consulted the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) before frontend edits. Bounded reads were used; some combined output was truncated and critical implementation sections were reread separately. The request authorized this implementation batch, not a live Atlas operation.

- `server/src/db/conversation-store.mjs:14`: new private collection adapter; owned reads, projected paginated metadata, revision validation, atomic complete-exchange saves, bounded embedded messages and explicit owner deletion. MongoDB errors have no memory fallback.
- `server/src/db/mongo.mjs:110`: startup definitions for the owner/ID unique index and owner/update-time/ID list index. Index initialization is code/injected-client evidence, not proof of a physical Atlas collection in this session.
- `server/src/app.mjs:249`, `:272`: eligible Student history routes; optional persistent chat identity/revision; saved owner context, scope-refusal continuity and save-before-success for all successful response branches. Legacy requests retain their existing nonpersistent contract. An already accepted request may finish saving after logout; later revoked-token reads fail.
- `src/services/conversations.ts:15`, `:106`: per-session API restoration shared across subscribers, selected transcript reads, stale-session/selection guards, confirmed canonical state, paging, refresh invalidation and deletion. Refresh resets pages but preserves concurrent saves/unsaved drafts; uncertainty blocks sends until an explicit read or a new chat.
- `src/services/chat-api.mjs:2`, `chat-api.d.mts`, `chat.ts:23`: send conversation ID/revision instead of client transcript snapshots for persistent chats; verify save confirmation. Demo remains offline.
- `src/components/student-desk.tsx:64`, `:89`, `:97`: accept canonical saved exchanges, block unavailable details, show persistent-history/privacy wording, metadata counts, refresh/paging and confirmed deletion in the existing shared frame. Earlier memory-only conversations cannot be recovered.
- `server/test/conversations.test.mjs:39`: 12 synthetic storage/API/transport cases cover logout/new-session restoration, Student role/session eligibility, other-account isolation, own context, scope/no-evidence responses, DB/provider failures, concurrency, deletion races, pagination, limits and accepted in-flight logout. No live provider or database is used.
- `server/test/conversation-client.test.mjs:28`: actual store exercised through isolated hooks/API mocks for deduplicated loading, logout/relogin, account/selection isolation, errors, uncertain saves, deletion, demo, paging, concurrent saves and refresh of deleted/newer records.
- `server/test/chat-client.test.mjs:79`, `ui-interactions.test.mjs:601`, `:616`, `:626`: actual client/handler coverage for saved identity, missing confirmation, metadata-only list entries, detail-loading blocks, deletion confirmation and canonical exchange acceptance. Updated the old Settings expectation to the newly authorized persistence behavior.
- `server/test/helpers/memory-knowledge.mjs`: test-only comparison/compound-sort support and conversation uniqueness modeling; `server/test/run.mjs:25`: includes conversation API/store regressions in the isolated backend suite.
- DATABASE.md, API.md, SECURITY_PRIVACY.md, IMPLEMENTATION.md, APP_FLOW.md, DESIGN.md, RAG_KNOWLEDGE_BASE.md, README.md, BUGS.md, DECISIONS.md, CHANGE_REQUESTS.md, REQUIREMENTS_TRACEABILITY.md and this file record scope, contracts, evidence and limitations while preserving prior reports. The obsolete conversation ERD mapping is explicitly marked superseded.

### Commands, outcomes and corrections

Read-only inspection used `rg`, `rg --files`, bounded `Get-Content` and `Select-Object` from the project root. Relevant reads succeeded; one discovery command referenced nonexistent `test`/`tests` directories and returned exit 1, then the actual `server/test` paths were inspected. Some output was truncated by tool budgets. Edits used apply_patch; rejected duplicate-target/encoding-sensitive patch attempts were corrected with an update patch and explicit UTF-8 reads. Environment files were not edited or printed.

The first `node --test server/test/chat-client.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs` could not start workers under the sandbox (`spawn EPERM`, exit 1). The same command reran with approved escalation: 83/84 passed, with one obsolete Settings-copy expectation failing. That expectation was updated. Later synthetic runs passed 93/93 and 97/97 as cases were added, followed by the final run below. No real network outage or database failure is inferred from the sandbox rejection.

The targeted `node --test server/test/conversations.test.mjs` initially passed 11/11 (exit 0). The full `node server/test/run.mjs` then passed 318/318 (exit 0). After adding the accepted in-flight logout case and preserving refusal follow-up context, the final backend run passed 319/319. Frontend refresh refinements afterward were verified by the final frontend/type/lint/export checks below; backend production code was unchanged after its final run.

| Final executed command, from repository root | Observed result |
|---|---|
| `node server/test/run.mjs` | PASS 319/319, exit 0; isolated fixtures, including mocked MongoDB startup/acceptance paths |
| `npm.cmd run typecheck` | PASS, exit 0 |
| `npm.cmd run lint` | PASS, exit 0 |
| `node --test server/test/conversation-client.test.mjs server/test/chat-client.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs` | PASS 98/98, exit 0 |
| `npm.cmd run export:web` | PASS, exit 0; 21 static routes exported to `dist/trail-web` |

Typecheck/lint/export also passed earlier during the batch. Final checks above are the relevant current evidence. Test commands requiring worker/subprocess permissions used approved escalation. Backend output contained the existing experimental TypeScript-strip warning; export reported NO_COLOR/FORCE_COLOR precedence warnings without failing. Some long passing logs were truncated, but final pass/fail totals and exit codes were observed. Static export does not prove rendered authenticated screens, browser/device behavior or a working live deployment.

### Limits and next checkpoint — not executed

This adds partial implementation evidence for FR-006, FR-009, FR-010 and FR-012, preserving source governance and private ownership; it does not amend the SRS or establish full acceptance. Each thread allows at most 100 messages/1 MiB. Completed exchanges persist; failed generations/unconfirmed local edits have no persistence guarantee. Historical citations remain snapshots, not current approval evidence. Formal retention/backups remain an open owner policy; no TTL deadline is introduced.

No Git operation, package installation, credential/configuration edit, live MongoDB read/write/index operation, migration, external AI/embedding call, institutional publication or phase advancement was performed. Actual Atlas connectivity/durability and rendered web/native checks are NOT TESTED; the isolated HTTP tests use loopback servers and synthetic data. No unrelated source edits were intended or needed.

**One bounded next checkpoint:** Owner restarts the backend (`npm.cmd --prefix server run dev`), refreshes the app, signs in as a real Student, asks one new general question, logs out, signs in as the same Student and opens Chat History. Confirm that conversation is present, reload once and confirm again; refresh Atlas `trail_db.conversations` to inspect the saved exchange. This requires the owner's configured live connection and was not executed here. Demo chats and previously discarded memory-only chats are excluded. Stop for the owner's acceptance decision rather than advancing phases automatically.

## Consistent Student sidebar and header (2026-12-07)

**Approved checkpoint and exact scope:** Owner requested a UI fix so the sidebar remains consistent when switching Student tabs, specifically University Information. Implemented one shared frame for the six resource sections, chat/history/profile/settings and My Concerns preview, with correct active state, desktop collapse and narrow-screen drawer. Updated affected navigation/design/implementation/bug/traceability/testing references. No backend/data, approval, concern-submission or phase change was made.

### Inspected/changed paths and purpose

Consulted AGENTS.md, CODE_STYLE.md, DESIGN.md, APP_FLOW.md, BUGS.md, existing testing/implementation/traceability references, current resource/desk/concern/root routes and handler fixtures. Checked legacy dashboard/ai-desk/explore aliases and existing root Student role/password/session protections. Read the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and [versioned Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router/) before frontend edits. No browser automation tool was available in the session tool discovery.

- `src/components/student-resource-layout.tsx:33`, `:44`, `:51`, `:63`, `:76`, `:104`, `:110`: shared frame, active resource/panel state, current-desk callbacks, six resource links plus concerns/assistant/account actions, common desktop rail/mobile drawer, safe-area header and optional content scrolling.
- `src/app/information.tsx:61`: always use this frame, including loading/error/empty/help states, while retaining category/session/date request logic and announcement board. Removed the standalone header/category strip and its unused styles.
- `src/components/student-desk.tsx:34`, `:78`: reuse the common frame, preserve local chat/account handlers, pending guards, composer clearing, scroll/keyboard behavior and citations. Removed its duplicate sidebar/header and associated styles; retained hover feedback used by chat/history controls.
- `src/app/ticket.tsx:13`, `:43`: reuse the frame around the current keyboard-aware temporary preview/edit UI. Removed its duplicate header; kept truthful non-submission wording, form validation and local-only state.
- `src/app/_layout.tsx:42`: native dark status-bar text for information/concern routes with the shared light header. Existing protected-route/session guards are unchanged.
- `server/test/ui-interactions.test.mjs:72`, `:155`, `:239`, `:265`, `:282`, `:318`, `:339`, `:1153`: mock the shared frame boundary when checking parent handlers; independently execute the real frame's handlers. Five new cases cover all resource sections/data, loading/retry retention, resource selection, responsive actions, delegated/pending chat behavior and concern preview continuity. Existing desk navigation tests now exercise its frame callbacks; real resource routing/logout remain tested on the shared frame.
- DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, REQUIREMENTS_TRACEABILITY.md, BUGS.md and this file: record the confirmed cause, new presentation, current evidence and outstanding rendered acceptance while retaining historical entries.

### Executed commands and actual results

Read-only inspection used bounded `Get-Content`, `Select-Object` and `rg` / `rg --files`; most commands returned exit 0, and some combined output was truncated by tool budgets. One initial Windows rg glob did not resolve `server/test/*.mjs`; bounded directory/file reads supplied the relevant tests. Used apply_patch for edits plus one bounded PowerShell ReadAllText/regex/WriteAllText edit, with exactly-one-match checks, to remove the duplicate StudentDesk shell and its styles. No general formatter, package installation or Git command ran.

Initial `npm.cmd run typecheck` failed (exit 1) because removed shell styles also contained the hover token still used by chat/history controls. Restoring that token corrected both references. Initial targeted lint passed. Then the final independent checks below ran, followed by static export:

| Command | Actual final outcome | Evidence limit |
|---|---|---|
| `node server/test/ui-interactions.test.mjs` | PASS 69/69, exit 0 | Synthetic hooks/JSX/services executing actual handlers; no browser/device rendering |
| `npm.cmd run typecheck` | PASS, exit 0 | TypeScript analysis |
| `npx.cmd eslint src/app/information.tsx src/app/ticket.tsx src/app/_layout.tsx src/components/student-resource-layout.tsx src/components/student-desk.tsx` | PASS, exit 0 | Changed implementation scope only |
| `npm.cmd run export:web` | PASS, exit 0; 21 routes exported to dist/trail-web | Compilation/static export; protected page output does not establish authenticated visual acceptance |

Final count/exit summaries were returned despite truncation of some inspection/test output. Existing Expo NO_COLOR/FORCE_COLOR warnings appeared. No backend suite, database operation, provider/email call, live authenticated browser, native device, screenshot, dependency install or background application launch was performed. Prior backend/test results below remain historical for this checkpoint.

### Findings, limits and next checkpoint

Confirmed the original implementation omitted the resource sidebar outside Announcements and maintained a different StudentDesk menu. Information now returns one stable frame for every section; selected section/panel drives highlighting instead of a hard-coded announcement selection. Synthetic checks cover section/category fidelity, help content, announcement periods/session response guards, loading/error/retry frame retention, desktop rail, mobile dismissal, current-item no-op, resource/account/logout routes, pending-answer guard, new-chat composer clearing, settings, chat citations/session handling and concern preview/edit wording. Chat/concern content keeps its own scroller to avoid nesting it inside the resource content scroller.

Partial alignment: NFR-001 navigation and NFR-002 presentation controls. NFR-010 device/browser acceptance and complete accessibility remain Not Yet Verified. No source/date/publication access gate, role, persistence, provider or official concern service was changed. User work and the earlier collection changes were preserved; no unauthorized action or phase advancement occurred. Browser automation was unavailable, so actual desktop/mobile appearance, keyboard focus, screen-reader navigation and authenticated route transitions remain manual verification items.

**Next bounded checkpoint — not executed:** reload the running web app, switch through University Information → Offices → Academic Calendar → Official Announcements and account/concern panels, and confirm the same sidebar/header with the correct active item. At a narrow width, open the menu, select a section and verify dismissal. My Concerns remains a temporary preview.

## Dedicated announcement collection (2026-12-07)

**Approved checkpoint and scope performed:** Owner explicitly selected a dedicated announcements collection inside trail_db. Implemented local source routing for new manual KBM announcements, legacy record compatibility, combined Manager/public reads, collection-aware lifecycle operations, conflict rejection, two startup index definitions, isolated verification and materially affected documentation. Existing records were not relocated. This changes storage only; the earlier missing-notice report still has no confirmed cause for the owner's actual record. No phase advancement is claimed.

### Files inspected or changed

Read AGENTS.md, CODE_STYLE.md and relevant database/implementation/API/security/design/flow/RAG/decision/change/traceability/testing references, then inspected the Office source/publication/removal/deletion services, source catalog/retrieval/file paths, Mongo initializer, API routes, client list contract and existing fixtures. No frontend implementation changed; no Expo API assumption or new dependency was needed.

- `server/src/db/office-knowledge-store.mjs:12`, `:34`, `:40`, `:48`, `:68`, `:91`, `:102`: route new creates to announcements, resolve existing identities inside the existing Office transaction, reject cross-store collisions, reuse exact lifecycle services and cap combined lists at 100.
- `server/src/db/knowledge-store.mjs:123`, `:157`, `:165`, `:322`, `:350`: let public reads and source/cached/file validation resolve both collections; keep transaction-scoped Manager stores bound to one physical source collection. Reads remain bounded to 500 per source collection and 1,000 associated versions. Shared immutable versions and chunks retain their established identity and gates.
- `server/src/db/mongo.mjs:80`: request announcement Office/list and category/eligibility indexes during normal connection initialization. Mocked startup/harness tests cover initialization; no live index operation was executed.
- `server/test/helpers/memory-knowledge.mjs:66`, `:72`: model activation failures for either source collection without weakening rollback tests.
- `server/test/announcements.test.mjs:29`, `:96`, `:117`, `:132`, `:146`, `:164`, `:176`, `:288`: assert physical source separation; mixed old/new/ordinary records; current Office restrictions; staged-version/parent rollback; versions, Trash, restoration and removal audit; ambiguous-ID rejection; and actual loopback KBM create/publish/public-list HTTP flow using injected synthetic dependencies. Existing period/withdrawal/cache/file tests now exercise the dedicated source collection.
- README, DATABASE, API, IMPLEMENTATION, SECURITY_PRIVACY, RAG_KNOWLEDGE_BASE, DESIGN, APP_FLOW, DECISIONS, CHANGE_REQUESTS, REQUIREMENTS_TRACEABILITY and this file: update storage descriptions and preserve earlier decisions/history. No environment, package, frontend implementation, live migration or AGENTS change was made.

### Commands and actual results

Read-only inspection used bounded `Get-Content`, `Select-Object`, `Select-String`, `rg` and `rg --files`; commands returned exit 0, with some combined output truncated by tool limits. Source/document edits used apply_patch. The initial 11 announcement tests passed after routing changes. Six added storage cases initially passed 16/17: a mixed-record retrieval fixture changed titles so the query scored below the established relevance threshold. Restoring the synthetic query terms to those titles corrected the fixture; no retrieval threshold was weakened.

| Command, in verification order | Observed result | Limit |
|---|---|---|
| `node server/test/announcements.test.mjs` after the added cases | PASS 17/17, exit 0 | Transactional memory/loopback fixtures only |
| `node server/test/run.mjs` from repository root, approved outside sandbox for existing subprocess checks | PASS 307/307, exit 0 | Isolated full backend regression; no live harness invocation |
| `node server/test/announcements.test.mjs` after extending the existing HTTP case to create and publish through KBM endpoints | PASS 17/17, exit 0 | Confirms private-before-publication and dedicated storage via existing API contract |
| `node --check` for office-knowledge-store.mjs, knowledge-store.mjs and mongo.mjs | PASS, no diagnostics, combined command exit 0 | Syntax only |
| `node server/test/ui-interactions.test.mjs` | PASS 64/64, exit 0 | Existing synthetic handler checks; not rendered browser/native acceptance |

The full runner imported the tests before the later HTTP assertion extension; final targeted checking independently verifies that extension against the unchanged implementation. Final runner count/exit summaries were returned despite truncation of some intermediate test output. The existing Node experimental TypeScript-stripping warning appeared. No frontend typecheck, lint or export was repeated in this backend-only checkpoint; earlier results below remain historical.

### Findings, boundaries and remaining work

New announcement source records are separated, while knowledge_versions and knowledge_chunks remain shared. Existing records in knowledge_sources are read and managed in place; no move/copy/backfill/delete was performed against live storage. Startup index setup or the first new live save materializes the collection when the owner runs the updated backend. Tests verify create/edit/version/restore/publication/withdrawal/date/cached/file/Trash/removal behavior using the existing gates and Office transaction. Colliding source IDs cannot select another Office's shared version data.

This supplies partial evidence for FR-003, FR-014, FR-031, FR-032 and FR-035 and supersedes the earlier shared-source storage decision only. It does not change approval authority, SRS clauses, source provenance, provider restrictions or date eligibility. No real MongoDB connection, migration/index execution, institutional publication, account change, provider/email/Git operation, background application launch, dependency installation or unauthorized action was taken. Existing unrelated work was preserved. Browser/Atlas durability and the earlier owner's empty Student list remain Not Yet Verified; published status/dates and actual API data are still needed for that specific diagnosis.

**Next checkpoint recommendation — not executed:** restart the backend if watch mode has not reloaded it, save a clearly labeled private test announcement through the assigned KBM account, and refresh Atlas trail_db → announcements to locate its title. Existing notices stay in their original collection. Exercise Student visibility only for intentionally authorized publication data within its effective period; share the published status/dates if the earlier notice remains absent.

## Manual KBM announcements and student layout (2026-12-07)

**Approved checkpoint and scope performed:** Implemented the accepted manual KBM announcement and supplied Student layout proposal locally: typed announcement fields, required supported topic metadata, search, issue-month/year filter, topic/date cards, full details and working resource navigation. Existing Office scope, saved-version publication, effective dates, withdrawal and ordinary knowledge-document import remain. No phase advancement or live acceptance is inferred.

### Inspected and changed files

Consulted the root AGENTS.md, CODE_STYLE.md, routed frontend/backend/persistence/security/RAG/requirements references and affected implementation/tests. Read the exact [Expo v57 reference](https://docs.expo.dev/versions/v57.0.0/) and versioned Router documentation before frontend edits. No nested AGENTS.md appeared in the bounded src/server search. README/PROJECT_PLAN/BUGS were checked for affected announcement descriptions; no new application defect or phase change was established.

- `server/src/announcements.mjs:2`, `server/src/db/knowledge-store.mjs:15`, `:53`, `:230`, `:553`, and `server/src/knowledge.mjs:42`: supported topic validation, source/version propagation and safe public projection. Older dated releases keep a neutral label; untagged historical snapshots remain viewable without being restored as new incomplete drafts.
- `src/services/announcements.ts:2`, `src/services/knowledge.ts:40`, `:68`, and `src/services/chat.ts:10`: topic display configuration and response/input typing.
- `src/app/knowledge-source-management.tsx:236`, `:267`, `:315`, `:682`, `:708`, `:728`: typed announcement mode, explicit topic selection, import exclusion and preserved save/preview/publication actions.
- New `src/components/announcement-board.tsx:21` and `student-resource-layout.tsx:20`: searchable/filterable current cards, bounded full details, responsive resource sidebar/drawer and existing account/chat/resource actions.
- `src/app/information.tsx:62`, `src/components/student-desk.tsx:44`, and `desk-icon.tsx:4`: integrate the board while preserving date/session rules, validate requested existing panels and extend the existing native icon system.
- `server/test/announcements.test.mjs:29`, `:42`, `:57`, and `server/test/ui-interactions.test.mjs:155`, `:181`, `:213`, `:235`, `:248`: topic persistence/legacy/version tests and real handler checks using synthetic JSX/services. The harness supports component props and proper default-export mocks.
- README, API, DATABASE, DESIGN, APP_FLOW, IMPLEMENTATION, SECURITY_PRIVACY, REQUIREMENTS_TRACEABILITY, DECISIONS, CHANGE_REQUESTS, RAG_KNOWLEDGE_BASE and this file: synchronize materially affected behavior while preserving earlier history. No AGENTS, package, environment, schema/index or migration changes were needed.

### Commands and observed outcomes

Read-only inspection used `rg`, `rg --files` and bounded PowerShell `Get-Content` reads. Edits used apply_patch; one bounded PowerShell read/replace/write corrected unavailable Typography/StyleSheet references in the two new components. Relevant development checks ran initially, fixes were applied, then affected checks were repeated. The final backend regression ran concurrently with frontend checks; the final export and handler checks followed the navigation fix.

| Command | Final observed result | Evidence limit |
|---|---|---|
| `node server/test/announcements.test.mjs` | PASS 11/11, exit 0 | Isolated transactional memory fixtures and loopback HTTP; no live MongoDB |
| `node server/test/run.mjs` from repository root, approved outside sandbox | PASS 301/301, exit 0 | Existing isolated backend/subprocess regression; no live harness invocation |
| `node server/test/ui-interactions.test.mjs` | PASS 64/64, exit 0 | Synthetic hooks/JSX executing actual handlers, not browser rendering |
| `node server/test/announcement-dates-ui.test.mjs` | PASS 3/3, exit 0 | Philippine date and midnight rules |
| `npm.cmd run typecheck` | PASS, exit 0 | TypeScript static analysis |
| `npx.cmd eslint` on information, knowledge-source-management, announcement-board, student-resource-layout, student-desk, desk-icon, announcements, knowledge and chat TS/TSX files | PASS, exit 0 | Bounded lint scope |
| `npm.cmd run export:web` | PASS, exit 0; 21 routes to dist/trail-web | Static compilation/export; no authenticated visual acceptance |

Initial TypeScript checks caught nonexistent bodySmall/absoluteFillObject references; existing typography and explicit backdrop positioning corrected them. Initial UI checks passed 58/60 because new default-import test mocks lacked __esModule; correcting the mocks resolved both. New backend legacy checks initially used an undefined version.id instead of _id (10/11) and then expected 400 instead of the existing duplicate-release 409 (10/11); corrected assertions additionally verify missing-topic saves return 400. Lint caught synchronous setState in the new route effect; route-dependent state now resets conditionally during rendering and known-panel navigation is tested. Final checks above pass. Some large tool outputs were truncated; final count/exit summaries were returned. Existing Node experimental TypeScript and Expo NO_COLOR/FORCE_COLOR warnings appeared.

### Findings and remaining limits

Tests cover supported/missing/invalid topics, source/version storage, published-topic isolation, restoration, neutral legacy display, required correction before new saves, no private draft retrieval, preserved date/Office/withdrawal rules, topic/content/Office search, month/year distinction, detail refresh/filter/removal closure, empty/error/retry/loading states, compact drawer and real existing panel/resource/logout navigation. Screenshot notices are not seeded and the first-card highlight is presentation, not stored priority.

Alignment remains partial evidence for FR-003, FR-014, FR-031, FR-032 and FR-035. Existing owner-approved Office manual-publication authority remains; no new approval policy, provider processing or evidence guarantee is introduced. Browser automation tools were unavailable, so rendered browser/native layout, keyboard/focus behavior and live MongoDB durability remain Not Yet Verified. No live database/provider/email/Git operation, account change, institutional publication, package installation or unauthorized action occurred. Existing unrelated work was preserved.

**Next checkpoint recommendation — not executed:** sign in as an assigned KBM, use New announcement to type a harmless private test notice, choose its topic and complete valid dates/reference, preview, save and reopen the draft. Review the Student layout at desktop/mobile widths using only intentionally authorized publication data.

## Office announcement workflow (2026-12-07)

**Approved scope and evidence:** Owner accepted the proposed Office-scoped create/edit/preview/publish/withdraw/student-view announcement workflow. Implemented locally using existing manual sources, version history, Office transactions and publication gates; ran isolated tests/build checks and updated materially affected references. No phase advancement, real institutional publication or live-service acceptance is inferred. Existing document-import work and unrelated files were preserved. No dependency/package, environment-file, schema/index or migration change was needed.

### Files inspected/changed and purpose

Consulted AGENTS.md and CODE_STYLE.md, relevant design/flow/API/implementation/database/security/RAG references, decisions/change requests, requirements and current source/publication/retrieval/UI/test code. Consulted the exact [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/) before frontend edits. No nested AGENTS.md was found in the bounded src/server search.

- `server/src/announcements.mjs:4`, `:9`, `:23`, `:35`: identifies the category, validates real date-only periods, derives the Philippine day and checks current eligibility.
- `server/src/db/knowledge-store.mjs:35`, `:175`, `:190`, `:386`, `:472`, `:708`: validates saved dates, derives Manager status, uses immutable public metadata and excludes future/expired/invalid announcement evidence from public lists/chunks/cache/file reads.
- `server/src/db/office-knowledge-store.mjs:54`, `:84`, `:86`: resolves issuer from the verified assigned Office within the existing source transaction, preserving role/scope/revision authority. Store and publication clocks are shared.
- `server/src/db/publication-store.mjs:56` and `server/src/app.mjs:54`: validate issue/current-end eligibility at release and share the API clock with knowledge/Office stores. Existing endpoint contracts are reused.
- `src/services/announcements.ts:4`, `:11`, `:23`, `:30`: frontend date validation, current-period filtering and next Philippine-midnight refresh timing.
- `src/services/knowledge.ts:36`, `:67`: optional Manager date/status and draft date types; no new transport or credentials.
- `src/app/knowledge-source-management.tsx:204`, `:629`, `:681`, `:733`: New announcement action, guarded dated draft, bounded preview, Office/category identity, publication/withdrawal labels and truthful success wording.
- `src/app/information.tsx:35`, `:45`, `:90`: uses the existing Official announcements section with current-date filtering, issue-date ordering, refresh, current badges, midnight/focus reads and rejection of old-session results.
- `server/test/announcements.test.mjs`, `server/test/announcement-dates-ui.test.mjs`, `server/test/ui-interactions.test.mjs`, `server/test/run.mjs:21`: new backend/date/actual-handler cases and existing regression integration.
- API.md, DATABASE.md, DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, SECURITY_PRIVACY.md, RAG_KNOWLEDGE_BASE.md, REQUIREMENTS_TRACEABILITY.md, DECISIONS.md, CHANGE_REQUESTS.md and this file: implementation contracts, owner-approved scope and evidence limits. Original SRS/decision history remains intact.

### Commands, outcomes and execution limits

Read-only Get-Content/rg inspection preceded implementation, targeted verification, then full regression/export checks. Some read/test output was truncated by tool output limits; final counts and exits were observed. No Git commands, package installation, live database inspection/write, service startup, email, AI/embedding provider or real document operation ran. Temporary HTTP test listeners use loopback and close after synthetic in-memory tests.

| Command | Observed outcome | Boundary |
|---|---|---|
| `node server/test/announcements.test.mjs` | Final PASS, 8/8, exit 0 | Synthetic Office/source/version services, real transaction double and loopback HTTP; no real MongoDB |
| `node server/test/ui-interactions.test.mjs` | Final PASS, 60/60, exit 0 | Actual handlers with isolated hooks/services; five new announcement cases in addition to the earlier 55 |
| `node server/test/announcement-dates-ui.test.mjs` | PASS, 3/3, exit 0 | Real frontend date helper with explicit leap-day, inclusive-boundary and midnight fixtures |
| `npm.cmd run typecheck` | Final PASS, exit 0 | TypeScript only |
| `npx.cmd eslint src/app/knowledge-source-management.tsx src/app/information.tsx src/services/knowledge.ts src/services/announcements.ts` | Final PASS, exit 0 | Targeted frontend lint |
| `node server/test/run.mjs` from project root, outside sandbox | Final PASS, 298/298, exit 0; also passed before final API-clock alignment | Existing isolated backend regression plus eight new announcement cases; outside sandbox permits existing Node subprocess checks |
| `npm.cmd run export:web` | Final PASS, exit 0; 21 static routes exported to dist/trail-web | Compilation/static rendering, not authenticated browser/device acceptance; existing NO_COLOR/FORCE_COLOR warnings |

Initial announcement tests passed 7/8: a new assertion expected an empty knowledge_chunks collection to have already been opened; accepting an absent collection as zero rows corrected that test fixture assumption. Initial TypeScript checking caught the demo/live entry union's missing optional date shape; a typed common entry list corrected it. One new UI assertion expected a StatusBadge label to appear as rendered text despite the mock retaining it in props; checking the actual label prop corrected that assertion. Its failed test also retained the midnight timer because cleanup followed the assertion. The new student tests now register unconditional teardown and distinguish pending responses for replacement sessions. The final handler run passes and exits normally.

To stop that single hung test run, `Get-CimInstance Win32_Process` filtered for the exact UI test command initially failed with Access denied (exit 1). Approved outside-sandbox inspection identified PID 1784 as that test; approved `Stop-Process -Id 1784` completed with exit 0. The old test session ended with exit 1. No application API/Expo process was stopped. The corrected runs have no retained test listener/timer. Existing Node experimental TypeScript-stripping warnings were observed in the backend suite.

### Covered behavior and remaining limits

Backend cases cover required/invalid/leap/reversed dates, server-derived issuer and Office ownership, role denial, private draft exclusion and no prepublication chunks, exact-version publication, withdrawal reason/history and revocation, scheduled/expired Manila boundaries, no automatic expiry writes, cached and legacy candidate exclusion, original published dates surviving private edits, restoration, revoked assignment, indexing rollback, file-read expiry, API date-clock consistency and expiry during answer generation. Frontend checks cover explicit preview/save, readonly issuer/category, invalid dates preserving edits, unsaved-change decisions, withdrawal confirmation, current-only/newest-first student entries, prior-session rejection, retry/empty wording and midnight calculation. Existing document import, source version/Trash/deletion and authentication/UI regression cases passed.

Requirements alignment is partial evidence for FR-003, FR-014, FR-031, FR-032 and FR-035, not full SRS acceptance. This category remains within the existing owner-approved Office manual-publication override; no independent reviewer record or new source format is fabricated. Existing time-sensitive AI evidence/freshness safeguards remain stricter than appearing in the list. No providers were enabled or contacted.

No rendered browser/native check or live MongoDB durability test ran; browser automation tools were unavailable. Old category=Announcements records missing valid complete dates are now excluded from current Student use without migration or inferred dates. Already delivered information is not recalled by withdrawal/expiry. Original file storage and notifications remain deferred. No unauthorized actions or phase advancement occurred.

**Next checkpoint recommendation — not executed:** as an assigned KBM, create a harmless private announcement with valid Philippine issue/start/end dates, inspect its preview, save it, then reload and reopen that draft. Student visibility/withdrawal should be manually exercised only with separately intended, authorized test publication or approved institutional content.

## KBM document text import (2026-12-07)

Authorized checkpoint: local PDF/Word text import for assigned Knowledge-Base Managers, associated isolated verification and affected documentation. No phase advancement or live-service acceptance is claimed. The previous layout changes and unrelated existing lockfile edits were preserved. Inspected the existing API, Office store, extraction helper, API/session client, draft editor, test doubles, project governance/style/design/security/flow/implementation/traceability references, and exact Expo v57 DocumentPicker/FileSystem documentation before implementation.

### Changed files and purpose

- `server/src/ingestion/document-upload.mjs:10`, `:32`, `:54`: strict upload validation, read-only Office authority checks and bounded/cancellable worker execution.
- `server/src/ingestion/document-worker.mjs:9`, `:59`: guarded ZIP expansion and plain-text PDF/Word conversion, with no retained original or external provider processing.
- `server/src/app.mjs:165`: authenticated preview route, per-Manager limit and post-parse authority recheck.
- `server/package.json:20` and `server/package-lock.json`: Mammoth/yauzl parser dependencies and their resolved dependency graph.
- `src/services/document-import.ts:24` and `src/services/knowledge.ts:9`: web/native picker adapter and existing authenticated API transport.
- `src/app/knowledge-source-management.tsx:217`, `:248`, `:654`: preview/import controls, explicit application and cancellation/stale-result protection; normal save/provenance/publication contracts retained.
- `server/test/document-upload.test.mjs`, `document-import-ui.test.mjs`, `ui-interactions.test.mjs`, and `run.mjs:19`: synthetic byte extraction, unsafe-input/authority/lifecycle/HTTP tests, picker-adapter and actual screen-handler checks.
- API, design, application flow, implementation, security/privacy, traceability and testing references: document implemented limits and distinguish text import from binary attachment storage or new publication authority.

### Commands and observed results

The install and targeted checks preceded broader regression/export checks. No live startup, migration, provisioning, Git synchronization, institutional-file upload, MongoDB connection or AI/embedding request was executed.

| Command | Observed result | Evidence boundary |
|---|---|---|
| `npm.cmd --prefix server install mammoth yauzl` | Initial sandbox ENOTCACHED; approved retry PASS, exit 0; 25 packages added | Installs backend parsers; no application startup |
| `npm.cmd --prefix server audit --json` | PASS, exit 0; zero vulnerabilities in that audit result | Install had initially printed one high finding; subsequent audit reported none; no audit-fix command ran |
| `npm.cmd run typecheck` | PASS, exit 0, including final native cleanup guard | TypeScript only |
| `npx.cmd eslint src/app/knowledge-source-management.tsx src/services/document-import.ts src/services/knowledge.ts` | PASS, exit 0 | Targeted lint only |
| `node --test server/test/document-upload.test.mjs` | PASS, 9/9, exit 0 outside sandbox | Actual synthetic PDF/DOCX parsing; HTTP uses loopback and in-memory Office data; no real database/providers |
| `node server/test/document-import-ui.test.mjs` | Final PASS, 3/3, exit 0 | Real adapter with fake browser/Expo APIs, including cache traversal/original-file protection; no device picker |
| `node server/test/ui-interactions.test.mjs` | Final PASS, 55/55, exit 0 | Actual handlers with isolated hooks/services; four new import tests; no rendered UI |
| `node server/test/ui-controls.test.mjs` | PASS, 9/9, exit 0 | Existing shared controls with fake platform primitives |
| `npm.cmd --prefix server test` | Sandbox: 286/290, exit 1; approved retry: 289/290, exit 1 | First run had four subprocess restrictions; retry exposed an existing root-relative test path, described below |
| `node server/test/run.mjs` from repository root, outside sandbox | PASS, 290/290, exit 0 | Full isolated backend regression runner, including all nine upload cases |
| `npm.cmd run export:web` | PASS, exit 0, 21 routes exported to `dist/trail-web` | Web compilation, not authenticated browser acceptance; existing NO_COLOR/FORCE_COLOR warnings |

Initial standalone parser execution ended with exit 1 after two passes without a detailed failure; the subsequent sandbox `node --test` attempt explicitly reported spawn EPERM. Approved outside-sandbox parser tests passed. An initial UI run passed 54/55 because the new test searched for Save draft while the existing busy label is Working…; correcting that test label gave 55/55 without changing the screen behavior.

The remaining `npm --prefix server test` failure is in unchanged `acceptance-harness.test.mjs:184`: its subprocess imports `./server/acceptance/cli.mjs` relative to process cwd. Running inside `server` produces a nonexistent `server/server/acceptance/cli.mjs` path. The same full runner passes from the repository root. This test invocation issue was documented, not repaired as unrelated feature work. Some tool output was truncated, but completion counts, exit codes and the failing path were observed. Node also emitted its existing experimental TypeScript-stripping warning.

Coverage includes PDF/Word real bytes, mismatched file signatures/MIME/base64/unknown fields, unsupported `.doc`, malformed/empty files, macro/DTD/NUL-bearing XML rejection, expanded ZIP/text limits, deadlines, in-flight cancellation and parser concurrency, absent/inactive/ambiguous Office authority, reassignment during processing, auth-first handling, preview rate limits and absence of database writes. UI checks cover explicit apply/save, preserved metadata/unsaved text, picker cancellation, parser errors, discard, new-import races, Office mismatch and session/unmount invalidation.

Limits: no live MongoDB or rendered browser/native check ran, and no real institutional material was processed. The endpoint imports text into an existing manual draft; it does not persist a PDF/Word attachment, create public download links, perform OCR or establish full FR-027 acceptance. Existing required provenance and publication/retrieval safeguards remain in force; no SRS wording or phase status changed. No unauthorized operations were taken.

**Next checkpoint recommendation — not executed:** restart the existing API, reload the frontend as an assigned KBM, and manually inspect preview/discard/apply with a harmless synthetic PDF and `.docx`. A live save should use an explicitly intended test draft and verified official provenance.

## Knowledge Source Management layout correction (2026-12-07)

Scope: owner-requested presentation changes to `src/app/knowledge-source-management.tsx` and the corresponding design/testing notes. Existing unrelated `server/package-lock.json` edits were preserved. The Expo v57 reference and project code/design instructions were read before editing. No accounts, environment settings, database records, backend behavior or provider configuration were changed.

| Command | Actual result | Evidence boundary |
|---|---|---|
| `npm.cmd run typecheck` | PASS, exit 0 | Project TypeScript checks |
| `node node_modules/eslint/bin/eslint.js src/app/knowledge-source-management.tsx` | PASS, exit 0 | Targeted screen lint |
| `node server/test/ui-interactions.test.mjs` | Final PASS, 51/51, exit 0 | Existing synthetic screen/handler checks, including narrow/wide panel configuration, Office changes, unsaved edits, publication, Trash and history; no real services |
| `npm.cmd run export:web` | PASS, exit 0; 21 static routes exported to `dist/trail-web` | Web compilation/static export, not authenticated browser rendering; only existing NO_COLOR/FORCE_COLOR environment warnings |
| `git diff --check` | PASS, exit 0 including documentation edits | Whitespace check only |

The first interaction run passed 48/51: three assertions expected the original `Assigned Office:` label. Restoring that wording within the new Office summary resolved all three without changing tests or request handlers. Browser automation tools were unavailable in this session; live authenticated rendering, zoom, touch keyboards and screen-reader behavior were not verified. No new implementation-mirroring tests were added. Manual next check: reset browser zoom with Ctrl+0, reload the existing workspace, and inspect the toolbar, source list/editor and narrow-screen wrapping without submitting or deleting data.

## P01B-LIVE-MONGODB-HARNESS-01 (2026-12-03)

Implemented the future harness and ran mocked/unit verification only. No real MongoDB client connected; no instance/API/browser was launched; no real records, indexes or files were created/deleted by acceptance scenarios. The earlier DESIGN ONLY plan below is historical and is superseded by this implemented, unexecuted-live harness.

### Future invocation — separate authorization required

Use a clean PowerShell process, with NODE_OPTIONS and all GEMINI_*, OPENAI_* and RESEND_* settings absent. Do not use .env loaders, IDE envFile settings, existing normal start/dev/provision scripts or Node preloads. Do not run the following during this implementation checkpoint. The approved isolated MongoDB must already have been separately started and initialized; the harness cannot start/bootstrap it or create its directory.

```powershell
$env:NODE_ENV = 'development'
$env:MONGODB_TARGET = 'local-acceptance'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true'
$env:MONGODB_DATABASE = 'trail_db'
$env:PORT = '3001'
$env:MONGODB_SEED_DEMO = 'false'
$env:KNOWLEDGE_DEMO_ENABLED = 'false'
$env:SOURCE_REFRESH_ENABLED = 'false'

# Separately authorized READ-ONLY identity inspection:
& 'C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe' server/acceptance/cli.mjs --execute --mode preflight --data-directory 'C:\Users\Rensel\AppData\Local\TRAIL-Acceptance\P01B-LIVE-MONGODB-ACCEPTANCE-01\data'

# Only after separate authorization for indexes, synthetic fixtures and lifecycle deletion tests:
& 'C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe' server/acceptance/cli.mjs --execute --mode scenarios --allow-fixtures --data-directory 'C:\Users\Rensel\AppData\Local\TRAIL-Acceptance\P01B-LIVE-MONGODB-ACCEPTANCE-01\data'
```

Equivalent package entry: `npm --prefix server run test:acceptance -- <same explicit arguments>`, only when the installed Node executable is correctly resolved. The direct executable above avoids the previously observed Node shim issue. Bare invocation or import does not execute acceptance. PORT=3001 remains required by the shared profile although this harness opens no HTTP listener.

Read-only preflight checks: validate exact config and opt-ins; resolve the fixed canonical directory; connect directly only to 127.0.0.1:27018; run hello/getCmdLineOpts/replSetGetConfig with timeouts; verify database trail_db, single-member trailAcceptance01, writable primary, loopback server binding/member address and matching storage.dbPath; then close. A localhost replica-set member name is allowed while the client URI and server bind address remain literal 127.0.0.1. Denied inspection privileges or mismatches fail closed. Do not use normal connectMongo initialization as the first probe.

Fixture mode repeats identity checks, refuses any populated trail_db collection, initializes existing indexes on the same client, verifies requested index definitions, rechecks identity/emptiness, then executes the synthetic scenarios. Keep exclusive control of this instance throughout; concurrent unrelated clients are outside the guarantee. No automatic index repair, fixture resume or cleanup occurs. A failure can leave created indexes or committed fixture records; retain the emitted identifier manifest, stop, and request separately authorized investigation.

### Scenario coverage and expected evidence

| Area | Prepared assertion/evidence | Remaining live/manual boundary |
|---|---|---|
| Identity/indexes | Exact identity record; count of verified startup index definitions; no writes on identity failure | Actual Community Server/driver permissions and index behavior |
| Accounts | One Admin, two Students, two Managers; generated temporary passwords; initial change gate; old-session revocation; role denial | Browser role login and recovery forms; no credentials printed or retained for later browser reuse |
| Offices/assignments | Two Offices, active assignment uniqueness, idempotency, handoff/history, status synchronization | Real unique-index transaction conflicts |
| Transactions | Deliberate exception after an Office write and after publication chunk insertion; rollback assertions | Real replica-set commit/abort; process/network failure and unknown commit outcomes |
| Drafts/versions | Create/edit/restore; old snapshot deletion; Trash/undelete; private draft permanent deletion | Rendered forms, version viewer and Save/Discard/Cancel |
| Publication | Exact saved version, one concurrent release winner, private revision isolation, unpublish/republish and stale-candidate rejection | Real BSON/chunk persistence and deterministic two-client interleavings |
| Retrieval/documents | Actual in-process API handler with real store/session methods; Student chat sources; anonymous file bytes/headers; withdrawal and missing-current-file rejection | Real HTTP/browser citation download, refresh and cached-client behavior |
| Removal | Exact source-linked versions/chunks removed, unrelated retained publication; no old document or catalog retrieval | Live physical removal/retention; backups and already downloaded bytes are outside scope |
| Restart | Retained source/Office/version/revision/generation receipt plus exported read-only verifyPersistenceReceipt | Separate owned-process restart and repeated identity preflight; no automatic restart command |

All names/content are marked ACCEPTANCE ONLY with the run UUID; emails use example.test. The official-reference URL is a validation fixture only, is never fetched, and makes no assertion of university approval. Fixture file bytes are synthetic text attached before publication, not a new upload pipeline. Passwords/tokens stay in memory and existing database hashes; evidence includes only allowlisted stage outcomes and collection/key/IDs. Identifiers may represent rolled-back insert attempts. Console capture is not a guaranteed durable journal after abrupt termination. Never infer that every listed identifier exists or blindly delete by Office/name/title.

Cleanup remains unimplemented and separately authorized: only individually verified synthetic manifest records may be removed. No dropDatabase, global delete, replica-set changes, Windows service stops, production failpoints or directory deletion. A second scenario run intentionally refuses retained data; inspect the first result rather than rerunning blindly. Browser checks require a separately approved credential handoff/new synthetic provisioning plan, since harness secrets are not printed. A restart check must use the retained receipt after another successful identity gate; do not rerun fixture insertion to claim persistence.

### Automated verification in this checkpoint

Commands were run from the repository root with installed Node.js v22.23.2 (`C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe`, abbreviated as `node`). No environment-file argument was used.

| Check | Command/scope | Final observed result | Exit |
|---|---|---|---|
| Focused mocked harness | `node --test --test-reporter=spec server/test/acceptance-harness.test.mjs server/test/acceptance-scenarios.test.mjs` | 15/15 PASS; 0 failures/skips | 0 |
| Full isolated backend | `node server/test/run.mjs` in a sanitized child process | 281/281 PASS; 0 failures/skips; 49.7 seconds | 0 |
| Frontend regression | `node --test --test-reporter=spec server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/chat-client.test.mjs` | 66/66 PASS; 0 failures/skips | 0 |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | PASS, no diagnostics | 0 |
| ESLint | `node node_modules/eslint/bin/eslint.js src server/acceptance server/test/acceptance-harness.test.mjs server/test/acceptance-scenarios.test.mjs server/test/run.mjs --no-cache` | PASS, no diagnostics | 0 |
| Backend/harness syntax | `node --check` on all `.mjs` from `rg --files server/src server/acceptance -g '*.mjs'` | 30/30 PASS | 0 |
| Changed test syntax | `node --check` on acceptance-harness.test.mjs, acceptance-scenarios.test.mjs and run.mjs | 3/3 PASS | 0 |

Initial focused runs passed 12 harness groups and 2 scenario groups. An initial lint run failed with 4 no-undef diagnostics for a missing explicit Buffer import (exit 1); the import was added, and final lint passed. Review added an asynchronous option-mutation regression, then the final focused run passed all 15 groups. The full backend runner was executed once after these changes. Backend output was limited to final totals and any failing blocks (none); totals/exit were observed. The child inherited only OS essentials plus synthetic hostile MongoDB/provider/demo configuration, which the existing test isolation helper clears before imports. The existing TypeScript-stripping experimental warning is informational. Counts overlap and must not be summed as unique tests.

Unit tests inject every database connection, trap real MongoClient.connect/external fetch in scenarios, and prove module imports/normal runner do not launch live acceptance. Identity variants, empty-database refusal, missing index refusal, pre-write identity rechecks, read-only option immutability, fixture tagging/secret-free evidence and failure paths are covered. The 8 lifecycle stages run against transactional memory, including synthetic rollback and concurrent calls; no real command, index or fixture write occurred. These checks cannot establish real MongoDB, browser rendering, socket downloads, filesystem ownership, restart durability or production readiness. All live/rendered acceptance remains NOT TESTED.

## P01B-LIVE-MONGODB-CONFIG-01 (2026-12-03)

Executed with installed Node.js v22.23.2 from repository root. Commands below abbreviate `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` as `node`. No environment-file arguments were used.

| Check | Command/scope | Observed result | Exit |
|---|---|---|---|
| Focused configuration | `node --test --test-reporter=spec server/test/config.test.mjs server/test/acceptance-config.test.mjs` | 23/23 PASS; no failures/skips | 0 |
| Full isolated backend | `node server/test/run.mjs` in a sanitized child environment | 266/266 PASS; no failures/skips; approximately 133.3 seconds | 0 |
| Frontend regression | `node --test --test-reporter=spec server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/chat-client.test.mjs` | 66/66 PASS; no failures/skips | 0 |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | PASS, no diagnostics | 0 |
| ESLint | `node node_modules/eslint/bin/eslint.js src server/src/config.mjs server/src/server.mjs server/src/db/mongo.mjs server/src/acceptance.mjs server/src/auth/provision.mjs server/test/acceptance-config.test.mjs server/test/config.test.mjs server/test/run.mjs --no-cache` | PASS, no diagnostics | 0 |
| Backend syntax | `node --check` for every `.mjs` from `rg --files server/src -g '*.mjs'` | 26/26 PASS | 0 |
| Changed test syntax | `node --check` on acceptance-config.test.mjs, config.test.mjs and run.mjs | 3/3 PASS | 0 |

Order: inspect instructions/configuration/launchers, implement the profile and isolated boundaries, run focused configuration tests first, then the complete isolated backend plus frontend/type/lint checks, and syntax checks. All executed tests/checks passed. Full-backend output was intentionally limited to final totals and any failures (none); totals and exit codes were observed. Existing experimental TypeScript-stripping warnings are informational. Counts overlap and must not be summed. Fourteen new acceptance test groups are registered in the ordinary runner, using development-valued config fixtures while actual NODE_ENV=test profile selection is rejected.

The full backend child received only OS/path/temp values and synthetic hostile inherited service values; the runner clears service configuration before imports. Standalone configuration suites now also isolate inherited settings. New valid connection cases inject a client/index double, valid API startup cases inject fake listen/process handlers, and valid launcher dispatch injects a spawn double. CLI subprocesses use deliberately invalid acceptance settings and reject before connection/API startup/password input. Thus no valid live acceptance launcher, real MongoDB client connection, live HTTP application backed by MongoDB, provider call, mongod/mongosh, Chrome, seed, migration or cleanup was executed. Frontend tests remain synthetic hook/JSX/service evidence, not rendered browser acceptance.

New coverage includes exact URI/query-option validation; production/test/missing-environment rejection; wrong ports/replica sets/databases/hosts and approved Atlas URI masquerading; duplicate/encoded/extra options and credentials; mandatory false flags and port; provider/preload rejection without value disclosure; loopback binding and preserved ordinary Local/Atlas/default binding; validation before connection/API construction; immutable acceptance runtime configuration; injected-client index initialization with no seeding/DNS override; safe failure/close behavior; acceptance fallback denial even with forged opt-in; guarded bare-Node launcher dispatch/exit propagation; rejected CLI entry points; and legacy env-file scripts remaining unchanged.

### Future controlled live harness — DESIGN ONLY

No real-database fixture writer, test runner or cleanup tool was implemented. The new acceptance.mjs is a guarded process launcher, not a live acceptance harness. A proposed future location is `server/acceptance/`, outside normal test discovery, with no import/registration in `server/test/run.mjs`. It must default to no connection and require an explicit execution option plus separate owner authorization. Do not repoint the mocked runner at MongoDB.

| Gate/stage | Required future behavior and evidence |
|---|---|
| Configuration/ownership | Validate the exact local-acceptance profile; verify free dedicated ports and a separately approved fresh data directory. Never use 27017, copy institutional data or reuse an unknown directory. Keep a non-secret run manifest with exact target/process/data path and generated fixture UUIDs. |
| Identity before writes | Use the backend-resolved driver for a read-only connection first. Check hello.setName=trailAcceptance01, isWritablePrimary, loopback endpoint/member identity and getCmdLineOpts storage.dbPath against the approved canonical path. Missing access or any mismatch stops execution. Bootstrap rs.initiate requires prior separate authorization and verification of the fresh process's port/dbPath/configured replica-set name. |
| Index initialization | Only after identity passes, reuse the verified client/connection with existing connectMongo initialization or equivalent approved startup wiring. connectMongo itself creates indexes and must not be the first identity probe. Verify real unique UUID/email/Student-ID/version/chunk/Office-name indexes, partial active-assignment uniqueness and TTL definitions. Never auto-drop an index or reconcile conflicts. |
| Synthetic fixtures | Use existing provisioning/services for one synthetic Admin, Students, Managers and Offices, maintaining generated UUIDs and leading-zero Student IDs. Obtain fixture passwords privately; retain no credentials, session tokens or hashes in the manifest/report. No public Admin registration or real-record copying. |
| Sessions and authorization | Exercise initial password change, credentialVersion revocation, expiry/deactivation, Student-only chat, Staff role matching and recovery authorization against the real stores. TTL housekeeping is asynchronous; logical session expiry must reject access without waiting for physical deletion. |
| Transactions/assignments | Confirm real commit/rollback under existing snapshot/majority sessions, one active Manager per Office and one active Office per Manager. Check same-Office idempotency, reassignment history, deactivation synchronization and rollback of parent writes. Memory serialization is not proof of real unique-index key/transaction behavior. |
| Knowledge lifecycle | Create/save/restore versions; test stale revisions, inherited Office authority, former/cross-Office denial, Trash/undelete, historical version protection and private-draft deletion. Compare actual persisted pointers, counts and minimal audits using fixture IDs only. |
| Publication/retrieval | Publish an exact saved version, retain older public content during private edits, unpublish/republish and reject stale candidates/generations. Verify authenticated Student lexical/extractive answers and citations with provider configuration absent. No Gemini/embedding call is part of this acceptance. |
| Public documents | Load reviewed synthetic uploaded/legacy fixtures through an explicitly reviewed fixture loader and verify real BSON file decoding plus anonymous citation downloads. Test private/Trash/removed/malformed/stale-generation rejection. Manager forms still do not upload files; do not restore retired Admin routes or claim a new ingestion feature. |
| Permanent removal | Confirm durable revocation, exact-source version/chunk cleanup, minimal tombstones and unaffected unrelated fixtures. Inject cleanup failure only through a reviewed fixture-owned wrapper; pending revocation must survive phase-two rollback. |
| Deterministic failures/races | Use two real clients and reviewed synchronization/fault wrappers to fail after selected writes inside existing store transactions. Cover assignment versus save/publication/deactivation, duplicate releases/deletions and stale revisions. Do not enable global MongoDB failpoints, weaken indexes, or add production failure flags. |
| Restart/persistence | Stop only the owned acceptance API/mongod, reuse its exact data directory without reinitializing the replica set, and repeat identity checks before writes. Verify persisted UUIDs, versions, assignment history, generations and expected session behavior. A single-member development set does not establish failover/redundancy readiness. |
| Retirement | Stop owned processes, retain redacted evidence and require separate cleanup approval. Any deletion must verify the exact absolute directory/fixture manifest; no generic dropDatabase command or automatic cleanup job. Test deletion never implies purging previous client downloads, logs or backups. |

Only after separate startup/index/fixture/browser authorization, the non-secret process configuration is: MONGODB_TARGET=local-acceptance; NODE_ENV=development; MONGODB_URI=mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true; MONGODB_DATABASE=trail_db; PORT=3001; MONGODB_SEED_DEMO=false; KNOWLEDGE_DEMO_ENABLED=false; SOURCE_REFRESH_ENABLED=false. Clear NODE_OPTIONS and nonempty GEMINI_*/OPENAI_*/RESEND_* settings. Recommended browser settings remain CORS_ORIGINS=http://localhost:8082,http://127.0.0.1:8082 and EXPO_PUBLIC_TRAIL_API_URL=http://127.0.0.1:3001 with EXPO_NO_DOTENV=1. Use only the acceptance package entry points after the identity preflight; ordinary start/dev/provision scripts still load .env before application validation. Do not execute these launchers during this configuration-only checkpoint.

Readiness: the configuration/binding blocker is removed and isolated regression is passing. Real MongoDB Community 9/backend driver 6.21.0 compatibility, instance identity/data path, real indexes/transactions, actual Windows launcher shutdown, persistence, failure recovery and rendered browser/device behavior remain NOT TESTED. The root driver 7.8.0 is not a substitute for backend-driver acceptance. Live execution and cleanup remain separately authorized work; the harness design is not a passing acceptance result.

## P01B-PUBLIC-DOCUMENT-ELIGIBILITY-01 (2026-12-03)

Executed locally from repository root with installed Node.js v22.23.2 (`C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe`). Commands below use `node` as shorthand for that executable. No dependency installation, `.env` loader, live database, real institutional record or external AI call was used.

| Check | Command/scope | Observed result | Exit |
|---|---|---|---|
| Pre-fix reproduction | `node --test --test-reporter=spec --test-name-pattern='explicitly unpublished marker' server/test/public-documents.test.mjs` | 0/1 passed: old reader returned 200 instead of required 404, confirming the gap | 1 |
| Focused document/knowledge/publication/retrieval/removal/deletion regression | `node --test --test-reporter=spec server/test/public-documents.test.mjs server/test/knowledge.test.mjs server/test/publication.test.mjs server/test/verified-rag.test.mjs server/test/permanent-removal.test.mjs server/test/draft-deletion.test.mjs` | 110/110 PASS; no failures/skips | 0 |
| Final document suite, including index-count race guard | `node --test --test-reporter=spec server/test/public-documents.test.mjs` | 17/17 PASS; no failures/skips | 0 |
| Full isolated backend after final adjustment | `node server/test/run.mjs` via sanitized child environment | 252/252 PASS; no failures/skips; approximately 101.8 seconds | 0 |
| Frontend interactions/shared controls/chat client | `node --test --test-reporter=spec server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/chat-client.test.mjs` | 66/66 PASS; no failures/skips | 0 |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | PASS, no diagnostics | 0 |
| Full frontend ESLint | `node node_modules/eslint/bin/eslint.js src --no-cache` | PASS, no diagnostics | 0 |
| Backend syntax | `node --check` for every `.mjs` returned by `rg --files server/src -g '*.mjs'` | 25/25 PASS | 0 |
| Added/updated test syntax | `node --check server/test/public-documents.test.mjs` and `node --check server/test/run.mjs` | 2/2 PASS | 0 |

Order/evidence: first reproduce the leak with the new failing assertion, implement the bounded reader fix, then run focused regressions and the first full suite (252/252, approximately 90.8 seconds), frontend tests, TypeScript, lint and syntax. Final review added a comparison of captured versus current indexed chunk count, with an additional race variant inside an existing test group. The final document suite, full backend and syntax checks were repeated successfully after that change; frontend code was untouched. Totals overlap and must not be summed as unique tests. Full backend output was intentionally limited to its summary and any failing blocks (none); final totals and exit codes were observed. The existing experimental TypeScript-stripping warning is informational.

The full backend child inherited only OS/path/temp values plus synthetic hostile MongoDB/provider/demo settings; `isolateTestEnvironment()` clears service settings before suite imports. All new stores use `createMemoryKnowledgeConnection()`, real verification/publication methods and loopback HTTP, with provider configuration empty. Office publication file cases attach synthetic bytes to existing version-file fields only in the fixture; the Manager UI still supports manual sources rather than file uploads. No new ingestion/upload feature or live connection is implied by these tests.

Seventeen new test groups cover: eligible legacy/browser citation downloads and security/cache headers; exact Office publication file/version/index binding; explicit unpublication with inconsistent active/verified flags; malformed/incomplete publication markers; pending/complete removal; private and pending drafts; Trash; stale/cross-source/incomplete/misnumbered indexes; wrong/missing version linkage; private revision isolation and no draft-file fallback; revocation/pointer changes during loading; release/index-generation and indexed-count races; explicit stale/unavailable/outdated state with no invented age expiry; malformed IDs without storage access; sanitized final-read failure; legitimate same-version republication with distinct release/index generations; and continued RAG/cached-candidate withdrawal exclusion. The suite is registered in `server/test/run.mjs`. Existing Student chat authentication, publication, version restoration, Trash, deletion and Office regressions remain passing.

**NOT TESTED:** live local MongoDB/Atlas, real BSON Binary decoding and deployed read consistency/concurrency, rendered Chrome/mobile downloads, browser caching, keyboard/screen-reader behavior or external provider operation. In-memory fixtures establish guard behavior, not live durability or a globally atomic read-and-network-send guarantee. Revocation after the final eligibility read can race with delivery; already downloaded/cached copies cannot be recalled. Existing no-store headers do not erase prior copies.

Proposed manual acceptance, not executed: use a separately authorized disposable MongoDB instance with synthetic data, production demo fallback disabled and AI credentials absent. Prepare representative eligible legacy uploaded-document fixtures through an approved fixture-loading process; do not restore retired Admin ingestion routes or invent a Manager upload control for testing. Confirm actual BSON file decoding and anonymous browser citation opening. Verify valid current files remain available while private revisions exist, with no draft bytes or metadata in downloads. Exercise unpublication, Trash/removal, malformed publication metadata, stale/incomplete index generations and missing versions, checking content-free 404s and sanitized outages. Test concurrent revocation/republishing during a download and inspect real read consistency; document the unavoidable post-check delivery boundary. Verify the other public information routes and authenticated Student chat remain compatible. Any incompatible live record requires a separately approved review/remediation process, not an automatic backfill. No live acceptance or next checkpoint was executed.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

Executed from repository root with the installed Node.js v22.23.2 executable (`C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe`). Commands below use `node` as shorthand for that executable, without environment-file or provider preloads.

| Check | Command/scope | Observed final result | Exit |
|---|---|---|---|
| Focused chat/auth/retrieval regressions | `node --test --test-reporter=spec server/test/student-chat-auth.test.mjs server/test/chat-client.test.mjs server/test/rag.test.mjs server/test/verified-rag.test.mjs server/test/publication.test.mjs server/test/permanent-removal.test.mjs` | 87/87 PASS, no failures/skips | 0 |
| Session restoration/chat service after declaration fix | `node --test --test-reporter=spec server/test/chat-client.test.mjs server/test/web-session.test.mjs` | 14/14 PASS, no failures/skips | 0 |
| Frontend interactions/shared controls/chat service | `node --test --test-reporter=spec server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/chat-client.test.mjs` | 66/66 PASS, no failures/skips | 0 |
| Full isolated backend | `node server/test/run.mjs` through a sanitized child environment | 235/235 PASS, no failures/skips; approximately 117.4 seconds | 0 |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | PASS, no diagnostics | 0 |
| Full frontend ESLint | `node node_modules/eslint/bin/eslint.js src --no-cache` | PASS, no diagnostics | 0 |
| Syntax | `node --check` on every `.mjs` from `rg --files server/src -g '*.mjs'`, plus `src/services/chat-api.mjs` | 25/25 backend files and frontend transport PASS | 0 |

Order: focused regressions first; TypeScript initially detected the unextended chat transport declaration (TS2554), which was corrected in chat-api.d.mts. Chat/session checks and TypeScript then passed. After adding two StudentDesk handler groups, all frontend tests passed. Full backend, lint and syntax checks ran next; final TypeScript passed again. Counts overlap and must not be added as unique tests. The backend wrapper inherited only OS/path/temp values plus synthetic hostile MongoDB/provider/demo settings; the runner clears service settings before imports. MongoDB tests use explicit memory/client doubles, existing fixture HTTP servers stay on loopback, and provider calls are injected/trapped. No `.env` loader, real account, live MongoDB or external AI call was used. Backend output was limited to its final summary and any failures (none); summary/exit were observed. Node's existing experimental TypeScript-stripping warning is informational.

New backend coverage uses the actual authentication service and random hashed in-memory sessions: valid Student chat/response/citations; missing/malformed/unknown/expired/revoked/inactive/credential-version sessions; Admin/Manager and mandatory-change denial. Unauthorized cases assert zero retrieval, query-embedding, answer-generation and freshness calls, even with malformed input. Transport tests assert header-only bearer use, bounded history, preserved response and rejection status. Existing RAG/publication/permanent-removal tests now authenticate their chat calls and still exercise in-flight revocation and stale generations. Existing public information GET behavior and browser-link fixtures remain covered.

Frontend service/handler tests cover waiting for restoration, current token propagation, local expiry/backend 401 sign-out, 403 backend identity refresh, mandatory-change and role updates, transient verification failure with retained storage but no protected access, explicit retry, logout defeating late verification, and delayed chat answers/errors after session replacement. Source/citation displays retain their contracts. These are isolated hook/JSX/service checks, not rendered browser or device tests.

A separate in-memory document eligibility probe returned `baseline=true`, `inconsistentFileReadable=true`, `publicSearchCount=0` after setting an unpublished marker while deliberately retaining stale active/verified flags on a synthetic uploaded source. This confirms the narrower download guard described in API.md, not a live leak or a failure of supported unpublish transactions. The first probe used the wrong test-store constructor argument and returned 503/exit 1; correcting the probe to inject the memory connection directly produced the above result/exit 0. Application download behavior was not changed. A separately authorized hardening checkpoint should apply canonical eligibility and revocation checks to downloads without requiring bearer headers for ordinary citations.

**NOT TESTED:** live MongoDB/Atlas, real replica-set behavior, rendered Chrome/mobile, keyboard/screen-reader operation and external provider requests. Existing memory transaction tests do not establish live durability or deployment readiness.

Manual acceptance proposal, not executed: in a separately authorized disposable replica set with synthetic accounts and AI credentials disabled, log in as Student, refresh, then ask a question and inspect header-only bearer use plus unchanged answer/citations. Exercise logout, expiry, credentialVersion reset and deactivation; verify the next chat is rejected and protected UI returns to login. Verify restricted first-login Students cannot chat, complete password change then sign in normally. Direct Admin/Manager/anonymous chat calls must fail while existing authorized role screens work. Simulate a temporary storage/network outage and exercise blocked restoration/retry without false authenticated access. Confirm publication/unpublication/removal still revoke new answers/citations and normal browser-opened eligible document links still open. Resolve or explicitly review the separate public-document guard finding before broad public release; no Gemini integration or next checkpoint was executed.

## P01B-READINESS-HARDENING-01 (2026-12-03)

Executed on 2026-12-03 using installed Node.js v22.23.2 from repository root:

| Check | Command/scope | Result | Exit |
|---|---|---|---|
| Focused configuration/RAG/knowledge | node --test --test-reporter=spec server/test/config.test.mjs server/test/rag.test.mjs server/test/knowledge.test.mjs | 53/53 PASS, 0 failed/skipped | 0 |
| Full isolated backend | node server/test/run.mjs | 220/220 PASS, 0 failed/skipped; approximately108.3 seconds | 0 |
| Frontend interactions/shared controls | node --test --test-reporter=spec server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs | 58/58 PASS, 0 failed/skipped | 0 |
| TypeScript | node node_modules/typescript/bin/tsc --noEmit --incremental false | PASS | 0 |
| Full frontend ESLint | node node_modules/eslint/bin/eslint.js src --no-cache | PASS, no diagnostics | 0 |
| Backend syntax | node --check for every .mjs returned by rg --files server/src -g '*.mjs' | 25/25 PASS | 0 |

The full backend command was additionally launched in a child with only OS/path/temp settings plus synthetic inherited production/MongoDB/provider/demo settings. The new runner reset those settings before imports. No actual credentials were inherited, and no .env loader or live connection was used. Output was intentionally limited to the final18 backend lines and final16 frontend lines; counts/exit codes were observed. The existing experimental stripTypeScriptTypes warning is informational. A first patch application failed context verification before writing any files; it was reapplied with inspected context. All executed test runs in this checkpoint passed.

Seven new backend test groups cover: inherited-variable subprocess isolation with a MongoDB client trap; pure environment reset; demo flag/environment validation; production HTTP503 knowledge/category/document/chat failure with zero AI generation; default/production direct-store read failures even with a forged opt-in; missing persistence versus explicit development samples; and recovery to actual database records after transient failure. Existing demo tests now explicitly opt into demo rather than relying on implicit fallback. The frontend regression checks current publication instructions and absence of the retired submit-for-review instruction. No expectations for publication, deletion, authorization, stale generations or history were weakened.

The existing full runner now initializes test configuration itself; it no longer requires the previous manual clean-environment workaround to avoid inherited MongoDB settings. Standalone rag.test.mjs is also protected. Test-local injected configs can still exercise production/development behavior. Run tests with an approved Node version, no --env-file arguments, and trusted code/options; initialization cannot undo arbitrary preloads that ran before the test entry point.

Live MongoDB and rendered Chrome/mobile/keyboard/screen-reader acceptance remain NOT TESTED. Memory transactions do not prove replica-set concurrency, real unique indexes, TTL or commit durability. Student-only chat authorization is a documented proposal, not a passing implementation claim. Existing frontend offline demo/auth-demo behavior is distinct from backend storage fallback and was not redesigned.

Manual acceptance in a separately authorized disposable environment: configure a transaction-capable replica set and approved target (database trail_db on an isolated instance), disable KNOWLEDGE_DEMO_ENABLED and demo seeding, create synthetic accounts privately and verify persistence/role/session/Office/source lifecycles. Simulate a read outage and confirm503 with no demo institutions or generated answer, restore persistence and verify recovery. Separately, NODE_ENV=development plus KNOWLEDGE_DEMO_ENABLED=true should return clearly labeled demo records. Confirm production rejects that opt-in. Inspect the new saved-version publication wording and existing historical pending transitions in Chrome. Review API.md's Student authorization proposal before any Gemini credentials are enabled. No live acceptance or next checkpoint was executed.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Executed using the installed Node.js v22.23.2 executable from repository root, without live MongoDB:

1. Existing knowledge, Office-scope, publication and permanent-removal suites after implementation: 77/77 PASS.
2. New backend/frontend tests initially had one test-only assertion expecting the wrong existing unsaved-status wording. Corrected the new expectation; the existing navigation test expectation remains unchanged. Targeted unsaved-navigation/deletion rerun: 2/2 PASS.
3. Final combined command: node --test --test-reporter=spec server/test/draft-deletion.test.mjs server/test/permanent-removal.test.mjs server/test/publication.test.mjs server/test/knowledge.test.mjs server/test/office-knowledge.test.mjs server/test/assignments.test.mjs server/test/verified-rag.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/web-session.test.mjs -> 188/188 PASS, 0 failed/skipped, exit0. This includes 15 new draft/version backend test groups and five new frontend handler groups. The complete backend runner was not executed. Output was intentionally limited to its tail; final summary observed. Existing experimental stripTypeScriptTypes warning remains informational.
4. node node_modules/typescript/bin/tsc --noEmit -> PASS, exit0. node node_modules/eslint/bin/eslint.js src/app/knowledge-source-management.tsx src/services/knowledge.ts -> PASS, exit0.
5. node --check on server/src/app.mjs and server/src/db/{knowledge-store,office-knowledge-store,permanent-removal-store,draft-deletion-store}.mjs -> 5/5 PASS, exit0.

New coverage includes historical deletion, current/indexed/publication/submission protection, missing references, retained version numbering and audit, deleted view/restore denial, input allowlists/confirmation, inherited Office authority/former/cross-Office/inactive denial, Trash-only permanent cleanup and minimal tombstones, unrelated source preservation, required categorical reason, partial-write rollback, deletion versus restoration/edit/publication/undelete/handoff/duplicate races and bounded/malformed history. Frontend handlers cover inline Cancel/confirmation, reason requirement, duplicate-click guards, preserving local edits and viewer on failure, using the returned revision for later Save, accurate post-commit history-refresh failure, backend eligibility flags and clearing a removed Trash draft. Existing Publish/Unpublish/Republish, permanent published removal, version/Trash, Office and verified-RAG regressions pass.

NOT TESTED: rendered Chrome/mobile, screen-reader/keyboard focus, live local/Atlas MongoDB transactions/indexes and backups/logs purge. Memory transactions serialize and simulate rollback; no real cross-process write-conflict or commit-ack durability claim. No real accounts, .env access, Git operations, dependency installation or live database calls occurred. Expo v57 documentation was consulted before frontend edits.

Manual acceptance in a separately authorized disposable fixture environment: save draft versions 1-3; confirm only historical private versions show Delete, cancel without losing edits, delete version2 while editing and verify remaining 1/3 numbers plus later version4. Verify deleted version URL and restoration return404. Move an eligible source to Trash; verify Restore remains, permanent reason/confirmation/Cancel, then confirm all source-linked versions/draft chunks are erased with only minimal audit retained. Attempt active/private-current, published/unpublished, submitted, cross-Office, former/inactive Manager and stale revision cases. Inject transaction and post-delete history-refresh failures; verify no false success, no partial cleanup, no auto retry and retained local edits. Test publication/restore/assignment races on a transaction-capable fixture replica set and confirm unrelated Student retrieval remains available.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Current executed checks from repository root using installed Node.js v22.23.2:

- Focused removal suite: node --test --test-reporter=spec server/test/permanent-removal.test.mjs -> 15/15 PASS.
- Final combined regression: node --test --test-reporter=spec server/test/permanent-removal.test.mjs server/test/publication.test.mjs server/test/knowledge.test.mjs server/test/office-knowledge.test.mjs server/test/assignments.test.mjs server/test/verified-rag.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/web-session.test.mjs -> 168/168 PASS, 0 failed/skipped, exit0. The complete backend runner was not executed; these are the relevant authorized suites. Final combined output was intentionally limited to its tail; summary counts were observed. Node emitted the existing experimental stripTypeScriptTypes warning.
- node node_modules/typescript/bin/tsc --noEmit -> PASS, exit0.
- node node_modules/eslint/bin/eslint.js src/app/knowledge-source-management.tsx src/services/knowledge.ts -> PASS, exit0.
- node --check on server/src/app.mjs and db/{knowledge-store,office-knowledge-store,publication-store,permanent-removal-store}.mjs -> PASS, exit0.

New coverage: exact content/version/chunk removal, minimal audit allowlist, unrelated legacy and same-title/URL/Office preservation, inherited authority/former Manager denial, inactive/cross-Office denial, required confirmation/category/revision/generation, pending rollback/recovery, concurrent removal/publication/unpublication/edits, parent revocation between phases, stale indexing/cached pre-generation results, in-flight chat answer rejection, HTTP contracts, unsaved edit/cancel/duplicate-click and content-free retry handlers. Initial failures were invalid publication test fixtures (extra fields/already-published version), corrected to exercise valid competing operations; final tests pass. In-memory transactions serialize and simulate rollback; they do not prove real MongoDB write conflicts, commit acknowledgments or Atlas behavior.

NOT TESTED: live local/Atlas MongoDB, backups/logs/replicas purge, rendered Chrome/mobile layouts, keyboard and screen-reader behavior. No live records, .env files, Git operations, dependencies or external providers were used.

Manual acceptance (separate authorized fixture environment only): publish a disposable Office source and save a private revision; verify the displayed exact generation/revision, category requirement, Cancel, dirty Save/Discard/Cancel and duplicate confirmation. Remove it; inspect minimal tombstone and absence of all linked versions/chunks, then fresh Student search/chat/citations. Verify unrelated Office and legacy retrieval. Inject phase-2 failure; confirm revoked search/chat, content-free pending stub, no success claim, blocked publication and explicit retry after current Office authorization. Exercise reassignment/deactivation, stale revisions, competing publication/deletion and in-flight answers on a real transaction-capable fixture replica set. Confirm versions/Trash for unrelated drafts still work. No live acceptance or external-copy erasure is claimed.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Final checks used the installed Node.js v22.23.2 executable directly from repository root:

- node --test --test-reporter=spec server/test/publication.test.mjs server/test/office-knowledge.test.mjs server/test/knowledge.test.mjs server/test/verified-rag.test.mjs server/test/assignments.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/web-session.test.mjs: 151 passed, 0 failed/skipped, exit 0. This includes 16 new publication test groups and the added frontend/citation cases. Earlier focused runs of 92/92, 55/55, 148/148 and 150/150 also passed; counts overlap and must not be summed. After adding successful chat/citation metadata assertions, the publication suite passed 16/16 again (exit 0).
- node node_modules/typescript/bin/tsc --noEmit: final exit 0, no diagnostics.
- Focused node node_modules/eslint/bin/eslint.js for all modified backend/frontend/test files and runner: final exit 0, no diagnostics. An initial unused destructured value warning was corrected. A final Dashboard Published-filter correction keeps sources with a private revision visible under their still-active publication; TypeScript and focused Dashboard lint were repeated successfully.
- node --check for server/src/db/publication-store.mjs, db/knowledge-store.mjs, db/office-knowledge-store.mjs, knowledge.mjs, app.mjs, rag/freshness.mjs and test/publication.test.mjs, test/verified-rag.test.mjs, test/run.mjs: all nine passed, batch exit 0.

Tests cover exact saved versions and provenance, inherited Office authority, inactive/unassigned/cross-Office rejection, indexing rollback/partial failures, duplicate releases, cached-generation exclusion, safe same-version index reuse, stale revision/edit/publication/unpublication races, parent revocation ordering, pending-review correction, legacy unpublication, protected/Trash rejection, old-publication retention during draft edits/failed replacement, Atlas lag/text-index fallback, actual citation publication metadata and in-flight answer revocation. Frontend handlers test confirmation/cancel/reason/busy/failure and retained dirty-state safeguards. Existing version/Trash/assignment and verified-RAG tests pass. The old submit HTTP regression now explicitly expects retirement (410), while legacy-state fixture tests still construct pending_review internally. The new suite is registered in server/test/run.mjs; the full runner and full authentication suite were NOT executed for this checkpoint.

Initial TypeScript detected a nullable confirmation guard; corrected before final checks. Some scripted text replacements did not match existing line endings and were completed with targeted patches before testing. Aggregate inspection/test outputs were sometimes truncated; final totals and diagnostics were captured. Node emits the existing experimental TypeScript-stripping warning. Fixtures serialize/roll back synthetic transactions; they do not prove deployed MongoDB majority-commit behavior or actual Atlas indexing. All tests use isolated in-memory MongoDB/HTTP/service fixtures; no live local database/Atlas, real account, environment file, Git operation or dependency installation. Official Expo v57 documentation was consulted before frontend edits.

Manual acceptance in a separately authorized environment: deploy existing transaction-capable MongoDB/index setup; create a 5-character draft and confirm publication is rejected until 20 saved characters plus official provenance. Confirm a specific saved version, then verify Student retrieval and citation publication metadata. Edit a private revision and verify Students still receive the earlier content/title; explicitly republish and verify the new exact version. Unpublish with a reason and verify fresh list/search/chat exclude it, then revise/republish. Inspect legacy pending content and test Publish versus Return to draft, including missing provenance; verify no automatic conversion. Repeat Office handoff/deactivation and concurrent/stale attempts, index failures and same-version republication, checking versions/chunks/history. Test mobile/desktop controls, confirmation keyboard focus, source history, Save/Discard/Cancel and all error states. Rendered and live MongoDB testing NOT TESTED. No permanent deletion was implemented.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Final verification used the installed Node.js v22.23.2 executable directly from repository root:

- node --test --test-reporter=spec server/test/assignments.test.mjs server/test/office-knowledge.test.mjs server/test/knowledge.test.mjs server/test/config.test.mjs server/test/verified-rag.test.mjs server/test/offices.test.mjs server/test/ui-interactions.test.mjs server/test/ui-controls.test.mjs server/test/web-session.test.mjs: 147 passed, 0 failed/skipped, exit 0.
- Earlier wider run added server/test/auth.test.mjs: 195/196 passed, exit 1; every authentication case (51/51) passed, but one existing UI test still required the old exact Office label. The test now locates the same Office control with its availability text and retains selection/confirmation assertions. Final UI rerun: 39/39 passed, exit 0; included again in the 147/147 run. Two final Office concurrency/protected-source cases passed separately in the expanded Office suite (22/22) and in the final run. Counts overlap and should not be summed as unique executions.
- node node_modules/typescript/bin/tsc --noEmit: final exit 0, no diagnostics.
- Focused node node_modules/eslint/bin/eslint.js on the changed backend, frontend/services, tests and memory-knowledge helper: final exit 0, no diagnostics. Initial lint flagged an unescaped apostrophe in explanatory JSX; corrected before the passing run.
- node --check for server/src/app.mjs and db/assignment-store.mjs, db/office-knowledge-store.mjs, db/knowledge-store.mjs, db/mongo.mjs: exit 0, no diagnostics.

The new tests cover unique Office/user indexes, read-only duplicate detection before index creation, sanitized index/startup failure and client closure, occupied reassignment rollback, concurrent claims, legacy-conflict denial, complete occupancy responses and Admin API guards. Cross-store handoff tests use actual assignment/knowledge stores with the synthetic transaction adapter: inherited edit/version/restore/submission/Trash, unchanged ownership/authorship/history, predecessor revocation and active-parent/revision/lifecycle rules. Existing validation, published-RAG, account/lifecycle/recovery/session and frontend dirty-state regression tests pass. A prior intermediate run also exposed superseded shared-Office test setup; it now asserts conflict instead, while explicit legacy fixtures still exercise deactivation cleanup without legitimizing new shared assignments. Some aggregate tool output was truncated; final totals and failure details were captured. Node emitted the existing experimental TypeScript-stripping warning.

Only isolated fixtures were used; no live database, account mutation, environment-file inspection, Git, migrations or dependency installation. Official Expo v57 documentation was the required external reference before frontend edits.

Manual acceptance (separately authorized test/deployment environment required): resolve legacy assignment conflicts explicitly before startup, verify both partial unique indexes, try two concurrent claims for one Office, and verify same-Office idempotence/history plus rollback when reassigning into an occupied Office. End A's assignment and assign B; verify inherited edit/version-view/restore/submit/Trash/undelete and unchanged officeId/source creator/history; retry A's old session and verify denial. Repeat with Office/Manager deactivation, stale revisions, short drafts and pending/deleted/protected states. Verify occupied/unknown destinations are disabled, narrow layouts and keyboard confirmation, unsaved-edit Save/Discard/Cancel and active-session role navigation. Test actual MongoDB conflict/retry semantics and installed indexes; synthetic transaction adapters only serialize and roll back fixtures. Rendered and live MongoDB testing NOT TESTED.

## P01B-KNOWLEDGE-CONTENT-VALIDATION-01 (2026-12-02)

Focused node --test --test-reporter=spec server/test/office-knowledge.test.mjs server/test/knowledge.test.mjs server/test/ui-interactions.test.mjs: 78 passed, 0 failed/skipped, exit 0. TypeScript --noEmit, focused ESLint on the changed implementation/tests, and node --check server/src/db/knowledge-store.mjs passed (check batch exit 0, no diagnostics). Initial frontend assertion expected the superseded 20-character save message; updated to 5 and reran successfully. Boundary tests cover whitespace/four/five/nineteen/twenty characters, editing, historical restore, Trash round-trip and saved-version submission. Rendered/live MongoDB testing NOT TESTED. No secrets, live database, Git or installation operations.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

Using installed Node.js v22.23.2 from the repository root: focused office-knowledge, knowledge, verified-rag, assignments, ui-interactions, ui-controls and web-session suites passed 118/118, 0 failed/skipped (exit 0). After adding final retention/reassignment/save-first coverage, office-knowledge + ui-interactions passed 52/52, 0 failed/skipped (exit 0); counts overlap. TypeScript tsc --noEmit passed (exit 0). Focused ESLint passed for changed frontend, backend and tests (exit 0). node --check passed for app.mjs, knowledge-store.mjs and office-knowledge-store.mjs (batch exit 0). An initial isolated test failed because its reference to a parent document became stale after the transaction double rolled back; the test now reacquires the restored fixture. A local edit script syntax error made no edits and was replaced with apply_patch. Some inspection/aggregate output was truncated; final totals were captured.

Tests cover retained records/versions/history, normal-list exclusion, dedicated Trash reads, same-Office creator and cross-Office rules, inactive/unassigned parents, protected states, injected fields, stale/repeated requests, concurrent submit/version-restore versus trash, rollback, HTTP route ordering, role guards, undelete without versions/publication, and dirty UI confirmation/failure/save-first/duplicate guards. Existing published-RAG regression passes. The transaction double serializes and rolls back synthetic operations; it does not establish live MongoDB behavior.

Rendered browser/device and live MongoDB testing: NOT TESTED. Manual acceptance in a separately authorized environment: test active and Trash catalogs with long titles at narrow/wide widths; cancel/save/discard dirty edits before trashing; simulate failed save and stale revision; inspect deleted content/version history and confirm no edit/submit/version-restore control is enabled; restore and verify unchanged versions/private status; repeat after Office reassignment. Check keyboard focus, screen-reader labels and busy/disabled actions. No .env, Git, live accounts/database, dependency installation or provider calls were used; only the required official Expo v57 documentation was consulted externally.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

Isolated verification using installed Node v22.23.2: knowledge + Office knowledge + frontend interactions/controls + web-session tests passed 82/82 (exit 0); expanded Office knowledge + assignments + verified-RAG tests passed 43/43 (exit 0). Counts overlap and must not be added as unique tests. TypeScript passed (exit 0). Syntax checks for app.mjs, knowledge-store.mjs and office-knowledge-store.mjs passed (command batch exit 0). Frontend tests run real handlers with mocked hooks/services, not a renderer. Transaction doubles serialize/rollback operations and do not prove live MongoDB concurrency. Initial test run was 80/81: restore argument validation threw synchronously; the wrapper now consistently returns a rejected promise. Re-run passed. Python launcher was unavailable before edits; installed Node performed local file edits instead. Some aggregated output was truncated, with totals retained. Focused ESLint passed (exit 0) for the changed screen/service and test files; the earlier combined lint process also completed with exit 0 and no diagnostics. Rendered testing NOT TESTED. Manual acceptance: open two saved versions and verify read-only provenance/content without changing a dirty editor; test Cancel, failed/invalid Save, successful Save then Confirm, and Discard then Restore; verify one new revision, old history retained, pending sources non-restorable, stale revision conflicts, and Office reassignment rejection. Repeat at narrow/wide widths with keyboard navigation. No database connection or real records were used.

## P01B-UI-ACCEPTANCE-01 verification (2026-12-01)

**Acceptance: PARTIAL.** Fresh isolated checks passed; rendered public-page inspection was completed, but authenticated role journeys and accessibility acceptance remain unverified. No application source correction was made because the performed checks established no defect requiring one.

Executed from repository root with the installed Node.js v22.23.2 binary:

- `node --test --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs server/test/web-session.test.mjs`: **46 passed, 0 failed, 0 skipped**, exit 0 (8 controls, 32 interactions, 6 session tests). Existing experimental TypeScript-stripping warning only. These tests isolate services/hooks/native primitives; they do not prove rendered behavior or live authorization.
- `node node_modules/typescript/bin/tsc --noEmit`: PASS, exit 0, no diagnostics.
- Focused `node node_modules/eslint/bin/eslint.js`: PASS, exit 0, no diagnostics. Scope: root layout; Student/Staff login; Admin/Manager dashboards; Student/Staff/Office management; assignments; password requests; knowledge workspace; forgot/reset/initial-password screens; Explore redirect; shared DeskForm, dashboard UI, controls, AppText, SourceCard and StudentDesk; UI controls/interaction tests.
- Backend regression: NOT RUN; no backend files changed.

**Rendered evidence:** installed Windows Chrome, headless mode with a fresh isolated profile, desktop viewport emulation at **375 x 1000, 768 x 1000, and 1440 x 1000**. Loaded `/`, `/staff-login`, and `/forgot-password?accountType=knowledge_manager` at all three sizes. Captured and visually inspected nine viewport screenshots. At each size, measured document scroll width equaled viewport width; no horizontal page overflow was detected. Inspected regions showed readable wrapping, stacked narrow login layouts and a split desktop login layout without visible text overlap. Staff selector contained exactly Admin and Knowledge-Base Manager; Admin was selected in the captures. Narrow login screenshots do not include the entire form below the fold; full-page scrolling and offscreen controls were not accepted by this check.

Preview used `EXPO_NO_DOTENV=1`, `CI=1`, and `node node_modules/expo/bin/cli start --offline --port 8082`. Port 8081 was unavailable, so its preview attempt stopped without starting another server there. Chrome blocked `*/api/*` before navigation: no login, recovery submission, backend bootstrap or database operation was performed. Preview-only service-unavailable wording is not evidence of a production connectivity defect. Screenshot evidence is in the temporary directory `C:\Users\Rensel\AppData\Local\Temp\trail-ui-acceptance-iPmObl`. Chrome closed and the temporary Expo preview was stopped with Ctrl-C (interrupt exit 1). An initial sandboxed Chrome debugging connection failed; the permitted retry outside the sandbox completed successfully. Some inspection/image output was truncated; screenshots were subsequently inspected in smaller groups.

**NOT TESTED in rendered Chrome:** successful Student/Admin/Manager login; protected dashboards; account/Office forms and lifecycle operations; assignment confirmations; source create/edit/version/submit; Save/Discard/Cancel and failed-save protection; authenticated refresh/logout; protected error/retry/empty states; clipboard. Existing isolated tests cover several corresponding handlers and session cases, not these browser journeys. No mobile device/native runtime was tested. Keyboard-only interaction, selector switching, focus visibility, measured touch targets, screen-reader announcements, browser 200% zoom and native font scaling were NOT TESTED. No accessibility conformance claim is made.

**Remaining manual checklist (requires a separately authorized test environment for account/data operations):**

1. At 375/768/1440px, sign in as each real supported role; verify its dashboard, permitted navigation, password-change gate, refresh restoration and logout. Check long names/emails/URLs, full-page scrolling, visible actions and overflow; verify navigation rails and source/editor stacking.
2. Admin: exercise existing account and Office forms, inline deactivation Cancel/Confirm, assignment Manager switching/current-Office exclusion/reassignment/end confirmation, and recovery review using approved test records. Confirm loading, duplicate-action prevention, errors, empty states and retry without displaying secrets in evidence.
3. Manager: create/edit a permitted draft, inspect versions and submit for review. With unsaved edits, switch sources and test Save, Discard and Cancel; test invalid/failed/conflicted saves and lost Office access. Verify old responses cannot overwrite a newer selection and that submission reports pending review, not publication.
4. Student: verify dashboard/chat/source links and recovery wording; verify mandatory password change where applicable. Do not treat a demo journey as real authenticated acceptance.
5. Use Tab/Shift-Tab, Enter/Space and selector arrow keys; verify visible focus, labels, errors and status announcements. Confirm Admin recovery stays hidden and Manager recovery appears when switching roles. Repeat representative forms/navigation at actual 200% browser zoom and with an available screen reader/mobile font scaling.

Only this verification record was edited. No source/backend/schema changes, environment-file inspection, live database access, account changes, Git or dependency installation occurred. Protected workflows remain pending acceptance; no next development checkpoint was started.

## P01B-UI-POLISH-ALL-ROLES-01 verification (2026-12-01)

**Final results: 46/46 frontend tests PASS, 0 failures/skips; TypeScript PASS; focused ESLint PASS, no final warnings.** Used installed `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` from repository root:

- `--test --test-reporter=spec server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs server/test/web-session.test.mjs` — final exit 0; 8 shared-control tests, 32 interaction tests, 6 existing session tests. Existing stripTypeScriptTypes experimental warning only.
- `node_modules/typescript/bin/tsc --noEmit` — final exit 0, no diagnostics.
- Focused ESLint via `node_modules/eslint/bin/eslint.js` on `_layout.tsx`, `admin-dashboard.tsx`, `kb-manager-dashboard.tsx`, `student-management.tsx`, `staff-management.tsx`, `password-requests.tsx`, `office-assignments.tsx`, `knowledge-source-management.tsx`, `change-initial-password.tsx`, `forgot-password.tsx`, `reset-password.tsx`, `explore.tsx` under `src/app/`; `desk-form.tsx`, `dashboard-ui.tsx`, `source-card.tsx`, `student-desk.tsx` under `src/components/`; and both modified frontend test files — exit 0. The final test-harness token update was also linted separately, exit 0.

Added coverage: actual Save/Discard/Cancel handlers; invalid/failed saves retaining edits; synchronous duplicate-save prevention; Office reassignment blocking writes; revision-conflict blocking; dirty refresh/new-draft/dashboard/router-removal warnings without blocking logout; Admin management routes; selected Student remaining visible under a nonmatching query; Manager reassignment alternatives and selection clearing; row-local Manager confirmation and disabled busy controls; Student resource/settings/logout navigation; safe citation opening; shared Planned/selected navigation disabling. Prior source-race, submission, Office UI, recovery-role and session tests remain passing. Recovery tests also assert the new role-specific shell return destination.

Tests transpile actual frontend modules but isolate hooks, JSX/native primitives and service boundaries. They are not rendered React/native/browser tests and do not prove live backend authorization, persistence, transaction behavior or screen-reader operation. No backend implementation changed, so no backend regression suite was run. No real database/API operation, provider request, account change, Git or environment-file access occurred. Official SDK documentation was the only external lookup.

Intermediate verification found and corrected a missing shared-component import, an editing-generated duplicate comma in a text style, and unused imports. After the caption-token update, one synthetic dashboard test failed because its typography stub was empty; the harness now loads the real shared typography tokens, with expectations unchanged. One broad lint invocation stalled without output and was interrupted (exit 1); smaller batches and the final focused run completed successfully. Some bounded inspection output was truncated; final test/type/lint evidence was captured.

**Rendered web/mobile/device testing: NOT TESTED.** Required manual checks: long names/emails/citations, narrow/wide rails/cards/forms, 200% zoom and native scaling, keyboard focus and screen-reader labels; Student/Staff recovery return links; one-time credential reveal/copy/clear; assignment selection/confirmation; source Save/Discard/Cancel with valid/invalid/conflicted saves and assignment changes. Test actual browser reload/close and native gesture/hardware back before accepting navigation-exit protection: beforeRemove/beforeunload behavior is platform-dependent and advisory. No complete browser-close guarantee or persistent local draft recovery is claimed. UI Acceptance and Independent Knowledge Review were not started.

## P01B-UI-MANAGEMENT-POLISH-01 verification (2026-12-01)

**Final results: 35/35 frontend tests PASS, 0 failures/skips; TypeScript PASS; focused ESLint PASS.** Used the installed `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` from repository root:

- `--test server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs server/test/web-session.test.mjs` — exit 0; 6 shared-control tests, 23 interaction tests and 6 existing session tests. Existing stripTypeScriptTypes experimental warning only.
- `node_modules/typescript/bin/tsc --noEmit` — exit 0, no diagnostics.
- `node_modules/eslint/bin/eslint.js src/app/office-management.tsx server/test/ui-interactions.test.mjs` — exit 0, no diagnostics.

Seven added Office scenarios execute actual screen handlers with isolated hooks/components and synthetic Office service dependencies: missing-name and invalid nonempty URL feedback; blank website creation, valid website editing and clearing with stable UUID; save loading and same-tick duplicate prevention; duplicate-name/storage failure feedback without automatic retries; deactivation confirmation/Cancel, single status request and immediate inactive/active badge updates; failed status operation feedback with unchanged displayed active status; directory contact text, actual 250ms search debounce, empty/error/retry/clear-search behavior and rejection of non-Admin views. Existing shared controls/race/source submission/recovery/session tests continue passing.

Tests mock service results and do not prove live MongoDB persistence, assignment termination, transaction rollback, server authorization or deployed connectivity. No backend implementation changed, so no backend regression suite was run. No database access, real Office writes, environment files, Git or package/dependency operations occurred. Some bounded inspection output was truncated; final check output was captured without truncation.

**Rendered browser/device testing: NOT TESTED.** Manual acceptance in a separately permitted test environment: inspect narrow/wide form and directory layout, long names/contact URLs, keyboard focus and field labels; create with a blank website, edit/clear it, test invalid nonempty URLs, confirm/cancel deactivation and activate again, inspect loading and failure feedback, search/clear/retry and check 200% zoom/native font scaling. Confirm assignment termination only in a separately authorized integration test; it was not reverified by these frontend tests.

## P01B-UI-DESIGN-SYSTEM-01 verification (2026-11-30)

**Final results: 28/28 frontend tests PASS, 0 failures/skips; TypeScript PASS; focused ESLint PASS.** Used the installed `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` directly from repository root:

- `--test server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs server/test/web-session.test.mjs` — exit 0; 6 shared-component tests, 16 interaction tests and 6 existing session tests. Existing stripTypeScriptTypes experimental warning only.
- `node_modules/typescript/bin/tsc --noEmit` — exit 0, no diagnostics.
- `node_modules/eslint/bin/eslint.js src/constants/brand.ts src/components/ui-controls.tsx src/components/desk-form.tsx src/components/dashboard-ui.tsx src/app/forgot-password.tsx server/test/ui-controls.test.mjs server/test/ui-interactions.test.mjs` — exit 0, no diagnostics.

Shared-component tests transpile real frontend modules with the installed TypeScript and mocked native primitives. They cover button names/targets/wrapping configuration, pressed/disabled/busy/missing-handler behavior, input value/callback/autocomplete/label/error forwarding, explicit badge text/colors, real retry/logout callback delegation, Planned/disconnected card disabling, null metric display and FormButton compatibility. An added screen-handler test verifies that both Student and Manager recovery still call their respective existing services and show generic confirmation with the shared field. Existing source race/edit/submit and session tests remain passing. An earlier 27-test pass was followed by the added recovery scenario and the final 28-test run; no test failures occurred in this checkpoint.

**Rendered browser/device testing: NOT TESTED.** These isolated JSX/hook/native-prop tests do not establish actual React layout, CSS hover/focus rendering, contrast compliance or screen-reader behavior. Manual acceptance should inspect Forgot Password and Reset Password buttons, dashboard errors/retry, shared planned cards, keyboard focus, large labels at 200% zoom/native font scaling and narrow/wide layouts. No backend regression suite was run because backend implementation did not change. No live API/database requests, secrets, Git or dependency operations were used. Some bounded source-inspection output was truncated; final check outputs were captured without truncation.

## P01B-UI-RESPONSIVE-ACCESSIBILITY-01 verification (2026-11-30)

**Results:** 21/21 frontend tests PASS, 0 failures/skips; TypeScript PASS; focused ESLint PASS. No backend implementation changed and no backend regression suite was run. All checks used the installed `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` directly from repository root, without dependency installation or environment-file access:

- `--test server/test/ui-interactions.test.mjs server/test/web-session.test.mjs` — exit 0; 15 interaction tests and 6 existing session-restoration tests. Existing stripTypeScriptTypes experimental warning only.
- `node_modules/typescript/bin/tsc --noEmit` — final exit 0, no diagnostics. Initial run found TS2339 on a browser select event inferred as HTMLElement; explicit ChangeEvent<HTMLSelectElement> corrected it.
- `node_modules/eslint/bin/eslint.js src/app/knowledge-source-management.tsx src/app/staff-login.tsx src/app/admin-dashboard.tsx src/app/kb-manager-dashboard.tsx src/components/dashboard-ui.tsx server/test/ui-interactions.test.mjs` — exit 0, no diagnostics. Staff Login was checked again after the type correction, exit 0.

Five added isolated tests cover full-width vertical panel configuration at 320/360/768px versus desktop columns at 1200px; keyboard avoidance/scroll and labeled target configuration; web native select labels/options/state with role-matched signIn and correct recovery visibility; native radio checked state and role/password-change redirects; global select font/focus rules. Prior tests continue covering Student selection, out-of-order source requests, Office refresh, error/retry, source creation/edit/version/submission and session validation. The existing synthetic JSX/hook/service harness was extended; no new test dependency was installed. Tests inspect actual handlers and props/styles, not real React layout, browser key events, screen-reader announcements or database behavior.

**Rendered Chrome/mobile/device tests: NOT TESTED.** Required manual acceptance: at 320/360px and wide desktop, inspect long source titles/URLs, source list/editor stacking, draft saving/version history/submission, retry/error states and readable dark navigation. At 200% browser zoom and native large-font settings, check wrapping, button growth and lack of overlap. Tab to Staff Login's select, use platform arrow/Enter/Escape keys, verify visible focus and screen-reader label/value, and verify Admin recovery hiding versus Manager recovery access. On iOS/Android, open the keyboard on bottom editor fields and verify scrolling/actions remain reachable; test VoiceOver/TalkBack on native role radios. No rendered compliance or complete system-wide accessibility pass is claimed.

Only the approved frontend/test/documentation files were edited. No API/authentication/backend changes, live MongoDB operations, secrets, Git operations or unrelated modules were involved. Some bounded inspection output was truncated; final test and compiler/linter results were captured without truncation.

## P01B-UI-INTERACTION-FIX-01 verification (2026-11-30)

**Final results:** 16 frontend tests passed, 0 failed, 0 skipped; TypeScript and focused ESLint passed. No backend implementation changed, so no backend regression suite was run. No database/API connections, real accounts, environment files, Git or dependency operations were used.

The shell's default `node --version` failed (exit 1: no NVM version configured). The installed `C:\Users\Rensel\AppData\Local\Author Software\nvm\installs\v22.23.2\node.exe` successfully ran all checks directly. With that executable, commands from repository root were:

1. `node_modules/typescript/bin/tsc --noEmit` — exit 0, no diagnostics.
2. `--test server/test/ui-interactions.test.mjs server/test/web-session.test.mjs` — exit 0; 10 new interaction tests plus 6 existing frontend session tests, 16/16. The existing stripTypeScriptTypes experimental warning was emitted; no test failed.
3. `node_modules/eslint/bin/eslint.js src/app/student-management.tsx src/app/knowledge-source-management.tsx src/services/knowledge.ts src/services/latest-request.ts server/test/ui-interactions.test.mjs` — exit 0, no diagnostics.

New tests transpile actual screen modules with the already-installed TypeScript dependency and isolate hooks, JSX, navigation and service dependencies. This is handler-level testing, **not React reconciliation, browser layout, native rendering or real network integration testing**. Coverage includes clicking View Student and resolving its UUID; absent/malformed/repeated/unavailable references; list failure/retry and non-Admin denial; rapid source switching and out-of-order details/versions; cancellation signals; Office refresh during pending details; out-of-order Office responses; scope errors/retry; stale 403 suppression; logout during pending details; creation/edit/version/submission behavior and conflicting-control disabling. Synthetic fixtures never contact MongoDB.

Earlier test-development runs failed on a missing asset mock and then on harness whitespace/asynchronous settling. Those harness issues were corrected without weakening application expectations; the final combined run passed. Some inspection/intermediate failure output was truncated; final combined test output and final type/lint results were captured. Initial speculative `test/` and `tests/` searches found no directories; existing isolated frontend tests were found under `server/test/`.

**Rendered Chrome/mobile acceptance: NOT TESTED.** Manual follow-up: from Password Requests select a Student and verify its name/Student ID/email in the summary and highlighted entry; try an invalid UUID and a UUID absent from the bounded list; rapidly select sources under network throttling; refresh after Office reassignment; retry a failed read; save/edit/submit a draft and confirm pending_review plus version history. Check the actual loading/focus behavior on narrow and wide layouts. These steps were not executed, and other UI_AUDIT findings remain open.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active foundational reference — recovered from the P00-E4 historical backup and modernized November 8, 2026  
**Project status:** Phase 00 closed — **READY WITH DOCUMENTED LIMITATIONS**; Phase 01A ongoing  
**Historical draft prepared:** November 4, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** Approved D-001–D-010 and P00-D-DEMO in `DECISIONS.md`  
**Development roadmap:** `PROJECT_PLAN.md`  
**Traceability reference:** `REQUIREMENTS_TRACEABILITY.md`  
**Implementation reference:** `IMPLEMENTATION.md`  
**Workflow reference:** `APP_FLOW.md`  
**Database reference:** `DATABASE.md`  
**API reference:** `API.md`  
**Knowledge reference:** `RAG_KNOWLEDGE_BASE.md`  
**Security reference:** `SECURITY_PRIVACY.md`  
**Defect reference:** `BUGS.md`  
**Change-control reference:** `CHANGE_REQUESTS.md`

## 1. Purpose and scope

This document establishes the planned approach to testing, quality assurance, evidence collection, and acceptance for TRAIL AI Desk.

Its objectives are to:

- Preserve traceability to all 48 original SRS requirements.
- Verify later approved P00-D governance and architecture decisions.
- Distinguish historical test reports from current execution evidence.
- Describe unit, integration, system, security, usability, and regression testing.
- Establish meaningful positive and negative test coverage.
- Document test environments, prerequisites, expected behavior, and limitations.
- Define how defects and unresolved risks are recorded.
- Prevent a passing test count from being mistaken for complete requirements compliance.
- Support explicit owner acceptance at approved checkpoints.

This document is a testing plan and evidence framework. It is not a record of newly executed tests.

No test execution, repository inspection, database connection, network request, or application modification is authorized by its preparation or acceptance.

### Development use and maintenance

Consult this document before defining verification scope, executing an authorized test checkpoint, assessing a fix, or making an acceptance claim. It is authoritative for test evidence classifications, coverage expectations, result reporting, and quality gates; requirements remain in the SRS and `REQUIREMENTS_TRACEABILITY.md`, defects in `BUGS.md`, and implementation details in the relevant technical references.

Update it after authorized test execution, a material implementation or environment change, defect verification, or an approved requirement or decision change. Current evidence must identify the environment, date, command or procedure, actual result, limitations, and applicable requirement or decision. A historical count, source path, or unexecuted test definition is not a current pass.

Codex may prepare test documentation and synchronized evidence updates within an approved checkpoint. The project owner authorizes execution and accepts checkpoint outcomes. This document remains acceptable when coverage is traceable, pass/fail/blocked/skipped outcomes are honest, related defect and implementation records agree, and unverified capabilities remain explicit.

## 2. Authoritative sources and evidence distinctions

The governing references are:

1. Original October 2026 SRS.
2. `REQUIREMENTS_TRACEABILITY.md`.
3. `DECISIONS.md`.
4. `PROJECT_PLAN.md`.
5. `IMPLEMENTATION.md`.
6. Accepted functional, database, API, RAG, security, and design references.
7. `BUGS.md`.
8. `CHANGE_REQUESTS.md`.
9. Relevant authorized historical inspection and testing reports.

The following classifications must remain distinct:

| Classification | Meaning |
|---|---|
| Requirement | A behavior or quality specified by the original SRS |
| Approved decision | Later owner-approved project direction |
| Planned test | A proposed verification procedure not yet executed |
| Historical test evidence | A result reported by an earlier inspection or run |
| Current execution evidence | A result obtained through a separately authorized current test |
| Verified capability | A capability demonstrated through relevant current evidence |
| Unverified capability | A capability without sufficient current evidence |
| Owner-accepted result | A checkpoint outcome explicitly accepted by the owner |

Historical implementation evidence is useful for planning but cannot be substituted for current operational validation.

## 3. Current testing baseline

The project history includes a reported **75/75 passing-test result** from an earlier development state.

That result must remain labeled historical.

For the current evidence baseline:

- The Staff Login UI checkpoint authorized type checking, linting, and a local web preview. All three commands stopped before their scripts ran because no active Node.js version was configured, so they produced no application test or rendered-preview result.
- No successful live MongoDB connection has been independently confirmed.
- A prior sanitized Atlas diagnostic reported `ECONNREFUSED`; its root cause remains unknown.
- On 2026-11-09, the effective private configuration passed sanitized approved-target validation; the single isolated read-only ping failed and the client closed successfully.
- The owner reports successful live Admin authentication and session revocation; this remains owner-reported manual evidence rather than a test rerun in this document.
- Separate backend enforcement of all three roles is unverified.
- Independent source approval and version eligibility are unverified.
- External-provider exclusion of pending content is unverified.
- Substantive citation grounding is unverified.
- Selected-period memorandum functionality is unverified.
- Private durable concern submission is unverified.
- Production readiness is unverified.

This list describes evidence limitations, not a declaration that every capability is absent.

No number of tests is recorded as newly executed or passed under P00-E4L.

### 3.1 Staff Login UI checkpoint evidence

**Scope:** Frontend presentation and navigation only. Staff authentication and RBAC were outside the authorized scope.

| Check | Actual status | Evidence and limitation |
|---|---|---|
| `npm run typecheck` | Blocked | The command exited `1` before TypeScript ran because no active Node.js version was configured |
| `npm run lint` | Blocked | The command exited `1` before Expo lint ran because no active Node.js version was configured |
| `npm run web` | Blocked | The command exited `1`; the Expo server did not start and no browser was inspected |
| Bounded source invariant check | Passed | Nine read-only assertions confirmed the exact title/message, disabled Staff submit, absence of Staff auth/API imports, both navigation targets, public route registration, shared password toggle, and hidden active-state arrow on the disabled button |
| Student-to-Staff navigation | Source Verified; runtime unverified | `src/app/index.tsx` defines replacement navigation to `/staff-login` |
| Staff-to-Student navigation | Source Verified; runtime unverified | `src/app/staff-login.tsx` defines replacement navigation to `/` |
| Staff password visibility | Source Verified; runtime unverified | Shared local UI state toggles secure password display |
| Staff Sign In disabled | Source Verified; runtime unverified | The Staff route supplies a disabled submit state and no submit handler, authentication call, or session operation |
| Admin/Knowledge-Base Manager authentication | Blocked — outside scope | Backend integration was not implemented or exercised |
| Three-role authorization | Not Run — outside scope | Requires separately authorized backend work |

### 3.2 P01A-ADMIN-STUDENT-PROVISION-01 current execution evidence

**Date and environment:** 2026-11-11, local Windows development workspace, Node.js v22.23.2 resolved from the backend directory. No `.env` inspection, Atlas connection, or live account creation occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| `node --test test/auth.test.mjs` | Passed — 27/27 | In-memory/fake auth stores; covers protected listing/provisioning, fixed Student role, scrypt verification, no plaintext persistence, duplicate/invalid input, role injection, unauthorized and expired sessions, safe fields, existing login/logout |
| Direct TypeScript check | Passed | `node ..\node_modules\typescript\bin\tsc --noEmit -p ..\tsconfig.json`; root NVM wrapper was bypassed using the already active backend Node runtime |
| Focused ESLint | Passed | New Student screen/service and modified Admin routes/dashboard passed after implementation-caused ref usage was corrected |
| `node test/run.mjs` | Passed — 89/89 | Full local backend regression runner; no live Atlas operations |
| Live Student provisioning | Not run | Explicitly prohibited during validation; real persistence and operational delivery remain unverified |
| Rendered UI/device verification | Not run | No Expo web/native preview was requested in this checkpoint |

### 3.3 P01A-ADMIN-PASSWORD-MANAGEMENT-03 current execution evidence

**Date and environment:** 2026-11-11, local Windows workspace using the existing Node.js v22.23.2 backend runtime. Tests used fake/in-memory stores and mocked email delivery; no `.env` inspection, live Atlas write, or real email occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/app.mjs`, `server/src/auth/service.mjs`, and `server/src/auth/store.mjs` |
| `node --test test/auth.test.mjs` | Passed — 31/31 | Covers Admin initiation, registered destination, token exclusion, authorization, Student-only target, provider unavailability, cooldown/deduplication, request listing/status, generic public responses, and session revocation |
| Direct TypeScript check | Passed | `node ..\node_modules\typescript\bin\tsc --noEmit -p ..\tsconfig.json` |
| Focused ESLint | Passed | Changed Admin screens, protected layout, and client services |
| `node test/run.mjs` | Passed — 93/93 | Full local backend regression; one non-failing Node experimental warning |
| Live provider/Atlas verification | Not run | Prohibited by checkpoint; live request persistence and email acceptance remain unverified |
| Rendered UI/device verification | Not run | No Expo preview was executed |

### 3.4 P01A-STUDENT-PROVISIONING-04 current execution evidence

**Date and environment:** 2026-11-19, local Windows workspace using the installed Node.js v22.23.2 runtime directly because the root NVM shim had no active version. Tests used in-memory/fake stores; no `.env` value was inspected, no Atlas connection occurred, and no live record was read, changed, or backfilled.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/app.mjs`, `server/src/auth/service.mjs`, and `server/src/auth/store.mjs` |
| `node --test test/auth.test.mjs` | Passed â€” 32/32 | Covers required/unique Student IDs, leading-zero preservation, UUID identity preservation, temporary-password hashing, safe listing, forced initial change, and revocation of multiple temporary-password sessions; existing recovery/Admin cases also pass |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` using Node.js v22.23.2 |
| Focused ESLint | Passed | Student management, initial-password screen, protected layout, shared login layout, and affected frontend services |
| `node test/run.mjs` | Passed â€” 94/94 | Complete local backend regression; one non-failing Node experimental warning |
| Rendered UI/device verification | Not run | No Expo preview was executed; reveal/hide/copy and responsive rendering remain source/type/lint verified only |
| Live persistence/backfill | Not run | No Atlas operation was authorized or performed; the partial unique index will be ensured by normal authorized backend initialization, not by this test batch |

### 3.5 P01A-STUDENT-ACCOUNT-LIFECYCLE-01 current execution evidence

**Date and environment:** 2026-11-19, local Windows workspace using the installed Node.js v22.23.2 runtime directly. Tests used the in-memory authentication adapter; no `.env` inspection, Atlas connection, or live account lifecycle change occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | Native HTTP router, auth service, and MongoDB auth store |
| `node --test test/auth.test.mjs` | Passed — 35/35 | Covers deactivation, login rejection, existing-session invalidation, reactivation, fresh login, persistent revocation, authorization, invalid targets/bodies, idempotence, preserved identity/credentials, and mandatory initial-password state |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` |
| Focused ESLint | Passed | `src/app/student-management.tsx` and `src/services/students.ts` |
| `node test/run.mjs` | Passed — 97/97 | Single broader backend regression pass; one non-failing Node experimental warning; command output was truncated by the tool but the final TAP summary was captured |
| Rendered UI/device verification | Not run | Confirmation, loading, status update, and responsive behavior remain source/type/lint verified only |
| Live Atlas lifecycle verification | Not run | Explicitly prohibited; no real Student or session was changed |

### 3.6 P01A-FORGOT-PASSWORD-REQUEST-UI-01 current execution evidence

**Date and environment:** 2026-11-19, local Windows workspace using the installed Node.js v22.23.2 runtime directly. Backend tests used in-memory/fake stores and mocked delivery; no `.env` inspection, Atlas connection, live request creation, or real email occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/auth/service.mjs` and `server/src/app.mjs` |
| `node --test test/auth.test.mjs` | Passed — 35/35 | Covers eligible active Student request creation, unknown/Staff/inactive exclusion, pending-request deduplication, generic responses, no token/email issuance by the public operation, Admin listing, and existing reset/authentication regressions |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` |
| Focused ESLint | Passed | Changed Forgot Password screen, auth service, and focused authentication tests |
| Rendered UI/device verification | Not run | No Expo preview was requested; updated copy, loading state, validation, and neutral confirmation are source/type/lint verified only |
| Live request persistence/email delivery | Not run | Explicitly prohibited; Admin-initiated email delivery remains dependent on configured provider behavior and was exercised only with mocks |

### 3.7 P01A-FORGOT-PASSWORD-ADMIN-RESET-02 current execution evidence

**Date and environment:** 2026-11-19, local Windows workspace using Node.js v22.23.2 directly. Tests used in-memory/fake stores and a mocked MongoDB transaction; no `.env` inspection, Atlas connection, live account change, or email occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/app.mjs`, `server/src/auth/service.mjs`, and `server/src/auth/store.mjs` |
| `node --test test/auth.test.mjs` | Passed — 41/41 | Covers Admin authorization, identity confirmation, random password hashing, active Student validation, dismissal and storage-failure safety, session invalidation, mandatory password change, one-time response fields, concurrency, and MongoDB transaction usage |
| `node test/run.mjs` | Passed — 102/102 | One complete local backend regression pass; one non-failing Node experimental warning |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` |
| Focused ESLint excluding `server/src/app.mjs` | Passed | Password Requests screen/service, auth service/store, and test files |
| `server/src/app.mjs` ESLint | Failed — pre-existing | Existing line 25 reports `Buffer is not defined`; the new Admin route produced no additional lint finding |
| Combined lint from `server/` | Blocked — environment | Frontend import resolution attempted a prohibited scan of `C:\Users\Rensel`; the same focused file set passed when rerun from the repository root |
| Rendered UI/device verification | Not run | No Expo preview was requested; confirmation, clipboard, responsive layout, and one-time credential presentation remain source/type/lint verified only |
| Live Atlas transaction | Not run | Explicitly prohibited; production transaction behavior remains operationally unverified |

### 3.8 P01A-FORGOT-PASSWORD-RATE-LIMIT-02 current execution evidence

**Date and environment:** 2026-11-20, local Windows workspace using Node.js v22.23.2 directly. HTTP tests used isolated local API servers and deterministic clocks; no `.env` inspection, Atlas connection, database mutation, or real recovery request occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/security/rate-limit.mjs` and `server/src/app.mjs` |
| `node --test test/auth.test.mjs` | Passed — 44/44 | Covers dedicated Forgot Password capacity, 40/41 boundary, shared socket-IP behavior across rotated emails, independence from login/session traffic, separate-IP keys, fixed-window recovery, accurate `Retry-After`, ignored `X-Forwarded-For`, and preservation of general/auth limits and existing recovery behavior |
| `node test/run.mjs` | Passed — 106/106 | One complete backend regression pass; one non-failing Node experimental warning |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` |
| Focused ESLint | Passed | `server/src/security/rate-limit.mjs` and `server/test/auth.test.mjs` |
| `server/src/app.mjs` ESLint | Failed — pre-existing | Existing line 25 reports `Buffer is not defined`; no new limiter-related lint finding was reported |
| Live or multi-instance limiting | Not run | Tests verify one process with synthetic time and isolated sockets; distributed limiter behavior remains outside this checkpoint |

### 3.9 P01B-KB-MANAGER-FOUNDATION-01 current execution evidence

**Date and environment:** 2026-11-20, local Windows workspace using Node.js v22.23.2 directly. Tests used the in-memory authentication adapter and fake knowledge store; no `.env` inspection, Atlas connection, real account creation, or database mutation occurred.

| Check | Actual result | Evidence and limitation |
|---|---|---|
| Backend syntax checks | Passed | `server/src/auth/service.mjs`, `server/src/auth/store.mjs`, and `server/src/app.mjs` |
| `node --test test/auth.test.mjs` | Passed — 47/47 | Covers Admin-only manager provisioning, UUID and hashed temporary credential, safe listing, duplicate/privilege-field rejection, exact Staff role matching before session creation, Student denial, manager/Admin API isolation, mandatory password replacement, session revocation, inactive login denial, reactivation, and existing authentication/recovery regressions |
| `node test/run.mjs` | Passed — 109/109 | One complete backend regression pass; one non-failing Node experimental warning |
| Direct TypeScript check | Passed | `node node_modules/typescript/bin/tsc --noEmit` |
| Focused ESLint | Passed | Changed frontend, auth service/store, helper, and test files |
| `server/src/app.mjs` ESLint | Failed — pre-existing | Existing line 25 reports `Buffer is not defined`; no new route-related lint finding was reported |
| Rendered UI/device verification | Not run | Role selector, responsive dashboards, clipboard behavior, and visual navigation are source/type/lint verified only |
| Live Atlas role/account verification | Not run | Explicitly prohibited; manager persistence and operational login remain unverified |

## 4. Testing objectives and quality gates

The intended quality approach must verify both the presence of required behavior and the rejection of prohibited behavior.

The major quality objectives are:

1. Functional correctness.
2. Backend-enforced authorization.
3. Reliable database persistence.
4. Institutional source governance.
5. Version-specific retrieval eligibility.
6. Privacy-aware external provider processing.
7. Factual grounding and citation accuracy.
8. Reliable student-facing workflows.
9. Appropriate performance and usability.
10. Secure failure handling and recovery.
11. Auditability and regression safety.
12. Evidence-based phase and release acceptance.

An individual feature should not be declared operational merely because its interface renders.

A phase should not be declared complete merely because its documents or proposed tests exist.

## 5. Testing lifecycle and authorization

Testing is expected to occur throughout authorized implementation checkpoints, with comprehensive system validation planned for Phase 08.

The intended lifecycle is:

1. Identify relevant requirements and decisions.
2. Establish the specific authorized testing scope.
3. Define prerequisites and expected results.
4. Establish a suitable, controlled environment.
5. Execute only approved procedures.
6. Capture current evidence.
7. Record pass, fail, blocked, or skipped outcomes honestly.
8. Register confirmed defects and unresolved observations appropriately.
9. Re-test fixes under a separately authorized scope.
10. Assess requirement coverage and owner acceptance.

### Authorization boundary

A test plan does not grant permission to execute a test.

Each repository inspection, command, external request, database connection, test run, or environment modification remains subject to the applicable project-owner authorization.

This document does not authorize a test by itself; every execution remains bounded by the applicable owner-approved checkpoint.

## 6. Test categories

| Test category | Intended purpose |
|---|---|
| Static review | Inspect approved code or documentation without asserting runtime behavior |
| Unit testing | Check isolated functions and business rules |
| Backend integration testing | Verify service, API, persistence, and authorization interactions |
| Database testing | Verify real connectivity, writes, reads, and durability |
| Frontend integration testing | Verify screens and backend outcomes together |
| System testing | Verify end-to-end student and management workflows |
| RAG evaluation | Verify eligible-source retrieval and factual citation grounding |
| Security and privacy testing | Verify authorization, isolation, and protected processing |
| Negative-path testing | Confirm prohibited actions and invalid states are rejected |
| Failure and recovery testing | Verify truthful handling of unavailable services and interrupted actions |
| Usability and accessibility testing | Evaluate supported device interactions and readability |
| Compatibility testing | Validate approved Android devices and browser environments |
| Regression testing | Detect unintended behavior after authorized changes |
| Acceptance testing | Determine whether evidence satisfies requirements and approved decisions |

The exact tools, frameworks, environments, and scheduling remain to be verified or approved.

## 7. Test environments and prerequisites

Future test execution should identify the relevant environment explicitly.

Potential environment categories include:

- Local development.
- Controlled integration testing.
- Authorized staging or preproduction.
- Production verification where specifically permitted.

These categories are conceptual and do not claim that corresponding deployed environments currently exist.

### Prerequisite evidence

Before an applicable integrated test, record:

- The authorized checkpoint and permitted operations.
- Relevant repository revision or inspected file versions.
- Frontend and backend configuration.
- Database availability.
- Authentication and test account arrangements.
- External-provider configuration or approved mock behavior.
- Permitted official institutional test sources.
- Controlled student concern test data.
- Applicable test fixtures.
- Approved device or browser targets.
- Required cleanup or retention rules.

Sensitive credentials and private student data must not be copied into reports.

### Dependency control

A failed prerequisite must be reported as blocked or failed according to the actual observed behavior; it must not be quietly replaced with simulated success.

## 8. Test-data management

Test data must preserve the distinction between:

- Official approved institutional information.
- Pending or rejected institutional information.
- Changed versions requiring renewed approval.
- Withdrawn or superseded versions.
- Deliberately insufficient evidence.
- Conflicting institutional sources.
- Simulated/demo content.
- Private student concerns.
- Authentication accounts and sessions.

### Required safeguards

- Use synthetic personal information unless an authorized process approves otherwise.
- Do not expose genuine student concern data through shared reports.
- Do not insert private test records into public RAG retrieval.
- Preserve source-version and provenance identity.
- Avoid transmitting pending fixtures to real external AI providers.
- Prevent test data from being mistaken for official university publications.
- Establish cleanup rules before any state-changing test.

The exact fixture format and dataset ownership are open design details.

## 9. Test case identification and structure

A proposed test identifier convention is:

`TC-<AREA>-<NUMBER>`

Examples:

- `TC-AUTH-001`
- `TC-RBAC-001`
- `TC-KB-001`
- `TC-RAG-001`
- `TC-MEMO-001`
- `TC-CONCERN-001`

These identifiers are documentation proposals, not verified existing test filenames.

### Required test case fields

| Field | Purpose |
|---|---|
| Test ID | Stable reference for the test |
| Requirement IDs | Relevant FR/NFR coverage |
| Decision IDs | Applicable P00-D governance |
| Objective | Behavior or restriction being tested |
| Preconditions | Required environment and approved data |
| Procedure | Authorized steps to perform |
| Expected result | Specific observable outcome |
| Actual result | What execution demonstrated |
| Result status | Pass, Fail, Blocked, Skipped, or Not Run |
| Evidence | Logs, screenshots, output, or other permitted references |
| Environment | Relevant runtime, configuration, and platform |
| Execution date | Date of actual execution |
| Executor | Person or authorized agent performing the test |
| Linked defects | Relevant entries in `BUGS.md` |
| Limitations | Missing evidence, conditions, or coverage |

Fields describing actual execution must not be filled in before the relevant test occurs.

## 10. Test execution and requirement assessment statuses

### Test execution status

| Status | Meaning |
|---|---|
| Not Run | The test has not been executed for the relevant baseline |
| Passed | Actual observed results satisfy the defined expectations |
| Failed | Actual results contradict one or more expectations |
| Blocked | A prerequisite or external condition prevents meaningful execution |
| Skipped | Execution was intentionally omitted, with a recorded reason |

These are proposed reporting labels.

### Requirement assessment status

| Status | Meaning |
|---|---|
| Not Verified | No sufficient current evidence establishes the requirement |
| Partial Evidence | Some behavior is supported but material acceptance gaps remain |
| Verified for Reviewed Scope | Evidence supports a defined subset or context |
| Accepted | The owner explicitly accepts the relevant requirement or checkpoint evidence |
| Open Limitation | A known, documented gap prevents unconditional acceptance |

A test passing is not automatically equivalent to owner acceptance of an entire requirement.

A requirement can require multiple positive, negative, integration, and security tests.

## 11. Authentication and role-based authorization testing

**Relevant requirements:** FR-001–FR-005, FR-024, FR-030; NFR-007.  
**Approved decision:** D-002.

Future tests should include:

1. Correct registered-user login.
2. Invalid credential rejection.
3. Appropriate inactive-account handling.
4. Secure password recovery.
5. Expired recovery mechanism rejection.
6. Recovery replay prevention.
7. Successful logout.
8. Revoked or expired session denial.
9. Student-only features under Student authorization.
10. Admin-only operations under Admin authorization.
11. Knowledge-Base Manager review operations under the separate manager role.
12. Direct backend access attempts that bypass frontend navigation.
13. Prohibition of client-controlled role escalation.
14. Prevention of stale privileged responses after logout.
15. Appropriate behavior when the database is unavailable.

Frontend button visibility is not sufficient proof of backend RBAC.

The final permission matrix and account-provisioning rules require later approval.

## 12. MongoDB and persistence testing

**Relevant requirements:** FR-001, FR-022, FR-032, FR-035; NFR-004, NFR-007, NFR-012.

Phase 01A verification is ongoing and must cover:

- Real connection establishment.
- Correct configuration without revealing credentials.
- Connection failure reporting.
- Database read and write operations.
- Durable persistence after process restart.
- Appropriate collection and index behavior.
- Source-version storage.
- Review and audit records.
- Protected concern records.
- Duplicate and concurrent operation handling.
- Recovery behavior after an interrupted request.

The prior `ECONNREFUSED` result and the later fixed-output `ATLAS_PING=FAIL` result do not establish a DNS, credential, allow-list, TLS, Atlas, or application-code cause. The intended target configuration is now source- and test-validated, but successful connection, reads, writes, restart durability, live schemas, and live indexes remain unverified.

### 12.1 `P01A-MONGODB-CONFIG-FIX-01` evidence — 2026-11-09

| Check | Actual result | Limitation |
|---|---|---|
| `node --test test/config.test.mjs` | PASS — 5/5 | Fictional configuration and injected clients only; no database operation |
| `node --test test/rag.test.mjs` | PASS — 14/14 | Includes explicit demo and configured-live failure regression coverage |
| `npm test` | BLOCKED before the test script — NVM event `NVM4306` | No reinstall or NVM repair was authorized |
| Direct declared test command, `node test/run.mjs` | PASS — 85/85 | Local backend suite; not full SRS or production acceptance |
| Effective private configuration validation | `CONFIG_VALIDATION=PASS`; `DATABASE_TARGET=PASS` | Secret values were neither printed nor recorded |
| One isolated direct-driver Atlas attempt | `ATLAS_PING=FAIL`; `CLIENT_CLOSE=PASS` | One attempt only; no raw error or root-cause classification; no writes, bootstrap, indexes, or seeding |

Regression coverage confirms that a missing live database name is rejected, both legacy names are rejected, `trail_db` is selected by the connection initializer, provisioning rejects a legacy target before password input or database work, explicit no-URI demo mode remains labeled, and configured live connection failure is propagated rather than represented as successful demo startup.

This document is not permission to troubleshoot or connect to MongoDB.

## 13. Institutional source submission and provenance testing

**Relevant requirements:** FR-025–FR-029, FR-032; NFR-005–NFR-006.  
**Approved decisions:** D-003, D-004.

Future positive-path tests should verify:

- Registration of appropriate official university webpages.
- Permitted public source retrieval and extraction.
- Institutional document submission.
- Manual institutional information submission.
- Correct issuing-office metadata.
- Required supporting references.
- Accurate submission and review-pending confirmation.

Negative tests must include:

- Unsupported or unsafe URLs.
- Missing issuing office.
- Missing independent official supporting reference for manual entries.
- Unsupported or malformed uploads.
- Unauthorized source submission.
- Source submission incorrectly displayed as approval.
- Forged or inconsistent provenance.

The final authenticity-validation rules and supported file formats remain open.

## 14. Independent knowledge-review testing

**Relevant requirements:** FR-030–FR-035; NFR-007, NFR-012.  
**Approved decisions:** D-002, D-003, D-005, D-010.

The required review behavior must be verified through both successful and denied operations.

### Positive scenarios

- A permitted Admin or manager submits content.
- A different eligible Knowledge-Base Manager reviews the exact version.
- Approval is recorded with reviewer attribution.
- The approved version becomes eligible only when all conditions are met.
- Rejection is retained and enforced.

### Negative scenarios

- Student attempts to review or approve.
- Admin attempts independent manager approval.
- Submitter attempts to approve their own version.
- Missing required provenance.
- An approval request targets a changed version.
- Concurrent decisions conflict.
- Stale approval attempts are replayed.
- Rejected content is requested through student retrieval.

An approval display alone does not establish persistence, version correctness, or independent review.

## 15. Source versioning and update testing

**Relevant requirements:** FR-031–FR-035; NFR-012.  
**Approved decisions:** D-005, D-010.

Future tests must establish:

1. An initial approved version remains individually identifiable.
2. Changed content receives a distinct version identity.
3. New content remains pending until reviewed.
4. Approval is not inherited from an earlier version.
5. The previous approved version remains eligible only while valid and not withdrawn or superseded.
6. New approval applies only to the exact reviewed version.
7. Withdrawn or superseded material is excluded from current retrieval.
8. Cached and indexed material respects current eligibility.
9. Historical decisions remain traceable.
10. Concurrent refresh and review operations do not bypass controls.

The exact state machine, change-detection algorithm, and consistency mechanism remain unresolved.

## 16. RAG retrieval and citation testing

**Relevant requirements:** FR-006–FR-012, FR-036; NFR-003–NFR-006.  
**Approved decision:** D-007.

The intended RAG tests must address:

- University-related question submission.
- Retrieval from approved, eligible source versions.
- Relevant follow-up conversation context.
- Session isolation.
- Supported factual statements.
- Accurate source and version citations.
- Unsupported answers when evidence is insufficient.
- Conflicting or outdated source information.
- Provider failures and safe error messages.
- Retrieval failures distinct from empty approved coverage.

### Claim-level citation evaluation

A citation is substantively correct only when the underlying approved source supports the factual statement for which it is provided.

Evaluation must examine:

- The claim.
- The cited source.
- The exact source version.
- The relevant supporting passage.
- Whether the source actually supports the claim.
- Whether the source was eligible at the time of use.

A source marker's presence alone is not a sufficient passing condition.

Exact citation quality thresholds and evaluation datasets require subsequent approval.

## 17. External AI and embedding-provider boundary tests

**Relevant requirements:** FR-007, FR-027, FR-031, FR-034, FR-036; NFR-009.  
**Approved decision:** D-006.

A critical acceptance condition is that pending and otherwise unapproved institutional content must not reach external AI-generation or embedding providers.

### Required negative scenarios

- Initial unapproved webpage submission.
- Pending document upload.
- Pending manual entry.
- Changed version awaiting review.
- Rejected source.
- Withdrawn or otherwise ineligible source.
- Retry of a failed ingestion job.
- Scheduled refresh of a changed source.
- Approval revoked while a job is queued.
- Stale worker request using earlier eligibility.

### Verification evidence

Future testing should inspect authorized provider-call boundaries or controlled substitutes sufficient to demonstrate that prohibited content was not transmitted.

Actual external provider calls may be made only within separately approved test scopes and applicable privacy restrictions.

The absence of a visible UI answer is not proof that no external transmission occurred.

## 18. University information and memorandum testing

**Relevant requirements:** FR-013–FR-019.  
**Approved decision:** D-008.

### Institutional information

Future tests must examine:

- University information categories.
- Enrollment and academic-calendar coverage.
- Documentary requirements.
- Office locations, public contacts, and services.
- University policies and procedures.
- Relevant official source accuracy.
- Appropriate handling of missing approved coverage.

### Memoranda

Future tests must examine:

- Display of approved official memoranda and announcements.
- Issuing-office metadata.
- Relevant dates and source references.
- Period selection, including the current week.
- Asia/Manila date interpretation.
- Period boundary cases.
- Effective and publication-date distinctions where applicable.
- Withdrawn or superseded records.
- Period-specific empty results.

When no approved memorandum matches, the application must not claim that the university issued no memorandum.

The precise current-week convention remains open for later owner approval.

## 19. Student concern testing

**Relevant requirements:** FR-020–FR-023; NFR-009.  
**Approved decision:** D-009.

Future testing should verify:

1. Appropriate access to the concern form.
2. Required-field validation.
3. Server-side validation.
4. Durable persistence.
5. Persistence after backend restart.
6. Correct confirmation following successful storage.
7. Accurate failure when persistence fails.
8. Duplicate-submission controls.
9. Unauthorized read denial.
10. Separation from public institutional retrieval.
11. Appropriate retention and privacy handling.
12. Correct representation of office acknowledgement and resolution.

A concern saved by TRAIL must not be described as officially acknowledged or resolved without an authorized office workflow.

A local demonstration preview is not sufficient evidence for FR-022.

## 20. Security and privacy testing

**Relevant requirements:** FR-003, FR-036; NFR-007–NFR-009.

Testing must eventually establish suitable safeguards for:

- Authentication and session handling.
- Backend RBAC.
- Privileged account provisioning.
- Password storage and recovery.
- API and database secrets.
- Sensitive logs.
- Cross-user data isolation.
- Private concern access.
- Confidential institutional records.
- Source authenticity and unsafe URL processing.
- Document parsing and prompt-injection boundaries.
- Approved external-provider data processing.
- Audit trail integrity and access.

The original privacy requirement references Republic Act No. 10173.

Security testing must not be described as legal compliance certification.

Testing involving sensitive data, production services, security scanning, or external providers requires explicit authorization and appropriate scope controls.

## 21. Usability, accessibility, performance, and compatibility testing

**Relevant requirements:** FR-004, FR-006, FR-013–FR-023; NFR-001–NFR-004, NFR-010.

Future evaluation should examine:

- Clear navigation and instructions.
- Readable text.
- Sufficient contrast.
- Appropriately sized touch controls.
- Understandable validation errors.
- AI processing indicators.
- Chat and citation readability.
- Memorandum selection usability.
- Concern form usability.
- Appropriate mobile and web layouts.
- Keyboard, focus, and assistive-technology behavior where applicable.
- Network interruption handling.
- Response-time behavior.

### Open acceptance targets

The project has not yet approved specific numerical performance thresholds, accessibility conformance levels, screen-size breakpoints, or a final Android/browser compatibility matrix in this documentation baseline.

These values must be approved before final acceptance testing.

They must not be invented as existing project standards.

## 22. Demo-mode and failure-injection testing

**Relevant requirements:** FR-011–FR-012, FR-022; NFR-004.  
**Approved decision:** P00-D-DEMO.

Historical development demo behavior may remain during early phases when explicitly labeled.

Tests must establish that:

- Demo mode is clearly identifiable.
- Simulated answers are not represented as approved institutional retrieval.
- Simulated authentication is not represented as real database-backed authentication.
- Local concern previews are not represented as durable submissions.
- Backend or MongoDB outages are reported truthfully.
- AI-provider failure does not silently trigger fake successful answers.
- The final live application does not depend on demo fallback after the separately approved retirement checkpoint.

The current project does not authorize immediate demo removal.

## 23. Requirement-to-test coverage register

The following coverage register proposes verification obligations. Every row is **Not Run for the current documentation checkpoint**.

### Functional requirements

| Requirement | Principal future verification |
|---|---|
| FR-001 | Registered login, valid and invalid credentials |
| FR-002 | Secure recovery, expiry, replay prevention |
| FR-003 | Three-role backend RBAC and denial |
| FR-004 | Student dashboard and navigation |
| FR-005 | Logout, session expiry and stale responses |
| FR-006 | Student chat submission and integration |
| FR-007 | Approved eligible-source retrieval |
| FR-008 | Configured AI response and evidence grounding |
| FR-009 | Follow-up context and user isolation |
| FR-010 | Correct, substantively supporting citations |
| FR-011 | Accurate insufficient-evidence behavior |
| FR-012 | AI/retrieval service failure messages |
| FR-013 | Organized university information categories |
| FR-014 | Approved enrollment, calendar and requirements data |
| FR-015 | Approved office locations, contacts and services |
| FR-016 | Approved policies and procedures |
| FR-017 | Approved memoranda with office, date and source |
| FR-018 | Selected period, current week and Manila-time filtering |
| FR-019 | Truthful selected-period absence message |
| FR-020 | General concern form availability |
| FR-021 | Frontend and backend required-field validation |
| FR-022 | Durable concern storage and truthful confirmation |
| FR-023 | Distinct official acknowledgement and resolution |
| FR-024 | Protected administrative interface |
| FR-025 | Official webpage registration |
| FR-026 | Permitted webpage retrieval and processing |
| FR-027 | Document upload and approval-safe processing |
| FR-028 | Authorized manual institutional submission |
| FR-029 | Issuing office and official supporting reference |
| FR-030 | Independent manager review, rejection and deactivation |
| FR-031 | Exclusion of unapproved or inactive information |
| FR-032 | Source origin, review and approval metadata |
| FR-033 | Source change detection and review flags |
| FR-034 | Fresh approval before updated content retrieval |
| FR-035 | Version history and administrative activity records |
| FR-036 | Confidential-record exclusion and no official-record modification |

### Non-functional requirements

| Requirement | Principal future verification |
|---|---|
| NFR-001 | Clear navigation and instructions |
| NFR-002 | Readability, contrast and touch-control usability |
| NFR-003 | AI loading indicator and approved response-time criteria |
| NFR-004 | Network, database and provider failures |
| NFR-005 | Verified answers grounded in approved content |
| NFR-006 | Source and record traceability |
| NFR-007 | Secure password handling and backend authorization |
| NFR-008 | Backend credential and API-key protection |
| NFR-009 | Personal-information safeguards and privacy |
| NFR-010 | Approved Android and modern-browser compatibility |
| NFR-011 | Authorized information updates without source-code edits |
| NFR-012 | Source, verification and revision integrity |

The original requirement wording remains authoritative in `REQUIREMENTS_TRACEABILITY.md`.

This register does not replace the original SRS or certify any requirement as complete.

## 24. Approved-decision coverage register

| Decision | Required future verification |
|---|---|
| D-001 | Native Node.js preservation and authorized incremental Express integration |
| D-002 | Three distinct backend-enforced roles |
| D-003 | Official issuing-office origin and independent review |
| D-004 | Manual-entry official supporting reference |
| D-005 | Fresh exact-version approval |
| D-006 | No external AI processing of pending content |
| D-007 | Substantive claim-to-evidence citation support |
| D-008 | Selected-period memoranda using Asia/Manila |
| D-009 | Private durable concerns and honest office-status semantics |
| D-010 | Audit history, reviewer identity, versioning and retention |
| P00-D-DEMO | Explicit demo behavior and authorized retirement conditions |

These checks complement, rather than replace, the original SRS requirement coverage.

## 25. Defects, regression, and evidence reporting

### Defect linkage

A failed current test should be evaluated for an evidence-based defect record under `BUGS.md`.

Historical risks should not automatically become confirmed bugs.

### Regression obligations

Following an authorized change, re-test:

- The directly affected capability.
- Closely related integration boundaries.
- Applicable security and privacy constraints.
- Existing approved governance invariants.
- Previously reported confirmed defects.
- Relevant SRS and decision mappings.

### Execution summary

Each authorized test report should distinguish:

| Metric | Meaning |
|---|---|
| Defined | Number of test cases specified |
| Executed | Number actually run |
| Passed | Executed cases meeting expectations |
| Failed | Executed cases contradicting expectations |
| Blocked | Cases prevented by unmet prerequisites |
| Skipped | Intentionally omitted cases and reasons |
| Unverified | Requirements or capabilities lacking sufficient current evidence |

Report the environment, date, relevant version, executor, permitted actions, evidence, limitations, and linked defects.

Do not present a historical passing count as a current result.

## 26. Acceptance criteria and project authority

### Maintenance and acceptance criteria

`TESTING.md` remains acceptable as a living foundational reference when:

1. All 36 FR and 12 NFR identifiers are represented.
2. All approved P00-D decisions are included.
3. Historical testing and current execution evidence remain separate.
4. No new test run is falsely claimed.
5. Positive and negative test strategies are included.
6. MongoDB, authentication and RBAC verification obligations are covered.
7. Source provenance, exact-version approval and provider gating are covered.
8. RAG citations require substantive support.
9. Memorandum and concern requirements are preserved.
10. Security, privacy, performance and compatibility testing are addressed.
11. Test statuses and evidence expectations are explicit.
12. Defect, regression and change-control links are defined.
13. Unapproved technical thresholds are not invented.
14. The document aligns with accepted project records.
15. Its Markdown structure is complete and readable.
16. The project owner accepts the documentation.

### Future operational acceptance

Phase 08 acceptance requires current evidence or explicitly documented, owner-reviewed limitations for all original requirements and applicable decisions.

Passing tests do not automatically prove full compliance, legal compliance, or production readiness.

### Change control and authority

Future test-plan changes must identify the affected requirements, approved checkpoint, evidence, relevant documents, and owner decision.

ChatGPT may draft and review documentation.

Codex may inspect or modify the local repository only under explicit, bounded owner authorization.

The project owner retains final authority over testing, scope, repository operations, acceptance, and phase advancement.

Preparation or acceptance of this document does not by itself authorize test execution, database access, security scanning, provider requests, or implementation work outside an owner-approved checkpoint.

## P01B-KNOWLEDGE-SOURCE-MANAGEMENT-01 execution evidence (2026-11-20)

Local isolated verification used Node.js v22.23.2 and in-memory/fake persistence only; no `.env`, Atlas, provider, real account, or real university source was accessed.

- Focused `auth.test.mjs` plus `knowledge.test.mjs`: initial run 70/71 because a new test supplied unsupported response fields to an edit request; the test input was corrected to exercise the intended submitted-draft conflict, and the focused knowledge suite then passed 24/24.
- Full backend runner: 112/112 passed, 0 failed.
- TypeScript `tsc --noEmit`: passed.
- Focused ESLint over changed frontend/backend/tests: passed.
- Rendered browser/device testing: NOT TESTED; no preview server was started in this checkpoint.

Coverage establishes protected manager route access, safe manual draft validation, version preservation, ownership rejection, submission state, lack of draft chunks/embeddings, exclusion from public retrieval, and regression of existing authentication and approved-content retrieval. It does not establish live Atlas persistence, rendered interaction quality, independent review, or publication.

## P01B-DASHBOARD-ROLE-REFINEMENT-01 execution evidence (2026-11-25)

Local frontend verification used the installed Node.js v22.23.2 executable directly because the NVM shim reported that no active version was selected.

- TypeScript `tsc --noEmit`: passed.
- Focused ESLint for both dashboards and the shared dashboard component: passed.
- Source inspection confirmed the Admin Dashboard has no knowledge-source controls and that all working management links target existing protected routes.
- Relevant automated UI tests: NOT FOUND in the inspected repository scope.
- Rendered browser/device testing, navigation interaction, and narrow/wide viewport inspection: NOT TESTED because no browser/device inspection environment was available.

These results establish static type and lint correctness. They do not establish rendered layout quality, live API availability, or runtime navigation behavior.

## P01B-KB-MANAGER-PASSWORD-RECOVERY-01 execution evidence (2026-11-25)

The isolated manager recovery test passed 1/1. The full backend runner passed 118/118. TypeScript and focused ESLint passed. Tests used memory fixtures; no live database, real email, or real accounts were used. Rendered browser/device testing was NOT TESTED. The manager request flow, generic responses, Admin approval, password hashing, session revocation, and repeated-approval rejection have automated evidence. Live MongoDB transaction behavior and rendered one-time credential interaction remain unverified.

## P01B-STAFF-FORGOT-PASSWORD-ROLE-01 execution evidence (2026-11-25)

Local verification used the installed Node.js v22.23.2 executable directly and isolated in-memory authentication fixtures. No `.env`, Atlas, local MongoDB, or real account was accessed.

- Focused authentication suite: 50/50 passed.
- Full backend regression runner: 117/117 passed.
- TypeScript `tsc --noEmit`: passed.
- Focused ESLint over the changed frontend, backend, and test files: passed.
- Backend syntax checks: passed.
- Source inspection confirms Admin selection supplies no Forgot Password handler, while Knowledge-Base Manager selection supplies the link and the Student Login source was unchanged.
- Rendered dropdown interaction and browser/device navigation: NOT TESTED because no rendered UI inspection environment was available.

Coverage confirms generic public responses, no Admin or Knowledge-Base Manager assistance records, rejection of Staff-linked reset tokens, unchanged Student recovery, exact Staff login-role matching, and existing authorization regression. It does not establish a functional Knowledge-Base Manager recovery mechanism; that remains a separately authorized feature.

## P01B-GLOBAL-TYPOGRAPHY-VERIFY-01 local checks (2026-11-25)

Static inspection found that `src/components/source-card.tsx` applied the 28-point page-title token to source titles inside citation cards. It was corrected to the 18-point card-heading token. TypeScript `tsc --noEmit` and focused ESLint passed using the installed Node.js v22.23.2 binary. No rendered browser or device inspection was performed; narrow/wide layouts and accessibility font scaling remain NOT TESTED.

## P01B-LEGACY-ADMIN-KNOWLEDGE-SECURITY-01 local checks (2026-11-25)

The legacy Admin knowledge endpoints are retired behind the existing Admin guard, and the automatic source-refresh scheduler is no longer started. Isolated tests use memory knowledge and authentication stores; no live database or external provider was contacted.

- Backend syntax checks for `src/app.mjs` and `src/server.mjs`: passed.
- Focused authentication tests: 51/51 passed. They verify that retired knowledge endpoints reject anonymous, Student, Knowledge Manager, and Admin requests without calling knowledge mutation methods; unrelated Admin account routes retain coverage.
- Focused knowledge tests: 24/24 passed. Existing Manager draft/version/submit and published retrieval coverage remains in place.
- Focused verified-RAG tests: 20/20 passed. Draft submission remains private, previously published documents remain available, and the retired HTTP refresh route has no fetch side effect.
- Full backend regression runner: 118/118 passed after updating two tests that had used retired Admin knowledge routes.
- Frontend TypeScript `tsc --noEmit` and focused ESLint for the changed frontend files: passed.

These checks do not establish a completed independent review/publishing workflow or live database behavior. Historical internal knowledge-store approval and refresh methods remain in source but have no active HTTP or startup entry point in this checkpoint.

## P01B-CUSTOM-KB-MANAGER-UI-01 local checks (2026-11-25)

TypeScript and focused ESLint checks passed for the Manager dashboard and source-management screen. Route and handler connections were inspected in source. No relevant automated frontend UI test was found in the inspected `src/` test/spec file set. Rendered desktop/mobile, keyboard interaction, and accessibility font-scaling verification were NOT TESTED because no local browser/device inspection tool was available. No backend or database operation was run for this UI checkpoint.

## P01B-OFFICE-MANAGEMENT-01 local verification (2026-11-30)

Executed with the installed Node.js v22.23.2 binary directly, using isolated fixtures only:

- `node --test test/offices.test.mjs` from `server/`: 6 passed, 0 failed, exit 0. Initial fixture failures (ObjectId cloning and synthetic bearer-token length) were corrected before the passing run; production expectations were retained.
- `node test/run.mjs` from `server/`: 124 passed, 0 failed, 0 skipped, exit 0. This includes existing authentication/account management, recovery, configuration, knowledge-manager drafts and retrieval regression.
- `node --check` for backend app, MongoDB initialization, Office store, Office tests and full test runner: all passed, exit 0.
- `node node_modules/typescript/bin/tsc --noEmit`: passed, exit 0.
- Focused ESLint for Office screen/service, Admin Dashboard, root layout, backend app, MongoDB initialization, Office store and Office tests: passed, exit 0 after fixing a render-time ref update flagged by React Hooks lint.

Office tests cover index definitions/collation, ObjectId versus UUID identity, date storage, trimmed/case-insensitive duplicate names and concurrent creation, literal search, optional-field removal, edit collisions, inactive listing, status changes, malformed/unknown IDs, strict input allowlists, safe storage errors, and API CRUD without deletion. Real authentication-service guards reject synthetic anonymous/demo/Student/Manager/inactive/expired/revoked callers before Office access. The in-memory collection models index behavior; it does not prove a deployed MongoDB collation/index or live persistence.

Rendered browser/device, responsive viewport interaction, keyboard behavior and inline confirmation interaction: NOT TESTED; no browser/device inspection tool was available. No live MongoDB, real account, `.env`, backend bootstrap, or Git operation was used. No assignment collection or synchronization was implemented. Office deactivation tests concern the Office record only.

## P01B-WEB-SESSION-PERSISTENCE-01 verification (2026-11-30)

Confirmed cause by source inspection: session state existed only in frontend module memory and route guards had no restoration gate. New isolated tests load the actual TypeScript auth/storage modules with synthetic API, React subscription, and browser-storage dependencies; no account, live API or database is used. Checks cover Student/Admin/Manager restoration from backend identity, mandatory-password-change flags, untrusted local-role rejection, expired/malformed/demo credentials, definitive 401/403 invalidation, transient failure/retry, malformed backend success, logout during pending validation, duplicate-startup single-flight validation and denied storage.

Commands used the installed Node.js v22.23.2 binary: `node --test test/web-session.test.mjs test/auth.test.mjs` passed 56/56 (51 existing authentication tests plus the initial five restoration tests), exit 0. After adding the sixth restoration case, `node --test test/web-session.test.mjs` passed 6/6, exit 0. `tsc --noEmit` and focused ESLint for auth.ts, web-session.ts, _layout.tsx and web-session.test.mjs passed, exit 0. The tests emit Node's existing experimental TypeScript-stripping warning. Production backend files did not change; a full backend regression was not rerun. The new suite is registered in `server/test/run.mjs`.

Actual Chrome refresh, protected deep-link preservation, loading/error UI, browser reopening, and native rendering: NOT TESTED. Manual acceptance: for each role sign in and refresh its protected route; verify the same authorized destination after validation, then repeat with mandatory initial-password change. Logout and refresh must remain logged out. With an independently authorized test account, repeat after expiry, deactivation or password reset/revocation; restoration must fail. During a temporary API outage, refresh must show the verification retry screen with no protected access; restoring connectivity and choosing Try again should validate normally. SessionStorage does not promise persistence after closing a tab/browser. No live account changes or browser operations were performed by this checkpoint.

## P01B-OFFICE-OPTIONAL-WEBSITE-01 verification (2026-11-30)

Current source inspection confirmed that Office website input already had no required validation, the service type already allowed omission, and the backend already omitted blank optional values. The form now explicitly labels Public website URL as optional. Added isolated store and HTTP regressions cover omitted/empty/whitespace websites, valid HTTP(S), invalid nonempty URLs, unrelated edits preserving a website, clearing it, retaining submitted email/phone, and compatible listing without contacts. Existing backend rules and contact-object replacement semantics remain unchanged.

Using the installed Node.js v22.23.2 binary: `node --test test/offices.test.mjs` passed 8/8 (exit 0); `node test/run.mjs` passed 126/126, 0 skipped (exit 0); frontend `tsc --noEmit` passed (exit 0); focused ESLint for `src/app/office-management.tsx` and `server/test/offices.test.mjs` passed (exit 0). No live database or migration was used. Rendered form interaction was NOT TESTED; code inspection confirms missing website values use an empty input fallback and no website link is rendered by the Office list.


## P01B-OFFICE-ASSIGNMENT-01 / P01B-SESSION-REFRESH-UI-01 verification (2026-11-30)

Isolated checks used the installed Node.js v22.23.2 binary, without environment-file inspection, database connections, real accounts, or provider calls.

- Focused `node --test test/assignments.test.mjs test/offices.test.mjs test/web-session.test.mjs`: 20/20 passed (six assignment cases, eight Office cases, six restoration cases), exit 0, after correcting a fixture assertion that incorrectly required a transaction for Office reactivation.
- Final expanded `node --test test/assignments.test.mjs`: 8/8 passed, exit 0, including failed lifecycle rollback and concurrent Manager deactivation/competing assignments.
- Full `node test/run.mjs`: 138/138 passed, 0 skipped, exit 0. The running process had loaded the initial six assignment tests; the two added cases passed separately afterward. Production backend code was unchanged after this regression started.
- TypeScript `tsc --noEmit`: passed, exit 0, after fixing a nullable Office-label expression.
- Focused ESLint across changed frontend, backend and fixture files: passed, exit 0.
- Backend syntax checks for app, assignment store, Office store, MongoDB initialization, auth service/store and assignment tests: passed, exit 0.

Assignment tests cover index declarations, same-Office idempotence, retained reassignment history, shared Offices, parent eligibility, injected fields, UUID validation, Office/Manager lifecycle, credential-version revocation, no restoration on reactivation, serialized competing operations, transaction rollback, fail-closed transaction absence and Admin HTTP boundaries. The transaction adapter serializes and rolls back synthetic writes: it verifies service coordination, not actual MongoDB snapshot/write-conflict behavior. Existing authentication, recovery, account management, knowledge and retrieval regressions passed in the full run. Session restoration tests remain unchanged and pass; visible verification text was removed only from the normal loading branch, leaving the accessible spinner, backend verification gate and error retry UI.

Rendered Chrome/mobile, confirmation clicks, responsive layouts and spinner flicker: NOT TESTED. Live transaction deployment, index creation and persistence: NOT TESTED. Lists are capped at 100; history is active-first, then newest. A Manager must be selected in the Admin screen to load their current Office and history. No office-scoped knowledge, review/publication, concerns or ticket functionality was implemented.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 verification (2026-11-30)

Using the installed Node.js v22.23.2 binary and isolated fixtures:

- `node --test test/knowledge.test.mjs test/verified-rag.test.mjs`: 44/44 passed, exit 0.
- Initial `node --test test/office-knowledge.test.mjs test/assignments.test.mjs`: 14/14 passed (six scoped plus eight assignment tests), exit 0.
- Final expanded `node --test test/office-knowledge.test.mjs`: 7/7 passed, exit 0, including serialized concurrent termination/source creation and failed source insertion rollback.
- `node test/run.mjs`: 146/146 passed, 0 skipped, exit 0. The process loaded the original six scoped tests; the added seventh passed separately. Production backend code did not change after this regression started.
- Backend syntax checks: passed, exit 0. An initial command ran from the repository root with server-relative paths and failed to locate src/app.mjs; rerunning from server/ passed.
- TypeScript and focused ESLint for changed Manager screens/service, backend route/store, scoped tests, auth/RAG fixtures and memory helper: passed, exit 0. Missing Buffer imports and duplicate imports in inspected fixtures were corrected before the final lint run.

Coverage establishes backend-bound officeId, client-override rejection, active account/password-change/assignment/Office eligibility, Office-filtered lists and private lookups, identical cross-Office/legacy/absent 404s, retained creator/status/revision rules, version history, pending submission without chunks/embeddings, changed scope after reassignment, transaction coordination and staged rollback, and role-guarded HTTP access. Auth and RAG fixtures now seed explicit synthetic Office assignments for Manager source API calls; published legacy document retrieval retains its prior assertions.

Concurrency fixtures serialize transactions and model rollback; they verify shared parent/assignment write participation and permitted operation ordering, not actual MongoDB conflict/commit behavior. No live deployment, index creation, database durability or rendered browser/device behavior was tested. Missing assignment, changed ownership and unavailable scope UI were inspected in source; actual clicks, reassignment while a screen is open and responsive layouts remain NOT TESTED. No environment files, Git, accounts, live database, external providers, source migration, publication or automatic refresh were accessed/run. Future legacy ownership claiming requires separate authorization and reviewed Office mapping.

## P01B-KNOWLEDGE-SUBMISSION-REGRESSION-01 verification (2026-11-30)

Source inspection traced Submit for review through confirmSubmit -> Alert.alert -> submitSelected -> submitKnowledgeManagerSource(id, revision) -> POST Manager source submit route -> Office-scoped transaction -> submitManagerDraft. The installed react-native-web Alert implementation is a no-op, so its confirmation callback never dispatches the request on web. No backend defect or stale saved revision was found in the inspected path. The form now uses an inline confirmation tied to the saved source ID/revision, with Cancel and Confirm submission and a duplicate-request guard. Successful responses set pending_review through the existing selected-source/list/history update path.

Using the installed Node.js v22.23.2 binary: focused knowledge + Office-scoped + assignment tests passed 40/40 (exit 0); the full backend runner passed 148/148, 0 skipped (exit 0); TypeScript and focused ESLint for the changed screen and scoped regression tests passed (exit 0). Backend implementation files did not change, so conditional backend syntax checks were not required; the test runner parsed/executed the backend code.

Submission regressions verify edited owned drafts become pending_review, unchanged version counts on repeated submission, retained source revision/draft-version number on idempotent repeat, creator restrictions, cross-Office and legacy-unassigned rejection, inactive Office/Manager and ended-assignment rejection, stale-revision rejection, intact version history and pending-content exclusion from Student retrieval. Existing assignment and published retrieval regressions passed in the full suite. No live MongoDB, real accounts, environment files, Git, approval/publication, or migration was used.

Rendered Chrome/native interaction remains NOT TESTED. Manual acceptance: open an eligible own-Office draft, save an edit, select Submit for review, verify the inline confirmation, test Cancel, then Confirm submission. Confirm pending_review appears and editing/submission controls are removed. Confirming submission must not show approval/publication success. This manual browser step was not executed during the checkpoint.

## P01B-OFFICE-LIFECYCLE-AND-ASSIGNMENT-FIX-01 verification (2026-11-30)

Source inspection traced Office Deactivate -> inline confirmation -> updateOfficeStatus -> PATCH /api/admin/offices/:id/status -> Office transaction -> endAssignments. No Alert.alert is used on this path. The confirmation was located above the entire form/list and contained obsolete assignment wording. It now appears within the Office row and gives accurate lifecycle information, a duplicate-request guard, immediate returned-status update and actionable refresh-before-retry error feedback. A deployment-specific database failure was not reproduced or diagnosed without live access.

Same-Office UI options previously included every active Office and preserved stale selections across Manager switches. Current UI excludes the current active Office, resets selection/confirmation/history on Manager changes, waits for history before presenting options, disables reassignment without alternatives, and blocks stale/same-Office submissions locally. Existing backend idempotence remains unchanged and tested.

Using the installed Node.js v22.23.2 binary: focused Office/assignment/Office-scoped knowledge tests passed 26/26 (exit 0); full `node test/run.mjs` passed 150/150, 0 skipped (exit 0); TypeScript and focused ESLint for both changed screens and assignment tests passed (exit 0), after correcting a nullable state expression detected by TypeScript. Backend syntax checks for app, Office store, assignment store and assignment test file passed (exit 0).

New regression cases cover zero/one/multiple assigned Managers, retained UUID/history/termination evidence, unchanged Manager accounts, no automatic assignment restoration after Office reactivation, exact unchanged assignment history on same-Office repeats, and new history/one-active invariant on different-Office reassignment. Existing tests cover rollback, role authorization and Office-scoped knowledge protections. Transaction fixtures serialize and roll back synthetic records; they do not establish live MongoDB conflict behavior or deployment transaction availability.

Rendered Chrome/mobile acceptance remains NOT TESTED. Manual checks: scroll to a lower Office row, select Deactivate, confirm that its inline confirmation is visible, Cancel once, then confirm and verify inactive status plus ended assignments with Manager accounts still active. Reactivate and confirm assignments stay inactive. Switch between Managers with different current Offices; selections must clear, current Offices must be excluded, and a Manager with no alternative active Office must have reassignment disabled. If the running application still reports a transaction/storage error, retain the sanitized response for a separately authorized deployment investigation. No live database, environment files, Git, migration or unrelated feature operations occurred.
