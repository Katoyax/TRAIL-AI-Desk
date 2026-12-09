# TRAIL AI Desk — Backend API and Interface Contracts

## Implemented private concerns endpoints (2026-12-09)

All endpoints use existing real authenticated role/password-change guards, no-store responses and existing CORS/body/rate controls. Admin/demo/wrong-role callers cannot read concerns. Student identity and KBM Office authority come from backend state, not request fields.

| Endpoint | Role and behavior |
|---|---|
| GET /api/concerns/offices | Student: up to 100 active Offices with exactly one eligible active assigned KBM; returns Office id/name only |
| GET /api/concerns?status=&cursor= | Student: own metadata only; 20-item stable creation pages |
| POST /api/concerns | Student: save officeId, subject (5-140), category (Enrollment/Documents/Campus/Other), details (10-2000), submissionKey UUID |
| GET /api/concerns/:id | Student: own private details/history |
| POST /api/concerns/:id/replies | Student: body (1-2000), requestId UUID, expectedRevision; no status/ownership fields |
| GET /api/knowledge-manager/concerns?status=&cursor= | KBM: current active assigned Office inbox and safe Office context |
| GET /api/knowledge-manager/concerns/:id | KBM: current Office thread only |
| POST /api/knowledge-manager/concerns/:id/updates | KBM: body, requestId UUID, expectedRevision, optional status=in_progress/closed |

Unknown fields, malformed references/cursors/status, unsupported categories and text controls are rejected. POST save returns 201 for a new record or 200 for an owned duplicate with a truthful receipt: Saved by TRAIL, not official university receipt. Same retry key/different payload returns 409. Exact matching open concerns deduplicate; an account may create at most five new concerns per hour, enforced using persisted records in the account transaction, plus HTTP attempt limits. Reply/status updates are revision-checked and idempotent by actor/requestId. Old revisions or closed threads return 409; other owners/offices see 404; unavailable transactions/storage return 503.

Statuses are saved, in_progress, closed. KBM closure requires an explanation; closed threads cannot reopen/reply. History is bounded to 100 events, reserving the final event and byte budget for closure. Closed records expire after 90 days and become unavailable even before TTL cleanup. Student/KBM clients preserve retry references after uncertainty and do not auto-resubmit. Concern text is not sent to AI, indexed as knowledge, or delivered by email. These are inspected/local isolated contracts, not live acceptance; earlier conceptual concern sections are historical.

## Content destination filtering (2026-12-09)

GET /api/knowledge accepts optional contentType=knowledge or university_information alongside the existing category filter. Filtering is applied by the knowledge store after resolving the eligible exact public version; unsupported nonempty filters return 400. Responses expose contentType. An omitted filter retains the existing catalog behavior. The Student University Information screen sends university_information; chatbot retrieval uses both destinations through existing eligibility and generation checks.

Existing protected KBM source create/update requests accept optional contentType with those two values and include it in saved source/version metadata. Source detail/list responses expose the effective type; new clients assign it from the selected workspace. Category labels do not change an explicit type. Announcements do not accept an ordinary content type. No role/Office permission, external provider call, live migration or independent-review endpoint was introduced. See DATABASE.md for legacy compatibility and TESTING.md for local evidence.

## University Information client reuse (2026-12-09)

No endpoint or schema change is introduced. The Student University Information board calls existing GET /api/knowledge without a category to obtain its bounded eligible public catalog; the client selects University information, Policies, Procedures and Requirements. Backend exact-version/publication/withdrawal eligibility remains authoritative. Search is over the returned entries, not a new unbounded server query. Other Student sections retain their existing category queries.

The KBM /kb-university-information route uses existing /api/knowledge-manager/sources, versions, publication and Trash contracts under current Office permissions. Category choices persist in the existing category field; issuingOffice is derived by the established backend Office workflow. Private saves are not public, and existing saved-version release rules are unchanged. No client collection selector, privileged field or anonymous write path is added. Isolated category/publication tests are recorded in TESTING.md; no live API journey is claimed.

## Admin activity journal (2026-12-09)

Owner-authorized implementation adds read-only `GET /api/admin/activity-logs`, protected by the existing real Admin authentication guard. Student, KBM, demo, expired and revoked identities gain no log permission. There is no log create/edit/delete API. Responses use no-store and contain up to 20 allowlisted events plus nextCursor.

Optional exact filters: category (`accounts`, `passwords`, `offices`, `assignments`), outcome (`success`, `rejected`, `unconfirmed`), actorId (reference from a row), from/to (inclusive actual YYYY-MM-DD days in Asia/Manila), cursor. Unknown/duplicate filters, impossible/reversed dates and malformed cursors return 400. Pages sort by occurredAt descending then id descending; nextCursor is opaque and should be reused with the same filters. Refresh starts a new read; pages are not an immutable snapshot of result finalization.

The existing Admin account create/status, password reset email/approval/dismissal, office create/update/status and assignment assign/end mutations now require a journal intent before business execution. The response body for successful provisioning/reset assistance remains unchanged, including its existing one-time credential handling. Initial journal failure returns sanitized 503 before mutation. Success records the actual returned state; repeated status/assignment requests can be successful no-ops. Client errors are labeled rejected, not proof of rollback. Dependency/ambiguous results remain unconfirmed. A final journal-write failure preserves the original operation response and may leave an unconfirmed intent, avoiding blind reissuance of one-time credentials. Auth, rate-limit and unknown-route rejections happen outside capture. No knowledge/announcement events, login tracking or historical backfill are added. See DATABASE.md and TESTING.md for persistence limits.

## Student chat-history contract (2026-12-07)

All history routes require the existing eligible, active Student bearer session and return private no-store JSON. Admin, KBM, demo, missing, revoked and expired sessions receive no history grant. Ownership comes exclusively from the authenticated actor; another Student's ID cannot select or mutate a transcript.

| Method and path | Contract |
|---|---|
| GET `/api/conversations?cursor=…` | `{items:[{id,title,updatedAt,revision,messageCount}],nextCursor}`; 20 metadata items per page, no transcript or owner fields |
| GET `/api/conversations/:id` | `{conversation:{id,title,createdAt,updatedAt,revision,messages}}`; owned record only, otherwise 404 |
| POST `/api/conversations/:id/delete` | Exactly `{confirmed:true}`; explicit owned deletion, otherwise 400/404 |

The updated live Student client sends `POST /api/chat` with `{question,conversationId,expectedRevision}`. IDs are 8–100 ASCII letters/digits/underscore/hyphen; revision is a nonnegative safe integer (zero for a new thread). The server loads bounded conversational context from the owned transcript, ignoring supplied snapshot content as authority, and persists the complete successful exchange before returning the existing answer/citation fields plus `conversation`. Scope refusals and insufficient-evidence answers also save. Refused turns are excluded from provider history while their last question remains available to the scope guard. Generation/DB failure does not acknowledge a saved exchange. Conflicts return 409; full transcripts return 413; unavailable persistence returns sanitized 503. A timed-out response may already have committed, so reopen history before resending.

Legacy chat requests without both history fields remain compatible and do not persist history; the updated live UI always sends the pair. Demo stays offline. An already authenticated in-flight exchange may finish saving after logout, but the revoked session cannot read history afterward. No live route/database verification is claimed; see TESTING.md.

## Dedicated announcement storage (2026-12-07)

New KBM announcement creates through POST `/api/knowledge-manager/sources` now persist their source record in `trail_db.announcements`. Existing request/response fields and routes remain; the collection is chosen server-side from the validated Announcements category. Source IDs resolve to the current Office's existing record for subsequent operations. Other-Office or absent IDs still produce the same unavailable response. Conflicting IDs across the two source collections cannot select another version.

The existing GET `/api/knowledge?category=Announcements` reads new dedicated records and supported historical records still in knowledge_sources, with the same explicit publication, saved-version and current-period gates. Shared version/chunk history remains internal. No frontend route or API base URL change is required, and no live data migration was performed. The original missing-notice symptom is not proven resolved for the owner's stored record; published status/dates and actual API data remain needed to diagnose it.

## Manual KBM announcements and student layout (2026-12-07)

The owner-approved manual announcement update adds `announcementTopic` to the existing Manager create/update, source DTO and saved version metadata contracts. For Announcements, complete saves and publication validation require one of `academic`, `student_services`, `events`, or `advisories`. Invalid values are rejected; ordinary sources may omit the field or use an empty string. Existing role, active Office, provenance, date, revision and publication checks remain in force. No new endpoint is introduced.

Public DTOs expose only a supported topic from the published version, so a newer private topic cannot relabel a current release. Existing dated publications without a topic remain readable with an empty topic; the client displays a neutral Announcement label. New saves must correct the topic. Untagged historical versions remain viewable but cannot be restored as a new complete draft. No migration or inferred topic is performed. The announcement editor now accepts typed messages only; ordinary knowledge drafts retain document text import.

This section supersedes the announcement upload/presentation details below; the earlier dated workflow remains historical context. Verification and limitations are in TESTING.md.

