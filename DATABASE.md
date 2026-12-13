# TRAIL AI Desk — Database and Persistence Reference

## Private concerns collection and retention (2026-12-09)

Implemented a separate concerns collection through server/src/db/concern-store.mjs. Each record has a server UUID id; server-derived studentId/studentName; officeId/officeName snapshot; subject, supported category and private details; status/revision; ISO createdAt/updatedAt/closedAt; and embedded bounded reply/status events with author, role and timestamp. Submission and event retry references plus SHA-256 fingerprints stay internal. DTOs omit retry hashes, storage IDs and owner references; list projections omit body/history. Concern data is never a knowledge source/chunk or provider input.

Startup code creates unique id and (studentId, submissionKey) indexes, Student/Office creation-cursor indexes and expiresAt TTL expireAfterSeconds=0. expiresAt is a BSON Date, assigned only when a KBM closes a concern, exactly 90 days after closing as selected by the owner. API reads exclude expired records before eventual TTL deletion. Open records have no TTL date and remain until closed. The single-record TTL removes its embedded private replies/status history; no content-bearing audit copy or Admin activity-log capture is added. Backup/log/operator deletion is outside this mechanism and not verified.

Private operations require MongoDB transactions with majority write concern; no memory fallback. Transactions write concernRevision counters on active users and recipient/current offices plus the existing assignment scopeRevision, serializing access with deactivation/handoff. The active owner account and current assigned active KBM/Office are verified inside the transaction. A saved concern confirms storage by TRAIL only. No live Atlas write/index operation or migration was run in this checkpoint; earlier preview-only descriptions below are historical.

## Typed knowledge_sources destinations (2026-12-09)

New client-authored ordinary drafts save contentType=knowledge or university_information on the knowledge_sources root and each knowledge_versions metadata snapshot. Both modules share the existing collection, identifiers, Office scope and version/chunk lifecycle; no new collection, index, automatic backfill or live migration was added. A private edit or historical restore changes only the draft destination; public reads derive the destination from the exact active version snapshot until a separate eligible publication. Announcements continue using their dedicated collection.

Missing contentType remains compatible without writes: University information, Policies, Procedures and Requirements map to university_information; other non-announcement categories map to knowledge. Explicit types override category. Unsupported explicit types are not silently inferred. New inputs reject unsupported types, university types outside the four categories and typed ordinary entries masquerading as announcements. The compatibility rule classifies destinations only; it never grants verification or publication eligibility. API callers omitting the new field remain supported. Live Atlas persistence was not exercised; see TESTING.md.

## University Information uses existing knowledge records (2026-12-09)

University Information introduces no new collection, migration, index, backfill or duplicated content. The focused KBM editor uses existing Office-owned knowledge_sources and immutable knowledge_versions; eligible publication continues using the existing exact-version indexing/lifecycle workflow. Category values are University information (displayed as About USTP), Policies, Procedures and Requirements. Their matching is trimmed/case-insensitive in the UI; no stored legacy category is rewritten or inferred from text.

The Student board reads existing eligible public projections, including supported legacy records, and displays recorded publication/update dates. A new private title/category/content version cannot overwrite the public saved snapshot. Knowledge Base and the focused editor refer to the same source IDs/history; announcements retain their dedicated storage. Synthetic persistence/withdrawal/category checks passed; no live MongoDB save, index operation or durability verification was performed here.

## Dedicated Admin activity journal (2026-12-09)

Local implementation adds `trail_db.adminActivityLogs`, separate from users, password requests, knowledge, announcements and conversations. Each event has server UUID id, UTC ISO occurredAt/completedAt, actor {id,name}, fixed category/action, allowlisted target {type,id,userId,officeId,active,status}, outcome and responseStatus. Optional fields are omitted. Targets retain opaque internal references, not Student names, emails, ID numbers, passwords, reset URLs, hashes, raw requests or free-text explanations. Non-UUID identifiers are reduced to bounded SHA-256 references. The Admin viewer uses Asia/Manila for dates.

Startup requests unique {id:1}, chronological {occurredAt:-1,id:-1}, category and actor-id chronological indexes. Reads have a five-second query limit and fetch 21 documents to return 20 with a compound cursor. Initial and final journal writes request majority acknowledgment with five-second operation/write-concern limits. These definitions were exercised with injected stores, not applied to live Atlas by this checkpoint.

An unconfirmed intent is inserted before the existing business service runs; insertion failure blocks that operation. Result finalization is a separate conditional update, not a transaction spanning account/email/office services. A crash, dependency failure or lost acknowledgment can leave an unconfirmed record, and result-update failure does not replace a successful credential response. Rejected records describe returned client errors and do not certify rollback. Success describes a service response, including idempotent no-ops. Direct office/manager deactivation events summarize the parent action; existing assignment history retains cascade termination details.

No migration, historical backfill, automatic TTL, export, log deletion or tamper-proof storage is introduced. Database administrators can still alter data; production retention, backups and audit-review policy need separate approval. Live index creation, durable restart persistence and actual-user journeys remain Not Yet Verified. No live database operation ran here.

## Private Student conversations (2026-12-07)

Owner-authorized local implementation adds `trail_db.conversations`, separate from knowledge, announcements, versions, chunks and auth sessions. A document contains internal `_id`, server-derived `userId`, client conversation `id`, first-question `title`, ISO `createdAt/updatedAt`, `revision`, `messageCount` and embedded `messages`. Messages contain generated IDs, sender/text, server-produced citation/verification snapshots and a context-eligibility flag; account credentials and profiles are not copied into transcripts.

Startup defines unique `{userId:1,id:1}` and list `{userId:1,updatedAt:-1,id:1}` indexes. Successful exchanges are committed as one document before HTTP success. Existing documents use revision compare-and-set without upsert; competing writes return 409 and deleted conversations cannot be recreated by an already-prepared existing-thread write. Each conversation is capped at 100 messages and 1 MiB; students can start another conversation. Metadata pages contain 20 items with a compound cursor.

Logout revokes the auth session without deleting conversations. A new verified session for the same Student can load them; explicit owner deletion removes the selected document. No TTL or automatic retention deadline is introduced. A formal institutional retention/backup-erasure policy remains unresolved. No migration can recover previously discarded memory-only history. Live Atlas connectivity, physical index creation and durable logout/restart persistence remain Not Yet Verified here; startup and synthetic store/API checks are recorded in TESTING.md.

## Dedicated announcement collection (2026-12-07)

Owner authorized a dedicated `announcements` collection inside the existing `trail_db` database. New announcements created through the KBM manual workflow now store their source record in `announcements`; ordinary sources still use `knowledge_sources`. Both use the existing globally identified `knowledge_versions` and `knowledge_chunks` for immutable snapshots and publication-time retrieval. No separate database, copied public announcement record or binary attachment is introduced.

The Office transaction resolves an existing source's collection by its server identity and current Office. It routes edits, versions, publication, withdrawal, Trash, restoration and permanent-removal audit to that collection. Existing announcements in knowledge_sources remain supported in place, including existing drafts later classified as announcements. No live migration, move, copy, deletion or backfill was executed. Newly created announcements are separated; historical records are not claimed to have moved.

Catalog/retrieval reads both collections, applies existing exact-version and Asia/Manila gates, and rejects conflicting source IDs. Each source collection read is bounded to 500 and the associated version read to 1,000; Manager combined lists remain capped at 100. Versions and chunks keep their existing shared unique indexes. Normal connection initialization now requests announcement indexes `{officeId:1,lastUpdated:-1}` and `{category:1,isActive:1,verificationStatus:1}`; index setup was verified with mocks, not run against Atlas. Startup index initialization or the first successful new save will materialize the collection when the owner runs the backend against live storage. TESTING.md records evidence and limits.

This section supersedes the earlier shared-source collection design below while preserving its history.

## Manual KBM announcement metadata (2026-12-07)

`announcementTopic` is stored on `knowledge_sources` and in each new announcement version's immutable metadata snapshot. Supported values are `academic`, `student_services`, `events`, and `advisories`. Required-topic validation applies to new complete saves and publication. Public projection reads the active version's topic, preserving the previous release during private edits; restoration preserves the saved topic.

Older dated publications without a topic remain readable with a neutral label. Their historical snapshots remain viewable but cannot be restored until an authorized new version supplies the required topic through the draft editor. No stored historical topic is fabricated. No collection, index, migration, binary-file persistence or live database operation was added. Isolated tests cover persistence semantics using transactional memory doubles; live MongoDB durability remains unverified.

## Office announcement workflow (2026-12-07)

Announcements reuse `knowledge_sources`, `knowledge_versions` and publication-time `knowledge_chunks`. `category=Announcements` identifies the workflow within existing Office manual sources. Save writes required dateIssued/effectiveFrom/effectiveTo date-only strings into source metadata and the immutable version provenance snapshot. Issuing office name is read from the active assigned Office inside the existing parent/assignment transaction; officeId and actor remain server assigned. A later draft retains its own date snapshot while the public version retains its earlier dates and content until explicit republishing.

Publication/withdrawal use existing exact-version publication markers, revisions, actor/timestamp/reason history and local lexical indexing. Withdrawal retains versions/chunks but revokes public eligibility. Expiry and scheduling are computed on reads from the published version's inclusive Asia/Manila period; they do not rewrite isActive or publication.state at midnight. Manager announcementStatus is derived response data, not a stored lifecycle enum. History/restoration/Trash/permanent deletion continue through existing services; restored snapshots preserve saved dates.

No collection, index, binary-file storage, migration or backfill was added. Older undated announcements fail the new current-announcement eligibility rule without deletion or inferred dates. No live MongoDB connection or schema operation ran for this implementation; isolated fixture tests do not establish live durability.

## P01B-LIVE-MONGODB-HARNESS-01 (2026-12-03)

Implemented a standalone, opt-in harness under `server/acceptance/`; verified only with mocks. No MongoDB connection, service startup, collection/index creation, fixture insertion or cleanup was performed. This section supersedes the earlier DESIGN ONLY harness status, not the historical configuration results below. Production stores, schemas, indexes and Local/Atlas profiles are unchanged.

The harness fixes the acceptance data path to `C:\Users\Rensel\AppData\Local\TRAIL-Acceptance\P01B-LIVE-MONGODB-ACCEPTANCE-01\data`. Both the requested path and server-reported storage.dbPath must resolve to this same canonical Windows path; other directories, traversal and redirected junction/symlink targets are rejected. The directory must already exist through separately authorized preparation. Changing machines or paths requires a separately reviewed harness adjustment, not a command-line override.

Preflight uses only `hello`, `getCmdLineOpts` and `replSetGetConfig`, with bounded command timeouts. It requires the fixed direct URI/database, a writable primary, trailAcceptance01, a single localhost/127.0.0.1:27018 replica-set member, server port 27018 and bindIp=127.0.0.1. Missing permissions, incomplete identity evidence or any mismatch stops execution. Replica-set bootstrap and Windows service management are absent. URI identity alone is insufficient.

Scenarios require a second fixture-write opt-in and an empty trail_db, including any otherwise unknown collections. Identity is rechecked on the same client before the existing connectMongo index initializer and before fixtures. Every index definition requested by that initializer is compared with listIndexes results (including uniqueness, partial filters, TTL, collation and text weights). Index mismatch stops before fixture insertion; no index dropping, conflict repair or migration is attempted. Index creation can partially complete before a failure, as in normal startup; it is not represented as an atomic migration.

