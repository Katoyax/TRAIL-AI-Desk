# TRAIL AI Desk — Implementation Reference

## Private concerns service and role-specific workspaces (2026-12-09)

Added concern-store.mjs and private Student/KBM HTTP routes, reusing native Node HTTP, existing role guards and assignmentTransaction rather than introducing another backend framework or role. Authorization locks active account/Office/assignment parents, stores one private bounded record with replies/status history and prevents cross-owner/Office reads. Duplicate/retry/revision safeguards, persistent creation limits, terminal closure and owner-selected 90-day expiration are enforced on the backend. mongo.mjs registers the concern indexes on a later authorized startup.

Added typed concerns.ts client, shared concern-workspace.tsx with StudentResourceLayout/KbmWorkspaceLayout, protected /kb-concerns and the KBM Student Concerns menu. Real Student /ticket opens submission/history/replies; explicit demo retains the former preview component. Current-session/generation checks reject stale lists/details/mutations, including Office handoff during pagination. Uncertain save/reply requests retain their retry references/text; failed detail refresh can retry without discarding an unsent reply. Existing navigation frames and explicit unsaved KBM/route decisions remain.

Tests cover private scope, parent revocation, durable retry controls, expiry, HTTP boundaries, client roles, session/race handling and UI flow. No real Atlas operation, provider request, email/attachment flow, Git action or phase advance. See TESTING.md for actual commands/results and remaining browser/native acceptance. Earlier preview-only statements describe the previous implementation.

## Shared knowledge store, distinct authoring destinations (2026-12-09)

Implemented the owner-approved diagram locally using server/src/content-types.mjs, source/version metadata validation and public DTO classification. Existing Office transactions, exact-version publication snapshots, retrieval chunks and revalidation remain authoritative. GET knowledge adds a destination filter; retrieval remains eligible across both types. src/services/university-information.ts mirrors the legacy compatibility rule. The shared Office editor assigns a type at creation and filters lists/details/Trash by type; Student browsing requests and checks university_information. Version restoration preserves the historical destination and safely clears a mismatched editor.

No collection duplication, data migration, Gemini activation, new external access or phase advancement. Existing direct Office publication does not implement the latest AGENTS independent-review requirement; this batch neither resolves nor weakens that pre-existing governance gap. Earlier broad Knowledge Base/category-only routing descriptions are superseded for the updated clients. Actual checks and limitations are in TESTING.md.

## University Information focused UI (2026-12-09)

The owner authorized the proposed Student information-card/search/filter/details design and a KBM University Information menu tab. `src/services/university-information.ts` maps existing categories and recorded dates without fetching external sources or creating new content metadata. `university-information-board.tsx` handles eligible published/demo projection, search/category filters, responsive cards, current-response details and existing safe SourceCard links.

InformationScreen requests the existing eligible catalog for this board while other sections keep their category queries. Its missing-section selection bug is fixed: an undefined category on Help no longer captures a missing route parameter. The new protected /kb-university-information route selects initialView=university in OfficeContentWorkspace. The shared editor filters its existing Office source/Trash responses, supplies categorized creation and preserves all saved-version, lifecycle, publication, cancellation and unsaved-navigation handlers. The common KBM frame and root guard include the new destination.

No production backend module, collection, request/response field, provider setup or institutional approval rule changes. Knowledge Base remains the general non-announcement catalog and can manage these same records; the University Information tab offers a focused authoring path. Isolated UI checks and a synthetic exact-version/category/withdrawal regression cover this reuse. See TESTING.md for current results and unverified live/rendered acceptance.

## Admin activity logging implementation (2026-12-09)

Owner approved account management, password assistance, university office and office-assignment activity capture, excluding knowledge/announcements. `server/src/db/activity-log-store.mjs` implements the allowlisted intent/result journal, sanitized dependency failures, exact filters and bounded compound-cursor reads. Existing Admin mutation routes in app.mjs wrap their established business services; Mongo initialization adds the dedicated collection indexes. API/DATABASE/SECURITY_PRIVACY document non-atomic finalization and privacy limits. No replacement of the native HTTP backend or institutional governance change is included.

`/admin-activity-logs` replaces the disabled Admin menu placeholder using the existing shared frame, role guard, API/session service and design tokens. The read-only page supports category/result/date/Admin-reference filters, refresh/retry, pagination and expandable reference details. Dates use Asia/Manila; completed, rejected and unconfirmed results are explained without inventing changes or historic activity. Session/filter changes cancel reads and suppress stale rows. KBM and Student navigation are unchanged by this checkpoint.

New journal/client and UI checks cover authorization, response redaction, failure handling, dates, pagination and stale results. Existing Admin HTTP fixtures now use the real journal over synthetic storage. A pre-existing acceptance test child import used the wrong working directory under npm --prefix server; its test-only cwd now resolves the repository. Current checks and remaining live/rendered acceptance are recorded in TESTING.md. This supersedes the earlier Planned-only activity menu state without advancing any phase.

## Activity Logs placeholder moved to Admin (2026-12-07)

Removed the planned Activity Logs item from KbmWorkspaceLayout and added an equivalent disabled Planned history-icon item to AdminWorkspaceLayout. It appears under ADMINISTRATION and remains accessible by label in collapsed navigation. No route/service/database implementation was found or added for this menu item. Existing UI checks now expect absence in KBM and truthful disabled status in Admin; TESTING.md records actual results.

## Student navigation scrollbar styling (2026-12-07)

StudentResourceLayout's navigation ScrollView now has `id="trail-student-navigation"`. The existing scoped scrollbar selectors in `src/global.css` include it alongside Admin/KBM IDs, covering the Student sidebar in every shared-frame destination and mobile drawer. Previous rules targeted staff IDs only. Main-content scrolling, Student layout/actions and native scroll handlers are unchanged; no new scrolling implementation was added. TESTING.md records current checks and visual limits.

## Scoped staff navigation scrollbars (2026-12-07)

AdminWorkspaceLayout and KbmWorkspaceLayout identify their existing navigation ScrollViews as `trail-admin-navigation` and `trail-kbm-navigation`. `src/global.css` targets only those IDs for standard thin transparent-track scrollbars, legacy WebKit fallback and forced-colors override. The installed React Native Web adapter supports the standard `id` prop; no custom scroll/drag handlers or hidden scroll indicators were introduced. Student components, content scrollers, navigation and data behavior remain unchanged. Current checks and pending browser/OS visual acceptance are recorded in TESTING.md.

## Shared staff profile presentation (2026-12-07)

`src/components/staff-profile.tsx` provides the inspected Student card presentation for safe name/email/account fields and optional Office text. It owns its scroller; staff frames use `scroll=false` to avoid nesting. `src/app/admin-profile.tsx` renders only the current eligible Admin's display fields. `_layout.tsx` registers that route inside the existing Admin guard and applies the common light-header status-bar foreground.

AdminWorkspaceLayout adds My Profile in ACCOUNT above Settings and a profile header-avatar action. KbmWorkspaceLayout's header avatar uses its existing navigation delegation, preserving editor unsaved decisions. The KBM dashboard replaces its plain profile panel with StaffProfile while retaining Office token isolation. No profile API, mutation, storage, role change or Student source edit is included. See TESTING.md for actual local checks and remaining visual acceptance.

## KBM/Admin shortcut cleanup (2026-12-07)

KbmWorkspaceLayout has four working destinations: Dashboard, Knowledge Base, Announcements and My Profile. Removed the Upload Documents menu entry and the top yellow action; profile rendering no longer depends on a numeric destination index. AdminWorkspaceLayout also omits its top yellow shortcut. Unused shortcut styles were removed from both. OfficeContentWorkspace accepts knowledge/announcement views only; document import remains in knowledge. The old upload route is a protected Redirect adapter to Knowledge Base. No Student implementation, service, backend, persistence or guard changed. TESTING.md records verification; earlier separate-upload/shortcut descriptions are historical.

## KBM design correction and separate announcement presentation (2026-12-07)

Owner clarified that only the screenshot's menu items should be retained. KbmWorkspaceLayout now uses the same existing Brand colors, logo, dimensions, active-row treatment, header/avatar, desktop collapse and mobile drawer as Student/Admin. The six unused KBM-only purple/charcoal palette tokens were removed; Student/Admin implementations were not edited.

OfficeContentWorkspace now holds the existing guarded source/version/Trash/document/publication controller outside the route directory. Knowledge management, Upload Documents and Announcements are distinct thin route adapters with fixed initial views. Ordinary and announcement lists are mutually exclusive, including Trash. Announcement creation and manual fields live only in its view; ordinary Category edits cannot change the workspace kind, and stale wrong-kind details are rejected. The KBM dashboard excludes announcements from knowledge metrics/preview. All paths retain the common frame, and existing session/Office/request/unsaved protections remain. API endpoints, collection routing and backend governance were not changed. See TESTING.md for verification limits.

## Historical shared KBM presentation — superseded (2026-12-07)

`src/components/kbm-workspace-layout.tsx` supplies the owner-selected dark/purple menu, responsive drawer, selected section and header. The dashboard uses the frame and a read-only profile panel. Source management embeds its existing keyboard/scroller container with `scroll=false` and delegates menu navigation/logout through its unsaved-change handler.

`knowledge-document-upload.tsx` and `kb-announcements.tsx` are thin adapters for existing editor views, registered under the unchanged eligible-KBM protected guard. Announcement defaults derive from verified Office assignment; source filtering is local presentation only. KBM palette tokens leave Student/Admin presentation unchanged. Archive/activity/settings remain Planned/disabled. No service, persistence, processing or publication authority is added. TESTING.md records current evidence and remaining visual acceptance.

## Admin navigation frame on all management pages (2026-12-07)

AdminWorkspaceLayout now accepts activeRoute, optional verified-session identity/logout defaults and a scroll flag. Its complete six-item navigation supplies correct selection and breadcrumbs, a working Dashboard return link and no-op selection of the current route apart from closing the drawer. Sidebar transitions use router.replace; Settings remains disabled. Its default scrollbar can be disabled when embedding an existing page scroller.

Student management, Staff management, password requests, Office management and Office assignments now use this frame with their own route and scroll=false. Removed standalone/partial page chrome and unused imports/styles; preserved all business/data/confirmation code and relocated existing Back actions without changing their cleanup handlers. Existing light-header status-bar routing covers all Admin menu routes. Dashboard keeps its existing frame usage. No service, backend, schema, provider or dependency change is included. Source/test references and actual verification results are in TESTING.md.

## Student-style Admin dashboard (2026-12-07)

New src/components/admin-workspace-layout.tsx owns the Admin dashboard's responsive visual frame and existing navigation/logout callbacks. AdminDashboardScreen keeps its original protected data-loading/filtering/search/retry logic and delegates frame rendering, with restyled cards, rows, search and actions. MetricCard accepts optional icon/style presentation props while retaining its existing loading/null-count behavior.

Brand now exposes the Student frame's existing sidebar/selection/divider/orange/yellow values; StudentResourceLayout replaces matching literals with those tokens without changing its handlers or color values. RootLayout includes /admin-dashboard in the existing light-header status-bar rule; protected routing remains unchanged. No backend, service, dependency, database or provider change is included. Actual checks, file references and visual-verification limits are recorded in TESTING.md.

## Account-backed chat history (2026-12-07)