## Office announcement workflow (2026-12-07)

Announcements reuse the existing Manager source/version/publication endpoints and `sourceType=office_verified_information`; no new public route or source format was added. Create/save with `category=Announcements`, title, content, official supporting reference, and required `dateIssued`, `effectiveFrom`, `effectiveTo` as real YYYY-MM-DD calendar dates. The Office service derives issuingOffice from the currently assigned active Office in the existing transaction. Client actor, ownership, status and publication fields remain forbidden. A saved announcement cannot change away from its Announcements category. Ordinary source validation still applies, including five readable characters for draft save and twenty for publication.

Effective dates are inclusive in Asia/Manila. Issue date cannot exceed effective end; effective end cannot precede start. Drafts may prepare future or historical information, but publication rejects future issue dates and already-ended effective periods. A future effective start is allowed: the saved version is published but excluded from Student catalog/retrieval until that start day. Manager source DTOs include saved dates and derived `announcementStatus` (Draft, Current, Scheduled, Expired, Withdrawn or Dates need correction). Current public dates come from the exact published version, not newer private source metadata.

POST `/:id/unpublish` remains the withdrawal operation, with existing confirmed/revision/reason preconditions and retained history; no new destructive action is introduced. Existing publish/republish/return-to-draft/version/Trash authorization and compare-and-set rules remain. GET `/api/knowledge?category=Announcements` keeps its existing anonymous published-information contract; the Information screen remains Student protected. Valid current announcements pass the existing source/publication gates, and future/expired/undated-invalid announcements are excluded from catalog, retrieval, cached-candidate revalidation and applicable public file delivery. Expiry is a read-time rule, not a scheduled database status write. Already delivered content cannot be recalled.

No notification, OCR, original-file attachment persistence, new AI provider operation or live migration was added. Existing category=Announcements records without valid complete periods are hidden from current Student use until corrected through authorized saved versions; no legacy dates are invented. Existing tighter event-evidence/freshness requirements still apply to time-sensitive chat answers.

## KBM document text import (2026-12-07)

POST `/api/knowledge-manager/document-preview` requires the existing exact Manager authentication guard plus an active account, completed initial password change, one active Office assignment and an active, singly occupied Office. Body: exactly `{ filename, mimeType, data }`, with canonical base64 file data, a filename up to 200 characters, and matching PDF (`application/pdf`, `.pdf`) or modern Word (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `.docx`) type/signature. Maximum decoded file size: 5 MiB. JSON body cap: `ceil(5 MiB / 3) * 4 + 4096` bytes. Client ownership, source, lifecycle and approval fields are rejected.

Success: 200 `{ officeId, document: { filename, mimeType, size, content } }`; size is decoded bytes, filename is sanitized, and content is plain text. Manager credentials and Office scope are checked again after parsing. This preview performs no database writes, file storage, source creation, publication, embedding or AI calls. The original file is not an attachment and cannot be downloaded through `/api/documents/:id`. Explicitly applying the text and saving uses the existing Office manual-draft contract, including required issuing office and official supporting reference.

Errors use existing `{ error }` responses: 400 invalid/unsupported/unreadable files, 401/403 authentication/authority, 409 assignment/scope conflicts, 408 cancellation or parsing deadline, 413 file/extracted/archive limits, 429 more than ten previews per Manager per minute, 503 unavailable Office storage or two occupied parser slots. Worker parsing has a 15-second deadline, two concurrent slots and V8 heap limits; see SECURITY_PRIVACY.md for archive bounds. Scanned PDFs require OCR elsewhere; older `.doc` files require conversion to `.docx`. Existing publication/retrieval eligibility rules are unchanged.

## P01B-LIVE-MONGODB-CONFIG-01 (2026-12-03)

No endpoint, request body, authentication rule, publication contract or deletion rule changed. The new local-acceptance process profile requires development mode, the exact MongoDB target documented in DATABASE.md, PORT=3001 and explicit false seeding/fallback/refresh settings. Only this profile binds the API to 127.0.0.1:3001. Other profiles retain 0.0.0.0 and their existing configured/default port. Startup validates before client construction or API binding; the acceptance runtime takes a frozen configuration snapshot.

Two new server package commands are available only after separate execution authorization: `npm --prefix server run start:acceptance` and `npm --prefix server run provision:acceptance -- --email <synthetic email> --name <synthetic name> --role admin`. They require MONGODB_TARGET=local-acceptance and all safe settings, then dispatch bare Node entry points without environment-file flags. Provisioning continues using the existing hidden password prompt and role/identity rules. No default accounts are created by startup. A future frontend may use EXPO_PUBLIC_TRAIL_API_URL=http://127.0.0.1:3001 with CORS_ORIGINS=http://localhost:8082,http://127.0.0.1:8082; these browser settings are recommendations, not new API authorization rules.

Legacy server start/dev/provision scripts still include --env-file-if-exists=.env and must not be used for acceptance. Generic direct entry points also remain available for existing workflows; acceptance operators must deliberately select the acceptance launcher and clean configuration. A health response is liveness/configuration information, not proof of correct data-directory identity, real transactions or completed live acceptance. Startup/index creation, provisioning and browser use remain unauthorized in this checkpoint.

## P01B-PUBLIC-DOCUMENT-ELIGIBILITY-01 (2026-12-03)

GET `/api/documents/:id` remains an anonymous browser-openable attachment endpoint. No bearer credential, new URL format, version selector or new endpoint is required. The route continues to resolve a source ID to its current public saved version; query parameters cannot select a private version or enable administrative access. Existing no-store, attachment, sandbox and nosniff response headers remain in place.

`knowledge-store.mjs#getDocumentFile()` now reuses the same `publicationEligible()` source predicate as verified RAG: active/verified eligibility, no Trash/permanent-removal marker, and, for Office publications, the complete published-state/version/generation/index-generation/actor/timestamp/chunk-count gate. Download-specific consistency checks reject malformed publication markers (including null instead of an absent legacy marker), invalid pointer/metadata types, explicit stale/unavailable freshness and failed source checks. There is no new age-based expiration for legacy reviewed uploads. A private draft or pending source with no eligible public version is unavailable; a newer private revision does not replace an earlier still-eligible published file.

Only the version linked by `knowledge_sources.activeVersion` and its matching `knowledge_versions.sourceId` may supply bytes; `draftVersion` is never a fallback. Office file downloads also require the complete committed chunk index for that exact source/version/indexGeneration. Stale/cross-source/index-generation mismatches and incomplete index sets fail closed. Checks are bounded to the existing 1500-row retrieval convention; oversized or malformed publication counts are denied rather than driving unbounded reads. Release generation and indexGeneration may legitimately differ after same-version republication.

After loading the file/index, the store rereads authoritative source state and checks eligibility plus the exact captured version, release generation, index generation and indexed chunk count again. The existing HTTP route writes the attachment immediately after this final store read. Ineligible/missing files use content-free 404 errors; malformed paths remain 404 and persistence failures retain sanitized 503 errors. No private title, filename, content, deletion reason or lifecycle detail is returned in rejection messages. No changes to Student Chat authentication, public catalog/category routes, publication writes or source editing/deletion contracts.

This resolves the earlier synthetic inconsistent-state download finding recorded under P01B-STUDENT-CHAT-AUTH-01. Historical descriptions below retain their checkpoint-specific evidence. Final eligibility reads and network delivery cannot be globally atomic: revocation after the final read cannot retract bytes already sent, previously downloaded/cached files or external copies. Live MongoDB and rendered browser acceptance remain NOT TESTED; see TESTING.md for isolated evidence and the proposed manual procedure.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

Implemented the Student chat guard/transport proposal recorded in the preceding hardening checkpoint. Its audit and proposal below are historical observations, superseded for POST `/api/chat` by this section; they do not describe current chat access.

POST `/api/chat` now requires `Authorization: Bearer <session credential>` for an active `student` account with a completed mandatory password change. The existing `auth.requireRole()` validates the hashed session, expiry, active account and credentialVersion before parsing chat input, retrieval, query embedding or generation. Missing/malformed/unknown/expired/revoked/inactive credentials return 401; authenticated Staff and mandatory-change Students return 403. Storage failures retain the established sanitized 503 convention. Errors use `{ error: string }`; no token is returned in chat responses or logged. Existing general/chat IP limits and Retry-After still run before the handler.

The authenticated request body remains `{ question, conversation }`, and existing answers, sources, citations, refusal, retrieval, freshness and publication-generation contracts are unchanged. `requestChat(apiUrl, question, conversation, fetcher, token)` sends the current existing session token only in the authorization header, retains its timeout/history bounds and preserves HTTP error status. `askTrail()` awaits restoration; 401 clears the current session, 403 revalidates `/api/auth/me` before protected routing, and transient chat errors retain credentials without automatically retrying chat. Explicit frontend demo sessions remain offline and cannot authenticate to this endpoint.

### Public information compatibility and separate security finding

