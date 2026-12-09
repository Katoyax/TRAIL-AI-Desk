# TRAIL AI Desk — Security, Privacy, and Reliability Reference

## Explicit private concern access and closed-record retention (2026-12-09)

Owner approved direct concern handling by the relevant Office's currently active assigned KBM, without routine Admin access to private details. This is an explicit permission extension for this feature, not authority inferred from knowledge maintenance or a new role. Existing authentication and password-change guards precede private reads/writes. The store verifies/locks active account, Office and assignment state inside transactions; source identity and owner/Office references cannot be supplied to widen a request. Current Office handoffs transfer access; inactive/unassigned staff lose it. Students retain only their own thread access, including when the recipient Office becomes unavailable.

Concern subject/body/identity/history remain in concerns only, outside knowledge retrieval, embeddings, Gemini, Admin activity-log content and browser persistent storage. No attachments or email dispatch. Responses use allowlisted DTOs/no-store, bounded text/body/cursors/history, deterministic paging, account-level persistent creation limits, retry fingerprints and revision checks. Request logs use the existing sanitized status/error-name logger, never concern text. Client stale-session/selection/Office checks prevent old responses restoring private content; wrong-role/demo requests fail before transport or on the backend.

Owner chose 90 days after KBM closure. Read/update eligibility expires at that exact timestamp; BSON Date TTL deletion follows asynchronously. Open concerns stay retained until closed. Closing needs an explanation and confirmation, cannot reopen or extend expiry through retries, and says Closed in TRAIL rather than official university resolution. MongoDB backup/operator retention and actual live TTL operation remain separate unverified operational work. No private content was used in live testing; see TESTING.md. Institutional knowledge approval rules are unchanged.

## Content type is not authorization (2026-12-09)

The new knowledge/university_information destination field separates authoring and Student browsing without changing Office ownership or publication authority. Input validation rejects unsupported types and incompatible university categories; ordinary content cannot gain announcement storage or eligibility through its type. University Information issuingOffice is derived from the active backend-verified Office assignment. Public filtering uses the exact published snapshot, not newer private draft metadata. Chatbot retrieval retains existing eligibility/revocation controls across both destinations.

No live database/provider access, secret exposure, migration or review bypass was authorized by this batch. Important existing gap: current direct Office publication lacks the independent KBM exact-version review required by the latest AGENTS.md. This update does not establish that governance requirement as satisfied. A separate scoped review-workflow checkpoint is needed before claiming compliance or provider readiness.

## University Information presentation boundaries (2026-12-09)

The new Student portal consumes the existing eligible public projection. Its live board further restricts entries to recognized categories, verified data/status and non-inactive records; explicit demo records are labeled unverified. Current-response selection prevents a removed/replaced response from retaining an old detail snapshot. Full text stays plain selectable text; official/document links use the existing SourceCard URL safeguards. No provider request or external content fetching is added.

KBM University Information reuses the existing real-KBM/password-change route guard and backend active Office assignment checks. Its category/list filtering is presentation, not a new authorization grant. Unsaved navigation decisions, existing private version/history/Trash restrictions and exact-version publication/withdrawal gates remain unchanged. No account/student profile data, new browser storage, collection or privileged request field is added. Synthetic tests are not live security certification or independent-review conformance evidence.

## Scoped Admin activity evidence (2026-12-09)

Only authenticated real Admin API access can read the new activity journal. Server handlers assign action/category, actor, time and safe target references; clients cannot submit event fields or edit/delete logs. Capture excludes source/announcement content, account profiles, Student identifiers, emails, passwords, temporary credentials, tokens, hashes, reset URLs, request bodies and provider errors. Admin actor display name and opaque internal UUIDs are intentionally retained for accountability. No IP/device fingerprint or login surveillance is added. Log data is never RAG evidence and is not sent to AI/embedding providers.

A majority-acknowledged intent precedes each scoped mutation. Dependency failure blocks new operations before execution; finalization failure retains original service behavior, particularly successful one-time credential issuance, and emits only a fixed non-sensitive operational message. Non-atomic intent/result writes can leave unconfirmed results; these require inspection before retry. A 4xx rejected result does not guarantee no partial effect. Success is a confirmed service response, not guaranteed delivery of email or a changed prior state.

Read projections/DTO allowlists, exact validated filters, deterministic 20-row cursor pages, query/write limits, existing rate limits and no-store headers bound access. There is no historical backfill, TTL or retention duration approved here, and Mongo administrators can still alter the collection. Production retention/backup/access review and rendered/live durability acceptance remain pending. This is scoped administrative accountability, not full D-010/SRS audit acceptance or a source-approval change.

## Read-only staff profiles (2026-12-07)

Admin/KBM profile cards receive only the current signed-in account's name, email and role label; KBM also receives its existing token-scoped Office assignment display. No token, password, hash, account ID, other-user selector, new profile API, browser storage or editable privileged field is introduced. Admin profile is registered under the existing Admin protected group and checks the current role/non-demo session at render; logout/role changes remove it. KBM retains existing eligibility checks and rejects the previous token's Office display. These UI boundaries do not replace backend authorization or establish a live security certification. TESTING.md records synthetic checks and limits.

## Private chat-history boundary (2026-12-07)

Owner approved account-backed Student history that survives logout. `conversations` is private personal application data, outside institutional knowledge retrieval, source ingestion, review/publication and embedding indexes. Every list/detail/delete and persistent chat operation uses the existing exact Student role/session guard, with server-derived ownership on database queries. APIs project away owner/internal fields; tokens, passwords and account profiles are not persisted in transcripts or logged. Text remains plain text in the UI.

Session-specific memory stores and identity/selection guards discard stale asynchronous completions after logout, account replacement or another selection. Logout clears visible account data without deleting the database history; explicit per-chat deletion requires confirmation. Persistence failures remain visible and ambiguous saves require reopening before another turn. Demo transcripts remain memory-only. Only bounded owned conversational text is eligible for the existing configured generation flow; refused turns are excluded and history never becomes factual source authority. Existing institutional approval/revocation gates remain unchanged.

No TTL or new retention deadline is established; formal retention, backups and erasure policy remain open. Completed exchanges are saved; failed generations and unconfirmed local edits have no persistence promise. An authenticated request already accepted before logout can finish saving to that same owner. Isolated privacy/concurrency checks are evidence of implementation, not production security certification or live Atlas verification; see TESTING.md.

## Dedicated announcement collection (2026-12-07)

Announcement collection selection is internal and accepts no client collection/database/ownership parameter. Existing role, active account/Office/assignment write locks and revision checks apply across both source collections. Existing source identity is resolved in the same transaction before reading its versions or modifying it. Cross-collection ID conflicts fail closed, including a conflict with another Office, because version sourceIds remain globally shared. Public catalog, cached evidence and file reads continue to resolve exact publication/version/date eligibility across both source stores.

Shared immutable versions, publication-time chunks and current withdrawal/deletion audit rules remain. Ordinary knowledge records stay in knowledge_sources; legacy announcement records are supported without implicit relocation. New startup index definitions and isolated tests introduce no live Atlas connection, migration, account change, provider processing or institutional release. The previous empty-list symptom remains unverified for the actual stored record; this change does not bypass date or approval gates to make it appear.

## Manual announcement presentation update (2026-12-07)

Manual topic input is restricted to four supported values on new announcement saves and publication. Role/Office scope, official-reference validation, immutable saved provenance, revision checks and date/publication gates remain unchanged. Public topic metadata comes from the released version, preventing private edits from relabeling released content. Untagged historical entries get no invented topic or migration.

Messages render as plain text. Details resolve from current filtered response data and close on refresh/filter changes or disappeared/failed/loading records. Existing session isolation remains in Information; sidebar routes do not replace backend authorization. Document text import remains available only for ordinary drafts in the UI. No external provider, live database, account, credential or institutional publication operation was performed by this update. Existing withdrawal/refresh and already-delivered-content limitations below still apply.

## Office announcement workflow (2026-12-07)

Announcement writes use the existing exact knowledge_manager guard, active account/Office/assignment transaction and Office-owned source filtering. The Office name is derived within that transaction, not trusted from the body. Existing actor/ownership/lifecycle allowlists, revision concurrency checks, provenance URL validation, history and private draft behavior remain. Announcement category cannot be removed after save to bypass its period requirements. Content renders as plain text, not HTML.