Owner-authorized implementation adds `server/src/db/conversation-store.mjs` and startup indexes in `mongo.mjs`. Native HTTP history routes and optional persistent `/api/chat` handling derive ownership from the existing Student guard, use owned saved context and commit complete exchanges before 200 responses. Single-document revision checks prevent overwrites and post-deletion resurrection; limits and metadata pagination bound document/read size. Existing legacy chat clients remain compatible.

`src/services/conversations.ts` restores metadata per verified session and fetches selected transcripts through the authenticated API, with stale-session/selection checks, explicit errors/recovery and confirmed deletion. `chat-api.mjs`, its declaration and `chat.ts` carry conversation identity/revision and reject missing save confirmation. StudentDesk accepts the server transcript, blocks sends while details are unavailable, and presents refresh/older chats/delete actions and persistent-history wording. Demo stays temporary. Relevant synthetic backend/client/handler tests and current checks are recorded in TESTING.md; live Atlas and rendered device/browser acceptance remain unverified. No dependency, auth policy, source governance or phase change is included.

## Student navigation consistency fix (2026-12-07)

The approved UI-only fix expands StudentResourceLayout into the shared Student navigation frame with activeSection/activePanel, local panel/new-chat callbacks, desktop collapse and optional content scrolling. Information renders all sections inside this frame, replacing its separate generic-page header and category strip. StudentDesk removes its duplicate sidebar/header and supplies existing panel/new-chat handlers; TicketScreen wraps its existing keyboard/preview content without changing its prototype behavior. RootLayout updates the information/concern native status-bar color to match the common light header. No route, role, backend, database or AI behavior was added.

Confirmed source cause: the previous InformationScreen wrapped only announcements in StudentResourceLayout and returned a separate sidebar-free View for other categories; StudentDesk also used a separate menu implementation. Five added synthetic handler checks cover shared resource frames, loading/retry, active navigation, responsive controls, delegated actions and concern preview continuity. Current results and actual file references are in TESTING.md. Backend storage and earlier phase decisions remain unchanged; visual browser/device acceptance is not established by these tests.

## Dedicated announcement collection (2026-12-07)

Implemented the owner's requested announcements collection through the existing Office transaction/service layer. `office-knowledge-store.mjs` chooses the new collection for announcement creates and resolves existing records inside the authorized Office transaction; existing services receive the corresponding collection adapter. Combined Manager/Trash lists retain their 100-item cap. `knowledge-store.mjs` reads both source collections for public catalog/retrieval and source/cached/file revalidation, rejecting ambiguous IDs. Version and chunk collections remain shared. `mongo.mjs` adds the two announcement startup indexes. No new endpoint, frontend change, package or service replacement was needed.

Old announcements remain readable/manageable in their original collection. No live migration or database execution ran. Existing publication, provenance, date, review-policy distinctions, withdrawal and audit remain; this update does not establish the cause of the previously reported empty Student list. Current isolated checks and limitations are in TESTING.md. Earlier shared-storage descriptions below are historical.

## Manual announcements and student presentation (2026-12-07)

The owner-approved update uses the existing Office source/version/publication services with a validated `announcementTopic` enum. Complete announcement saves require a topic; public records use the active version. Older untagged publications receive a neutral display label without mutation. Historical untagged snapshots are viewable but not restorable as new drafts. No backend replacement, new route, package or schema operation was introduced.

Knowledge Source Management now has typed announcement fields and topic selection, with document import limited to ordinary sources. `announcement-board.tsx` owns search, month/year filtering, compact cards, details and load/error states. `student-resource-layout.tsx` owns responsive resource navigation; StudentDesk accepts validated panel route parameters for its existing panels. The Information screen retains eligibility/session/midnight behavior. Exact Expo v57 documentation was consulted. Isolated checks and outstanding rendered/live verification are recorded in TESTING.md.

## Office announcement workflow (2026-12-07)

Owner approved the proposed create/edit/preview/publish/withdraw/view announcement scope. Implementation reuses the existing Office manual-source category and saved-version/publication services. `server/src/announcements.mjs` owns valid date-only periods and Asia/Manila eligibility. Knowledge store metadata validation, public snapshot conversion, catalog/chunk reads, cached-candidate validation and public document delivery apply those periods. Office source create/update derives announcement issuer from the assigned Office within the existing transaction. Publication validates issue/current-end eligibility; app/store/Office services share the injected clock. No Express rewrite, collection/index change, package install or live migration.

The source workspace adds New announcement, required dates, bounded preview, read-only Office/category, derived status and existing publication/withdrawal actions. `src/services/announcements.ts` validates form dates and supports Student read-time filtering/Philippine-midnight refresh. `information.tsx` reuses the existing Official announcements section with newest-first order, refresh, current badges and session-safe completion. Existing source/Manager types gain optional date/status fields. No new route or API family, notifications, original-file persistence or AI enablement.

The change is implemented and locally checked as recorded in TESTING.md, not live or rendered acceptance. Existing tighter chat event-evidence/freshness checks can still decline an answer even when a date-eligible announcement appears in the list. Existing historical documentation below remains checkpoint-specific evidence; no phase was advanced.

## KBM document text import (2026-12-07)

Owner-requested local implementation adds `ingestion/document-upload.mjs` (input/Office validation and bounded worker lifecycle) and `document-worker.mjs` (PDF/raw Word extraction and ZIP validation). `app.mjs` exposes the read-only Manager preview route. Existing PDF parsing is reused; server dependencies add Mammoth for `.docx` and yauzl for preflight ZIP bounds. There is no MongoDB migration, binary persistence, source-type extension, provider call or publication change.

`src/services/document-import.ts` uses the installed Expo v57 document picker and native File API, or browser FileReader. `knowledge.ts` sends previews through the existing authenticated API client. The source workspace preserves edits during import, displays plain-text preview, requires explicit application to the editor and then the normal draft save, and rejects obsolete Office/session/import completions. The original file is not retained as an attachment; saved content remains an Office manual source requiring an issuing office and official supporting reference. Existing saved-version history and release gates remain in force.

The exact Expo SDK 57 DocumentPicker/FileSystem references and upstream parser documentation were consulted. Synthetic PDF/DOCX, malformed-file, Office-authority, timeout/cancellation, HTTP and UI/picker tests are recorded in TESTING.md. Live database, original-file citation delivery, OCR and rendered browser/native acceptance are outside this checkpoint.

## P01B-LIVE-MONGODB-HARNESS-01 (2026-12-03)

Implemented only a guarded future acceptance harness plus mocked verification. `server/acceptance/harness.mjs` owns profile/opt-in validation, canonical-path checks, read-only MongoDB identity inspection, empty-database refusal, existing startup-index initialization and index verification. Driver construction is deferred until offline gates pass. It retains one client and rechecks identity before writes, with fixed safe diagnostics on failure. No normal configuration, startup, store or business-rule module was changed.

`server/acceptance/cli.mjs` parses a closed argument set and runs only as its direct entry point. `server/package.json` adds `test:acceptance` without opt-in defaults. `fixtures.mjs` builds tagged synthetic plans and wraps inserts to emit identifier-only tracking. `scenarios.mjs` uses existing auth, Office, assignment, knowledge and publication stores; it includes controlled rollback and concurrent requests, in-process HTTP handler checks without a listener, and a read-only persistence receipt comparator. No credentials are returned. Fixture mode intentionally refuses existing records, so interrupted runs cannot be silently resumed or cleaned.

Prepared scenario stages: account provisioning/initial password changes/revocation; Office creation/assignments/idempotency/uniqueness and transaction rollback; draft save/version restoration/historical deletion/Trash recovery/permanent draft deletion; exact-version publication with rollback and competing releases; authenticated Student retrieval and anonymous document responses; private revision/unpublish/republish/stale candidates; Manager handoff/concurrent assignment/Office deactivation; published removal and retained publication evidence. These stages passed against the existing transactional memory helper with a small test-only auth/Office adapter. Their real MongoDB execution remains NOT TESTED. Concurrent Promise requests are coverage of competing operations, not deterministic proof of every distributed transaction interleaving.

Exact files added: `server/acceptance/harness.mjs`, `server/acceptance/cli.mjs`, `server/acceptance/fixtures.mjs`, `server/acceptance/scenarios.mjs`, `server/test/acceptance-harness.test.mjs`, `server/test/acceptance-scenarios.test.mjs`. Existing files changed: `server/package.json`, `server/test/run.mjs`, `DATABASE.md`, `IMPLEMENTATION.md`, `TESTING.md`, `SECURITY_PRIVACY.md`. API routes/contracts and frontend files are unchanged, so API.md required no update.

The normal backend runner registers only the new isolated suites, never the live CLI. Mock clients capture identity commands/index requests; real-client connection and external fetch traps protect scenario unit tests. Import-side-effect checks use a sanitized child process with connection traps. Full commands/results and conditional invocation instructions are in TESTING.md. Live services, seeding, database cleanup, filesystem cleanup, restart automation, Chrome and external providers were not executed or implemented. Next bounded recommendation: separately authorize read-only identity preflight after reviewing the isolated process/directory setup; write scenarios require their own explicit approval.

## P01B-LIVE-MONGODB-CONFIG-01 (2026-12-03)

Implemented only acceptance-only configuration and mocked safety verification. config.mjs exports the fixed LOCAL_ACCEPTANCE_TARGET and validates a literal development-only MongoDB target at 127.0.0.1:27018/trail_db with replicaSet=trailAcceptance01 and directConnection=true. Both query orders are accepted; all other address/URI-option variants are denied. PORT=3001 and string false values for seeding, knowledge fallback and source refresh are mandatory. Known provider prefixes and Node preload options are rejected without disclosing their values. demoKnowledgeEnabled also denies local-acceptance independently of startup validation. Existing Atlas/local/demo rules remain intact.

server.mjs now exposes startServer with injectable connection/API/process boundaries while retaining direct CLI execution and existing shutdown behavior. Acceptance validates before connecting, freezes a configuration snapshot and binds 127.0.0.1:3001. Other profiles retain existing wildcard listening/default port. mongo.mjs accepts explicit configuration, uses it for client settings and initialization, bypasses Atlas DNS overrides for acceptance, and forbids acceptance seeding. Default process.env behavior is preserved for other targets. Provisioning's only direct change is skipping its optional Atlas DNS override under local-acceptance; credential generation, roles and account rules are unchanged.

New acceptance.mjs provides start/provision dispatch after an explicit acceptance-profile check and full validation. It invokes the installed Node executable with the original server/provision entry point, a configuration snapshot and inherited terminal I/O, without --env-file options. Package scripts start:acceptance/provision:acceptance expose this path. Legacy start/dev/provision loaders remain unchanged and may read .env before validation; they are not approved acceptance commands. External shell/IDE/Node preloading cannot be undone by an application guard.

Exact files changed: `server/src/config.mjs`; `server/src/server.mjs`; `server/src/db/mongo.mjs`; new `server/src/acceptance.mjs`; `server/src/auth/provision.mjs`; `server/package.json`; `server/test/config.test.mjs`; new `server/test/acceptance-config.test.mjs`; `server/test/run.mjs`; `DATABASE.md`; `API.md`; `SECURITY_PRIVACY.md`; `IMPLEMENTATION.md`; `TESTING.md`; `DECISIONS.md`.

The new safety suite uses injected clients/index stubs, mocked HTTP binding/process handlers and rejected CLI subprocesses. Valid launcher dispatch is mocked; no valid live launcher was executed. Both standalone configuration suites clear inherited service settings, and the existing full runner still establishes its isolated test environment. Detailed counts/commands are in TESTING.md. No frontend code, schema, authentication architecture or publication/deletion business logic changed.