Fixtures use one runtime-generated run UUID, acceptance-only names, @example.test emails and leading-zero synthetic Student IDs. One Admin, two Students, two Managers and two Offices are created through existing provisioning/store paths. Passwords are generated in memory and never returned in reports; source versions/chunks/sessions retain their existing schemas. The non-secret manifest tracks exact collection/key/identifier tuples, including attempted inserts that may roll back. Version/chunk ownership is traceable through source IDs; this does not add a new database tagging field or collection. A controlled synthetic file is attached to an existing saved draft version before publication solely to exercise the retained file representation; no document upload API is introduced.

Lifecycle scenario deletion affects only the run's generated source IDs through existing Trash/permanent-removal methods. It is distinct from environment cleanup. No cleanup tool, dropDatabase, filesystem deletion or service stop operation is implemented. After a partial run, preserve evidence and obtain separate authorization to inspect or remove individually tracked fixtures. A terminal/process crash can interrupt evidence emission; the manifest is not a guaranteed durable journal and must never justify a broad cleanup.

Real server/driver compatibility, physical directory identity, indexes, BSON file decoding, transactions, concurrency and restart persistence remain NOT TESTED. A read-only persistence receipt checker is available for future approved use after another identity preflight; restarting processes is manual. Single-member acceptance does not establish production failover or availability.

## P01B-LIVE-MONGODB-CONFIG-01 (2026-12-03)

Implemented an acceptance-only configuration boundary, verified with injected clients only. No live database was started, contacted, initialized, seeded, migrated or cleaned. The required database name remains `trail_db`; isolation must come from a separate instance/data directory, not an alternate database name.

| Process setting | Required acceptance value |
|---|---|
| MONGODB_TARGET | local-acceptance |
| NODE_ENV | development; production/test/staging are rejected |
| MONGODB_URI | mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true |
| MONGODB_DATABASE | trail_db |
| PORT | 3001 |
| MONGODB_SEED_DEMO | false |
| KNOWLEDGE_DEMO_ENABLED | false |
| SOURCE_REFRESH_ENABLED | false |

Values above are strings. The two exact URI options may appear in either order; duplicate/extra/encoded options, credentials, fragments, missing database paths, localhost/IPv6/remote aliases, alternate ports and other replica-set names are rejected. Existing outer-whitespace trimming of URI/database settings is preserved. Provider settings under GEMINI_*, OPENAI_* and RESEND_* must be absent or empty, and NODE_OPTIONS must be cleared. The normal local target remains loopback:27017/rs0 in development; approved Atlas and unconfigured-mode behavior are unchanged.

Acceptance API startup uses an immutable validated configuration snapshot. Mongo initialization accepts the same explicit config, skips optional Atlas DNS configuration for acceptance, and cannot seed sample data under this target. Direct knowledge-store construction also cannot enable demo fallback under local-acceptance; persistence errors remain failures. Normal index definitions/collections are unchanged. A future accepted startup still creates the existing indexes, including partial unique active userId/officeId assignment constraints, so startup itself requires isolated database-write authorization.

Configuration validation proves the selected URI, not the identity/data directory of the running instance. Before any future application write or index initialization, verify the authorized process/data path, hello.setName=trailAcceptance01, writable-primary state and exact loopback endpoint. Do not use connectMongo() for the first read-only identity check because it initializes indexes. Replica-set bootstrap requires its own authorization and fresh-instance identity checks. The future controlled harness is design-only in TESTING.md; no fixture loader, automatic remediation or cleanup implementation is supplied here.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Implemented separate deletion contracts for historical private draft versions and whole private drafts in Trash. Existing knowledge_sources, knowledge_versions and knowledge_chunks collections, UUID identifiers, Office references and indexes remain; no migration, new collection or automatic hard-deletion schedule.

Individual version deletion removes the entire selected knowledge_versions document, including content, provenance snapshot, hash and embedded file bytes if present. It does not change any chunks, draftVersion, activeVersion, version or draftVersionNumber. It increments source revision and updates lastUpdated, retaining metadata.versionDeletionHistory events containing only {versionId,version,deletedBy,deletedAt}. Surviving version numbers remain unchanged, and later saves continue from the existing counter. No recoverable deleted-version snapshot or content hash is stored in the audit. Ordinary source detail exposes this minimal history to the authorized Office Manager.

Eligibility is deliberately conservative: manual Office source, draftStatus=draft, verificationStatus=pending_verification, isActive=false, version=0, a UUID current draftVersion, no activeVersion/publication/permanentRemoval/contentHash/submission/verification evidence and no nonempty or malformed publication history. All saved versions must be identifiable private draft/archived_draft records with isActive=false and no submission/publication markers. The current version must exist. Individual deletion additionally requires no Trash and no target-linked chunks or prior lifecycle/audit reference. Unknown legacy state or previous publication/submission is not erased by these draft endpoints.

Whole-draft deletion additionally requires a valid Trash timestamp. All source-linked chunks must be provably draft-only and reference that source's saved versions; publication generations or unknown version links block cleanup. One transaction deletes every exact-source version/chunk and replaces the source with {_id,officeId,revision,permanentRemoval:{state:complete,kind:private_draft,removedBy,removedAt,reason,versionDeletions?}}. Optional versionDeletions preserves earlier validated minimal version-deletion events, not snapshots. Existing trash/publication metadata and institutional content are removed. Completed tombstones cannot be restored through normal APIs.

Knowledge timestamps remain ISO strings. Deletion eligibility scans at most 1001 version/chunk records and rejects histories over 1000; malformed audit or publication evidence fails closed. Minimal version-deletion history is capped at 1000 events; no automatic truncation. Audit events accept only UUID version/actor identifiers, positive version numbers and valid timestamps. Retention remains indefinite pending an approved policy. Backups, logs, provider copies and previously returned responses require separate retention/purge handling.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

The owner-authorized permanent-removal workflow is implemented for Office manual sources with an existing published/unpublished publication bound to activeVersion and a generation. It does not enroll unassigned legacy sources or private/Trash drafts. No new collection, index, startup migration or automatic purge schedule was introduced.

knowledge_sources now supports permanentRemoval. Phase 1 retains the original document temporarily, writes isActive=false, publication.state=unpublished and permanentRemoval={state:pending,requestedBy,requestedAt,reason,generation}, and increments revision. Phase 2 transactionally deletes ALL knowledge_versions and knowledge_chunks with sourceId exactly equal to this source's UUID, verifies no linked rows remain, and replaces the source wholesale with {_id,officeId,revision,permanentRemoval:{state:complete,removedBy,removedAt,reason,generation,requestedBy?}}. requestedBy is retained only when the completing Manager differs. Knowledge timestamps remain ISO strings, matching existing sources. The _id tombstone preserves source identity and minimal accountability; title, provenance URLs, metadata, file bytes, content, content hashes, publication history and source snapshots are not retained in it. Publication-specific persisted content exists in those same version/chunk collections; the independent legacy knowledge collection is not a publication mirror and is left untouched.

Reasons are restricted to invalid_information, unauthorized_information or officially_withdrawn; no free-text institutional content is accepted into the removal audit. Completed tombstones are excluded from Manager lists/detail/history and Student retrieval. Pending removal is represented by a content-free management stub with current revision/reason/generation; history returns [], version detail and mutations are blocked. No audit TTL is introduced; minimal audit retention duration still requires an approved policy. Failed cleanup retains the revoked original and rows temporarily, not a false completed-removal claim.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Implemented direct Office publication for the existing office_verified_information format. Existing knowledge_sources UUID/officeId, revision, activeVersion and version remain authoritative. The source now stores publication: { state: published|unpublished, versionId, generation, indexGeneration, publishedBy, publishedAt, chunkCount, unpublishedBy?, unpublishedAt?, reason? }. Legacy unpublication records omit unknown historical publication actors/dates rather than fabricating them. metadata.publicationHistory retains action, actorId, timestamp, exact version, generation where applicable, revision, previous lifecycle state and unpublication reason. History is capped at 1000 retained events with space reserved for unpublication; further transitions require authorized retention review, never automatic truncation.

Publication reads the exact knowledge_versions document and its saved metadata/contentHash. It does not alter historical version content, authorship or original submission metadata. It inserts/verifies local knowledge_chunks and swaps activeVersion in one Office transaction. Each chunk has publicationGeneration identifying the immutable index generation. Source publication.generation identifies this release; indexGeneration binds the matching chunk rows. Republishing a previously indexed identical version verifies and reuses its complete index generation with a fresh release generation, preserving the existing unique (versionId,index) index. No collection/index migration or startup backfill was added. Failed transactions leave the previous source/index state intact.

Private saves only advance draftVersion/draftVersionNumber/revision. Publication clears draftVersion and draftStatus; the Manager may explicitly open a private revision. Unpublication retains activeVersion as historical evidence but sets isActive=false and publication.state=unpublished, restoring a private draft pointer when needed. Stale chunks remain stored and ineligible. Retention/physical cleanup and permanent deletion require a later checkpoint. Existing legacy verified records without publication metadata retain their original retrieval gate.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Current Office authority policy supersedes the earlier shared-Office and creator-only checkpoint descriptions below. officeAssignments retains its existing fields, UUIDs, BSON Dates and inactive history. Add a partial unique { officeId: 1 } index with partialFilterExpression { status: 'active' }; retain the equivalent unique userId index, unique id and roster/history indexes. Zero active assignments is allowed. No collection, account, source ownership or version migration is performed by this checkpoint.

Before assignment index creation, read-only aggregation checks active userId and officeId duplicates. A conflict stops startup with ASSIGNMENT_INTEGRITY_CONFLICT; index creation/privilege/definition errors stop with ASSIGNMENT_INDEX_SETUP_FAILED. The client closes and no demo fallback bypasses enforcement. Runtime assignment and knowledge operations also reject ambiguous legacy relationships. Index creation remains necessary to enforce the invariant across processes; application checks are supplementary.

Deployment prerequisite (NOT EXECUTED): in an independently authorized maintenance window, stop concurrent assignment writers; inspect duplicate active userId/officeId groups privately; have the owner select the valid relationship; explicitly approve ending each excess relationship through audited administrative remediation, preserving IDs and inactive history. Do not guess the winner, delete records or rewrite source officeId/createdBy. If startup is blocked, remediation requires a separately approved maintenance operation rather than bypassing the index. Recheck both groups, verify compatible index definitions/privileges, then restart and verify both partial unique indexes. A concurrent writer can still make index creation fail; that failure is fail-closed, not an instruction to retry automatically.

Knowledge belongs to stored officeId. The single currently assigned active Manager can manage eligible inherited drafts and Office Trash. createdBy, prior version authors, submission evidence and trashHistory actors remain provenance. Editing creates a version attributed to the current actor without replacing source.createdBy. Legacy sources without officeId remain inaccessible through Manager scope; no automatic ownership inference.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