Public eligibility additionally requires a complete valid issue/start/end period and the current Asia/Manila day inside its inclusive range. Public Office metadata and dates come from the immutable active version. New private dates cannot extend an old release. Catalog/chunk retrieval and cached candidates recheck period eligibility; file reads also reject expired/future announcement evidence. Candidate revalidation reads only saved-version metadata, not binary file bodies. Expiry during answer generation causes the existing availability-change rejection. Final validation and delivery are not a distributed atomic operation; previously delivered content cannot be recalled.

The existing owner-approved manual Office publication workflow is reused; this change does not add an independent reviewer, invent approval records or extend authority to a new source format. Explicit release/republish and official provenance remain required. No unapproved content is sent to an external provider by creating, previewing, saving or publishing an announcement; indexing remains local. Existing stricter time-sensitive answer freshness/coverage rules are preserved. Older undated announcement entries are excluded without backfill.

The Student information response is keyed by session/category/request and rejects aborted/prior-session completion. Loaded entries are filtered for current dates and refetched at Philippine midnight while focused. Withdrawal after a response was delivered may remain visible until refresh; browser caches, screenshots, device clocks and already-sent AI context cannot be retroactively erased. No live database, official content, account, provider, email or Git operation was used for verification. Original attachments and notifications remain outside this scope.

## KBM document text import (2026-12-07)

The new Manager-only document-preview endpoint authenticates and checks current active account/Office/assignment before extraction, then repeats those checks before returning private text. It performs reads only. Source ownership/status/version/review fields are not accepted. No uploaded bytes or extracted text are written to a database, log, attachment store, embedding service or external AI provider by this endpoint. Applying and saving text retains the existing manual-draft provenance/authorization rules; no publication authority or source type was added.

The endpoint accepts canonical base64 PDF/`.docx` only, verifies extension/MIME/signature and enforces a 5 MiB decoded/body bound. Parsing runs in a worker thread with 15-second timeout, cancellation on client disconnect, two concurrent parser slots and V8 heap limits (256 MiB old generation, 32 MiB young generation). These heap limits are not a total process/RSS guarantee. Parser stdout/stderr are discarded and failures return fixed, content-free messages. A per-Manager ten-per-minute limit supplements existing IP limits.

Before Word conversion, lazy ZIP validation permits at most 500 unique entries, 8 MiB per expanded entry and 20 MiB total expanded bytes, checks declared and streamed sizes, rejects encrypted/unsupported compression entries, macro projects, NUL-bearing XML encodings and XML DTD/entity declarations, and requires core Word parts. Mammoth extracts raw text with external file access disabled; document HTML is never rendered. Text must have 20–750,000 characters and fit a 900,000-byte JSON text budget within the existing draft-save limit. Scanned PDFs without readable text are rejected. This is bounded parsing, not an antivirus scanner or OS sandbox.

The client uses the browser File API or Expo v57 File API, never an arbitrary URL fetch. Native picker cache copies receive best-effort cleanup; original documents outside that cache are not deleted. Late picker/parser results cannot replace a newer import, Office selection or session. No real institutional files, live database or providers were used for the isolated verification; browser/device behavior is not yet accepted.

## P01B-LIVE-MONGODB-HARNESS-01 (2026-12-03)

The standalone acceptance CLI is disabled without explicit `--execute`, fixed local-acceptance development settings and the approved canonical data-directory argument. `--mode preflight` performs identity reads only; `--mode scenarios --allow-fixtures` additionally permits index initialization and synthetic lifecycle writes after identity/empty-database gates. These switches express technical opt-in, not owner approval: live execution remains separately authorized. Importing modules does not execute the harness, and the ordinary test runner includes only its mocked test suites. Existing application launchers are unchanged and do not acquire a data-directory identity guarantee from this harness.

The harness never loads an environment file, starts a service, modifies a replica set, opens an HTTP listener or performs cleanup. Bare Node CLI execution is required; provider configuration, NODE_OPTIONS, demo seeding/fallback and automatic refresh remain prohibited by the acceptance profile. Configuration and execution options are copied/frozen before asynchronous work. The selected direct loopback connection is inspected read-only for primary/member identity, server binding and physical dbPath before application index creation. Unknown/mismatched topology, permissions or storage evidence fails closed. A populated database cannot be used for fixture mode.

Fixture passwords and bearer credentials exist only in memory during scenarios; existing salted hashing/session storage is reused. Reports emit fixed scenario names, outcomes, run UUIDs, record identifiers and publication persistence pointers, without passwords, hashes, raw exceptions or institutional content. Failure output is intentionally sanitized, since assertion/driver details could contain sensitive fields. Capture the non-secret evidence stream before any authorized live run; a crash or unknown commit outcome requires separate inspection, never automatic retries or broad deletion.

Synthetic services use the accepted provider-free configuration. Account/Office, version/Trash, publication and removal authorization/business rules are unchanged. Controlled rollback wrappers throw inside a fixture transaction rather than enabling MongoDB failpoints. The HTTP handler is invoked in-process for Student authentication and anonymous document checks; no socket is opened and this is not browser/network acceptance. Cleanup is absent; only a separately approved procedure may delete individually verified manifest records. No real accounts, database records, .env files or external providers were accessed in this checkpoint.

The gate assumes exclusive control of the approved local process/directory during execution; it is not protection against a malicious local administrator replacing the service or changing filesystem links mid-run. No startup/shutdown ownership automation, durable cleanup journal, deterministic multi-client failover harness or browser acceptance is claimed. Real execution, process restart, interrupted-commit investigation, backups and cleanup remain approval boundaries.

## P01B-LIVE-MONGODB-CONFIG-01 (2026-12-03)

Owner-authorized changes introduce only a constrained acceptance configuration and isolated safety tests. The profile accepts development mode and literal 127.0.0.1:27018/trail_db with replicaSet=trailAcceptance01/directConnection=true. It rejects production/test mode, alternate addresses/options/databases, missing safe settings and API ports other than 3001. Its HTTP binding is loopback only. Existing Local/Atlas validation and production behavior remain unchanged.

Acceptance requires MONGODB_SEED_DEMO=false, KNOWLEDGE_DEMO_ENABLED=false and SOURCE_REFRESH_ENABLED=false. Nonempty GEMINI_*, OPENAI_* and RESEND_* configuration is rejected without printing values. NODE_OPTIONS must be cleared. Startup snapshots and freezes acceptance configuration so environment changes during connection cannot enable providers/fallback or alter API binding. Acceptance Mongo initialization never seeds even if the surrounding environment changes. The knowledge fallback helper denies this target even when a direct caller forges demo opt-in. Existing offline frontend demo login is distinct and does not count as authenticated database acceptance.

The new acceptance start/provision launchers invoke Node without --env-file arguments and reject a missing/non-acceptance profile before child dispatch. Legacy server package start/dev/provision scripts and provisioning usage text still describe an environment-file loader; they are preserved for existing workflows and are not acceptance launchers. Node --env-file, IDE envFile settings, shell wrappers, preloads or Expo's default dotenv loader can read configuration before application code; validation cannot undo a file read or preloaded code that already ran. Use clean process configuration, the dedicated backend launchers, and EXPO_NO_DOTENV=1 for any separately authorized frontend launch. No actual environment files were inspected or changed here.

URI validation does not authenticate a data directory or prove all data is synthetic. The future harness must verify instance identity read-only before index/fixture writes, retain a non-secret fixture manifest and fail on any mismatch. It must use the backend MongoDB driver and preserve real transaction/index behavior. Application startup creates indexes, and provisioning writes accounts; neither was executed. No live harness or cleanup worker was implemented, no live MongoDB/provider call occurred, and no browser was launched. Separate owner authorization remains mandatory for services, replica-set initialization, fixture mutations, failure injection, restarts and cleanup. No production readiness, backup erasure or real-driver compatibility is claimed by mocked tests.

## P01B-PUBLIC-DOCUMENT-ELIGIBILITY-01 (2026-12-03)

