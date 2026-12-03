# TRAIL AI Desk — Testing, Quality Assurance, and Acceptance Reference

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