knowledge_sources now uses optional deletedAt (ISO timestamp string, matching knowledge timestamps) and deletedBy (users.id UUID). Null/missing deletedAt means active. Draft/review statuses are unchanged. metadata.trashHistory retains ordered { action: trashed|restored, actorId, at, revision } events in the existing source document; restore clears current deletion fields while retaining these events. Each transition increments revision; source/Office IDs, version documents, chunks and published pointers remain unchanged. No new collection, index, migration, TTL or automatic deletion. Existing Office queries are reused; Trash returns at most 100 creator-owned records sorted by deletedAt descending and _id ascending. Retention is indefinite pending an approved policy. Embedded history is capped at 1000 events, reserving a final restore event; further trashing requires a future retention decision, never truncation. This is retained operational evidence, not a tamper-proof audit system.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

New Manager draft saves snapshot editable metadata and supportingReferenceUrl in the existing knowledge_versions.metadata object. Existing content, sourceId, version, UUID identifiers and source revision/draftVersion pointers are reused; no collection/index migration. Historical viewing never substitutes current source metadata for missing historical metadata. Older versions without a complete saved provenance snapshot remain view-only. Restoration increments revision and draftVersionNumber, creates one fresh non-active draft version, and leaves all previous version documents and activeVersion unchanged. Optional fields absent from the snapshot are cleared rather than inherited from the newer source.

**Project:** TRAIL AI Desk  

`managerPasswordResetRequests` stores manager requests separately from legacy `passwordResetRequests`, preserving the `studentId` meaning and existing Student indexes. Manager requests reference the internal User UUID with `managerId`; a unique pending manager index and retention TTL index apply. Approval updates the account and request in one transaction. No plaintext credential is stored.
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active persistence reference; current modernization pending owner acceptance  
**Phase 00 status:** Closed — **READY WITH DOCUMENTED LIMITATIONS**  
**Current phase:** Phase 01A — backend and MongoDB work ongoing; completion not established  
**Originally prepared:** November 4, 2026  
**Last updated:** November 8, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** [DECISIONS.md](./DECISIONS.md)  
**Development roadmap:** [PROJECT_PLAN.md](./PROJECT_PLAN.md)  
**Implementation reference:** [IMPLEMENTATION.md](./IMPLEMENTATION.md)  
**API reference:** [API.md](./API.md)  
**Provenance:** Recovered from the P00-E4 clean backup and modernized under the current documentation checkpoint; recovery is not evidence of prior repository acceptance or operational success.

## 1. Purpose and scope

This document defines the approved persistence requirements and a provisional logical data architecture for TRAIL AI Desk.

Use it as the controlled reference for persistence obligations, nonsecret database-configuration evidence, operational limitations, and future verified data architecture. It is not a secret store, a substitute for [IMPLEMENTATION.md](./IMPLEMENTATION.md), or proof that MongoDB is connected.

It addresses:

- Historical MongoDB implementation evidence and current verification limits.
- Database connectivity, persistence, and failure-handling expectations.
- The three distinct application roles.
- Institutional source registration, provenance, and exact-version review.
- Knowledge-base retrieval eligibility and citation traceability.
- The external AI and embedding approval boundary.
- Memorandum date and reporting-period requirements.
- Private, durable student concerns.
- Auditability, retention, indexes, and future verification.
- Dependencies between database design and backend APIs.

This is a controlled persistence reference. It does not authorize database connections, migrations, collection creation, or repository modifications.

## 2. Authoritative references and evidence classifications

The governing references are:

1. Original October 2026 SRS.
2. `REQUIREMENTS_TRACEABILITY.md`.
3. Approved P00-D decisions in `DECISIONS.md`.
4. `PROJECT_PLAN.md`.
5. `IMPLEMENTATION.md`.
6. `APP_FLOW.md`.
7. Applicable accepted historical inspection evidence.

The following classifications must be preserved:

| Classification | Meaning |
|---|---|
| Historical evidence | Previously inspected or documented behavior |
| Approved requirement | An original SRS obligation or later approved decision |
| Proposed logical record | A conceptual persistence responsibility, not an existing MongoDB collection |
| Open design detail | A technical choice awaiting authorization |
| Owner-reported configuration | A nonsecret deployment fact supplied by the owner but not established by runtime evidence |
| Observed diagnostic result | A bounded observation that does not by itself establish root cause or operational readiness |
| Not verified | Current execution evidence is insufficient |
| Verified operational | Current authorized execution demonstrates the relevant behavior |

A proposed record or field in this document must not be presented as an existing database schema.

## 3. Current database baseline

### 3.1 Historical architecture

Earlier project evidence identifies:

- A Node.js backend using native HTTP handling.
- MongoDB-oriented service and persistence logic.
- Authentication-related data handling.
- Institutional knowledge sources and version metadata.
- Retrieval-related content or metadata.
- Administrative knowledge-management operations.
- Temporary local demonstration functionality.

The actual current database structure has not been independently revalidated for this documentation checkpoint.

### 3.2 Operational uncertainty

The approved Atlas target is host `cluster1.9duxxbp.mongodb.net`, application database `trail_db`, and database username `trail_db`. Under `P01A-MONGODB-CONFIG-FIX-01` on 2026-11-09, the privately loaded effective configuration passed fixed-output validation for those identifiers without exposing secret values. The checkpoint's single isolated read-only connection attempt reported `ATLAS_PING=FAIL` and `CLIENT_CLOSE=PASS`; no raw error category was collected, so the cause is not established. An earlier diagnostic separately reported `ECONNREFUSED`, which also remains non-conclusive.

**Approved Atlas database users (owner-reported team approval, recorded 2026-12-13):** `trail_db` and `edjill`. This supersedes the single-username target above; the validator rejects every other username, and the host, database, protocol, and password checks are unchanged. These are identifiers only; never record their passwords or connection URIs.

The following remain unverified:

- Successful live MongoDB connection.
- Successful live connection using the validated `trail_db` target.
- Authorized database access.
- Functional database reads and writes.
- Persistence after service restart.
- Actual collection and index inventory.
- Real account and session persistence.
- Complete institutional approval history.
- Durable student concern storage.
- Backup and restoration behavior.

Historical code and earlier passing tests do not establish that these capabilities currently work.

### 3.3 Current infrastructure checkpoint

Phase 00 closed **READY WITH DOCUMENTED LIMITATIONS**. Phase 01A — MongoDB Connection and Troubleshooting — is ongoing under bounded owner approvals.

Its commands, access permissions, test environment, and execution boundaries must be defined by the applicable owner-authorized checkpoint. A coordinated approved batch may cover all listed operations without separate per-file approval.

This document records current evidence and obligations but grants no additional Phase 01A authority.

## 4. Persistence architecture principles

The intended persistence design must support:

1. Durable records for workflows requiring persistence.
2. Backend-controlled access.
3. Distinct identity and role assignments.
4. Traceable institutional source provenance.
5. Distinct immutable or reliably versioned submitted content.
6. Independent approval decisions associated with exact versions.
7. Retrieval restricted to approved and otherwise eligible content.
8. Prevention of unapproved external provider processing.
9. Private student concern storage.
10. Meaningful audit and retention controls.
11. Accurate error handling when storage is unavailable.
12. Reliable recovery from interruptions and retries.

Actual schema organization, data-access libraries, consistency mechanisms, and transaction boundaries require later verification and approval.

## 5. Proposed logical data domains

The following table describes conceptual data responsibilities, not confirmed physical collections.

| Logical domain | Information responsibility | Approved boundary |
|---|---|---|
| User identity | Registered account identity and authentication references | Protect credentials and account data |
| Role assignment | Student, Admin, or Knowledge-Base Manager authorization | Exactly three distinct application roles |
| Session and recovery | Authentication/session and password-recovery state where persistent storage is required | Secure expiry and revocation |
| Institutional source | Official origin, source identity, and submission context | Official issuing-office provenance |
| Source version | The exact content submitted for review | Changed content requires new approval |
| Review decision | Approve/reject outcome and independent reviewer evidence | No self-approval |
| Ingestion state | Processing eligibility, progress, and outcomes | Pending content excluded from external AI |
| Retrieval material | Eligible passages and related metadata | Approved-version association |
| Memorandum metadata | Official dates, issuing office, reporting information | Asia/Manila period support |
| Student concern | Protected submission and durable outcome | Not part of public knowledge retrieval |
| Audit history | Relevant actor, event, version, and decision evidence | Privacy-aware access and retention |

These domains may ultimately be represented by multiple collections, embedded documents, or other approved database structures.

No exact collection names or physical relationships are specified here.

## 6. User identity and role persistence

**Relevant requirements:** FR-001–FR-005, FR-024, FR-030; NFR-007–NFR-009.  
**Approved decision:** D-002.

The system must support exactly three application roles:

1. Student.
2. Admin.
3. Knowledge-Base Manager.

Persistence must support reliable server-side evaluation of a user's authorized role.

### Required properties

- Stable user identity sufficient for authentication and auditing.
- Secure credential handling.
- Controlled role assignment and provisioning.
- Account-status handling where required.
- Appropriate session and recovery state.
- Revocation and authorization checks.
- Separation of reviewer and submitter identity.

The Knowledge-Base Manager cannot merely be an Admin label displayed in the frontend.

### Current implemented three-role account records

Current source evidence uses the `users` and `authSessions` collections in the validated `trail_db` target.

The implemented `users` account shape includes `id`, normalized `email`, `name`, `role`, salted-scrypt `passwordHash`, `active`, `credentialVersion`, and `createdAt`, with optional password-recovery fields. The canonical third-role value is `knowledge_manager`; it uses the same account document and credential fields rather than a separate profile or authentication collection. Newly provisioned Students also receive the embedded `studentProfile.studentIdNumber` string. Newly provisioned Students and Knowledge-Base Managers receive `mustChangePassword: true`. Existing account and session references continue to use `users.id`. Role-specific list queries return at most 100 records with explicit safe projections.

The `authSessions` shape stores a SHA-256 bearer-token hash, `userId`, `credentialVersion`, `createdAt`, and `expiresAt`. The plaintext bearer token and generated initial Student password are not stored by these paths.

Unique indexes on `users.id` and `users.email` protect account identity and duplicate email registration. A partial unique index on `users.studentProfile.studentIdNumber` enforces uniqueness for records that contain a string value while allowing existing accounts without that field to remain unchanged. A TTL index on `authSessions.expiresAt` provides cleanup while authentication still performs an explicit expiry check.

Completing the initial password change for a Student or Knowledge-Base Manager atomically replaces the salted-scrypt hash, clears `mustChangePassword`, records `passwordChangedAt`, and increments `credentialVersion`. The version increment invalidates every session created with the temporary credential. Successful Student completion through the existing password-reset flow also clears the initial-change requirement.

Admin-controlled Student deactivation and reactivation reuse the existing `active` field. A real status transition changes only `active` and increments `credentialVersion`, invalidating all earlier sessions without deleting them. The UUID, Student ID, email, password hash, and `mustChangePassword` value remain unchanged. Repeated requests for the current state are idempotent and do not increment the version again; inactive records continue reserving their unique email and Student ID.

Admin-controlled Knowledge-Base Manager deactivation and reactivation follow the same non-destructive `active`/`credentialVersion` pattern while filtering strictly on `role: knowledge_manager`. The original UUID, email, password hash, and pending initial-password requirement are preserved, and unique email registration continues to reserve inactive accounts.