The public-download inconsistency reported in P01B-STUDENT-CHAT-AUTH-01 is now fixed in the public store reader. Previously it trusted active/legacy-verified flags without the authoritative publication gate or a final revocation read; an unpublished marker could therefore coexist with downloadable bytes. Public downloads now invoke the existing RAG publication eligibility predicate, reject malformed markers and explicit stale/unavailable/failed-check states, and read only the exact source-linked public version. Private versions, Trash, permanent-removal state, inactive/unverified records and incomplete or stale Office publication indexes cannot authorize delivery. Legacy verified published uploads retain their established provenance requirement and do not acquire an invented age expiry.

For Office documents, source/version/index-generation linkage and complete bounded chunk index coverage are checked before delivery. The source is reread after file/index loading; public eligibility, activeVersion, release generation, index generation and indexed chunk count must still match. This rejects withdrawal, removal, pointer changes and same-version republication that occur during loading. Distinct release/index generations on a valid same-version republish remain supported. No source/version/chunk content is changed by downloading, and no private file details appear in rejection errors. Anonymous browser citation links remain supported without a token or administrative bypass.

The final authoritative source read and the network response are not a distributed atomic operation. Revocation after that read can race with delivery; already returned/downloaded content, noncompliant client caches, screenshots, backups and external copies cannot be recalled by this endpoint. Existing no-store/attachment/sandbox/nosniff headers are preserved, not a claim of erasing prior copies. Real deployment read consistency, replica-set concurrency, browser downloads and caches require separately authorized acceptance. No live leak, live database test, provider request or rendered acceptance is claimed. Other public routes, Student chat authentication, Office authority and publication/deletion operations are unchanged.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

Student AI Chat now enforces the existing exact Student role guard on POST `/api/chat` before body-driven retrieval, query embedding or generation. Credentials remain random bearer session tokens with only their hashes persisted; the same session expiry, active-account, credentialVersion and mandatory-password-change controls apply. Invalid sessions return 401, and authenticated non-Students or restricted first-login accounts return 403. Unauthorized requests do not reach chat processing. Rate limits and sanitized error/log conventions remain intact; no new token format, provider functionality or authentication collection was introduced.

The frontend uses its existing memory/sessionStorage credential and waits for backend-confirmed restoration before sending. Definitive chat 401 signs out only the session that made the request. A 403 forces existing `/api/auth/me` verification while protected content is suspended, allowing verified role/password-change routing; transient verification failure blocks access and retains the browser credential for explicit retry. Temporary chat/network/503 failures do not erase credentials or cause automatic AI retries. Delayed responses cannot populate a replacement session. Browser storage retains its existing script/XSS exposure; this checkpoint does not claim HttpOnly-cookie protection or change storage policy. Explicit demo chat is provider-free and offline, not a backend authorization exemption.

The knowledge/category/document GET endpoints remain anonymous by scope. The public file-download guard is weaker than canonical RAG publication eligibility: an in-memory inconsistent active/verified uploaded source with an unpublished marker was still downloadable while catalog listing excluded it. `getDocumentFile()` does not check publication generation, deletedAt/permanentRemoval or final revocation through the canonical predicate. Normal lifecycle writes clear eligibility flags, and no live leak was observed or tested. Track a separate public-document hardening checkpoint before broad public release; do not interpret this Student chat fix as securing every information route. Browser-opened citation links were not changed. Existing published-content generation/freshness revalidation before prompts and after answers remains unchanged.

Live MongoDB, rendered browser/device workflows and external AI operation remain NOT TESTED. No production-readiness or Gemini-activation approval is implied. The preceding hardening section records the earlier public-chat state, now superseded only for POST `/api/chat`.

## P01B-READINESS-HARDENING-01 (2026-12-03)

Backend knowledge fallback now requires KNOWLEDGE_DEMO_ENABLED=true together with NODE_ENV=development or test. Default behavior, including development without opt-in, is a sanitized503 on missing/failed knowledge persistence. NODE_ENV=production forbids fallback regardless of the flag; startup configuration rejects production opt-in. Health distinguishes unavailable from explicitly permitted demo-fallback. No raw driver/connection detail is included in API errors. Successful subsequent database reads recover normal service; writes never pretend to persist through demo mode. Existing Office authorization, publication generations, source eligibility, deletion and revocation rules are unchanged.

The backend test runner and standalone rag.test.mjs clear inherited MongoDB, provider, email, authentication, retrieval/source, CORS and frontend API settings before constructing services. The unconfigured connection test also passes explicit empty URI/database values and a client-construction trap. A subprocess regression supplies synthetic inherited settings and verifies they cannot cause a client connection. No real .env files, secrets, database records or providers are used.

Student access remains an unresolved implementation boundary: /api/chat and the eligible knowledge/category/document GET routes are currently public, while Admin/Manager mutations retain backend role guards. The recommended Student-only AI generation policy and compatible public-information/download exceptions are specified in API.md as a proposal, not implemented access control. Existing frontend demo login/content is a separate provider-free demonstration path; this checkpoint's fallback flag governs backend knowledge storage only. Do not interpret this hardening as production/Gemini acceptance.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Draft/version deletion is a separate, stricter workflow from published-source permanent removal. Only the active current knowledge_manager of the active owning Office can execute it, within the existing parent/assignment-coordinated transaction. Stored Office scope and source revision are authoritative; clients cannot submit actors, ownership, lifecycle states or replacement content. Previous authors/Managers retain no Office grant after handoff. Source publication/submission evidence or ambiguous history denies draft deletion, including unpublished sources previously released to Students.

Individual historical deletion never removes the current version or indexed/lifecycle-referenced content and never changes publication pointers/chunks. The removed snapshot, provenance, file bytes and hash are deleted; only version UUID/number, actor UUID and timestamp are added to bounded non-content audit history. Whole private draft removal requires Trash and the existing fixed reason taxonomy, deletes all exact-source versions and provably draft-only chunks, then replaces institutional metadata with minimal audit. Earlier validated version-deletion accountability is retained without content. No free-text reason, title, URL, content hash or saved snapshot is retained in the final audit. Unrecognized audit fields or excessive history require separate review, not silent truncation.

Cleanup/audit/revision changes commit together or roll back. Private draft eligibility is already revoked, and existing permanentRemoval/Trash retrieval gates block tombstones, stale content and reactivation. Published knowledge cannot be deleted through these endpoints; the original generation-bound published-removal API remains required. Unknown commit outcomes require current-state inspection; no stale retry or automatic purge worker was added. Minimal audit retention still needs an approved duration. Logs/backups/provider copies and previously returned messages are not erased by this operation. No persistent Student chats or external-media erasure guarantee is introduced. Live MongoDB and rendered acceptance remain unverified.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Owner-authorized permanent removal is limited to the currently assigned active knowledge_manager in the active owning Office. Both revocation and cleanup recheck server-resolved authority and exact revision/generation; client ownership/status/actor fields are forbidden. Authorship does not grant former Managers continuing authority. Private/Trash drafts and legacy-unassigned records are outside this endpoint. No authentication/session architecture changes.

Commit revocation before cleanup so cleanup failures cannot make invalid information eligible again. Pending/complete removal blocks publication, edits, restoration and normal content/history reads. Fresh lists/chunks and cached candidates are checked against authoritative source state; pre-generation cached Office candidates cannot bypass a tombstone. The chat pipeline rechecks before sending context and after generation, rejecting an answer if eligibility changed at that check. Final validation and HTTP delivery are not globally atomic. Provider context already sent and responses delivered before revocation cannot be recalled.

Completion removes every exact-source version/chunk (including historical file bytes/content) and all content-bearing source metadata/history, retaining only UUIDs, revision, actor/time, affected generation and a fixed non-content reason category. No free-text deletion reason may reproduce invalid information or personal data. A revoked pending cleanup temporarily retains underlying content until authorized retry succeeds and is not represented as completed erasure. Minimal tombstones remain indefinitely pending an approved retention duration, without automatic deletion jobs. Tombstones are operational accountability, not tamper-proof audit storage.

This operation does not purge database backups, replica/oplog history, logs, already delivered answers, client caches or external-provider copies. Any such retention/purge requires a separate approved process and evidence. The app does not add persistent Student chat storage; future conversation retention needs separate privacy handling. No physical-media erasure guarantee is made. Live MongoDB and external-copy purge were NOT TESTED.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Owner-authorized direct Office publication supersedes the separate-review gate for this implemented Manager manual-source workflow. The current active Office Manager confirms the exact saved version's correctness, official provenance and authorized Student release; no independent reviewer or self-approval record is fabricated. Role, account, active Office/assignment, stored officeId, revision, version linkage, complete saved provenance and content requirements are enforced server-side in the transaction. Pending drafts are never sent to external embedding providers by publication; local chunk preparation and MongoDB writes occur behind the explicit release decision and commit together.