The controlled real-MongoDB acceptance harness remains DESIGN ONLY in TESTING.md. The profile removes the earlier port/replica-set allowlist blocker, but does not verify a running server's actual data path or authorize connecting. A fresh read-only instance identity preflight must precede normal startup index creation and fixture provisioning. Backend driver 6.21.0 versus root driver 7.8.0, MongoDB Community 9 compatibility, real unique-index/transaction behavior, Windows launcher shutdown and browser acceptance remain unverified. No live database, provider, Git, dependency installation, migration, fixture seeding or cleanup operation was performed.

## P01B-PUBLIC-DOCUMENT-ELIGIBILITY-01 (2026-12-03)

Root cause reproduced with isolated HTTP: `getDocumentFile()` checked only legacy active/verified flags, so adding an unpublished publication marker without clearing those flags still returned 200. It also lacked a final source/version/generation revalidation. The new regression expected 404 and failed against the old reader before the fix.

The public reader now calls the existing, unchanged `publicationEligible()` predicate used by RAG. A small document-specific helper rejects malformed marker/pointer types, non-Boolean active state and explicit stale/unavailable/failed-check state. It never reads draftVersion as a file fallback. The source-linked active version must exist and contain valid file metadata/bytes. Office publication files require a complete, bounded, uniquely numbered chunk index matching source/version/indexGeneration; same-version republishing can retain an older index generation while changing its release generation. The legacy reviewed upload path remains eligible under its existing provenance rules, without a new age threshold.

After file/index loading, reread source state and compare public eligibility, activeVersion, release generation, index generation and indexed chunk count with the captured snapshot. The unchanged app.mjs attachment handler immediately writes after the store returns. Public-only `getDocumentFile(id)` no longer accepts the unused privileged-read flag; no active caller used it, and no Admin/Manager authorization route was changed. Ineligible/missing document responses are generic 404, while read outages remain sanitized 503. Existing attachment/cache/CSP headers and browser citation URLs are unchanged.

Exact files changed: `server/src/db/knowledge-store.mjs`; new `server/test/public-documents.test.mjs`; `server/test/run.mjs`; `API.md`; `SECURITY_PRIVACY.md`; `DESIGN.md`; `IMPLEMENTATION.md`; `TESTING.md`. The new suite is registered in the full isolated backend runner. No schema/index/migration, frontend code, chat authentication, provider configuration, public catalog authorization, publication write or deletion workflow was modified.

Tests use real store verification/publication paths with in-memory records and loopback HTTP. Manager forms still do not upload documents: Office-publication file tests attach synthetic bytes to the existing saved-version file representation solely in fixtures, without adding an upload feature. Coverage includes malformed states, stale/incomplete/cross-source indexes, private draft isolation, legacy links, generation changes/revocation during loading and existing RAG regressions. Exact results are in TESTING.md. A final source read cannot be atomic with network delivery or revoke already downloaded/client-cached copies. Live MongoDB, rendered browser/device acceptance and external services remain NOT TESTED.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

Implemented only the authorized Student chat authentication checkpoint. POST `/api/chat` begins with existing `auth.requireRole(authorization, 'student')`, before input parsing and all retrieval/provider work. Session hashing, expiry, credentialVersion, inactive-account and initial-password-change logic is reused unchanged from the backend authentication service. Existing rate limits, publication/generation/freshness checks, citation response contract, Office/account management and public GET authorization are unchanged. No database schema/index, provider or model changes.

`chat-api.mjs` and its `.d.mts` declaration accept the existing credential as the fifth argument while preserving the injected fourth fetcher. The token is sent only in the header; HTTP error status reaches the caller. `chat.ts` waits for restoration, rejects ineligible local state, signs out the current session on 401 and revalidates identity on 403. `auth.ts#restoreSession(force)` reuses the same verifier and storage, temporarily blocks protected content and retains credentials without access during transient errors. Existing generation checks prevent logout/login races. StudentDesk ignores delayed completions for a changed session. Explicit demo chat stays offline; missing API configuration alone does not trigger sample content for real accounts.

New session fixtures use the real authentication service with random tokens and hashed in-memory sessions. Existing RAG/publication/removal HTTP tests now provide valid Student sessions rather than bypassing the new guard; their content/revocation assertions remain intact. New service and handler tests cover restoration, token forwarding, definitive rejection, temporary errors and session replacement. Exact commands and results are in TESTING.md.

Changed implementation files: `server/src/app.mjs`; `src/services/chat-api.mjs`; `src/services/chat-api.d.mts`; `src/services/chat.ts`; `src/services/auth.ts`; `src/components/student-desk.tsx`.

Changed/new tests: `server/test/helpers/student-chat-auth.mjs` (new); `server/test/student-chat-auth.test.mjs` (new); `server/test/chat-client.test.mjs` (new); `server/test/run.mjs`; `server/test/rag.test.mjs`; `server/test/verified-rag.test.mjs`; `server/test/publication.test.mjs`; `server/test/permanent-removal.test.mjs`; `server/test/mobile-network.test.mjs`; `server/test/web-session.test.mjs`; `server/test/ui-interactions.test.mjs`. Documentation: `API.md`, `SECURITY_PRIVACY.md`, `DESIGN.md`, `APP_FLOW.md`, `IMPLEMENTATION.md`, `TESTING.md`, `DECISIONS.md`.

Separate security finding: public `getDocumentFile()` does not share canonical publication/deletion/generation eligibility. A synthetic inconsistent-state fixture reproduced a readable file after an unpublished marker while the catalog excluded the source; normal supported unpublishing also clears isActive. No live inconsistency or data exposure is established. The route remains unchanged by explicit scope; see API.md and SECURITY_PRIVACY.md for the required follow-up boundary. Live MongoDB and rendered acceptance remain unverified, and no external AI request, .env access, Git operation, migration or dependency installation was performed.

## P01B-READINESS-HARDENING-01 (2026-12-03)

Implemented the approved readiness hardening only. Production MongoDB connection defaults and target validation in server/src/db/mongo.mjs are unchanged. No accounts, Office ownership, source schemas/indexes, publication/deletion rules, route guards or AI implementation were changed.

Test isolation: new server/test/helpers/test-environment.mjs clears inherited MongoDB/provider/email/authentication/retrieval/source/frontend-service configuration before the backend runner imports suites. It sets a controlled test environment with blank MongoDB URI/database, no explicit target, no demo seeding and backend demo fallback off. Standalone rag.test.mjs also initializes isolation, passes explicit blank connection values and installs a client-construction trap. A subprocess starts the unconfigured test under synthetic inherited production/MongoDB/provider settings and asserts it succeeds without constructing a client. Another test verifies isolation preserves unrelated OS settings. Actual secrets are not read or copied into fixtures.

Fallback: config.mjs exports demoKnowledgeEnabled(config). Only KNOWLEDGE_DEMO_ENABLED=true with NODE_ENV=development or test permits the knowledge-store read fallback. Invalid flag values or production/other-environment opt-in are rejected by validateConfig. Direct store construction in production still denies demo. Missing persistence/default read failures return sanitized503, set databaseStatus=unavailable, and never substitute sample records. Explicit development/test fallback keeps the existing demo_unverified labels and read-only behavior; successful later reads restore real database results. Health remains liveness HTTP200 with the actual store availability label, not a database readiness probe. Connection initialization's existing no-URI behavior is not a guarantee that sample reads are enabled; the store's explicit policy governs those reads.

Knowledge Source Management now instructs saving a version before publication; private Trash/version confirmations avoid retired submission/self-approval wording. Historical pending_review records, action/status contracts and actual publication rules remain intact. DECISIONS.md records current scope and annotates the historical D-003/D-005 baseline. AGENTS.md and original requirement IDs were not rewritten.

API.md records the inspected public knowledge/chat/document routes, actual frontend consumers and an exact future Student chat guard/transport/error/test proposal. It is not implemented or treated as authorization to change routes. Before Gemini use, that policy still requires owner review, execution and acceptance.

Files changed: server/src/config.mjs; server/src/db/knowledge-store.mjs; new server/test/helpers/test-environment.mjs; server/test/run.mjs; server/test/rag.test.mjs; server/test/config.test.mjs; server/test/knowledge.test.mjs; server/test/ui-interactions.test.mjs; src/app/knowledge-source-management.tsx; API.md; SECURITY_PRIVACY.md; DECISIONS.md; DESIGN.md; IMPLEMENTATION.md; TESTING.md.

Verification: full backend220/220 PASS, frontend58/58 PASS, TypeScript PASS, full frontend ESLint PASS and backend syntax25/25 PASS, all exit0. All automated fixtures are isolated; no live MongoDB, rendered browser acceptance, real provider validation, .env inspection, Git operation, migration or dependency installation. Recommendation: proceed only to a separately authorized disposable replica-set/browser acceptance checkpoint, with demo fallback off; Gemini and production readiness remain conditional.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Added server/src/db/draft-deletion-store.mjs. Shared private-draft evidence and capability evaluation are used by backend listings and writes. Office wrapper methods deleteDraftVersion/deleteTrashDraft execute only within the existing verified active Manager/Office/assignment transaction and Office-bound database proxy. Minimal input allowlists, explicit confirmation, source revision CAS, bounded reference checks and whole-source publication/submission exclusion protect the operations. Current author identity is not the authorization grant; inherited Office drafts remain manageable while source authorship stays unchanged during individual deletion.

Individual deletion removes exactly {_id:versionId,sourceId:sourceUUID}, then commits source revision/lastUpdated and a minimal versionDeletionHistory event. Any audit/source-write failure rolls back deletion. Version counters and all remaining snapshots/chunks/pointers are unchanged. Whole Trash deletion validates every retained version/chunk, erases exact sourceId rows and replaces the source with a minimal permanentRemoval tombstone in one transaction. It retains validated earlier version-deletion audit events without content. The source was already provably private and retrieval-ineligible; unlike published-source removal, no separate durable revocation phase is needed. Transaction failure retains the previous private Trash state, and unknown commit acknowledgment requires refresh.

Parent/assignment writes and revision checks serialize deletion against edit, historical restore, publication, Trash restoration, duplicate requests and Office handoff. Publication cannot race an old-revision deletion into an active release. Existing retrieval already rejects permanentRemoval and deleted/inactive sources; no Student retrieval algorithm, model or legacy publication policy changed. No external draft indexing worker exists to clean up, and publication-marked/uncertain index rows cause denial rather than unsafe erasure. Driver transaction retries do not imply automatic stale application retries.

Files in this checkpoint: new server/src/db/draft-deletion-store.mjs and server/test/draft-deletion.test.mjs; modified server/src/app.mjs, server/src/db/knowledge-store.mjs, server/src/db/office-knowledge-store.mjs, server/src/db/permanent-removal-store.mjs (shared reason validator only), src/services/knowledge.ts, src/app/knowledge-source-management.tsx, server/test/ui-interactions.test.mjs and server/test/run.mjs; documentation DATABASE.md, API.md, DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md, TESTING.md, SECURITY_PRIVACY.md and DECISIONS.md. The published-removal, assignment and retrieval architectures are preserved. No new collection/index, migration, dependency or unrelated module change.