The implemented `passwordResetRequests` collection stores only assistance metadata: `id`, `studentId`, `requestedAt`, `status`, a retention-expiry timestamp, and resolution metadata. Student name and email are read from the authorized `users` record for the Admin response; plaintext temporary passwords, password hashes, reset tokens, and token hashes are not copied into this collection.

Admin approval uses one MongoDB transaction across `users` and `passwordResetRequests`. The transaction requires a pending request and an active Student, replaces the salted-scrypt password hash, sets `mustChangePassword: true`, increments `credentialVersion`, clears any older reset-token fields, and then marks the request handled. A failure aborts both writes, while dismissal changes only request metadata.

Indexes provide unique request IDs, deterministic request ordering, one pending record per Student, and TTL deletion using `retentionExpiresAt`. New records use the bounded `PASSWORD_RESET_REQUEST_RETENTION_DAYS` configuration with a 30-day default and an accepted range of 1–365 days. Exact institutional retention approval remains an operational governance requirement.

### Remaining open design questions

- Whether and how account identifiers connect to university identity systems.
- Role-change audit requirements.
- Knowledge-Base Manager audit policy and the final permission matrix for source mutations.
- Institution-approved Student ID format and validation policy; this checkpoint treats the value as a required opaque string of 1â€“50 characters and preserves leading zeros.
- Controlled adoption or backfill policy for existing Student accounts without Student IDs; no automatic backfill is implemented.

No integration with confidential university student-record systems is authorized or assumed.

## 7. Institutional source records and provenance

**Relevant requirements:** FR-025–FR-032, FR-035; NFR-005–NFR-006.  
**Approved decisions:** D-003, D-004, D-010.

Institutional source persistence must preserve enough evidence to identify the officially originating information.

### Conceptual source information

Potential data responsibilities include:

- Official originating university office.
- Official webpage, document, or other authorized source reference.
- Source type.
- Submission identity.
- Submission time.
- Source metadata relevant to student display.
- Supporting references.
- Current eligibility and withdrawal context.
- Associated version history.

These are conceptual information categories, not approved field names.

### Official authority boundary

The university issuing office must officially approve and publish the information before it is treated as an institutional source eligible for TRAIL's approval workflow.

An authorized Admin or Knowledge-Base Manager may submit the information into TRAIL.

The official issuing office does not need a separate application account.

Database storage of submitted content is not proof of official publication or Knowledge-Base Manager approval.

### Manual entries

Each manual institutional entry requires:

1. An issuing university office.
2. An independent official supporting reference or verifiable official provenance.

Missing required provenance must prevent approval and retrieval.

## 8. Exact source version identity

**Relevant requirements:** FR-031–FR-035; NFR-012.  
**Approved decisions:** D-005, D-010.

Every content version that requires review must be identifiable separately from earlier versions.

### Mandatory invariants

- Approval applies only to the exact reviewed version.
- Changed content must receive renewed review.
- A later version must not inherit approval solely from an earlier one.
- Earlier approved material may remain eligible only while valid and not officially withdrawn or superseded.
- Historical decisions must remain attributable to the version they concerned.
- Retrieval material must retain its version association.

### Proposed technical considerations

Future design should assess:

- Stable source and version identifiers.
- Reliable content-change detection.
- Content fingerprints or integrity metadata.
- Version immutability or equivalent change safeguards.
- Revision sequencing.
- Concurrency and stale-review protection.
- Supersession and withdrawal history.

No content-hashing algorithm, identifier format, schema field name, or locking mechanism is approved by this document.

## 9. Independent review and approval persistence

**Relevant requirements:** FR-030–FR-035; NFR-007, NFR-012.  
**Approved decisions:** D-002, D-003, D-005, D-010.

Institutional knowledge review must support:

1. The exact submitted version.
2. The submitter's identity.
3. An eligible Knowledge-Base Manager reviewer's identity.
4. A decision on that version.
5. Relevant decision timing and history.
6. Reliable visibility of the resulting eligibility state.

The reviewer must be a different person from the submitter for the same submission.

### Required negative controls

- Student approval attempts must fail.
- Unauthorized Admin approval attempts must fail under the approved separation-of-duties model.
- A submitter's attempt to approve their own version must fail.
- An approval attempt against a stale or changed version must not silently apply to another version.
- Missing required official provenance must prevent approval.
- A rejected version must not become retrievable through an inconsistent state.

### Consistency considerations

The design must prevent a mismatch where a review decision succeeds but corresponding retrieval eligibility or audit history is falsely reported.

The use of transactions, atomic updates, optimistic concurrency, or another mechanism is an open implementation choice.

## 10. Source lifecycle and eligibility

The following conceptual lifecycle supports the approved governance model:

1. Official information is established by its issuing office.
2. Source and exact version are submitted.
3. Version is staged for internal validation.
4. Independent review takes place.
5. The version is approved or rejected.
6. Approved material may become eligible for permitted downstream processing.
7. Withdrawn, superseded, expired, or otherwise ineligible material is excluded from retrieval.
8. A changed version is staged and reviewed independently.

The exact lifecycle state names and transitions remain open technical design details.

### Eligibility rules

Student retrieval must evaluate the relevant version's current eligibility.

Approval status alone may be insufficient if a record has expired, been withdrawn, or otherwise lost eligibility.

Cached responses, search indexes, or derived documents must not bypass current eligibility controls.

## 11. Ingestion, embeddings, and derived records

**Relevant requirements:** FR-007–FR-012, FR-027, FR-031, FR-034, FR-036.  
**Approved decision:** D-006.

The system may require durable processing state for source extraction, chunking, embeddings, retrieval indexing, or background work.

### Mandatory processing gate

**Pending, rejected, or otherwise unapproved institutional source content must not be sent to external AI generation or embedding providers before approval of the exact version.**

This restriction applies to:

- New submissions.
- Uploaded documents.
- Manual entries.
- Changed webpage content.
- Source refreshes.
- Retries.
- Delayed or background processing jobs.

### Derived-material requirements

Where derived content is stored, future design must preserve associations with:

- The originating approved source.
- The exact eligible version.
- The relevant passage or chunk.
- Processing status and error evidence where needed.

An approved version becoming withdrawn or otherwise ineligible must not remain available indirectly through derived indexes or stale retrieval outputs.

### Open implementation details

- Exact internal preprocessing sequence.
- Background job storage and retry strategy.
- Provider-call orchestration.
- Derived-index invalidation.
- Embedding and search technology.
- Idempotency and interruption recovery.

The proposed technical architecture must be reviewed before implementation.

## 12. Retrieval metadata and citation provenance

**Relevant requirements:** FR-007–FR-011, FR-032–FR-035; NFR-005–NFR-006.  
**Approved decision:** D-007.

Institutional retrieval must preserve sufficient provenance to associate displayed claims with their supporting evidence.

### Conceptual metadata

Potential requirements include:

- Institutional source identity.
- Exact approved source version.
- Relevant supporting content.
- Official origin or issuing office.
- Appropriate publication or effective date.
- Eligibility or validity context.
- Source reference for citation display.

### Verification boundary

Retrieval metadata alone does not prove citation correctness.

Claim-level evaluation must establish that the cited material substantively supports the answer.

The database must not make unapproved or private records retrievable simply because they are technically indexed.

## 13. Memorandum and announcement persistence

**Relevant requirements:** FR-017–FR-019.  
**Approved decision:** D-008.

The intended system must support approved memoranda and announcements for a selected reporting period, including the current week.

### Required information responsibilities

Appropriate records must retain:

- The issuing office.
- The relevant official source.
- Applicable dates.
- The associated approved content or source version.
- Eligibility and validity information.

### Date handling

Period interpretation must support Asia/Manila.

The design must distinguish applicable date concepts rather than silently treating all dates as interchangeable.

Possible date concepts include:

- Publication date.
- Effective date.
- Reporting-period relevance.

The exact period-selection options, week-boundary convention, and date interpretation rules require later approval.

Storing timestamps consistently and converting for Asia/Manila presentation is a potential implementation approach, not an approved physical storage specification.

### Missing results

An empty query for a selected period means no matching approved records were found within TRAIL's available knowledge base. It does not prove that the university issued no memorandum.

## 14. Student concern persistence and privacy

**Relevant requirements:** FR-020–FR-023, FR-036; NFR-009.  
**Approved decision:** D-009.

Student concern submissions must eventually use private, durable backend persistence.

### Required properties

- Authenticated and appropriately authorized submission.
- Required-field validation.
- Durable storage of accepted submissions.
- Protection against unauthorized reads and changes.
- Accurate submission confirmation.
- Duplicate-submission safeguards.
- Appropriate retention and deletion controls.
- Truthful status updates.

### Confirmation semantics

The persistence model must distinguish:

1. Submission received for processing.
2. Submission successfully saved by TRAIL.
3. Official acknowledgement by an authorized university office.
4. Official resolution through an authorized workflow.

A record existing in the TRAIL database does not automatically establish official office receipt.

### Data separation

Student concern content must not enter the public institutional knowledge base or student-facing RAG retrieval.

Concern information must not be sent to an external AI provider merely because institutional-source processing uses that provider.

### Open details

- Exact concern form fields.
- Authorized office access and routing.
- Retention periods.
- Attachment policy.
- Duplicate-detection rules.
- Acknowledgement and resolution responsibility.
- Whether any student-facing tracking history is required.

These details require separate owner-approved specification.

## 15. Audit, version history, and retention

**Relevant requirements:** FR-032–FR-035; NFR-006, NFR-009, NFR-012.  
**Approved decision:** D-010.

The data architecture must support meaningful accountability for institutional governance.

### Required audit responsibilities

Appropriate history should establish:

- Who submitted a source version.
- Which version was reviewed.
- Who reviewed it.
- What decision was recorded.
- When relevant actions occurred.
- Why or how eligibility changed, where applicable.
- Which version supported institutional retrieval at a relevant point in time.

### Audit protection

Audit information must not become an unrestricted source of personal information.

Access should be controlled, and audit integrity should be protected against unauthorized alteration.

### Retention

Specific retention periods, archival rules, deletion procedures, and access permissions remain open implementation decisions.

Retention design must consider student concern privacy separately from institutional knowledge-source history.

## 16. Data consistency and concurrency

Future authorized implementation must assess consistency in workflows where multiple events can occur.

Examples include:

- Two reviewers acting on the same version.
- A source changing during review.
- A background job starting after a version is withdrawn.
- A retry occurring after a concern was already saved.
- A session being revoked while a protected request is pending.
- A source being superseded while a retrieval request is in progress.

The required behavior is to preserve authorization, exact-version identity, and truthful outcomes.

The specific consistency tools—transactions, conditional updates, unique constraints, or other mechanisms—remain proposed options pending inspection and approval.

## 17. Indexes and database performance

A database implementation may require indexes supporting:

- Account identity and controlled lookup.
- Source identity and version history.
- Pending review identification.
- Source approval and eligibility filtering.
- Time-bounded memorandum retrieval.
- Authorized concern access.
- Audit event retrieval.
- Safe deduplication or idempotency.

This is a list of workload requirements, not an approved physical index inventory.

Exact indexes, uniqueness rules, query plans, and performance measurements require current database evidence and approved design.