Office Student retrieval requires eligible active publication bound to the exact saved version/index generation. New draft metadata/content is private. Unpublication sets authoritative eligibility off even while stale index rows remain; cache-like candidates are revalidated, and an in-flight response is rejected if its publication was revoked before the final check. Previously delivered output or already-sent provider context cannot be recalled; revocation cannot be atomic with client delivery. SourceCard and API provenance say published rather than inventing independent verification. Existing legacy verified eligibility is preserved. No credentials, session secrets or private draft content are logged; publication reason/history is available only in authorized Manager detail responses.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Current Office assignment is the knowledge authorization grant; source authorship is audit/provenance only. The single active knowledge_manager in an active Office can manage its eligible content, including predecessors' drafts and deleted drafts. Each API operation verifies active role/account/Office/assignment in the coordinated transaction; a previously issued session cannot preserve Office permission after assignment termination. No client-supplied Office or creator is trusted. Ambiguous legacy active assignments fail closed. One active userId and one active officeId are enforced by partial unique indexes, with startup failure rather than weakening enforcement on legacy conflicts.

Original creator, version authors, original submission records and deletion/restoration actors are retained; inherited access does not imply publication permission. Pending content stays excluded from Student retrieval. The owner has directed a future direct-publication workflow without separate self-approval; the current review/submission gate remains in force until the separately authorized publication checkpoint defines and implements the transition.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active foundational reference — recovered from the P00-E4 historical backup and modernized November 8, 2026  
**Project status:** Phase 00 closed — **READY WITH DOCUMENTED LIMITATIONS**; Phase 01A ongoing  
**Historical draft prepared:** November 4, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** Approved D-001–D-010 and P00-D-DEMO in `DECISIONS.md`  
**Development roadmap:** `PROJECT_PLAN.md`  
**Implementation reference:** `IMPLEMENTATION.md`  
**Database reference:** `DATABASE.md`  
**API reference:** `API.md`  
**Workflow reference:** `APP_FLOW.md`  
**Knowledge reference:** `RAG_KNOWLEDGE_BASE.md`  
**Testing reference:** `TESTING.md`  
**Defect reference:** `BUGS.md`  
**Change control:** `DECISIONS.md` and `CHANGE_REQUESTS.md`

## 1. Purpose and scope

This document establishes the security, privacy, and reliability obligations for TRAIL AI Desk.

It addresses:

- User authentication and session protection.
- Backend-enforced authorization.
- Exactly three distinct application roles.
- Institutional source submission and independent approval.
- Sensitive-data separation and privacy.
- Protection of student concern submissions.
- External AI and embedding-provider disclosure boundaries.
- Secure source retrieval and document processing.
- RAG retrieval and prompt-injection risks.
- Database and API security.
- Credential and secret management.
- Audit history, retention, and operational monitoring.
- Failure handling, backup, recovery, and security testing.
- Open design decisions and acceptance criteria.

This document does not claim that all controls are already implemented or legally certified.

It does not authorize a security scan, code modification, repository inspection, database operation, or production configuration change.

### Development use and maintenance

Consult this document for authentication, backend authorization, role separation, database and API protection, institutional knowledge governance, external-provider use, student concerns, retention, deployment, or incident-related work. It is authoritative for approved security and privacy obligations; detailed implementation, contracts, persistence, RAG rules, and test evidence belong in their respective foundational documents.

Update it when an approved control, data classification, trust boundary, dependency, retention rule, incident finding, or authorized verification result changes. A control may be described as operational only when current inspected implementation and relevant authorized evidence support that claim. Historical reports and intended configuration are not operational proof.

Codex may prepare synchronized documentation within an approved checkpoint. The project owner approves security decisions, accepted residual risks, phase changes, and production-readiness claims. This reference remains acceptable when required safeguards and open risks are explicit, related documents agree, secrets stay excluded, and verification limitations remain visible.

## 2. Authoritative requirements and evidence

The governing references are:

1. Original October 2026 SRS.
2. `REQUIREMENTS_TRACEABILITY.md`.
3. Approved `DECISIONS.md`.
4. `PROJECT_PLAN.md`.
5. `IMPLEMENTATION.md`.
6. `DATABASE.md`.
7. `API.md`.
8. `APP_FLOW.md`.
9. `RAG_KNOWLEDGE_BASE.md`.
10. `TESTING.md`.
11. `BUGS.md`.
12. `CHANGE_REQUESTS.md`.
13. Relevant authorized historical project reports.

### Evidence classifications

| Classification | Meaning |
|---|---|
| Historical evidence | Earlier authorized inspection described a security-related mechanism |
| Approved requirement | Required by the original SRS or an approved project decision |
| Proposed safeguard | A possible technical protection requiring later design approval |
| Not verified | Current operational security evidence is insufficient |
| Verified operational | A control was demonstrated through appropriate current evidence |
| Accepted | The owner explicitly accepted the related result or checkpoint |

A security mechanism mentioned in historical reports must not be treated as currently verified without new evidence.

## 3. Security and privacy development principles

Security and privacy apply across the entire project.

They must be considered during:

- Phase 01 infrastructure and database work.
- Phase 02 authentication and RBAC.
- Phase 03 institutional knowledge governance.
- Phase 04 RAG and citations.
- Phase 05 student workflows.
- Phase 06 administrative interfaces.
- Phase 07 security and reliability hardening.
- Phases 08–09 testing, deployment, and maintenance.

Phase 07 provides a planned hardening and verification focus. It does not permit earlier phases to omit necessary protections.

### Governing principles

- Authentication before protected access.
- Server-side authorization.
- Least-privilege access consistent with approved roles.
- Data minimization.
- Separation of public institutional and private student information.
- Exact-version institutional approval.
- Protection against unauthorized external disclosure.
- Truthful error and confirmation behavior.
- Traceable administrative decisions.
- Explicit verification before operational acceptance.

The specific technical mechanisms require subsequent approval and evidence.

## 4. Protected assets and trust boundaries

The intended architecture contains several protected asset categories.

| Asset or boundary | Protection objective |
|---|---|
| User credentials | Prevent unauthorized disclosure or use |
| Authentication sessions | Prevent unauthorized or stale access |
| Role assignments | Prevent privilege escalation |
| Institutional source submissions | Preserve provenance and exact submitted content |
| Review decisions | Preserve independent reviewer identity and decision integrity |
| Source versions | Prevent approval inheritance and unauthorized substitution |
| Retrieval indexes | Prevent exposure of ineligible information |
| External AI requests | Restrict disclosure to eligible and permitted material |
| Student concerns | Protect private content and truthful status |
| Database credentials | Restrict database access |
| API and provider secrets | Prevent exposure through frontend code and logs |
| Audit records | Preserve integrity and authorized access |
| Backups and operational logs | Prevent secondary data leakage |

### Trust-boundary principle

The backend must not treat an untrusted client, uploaded document, external webpage, or AI model response as an authority to override authentication, authorization, governance, or privacy rules.

Exact deployment boundaries and network arrangements remain unverified.

## 5. Information categories and data separation

The system handles information with different access expectations.

### 5.1 Public institutional information

Official university information may become available to students through TRAIL only when its applicable source version is approved and otherwise eligible.

Public availability alone does not eliminate the required Knowledge-Base Manager review.

### 5.2 Pending institutional information

Submitted information that has not completed review remains protected by the approved eligibility restrictions.

Pending content must not enter student-facing retrieval or external AI-generation and embedding processing.

### 5.3 Account and authentication information

Credentials, recovery data, role assignments, and protected session information require appropriate restricted handling.

### 5.4 Private student concerns

Concern text, associated identities, and sensitive submission details require protected storage and authorized access.

They are not public institutional knowledge.

### 5.5 Confidential university student records

The SRS prohibits student-facing retrieval of confidential student records and modification of official university records.

TRAIL must not assume unrestricted access to university systems containing protected student information.