Current verification: 188/188 relevant backend/frontend tests PASS, TypeScript PASS, focused ESLint PASS and five modified backend syntax checks PASS, all exit0. This is isolated code/fixture evidence, not real MongoDB transaction/replication behavior or rendered UI acceptance.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Added server/src/db/permanent-removal-store.mjs behind createOfficeKnowledgeStore and the Manager-authenticated permanent-delete route. Phase 1 commits authoritative revocation and revision increment; phase 2 independently revalidates role, active account/Office/assignment, stored officeId, reason, source revision and publication generation before exact sourceId deletion and allowlisted tombstone replacement. Full replacement prevents overlooked metadata or historical snapshots from surviving in the audit. Existing source UUID and Office reference are retained; no independent audit collection or arbitrary-content deletion reason is used.

Both phases use the established snapshot/majority assignmentTransaction, shared Manager/Office/assignment writes and source revision checks. Office binding now also applies to replaceOne in the scoped database/session proxy. A cleanup rollback cannot roll back the previously committed revocation. Concurrent old-revision removals conflict; a completed tombstone rejects repetition. Resume requires an explicit current-revision request. Driver retries may retry rolled-back transaction work; there is no application-level stale retry or automatic cleanup schedule. An unknown commit outcome is reported as unconfirmed and requires refresh, not assumed success.

Publication, revision, edit, version-restore and Trash paths reject pending/complete removal. Manager pending reads are content-free; completed entries are hidden. Student eligibility explicitly rejects permanentRemoval, and freshness revalidation checks cached legacy candidates that predate a publication generation. Existing chat checks before prompt construction and after generation discard revoked results with409 and no citations. Office indexing is local, synchronous MongoDB chunk preparation in the publication transaction; there is no external publication index writer to clean up. Existing scheduled refresh remains disabled and retired Admin knowledge mutations remain disabled. Atlas stale search hits cannot override current source eligibility.

Verification: 168/168 relevant backend/frontend tests PASS, TypeScript PASS, focused frontend ESLint PASS; modified backend syntax checks PASS. These are isolated fixture results, not live transaction/index durability or rendered acceptance.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Added server/src/db/publication-store.mjs, invoked only through createOfficeKnowledgeStore's verified Office-scoped database/session. Publication validates exact current saved version/provenance/content hash and source revision, prepares chunks using the existing local chunker without external embeddings, inserts/verifies every chunk and updates source activation/history in one MongoDB transaction. Parent/assignment write locks and revision CAS coordinate publication with reassignment, deactivation, edits, Trash and other releases. Repeated stale requests cannot create extra releases; unknown commit outcomes require inspecting current state before retrying. MongoDB driver transaction retries may retry rolled-back work; no provider side effects or application-level stale-revision retries occur.

Office releases are lexically indexed and searchable through existing text/local scoring. This checkpoint does not generate document embeddings or claim synchronous Atlas Vector Search indexing. Committed Office lexical chunks remain candidates even while Atlas results lag or text search is unavailable. Old semantic/legacy retrieval remains supported. All Office public records use exact published-version metadata, not mutable draft fields. Active version + release state + index generation filter candidates; current release generation is revalidated on lists/search and before prompt construction and response emission. Revocation during generation discards the answer with 409 and no citations. Already-delivered responses and provider prompts sent before revocation cannot be recalled; a final eligibility check and socket delivery cannot be globally atomic. Existing bounded source/chunk query limits still apply.

Publication stores no separate review decision and does not mutate historical saved versions. The old HTTP submit route is 410; low-level submit helpers remain for existing historical-state fixtures/compatibility, with no active HTTP creation of pending_review. Unpublication retains rows rather than performing cleanup that could delete a newer generation. Legacy Office manual knowledge can be explicitly unpublished; incomplete legacy provenance must be corrected in a newly saved version before release. PDF/upload/URL ingestion publication, permanent removal, cleanup and live index/performance acceptance remain outside this checkpoint.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Implemented one active assignment per Office and per Manager through partial unique indexes plus transaction-coordinated checks. The assignment transaction writes active Manager and Office parents before checking occupancy; rejected reassignment rolls back without ending the Manager's previous assignment. Parent/assignment writes also coordinate with source operations and lifecycle termination. Read-only pre-index conflict detection and sanitized startup diagnostics preserve legacy records. No migrations or live initialization ran.

createOfficeKnowledgeStore remains the runtime Manager authorization boundary: authenticate canonical role, lock active Manager/Office/assignment, reject ambiguous active assignments, then bind every knowledge_sources read/write to server-resolved officeId in the same session. The low-level knowledge store no longer treats createdBy as ownership authorization. Its internal helpers must stay behind the Office wrapper; HTTP routes do not expose an unscoped alternative. Authorship is still recorded on new versions/submissions/Trash events. Eligible draft status and revision CAS, deleted-state checks, provenance-required historical restore, 5-character draft and 20-character saved submission minimums remain enforced. Student retrieval, auth architecture and published pointers are untouched.

Relevant original requirements: FR-003 role authorization and FR-035 source versions/activity records gain isolated evidence. This owner checkpoint changes Office cardinality/authority; it does not rewrite the original SRS or establish future direct publication as already implemented.

## P01B-KNOWLEDGE-CONTENT-VALIDATION-01 (2026-12-02)

Knowledge Source private draft creation/editing and historical restoration now accept at least 5 characters after existing text normalization/trimming (maximum 750,000 unchanged). Title, issuing office and official supporting reference retain existing validation. Submission separately requires at least 20 characters in the persisted draft version, checked inside the existing Office transaction before any submission write; shorter content returns 400. Frontend save and submit feedback distinguish these thresholds. Version viewing and Trash retention/undelete remain unchanged. No schema, authorization or Student retrieval changes.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

Trash operations reuse createOfficeKnowledgeStore and assignmentTransaction parent/assignment write coordination. knowledge-store checks creator, draftVersion, draft status, pending_verification, no activeVersion/isActive/published version, deletion state and expectedRevision before a source-only CAS update. Deletion/restoration metadata and retained history commit together. Version viewing remains read-only for deleted creator-owned records; version restoration, editing and submission are blocked. Ordinary Manager listing excludes deleted records; Student retrieval implementation is unchanged. UI catalog switches use existing cancellation/session/scope guards and mutations use the shared synchronous busy guard. No live database operation, migration, review/publication or hard deletion.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

Implemented historical version detail and restoration in knowledge-store, exposed through office-knowledge-store and native HTTP routes. Both operations use the existing active Manager/Office/assignment transaction and parent write coordination. Restoration requires creator ownership and draft status, copies only server-held historical fields, reuses validation/CAS version saving, and skips archival mutations of older versions. Transaction rollback and revision preconditions prevent partial/duplicate results. Frontend uses a separate latest-request gate for historical viewing, session/scope guards and the shared mutation busy guard. Legacy missing snapshots are a documented compatibility limitation, not reconstructed history. No live MongoDB, review, publication or Trash implementation.

## P01B-UI-POLISH-ALL-ROLES-01 (2026-12-01)

Frontend-only shared-control adoption and interaction refinements. Modified implementation paths:

| Files | Purpose |
|---|---|
| `src/components/dashboard-ui.tsx`, `src/app/admin-dashboard.tsx`, `src/app/kb-manager-dashboard.tsx` | Shared DashboardNavItem and compact MetricCard replace duplicate private helpers while keeping dark rails, real-data loading/error states and all destinations. Preview identities wrap and redundant Manager create navigation is reduced. |
| `src/app/student-management.tsx`, `src/app/staff-management.tsx`, `src/app/password-requests.tsx` | Shared forms/actions/status badges; current-list search and empty feedback; preserved UUID selection and one-time credentials; clearer email-reset delivery limitation; row-local Manager lifecycle confirmation with busy/error states. Existing account/recovery handlers and payloads are unchanged. |
| `src/app/office-assignments.tsx` | Shared action/status presentation and readable history/empty/reason labels. Existing selection reset, current-Office exclusion and assignment/end API semantics remain. |
| `src/app/knowledge-source-management.tsx` | Shared controls, Office-list filters, history presentation and saved-form/dirty-state transitions. Save/Discard/Cancel guards workspace transitions; request-generation protections remain. Active Office is checked via existing getAssignedOffice before the existing create/update call, whose expectedRevision remains backend-enforced. Failed/invalid saves do not transition; 409 blocks stale retry; access loss clears inaccessible content and explains recovery. Submission requires a clean saved baseline. |
| `src/components/desk-form.tsx`, `src/app/forgot-password.tsx`, `src/app/reset-password.tsx`, `src/app/change-initial-password.tsx`, `src/app/_layout.tsx` | Role-appropriate recovery back destination and wording, shared password fields/actions and restoration error controls. Existing validation, sign-in, logout, restoration, protected guards and APIs are retained. |
| `src/components/student-desk.tsx`, `src/components/source-card.tsx`, `src/app/explore.tsx` | Readable message/citation typography, accurate session/history copy and retirement of the tutorial through a protected dashboard redirect. Source opening/safety and chat/resource/preview/logout handlers remain. |
| `server/test/ui-interactions.test.mjs`, `server/test/ui-controls.test.mjs` | Isolated frontend handler/component tests extended for the new transitions, navigation, Manager confirmation and source links. No backend implementation change. |

Only the five requested root documents were synchronized: UI_AUDIT.md, DESIGN.md, APP_FLOW.md, IMPLEMENTATION.md and TESTING.md. Unused styles belonging to migrated controls were removed; the existing Office Management screen, shared typography/token definitions and authentication services were not modified. No backend/schema/API contract changes, dependency installation, secrets, Git or live database operations occurred.

Unsaved-change interception covers workspace actions and subscribes to router beforeRemove. Web also requests the browser's native beforeunload warning. Actual native-stack/gesture/browser-close handling is platform-dependent and NOT TESTED; no complete close protection, autosave or durable draft cache is claimed. No new publication, review or concern operation is available. Consulted the exact [Expo SDK 57 Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before implementation.

## P01B-UI-MANAGEMENT-POLISH-01 (2026-12-01)

`src/app/office-management.tsx` adopts existing FormField, ActionButton and StatusBadge without replacing the form/directory layout or dark navigation rail. Name/email/nonempty website validation now provides field-level feedback consistent with the inspected Office backend rules; omitted/blank website behavior and the existing saveOffice input shape are unchanged. A duplicate-name 409 is associated with the name field; storage/network save failures retain inspect-before-retry guidance. Operation-specific busy state and a synchronous shared mutation ref prevent duplicate save/status requests. Status errors render at the affected row; success updates the local returned status and triggers the existing directory refresh.

The inline deactivation path still calls updateOfficeStatus using the Office UUID and a Boolean. Backend authorization and atomic assignment termination are unchanged. Reactivation still calls the same endpoint and does not restore assignments. Search continues through listOffices(query, signal) with the existing 250ms debounce; no new API, authentication behavior, collection or query contract was added. Optional contact details render as selectable text with safe missing-value conditions. Shared controls supply existing minimum target sizes, semantic typography and disabled/pressed/focus behavior.

Only the Office screen, focused frontend test file and requested documentation changed. Consulted the exact [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/) before editing. TESTING.md records 35 passing frontend tests plus type/lint results; live database lifecycle effects and rendered browser/device behavior were not tested.

## P01B-UI-DESIGN-SYSTEM-01 (2026-11-30)

Shared presentation was refined without a page-wide migration. `brand.ts` retains Brand and DeskSpace and adds existing-value radius aliases, DeskStatus surfaces, DeskControl sizes/state opacity and opt-in DeskElevation values. `ui-controls.tsx` provides ActionButton/FormField/StatusBadge plus low-level controlStyles. Typography and AppText remain unchanged and authoritative.