GET `/api/knowledge`, `/api/offices`, `/api/calendar` and `/api/documents/:id` remain anonymous; ordinary browser-opened citation/download links retain their existing behavior. Information is consumed through the Student-protected `/information` UI, while SourceCard opens real external/viewUrl links without bearer headers. The category aliases do not expose the Admin Office/assignment directory.

**Security finding, not corrected in this checkpoint:** `knowledge-store.mjs#getDocumentFile()` checks the source's active flag and legacy verified classification, then reads its active version file. It does not apply the canonical publication/deletion/generation eligibility predicate or a final revocation recheck. A synthetic in-memory uploaded-document fixture with an unpublished publication marker but stale active/verified flags remained downloadable while the public catalog excluded it. Normal supported unpublishing also clears isActive, so this does not prove that ordinary unpublishing leaves documents readable or that any live record is inconsistent. Private unverified drafts are rejected by the existing checks. A separate public-document eligibility checkpoint should unify those gates and assess in-flight downloads; no public route policy or knowledge lifecycle rule was changed here.

Live MongoDB, rendered navigation and external provider operation remain NOT TESTED. This checkpoint does not authorize Gemini enablement, anonymous-information policy changes or a new session mechanism.

## P01B-READINESS-HARDENING-01 (2026-12-03)

Implemented read-failure policy: knowledge storage returns a sanitized HTTP503 when persistence is absent or a runtime read fails, unless KNOWLEDGE_DEMO_ENABLED=true and NODE_ENV is development or test. Production never substitutes sample institutional records, even if the store is constructed without startup validation. Startup validation rejects production demo opt-in and invalid flag values. Existing response conventions remain {error:string}; health reports database=unavailable when demo is disabled. Publication/deletion/eligibility and route authorization were not changed.

### Student endpoint audit - historical before P01B-STUDENT-CHAT-AUTH-01, 2026-12-03

| Endpoint | Current access | Inspected frontend consumer | Recommended policy (NOT IMPLEMENTED) |
|---|---|---|---|
| POST /api/chat | Public, IP limited; no session/Student role guard | /dashboard and /ai-desk export StudentDesk; StudentDesk -> askTrail -> requestChat. Transport sends no bearer credential. | Require a real authenticated Student for the entire chat operation, before query embedding or generation. |
| GET /api/knowledge?category=... | Public eligible knowledge catalog | /information -> listKnowledge; this frontend screen is already inside the Student protected route group. | Keep public only as an explicitly approved, published/eligible university-information catalog. Never expose drafts, private metadata or failed-storage demo replacement. |
| GET /api/offices | Public knowledge category alias (Offices), not the Admin offices collection | No direct consumer found in the inspected frontend; Information uses /api/knowledge with category instead. | Same explicit public-information policy; no administrative Office roster or assignment data. |
| GET /api/calendar | Public knowledge category alias (Academic calendar) | No direct consumer found; Information uses /api/knowledge with category. | Same explicit public-information policy. |
| GET /api/documents/:id | Public eligible uploaded-document download | SourceCard uses viewUrl and Linking.openURL; information and chat citations share this component. | Keep eligible published/legacy-verified documents public if approved, preserving browser citation links. |

No standalone anonymous information page consuming these knowledge endpoints was found in the bounded frontend review. Login/recovery pages do not call the institutional catalog. Information is Student-protected; demo Information uses bundled frontend records instead of the API. Public external/download links do depend on normal link opening without bearer headers. Anonymous endpoints currently remain callable directly regardless of frontend navigation.

### Exact Student chat authorization proposal - requires separate execution approval

1. At the beginning of the POST /api/chat handler, invoke existing auth.requireRole(authorization,'student') before body-driven retrieval, query embeddings, provider calls or generation. Reuse hashed-session expiry, active-account, credentialVersion and mustChangePassword checks. Missing/invalid/expired/revoked/inactive sessions return401; Staff or mandatory-change sessions return403. Reject requests before any provider work; never infer authority from a client role, user ID or demo flag. Preserve existing request validation, IP limits, Retry-After, publication freshness/citation checks and protected Admin/Manager routes.
2. In src/services/chat.ts, resolve the existing real Student session and pass its token to requestChat. Preserve the existing offline path for explicit demo sessions. Extend src/services/chat-api.mjs with an optional fifth token parameter, preserving the fourth injected-fetcher argument used by tests; send Authorization: Bearer <credential> only in the header, never the body or URL. Preserve the 20-second timeout and conversation bounds. Carry HTTP status on transport errors so401 clears the session and returns to Student Login;403 for mandatory change must refresh verified identity and follow the existing password-change route. Do not retry AI requests automatically.
3. Keep the explicitly approved public GET catalog/category/download routes unchanged initially, retaining published/legacy eligibility and revocation checks. Requiring bearer auth for downloads would break ordinary Linking.openURL requests; signed links or authenticated byte downloads would require a separate contract. Auth, recovery, health and provider-free public information remain separate from AI authorization. Demo login does not create a real database bearer session and must never authorize server-side AI.
4. Test real Student success; anonymous/invalid/expired/revoked/inactive/must-change/Staff/demo denial with embedding/generation counters remaining zero; role-specific login/refresh/logout; request header without token logging;401/403 UI routing; existing public information/citation links; rate limiting; Office publication revocation and503 storage failure. Use mocks first, then separately approved replica-set/browser fixtures.
5. Before enabling Gemini credentials, approve the anonymous-information allowlist, execute and accept the Student guard/transport checkpoint, verify deployment HTTPS/server-only credentials and retain retrieval eligibility/failure controls. Per-Student quotas/budgets may be evaluated separately; this proposal does not change current IP limits or implement provider functionality.

Proposal only: no route guards, bearer transport, Gemini generation/embeddings or publication/deletion policy were implemented by this checkpoint. Inspected anchors: server/src/app.mjs, server/src/auth/service.mjs (requireRole/authenticate), src/app/_layout.tsx, src/components/student-desk.tsx, src/app/information.tsx, src/components/source-card.tsx, src/services/chat.ts, src/services/chat-api.mjs and src/services/knowledge.ts.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Two new authenticated Manager-only POST endpoints use the existing Office transaction authorization. Both reject client Office IDs, actors, statuses, replacement content and unsupported fields.

| Endpoint | Exact request | Success response |
|---|---|---|
| /api/knowledge-manager/sources/:id/versions/:versionId/permanent-delete | {expectedRevision,confirmed:true} | 200 {deletion:{sourceId,versionId,revision}} |
| /api/knowledge-manager/sources/:id/trash/permanent-delete | {expectedRevision,confirmed:true,reason} | 200 {removal:{sourceId,officeId,state:complete,kind:private_draft,removedBy,removedAt,reason,versionDeletions?}} |

expectedRevision is a nonnegative integer matching the persisted source. Trash reason is exactly invalid_information, unauthorized_information or officially_withdrawn; the shared published-removal validator rejects free text. Explicit irreversible confirmation must be Boolean true. Current active knowledge_manager, active assignment/Office and stored Office ownership are checked on every operation, including inherited content; former Managers cannot continue. No publication generation is required because these endpoints categorically exclude sources with publication history.

Individual deletion requires an eligible active private draft and an unreferenced historical private version. Current saved, indexed, previously submitted/published, uncertain legacy and Trash versions are protected. Whole-draft deletion requires a never-published, never-submitted eligible source in Trash with only provably draft-linked chunks. See DATABASE.md for conservative evidence rules and bounds. The existing published-source permanent-delete route retains its separate publication-generation/revocation contract.

Manager version listings now include deletable:boolean, computed from backend references. Manager source/Trash detail includes canPermanentlyDeleteDraft and minimal versionDeletionHistory. These are snapshot UI capabilities, not authorization grants; writes always revalidate. Deleted version viewing/restoration returns404. Completed draft tombstones are hidden from lists/detail/Trash and cannot be restored or published.

400: unsupported fields, reason or missing/false confirmation. 401: unauthenticated. 403: wrong role or inactive/lost Office authority. 404: missing, cross-Office, completed-removal source or missing version. 409: stale revision, current/protected/indexed version, incompatible lifecycle or unproven/oversized history. 503: transaction/cleanup failure. Writes and audit commit together or roll back. No automatic retry of stale requests; unknown commit outcomes require refresh. Duplicate requests cannot erase twice.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Authenticated Manager-only POST /api/knowledge-manager/sources/:id/permanent-delete accepts exactly:

```json
{
  "expectedRevision": 4,
  "expectedPublicationGeneration": "<generation from the authorized source response>",
  "reason": "invalid_information",
  "confirmed": true
}
```

expectedRevision is a nonnegative integer; generation is the exact stored nonempty publication generation. reason must be invalid_information, unauthorized_information or officially_withdrawn. Client Office IDs, actors, statuses, content and additional fields are rejected. This is explicit irreversible confirmation, separate from Unpublish and private Draft Trash. Only the current active knowledge_manager in the source's active Office may act, including on inherited sources. It requires an eligible published/unpublished Office manual source with its exact active publication version; private, pending-only, Trash and legacy-unassigned sources are excluded.