Index creation is not authorized through this document.

## 18. Database security and privacy

**Relevant requirements:** FR-036; NFR-007–NFR-009.

The approved architecture requires appropriate protection of:

- Credentials and account data.
- Authentication and recovery state.
- Role assignments.
- Institutional review decisions.
- Private student concerns.
- Configuration secrets.
- Audit history.
- Provider-related data.

Future implementation should verify:

- Server-side authorization on database-backed operations.
- Secure secret handling.
- Appropriate least-privilege database credentials.
- Input validation.
- Protected network access.
- Sensitive-data minimization.
- Privacy-aware logs.
- Backup access controls.
- Appropriate retention and deletion.
- Isolation of public institutional information from private data.

This document does not assert present compliance with Republic Act No. 10173 or any completed production security certification.

## 19. Database errors, availability, and recovery

**Relevant requirements:** NFR-004, NFR-007.

The application must communicate storage-dependent failures accurately.

Examples include:

- Database connection unavailable.
- Database operation rejected.
- Persistence not confirmed.
- Duplicate or conflicting operation.
- Temporary service interruption.
- Incomplete background processing.

### Required behavior

- Do not report an operation as saved before the backend can substantiate its completion.
- Do not convert a database failure into an apparent successful demo response.
- Do not claim official concern receipt when a database write merely succeeded.
- Avoid disclosing secrets or internal sensitive details in client errors.
- Preserve safe retry and recovery behavior.

### Future verification

Later authorized work should establish connection handling, write durability, restart recovery, failure reporting, and backup/restore behavior.

Current diagnostic evidence includes the earlier `ECONNREFUSED` result and the 2026-11-09 isolated attempt that passed sanitized configuration and database-target validation but returned `ATLAS_PING=FAIL`. Neither result establishes a root cause or a successful database operation. The repair now rejects missing, legacy, or mismatched live database configuration before initialization and does not convert a configured live connection failure into demo startup.

## 20. MongoDB inspection and verification register

This register separates owner-reported configuration, observed diagnostics, and verified operational evidence.

| Evidence item | Evidence class | Current observation | Limitation |
|---|---|---|---|
| MongoDB deployment target | Owner-approved configuration and source-validated policy | MongoDB Atlas | Deployment accessibility and successful backend use remain unconfirmed |
| Atlas host | Sanitized effective-configuration validation | `cluster1.9duxxbp.mongodb.net` | The isolated ping failed, so successful resolution and connection are unconfirmed |
| Intended database name | Source and test evidence | `trail_db` is required explicitly; legacy names are rejected | No successful live database operation has been observed |
| Database username | Sanitized effective-configuration validation | `trail_db` | Identifier only; never record its password or private URI |
| Environment keys | Owner-reported configuration | `MONGODB_URI`, `MONGODB_DATABASE` | Values and connection strings must not be recorded here |
| Prior Atlas diagnostic | Observed diagnostic result | Failed with `ECONNREFUSED` | Root cause is not conclusively determined |
| `P01A-MONGODB-CONFIG-FIX-01` isolated check, 2026-11-09 | Executed fixed-output validation and one read-only attempt | `CONFIG_VALIDATION=PASS`; `DATABASE_TARGET=PASS`; `ATLAS_PING=FAIL`; `CLIENT_CLOSE=PASS` | No retry, write, bootstrap, index creation, or root-cause diagnostic was performed |
| Backend connection entry point | Source evidence found | `server/src/db/mongo.mjs` uses the shared validator before `MongoClient` initialization | Successful runtime connection remains unverified |
| Backend connection and authentication | Not verified | No confirmed success | Atlas reachability, credentials, TLS, and database selection remain unverified |
| Actual collections | Not verified | No current accepted inventory | Requires authorized database/implementation evidence |
| Actual document schemas | Not verified | No current accepted schema evidence | Conceptual records below are not physical schema proof |
| Actual indexes and constraints | Not verified | No current accepted inventory | Requires authorized database evidence |
| Current data-access library and configuration | Source and test evidence found | MongoDB Node.js driver with shared explicit-target validation in `server/src/config.mjs` | Driver configuration tests do not establish live connectivity or persistence |
| Read/write persistence | Not verified | No confirmed operation | Requires authorized persistence checks |
| Persistence after restart | Not verified | No confirmed operation | Requires authorized restart/durability checks |
| Authorization through persistence services | Not verified | No accepted end-to-end evidence | Requires positive and negative three-role tests |
| Backup and restore | Not verified | No accepted evidence | Requires an approved recovery procedure and test |

No credentials, private connection strings, or secret values should be written into this register.

A future verified result should include the approved checkpoint, environment, observation, result, date, and limitations.

## 21. Database-to-API integration responsibilities

The backend API is responsible for enforcing the approved rules before or while performing persistence operations.

It must not depend on the frontend as the sole authority for:

- Authentication and RBAC.
- Submitter/reviewer separation.
- Version-specific eligibility.
- Approval-before-external-processing.
- Concern confidentiality.
- Source provenance validation.
- Accurate confirmation semantics.

`API.md` describes the conceptual operation contracts.

`DATABASE.md` describes the corresponding persistence obligations.

Neither document authorizes the other to invent current implementation details.

## 22. Requirement and decision mapping

| Data responsibility | Applicable references |
|---|---|
| Authentication, account and session records | FR-001–FR-005, NFR-007–NFR-009; D-002 |
| Institutional source registration and provenance | FR-025–FR-029, FR-032; D-003–D-004 |
| Independent review and version eligibility | FR-030–FR-035, NFR-012; D-002–D-005, D-010 |
| External AI processing boundary | FR-007, FR-027, FR-031, FR-036; D-006 |
| RAG evidence traceability | FR-007–FR-011, NFR-005–NFR-006; D-007 |
| Memoranda and periods | FR-017–FR-019; D-008 |
| Private durable concerns | FR-020–FR-023, NFR-009; D-009 |
| Audit and historical accountability | FR-032–FR-035, NFR-012; D-010 |
| Reliability and service failure | FR-012, NFR-004 |
| Confidential records and official-system boundaries | FR-036, NFR-009 |

All requirement IDs refer to the original SRS and accepted traceability baseline.

## 23. Open database design decisions

The following remain unresolved:

- Actual MongoDB connection failure and required remediation.
- Exact collection structure and document relationships.
- Account provisioning and session persistence.
- Stable source/version identity representation.
- Approval state machine and review-event schema.
- Manual-reference validation.
- Derived-content storage and invalidation.
- Background processing durability and retries.
- Exact memorandum date rules.
- Concern fields, routing, access, and retention.
- Audit event schema and retention.
- Indexes, uniqueness, and performance requirements.
- Backup, restoration, and migration procedures.
- Production database hosting and monitoring.

These are proposed investigation and design topics, not defects conclusively verified in the current repository.

## 24. Acceptance and maintenance criteria

`DATABASE.md` can be accepted as the maintained database reference when:

1. Historical MongoDB evidence is accurately distinguished from current verification.
2. No live database connection is falsely claimed.
3. No collection, schema, index, connection string, or operation is invented as an implemented fact.
4. Exactly three application roles are preserved.
5. Institutional issuing-office provenance is required.
6. Manual entry provenance is mandatory.
7. Independent review is tied to exact submitted versions.
8. Changed versions cannot inherit approval.
9. Pending versions cannot reach external AI or embedding providers.
10. Retrieval eligibility and citation provenance are addressed.
11. Memorandum date and Asia/Manila requirements are preserved.
12. Student concerns remain private and durable.
13. Audit, security, failure handling, and retention are addressed.
14. All unresolved technical decisions are explicitly identified.
15. The document remains consistent with [API.md](./API.md), [IMPLEMENTATION.md](./IMPLEMENTATION.md), and accepted project records.
16. Its Markdown structure and completeness are verified.
17. The project owner accepts the document.

Future revisions must use the approved checkpoint workflow and evidence from authorized repository inspection or testing.

Update this document when the owner changes the intended database configuration, or when authorized evidence changes connection status, supported root cause, collections, schemas, indexes, read/write behavior, restart durability, authorization persistence, backup/recovery, or data-governance obligations. Synchronize lifecycle impact with [PROJECT_PLAN.md](./PROJECT_PLAN.md), implementation facts with [IMPLEMENTATION.md](./IMPLEMENTATION.md), contracts with [API.md](./API.md), security controls with [SECURITY_PRIVACY.md](./SECURITY_PRIVACY.md), and verification/issues with [TESTING.md](./TESTING.md) and [BUGS.md](./BUGS.md).

Document acceptance does not establish database operation, production readiness, or legal compliance.

### Local development target (P01B-LOCAL-MONGODB-CONNECTION-01)

Select MongoDB Community Server with `MONGODB_TARGET=local` and `NODE_ENV=development`. Set `MONGODB_DATABASE=trail_db`. The local URI uses a single loopback host (`127.0.0.1` or `localhost`), explicit port 27017, replica set `rs0`, and `directConnection=true`. This profile supports a credential-free local URI. Omitting the target selector retains the previous Atlas and demo selection rules.

## 25. Project authority

The project owner retains final authority over technical architecture, database design, repository operations, implementation, and acceptance.

ChatGPT may prepare documentation and review evidence.

Codex may perform local repository operations only within separately approved checkpoint boundaries.

This document authorizes no work by itself. Phase 01A troubleshooting, database connections, schema or index changes, migrations, and application-code modifications must remain inside an explicit owner-authorized scope; once approved, that coordinated scope does not require artificial per-file approval.

## P01B-KNOWLEDGE-SOURCE-MANAGEMENT-01 implemented draft model (2026-11-20)

Manager source preparation reuses `knowledge_sources` and `knowledge_versions`; no new collection was introduced. `knowledge_sources.activeVersion` remains the approved/public pointer. A separate `draftVersion`, `draftVersionNumber`, and `draftStatus` (`draft` or `pending_review`) track non-public manager work, while `createdBy`, `submittedBy`, `submittedAt`, `supportingReferenceUrl`, `revision`, and timestamps preserve ownership, provenance, and optimistic concurrency evidence. The compound manager-workspace index is `{ createdBy: 1, draftStatus: 1, lastUpdated: -1 }`.

Draft `knowledge_versions` retain immutable content, hash, version number, creator, and draft/review status. Draft creation and editing do not create `knowledge_chunks` or embeddings. Consequently, `activeVersion` and its version number remain stable when a verified source receives a new draft, and the existing verified version can remain eligible until a separately authorized review/publication transition occurs.

## P01B-ERD-REFERENCE-ALIGNMENT-01 — logical reference alignment (2026-11-30)

### Evidence boundary and image identity

The three owner-supplied crow's-foot diagrams are logical design references, not proof of deployed collections or authorization to implement their features. All three attachments were readable. The requested repository directory `docs/erd/` was not found during inspection. The originals remain unchanged in the owner's Downloads directory; no image was copied, renamed, or regenerated.

| Intended repository reference (currently absent) | Supplied attachment | Diagram title |
|---|---|---|
| `docs/erd/admin-role.png` | `Database ER diagram (crow's foot) (1).png` | SYSTEM ADMINISTRATOR ROLE VIEW |
| `docs/erd/kb-manager-role.png` | `Database ER diagram (crow's foot) (3).png` | KNOWLEDGE BASE MANAGER ROLE VIEW |
| `docs/erd/student-role.png` | `Database ER diagram (crow's foot) (2).png` | STUDENTS ROLE VIEW |

