# TRAIL AI Desk — Implementation Reference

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