`desk-form.tsx` keeps its existing exported FormButton API but delegates action rendering to ActionButton; exported input styles reuse controlStyles. `forgot-password.tsx` replaces only the label/input presentation with FormField, retaining current state, validation, keyboard submit handler, generic confirmation and separate Student/Manager service calls. `dashboard-ui.tsx` reuses ActionButton for logout/actions/retry and StatusBadge for Planned labels, consolidates repeated button styles and uses existing semantic typography/status tokens. Dashboard actions with no handler are disabled. Existing dashboards consume DashboardError; other shared exports remain available without being force-migrated into their custom rails. global.css preserves focus/reduced-motion behavior and excludes native disabled controls from hover treatment.

No backend, authentication/session, endpoint, Office, assignment, source ownership, draft/submission, RAG or concern workflow changed. No dependency was installed. All adoption is presentational; shared components do not authorize privileged actions. Consulted the exact [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/) before changes. Local checks passed as recorded in TESTING.md; browser/device layout and accessibility were not exercised.

## P01B-UI-RESPONSIVE-ACCESSIBILITY-01 (2026-11-30)

Frontend-only changes address UI_AUDIT U02/U04. `knowledge-source-management.tsx` uses useWindowDimensions for a below-900px vertical panel layout, removes fixed panel minimum widths, bounds inputs/actions, wraps headings and adds keyboard avoidance. Its existing request-generation, Office scope, creator/revision, draft/version and submission handlers remain unchanged. Added accessibility labels/states and live feedback describe real loading, selection and errors.

`staff-login.tsx` renders a native HTML select only on web using React createElement and an explicitly typed select change event. It contains exactly admin/knowledge_manager options and reuses the existing selectedRole state and signIn call. Native platforms retain the existing menu, now with checked radio states and a selected-role value. The existing global font/focus rules cover select. Authentication services, endpoint contracts and guards were not modified.

Small wrapping/shrink changes in both staff dashboards and dashboard-ui improve room for scaled content without replacing their shells or adding navigation. No Student screen redesign, backend changes, database work or dependencies were introduced. Consulted the exact [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/) and [Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md) before editing. Automated evidence and unverified rendered acceptance are recorded in TESTING.md.

## P01B-UI-INTERACTION-FIX-01 (2026-11-30)

Student Management consumes `useLocalSearchParams().studentId` as an internal UUID and resolves only safe fields from the existing Admin-authorized list. A selected-record summary appears before the provisioning form, with a highlighted matching list entry and explicit invalid/unavailable/loading/error states. Ordinary directory/provisioning/status/credential operations are retained. No additional Student detail screen or endpoint was created; records outside the returned 100-account list remain unavailable through this selection.

`src/services/latest-request.ts` supplies abortable request generations. Knowledge Source Management uses separate scope/list and detail/history generations, session-token checks, Office-scope checks, selection clearing and a detail-loading state. Older successes, failures and finalizers cannot replace newer selections. `src/services/knowledge.ts` forwards optional AbortSignal for source detail and history reads through the existing API client. Saves/submissions block conflicting controls, check freshness after asynchronous reads and preserve selected saved/pending-review results when refreshing the same Office. Explicit Office/source refresh clears selection and revalidates scope. No automatic mutation retries were added.