This section uses static source inspection only. IMPLEMENTED below means a persistence path exists in code; collection deployment, private document contents, indexes on a running database, and live durability were not verified. No tests, database operations, application startup, or schema changes ran. Earlier historical statements elsewhere in this document retain their original evidence scope.

### Entity and attribute inventory transcribed from the images

PK/FK labels below reproduce the diagrams. They are logical identifiers/references, not MongoDB-enforced relational constraints. Ellipses in reference boxes do not establish additional attributes. No field types or uniqueness constraints beyond the visible key labels are asserted by the images.

| Role view | Entity | Visible attributes and key labels |
|---|---|---|
| Admin | USER (SYSTEM ADMINISTRATOR) | `user_id` PK; `full_name`, `email`, `role`, `account_status` |
| Admin, Manager | OFFICE ASSIGNMENT | `assignment_id` PK; `user_id`, `office_id`, `assigned_by` FK; `assigned_at`, `assignment_status` |
| Admin | OFFICE (REFERENCE) | `office_id` PK; `office_name`; remainder unspecified |
| Admin | AUDIT_LOG | `audit_id` PK; `user_id` FK; `action_type`, `affected_entity`, `affected_record_id`, `affected_details`, `action_details`, `created_at` |
| Admin | INSTITUTIONAL_SOURCE (REFERENCE) | `source_id` PK; `office_id` FK; `source_name`, `source_type`; remainder unspecified |
| Admin | SOURCE VERSION (REFERENCE) | `version-id` PK (image spelling); `source_id` FK; `version_no`, `status`; remainder unspecified |
| Manager | USER (KNOWLEDGE-BASE MANAGER) | `user_id` PK; `full_name`, `email`, `role`, `account_status` |
| Manager | OFFICE | `office_id` PK; `office_name`, `office_description`, `contact_information`, `location`, `created_at` |
| Manager | INSTITUTIONAL_SOURCE | `source_id` PK; `office_id`, `created_by`, `reviewed_by` FK; `source_title`, `source_type`, `source_url`, `reference_details`, `approval_status`, `review_date`, `created_at`, `updated_at` |
| Manager | SOURCE_VERSION | `version_id` PK; `source_id`, `version_number`, `created_by` marked FK; `content_reference`, `change_description`, `created_at`, `approval_status` |
| Manager | MEMORANDUM | `memorandum_id` PK; `source_id`, `office_id` FK; `title`, `memorandum_number`, `issue_date`, `description`, `created_at` |
| Manager | KNOWLEDGE_CHUNK | `chunk_id` PK; `source_id`, `version_id` FK; `chunk_text`, `chunk_order`, `retrieval_reference`, `created_at` |
| Student | USER (STUDENT) | `user_id` PK; `student_id`, `full_name`, `email`, `password_hash`, `role`, `account_status`, `created_at`, `updated_at` |
| Student | CONVERSATION | `conversation_id` PK; `user_id` FK; `title`, `created_at`, `updated_at` |
| Student | CHAT_MESSAGE | `message_id` PK; `conversation_id` FK; `sender_type`, `message_content`, `created_at` |
| Student | MESSAGE_CITATION | `citation_id` PK; `message_id`, `source_id`, `chunk_id` FK; `citation_label`, `created_at` |
| Student | CONCERN | `concern_id` PK; `user_id` FK; `concern_subject`, `concern_description`, `submission_status`, `submitted_at` |
| Student | INSTITUTIONAL_SOURCE / KNOWLEDGE_CHUNK (REFERENCE) | `source_id` / `chunk_id` PK respectively; remaining attributes unspecified |

The three USER boxes are role-specific views of the same shared `users` collection. Their omitted credential/session fields are not a proposal to remove shared authentication security. Keep roles `student`, `admin`, and `knowledge_manager`; no separate role or staff-authentication collection is needed.

### Current physical MongoDB mapping and gaps

| Logical entity | Current implementation / mapping | Alignment and status |
|---|---|---|
| USER, all three views | `users`: `id` UUID string, normalized `email`, `name`, `role`, `passwordHash`, `active`, `credentialVersion`, `createdAt`, optional `mustChangePassword`, `passwordChangedAt` and reset-hash/expiry fields | IMPLEMENTED. `user_id` maps to `users.id`, `full_name` to `name`, `account_status` to Boolean `active`. MongoDB-generated `_id` is separate from application `id`. No general account `updatedAt` is established by the inspected provisioning/status paths. |
| Student identifier | Embedded `users.studentProfile.studentIdNumber` string | IMPLEMENTED for newly provisioned Students; legacy records may lack it. Preserve leading zeros and UUID identity. `student_id` in this ERD is the university number; `passwordResetRequests.studentId` instead references the User UUID. They must never be confused. |
| OFFICE | No standalone Office store/index/CRUD path observed | PLANNED. Current `/api/offices` returns approved knowledge filtered to category `Offices`; it is not Office Management. Source `issuingOffice`/legacy `office` are text, not Office UUID references. |
| OFFICE ASSIGNMENT | No persisted assignment path observed | PLANNED. Retain the explicit relationship between Manager, Office, and assigning Admin; do not infer it from a source's office text. |
| INSTITUTIONAL_SOURCE | `knowledge_sources`: UUID string `_id`, metadata (`title`, `documentTitle`, `documentNumber`, `issuingOffice`, `category`, date fields, keywords), `sourceType`, `sourceUrl` or `supportingReferenceUrl`, `createdBy`, `submittedBy`, `submittedAt`, timestamps, `revision`, `activeVersion`, `version`, `draftVersion`, `draftVersionNumber`, `draftStatus`, `verificationStatus`, `isActive`, review/freshness/file metadata where supported | PARTIALLY ALIGNED. Source persistence and Manager draft/submission exist. Office UUID, independent review decision/history, and final approval/publication workflow are not implemented. Creator/reference/approval data use different names and structures from the diagram. |
| SOURCE_VERSION | `knowledge_versions`: UUID string `_id`, `sourceId`, integer `version`, `content`, `contentHash`, `createdAt`, `lastUpdated`, `isActive`, `verificationStatus`, embedded `metadata`, `createdBy` on Manager drafts, optional file and submission/archive fields | IMPLEMENTED versions; independent review incomplete. `content_reference` maps to stored content/file rather than a required external entity. `change_description` has no observed matching field. |
| KNOWLEDGE_CHUNK | `knowledge_chunks`: UUID string `_id`, `sourceId`, `versionId`, `version`, chunk `index`, `content`, `start`, `end`, optional embedding and `embeddingModel`, copied title/category/keywords | IMPLEMENTED storage/retrieval code. `chunk_text` maps to `content`, `chunk_order` to `index`. No persisted `retrieval_reference` or chunk creation timestamp is established by the inspected insertion path. Draft preparation creates no chunks or embeddings. |
| MEMORANDUM | Embedded source metadata: `documentNumber`, `documentTitle`, `dateIssued`, `issuingOffice`, plus content/file in its version | PARTIAL representation; no separate memorandum collection or `memorandum_id`. Recommend retaining embedded document metadata unless multiple independent memoranda per source are required. The diagram permits that multiplicity; current representation does not. |
| AUDIT_LOG | Actor/timestamp fields on domain records; no general persistent audit-log collection observed | PLANNED general audit history. Domain metadata and runtime logger messages do not satisfy the complete AUDIT_LOG entity. |
| CONVERSATION, CHAT_MESSAGE | Historical ERD inspection: session-scoped memory store. Superseded for the updated live client by the owner-approved `conversations` implementation documented above. | Previously no MongoDB persistence; now bounded embedded exchanges have server-derived ownership, internal/message UUIDs, revision checks and authenticated reads/deletion. Client conversation IDs remain bounded opaque strings. Live Atlas durability and formal institutional retention remain unverified/open. FR-009 alone did not authorize storing transcripts; the later explicit owner request supplies this change's authorization. |
| MESSAGE_CITATION | Chat response `sources` and per-message in-memory `sources` array | Runtime citation representation exists; no citation collection or durable `citation_id`. Source metadata includes source identity/version number and optional chunk identity; a persisted historical citation requires stronger immutable version binding. |
| CONCERN | `src/app/ticket.tsx`: explicitly labeled form/preview only | PLANNED persistence. No saved concern, durable receipt, office routing, or official acknowledgement is established. |

Other implemented collections omitted from these role diagrams must be retained:

- `authSessions`: hashed bearer `tokenHash`, User UUID `userId`, `credentialVersion`, `createdAt`, `expiresAt`. One User can have zero or many sessions.
- `passwordResetRequests`: Student User UUID `studentId`, request UUID `id`, `requestedAt`, `status`, `retentionExpiresAt`, and resolution metadata (`resolutionAt`, `resolvedBy`) after handling.
- `managerPasswordResetRequests`: analogous Manager User UUID `managerId`; existing Student references are not reinterpreted. Approval uses the existing transaction to update credentials and request status together.
- Legacy `knowledge`: flat knowledge records still read alongside the versioned model, with `id`, title/category/content, office/source metadata, keywords, active/data-status and review evidence. It has no guaranteed source-version reference comparable to `knowledge_versions`. Do not delete or merge it during documentation work.