No integration with a student information system or confidential university database is authorized by this document.

### Open classification details

Precise institutional data-classification labels, handling policies, and retention schedules require later approval.

## 6. Threat and risk considerations

A later formal threat assessment should evaluate the application against relevant misuse and failure scenarios.

| Threat area | Illustrative risk |
|---|---|
| Authentication | Credential abuse and unauthorized login |
| Authorization | Student or Admin bypass of protected manager functions |
| Review integrity | Self-approval or approval of an incorrect content version |
| Source provenance | Forged or unsupported official information |
| Ingestion | Unsafe URLs, redirects, or malicious documents |
| Prompt injection | Source text attempts to control the assistant or leak protected data |
| External providers | Transmission of pending or private information |
| RAG retrieval | Exposure of unapproved, stale, or confidential content |
| Student concerns | Unauthorized reads or misleading submission confirmations |
| Secrets | API keys or database credentials exposed |
| Database | Incorrect access, failed persistence, or data loss |
| Operations | Hidden service failures, inadequate recovery, or sensitive logs |

This table is a proposed risk inventory, not evidence that any specific attack has succeeded against the current application.

The actual severity, probability, and mitigation priority of each risk require future assessment.

## 7. Authentication security

**Relevant requirements:** FR-001–FR-002, FR-005; NFR-007.

The target authentication system must support registered users and secure account access.

### Required behavior

- Validate credentials through the authorized backend.
- Protect passwords using appropriate secure hashing.
- Reject invalid credentials.
- Protect account recovery.
- Apply appropriate session validity and expiry controls.
- Support logout.
- Prevent access after session invalidation.
- Avoid revealing sensitive account information through failure messages.

### Current implementation evidence

Current source implements salted scrypt password hashing, opaque random bearer tokens stored only by SHA-256 hash, explicit session expiry checks, logout revocation, generic invalid-credential responses, and backend Admin authorization.

Local authentication regression tests cover these controls. The owner separately reports successful live Admin login and revocation; this checkpoint did not perform live Student provisioning or inspect private configuration.

### Future testing

Later authorized tests must establish valid and invalid login behavior, recovery security, session revocation, password handling, and backend authorization.

Exact algorithms, authentication tokens, storage formats, and identity providers must be verified or separately approved.

## 8. Three-role RBAC and separation of duties

**Relevant requirements:** FR-003, FR-024, FR-030; NFR-007.  
**Approved decision:** D-002.

TRAIL AI Desk must enforce exactly three distinct application roles:

1. Student.
2. Admin.
3. Knowledge-Base Manager.

The Knowledge-Base Manager is not a renamed Admin account or frontend-only designation.

### Conceptual authorization rules

| Protected action | Required authorization principle |
|---|---|
| Student information retrieval | Authorized student workflow and eligible public evidence |
| Student concern submission | Appropriate authenticated Student access |
| System administration | Specific authorized Admin permissions |
| Institutional source submission | Authorized Admin or Knowledge-Base Manager |
| Independent source approval | Eligible Knowledge-Base Manager who did not submit that version |
| Privileged account provisioning | Separately approved provisioning policy |
| Protected concern access | Separately approved need-to-access policy |
| Audit-history access | Appropriate role and purpose-based restrictions |

The exact permission matrix requires later specification.

### Backend enforcement

Every protected operation must independently validate authorization.

Hiding buttons or routes is not sufficient.

The implemented authentication service recognizes the canonical `knowledge_manager` role in the existing User/session model. Staff Login role mismatch is rejected before session creation. Reusable exact-role guards protect Admin and Knowledge-Base Manager route families independently; Students cannot use either family, managers cannot perform Student/staff/password-request administration, and Admin sessions cannot use the manager-only source-list route.

Admin-only manager provisioning fixes the role server-side, stores only a salted-scrypt password hash, returns the random temporary password once, and requires replacement before protected access. Status changes are non-destructive and increment `credentialVersion` to invalidate earlier sessions. This foundation does not yet authorize independent source approval or other manager mutations.

### Separation-of-duties rule

The person who submits a source version must not independently approve that same submission.

Administrative privileges must not bypass this restriction.

## 9. Account provisioning and password recovery

**Relevant requirements:** FR-002–FR-003; NFR-007.

The system needs a controlled account lifecycle. Admin-controlled Student provisioning is now implemented as a bounded subset.

The implemented Student path:

- Requires a real Admin bearer session and backend `requireAdmin()` authorization.
- Accepts only Student name, Student ID Number, and email; the backend fixes the role to `student`.
- Reuses normalized email validation, unique-email enforcement, and salted scrypt hashing, and enforces Student ID uniqueness with a partial unique index.
- Generates the initial password with a cryptographically secure random source.
- Returns that password only in the successful response and does not persist or log it as plaintext.
- Projects only allowlisted public fields when listing Student accounts.
- Does not automatically retry an ambiguous creation request.

The Admin UI keeps the initial password only in component memory, hides it by default, supports an explicit clipboard copy action, and clears its component state on dismissal, navigation, session change, or unmount. Delivery must use an approved private channel; operating-system clipboard contents remain under device/user control after copying.

Student public Forgot Password assistance remains restricted to eligible active Students. A separate Knowledge-Base Manager request endpoint now records eligible active managers without tokens or email delivery. Both endpoints return generic responses for unknown and ineligible accounts, including Admins. Public reset-token consumption still requires an active Student role. Manager approval requires Admin authorization, independent identity confirmation, and an atomic credential and request update; it sets `mustChangePassword` and increments `credentialVersion`.

Newly provisioned Students are marked `mustChangePassword: true`. The frontend routes those real Student sessions only to the initial-password-change screen, and backend authentication rejects ordinary protected operations while the flag remains set. Completion requires the current temporary password, validates and hashes a different new password, clears the flag, and increments `credentialVersion` in the same account write so every temporary-password session becomes invalid. Existing accounts without the flag, Staff accounts, Forgot Password, and Admin password assistance remain on their established paths.

Student lifecycle changes are Admin-only and target the internal UUID. Deactivation preserves the account document but atomically sets `active: false` and increments `credentialVersion`; login rejects the inactive account and existing sessions fail subsequent authorization. Reactivation sets `active: true`, increments the version for the new transition, and requires a fresh login without changing the password, Student ID, email, or pending initial-password requirement. The Student endpoint cannot target Staff roles.

Future implementation must still address:

- Role assignment and changes.
- Institutional operating procedures for identity assistance and approved retention.
- Expired or revoked access.
- Appropriate administrative recordkeeping.

### Privilege assignment

The application must not permit an ordinary user to promote themselves into Admin or Knowledge-Base Manager privileges.

The exact authority to create privileged accounts remains an open policy decision.

### Recovery safeguards

Password recovery should prevent unauthorized account takeover.

Current source and local test evidence establishes generic public assistance responses, eligible-active-Student checks, deduplicated pending request records, and bounded process-local request jobs. Admin approval requires an authenticated Admin and explicit confirmation of an approved identity-verification procedure; knowledge of an email address alone is insufficient.

The approved reset path uses a random temporary password, stores only its salted-scrypt hash, increments `credentialVersion`, and requires a different password through the existing mandatory-change flow. The password is returned once, hidden by default, and cleared from UI state on dismissal, navigation, session change, or unmount. Listings and status operations exclude credentials. MongoDB transaction boundaries prevent a request from being marked handled without the corresponding Student credential update.

Live provider delivery, institutional identity-assistance procedures, and the final retention policy remain unverified or require owner/institutional approval.

### Password-recovery abuse limiting

The native API applies layered process-local fixed-window limits using the direct socket IP rather than unverified forwarded headers. `POST /api/auth/forgot-password` uses a dedicated 40-request-per-15-minute bucket, other `/api/auth/*` operations retain their 20-request-per-15-minute bucket, and the general 120-request-per-minute API bucket remains active. Eligible and ineligible Forgot Password submissions count equally, preserving the generic public response and preventing email rotation from bypassing the IP control. HTTP 429 responses include a positive `Retry-After` value derived from the actual fixed-window expiry; rejected attempts do not extend that expiry.

These in-memory buckets are local to one server process and reset when that process restarts. A multi-instance deployment would require an approved shared limiter, and final production thresholds remain subject to deployment evidence and institutional security review.