200 returns {removal:{sourceId,officeId,state:complete,removedBy,removedAt,reason,generation,requestedBy?}} only after content cleanup commits. Invalid fields/reason/confirmation:400; unauthenticated:401; wrong role/lost Office authority/inactive parents:403; missing or cross-Office source:404; stale revision/generation/incompatible lifecycle:409; already completed removal:410; incomplete transaction/cleanup:503. If phase 2 fails, the error explicitly says retrieval was revoked but cleanup is not confirmed. No automatic retry. Refresh the authorized source: pending cleanup returns a content-free stub with permanentRemoval and the new revision. An explicit retry uses that current revision, unchanged generation/reason and confirmation through the same endpoint. Completed detail/history reads return404. No restoration endpoint can undo completed removal.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Manager-only POST /api/knowledge-manager/sources/:id/publish accepts exactly { expectedRevision, versionId, confirmed:true }; only the current saved draftVersion may be published. POST .../:id/unpublish accepts { expectedRevision, reason, confirmed:true }; reason must contain 1-1000 trimmed/normalized characters. POST .../:id/revise accepts { expectedRevision, confirmed:true } to explicitly return an existing pending_review or published saved source to private draft. Each returns 200 { source }, including current publication and publicationHistory in detail responses. Office scope and active role/account/assignment/Office are checked inside the coordinated transaction. Cross-Office/deleted/legacy-unassigned source: 404; lost scope/role: 403 (unauthenticated: 401); stale version/revision/lifecycle or incomplete saved provenance: 409; invalid confirmation, fields, reason, content/provenance validation: 400; incomplete indexing/transaction failure: sanitized 503.

POST .../:id/submit is retired with 410 after Manager authentication. Existing pending_review records are not migrated: inspect the exact submitted version, then explicitly publish it or return it to draft, correct metadata and save a new version. Unsupported source formats and archived/outdated/unavailable states cannot use these publication transitions. No publication content, Office, creator, status or actor may be supplied by clients. Historical/Trash contracts remain intact. Public knowledge and chat responses carry actual Office publication provenance instead of invented independent-review dates.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Existing Manager source paths retain their request/response contracts, including expectedRevision. Draft edits, historical restore, review submission, Trash listing/viewing, trash and undelete now follow current verified Office authority rather than source creator identity. Cross-Office and legacy-unassigned lookups remain 404; unassigned/inactive parents remain denied; ambiguous legacy assignments return 409. Non-draft, pending-review, deleted and protected lifecycle restrictions remain in force. No publication or permanent-delete endpoint was added.

New Admin-only GET /api/admin/office-assignments/occupancy?officeIds=<comma-separated UUIDs> returns { items: [{ officeId, occupied }] } for exactly the requested distinct IDs, max 100. Empty catalog returns []. Invalid UUID/oversize list: 400. It does not infer vacancy from bounded history or return account credentials. Occupancy is a UI snapshot; POST /api/admin/office-assignments remains authoritative, uses transactions and returns 409 if the target Office is occupied. Same-Manager/same-Office requests remain idempotent; replacement requires ending the incumbent relationship first.

## P01B-KNOWLEDGE-CONTENT-VALIDATION-01 (2026-12-02)

Knowledge Source private draft creation/editing and historical restoration now accept at least 5 characters after existing text normalization/trimming (maximum 750,000 unchanged). Title, issuing office and official supporting reference retain existing validation. Submission separately requires at least 20 characters in the persisted draft version, checked inside the existing Office transaction before any submission write; shorter content returns 400. Frontend save and submit feedback distinguish these thresholds. Version viewing and Trash retention/undelete remain unchanged. No schema, authorization or Student retrieval changes.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

Manager-only POST /api/knowledge-manager/sources/:id/trash and POST /api/knowledge-manager/sources/:id/restore-from-trash accept only { expectedRevision } and return { source } (200). GET /api/knowledge-manager/sources/trash returns { items }; GET /api/knowledge-manager/sources/trash/:id returns the creator's retained source read-only. Static Trash routes precede generic source-ID routing. All use existing active Manager/Office/assignment transactions. Normal lists/detail/edit/submit/historical-restore exclude or reject deleted sources. Existing GET version history/detail endpoints permit read-only deleted-version access only to its creator in the current Office; mutation stays blocked until undeleted. Bad payloads: 400; absent/cross-Office source: 404; non-creator mutation/lost scope: 403; stale/repeated/protected-state transitions: 409. No arbitrary actor, status or Office input accepted.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

Implemented Manager-only GET /api/knowledge-manager/sources/:id/versions/:versionId returns { version } with saved content, allowlisted metadata, dates/creator/status, current-draft/active flags and restorable. POST on the same path plus /restore accepts only { expectedRevision } and returns { source } (200). Invalid injected fields: 400; missing/cross-Office source/version: 404; lost Office/Manager access or non-creator mutation: 403; stale revision, non-draft or incomplete historical provenance: 409. Existing Manager authentication and coordinated Office transaction remain authoritative. No client replacement content or ownership is accepted.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active API-contract reference; current modernization pending owner acceptance  
**Phase 00 status:** Closed — **READY WITH DOCUMENTED LIMITATIONS**  
**Current phase:** Phase 01A — backend and MongoDB work ongoing; completion not established  
**Originally prepared:** November 4, 2026  
**Last updated:** November 8, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** [DECISIONS.md](./DECISIONS.md)  
**Development roadmap:** [PROJECT_PLAN.md](./PROJECT_PLAN.md)  
**Implementation reference:** [IMPLEMENTATION.md](./IMPLEMENTATION.md)  
**Database reference:** [DATABASE.md](./DATABASE.md)  
**Workflow reference:** [APP_FLOW.md](./APP_FLOW.md)  
**Provenance:** Recovered from the P00-E4 clean backup and modernized under the current documentation checkpoint; recovery is not evidence of prior repository acceptance or operational success.

## 1. Purpose

This document defines the intended backend API responsibilities and conceptual interface contracts for TRAIL AI Desk.

Use it for approved API responsibilities, verified interface contracts when evidence exists, trust boundaries, and open contract decisions. Use [IMPLEMENTATION.md](./IMPLEMENTATION.md) for handler/code evidence, [DATABASE.md](./DATABASE.md) for persistence and MongoDB status, and [APP_FLOW.md](./APP_FLOW.md) for user-visible journeys.

It covers:

- Existing architecture evidence and verification limitations.
- Backend authentication and role-based authorization.
- Student-facing university information and chat.
- Institutional source submission, review, and version control.
- External AI and embedding eligibility restrictions.
- Official memorandum retrieval.
- Private student concerns.
- Administrative operations and auditability.
- Input validation, error handling, and response integrity.
- API security, privacy, and testing expectations.
- Open technical decisions and future contract documentation.

This is a controlled API reference, not a verified list of implemented routes.

It does not authorize backend inspection, endpoint creation, service integration, or repository changes.

## 2. API evidence classifications

The following classifications apply:

| Classification | Meaning |
|---|---|
| Historical evidence | Earlier inspections identified a relevant backend capability |
| Approved requirement | Functionality or restriction required by the SRS or accepted decisions |
| Conceptual contract | Required operation behavior without a fixed route or payload schema |
| Proposed implementation | A future technical option requiring approval |
| Not verified | The actual endpoint or integrated behavior has not been established |
| Verified operational | Current authorized tests confirm the behavior |

No endpoint path, HTTP method, request field name, response schema, authentication header, or error code is established as currently implemented by this document.

Future contract records must be based on authorized repository evidence and approved API design.