The existing backend remains authoritative; no authentication, authorization, endpoints, database or publication behavior changed. Remote reassignment becomes visible on refresh or another API operation, not through a new subscription. Isolated frontend tests and TypeScript/ESLint pass as recorded in TESTING.md; rendered acceptance remains NOT TESTED. Consulted the exact [Expo SDK 57 Router reference](https://docs.expo.dev/versions/v57.0.0/sdk/router.md#uselocalsearchparams) before editing navigation code.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active implementation reference; current modernization pending owner acceptance  
**Phase 00 status:** Closed — **READY WITH DOCUMENTED LIMITATIONS**  
**Current phase:** Phase 01A — backend and MongoDB work ongoing; completion not established  
**Originally prepared:** November 4, 2026  
**Last updated:** November 8, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** Approved P00-D decisions recorded in `DECISIONS.md`  
**Development roadmap:** [PROJECT_PLAN.md](./PROJECT_PLAN.md)  
**Provenance:** Recovered from the P00-E4 clean backup and modernized under the current documentation checkpoint; recovery is not evidence of prior repository acceptance or operational success.

## 1. Purpose and scope

This document provides a controlled technical implementation reference for TRAIL AI Desk.

Use it to distinguish historical implementation evidence, approved targets, currently observed implementation facts, and unresolved technical gaps. Use [PROJECT_PLAN.md](./PROJECT_PLAN.md) for lifecycle and gates, [DATABASE.md](./DATABASE.md) for persistence/configuration evidence, [API.md](./API.md) for interface contracts, and [APP_FLOW.md](./APP_FLOW.md) for user-visible behavior.

It describes:

- The architecture identified through historical project evidence.
- Approved target architecture and institutional governance decisions.
- Major application components and their intended responsibilities.
- Known implementation gaps and operational uncertainties.
- Integration dependencies between frontend, backend, database, institutional knowledge, and external AI services.
- The evidence required before functionality is accepted as working.
- Rules for keeping implementation documentation synchronized with authorized development.

This is not an instruction to modify the repository.

The document does not claim that historically inspected code remains unchanged, that all described services work, or that the application is production-ready.

## 2. Evidence and implementation status

Technical claims must use the following classifications.

| Classification | Meaning |
|---|---|
| Historical evidence | Earlier authorized reports or inspections identified relevant code or behavior |
| Approved target | A project-owner-approved architectural or functional requirement |
| Proposed implementation | A possible future implementation step not yet separately authorized |
| Owner-reported configuration | A nonsecret configuration fact supplied by the owner but not established by runtime evidence |
| Observed diagnostic result | A bounded diagnostic observation that does not by itself establish root cause or operational readiness |
| Not verified | Current behavior has not been demonstrated through suitable evidence |
| Verified operational | Current inspection and execution evidence establish the specified behavior |
| Accepted | The project owner has accepted the relevant checkpoint or result |

A feature may have historical code evidence and still remain operationally unverified.

The following sources establish the planning baseline:

- Original October 2026 Software Requirements Specification.
- `REQUIREMENTS_TRACEABILITY.md`.
- `DECISIONS.md`.
- `PROJECT_PLAN.md`.
- `AGENTS.md`.
- Accepted `README.md` content.
- Phase 00 historical audit and inspection evidence.
- Separately approved and reviewed implementation checkpoints.

Exact source-code filenames, function names, endpoint paths, database collections, and environment variable names must not be invented.

Such references should be added only after authorized repository inspection establishes them.

## 3. Historical and target system architecture

### 3.1 Historically documented technology

| Component | Historical evidence | Current operational status |
|---|---|---|
| Mobile/web frontend | Expo v57, React Native, Expo Router, TypeScript | Complete integration not verified |
| Backend | Node.js using native HTTP handling | Current behavior requires verification |
| Database | MongoDB-oriented backend services | Live connectivity not verified |
| Authentication | Historical login, password, token, and session mechanisms | Real end-to-end authentication not verified |
| Institutional knowledge | Historical source registration, ingestion, retrieval, and administrative management | Approved governance lifecycle not verified |
| AI services | Historical optional Gemini generation and embedding integration | Live provider operation not verified |
| Citations | Historical source metadata, retrieval, and citation display | Factual claim-level support not verified |
| Student concerns | Local demonstration workflow | Durable production submission not verified |
| Demo support | Explicit demonstration behavior historically documented | Temporary development functionality |

The historical architecture is an inspection baseline, not a complete current repository inventory.

### 3.2 Approved target architecture

The approved application direction includes:

1. Expo/React Native student and administrative interfaces, subject to later verification.
2. A Node.js backend with incremental Express integration.
3. Real MongoDB-backed persistence.
4. Secure authentication and three distinct backend-enforced roles.
5. An institutional knowledge-base submission and approval lifecycle.
6. Version-specific eligibility for retrieval and external AI processing.
7. RAG retrieval with evidence-grounded responses and citations.
8. Private, durable student concerns.
9. Appropriate auditing, privacy, security, monitoring, and failure handling.

Express is an approved target under D-001. This document does not assert that Express has already been integrated.

### 3.3 Logical component boundaries

The proposed logical architecture separates:

- Presentation and navigation.
- Backend request handling.
- Authentication and authorization.
- Institutional source submission and review.
- Knowledge ingestion and version management.
- Retrieval and AI response generation.
- Student concern processing.
- Database persistence.
- Audit and operational services.

Logical separation does not necessarily require distinct deployed services or separate repositories.

Actual module boundaries should be based on later authorized inspection and approved implementation design.

## 4. Frontend implementation reference

### 4.1 Historical frontend

Earlier evidence identifies a React Native application using Expo Router and TypeScript.

Historical workflows included:

- Login and authenticated navigation.
- Student dashboard and chatbot presentation.
- Institutional information browsing.
- Administrative knowledge-management interfaces.
- Demonstration account or fallback workflows.
- Local student concern preview behavior.

Their current source locations, exact navigation structure, and runtime results are not certified by this document.

### 4.2 Approved frontend expectations

The frontend must eventually support:

- Appropriate authentication, loading, error, and logout states.
- Navigation consistent with the authenticated user's role.
- Student information browsing and contextual chat.
- Supporting citations and clear insufficient-evidence messages.
- Selected-period official memoranda.
- Private student concern submission and truthful confirmation.
- Admin and Knowledge-Base Manager workflows appropriate to their respective permissions.
- Accessible, readable, and usable interfaces on identified supported devices and browsers.

Protected features must not rely exclusively on hiding or displaying navigation elements.

### 4.3 Frontend verification needs

Future authorized testing should verify:

- Screen transitions and navigation.
- Authenticated and unauthenticated states.
- Loading indicators and error feedback.
- Session expiry and logout behavior.
- Role-specific visibility and backend denial of unauthorized actions.
- Real API responses rather than demo-only data.
- Device/browser compatibility.
- Accessibility and usability requirements.

Do not mark a screen as fully implemented merely because its component exists.

### 4.4 Staff Login UI implementation

**Status:** ADMIN AND KNOWLEDGE-BASE MANAGER AUTHENTICATION INTEGRATED; FULL KNOWLEDGE WORKFLOW NOT IMPLEMENTED

The frontend now contains:

- `src/app/staff-login.tsx` for the public shared Staff Login route.
- `src/components/login-layout.tsx` for the shared Student/Staff login presentation.
- Two-way source-defined navigation between `/` and `/staff-login`.
- A Staff Sign In control connected to the shared database-backed authentication service.
- An accessible `Login as` selector with exactly Admin and Knowledge-Base Manager options.
- Backend role matching before session creation and role-specific navigation to `/admin-dashboard` or `/kb-manager-dashboard`.

The Staff screen submits email, password, and the selected staff role to `POST /api/auth/login`. The backend rejects role mismatch before creating a bearer session. The frontend also validates the returned role and revokes a malformed or mismatched response defensively. Student accounts cannot authenticate through Staff Login.

The owner has separately reported successful manual Admin login, protected API access, logout, and session revocation against MongoDB Atlas. Knowledge-Base Manager behavior has local automated evidence only; live persistence and rendered UI behavior remain unverified.

### 4.6 Knowledge-Base Manager foundation

**Status:** ROLE, ADMIN PROVISIONING, STAFF LOGIN, ROUTE GUARDS, DASHBOARD, AND MANUAL SOURCE-DRAFT MANAGEMENT IMPLEMENTED AND LOCALLY TESTED

The canonical stored role is `knowledge_manager` in the existing `users` collection. Admin-only `/staff-management` and `src/services/staff.ts` list, provision, deactivate, and reactivate that role through exact backend authorization. Provisioning accepts only name/email, generates a random temporary password, reuses salted-scrypt hashing, returns the plaintext once, and requires the existing initial-password-change workflow. Lifecycle transitions preserve account data while incrementing `credentialVersion`.

`/kb-manager-dashboard` is available only to a real, active Knowledge-Base Manager whose initial password has been replaced. It obtains actual source status and links to the protected `/knowledge-source-management` workflow. That workflow supports manual office-information drafts, creator-only versioned edits, and submission without approval or publication. `requireRole()`, `requireAdmin()`, and `requireKnowledgeManager()` independently enforce server-side access. The existing Admin source routes were not broadened or converted into the final independent-review workflow.

### 4.6.1 Role-focused dashboard refinement

`src/components/dashboard-ui.tsx` supplies shared responsive headers, real-data metric cards, action/planned cards, accessible sign-out controls, and retryable error presentation for the two staff dashboards. `/admin-dashboard` now loads Students, Knowledge-Base Managers, and pending password-request totals through existing protected services and exposes only the three matching account/recovery workflows. Legacy knowledge-source controls were removed from that screen. `/kb-manager-dashboard` derives total, draft, pending-review, and verified counts from the existing manager source API and provides one prominent route to the existing source-management workflow. Office assignment and office-specific concerns remain visibly disabled Planned modules. No route guards, authentication services, backend authorization, or persistence schemas changed in this refinement.

The subsequent Admin Dashboard UI review kept the same protected services and destinations but reorganized `/admin-dashboard` around a responsive dark navigation rail, compact API-derived metrics, and a searchable preview of returned Student or KB Manager accounts. Account metrics are labeled as current-list sizes because each endpoint is capped at 100 records; the password-request metric uses the backend's pending count. The preview has real status values, loading/empty/error states, and a link to each existing management screen. Unsupported activity, enrollment, and knowledge metrics from the visual reference were not added. The shared KB Manager dashboard and backend were not changed in this UI review. Rendered interaction and type/lint checks remain unverified for this change.

P01B-GLOBAL-TYPOGRAPHY-STANDARDIZATION-01 added `src/constants/typography.ts` semantic text tokens and `src/components/app-text.tsx` for the platform system font. Student, Admin, and Knowledge-Base Manager screens use the shared text component; page titles, section/card headings, labels, buttons, and navigation labels in affected styles use the central scale. Web inputs use the same system stack through `src/global.css`; native inputs retain their platform system font. Intentional monospace credentials and code remain unchanged. TypeScript and focused ESLint passed through the installed Node binary; rendered web/mobile verification was not performed.

### 4.5 Admin Student account management

**Status:** IMPLEMENTED AND LOCALLY REGRESSION-TESTED; LIVE STUDENT PROVISIONING NOT EXECUTED IN THIS CHECKPOINT

`src/app/student-management.tsx` provides an Admin-only Student account list and provisioning form with required name, Student ID Number, and registered email fields. It uses `src/services/students.ts` and the existing frontend session token. `/student-management` is registered inside the real, non-demo Admin `Stack.Protected` group.

The backend exposes protected `GET /api/admin/students` and `POST /api/admin/students` operations under the existing `requireAdmin()` boundary. The backend fixes the created role to `student`, accepts only `name`, `studentIdNumber`, and `email`, generates a cryptographically random initial password, reuses `provisionUser()` and salted scrypt hashing, and returns the password only in the successful creation response. The Student ID is stored under the embedded `studentProfile` while the existing UUID remains `users.id`. A partial unique index protects Student ID uniqueness without changing legacy Student records.

The screen keeps the returned identity summary and password only in component memory, hides the password by default, supports reveal/hide and Expo Clipboard copy, and clears the state when dismissed, when navigating back, when the session changes, or when the component unmounts. Newly provisioned Students receive `mustChangePassword: true`. After email-based login they are routed to `/change-initial-password`; backend authentication rejects normal protected use until the current temporary password is verified and atomically replaced. The replacement increments `credentialVersion`, revokes all temporary-password sessions, and requires a fresh login. Existing accounts without the flag and Staff authentication are unchanged.

`PATCH /api/admin/students/:id/status` and the corresponding Student Management controls now support soft deactivation/reactivation. The backend validates a Student UUID target and a strict Boolean body under `requireAdmin()`. Each real transition changes only `active` and increments `credentialVersion`; repeated same-state requests return safely without another mutation. The UI shows the current status, confirms deactivation using the Student identity, reports loading/success/errors, and updates the row immediately. No account or session document is deleted.

### 4.6 Admin-assisted Student password recovery

P01B-KB-MANAGER-PASSWORD-RECOVERY-01 extends the Staff Login recovery link into a manager request form. The Admin request screen combines Student and manager records. Manager approval rechecks the active role inside a transaction, replaces only the hashed credential, increments `credentialVersion`, and marks the request handled atomically. Existing manager initial-password-change enforcement applies.

**Status:** ADMIN-MANAGED TEMPORARY-PASSWORD RESET IMPLEMENTED AND LOCALLY REGRESSION-TESTED; LIVE ATLAS EXECUTION NOT PERFORMED

The public Forgot Password operation records only a deduplicated request for an eligible active Student. `POST /api/admin/password-requests/:id/approve-reset` requires Admin authorization and explicit identity-verification confirmation, then generates a cryptographically random temporary password and hashes it with the existing salted-scrypt implementation.

The P01B-STAFF-FORGOT-PASSWORD-ROLE-01 checkpoint made Forgot Password navigation visible only when `knowledge_manager` was selected; Admin selection rendered no recovery link. At that checkpoint manager recovery was unavailable. The subsequent P01B-KB-MANAGER-PASSWORD-RECOVERY-01 checkpoint implemented the manager request flow separately. Student recovery continues returning one generic response while ignoring Admin, Knowledge-Base Manager, inactive, and unknown accounts. Public reset-token consumption requires `role: student`, preventing Staff credentials from being changed even if a Staff-linked reset token exists.

The MongoDB store performs the Student credential update and request resolution in one transaction. It requires an active Student and pending request, sets `mustChangePassword: true`, increments `credentialVersion`, and marks the request handled only after the credential update succeeds. Concurrent or repeated approvals produce only one successful reset. Dismissal changes no credential.

`src/app/password-requests.tsx` adds identity-verification confirmation and one-time temporary-password handoff with reveal, copy, and clear controls. The plaintext password exists only in the successful response and Admin component state; request listings, status responses, logs, and MongoDB records exclude it. The existing initial-password-change backend and route enforce replacement before ordinary Student access.

## 5. Backend implementation reference

### 5.1 Historical backend

The historically inspected backend uses native Node.js HTTP handling.

Earlier reports describe backend capabilities related to:

- Authentication and account security.
- Institutional source registration and management.
- Source extraction and ingestion.
- Chat and retrieval requests.
- Database-oriented persistence.
- Error handling and demonstration behavior.

The current route inventory, middleware structure, service dependencies, and operational results have not been independently revalidated.

### 5.2 Approved backend direction

Under D-001, Node.js remains the backend platform and Express is to be introduced incrementally.

Future implementation should:

- Preserve useful existing services when appropriate.
- Establish database and configuration reliability.
- Keep authentication and authorization on the server.
- Validate incoming requests.
- Separate public information processing from private student data.
- Enforce institutional approval and version eligibility centrally.
- Report provider and database failures truthfully.
- Maintain suitable logs and operational diagnostics.

A wholesale backend replacement requires separate project-owner approval.

### 5.3 Backend inspection evidence to capture

When the appropriate repository checkpoint is approved, document:

| Evidence field | Required information |
|---|---|
| Entry point | Verified backend startup file |
| Framework | Actual HTTP framework and version |
| Routes | Verified route, method, and handler |
| Authentication | Verified login and session integration |
| Authorization | Server-enforced permission checks |
| Persistence | Actual database service and collections |
| Error handling | Observed error responses and failure behavior |
| External providers | Verified integration boundaries |
| Tests | Exact test names, results, environment, and date |

Do not populate unknown fields with plausible filenames or conventional Express routes.

## 6. MongoDB and persistence

### 6.1 Current evidence state

MongoDB is a key planned persistence component.

Phase 01A backend and MongoDB work is ongoing. Under `P01A-MONGODB-CONFIG-FIX-01` on 2026-11-09, the backend gained one shared validator for the approved Atlas host, database username, and explicit `trail_db` database. Missing, legacy, placeholder, or mismatched live configuration is rejected before initialization or provisioning. The effective private configuration passed sanitized validation, while the one isolated read-only Atlas ping failed and closed cleanly; the failure cause remains undetermined.

Successful backend connection, authentication, reads, writes, restart persistence, and durable operation have not been established through accepted current evidence. Source and automated-test evidence establishes the intended database-selection guard, but does not prove a successful live connection or database operation.

The controlled nonsecret configuration and verification register is maintained in [DATABASE.md](./DATABASE.md#20-mongodb-inspection-and-verification-register).

### 6.2 Current Phase 01A implementation priority

Phase 00 closed **READY WITH DOCUMENTED LIMITATIONS**. Phase 01A is now the active infrastructure checkpoint under bounded owner approvals.

Potential Phase 01A work includes:

- Determining the actual connection failure.
- Reviewing connection configuration without exposing credentials.
- Verifying database accessibility.
- Testing reads and writes.
- Checking persistence after application restart.
- Investigating connection failures and recovery behavior.
- Identifying required collections and indexes.

These remain investigation and verification areas. This document records priorities but does not authorize additional commands, provider access, database operations, or source changes.

### 6.3 Persistence obligations

The approved target requires durable handling of relevant:

- Accounts and role assignments.
- Institutional sources and exact content versions.
- Approval decisions and provenance.
- Audit history.
- Student concern submissions.
- Other records necessary for verified application workflows.

Exact collection names, schemas, indexes, migrations, and retention policies require verified implementation evidence or separately approved design.

## 7. Authentication and authorization

### 7.1 Historical evidence

Historical inspections identified authentication-related components, including password-security and password-recovery mechanisms.

Those findings do not establish current end-to-end login, recovery, token validation, or session security.

### 7.2 Approved role model

D-002 establishes exactly three distinct roles:

1. Student.
2. Admin.
3. Knowledge-Base Manager.

The Knowledge-Base Manager must be a separate backend-enforced role, not simply an informal designation or frontend-only permission.

### 7.3 Required authorization controls

Implementation must enforce permissions at protected backend operations.

Specific controls include:

- Secure authentication.
- Role-based access restrictions.
- Protection against privilege escalation.
- Appropriate account provisioning.
- Session expiry and logout behavior.
- Password recovery safeguards.
- Proper separation of institutional submission and independent review.

A Knowledge-Base Manager who submits a particular source version must not independently approve that same submission.

### 7.4 Verification

Evidence must include successful and denied requests across all three roles.

The absence of an Admin button in a Student interface does not prove authorization is enforced.

## 8. Institutional knowledge-base governance

### 8.1 Authoritative source principle

Official university information originates from its authorized issuing office.

The issuing office must officially approve and publish the information.

An authorized TRAIL Admin or Knowledge-Base Manager may then submit the information into the application's knowledge workflow.

A Knowledge-Base Manager independently reviews the exact submitted version before it becomes eligible for retrieval.

The issuing office is not required to have a separate TRAIL account.

### 8.2 Proposed lifecycle reference

The approved lifecycle can be represented conceptually as:

1. Official source established.
2. Source registered or submitted.
3. Exact content/version captured.
4. Provenance validated.
5. Content remains pending internal review.
6. Independent Knowledge-Base Manager reviews the version.
7. The version is approved or rejected.
8. Approved and eligible content may be processed and retrieved.
9. Later changes are staged as new versions.
10. Each changed version receives renewed approval.

The precise database states, event names, and API contracts are not yet approved.

### 8.3 Mandatory manual-entry provenance

Every manual institutional entry must include:

- Its issuing office.
- An independent official supporting reference or verifiable official provenance.

Missing required provenance must prevent approval and retrieval.

### 8.4 Version-specific approval

Approval must not automatically transfer to changed source content.

A prior approved version may remain eligible only while it remains valid and has not been officially withdrawn or superseded.

The backend must prevent pending, rejected, withdrawn, or otherwise ineligible versions from appearing in student-facing retrieval.

### 8.5 Historical conflict

Earlier evidence identified potential approval inheritance and insufficient manual-entry validation.

These are material historical risks that require later reproduction or resolution through current evidence.

They must not be described as fixed merely because this document specifies the correct target behavior.

## 9. Ingestion and external AI processing

### 9.1 Historical evidence

Historical reports describe institutional source extraction, ingestion, embeddings, and optional external AI integration.

The exact present processing sequence, provider-call boundaries, retry behavior, and background-job durability remain unverified.

### 9.2 Mandatory approval boundary

Under D-006:

**Pending or unapproved institutional source content must not be sent to external AI-generation or embedding providers before the applicable Knowledge-Base Manager approval.**

This applies to processing triggered by:

- New source submission.
- Uploaded documents.
- Manual institutional entries.
- Source refresh.
- Changed content versions.
- Retries or background jobs acting on pending content.

Internal parsing and staging must be designed to preserve this boundary.

Approval of one version must not authorize external processing of another unapproved version.

### 9.3 Other safety considerations

Future implementation should verify appropriate:

- Source-access permissions.
- URL validation and SSRF protections.
- Document parsing safeguards.
- File-type and size handling.
- Provider configuration and secret protection.
- Retry and duplicate processing controls.
- Audit visibility for content transitions.

Approval for institutional content does not automatically authorize disclosing private student records to an external AI provider.

## 10. RAG retrieval and response generation

### 10.1 Historical evidence

Historical implementation records describe chat submission, retrieval logic, prompt construction, context handling, and citation display.

These features require current inspection and integrated testing.

### 10.2 Approved retrieval boundary

Student-facing RAG must use only approved, eligible institutional content.

Retrieval should preserve sufficient information to identify:

- The originating source.
- The exact eligible source version.
- The relevant retrieved passage or chunk.
- Applicable verification and validity information.
- Supporting references needed for citation.

### 10.3 Approved answer behavior

University-specific answers must be grounded in supporting institutional evidence.

A valid citation must support the associated factual claim, not merely point to an official-looking page.

The assistant should accurately represent:

- Missing information.
- Insufficient evidence.
- Conflicting sources.
- Outdated material.
- Temporarily unavailable services.

A confident response with a citation marker is not automatically a verified institutional answer.

### 10.4 Conversation context and isolation

The approved student workflow includes relevant context for follow-up questions.

Future tests should establish:

- Correct within-session context handling.
- Separation between users and sessions.
- Appropriate context limits.
- Proper handling of retries and stale responses.
- No unintended access to private or ineligible source material.

### 10.5 Verification

Citation testing must assess substantive factual support and correct source-version associations.

Historical citation-display checks do not by themselves satisfy the stronger approved citation requirement.

## 11. Student-facing workflows

### 11.1 Institutional information

The target includes navigation and approved information about relevant university offices, policies, academic calendars, documentary requirements, enrollment, and related subjects.

Content availability and accuracy must be based on actual approved knowledge-base coverage.

### 11.2 Official memoranda

FR-017–FR-019 and D-008 require:

- Approved official memoranda and announcements.
- Issuing office, date, and source information.
- Student selection of a relevant reporting period.
- Current-week support.
- Asia/Manila date handling.
- Truthful period-specific absence messages.

Exact week-boundary definitions and additional period options remain open design details.

A missing approved memorandum in TRAIL does not prove that the university issued no memorandum.

### 11.3 Student concerns

FR-020–FR-023 and D-009 require a private durable concern workflow.

The approved target includes:

- Required-field validation.
- Protected persistence.
- Submission confirmation.
- Duplicate safeguards.
- Appropriate access restrictions.
- Retention controls.
- Truthful acknowledgement and resolution states.

Saving a concern in TRAIL is not the same as a university office officially receiving or resolving that concern.

Historical local demonstration behavior does not satisfy durable backend submission.

Private concern records must not enter public RAG retrieval.

## 12. Admin and Knowledge-Base Manager workflows

### 12.1 Admin

Potential responsibilities include authorized application administration, account operations, source registration, and institutional content submission.

Exact administrative permissions require later authorization and RBAC design.

### 12.2 Knowledge-Base Manager

The approved role is responsible for independent institutional information review and appropriate knowledge eligibility management.

It must support review of:

- Source and issuing-office provenance.
- Supporting official references.
- The exact submitted version.
- Changes to previously approved content.
- Relevant approval and rejection history.

A reviewer must be distinct from the submitter for the same version.

### 12.3 Role-specific verification

Future tests must establish both permitted and denied backend actions.

Frontend navigation alone cannot establish permission boundaries.

## 13. Temporary demo behavior

The approved demo policy allows explicitly identified demonstration functionality during early development.

The demo must not:

- Silently replace a failed production backend.
- Conceal a failed MongoDB connection.
- Represent simulated answers as verified institutional retrieval.
- Represent local concern previews as confirmed durable submissions.
- Become a required component of the final live application.

The intended live-application demo fallback will be retired after real database-backed operation, authentication, and three-role RBAC are established and verified, subject to separately approved phase gates.

No instruction in this document authorizes immediate demo removal.

Controlled development test fixtures may remain where useful and appropriate.

## 14. Security, privacy, and reliability

Security and privacy are cross-cutting implementation obligations, not features deferred entirely to Phase 07.

Future authorized work must address:

- Credential and secret protection.
- Password security and account recovery.
- Backend authentication and authorization.
- Student concern confidentiality.
- Institutional source validity.
- Unapproved-content isolation.
- Provider data disclosure controls.
- Secure source fetching.
- Input validation and abuse protection.
- Audit access and retention.
- Database and provider failure behavior.
- Backup and recovery planning.
- Device/browser support and appropriate usability safeguards.

The SRS privacy requirement references Republic Act No. 10173.

Documenting privacy controls does not establish legal compliance or correct runtime enforcement.

## 15. Configuration, environments, and operations

MongoDB startup and provisioning share the validator for `MONGODB_URI` and `MONGODB_DATABASE`. The default live target is the approved Atlas SRV host, username, and `trail_db` database. Development can explicitly select the direct loopback replica-set target documented in [DATABASE.md](./DATABASE.md). Demo mode requires absent live settings and an unset target selector.

Other exact configuration filenames, environment variables, startup commands, and deployment procedures have not been revalidated for this document.

Future updates should record only verified:

- Frontend and backend setup prerequisites.
- Dependency versions.
- Database connection requirements.
- External AI provider configuration.
- Secret-handling conventions.
- Environment distinctions.
- Startup and shutdown behavior.
- Failure and recovery procedures.
- Deployment and maintenance processes.

Never include live passwords, tokens, private connection strings, or API keys in this documentation.

If a setup operation fails, record the observed failure rather than substituting a presumed working command.

## 16. Implementation sequencing

The approved project roadmap is recorded in `PROJECT_PLAN.md`.

| Phase | Primary implementation or verification focus |
|---|---|
| 00 | Closed — ready with documented limitations; historical requirements, decisions, documentation, and readiness record retained |
| 01 | Active — real backend and MongoDB foundation; Phase 01A ongoing |
| 02 | Authentication and three-role RBAC |
| 03 | Institutional source approval and version governance |
| 04 | Approved-source RAG and citation reliability |
| 05 | Student information, memoranda, and concerns |
| 06 | Admin and Knowledge-Base Manager interfaces |
| 07 | Security, privacy, and reliability hardening |
| 08 | Integration testing and requirements acceptance |
| 09 | Deployment and operations |

These phases define development direction, not unrestricted implementation authorization.

P00-F is retained as a historical Phase 00 planning concept; it is not a future gate that reopens Phase 00.

Phase 01A is ongoing, but the creation or acceptance of this document does not authorize any additional MongoDB command, provider request, database operation, or source modification.

## 17. Implementation evidence register

The current Phase 01A entry must distinguish source/test-verified target validation, the earlier observed `ECONNREFUSED` diagnostic, the later sanitized ping failure, and still-unverified backend behavior. It must not identify a conclusive root cause until supported evidence exists.

After an authorized inspection or development checkpoint, verified implementation details should be recorded using this structure:

| Field | Required evidence |
|---|---|
| Feature or component | Descriptive name |
| Requirement IDs | Applicable original SRS clauses |
| Decision IDs | Applicable approved project decisions |
| Repository reference | Exact observed file, function, or module |
| Historical status | Relevant previous evidence |
| Current behavior | Observed implementation behavior |
| Verification procedure | Authorized test or review |
| Result | Passed, failed, blocked, or not verified |
| Environment and date | Relevant execution context |
| Known limitations | Outstanding uncertainties |
| Owner acceptance | Explicit checkpoint acceptance reference |

### Initial implementation evidence summary

| Component | Historical evidence | Current verification |
|---|---|---|
| Frontend navigation | Earlier application paths identified | End-to-end behavior not verified |
| Native Node.js backend | Earlier backend inspected | Current integration not verified |
| MongoDB | Explicit `trail_db` target validation and fail-closed configured startup/provisioning paths implemented and locally regression-tested; effective configuration validation passed | One isolated ping failed and closed cleanly; connectivity root cause, reads/writes, and durability remain unverified |
| Authentication | Login, recovery, hashed bearer sessions, Admin authorization, and controlled Student/manager provisioning are implemented | Local auth regression tests pass; owner reports live Admin login, while live manager provisioning was not executed in this checkpoint |
| Three-role RBAC | Student, Admin, and canonical `knowledge_manager` roles share the existing User/session model | Exact-role login and route guards pass local tests; live manager behavior and full knowledge permissions remain unverified |
| Knowledge approval | Historical management workflow | Independent exact-version approval not verified |
| External embeddings | Historical provider integration | Pending-content isolation not verified |
| Chat and citations | Historical retrieval and display paths | Claim-level support not verified |
| Memoranda | Historical announcement behavior | Selected-period workflow not verified |
| Student concerns | Historical local demo | Durable private workflow not verified |
| Demo fallback | Historical explicit demo support | Retirement readiness not verified |

The register must be updated from actual evidence, not from architectural expectations.

## 18. Known technical uncertainties

The following matters require separately authorized investigation or design.

| Area | Unresolved detail |
|---|---|
| Database | Actual connection failure, schemas, indexes, durability |
| Backend | Current entry point, route map, middleware, Express migration sequence |
| Authentication | Knowledge-Base Manager support, privileged-role provisioning policy, live Student provisioning acceptance, and broader operational verification |
| Knowledge governance | Review-state model, exact-version identity, withdrawal and supersession rules |
| Source validation | Official-reference validation and allowed document types |
| External processing | Current provider-call locations and approval-gate enforcement |
| RAG | Retrieval configuration, factual support evaluation, context isolation |
| Memoranda | Period-selection interface and precise week boundaries |
| Concerns | Storage schema, access policy, retention, routing and acknowledgements |
| Background work | Durability, retry behavior, concurrency and recovery |
| Testing | Current executable coverage and external integration results |
| Deployment | Operational environment, secrets, monitoring, backups and recovery |

These are open technical matters, not evidence that all listed capabilities are absent.

No architectural choice should be made solely because it is a common implementation pattern.

## 19. Documentation maintenance and change control

This document should remain an evidence-based implementation reference.

A future authorized update should:

1. Identify the current approved checkpoint.
2. State which component or implementation fact is being changed.
3. Identify supporting repository or test evidence.
4. Preserve the original SRS requirement references.
5. Cite relevant approved decisions.
6. Distinguish verified facts from proposed design.
7. Describe effects on other project documents.
8. Obtain project-owner approval for material changes.
9. Avoid changing unrelated documents without authorization.

Update this reference when authorized source inspection, implementation changes, configuration-contract changes, current test/runtime evidence, or approved architectural decisions alter the supported implementation record. Synchronize lifecycle summaries with [PROJECT_PLAN.md](./PROJECT_PLAN.md), persistence evidence with [DATABASE.md](./DATABASE.md), contracts with [API.md](./API.md), flows with [APP_FLOW.md](./APP_FLOW.md), and verification/issue evidence with [TESTING.md](./TESTING.md) and [BUGS.md](./BUGS.md).

The implementation reference must not silently override `DECISIONS.md` or `REQUIREMENTS_TRACEABILITY.md`.

As the system evolves, replace historical uncertainty with verified information only when the corresponding evidence exists.

## 20. Documentation completion and acceptance criteria

The `IMPLEMENTATION.md` documentation checkpoint is acceptable when:

1. The historical Node.js and Expo architecture is described accurately.
2. Incremental Express integration is identified as an approved future direction.
3. Live MongoDB connectivity is not falsely claimed.
4. Student, Admin, and Knowledge-Base Manager are distinguished.
5. Official publication and independent source approval are preserved.
6. Changed-version approval inheritance is prohibited.
7. Pending source content is excluded from external AI and embedding processing.
8. RAG citations require substantive claim support.
9. Memoranda and concerns retain their approved functional boundaries.
10. Temporary demo support and its retirement conditions are accurately stated.
11. No invented source paths, route names, schema names, or test results are introduced.
12. Historical evidence and current verification remain separate.
13. Unresolved technical details are clearly identified.
14. Future implementation work remains separately authorization-controlled.
15. Markdown structure and document completeness are verified.
16. The project owner accepts the resulting documentation.

Acceptance of this document does not establish application or production readiness.

## 21. Project authority

The project owner retains final authority over development scope, architecture, documentation acceptance, repository operations, and phase advancement.

ChatGPT may assist with documentation planning, evidence reconciliation, and acceptance review.

Codex may inspect or modify the local repository only within explicitly approved checkpoint boundaries.

Preparation or acceptance of this document does not authorize work by itself. Phase 01A commands, inspections, edits, and database operations must remain within an explicit owner-authorized scope; one approved execution batch may cover its internal files, checks, and documentation updates.

## P01B-KNOWLEDGE-SOURCE-MANAGEMENT-01 current implementation (2026-11-20)

`src/app/knowledge-source-management.tsx` implements responsive manager listing, protected detail viewing, manual draft creation, creator-only editing, version history, submission confirmation, and loading/error/success states. `src/services/knowledge.ts` uses the existing authenticated API client. The route is registered inside the existing non-demo, password-change-complete `knowledge_manager` Expo Router guard and is linked from `kb-manager-dashboard.tsx`.

The native HTTP backend exposes the manager contracts through `server/src/app.mjs`. `server/src/db/knowledge-store.mjs` validates manual fields, keeps active and draft pointers separate, retains immutable draft history, applies revision checks and per-source operation locks, and submits without creating chunks or embeddings. Only office-verified manual information is supported here; upload and URL ingestion were not added to the manager workflow because the current legacy ingestion path processes content before the independent-approval gate.

## P01B-LEGACY-ADMIN-KNOWLEDGE-SECURITY-01 current implementation (2026-11-25)

`server/src/app.mjs` denies the complete legacy Admin source route family after the existing Admin guard; account and password-management routes remain. `server/src/server.mjs` no longer starts automatic source refresh, which previously could activate changed content while carrying forward verification. The old `/admin` knowledge screen now redirects to `/admin-dashboard`, and unused Admin source client methods and an obsolete Student-desk Admin link were removed. Manager-only draft/version/submit routes and Student published-content reads remain unchanged. The legacy store methods and their unit tests remain as inactive historical code; independent review and safe publication require separate implementation before any ingestion or refresh path is restored.

## P01B-CUSTOM-KB-MANAGER-UI-01 current frontend implementation (2026-11-25)

`src/app/kb-manager-dashboard.tsx` now uses the owner's dark-rail dashboard direction, real Manager source metrics, a six-row searchable and status-filtered preview, loading/empty/error/retry states, responsive rail navigation, account identity, and sign-out. Enabled knowledge actions lead to the existing `/knowledge-source-management` route. `src/app/knowledge-source-management.tsx` aligns its header with the same USTP/TRAIL workspace identity while retaining the existing protected form and version/submission handlers. Planned review, publication, office, concern, and settings items remain disabled. No backend, API contract, authorization, or database code changed.

## P01B-OFFICE-DATA-CONTRACT-01 — design only (2026-11-30)

## P01B-OFFICE-MANAGEMENT-01 subsequent implementation (2026-11-30)

The Office subset is implemented in `server/src/db/office-store.mjs` with allowlist validation, safe responses, bounded name search, MongoDB updates, and duplicate-name error mapping. `server/src/db/mongo.mjs` initializes its three Office indexes during future authorized startup. `server/src/app.mjs` registers GET/POST Office collection and PATCH detail/status routes inside the existing Admin guard. `src/services/offices.ts` reuses the existing API/session client; `src/app/office-management.tsx` supplies create/edit/search/status UI and deactivation confirmation. The Admin Dashboard links to the protected route in `_layout.tsx`. `server/test/offices.test.mjs` uses isolated MongoDB-like fixtures and real authentication service/session validation; the full runner includes these tests.

No assignment code or collection exists. The earlier full lifecycle contract remains planned: current deactivation updates only the Office document, without ending assignments or changing Manager accounts. No knowledge or concern flow was changed. Live persistence and rendered UI remain unverified by this checkpoint.

## P01B-WEB-SESSION-PERSISTENCE-01 frontend restoration (2026-11-30)

`src/services/auth.ts` previously kept sessions only in module memory. It now persists only real bearer token/expiry pairs through `src/services/web-session.ts` in tab-scoped `sessionStorage` under `trail.web-session.v1`. User identity, role and password-change flags are obtained anew from `/api/auth/me`, never restored from browser metadata. `_layout.tsx` holds navigation behind loading/error/retry UI until verification finishes. Definitive 401/403 or expired/malformed credentials clear storage; temporary network/server failure retains the credential without exposing protected screens. Logout clears storage immediately, cancels stale restoration results and attempts the existing backend revocation endpoint. No cookie auth or backend session contract was added. Native/denied-storage environments retain memory-only login; closed-browser persistence is not guaranteed. The new isolated frontend auth tests are included in the test runner.

### Historical data-contract checkpoint evidence

The finalized Office and Assignment target is recorded in [DATABASE.md](DATABASE.md#p01b-office-data-contract-01--finalized-design-contract-2026-11-30). Both target collections use ObjectId `_id` storage keys and UUID `id` application identifiers. Assignment references target `users.id` and `offices.id`; a partial unique active-assignment index is planned to enforce at most one active Office per Manager. Offices may have several Managers. The target lifecycle ends assignments on deactivation and does not restore them on reactivation, but this remains future assignment implementation. No Office/Assignment code was implemented by the earlier documentation-only checkpoint; the Office subset implemented afterward is described above.


## P01B-OFFICE-ASSIGNMENT-01 / P01B-SESSION-REFRESH-UI-01 implementation (2026-11-30)

`server/src/db/assignment-store.mjs` implements assignment indexes, transactions, safe reads, assignment/reassignment and termination. MongoDB startup registers the indexes. Office store and Mongo auth store integrate deactivation with assignment termination; auth service and routes forward the authenticated Admin for audit evidence. Real parent assignmentRevision writes coordinate concurrent assignment/deactivation. The partial unique index enforces at most one active relationship per Manager. No migration or startup was performed.

`src/services/assignments.ts` uses the existing authenticated API client. `/office-assignments` is protected and linked from Admin Dashboard, Staff Management and Office Management. KB Manager Dashboard reads its actual assigned Office. The root layout's normal restoration text was removed; loading, backend verification, failure retry, token storage and role guards are unchanged. No office-scoped knowledge, concerns, or approval workflow was added. Earlier Planned-assignment descriptions are historical and superseded by this bounded implementation.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 implementation (2026-11-30)

`server/src/db/office-knowledge-store.mjs` is the active Manager source service, reusing the existing knowledge store through a database adapter that injects the MongoDB session and Office source filters. New source inserts receive officeId from the server. Transactions coordinate writes to the active account, Office and assignment; source version operations commit with that verified scope. Manager listing builds DTOs sequentially to avoid parallel database work inside one transaction. `app.mjs` routes all six source operation paths through the scoped service; `mongo.mjs` defines the Office source index. Historical low-level knowledge store methods remain internal helpers, not alternate HTTP authorization paths.

The Manager dashboard and source workspace load the existing assigned-Office identity endpoint and use real scoped results; creation/editing are disabled without verified Office access. Existing creator/status rules, version history, reference validation and draft-only submission remain. Tests use synthetic assigned parents, transaction fixtures and mocked API/auth boundaries; no live DB, source backfill, embedding, ingestion, approval/publication or automatic refresh was run or added.

## P01B-KNOWLEDGE-SUBMISSION-REGRESSION-01 UI correction (2026-11-30)

Knowledge Source Management now confirms review submission inline instead of relying on the installed web Alert.alert no-op. Confirmation snapshots the saved source ID/revision; editing, saving or opening another source clears it. Confirm uses the existing submitKnowledgeManagerSource(id, revision) API function and existing backend transaction; a local in-flight guard blocks duplicate clicks. The returned pending_review DTO updates the selected source, disables editing/submission and refreshes history/list. No backend implementation, source ownership, assignment authorization or publication logic changed.

## P01B-OFFICE-LIFECYCLE-AND-ASSIGNMENT-FIX-01 (2026-11-30)

`office-management.tsx` now locates deactivation confirmation and errors beside the affected row, describes ending assignments while preserving Manager accounts, guards duplicate status requests and applies the returned Office status before background refresh. `office-assignments.tsx` derives alternatives from active Offices excluding the selected Manager's current active Office. Manager switches reset Office/history/confirmation state; stale/same-Office selections cannot submit. Missing alternatives disable reassignment and are explained in the UI. The backend API and transaction implementation did not change: Office deactivation and assignment termination remain atomic, reactivation does not restore assignments, and same-Office assignment remains idempotent. Regression tests cover zero/one/multiple Managers and unchanged history on same-Office repeats. No live runtime deactivation failure was reproduced.