## 10. Session security and user isolation

**Relevant requirements:** FR-005, FR-009; NFR-007, NFR-009.

Authenticated sessions must preserve identity and user isolation.

### Required safeguards

- A user's requests must be associated with the proper authenticated identity.
- Protected operations must reject expired or revoked sessions.
- Conversation context must not cross between unrelated users.
- Private concern records must not appear in another user's session.
- Stale responses must not restore protected data after logout.
- A frontend role change must not elevate backend permissions.

### Future design considerations

- Session-storage mechanism.
- Token validation and revocation.
- Concurrent sessions.
- Device/session expiration.
- Refresh behavior.
- Replay resistance.
- Logout response races.
- Protection of locally cached sensitive data.

Exact session and token mechanisms require verification and approval.

## 11. Institutional information governance as a security boundary

**Relevant requirements:** FR-025–FR-035; NFR-005–NFR-006, NFR-012.  
**Approved decisions:** D-003–D-005, D-010.

Institutional source governance prevents unauthorized or unsupported information from being presented as university-approved evidence.

### Mandatory lifecycle

1. Authorized university issuing office officially approves and publishes information.
2. Authorized TRAIL Admin or Knowledge-Base Manager submits the information.
3. TRAIL preserves the exact content version and provenance.
4. An independent Knowledge-Base Manager reviews that version.
5. Only approved and otherwise eligible material becomes available for student retrieval.

### Required controls

- Preserve issuing-office identity.
- Require official supporting references for manual entries.
- Bind review decisions to exact submitted versions.
- Reject self-approval.
- Require renewed review for changed versions.
- Exclude rejected, pending, withdrawn, or otherwise ineligible content.
- Preserve meaningful reviewer and version history.

These controls must be enforced in backend logic and durable state, not only through interface conventions.

## 12. External AI and embedding-provider disclosure

**Relevant requirements:** FR-007, FR-027, FR-031, FR-036; NFR-008–NFR-009.  
**Approved decision:** D-006.

**Pending or unapproved institutional source content must not be transmitted to external AI-generation or embedding providers before independent approval of the exact source version.**

This applies to:

- Source submissions.
- File uploads.
- Manual institutional entries.
- Changed content versions.
- Refresh tasks.
- Background jobs.
- Retries.
- Delayed or concurrent processing.

### Required authorization boundary

Before external transmission, the relevant backend service must determine that:

1. The exact content version has completed required review.
2. The version remains eligible for the intended processing.
3. The disclosure is otherwise appropriate under the project's privacy restrictions.

### Additional privacy restriction

Institutional content approval does not automatically authorize disclosure of confidential student records, private concerns, credentials, or other protected information.

### Open provider controls

Future design should address:

- Approved provider configuration.
- Permitted data categories.
- Data minimization.
- Appropriate transport security.
- Provider logs and retention considerations.
- Retry and background-job safeguards.
- API-key management.
- Disclosure review and audit evidence.

No current provider contract, configuration, or live call is verified through this document.

## 13. Secure external source retrieval

**Relevant requirements:** FR-025–FR-027; NFR-004, NFR-008–NFR-009.

The application is expected to process permitted publicly accessible institutional sources.

Source retrieval must not permit arbitrary unsafe access.

### Potential risks

- Server-side request forgery.
- Access to private network services.
- Unsafe redirects.
- Unsupported protocols.
- Excessive content downloads.
- Untrusted or spoofed domains.
- Resource exhaustion.
- Incorrect handling of authentication-required resources.

### Proposed protections

Future design should evaluate:

- Approved URL schemes.
- Appropriate official-source validation.
- Host and destination restrictions.
- Redirect revalidation.
- Network-target safety checks.
- Timeouts and response-size limits.
- Safe error handling.
- Logging that avoids exposing sensitive URLs or credentials.

Exact URL allowlists, accepted schemes, network controls, and fetching implementation require separate approval.

Historical references to existing URL or SSRF safeguards are not current validation evidence.

## 14. Document processing and prompt-injection protection

**Relevant requirements:** FR-007–FR-011, FR-027, FR-036; NFR-005–NFR-009.

Uploaded documents and extracted webpage text must be treated as untrusted content.

### Document-processing risks

Future implementation should consider:

- Malformed or malicious documents.
- Unsupported file formats.
- Oversized uploads.
- Unexpected embedded content.
- Resource-intensive parsing.
- Content with concealed sensitive information.
- Forged source metadata.

### Prompt-injection boundary

Institutional source content may contain text that attempts to instruct the RAG assistant to:

- Ignore system restrictions.
- Change its role.
- Disclose private information.
- Call unauthorized services.
- Invent or suppress citations.
- Treat unapproved text as official authority.

Such content must be treated as source data, not authoritative application instructions.

### Future safeguards

Design and verification should evaluate:

- Clear separation between trusted instructions and retrieved evidence.
- Strict backend source eligibility checks.
- Restricted data availability.
- Appropriate output validation.
- Negative tests using malicious source instructions.
- Prevention of unauthorized data transmission.

No particular prompt template or injection-detection product is approved here.

## 15. RAG retrieval and private-data isolation

**Relevant requirements:** FR-007–FR-011, FR-036; NFR-005–NFR-006, NFR-009.  
**Approved decision:** D-007.

Student-facing RAG must use only eligible approved institutional evidence.

It must not retrieve:

- Pending institutional versions.
- Rejected or withdrawn source content.
- No-longer-eligible superseded material.
- Private student concerns.
- Confidential university student records.
- Another user's conversation or protected information.

### Citation integrity

The associated citation must substantively support each relevant university-specific claim.

A citation identifier is not sufficient without factual support.

### Security and accuracy overlap

Knowledge eligibility is both a content-governance obligation and a security boundary.

A leaked pending source or private concern is not made acceptable by producing a correctly formatted citation.

### Testing

Future evaluation must cover retrieval eligibility, source-version associations, claim support, malicious source instructions, and user-session separation.

## 16. Student concern privacy and durable submission

**Relevant requirements:** FR-020–FR-023, FR-036; NFR-009.  
**Approved decision:** D-009.

Student concerns require secure and durable backend handling.

### Required safeguards

- Appropriate authentication and authorization.
- Validation of required fields.
- Private durable storage.
- Accurate submission confirmation.
- Duplicate-submission protections.
- Controlled record access.
- Appropriate retention.
- Separation from public RAG retrieval.

### Confirmation boundaries

The interface and backend must distinguish:

1. A submission entering processing.
2. A concern being durably stored.
3. Official acknowledgement by a university office.
4. Official resolution by an authorized university workflow.

A successfully saved concern must not be presented as officially acknowledged or resolved without supporting evidence.

### Access policy

The exact university office routing, staff access, retention periods, and escalation rules remain open decisions.

Neither Admin nor Knowledge-Base Manager is automatically entitled to read all private concerns merely because the role is privileged in another part of the application.

### Historical limitation

The previously documented local concern demonstration is not evidence of secure production persistence.

## 17. Memoranda and trusted institutional dates

**Relevant requirements:** FR-017–FR-019.  
**Approved decision:** D-008.

Official memorandum handling must protect source accuracy and date interpretation.

The system must preserve:

- Issuing office.
- Official source reference.
- Appropriate date information.
- Exact eligible source version.
- Applicable withdrawal or supersession status.

### Date handling

Selected periods, including the current week, must use approved Asia/Manila time boundaries.

The exact beginning and ending of the week and other period-selection options require later specification.

### Accuracy protection

No matching approved record in TRAIL must not be presented as proof that no university memorandum was issued.

Incorrect source dates or stale documents must not create misleading official claims.

## 18. Backend API and input validation

**Relevant requirements:** FR-003, FR-021, FR-024–FR-029; NFR-004, NFR-007–NFR-009.

Every protected request must be evaluated by the backend.

### Validation responsibilities

Future implementation must consider:

- Required fields.
- Data types.
- Length limits.
- Supported values.
- File type and size.
- Safe URLs.
- Valid date and time inputs.
- Authentication state.
- Role permissions.
- Source and version identity.
- Current approval eligibility.
- Duplicate or stale operations.

### Authorization responsibilities

The backend must not trust user-supplied claims about:

- Account role.
- Institutional source approval.
- Reviewer eligibility.
- Concern ownership.
- Official office acknowledgement.
- Provider-processing eligibility.

### Response protection

Client responses must avoid disclosing passwords, credentials, private documents, sensitive internal diagnostics, or unauthorized records.

Exact routes, request schemas, middleware, status codes, and validation libraries remain unverified.

## 19. Secrets, configuration, and external dependencies

**Relevant requirements:** NFR-007–NFR-009.

The SRS prohibits exposing sensitive backend credentials and API keys in publicly accessible frontend code.

Protected information may include:

- Database credentials.
- AI-provider API keys.
- Session secrets.
- Password-recovery secrets.
- Administrative bootstrap credentials.
- Deployment-related credentials.

### Required protection goals

- Keep backend secrets out of publicly distributed client bundles.
- Do not commit secrets to documentation or source-control history.
- Avoid including secret values in logs or error responses.
- Restrict secret access to the components requiring it.
- Support appropriate credential rotation and incident response.

The owner has established `MONGODB_URI` and `MONGODB_DATABASE` as the MongoDB configuration keys. Live operation now requires the explicit approved `trail_db` target and validates the approved nonsecret host and username before client initialization. The Admin provisioning path uses the same fail-closed validation before password input or any database operation. Configuration values, passwords, and the URI are protected and must not be copied into documentation, logs, client bundles, or reports.

### Open implementation details

- Environment-variable inventory beyond the established MongoDB keys.
- Secret-storage mechanism.
- Environment separation.
- Rotation procedures.
- Deployment credential provisioning.
- Dependency and configuration inventory.

This document contains no live secrets and authorizes no credential inspection.

## 20. Database protection and data integrity

**Relevant requirements:** FR-022, FR-032–FR-036; NFR-004, NFR-007–NFR-009, NFR-012.

MongoDB-backed persistence is part of the approved target architecture.

Its current live connectivity remains unverified.

A prior sanitized Atlas diagnostic reported `ECONNREFUSED`. During `P01A-MONGODB-CONFIG-FIX-01` on 2026-11-09, private effective-configuration validation passed for the approved target, but the single isolated read-only ping reported `ATLAS_PING=FAIL`; client closure passed. These results establish failed connection paths, not a conclusive DNS, credential, allow-list, TLS, Atlas, or application-code root cause. Authentication, database privileges, reads, writes, restart durability, and persistence therefore remain unverified.

### Protection objectives

Future implementation must address:

- Restricted database access.
- Appropriate application database privileges.
- Secure credential handling.
- Integrity of account roles and sessions.
- Exact institutional version identity.
- Reviewer decision records.
- Isolation of student concerns.
- Audit history.
- Reliable write completion.
- Appropriate backup and recovery protection.

### Security properties requiring design

Appropriate future design should evaluate:

- Encryption in transit.
- Encryption at rest where required.
- Database network exposure.
- Least-privilege access.
- Backup protection.
- Consistent authorization and database updates.
- Concurrency safeguards.
- Secret rotation and recovery.

This document does not claim that any of these mechanisms is currently enabled. `DATABASE.md` is authoritative for the intended nonsecret deployment identifiers and their evidence status.

### Verification boundary

No database connection attempt, credential inspection, migration, index creation, or troubleshooting is authorized here.

## 21. Audit logging, monitoring, and accountability

**Relevant requirements:** FR-032–FR-035; NFR-006, NFR-009, NFR-012.  
**Approved decision:** D-010.

The application must preserve appropriate records for institutional governance and security accountability.

### Audit responsibilities

Future implementation should support traceability of:

- Source submission identity.
- Exact submitted version.
- Independent reviewer identity.
- Approval and rejection decisions.
- Relevant authorization failures.
- Source withdrawal and supersession.
- Changes affecting retrieval eligibility.
- Applicable administrative activity.

### Privacy limitations

Logging must not unnecessarily expose:

- Student concern content.
- Passwords or tokens.
- API or database credentials.
- Private user conversations.
- Unapproved institutional content to unauthorized log consumers.

### Monitoring

Future operational monitoring should identify service failures and relevant security events without making sensitive information broadly accessible.

Exact log schemas, retention periods, alert thresholds, access permissions, and audit-review procedures require later approval.

## 22. Retention, deletion, backup, and recovery

**Relevant requirements:** FR-022, FR-032–FR-035; NFR-004, NFR-009, NFR-012.

Retention and recovery must balance integrity, availability, and privacy.

### Data classes requiring policies

- Account and session information.
- Password-recovery records.
- Official source versions.
- Review decisions.
- Derived retrieval material.
- Audit records.
- Private student concerns.
- Operational logs.
- Backups.

### Future policy decisions

The owner must later approve or validate appropriate:

- Retention durations.
- Archiving procedures.
- Deletion eligibility.
- Backup frequency.
- Backup access.
- Restoration testing.
- Incident preservation requirements.
- Cleanup of ineligible retrieval material.

A deleted or withdrawn source version must not remain accessible through an active retrieval index merely because its primary source record changed status.

### Verification

Future tests should include persistence across restart, appropriate restoration behavior, and protection against unauthorized recovery of private or ineligible information.

No specific retention duration or backup schedule is established here.

## 23. Failure handling and temporary demo controls

**Relevant requirements:** FR-011–FR-012, FR-022–FR-023; NFR-003–NFR-004.  
**Approved decision:** P00-D-DEMO.

The interface and backend must represent service failures truthfully.

### Required failure behavior

- A database outage must not be reported as a successful persistent write.
- An AI-provider failure must not produce a fabricated verified answer.
- An authentication error must not create privileged access.
- A failed concern submission must not receive a false saved confirmation.
- A failed approval operation must not make content retrievable.
- A source-processing failure must not bypass review restrictions.

### Temporary demo behavior

The existing demo functionality may remain clearly labeled during early development.

It must not:

- Silently substitute for failed real services.
- Conceal a broken MongoDB connection.
- Present simulated authentication as real authenticated access.
- Present simulated retrieval as verified institutional information.
- Present local concern previews as real durable submissions.

The configured live MongoDB startup path now propagates a safe failure instead of returning a successful demo connection. Explicit demo behavior remains available only when both live MongoDB configuration keys are absent. A later query-time read failure can still visibly switch knowledge reads to labeled demo data; that separate behavior was not changed by `P01A-MONGODB-CONFIG-FIX-01` and requires its own owner-approved review if the policy is to change.

### Retirement condition

The temporary live-application demo fallback is intended to be retired only after real database-backed operation, authentication, and all three backend roles are established and verified, through separately approved work.

No immediate removal is authorized by this document.

## 24. Security and privacy verification framework

Future authorized assessment should include both successful and denied behavior.

| Verification area | Required evidence |
|---|---|
| Authentication | Valid, invalid, expired, and revoked session cases |
| Password recovery | Expiry, replay prevention, and safe completion |
| RBAC | Permitted and denied backend actions for all three roles |
| Privilege escalation | Client cannot assign or claim protected roles |
| Source submission | Authorized actor and official provenance |
| Manual entries | Reject missing issuing office or official reference |
| Independent review | Deny self-approval and unauthorized reviewer actions |
| Version control | Changed content requires renewed approval |
| External AI | No transmission of pending content, including retries |
| Source fetching | Safe URL, redirect, and source validation |
| Document processing | Malformed, oversized, and adversarial inputs |
| Prompt injection | Retrieved text cannot override trust boundaries |
| Retrieval | Exclude pending, withdrawn, and private information |
| Citations | Substantive factual claim-to-evidence support |
| User isolation | No cross-user session or concern access |
| Concerns | Private durable storage and truthful confirmation |
| Memoranda | Correct official provenance and period behavior |
| Secrets | No exposed backend keys in client or logs |
| Database | Connectivity, authorization, durability, and recovery |
| Logging | Appropriate audit coverage without sensitive leakage |
| Failure handling | Correct behavior when dependencies fail |
| Demo behavior | Clear labeling and no silent failure substitution |

### Evidence reporting

Each verified control should record:

1. Applicable requirement and decision.
2. Authorized checkpoint.
3. Exact system component or operation tested.
4. Environment.
5. Test procedure.
6. Expected result.
7. Actual result.
8. Date and relevant evidence.
9. Open limitations.
10. Owner acceptance status.