Source evidence: [account construction](server/src/auth/service.mjs#L79), [authentication indexes and stores](server/src/auth/store.mjs#L1), [recovery approval transaction](server/src/auth/store.mjs#L196), [knowledge indexes](server/src/db/mongo.mjs#L49), [source and version pointers](server/src/db/knowledge-store.mjs#L132), [chunk insertion](server/src/db/knowledge-store.mjs#L185), [Manager draft creation](server/src/db/knowledge-store.mjs#L312), [draft updates/submission](server/src/db/knowledge-store.mjs#L342), [memory conversations](src/services/conversations.ts#L7), [concern preview](src/app/ticket.tsx#L10), [office-category route and chat](server/src/app.mjs), and [public source metadata](server/src/knowledge.mjs#L15). Line numbers describe this inspected snapshot.

### Relationships and cardinalities

| Diagram relationship | Visible logical cardinality | MongoDB alignment / recommendation |
|---|---|---|
| Manager assigned to OFFICE ASSIGNMENT; OFFICE receives assignments | Each assignment has exactly one Manager and one Office; each may have 0..many assignments | PLANNED many-to-many over time through a referenced assignment collection. Admin view's assigning User maps to `assigned_by`, not the assigned Manager's `user_id`. |
| Admin manages assignments | One Admin to 0..many assignments | PLANNED `assignedBy -> users.id`; only Admin may assign. Manager role must be validated for `userId`. Whether one Manager may have multiple simultaneous active offices is undecided. |
| Manager registers source | One creator to 0..many sources; exactly one creator per source | Manager drafts implement `createdBy -> users.id`; historical source creators may differ. Do not infer ownership from Office assignment. |
| Manager reviews source | 0..1 reviewer per source; a reviewer may review 0..many sources | Diagram is insufficient for repeated, exact-version reviews. Recommend version-bound decisions with reviewer distinct from submitter; details require approval. |
| Office originates source | Manager image allows a source 0..1 Office; Admin image appears to require one; Office to 0..many sources | Optionality conflict requires decision. Current manual entry requires issuing-office text; an Office UUID relationship is absent. |
| Source has versions | Source 1 to 0..many versions; every version belongs to one source | `knowledge_versions.sourceId -> knowledge_sources._id`. Successful Manager creation prepares an initial version; source and version can exist separately during staging. |
| Source contains chunks; Version produces chunks | Each source/version to 0..many chunks; each chunk belongs to one source and one version | `sourceId` and `versionId` references. Enforce that the referenced version belongs to that source; avoid treating these as unrelated references. Zero chunks is legitimate for drafts. |
| Source documents memoranda | Source 1 to 0..many memoranda; each memorandum has one source | No separate physical relationship today. Resolve intended multiplicity before splitting metadata into its own collection. |
| User owns conversations and submits concerns | User 1 to 0..many of each; each child has one owner | PLANNED backend ownership references using UUID `users.id`; concern data must remain private. |
| Conversation contains messages | Conversation 1 to 0..many messages | Currently an in-memory array. If durable history is approved, reference conversations from independently stored messages to avoid unbounded arrays. |
| Message has citations; source/chunk is cited | Message 1 to 0..many citations; each citation references one message/source/chunk; each source/chunk may have 0..many citations | Recommend a bounded citation array embedded in each message. Clarify chunk optionality for document-level evidence and require source/version/chunk consistency. This is a logical many-to-many between messages and evidence through citations. |
| Admin performs audit actions; audit affects source | Admin 1 to 0..many audit records; image connects each audit record to one source | General `affected_entity`/`affected_record_id` suggests polymorphic targets. Account/status/recovery/assignment events cannot all reference a source. Resolve that inconsistency; preserve actors across all roles for knowledge governance. |

References in MongoDB are application-validated identifiers, not enforced foreign keys. Existing unique indexes protect `users.id`, `users.email`, string-valued Student IDs (partial), session-token hashes, recovery request IDs and one pending request per eligible account (partial). Existing knowledge uniqueness is `(sourceId, version)` and `(versionId, index)`. TTL cleanup exists for sessions and recovery retention. These are source-defined indexes, not newly verified deployment facts.

### Historical Office and Assignment proposal — superseded below

The following was the preliminary P01B-ERD-REFERENCE-ALIGNMENT-01 proposal. Its UUID `_id`, optional location-object, and unresolved assignment-cardinality choices are superseded by P01B-OFFICE-DATA-CONTRACT-01 below; retain it only as historical analysis.

The supplied OFFICE aligns with the planned directory/Office Management module, but the inspected material does not provide an approved detailed CRUD contract. Use one independent `offices` collection for the shared directory; embed small contact/location value objects, and keep assignment history separate.

| Proposed field | Type / rule | Basis |
|---|---|---|
| `offices._id` | UUID string; stable identifier | Maps `office_id`; follows knowledge document UUID convention without duplicating `id` |
| `name` | Required trimmed string | `office_name` |
| `description` | String | `office_description` |
| `contactInformation` | Embedded allowlisted public email/phone values | `contact_information`; avoid private staff details |
| `location` | String or small embedded public-location object, to be decided | `location` |
| `createdAt` | UTC BSON Date in the proposed new model | `created_at`; normalize at API boundary |
| `active`, `updatedAt`, `createdBy` | Proposed Boolean/date/Admin UUID metadata | Recommended lifecycle/accountability extensions, absent from the image; require approval |

Proposed `officeAssignments`: `_id` UUID, `userId` (assigned Manager UUID), `officeId` (Office UUID), `assignedBy` (Admin UUID), `assignedAt` (Date), `status` (approved enum still to be selected). These map the diagram without a separate Manager profile or duplicate email. Optional end-time metadata would be a recommendation requiring approval. Keep ended assignments for history rather than overwriting a Manager's office field.

Future constraints should validate that both referenced accounts and the Office exist with appropriate roles/statuses; prevent duplicate active `(userId, officeId)` assignments with a partial unique index after choosing status names. Decide whether an additional active `userId` uniqueness constraint is required (one active office per Manager). Office names should not be treated as stable keys; choose approved name/code normalization and uniqueness before adding an index. Changes must not remove historical references or confer knowledge approval/private-concern access merely through assignment.

Future sources should use `officeId -> offices._id` while preserving issuing-office text as a provenance snapshot where needed. Resolve whether it is mandatory for all source types, and reconcile existing office strings through separately approved review; no automatic backfill or guessed office mapping. MEMORANDUM's duplicated `office_id` should derive from its source or be explicitly defined as a historical issuing-office snapshot to prevent contradictory references.

### Discrepancies and future decisions

1. Keep a single `users` model and UUID references. Snake-case ERD names are logical aliases, not a requirement to rename current fields. Staff credentials use the shared password hash even though their role-view boxes omit it.
2. Correct SOURCE_VERSION's `version_number` FK marker: it is a sequence value, unique with source identity, not a foreign key to any shown entity. Resolve `version_no`/`version_number` and `source_name`/`source_title` naming differences between views. No repository schema was renamed.
3. The Manager review connector says `reviews (created_by)` even though the table contains `reviewed_by`. Review must reference the reviewer and the exact version, with decision/time and independent submitter checks. A source-level last reviewer cannot preserve multiple decisions. Prefer version-embedded review metadata for one bounded decision, or a separate decision history if repeated review is required; that choice remains open (FR-030–FR-035; D-003–D-006, D-010).
4. No review or assignment relation grants Admin knowledge mutation privileges. Current legacy `/api/admin/sources` routes are retired, and the refresh scheduler is not started. The Admin ERD's source-audit reference describes history, not permission to approve/publish content. Historical internal ingestion/refresh methods require future governance work before restoration.
5. Durable CONVERSATION/CHAT_MESSAGE/MESSAGE_CITATION in the Student ERD goes beyond current memory-only behavior. Approve purpose, opt-in/retention/deletion, ownership and access before persistence. If adopted, use UUID conversation/message IDs, embed bounded citation metadata, and reference exact source version/chunk (recommendation beyond the shown fields). Preserve citations when content changes or is withdrawn without making it currently retrievable (FR-009–FR-010, NFR-009; D-007).
6. CONCERN lacks Office routing, staff assignment, and update history. Those are possible future relationships, not content shown in the image. Decide authorized routing/access, status semantics, retention, and truthful receipts first; no ticket-update collection is justified solely by these diagrams (FR-020–FR-023; D-009).
7. AUDIT_LOG must distinguish actor role from target type/UUID, include exact source/version for knowledge events, and exclude credentials/private payload dumps. `affected_details` and `action_details` need a bounded allowlist and retention policy; avoid duplicating full records. Existing domain timestamps do not constitute a complete audit trail (FR-035; D-010).
8. Retain embedded Student profile, password-reset hash fields, memorandum metadata, and bounded review/citation value objects where suitable. Keep independently growing versions/chunks, sessions, recovery histories, Offices and Assignments referenced. No new entity automatically requires a collection.
9. The reference omits authentication sessions and both password-assistance histories, and does not express `mustChangePassword`/`credentialVersion`. Preserve those implemented security structures. Student ID login remains separately planned; this alignment changes neither login nor existing accounts.

Recommended next checkpoint (NOT EXECUTED): approve the bounded Office/Assignment data contract, including Office-source optionality, active-assignment multiplicity, name uniqueness, deactivation behavior, and access rules, before authorizing Office Management implementation.

## P01B-OFFICE-DATA-CONTRACT-01 — finalized design contract (2026-11-30)

**Status: documented target; NOT IMPLEMENTED.** Authority: the owner's Office Data Contract Finalization instruction and the three role ERDs inventoried above. This section supersedes the preliminary Office schema and assignment questions above. It authorizes no collection/index creation, migration, account changes, or application implementation. Existing `users` and knowledge UUID references remain unchanged.

### OFFICE: `offices`

| Field | BSON type / contract |
|---|---|
| `_id` | MongoDB-generated ObjectId; storage identifier only |
| `id` | Required server-generated UUID string; immutable application identifier used by all Office references |
| `name` | Required official office name, trimmed, nonempty string; preserve official display spelling |
| `description` | Optional string; omit when absent |
| `contactInformation` | Optional embedded public-contact object; allowlisted optional string keys `email`, `phone`, `websiteUrl`; reject arbitrary keys/private account details |
| `location` | Optional string; omit when absent; no separate location entity |
| `active` | Required Boolean; defaults to `true` on creation |
| `createdAt` | Required server-generated UTC BSON Date; immutable |
| `updatedAt` | Required server-generated UTC BSON Date; initially equal to `createdAt`, updated on actual Office changes |

`active` and `updatedAt` are documented operational extensions to OFFICE in the diagram. No Office Code or additional stored normalization field is required. `_id` and `id` intentionally serve different purposes, matching the application's separation of MongoDB identity from UUID-based references; never reference an Office ObjectId from `officeAssignments.officeId`.

Validate public contact email syntax and public HTTP(S) website URL syntax when supplied; storing a URL grants no permission to fetch it. Optional blank values should normalize to omission. Field length limits and error-response details belong in the separately approved API implementation contract. No credentials, personal staff contact details, passwords, or tokens belong in this collection.

### OFFICE_ASSIGNMENT: `officeAssignments`

| Field | BSON type / contract |
|---|---|
| `_id` | MongoDB-generated ObjectId; storage identifier only |
| `id` | Required server-generated UUID string, immutable |
| `userId` | Required UUID string referencing `users.id`; the assigned account must have role `knowledge_manager` |
| `officeId` | Required UUID string referencing `offices.id` |
| `assignedBy` | Required UUID string referencing the authenticated assigning Admin's `users.id`; never trusted from client input |
| `assignedAt` | Required server-generated UTC BSON Date; immutable start time |
| `status` | Required exact enum `active` or `inactive` |

Only a current authenticated Admin may create/change assignments. New assignments require an active Manager and an existing active Office at commit time. Student and Admin accounts cannot be assignment targets. One Manager has **0..1 active assignment** and **0..many historical assignments**; one Office has **0..many active and historical assignments**. Each assignment refers to exactly one Manager, one Office, and one assigning Admin. References require application validation; MongoDB indexes do not enforce roles or foreign-key existence.

Keep `userId`, `officeId`, `assignedBy`, `assignedAt`, and `id` immutable after creation. Assignment changes end an active record and create a new record rather than rewriting its target or start time. Never delete historical assignments or recycle their identifiers. An inactive record is terminal; an explicit later assignment creates a new UUID even if the Office is the same.

### Proposed indexes and uniqueness

These definitions are design requirements only; none were executed.

| Collection | Index keys | Options / purpose |
|---|---|---|
| `offices` | `_id` | MongoDB's built-in unique index |
| `offices` | `{ id: 1 }` | Unique; application UUID |
| `offices` | `{ name: 1 }` | Unique with explicit `{ locale: 'en', strength: 2 }` collation; names differing only in case conflict |
| `offices` | `{ active: 1, name: 1, id: 1 }` | Directory listing; use matching collation and stable UUID tie-breaker |
| `officeAssignments` | `_id` | MongoDB's built-in unique index |
| `officeAssignments` | `{ id: 1 }` | Unique; assignment UUID |
| `officeAssignments` | `{ userId: 1 }` | Unique with `partialFilterExpression: { status: 'active' }`; database-enforced single active assignment per Manager |
| `officeAssignments` | `{ officeId: 1, status: 1, assignedAt: -1, id: 1 }` | Office roster and assignment history |
| `officeAssignments` | `{ userId: 1, assignedAt: -1, id: 1 }` | Manager history, including inactive rows |

Office names are reserved across active and inactive records; reuse/reactivate the same Office rather than making a duplicate. Trim surrounding whitespace before writes; do not invent abbreviations, remove punctuation, or equate distinct official names. The chosen collation is case-insensitive and accent-sensitive. It must be applied explicitly to name lookup queries as well as the unique index. An official rename preserves the Office UUID and is checked for collision. No TTL index applies to Offices or assignment history.

The partial unique `userId` index, rather than an application-only pre-check or a unique `(userId, officeId)` pair, blocks concurrent active assignments to different Offices. Duplicate-key/conflict outcomes return a safe conflict and must not silently overwrite another assignment. Existing-data/index compatibility checks require future authorized implementation; this checkpoint inspected no live records.

### Lifecycle, reassignment, and concurrency

- Deactivating an Office atomically sets `active: false`, updates its `updatedAt`, and changes all its active assignments to `inactive`. Retain Office identity, contact/history records, and source references. A Manager account is not deactivated merely because its Office is inactive.
- Deactivating a Manager must atomically end that Manager's active assignment alongside the existing account deactivation/session-invalidation operation. Preserve the current credential-version security semantics; Office deactivation alone does not change account credentials.
- Reactivating an Office or Manager never restores old assignments. An Admin must explicitly create a new eligible assignment. The Manager must authenticate again according to existing account lifecycle rules.
- Reassignment is one transaction: validate Admin, active Manager and active destination Office; mark the previous active assignment inactive; insert a new active assignment with a new UUID/current Admin/current time. Never change the old row's `officeId`. Same-current-Office requests are idempotent and return the current assignment without creating history duplicates. Failure rolls back both assignment changes.
- Implement multi-document lifecycle/reassignment operations with MongoDB transactions on a replica set or supported sharded deployment. If transactions are unavailable, reject the operation safely; do not fall back to partial writes. Assignment creation must also coordinate with concurrent Office/Manager deactivation. Snapshot reads alone do not prevent a stale active-parent decision: these operations must share database-level parent write synchronization, revalidate eligibility, and handle write conflicts. A process-local lock is insufficient across backend instances.
- The exact parent-synchronization mechanism must be reviewed during implementation because existing Manager account documents have no approved assignment-lock field. Do not claim the partial unique assignment index alone enforces active-parent consistency or add account metadata silently. This is an implementation dependency, not permission to alter account management now.
- Ended rows record status but the approved field set has no end timestamp, end actor, or reason. Retain the rows and immutable original assigning identity; detailed termination evidence must use a future approved audit mechanism. Any proposed `endedAt`/`endedBy` fields require explicit contract extension before implementation.

### Future originating-Office references

Every **new office-managed institutional source** must carry `officeId` referencing **`offices.id` (UUID)** when that separately authorized source contract is implemented. One Office may originate many sources; each such source has one originating Office. Source creator/submitting Manager and Office identity are separate relationships. Assignment does not imply institutional approval, independent reviewer eligibility, automatic publication, or private concern access.

Existing sources retain their present identifiers and `issuingOffice` text. No guessed matching, silent reassignment, schema change, or automatic backfill is authorized. Preserve issuing-office text as a provenance snapshot where necessary; a later Office rename must not rewrite historical provenance. Version-level preservation of originating Office/provenance belongs in the future source-change contract. Behavior for non-office-managed source types and retrieval after Office deactivation requires a separate knowledge-governance decision; do not automatically delete or unpublish previously approved evidence through this contract.

### ERD-to-MongoDB mapping and remaining decisions

| ERD field / relationship | Final target mapping |
|---|---|
| `OFFICE.office_id` | `offices.id` UUID; `_id` is an additional ObjectId storage key |
| `office_name`, `office_description`, `contact_information`, `location`, `created_at` | `name`, `description`, embedded `contactInformation`, string `location`, BSON Date `createdAt` |
| `OFFICE_ASSIGNMENT.assignment_id` | `officeAssignments.id` UUID; `_id` is an additional ObjectId storage key |
| `user_id`, `office_id`, `assigned_by` | `userId -> users.id`, `officeId -> offices.id`, `assignedBy -> Admin users.id` |
| `assigned_at`, `assignment_status` | BSON Date `assignedAt`; enum `status` |
| Manager-to-Office relationship | Many-to-many historically through assignments; Manager at most one active Office; Office may have multiple active Managers |
| `INSTITUTIONAL_SOURCE.office_id` | Future source `officeId -> offices.id`, required for new office-managed sources only |

Resolved here: dual ObjectId/UUID identifiers, no Office Code, string location, one active assignment per Manager, multiple Managers per Office, name uniqueness, terminal inactive assignment history, and no implicit restoration after reactivation. The earlier preliminary UUID `_id` proposal and open multiplicity questions no longer govern this contract.

Remaining approval/implementation dependencies: parent synchronization for assignment/deactivation races; detailed termination audit metadata; exact API field limits and contact validation; Office-name aliases/mergers if later needed; permissions tied to assignments; non-office source optionality and source behavior following Office deactivation. Independent knowledge approval, concern routing, and transcript persistence remain separate work. This design aligns with shared three-role identity (D-002), issuing-office provenance (FR-029, D-003–D-004), and history/accountability (FR-035, D-010) without changing the SRS baseline.

## P01B-OFFICE-MANAGEMENT-01 — implemented Office subset (2026-11-30)

Office persistence is now implemented in `server/src/db/office-store.mjs`, following the finalized contract above: MongoDB generates ObjectId `_id`; server-generated UUID `id` is the API/reference identity. Office records store required `name`, Boolean `active` (initially true), BSON Date `createdAt`/`updatedAt`, and optional `description`, string `location`, and embedded `contactInformation` (`email`, `phone`, `websiteUrl`). Blank optional values are omitted; a blank optional field in PATCH removes it, and a contact object replaces the previous contact object. No Office Code is accepted. Safe API output excludes `_id` and serializes Dates as ISO strings.

Startup index initialization now includes unique `offices.id`, unique `offices.name` with `{ locale: 'en', strength: 2 }`, and the collated `{ active: 1, name: 1, id: 1 }` listing index. Official names retain spelling after trimming; inactive Offices reserve their names. The index, rather than a pre-check, arbitrates concurrent duplicates. No normalization field or assignment collection was added. Index initialization was tested with fixtures only, not deployed against a live database.

The approved implementation scope temporarily limits status changes to the Office record. It does **not** implement the target contract's assignment-ending transaction. No `officeAssignments` collection, assignment index, synchronization, assignment restoration, source backfill, publication change, or deletion is implemented. These must be integrated before assignments become available; the full assignment lifecycle contract above remains the future target.

### P01B-OFFICE-OPTIONAL-WEBSITE-01 clarification (2026-11-30)

`contactInformation.websiteUrl` is optional. Creation accepts an omitted website or an empty/whitespace string; empty values are omitted from storage rather than stored as null. A details PATCH that omits the entire `contactInformation` field preserves existing contacts and website. To clear a website, send a replacement contact object with `websiteUrl: ''` and any email/phone values to retain. An otherwise empty contact object removes `contactInformation` entirely. Nonempty websites retain HTTP(S), no-embedded-credentials, text, and size validation. The existing backend already provided this behavior; this checkpoint clarifies the form label and adds regression coverage without a migration or database-schema change.


## P01B-OFFICE-ASSIGNMENT-01 implemented relationship (2026-11-30)

This checkpoint supersedes the earlier Office-only deactivation limitation. `officeAssignments` uses generated ObjectId `_id`, UUID `id`, Manager `userId -> users.id`, `officeId -> offices.id`, authenticated Admin `assignedBy`, BSON Date `assignedAt`, and `status` active/inactive. Optional termination extensions `endedAt` (BSON Date), `endedBy` (Admin UUID) and `endReason` (reassigned, ended_by_admin, office_deactivated, manager_deactivated) retain termination evidence. Original assignment identity and actor fields are never rewritten; inactive history is retained.

Indexes: unique `{id:1}`; partial unique `{userId:1}` where status=active; `{officeId:1,status:1,assignedAt:-1,id:1}`; `{userId:1,assignedAt:-1,id:1}`. New relationships require active Knowledge Managers and active Offices. Same-current-Office assignment returns the existing record. Reassignment ends the previous active row and inserts a new UUID atomically. Listing is capped at 100, active rows first, then newest assignment and UUID; per-Manager filtering keeps the current row visible before historical rows.

Transactions coordinate assignments and Office/Manager deactivation. An internal numeric `assignmentRevision` is lazily incremented on the Manager and destination Office during assignment and on the respective parent during deactivation. These real parent writes create database write conflicts across competing transactions; snapshot reads alone would not protect eligibility. This operational extension is not a permission, credential version, or Office edit field. Manager deactivation still increments credentialVersion to revoke sessions. Ending relationships records the Admin actor. Reactivation never restores them. Transactions require a supported replica-set/sharded deployment and fail closed if unavailable. Driver transaction conflict handling remains in use; duplicate/conflict errors return 409 and other failures sanitized 503. No live index creation, backfill, or database mutation was executed during this checkpoint.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 ownership (2026-11-30)

New Manager-created `knowledge_sources` documents store `officeId`, a UUID reference to `offices.id`, assigned by the backend from the authenticated Manager's active Office assignment. No client ownership field is accepted or patched. Existing source UUIDs, version/chunk references and published pointers remain unchanged. The new `{officeId:1,lastUpdated:-1}` source index supports bounded Office listing. No per-Office collection or automatic backfill was introduced.

Every active Manager source API path now uses `office-knowledge-store.mjs`. It starts a transaction, checks the current active Manager and initial-password restriction, resolves the active assignment, checks active Office eligibility and scopes source reads/writes by stored officeId. It increments existing parent assignmentRevision fields plus an internal numeric assignment scopeRevision to conflict with reassignment, parent deactivation or manual termination; those operations write the same parent/assignment records. All underlying knowledge operations use that transaction session. This includes reads, trading write contention for a consistent authorization boundary. Missing transaction support fails closed. These revisions are internal synchronization metadata, never client permissions or editable source fields.

Legacy sources without officeId are retained, but absent from Manager lists/detail/version/edit/submit operations. Existing eligible Student retrieval remains unchanged, including published legacy evidence. Same-Office metadata/detail access retains the existing coordination policy; editing/submission still requires the original creator and eligible draft status. A Manager reassignment changes effective scope immediately on the next backend operation; it does not transfer source ownership or creator identity. Office deactivation/assignment termination blocks further Manager source access, without deleting or automatically withdrawing published information.

Future ownership migration requires separate authorization: review each legacy source's official provenance, explicitly select an Office UUID and record the approved actor/reason. Do not infer ownership from office text, creator, title or URL. Source transfers and adoption of another creator's draft remain unimplemented. No live records, indexes or source schemas were migrated during verification.