Phase 00 closed **READY WITH DOCUMENTED LIMITATIONS**. Phase 01A backend and MongoDB work is ongoing, but database-backed API operation remains unverified. Owner-reported configuration and diagnostic details are maintained in [DATABASE.md](./DATABASE.md#20-mongodb-inspection-and-verification-register), not duplicated here.

## 3. Historical backend architecture

Earlier evidence describes a backend using native Node.js HTTP handling.

Historical capabilities include:

- Authentication and account security.
- Password-recovery mechanisms.
- Institutional source registration and administration.
- Source extraction and ingestion.
- Chat and retrieval operations.
- Database-oriented persistence.
- External AI service integration.
- Error and demonstration behavior.

The exact current route handlers, authentication middleware, data contracts, and production service behavior remain unverified.

### Approved architectural direction

D-001 approves continued use of Node.js with incremental Express integration.

The intended API must preserve useful current services where appropriate.

This document does not presume Express is installed or that migration has started.

No wholesale backend replacement is authorized.

## 4. API architecture and trust boundaries

The conceptual architecture consists of:

1. Frontend application or authorized client.
2. Backend request handling.
3. Authentication and backend authorization.
4. Application business rules.
5. Database persistence.
6. Institutional knowledge-governance services.
7. Eligible retrieval and AI processing.
8. Appropriate audit and operational controls.

The backend—not the frontend—must enforce protected permissions and institutional approval rules.

### Trust boundaries

Untrusted client input must not independently determine:

- The user's effective role.
- Whether a source is officially approved.
- Whether an institutionally submitted version is eligible for retrieval.
- Whether pending content may be processed by an external AI provider.
- Whether a student concern has been officially acknowledged.
- Whether a privileged operation succeeded.

All relevant decisions require backend validation and authoritative persistent evidence.

## 5. Approved application roles and API access

**Decision:** D-002.

The three application roles are:

1. Student.
2. Admin.
3. Knowledge-Base Manager.

The university issuing office is an external institutional authority, not a fourth TRAIL role.

### Conceptual authorization matrix

| Capability | Student | Admin | Knowledge-Base Manager |
|---|---|---|---|
| Use authorized student information services | Permitted | Subject to approved policy | Subject to approved policy |
| Submit a private student concern | Permitted | Subject to approved policy | Subject to approved policy |
| Perform authorized system administration | Denied | Permitted where authorized | Not implicitly permitted |
| Submit institutional sources | Denied | Permitted | Permitted where authorized |
| Independently approve a source version | Denied | Denied under the approved manager-review model | Permitted only when eligible and not the submitter |
| Review eligible source history | Limited to permitted public information | Subject to authorized scope | Permitted where authorized |
| Change another user's privileged role | Denied | Requires an approved provisioning policy | Not implicitly permitted |

Entries marked "subject to approved policy" are unresolved permission details, not permissions granted by this document.

All authorization must be verified in the backend.

## 6. Conceptual API operation catalog

The following identifiers are planning references, not route names or existing endpoint IDs.

| Contract ID | Operation | Primary actor | Main obligation |
|---|---|---|---|
| AC-01 | Authenticate registered user | Registered user | Validate credentials and establish authorized session |
| AC-02 | Recover account access | Registered user | Secure controlled recovery |
| AC-03 | End authenticated session | Authenticated user | Revoke or terminate access appropriately |
| AC-04 | Retrieve available institutional information | Student | Return only eligible approved evidence |
| AC-05 | Submit university-related chat question | Student | Ground answers in approved evidence |
| AC-06 | Retrieve memoranda for a period | Student | Apply selected-period and Manila-time rules |
| AC-07 | Submit student concern | Student | Validate, persist privately, and confirm truthfully |
| AC-08 | Perform authorized administrative account action | Admin | Enforce approved provisioning and authorization policy |
| AC-09 | Register or submit official webpage | Admin or authorized KB Manager | Record source and provenance |
| AC-10 | Upload institutional document | Admin or authorized KB Manager | Validate and stage for review |
| AC-11 | Submit manual institutional information | Admin or authorized KB Manager | Require official provenance |
| AC-12 | View pending source versions | Authorized KB Manager | Expose review-eligible records only |
| AC-13 | Approve or reject exact source version | Independent KB Manager | Prevent self-approval and stale decisions |
| AC-14 | Check registered source for changes | Authorized management workflow | Stage changed versions for review |
| AC-15 | Inspect authorized source history | Authorized management role | Preserve version and decision traceability |
| AC-16 | Initiate or observe approved processing | Authorized internal service or management workflow | Enforce approval before external AI processing |
| AC-17 | Obtain permitted operational status | Authorized actor | Report real service condition without exposing secrets |

Each contract requires subsequent mapping to actual routes, implementation paths, request/response schemas, and tests.

Operations that are internal background functions are not necessarily public HTTP endpoints.

## 7. Authentication contracts

**Relevant requirements:** FR-001–FR-005; NFR-007–NFR-009.

### AC-01 — Authentication

**Conceptual input**

- Registered user's authentication credentials.
- Any additional approved authentication requirements.

**Required behavior**

1. Validate the submitted credentials.
2. Verify applicable account status.
3. Establish an authenticated identity.
4. Determine the user's backend-authoritative role.
5. Return an appropriate authenticated result or non-sensitive failure.

Current code evidence establishes JSON email/password login, opaque bearer sessions stored by hash, and backend-authoritative Student, Admin, and `knowledge_manager` roles. Staff Login supplies an expected Admin or Knowledge-Base Manager role; a mismatch receives the same generic credential failure before a session is created. Student Login remains email/password based and does not supply a staff role.

**Failure conditions**

- Invalid credentials.
- Unauthorized or inactive account.
- Expired or invalid authentication state.
- Database or backend unavailability.
- Other appropriately protected authentication errors.

A database outage must not be misleadingly presented as invalid credentials.

### AC-02 — Password recovery

The implemented public recovery contract keeps the response generic and records deduplicated assistance metadata only for eligible active Students. It does not issue credentials or require email delivery. After approved identity verification, an Admin may atomically replace the Student password with a random one-time temporary credential; `credentialVersion` revokes prior sessions and `mustChangePassword` restricts the next Student session until the credential is replaced.

Live provider delivery remains operationally unverified in this checkpoint.

### AC-03 — Logout

The backend must support meaningful session termination or revocation consistent with the approved authentication architecture.

The frontend must not display protected information after the session ends.

### Verification

Later tests must cover valid and invalid credentials, session expiry, logout, revocation, and all three roles.

## 8. Authorization and account administration

**Relevant requirements:** FR-003, FR-024, FR-030; NFR-007.  
**Approved decision:** D-002.

Authorization must be based on authenticated identity and backend-controlled permissions.

### AC-08 — Administrative account action

Implemented Admin-only account operations include bounded Knowledge-Base Manager listing and provisioning at `GET/POST /api/admin/kb-managers`, plus lifecycle changes at `PATCH /api/admin/kb-managers/:id/status`. Creation accepts only `name` and `email`, fixes `role: knowledge_manager`, returns a cryptographically random temporary password once, and stores only its salted-scrypt hash. Status transitions increment `credentialVersion` so prior sessions fail subsequent authorization.

The `/api/knowledge-manager/sources` route family requires the exact Knowledge-Base Manager role. It provides protected catalog/detail reads, manual office-information draft creation, creator-only versioned editing, safe version history, and submission for review. It does not authorize approval, rejection, publication, archival, refresh, chunking, or indexing. Admin-only and Knowledge-Base Manager-only route families perform independent backend role checks.

The final independent-review decision and publication contracts remain future work and must enforce submitter/reviewer separation before activation.

### Mandatory controls

- Reject unauthenticated protected requests.
- Reject authenticated requests lacking the appropriate role or permission.
- Prevent client-supplied privilege escalation.
- Prevent ordinary Admin privileges from substituting for independent source approval.
- Protect privileged account provisioning.
- Record appropriate administrative actions where required.

The existence of an Admin user does not authorize unrestricted changes to all accounts or institutional records.

### Open details

- Account provisioning mechanism.
- Password-recovery administration.
- Role-change permissions.
- Session revocation behavior.
- Administrative audit requirements.

### Implemented Student account-management contract

The following routes were implemented under `P01A-ADMIN-STUDENT-PROVISION-01` and are guarded by `requireAdmin()` before the operation runs:

| Method and path | Request | Successful response | Persistence behavior |
|---|---|---|---|
| `GET /api/admin/students` | No request body | `200` with `items` containing only `id`, `name`, `studentIdNumber`, `email`, `role`, `active`, `mustChangePassword`, and `createdAt` | Reads at most 100 `role: student` records using an explicit projection and deterministic order |
| `POST /api/admin/students` | JSON object containing only `name`, `studentIdNumber`, and `email` | `201` with the public Student account and a generated `initialPassword` returned once | Reuses `provisionUser()`; inserts one Student account with an embedded Student profile, a salted scrypt password hash, and `mustChangePassword: true` |
| `PATCH /api/admin/students/:id/status` | JSON object containing only Boolean `active` | `200` with the safe public Student account | Student UUID target only; real transitions update `active` and increment `credentialVersion`; repeated same-state requests are idempotent |
| `POST /api/auth/change-initial-password` | Authenticated Student bearer session plus `currentPassword`, `password`, and `confirmPassword` | `200` after atomic replacement; the client signs out and requires a fresh login | Active newly provisioned Students only; increments `credentialVersion` to invalidate all temporary-password sessions |

The provisioning contract rejects client-supplied roles and other fields, fixes the role to `student`, normalizes email through the existing provisioning service, preserves the unique-email constraint, and adds a partial unique Student ID index. Student IDs are opaque strings of 1â€“50 characters in this checkpoint so leading zeros are retained; an institutional format decision remains open. Duplicate email and Student ID conflicts map to sanitized `409` responses. Unexpected storage failures remain sanitized. The initial password is not logged or stored as plaintext.

Login remains email based. A Student whose response contains `mustChangePassword: true` may inspect the session through `/api/auth/me` only so the frontend can route to the change screen; ordinary authenticated authorization rejects that session until the password is replaced. Existing accounts without the flag are unaffected.

Current local evidence on 2026-11-19: focused authentication tests passed 35/35 and the complete direct backend runner passed 97/97. These tests used in-memory/fake stores and did not change an Atlas account or establish live lifecycle behavior.

### Implemented Student password-assistance contract

The following operations are guarded by `requireAdmin()`:

| Method and path | Request | Successful response | Security behavior |
|---|---|---|---|
| `POST /api/admin/students/:id/reset-password` | No alternate email or password input | `200` only after the configured sender accepts a reset email for the Student registered address | Active Student target only; account cooldown and Admin request-rate limit; no token or URL returned |
| `GET /api/admin/password-requests` | No body | Bounded ordered `items` plus the real `pendingCount` | Safe request and Student identity fields only |
| `POST /api/admin/password-requests/:id/approve-reset` | Exactly `{ "identityVerified": true }` | Handled request plus a random temporary password returned once | Admin-only; active Student and pending request required; MongoDB transaction updates credential and request together; increments `credentialVersion`; sets `mustChangePassword: true` |
| `PATCH /api/admin/password-requests/:id` | Exactly `{ "status": "dismissed" }` | Updated safe request | Dismissal never changes credentials; arbitrary or manual `handled` status injection is rejected |

`POST /api/auth/forgot-password` records a pending assistance request only for an eligible active Student and returns the same generic public response for eligible, ineligible, and unknown emails. Admin and Knowledge-Base Manager accounts are ineligible and create no assistance record or reset credential. It does not require email-provider configuration, issue a reset token, or send email. Repeated pending Student requests are deduplicated. Reset-token and email issuance remain a separate Admin-authorized operation with the existing atomic per-account cooldown.

`POST /api/auth/reset-password` consumes only a valid, unexpired token attached to an active Student account. Staff-linked or otherwise invalid tokens receive the same invalid-or-expired response and cannot modify Staff credentials.

`POST /api/auth/forgot-manager-password` returns the same generic confirmation for eligible active managers and ineligible or unknown accounts. It creates no public token or email. Admin review, dismissal, and verified approval use the existing protected password-request endpoints; responses distinguish `accountRole`.

The public Forgot Password route has a dedicated fixed-window limit of 40 requests per 15 minutes for each socket IP. It does not consume the separate 20-request-per-15-minute bucket used by other `/api/auth/*` operations. The general API limit of 120 requests per minute remains active for every route. All Forgot Password submissions count regardless of eligibility or outcome, submitted email changes do not select a new bucket, and unverified `X-Forwarded-For` values are ignored. A limited response remains generic and includes `Retry-After` calculated from the current window's remaining whole seconds.

## 9. Student information retrieval contract

**Relevant requirements:** FR-007, FR-011, FR-013–FR-016, FR-036; NFR-005–NFR-006.

### AC-04 — Retrieve institutional information

**Conceptual input**

- An authorized information request or category.
- Relevant permitted filtering or search context.

**Required behavior**

1. Authenticate and authorize the request where applicable.
2. Retrieve only eligible approved institutional source versions.
3. Preserve relevant provenance and validity metadata.
4. Return suitable information and supporting references.
5. Clearly represent missing or insufficient approved coverage.

### Data restrictions

The response must not include:

- Confidential student records.
- Another user's private information.
- Pending or rejected institutional content.
- Withdrawn or superseded content that is no longer eligible.

Exact category identifiers, search parameters, pagination, and response fields remain open contract details.

## 10. RAG chat contract

**Relevant requirements:** FR-006–FR-012, FR-036; NFR-003–NFR-006.  
**Approved decision:** D-007.

### AC-05 — Submit chat question

**Conceptual input**

- Student's university-related question.
- Relevant authorized conversation context.
- Any appropriately validated request metadata.

**Required behavior**

1. Authenticate the requester and protect session isolation.
2. Validate the question and applicable limits.
3. Retrieve eligible approved institutional evidence.
4. Invoke authorized AI processing where configured and permitted.
5. Produce a response grounded in the retrieved material.
6. Associate factual institutional claims with substantively supporting evidence.
7. Return an answer, supported citations, and appropriate limitations.
8. Preserve appropriate context for future follow-up questions.

### Grounding requirements

A valid citation must substantively support the claim it accompanies.

The presence of a citation marker or official-looking source reference alone is insufficient.

### Insufficient evidence

If the approved knowledge base cannot support an answer, the API must represent that limitation without inventing an official statement.

### Provider failures

A failed provider or retrieval service must produce truthful failure handling, not fabricated successful output.

### Open contract details

- Exact conversation-context format.
- Message and response schemas.
- Citation representation.
- Streaming versus non-streaming behavior.
- Request limits.
- Retry and cancellation semantics.
- Accepted response-time targets.

## 11. Memorandum and announcement contract

**Relevant requirements:** FR-017–FR-019.  
**Approved decision:** D-008.

### AC-06 — Retrieve memoranda for a selected period

**Conceptual input**

- A supported reporting-period selection.
- Any approved date or category filters.

**Required behavior**

1. Validate the requested period.
2. Interpret period boundaries using Asia/Manila.
3. Select eligible approved memoranda relevant to that period.
4. Preserve the issuing office, relevant date, and official source.
5. Exclude content that is no longer eligible.
6. Return matching results or a truthful knowledge-base absence state.

### Required distinction

No matching approved records in TRAIL must not be reported as proof that the university issued no memoranda.

### Open details

- Current-week boundary convention.
- Additional supported periods.
- Handling of overlapping effective dates.
- Sorting and pagination.
- Exact date serialization.
- Supersession display and filtering rules.

These must be defined before final contract acceptance.

## 12. Student concern submission contract

**Relevant requirements:** FR-020–FR-023; NFR-009.  
**Approved decision:** D-009.

### AC-07 — Submit student concern

**Conceptual input**

- Authenticated Student identity.
- Required concern details established by future approved form design.
- Any approved submission-safety metadata.

**Required behavior**

1. Authenticate and authorize the Student.
2. Validate the required concern details.
3. Apply approved duplicate safeguards.
4. Store the concern in protected durable persistence.
5. Confirm the actual outcome of the storage operation.
6. Return only information the Student is authorized to see.

### Confirmation integrity

The response must distinguish:

- Validation or processing acceptance.
- Durable storage success.
- Official office acknowledgement.
- Official office resolution.

Durable storage in TRAIL does not automatically establish official office receipt.

### Privacy

The API must not expose another student's concern.

Concern text must not be inserted into public institutional RAG or disclosed to external providers without separate authorization and applicable safeguards.

### Failure and retry handling

A failed persistence operation must not produce a success confirmation.

Retry behavior must avoid misleading duplicate records or contradictory acknowledgements.

### Open details

- Exact required fields.
- Submission reference or tracking mechanism.
- Duplicate-detection policy.
- Office routing.
- Authorized staff access.
- Retention and deletion.
- Attachment support.
- Status-update ownership.

## 13. Institutional source submission contracts

**Relevant requirements:** FR-025–FR-029, FR-032; NFR-011.  
**Approved decisions:** D-003, D-004.

### AC-09 — Official webpage registration

An authorized Admin or Knowledge-Base Manager may submit an appropriate official webpage for review.

The backend must validate permitted source access, record relevant provenance, and stage the exact source content or version under applicable review requirements.

Submitting a URL does not itself establish that the source is officially published, currently accessible, or approved within TRAIL.

### AC-10 — Institutional document upload

An authorized submitter may upload an institutional document through an approved upload workflow.

The backend must apply:

- Authorization.
- File validation.
- Source and issuing-office provenance.
- Appropriate parsing and storage safeguards.
- Version-specific review eligibility.

The exact permitted formats, size limits, and upload transport contract are open details.

### AC-11 — Manual institutional entry

Every manual entry must include:

1. The originating university office.
2. An independent official supporting reference or verifiable official provenance.

Missing required provenance must prevent approval and retrieval.

### Shared submission outcome

Successful submission means a record has been accepted for the applicable workflow.

It must not be represented as independent Knowledge-Base Manager approval.

## 14. Independent knowledge review contract

**Relevant requirements:** FR-030–FR-035; NFR-007, NFR-012.  
**Approved decisions:** D-002, D-003, D-005, D-010.

### AC-12 — View pending versions

An eligible Knowledge-Base Manager must be able to inspect submitted versions, provenance, official references, and relevant review information.

Returned content must be limited to the reviewer's authorization.

### AC-13 — Approve or reject exact source version

**Conceptual input**

- Identity of the exact submitted version.
- An authorized review decision.
- Any later-approved required review metadata.

**Required behavior**

1. Authenticate the reviewer.
2. Establish Knowledge-Base Manager authorization.
3. Identify the exact submitted source version.
4. Verify required official provenance.
5. Verify that the version remains reviewable.
6. Verify the reviewer is not the submitter.
7. Record the decision and reviewer evidence.
8. Update eligibility consistently with the decision.
9. Return the actual persisted outcome.

### Mandatory denial scenarios

- Student attempts to approve.
- Admin attempts to substitute for the independent reviewer.
- Submitter attempts to approve their own version.
- Version has already changed or become stale.
- Required provenance is missing.
- Version is no longer reviewable.
- Storage or audit persistence fails.

An approval must never silently apply to a different version.

The exact concurrency mechanism and decision schema remain open implementation details.

## 15. Source change detection and version history

**Relevant requirements:** FR-031–FR-035, NFR-012.  
**Approved decisions:** D-005, D-010.

### AC-14 — Check for source changes

An authorized management workflow may check a registered source for changes.

If changed content is found:

1. Preserve the existing historical version.
2. Stage a distinct new version.
3. Associate the changed material with its source.
4. Require fresh independent review.
5. Prevent retrieval or external processing of the unapproved version.

An earlier approved version may remain eligible only while valid and not officially withdrawn or superseded.

### AC-15 — Inspect source history

Authorized users must have access appropriate to their role to relevant source history, reviewer decisions, and version status.

The response must not reveal more personal or administrative information than the actor is permitted to access.

### Open details

- Source-refresh scheduling.
- Change-detection algorithm.
- Version-identifier representation.
- History retention.
- Withdrawal and supersession operations.
- Pagination and audit-history query contracts.

## 16. External AI and ingestion eligibility contract

**Relevant requirements:** FR-007, FR-027, FR-031, FR-034, FR-036.  
**Approved decision:** D-006.

### AC-16 — Process approved institutional content

This conceptual contract may be implemented as an internal service operation, background job, or future approved management interface.

It must not automatically be treated as a public endpoint.

### Mandatory eligibility gate

Before transmitting institutional source content to external AI generation or embedding providers, the backend must establish that the exact relevant version has received the required approval and remains eligible.

Pending, rejected, or otherwise unapproved source content must not reach those providers.

### Required protections

- Version-specific approval verification.
- Separation of internal staging from external processing.
- Protection against stale approval state.
- Safe retries and background jobs.
- Appropriate provider secret protection.
- No accidental disclosure of private student concern records.
- Auditability of relevant processing outcomes.

An approval for one version must not authorize external processing of a different version.

The final API or internal worker boundary requires separate implementation design.

## 17. Operational status and service errors

**Relevant requirements:** FR-011–FR-012; NFR-003–NFR-004.

### AC-17 — Obtain permitted operational status

Where an operational status interface is approved, it should describe relevant service availability without exposing secrets or private infrastructure details.

Potential status concepts include:

- Backend availability.
- Database connectivity.
- External provider availability.
- Background-processing health.
- Recoverable service degradation.

Current documentation does not establish database availability. Any approved operational-status response must describe the supported service state without exposing infrastructure identifiers, credentials, private connection information, or speculative root-cause claims.

The existence of such an endpoint, its exposure level, and its exact payload remain open technical details.

### Error integrity

Errors must truthfully distinguish, where appropriate:

- Invalid input.
- Authentication failure.
- Authorization denial.
- Missing or ineligible records.
- Stale or conflicting operations.
- Database unavailability.
- External provider failure.
- Other internal processing failures.

Exact HTTP status codes, error identifiers, and response schemas require verification or later approved contract design.

Do not return sensitive stack traces, credentials, private database details, or protected source material to unauthorized clients.

## 18. Conceptual request validation and response rules

All external request-handling operations should apply suitable validation.

### Validation considerations

- Required inputs.
- Data type and length restrictions.
- Authorized values.
- File size and content type where uploads are supported.
- Safe handling of URLs.
- Appropriate date and time formats.
- Source identity and version integrity.
- Submission idempotency where required.
- User authorization.

### Response obligations

Responses should communicate:

- The actual outcome.
- Authorized and relevant information only.
- Appropriate error or limitation details.
- Reliable citation or provenance context where necessary.
- Consistent semantics for completed and pending operations.

An API must not claim successful database persistence or independent source approval merely because a request was accepted into an intermediate processing stage.

## 19. Security and privacy requirements

**Relevant requirements:** FR-003, FR-036; NFR-007–NFR-009.

Future implementation must address:

- Secure authentication.
- Backend-enforced RBAC.
- Appropriate session and recovery mechanisms.
- Credential and API-key protection.
- Sensitive-data minimization.
- Input and output validation.
- Request abuse prevention.
- Safe source fetching and SSRF protections.
- Confidential student concern access.
- Institutional approval enforcement.
- External-provider disclosure restrictions.
- Privacy-aware logs.
- Audit trails for privileged operations.

Exact security middleware, headers, token formats, rate limits, and deployment controls require later verification and approval.

This document does not assert that all security controls are currently implemented or that legal compliance has been certified.

## 20. Consistency, retries, and idempotency

The backend must handle interrupted and repeated operations without creating misleading results.

Examples include:

- Repeated login attempts.
- Concurrent approval decisions.
- Duplicate source submissions.
- Changed source versions during review.
- Provider retries.
- Background processing after withdrawal.
- Repeated student concern submission.
- Session revocation during a request.

The correct behavior must preserve authorization, exact-version identity, durable outcomes, and accurate response semantics.

The choice of idempotency keys, optimistic concurrency, transactions, request identifiers, or other mechanisms requires separately approved technical design.

## 21. API and database integration

The API must enforce business rules while the persistence layer maintains necessary integrity and durable evidence.

| Operation category | Corresponding persistence responsibility |
|---|---|
| Authentication | Identity, role, session, and recovery state |
| Source submission | Source, provenance, submitter, and exact version |
| Independent review | Reviewer, decision, version identity, and eligibility |
| Content processing | Approval gate and derived-material version association |
| Student retrieval | Eligible source content and citation metadata |
| Memoranda | Date, issuing office, source, and eligibility |
| Student concerns | Private durable submission and accurate outcome |
| Audit | Authorized action and decision history |

[DATABASE.md](./DATABASE.md) remains the conceptual data and persistence-evidence reference.

This API document does not approve a physical database schema.

## 22. Temporary demonstration behavior

**Relevant decision:** P00-D-DEMO.

During development, explicitly labeled demo functionality may remain while real services are established.

The API and frontend must not:

- Hide real database failures behind demo success.
- Treat simulated authentication as verified production authentication.
- Present simulated retrieval as approved institutional evidence.
- Present a local concern preview as durable backend submission.
- Make the final live application depend on demo fallback behavior.

Retirement of the temporary live-application demo fallback requires verified real database operation, authentication, and three-role backend RBAC, followed by a separately approved checkpoint.

Immediate demo removal is not authorized.

## 23. Future endpoint inventory template

Once repository inspection is separately authorized, actual API endpoints should be documented using the following structure.

Populate or revise this inventory only after authorized handler/route inspection or approved contract design provides exact evidence.

| Field | Required evidence |
|---|---|
| Contract ID | Applicable conceptual AC identifier |
| Requirement and decision IDs | Relevant SRS and approved decisions |
| Method and path | Exact observed HTTP method and route |
| Handler location | Verified source file and implementation reference |
| Authentication | Actual mechanism |
| Authorization | Actual server-side permission checks |
| Request contract | Verified inputs, validation, and constraints |
| Response contract | Verified success and failure structures |
| Database interaction | Relevant verified persistence behavior |
| External processing | Provider boundary and eligibility gate |
| Error behavior | Actual observed codes and messages |
| Tests | Test reference, result, environment, and date |
| Status | Historical, not verified, verified, or accepted |

No invented route may be inserted into this register as a current implementation fact.

## 24. API verification and acceptance

Future authorized testing should cover:

1. Real authentication with MongoDB-backed persistence.
2. All three backend-enforced application roles.
3. Unauthorized and unauthenticated request denial.
4. Appropriate account and session behavior.
5. Student information retrieval from eligible sources only.
6. RAG conversation context and citation grounding.
7. Selected-period memorandum retrieval using approved Manila-time boundaries.
8. Durable and private student concern submission.
9. Authorized institutional source registration and uploads.
10. Mandatory issuing-office and manual-entry provenance.
11. Independent Knowledge-Base Manager approval.
12. Self-approval denial.
13. Changed-version reapproval.
14. Pending-content exclusion from external AI processing.
15. Ineligible-source exclusion from retrieval and derived indexes.
16. Accurate API error and confirmation behavior.
17. Race-condition, retry, and duplicate-handling scenarios.
18. Privacy and provider data restrictions.
19. Network, database, and AI-provider failure handling.
20. Relevant audit completeness and persistence.

Historical passing-test counts are not current API acceptance evidence.

### Documentation acceptance criteria

`API.md` can be accepted as the maintained API reference when:

- Historical native Node.js architecture is represented accurately.
- Incremental Express integration is described as approved future direction.
- No invented current routes, schemas, or test results are introduced.
- The three-role authorization model is preserved.
- Source submission and independent approval remain distinct.
- Manual provenance and exact-version review rules are explicit.
- Changed content requires renewed approval.
- Pending content is prohibited from external AI processing.
- RAG citation requirements are preserved.
- Memoranda and concern workflows retain their approved semantics.
- API errors and success states remain truthful.
- Unresolved technical contracts are clearly labeled.
- The document aligns with [DATABASE.md](./DATABASE.md), [IMPLEMENTATION.md](./IMPLEMENTATION.md), [APP_FLOW.md](./APP_FLOW.md), and existing approved records.
- Its Markdown structure is verified.
- The project owner accepts the documentation.

## 25. Open API implementation decisions

The following remain unresolved:

| Area | Open detail |
|---|---|
| Current backend | Exact entry point, handlers, and route inventory |
| Express integration | Incremental migration sequence and compatibility |
| Authentication | Credential, token, recovery, and session contracts |
| RBAC | Permission policy and privileged provisioning |
| API format | Exact endpoint paths, methods, and serialization |
| Source ingestion | Upload formats, limits, processing, and safety |
| Knowledge review | Decision request/response schema and concurrency control |
| External AI | Internal processing contract and provider handling |
| RAG | Context structure, streaming, citation and evidence representation |
| Memoranda | Period parameters, date rules, and result structure |
| Concerns | Input schema, idempotency, receipt, and office workflow |
| Errors | Response envelope, identifiers, and HTTP mappings |
| Operations | Health checks, background jobs, logging, and monitoring |
| Testing | Current automated test mapping and integration evidence |
| Deployment | Base URL, transport, credential management, versioning, and release process |

None of these unresolved choices is silently decided by this document.

## 26. Maintenance and project authority

API documentation must be updated using the project's approval-controlled workflow.

Future revisions should:

1. Identify the authorized checkpoint.
2. Record verified route and handler evidence.
3. Preserve original requirement and decision references.
4. Explain proposed or observed contract changes.
5. Assess security, privacy, and compatibility effects.
6. Synchronize affected database, workflow, implementation, and testing documents.
7. Report tests and verification limits accurately.
8. Obtain required owner approval.

Update this document when authorized evidence changes a route, handler, request/response contract, authentication or RBAC rule, persistence/provider integration, error behavior, compatibility obligation, approved API decision, or current test result. Synchronize security implications with [SECURITY_PRIVACY.md](./SECURITY_PRIVACY.md), verification with [TESTING.md](./TESTING.md), confirmed failures with [BUGS.md](./BUGS.md), and lifecycle impact with [PROJECT_PLAN.md](./PROJECT_PLAN.md).

The project owner retains final authority over API design, implementation, repository operations, and phase advancement.

ChatGPT may assist with planning, drafting, and evidence review.

Codex may inspect or modify the local repository only under explicit, bounded authorization.

Preparation or acceptance of this document authorizes no work by itself. Phase 01A backend changes, database troubleshooting, and API execution must remain within an explicit owner-authorized scope; one approved execution batch may cover all listed files and checks.

## P01B-KNOWLEDGE-SOURCE-MANAGEMENT-01 implementation evidence (2026-11-20)

Authenticated `knowledge_manager` accounts now have protected source-management contracts: `GET/POST /api/knowledge-manager/sources`, `GET/PATCH /api/knowledge-manager/sources/:id`, `GET /api/knowledge-manager/sources/:id/versions`, and `POST /api/knowledge-manager/sources/:id/submit`. The implemented creation format is deliberately limited to `office_verified_information`; it requires a title, issuing office, readable content, and an allowlisted official supporting-reference URL. Mutations require the source creator, while Admins, Students, demo identities, inactive users, and unauthenticated callers are rejected by the existing backend role/session guard.

Creation and edits produce non-public immutable draft versions. Submission changes only `draftStatus` to `pending_review` and records submitter/timing metadata; it does not approve, publish, chunk, embed, or activate content. Approval, rejection, reviewer assignment, and publication endpoints remain unimplemented.

## P01B-LEGACY-ADMIN-KNOWLEDGE-SECURITY-01 current API boundary

## P01B-OFFICE-MANAGEMENT-01 Admin Office contracts (2026-11-30)

All Office routes below require the existing `requireAdmin()` guard and real active, unexpired, non-revoked Admin authentication. Responses retain `Cache-Control: no-store`; no new public Office directory or account permission is introduced.

| Method | Path | Body/query | Successful response |
|---|---|---|---|
| GET | `/api/admin/offices` | Optional `query`: literal case-insensitive substring of name, at most 200 characters | 200 `{ items: Office[] }`, at most 100, including inactive Offices; ordered by collated name then UUID |
| POST | `/api/admin/offices` | Required `name`; optional `description`, `location`, `contactInformation` | 201 `{ office: Office }`; server assigns UUID, timestamps and active=true |
| PATCH | `/api/admin/offices/:id` | Nonempty subset of the editable fields above | 200 `{ office: Office }` |
| PATCH | `/api/admin/offices/:id/status` | Exactly `{ active: boolean }` | 200 `{ office: Office }`; Office record only |

Editable-field limits: name 200 characters, description 2000, location 300, public contact email/phone 254, website URL 2048. Fields must be strings without control characters; required name must remain nonempty after trimming. Contact keys are restricted to `email`, `phone`, `websiteUrl`; email requires valid syntax and website must be HTTP(S) without embedded credentials. Optional blanks are removed; `contactInformation` is replaced as an object, and `{}` removes it. `_id`, `id`, status on detail writes, timestamps, Office Code, role, and other unknown fields are rejected. Body limit is 12,000 bytes. Status writes accept only `active` with a strict Boolean.

Office output allows `id`, `name`, optional details/contact information, `active`, `createdAt`, `updatedAt`. Dates serialize as ISO strings; MongoDB `_id` is omitted. Malformed UUID/input returns 400, absent Office 404, collated duplicate name 409, unavailable/unexpected storage failure 503 with sanitized text. Unauthorized requests follow existing 401/403 behavior. No DELETE or assignment endpoint exists; unknown routes/methods return the standard Admin 404. Mutations have no automatic retry; after an ambiguous request failure, inspect/refresh the list before resubmission.

### P01B-OFFICE-OPTIONAL-WEBSITE-01 clarification (2026-11-30)

Office `contactInformation.websiteUrl` is optional on POST and PATCH. Omitted contacts on PATCH preserve existing values. Submitted contact objects replace existing contacts; an empty/whitespace website is omitted, and an empty resulting contact object removes the field. Include email/phone values that should remain when clearing a website. Nonempty URLs must pass existing HTTP(S) and credential-free URL validation. The Office form explicitly labels this input optional. Other field validation, Admin authorization, and status/uniqueness rules are unchanged.

### Preserved legacy knowledge restriction

The legacy `/api/admin/sources` family returns the standard Admin-route 404 for every method and subpath after Admin authentication. This retires its former catalog read, create, metadata edit, versions read, verify, unverify, archive, and refresh operations; no old route invokes ingestion, embedding, indexing, or publication. Unauthenticated and non-Admin callers remain rejected by `requireAdmin()`. The separate protected `/api/knowledge-manager/sources` draft and submission contracts above remain available to the exact manager role. Student-facing `GET /api/knowledge`, `/api/offices`, `/api/calendar`, document reads, and chat retrieval retain their existing eligibility filters. No independent approval/publication endpoint was added.


## P01B-OFFICE-ASSIGNMENT-01 endpoints (2026-11-30)

All `/api/admin/office-assignments` operations require existing backend requireAdmin authentication. GET accepts optional UUID `userId` and returns `{items}` capped at 100, active first then newest/UUID. POST accepts exactly `{userId,officeId}` UUID strings, returning 201 `{assignment}`; it assigns or atomically reassigns, with same-Office idempotence. POST `/api/admin/office-assignments/:id/end` accepts an empty object and returns 200 `{assignment}`, preserving already-ended history on repetition. Actor/status/timestamps cannot be submitted. Malformed input returns 400, missing assignment 404, ineligible parents or concurrency conflicts 409, unavailable transactions/storage 503. Standard no-store and rate-limit protections remain.

GET `/api/knowledge-manager/office` requires the exact Knowledge Manager guard and returns `{office: {id,name} | null}` for that account only; it exposes no other assignments. Office status deactivation and Manager account deactivation now end related active assignments in the same transaction. Existing role permissions, knowledge endpoints, and public Office-information retrieval remain unchanged. No request automatically grants office-scoped knowledge or concern access.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 Manager API behavior (2026-11-30)

Existing Manager source paths are retained: GET/POST `/api/knowledge-manager/sources`; GET/PATCH `/api/knowledge-manager/sources/:id`; GET `/:id/versions`; POST `/:id/submit`. Every path requires the exact backend Manager role and a current active account, active assignment and active Office. Source operations now run in a coordinated transaction through the Office-scoped service. Lists remain bounded at 100 after existing source-query filtering and return only the current Office's sources. Manager source DTOs include officeId. Create derives ownership server-side; body allowlists reject officeId on create/edit. Submit accepts only expectedRevision.

Cross-Office, legacy-unassigned and missing source detail/version/edit/submit lookups use the same 404 Source not found response. Same-Office creator/status/revision checks retain their existing errors and behavior. Missing active assignment/Office returns 403 with Admin-assistance guidance. Unavailable transactions or unexpected storage failure returns sanitized 503; transaction conflicts may return the existing sanitized 409. No publication or approval API was added. Public Student knowledge/chat/document paths and retired Admin knowledge endpoints are unchanged. GET `/api/knowledge-manager/office` remains the read-only assigned-Office identity endpoint.