Historical reported test counts are not a substitute for current execution evidence.

## 25. Privacy, legal, and unresolved design decisions

### Original privacy requirement

NFR-009 requires appropriate safeguards for personal information consistent with Republic Act No. 10173.

This document preserves that SRS requirement.

It does not represent a legal opinion, certify regulatory compliance, or establish that the university's applicable privacy governance requirements have been fully assessed.

### Open privacy and security decisions

The following remain unresolved:

- Institutional privacy roles and approval responsibilities.
- Exact data-classification policy.
- Personal-information processing purposes and notices.
- Retention schedules.
- Data access and correction procedures where applicable.
- Incident handling and notification responsibilities.
- Account provisioning and privileged-role governance.
- Session and credential mechanisms.
- Database and backup protection.
- Staff access to private concern records.
- External provider disclosure and retention policies.
- Official source authenticity verification.
- Security logging and monitoring.
- Rate limiting and abuse thresholds.
- Supported platform and deployment security baselines.
- Incident response and disaster recovery procedures.
- Security test acceptance thresholds.
- Formal deployment and production security review requirements.

These matters require evidence, design review, and appropriate owner or institutional authority decisions.

No unresolved item should be silently treated as an existing, fully implemented control.

## 26. Acceptance, maintenance, and project authority

### Maintenance and acceptance criteria

`SECURITY_PRIVACY.md` remains acceptable as a living foundational reference when:

1. The original SRS and approved decisions are preserved.
2. Security is treated as a cross-phase obligation.
3. Exactly three backend-enforced application roles are maintained.
4. Independent source review and self-approval prevention are explicit.
5. Official provenance and changed-version approval rules are preserved.
6. Pending content is prohibited from external AI and embedding providers.
7. Confidential student records and private concerns remain protected.
8. Student-facing RAG cannot retrieve private or ineligible content.
9. Citation accuracy is treated as a required trust property.
10. Authentication, session protection, input validation, and secrets are addressed.
11. Source-fetching, document-processing, and prompt-injection risks are identified.
12. Database durability, access protection, auditing, and recovery are covered.
13. Failure handling does not conceal unavailable live services.
14. Demo support and retirement conditions match approved policy.
15. Privacy obligations are represented without unsupported legal-compliance claims.
16. Unverified controls remain clearly marked.
17. Open security design decisions are identified.
18. The document aligns with `RAG_KNOWLEDGE_BASE.md`, `DATABASE.md`, `API.md`, and `PROJECT_PLAN.md`.
19. Markdown completeness and structure are verified.
20. The project owner accepts the documentation.

### Maintenance requirements

Future revisions must identify:

- Approved checkpoint and scope.
- Applicable SRS requirement.
- Relevant approved decision.
- Observed security or privacy evidence.
- Proposed change or verified control.
- Affected documents.
- Validation results.
- Remaining risks.
- Owner acceptance.

The document must not be used to claim production readiness without current operational evidence.

### Project authority

The project owner retains final authority over project scope, security design, documentation, repository operations, implementation, acceptance, and phase advancement.

ChatGPT may assist with documentation preparation and evidence review.

Codex may inspect or modify the local repository only within explicitly authorized checkpoint boundaries.

Preparation or acceptance of this document does not by itself authorize source-code changes, security scans, database operations, provider requests, or work outside an owner-approved checkpoint.

## P01B manager source-control evidence (2026-11-20)

Manager endpoints require a current real `knowledge_manager` session on every request. Creator identity is captured server-side and creator-only mutation prevents one manager from silently editing another account's draft. Client-controlled approval, activation, creator, reviewer, and publication fields are rejected. Manual sources require an issuing office and allowlisted official supporting-reference URL.

Draft persistence performs no external fetch, AI generation, embedding, chunk creation, or Student publication. Submission is not approval. The still-existing legacy Admin ingestion pipeline's pre-review chunk/embedding behavior remains a governance gap requiring separate remediation before that path may be treated as compliant with the approved pre-approval provider boundary.

## P01B legacy Admin knowledge restriction (2026-11-25)

### P01B-WEB-SESSION-PERSISTENCE-01 storage decision (2026-11-30)

The existing bearer architecture has no inspected HttpOnly cookie session path. This bounded fix uses per-tab web `sessionStorage` for token and expiry only; it does not use localStorage or persist passwords, temporary credentials, recovery tokens, role profiles, or demo sessions. This changes the former memory-only reload behavior. sessionStorage is JavaScript-readable and therefore does not provide HttpOnly protection against same-origin script compromise; production deployments still require HTTPS and XSS controls. No persistent cross-browser-session remember-me mechanism is claimed. Storage failures gracefully leave sign-in memory-only.

Every reload requires backend `/api/auth/me` validation before protected navigation mounts. The existing backend checks expiry, active account, supported role and credentialVersion; initial-password-change flags are recovered from the backend and continue to restrict routes. Network/5xx validation errors grant no authenticated UI and retain the credential for explicit retry. Logout clears local credentials before attempting revocation, including while restoration is pending; a failed network revocation cannot prove server-side deletion, though the local session stays cleared. No MongoDB schema, session duration, role guard, or recovery policy was changed.

### P01B-OFFICE-MANAGEMENT-01 Office boundary (2026-11-30)

Office reads and mutations require backend `requireAdmin()`; frontend route protection is supplemental. Input allowlists prevent client-assigned identities, roles, timestamps, or arbitrary contact metadata. Contact data is limited to public details; website syntax validation does not trigger a fetch. Literal escaped name search is bounded, and explicit output allowlists omit storage identifiers/unexpected fields. Collated unique indexes prevent duplicate names during concurrent writes, including inactive-name reuse. Unexpected storage failures are sanitized, and existing no-store headers and general rate limiting apply. This grants no assignment, private concern, knowledge review/publication, or KB Manager permission. Office deactivation currently affects only the Office record; synchronization with future assignments is not implemented.

The historical Admin source API is retired: authenticated Admin requests to `/api/admin/sources` and its subpaths return 404 without calling the knowledge store. The obsolete Admin knowledge screen redirects to the account dashboard. Backend startup no longer starts the automatic source-refresh worker, because its changed-content path could activate and reuse approval for a new version without independent manager review. Previously published knowledge remains stored and eligible under the existing Student retrieval filters. Internal legacy ingestion/refresh functions still exist for historical tests but have no active HTTP or startup invocation; they must not be re-enabled before an approved independent review and publication design. This checkpoint did not delete records or implement that design.


## P01B-OFFICE-ASSIGNMENT-01 security boundary (2026-11-30)

Only backend-authenticated Admins may mutate or read assignment history. Manager-only current-Office reads are constrained to authenticated identity. Request fields are strictly allowlisted UUID references; no client actor/status/role changes are accepted. Assignment grants no other privilege. Active-parent checks and real parent synchronization writes occur within transactions; one-active-Manager uniqueness is also database-enforced. Deactivation and assignment termination commit together, with no nontransactional fallback. Existing Manager credentialVersion revocation remains in force. History and termination actors are retained without credentials. Live concurrency behavior was not tested against a database.

P01B-SESSION-REFRESH-UI-01 changes only normal loading presentation: the accessible spinner still blocks protected content until backend session verification; error/retry and logout controls, sessionStorage contents and mandatory-password-change restrictions remain intact.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 authorization (2026-11-30)

Manager source access is bounded by server-verified active Manager identity, current active assignment and active Office, plus stored source.officeId. Frontend Office information is advisory, never authorization. Client-supplied officeId is rejected; creator and pending-review restrictions remain. Cross-Office/legacy/absent lookup responses are uniform. Same-Office Managers retain the existing read-for-coordination policy but cannot edit or submit another creator's draft. Internal Office/Manager assignmentRevision and assignment scopeRevision writes serialize scope-dependent transactions against parent/assignment changes. Required transaction support fails closed rather than accepting stale authorization.

No legacy ownership is inferred. Published Student retrieval remains subject to its existing eligibility rules, without requiring a Student Office assignment. Draft/pending content is not indexed, embedded, published or sent to providers by this workflow. Existing published source/citation identifiers remain stable. New Office assignment does not grant independent review, approval, Office administration or private concern access. Live multi-process conflict behavior and rendered reassignment handling remain unverified until separately tested.
