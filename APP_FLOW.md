# TRAIL AI Desk — Application Flows and Navigation

## Student concerns directly to an Office KBM (2026-12-09)

Real Student -> My Concerns -> New concern -> choose available Office -> subject/category/details -> Submit private concern -> display server-issued TRAIL reference after confirmed persistence. Refresh/filter/page owned history -> View concern -> read KBM replies -> Send reply while open. Student identity is bound to the account; no manually supplied name/email ownership. Duplicate or uncertain submissions reuse an existing concern/retry reference, never a fake ticket receipt. Explicit demo accounts retain preview-only behavior and cannot submit.

Active assigned KBM -> Student Concerns -> current Office inbox -> select thread -> reply/mark In progress -> optionally choose Closed in TRAIL, explain closure and confirm. The thread then stops accepting replies, remains privately readable for 90 days and expires. Current Office handoffs transfer authorized handling; Admin manages accounts/assignments without a concern-content inbox. Saved/Closed in TRAIL are not official university acknowledgment/resolution. No notification delivery is implied; users refresh to check updates. Earlier prototype-only descriptions below are historical.

## Shared content store with separate authoring screens (2026-12-09)

KBM -> Knowledge Base -> manual entry or document-text preview -> private draft with contentType=knowledge. KBM -> University Information -> one of four campus categories -> private draft with contentType=university_information. Both save source records in knowledge_sources and exact snapshots in knowledge_versions. Each workspace lists only its own type, including Trash. An explicit historical restoration can restore the saved destination; the other editor clears and directs the manager to the matching menu.

Student -> University Information requests contentType=university_information and displays eligible supported-category entries only. Chatbot retrieval continues across eligible knowledge from both destinations. Private saves do not publish. The latest AGENTS independent-review requirement remains an unresolved conflict with the existing direct Office publication implementation, not a control added by this change. Announcements remain separate. Earlier category-only/broad-list descriptions below are historical.

## KBM Archived Content menu removal (2026-12-09)

Owner removed Archived Content from the shared KBM menu. Dashboard, Knowledge Base, University Information, Announcements, My Profile, Settings and Logout keep their current behavior. No archive route, lifecycle operation or data deletion is introduced by this UI-only removal.

## University Information authoring and browsing (2026-12-09)

KBM -> University Information -> New university entry -> choose About USTP, Policies, Procedures or Requirements -> enter title, official supporting reference and institutional text (or use the existing private document-text preview) -> Save draft. The active assigned Office supplies issuingOffice. The focused list includes only these four category families from that Office, including its eligible draft Trash. Existing source/version/review/publication permissions and unsaved Save/Discard/Cancel decisions are reused. Saving does not publish.

Student -> University Information loads the existing eligible public catalog, then filters the four supported categories into searchable cards. Search title, content, Office or category label; choose a category; View details shows full saved public text and its official source. Refresh/retry and distinct loading/empty/error states remain in the same Student frame. Announcements, Office directory and Academic Calendar are not mixed into this board. Procedures may also appear in the existing Procedures & requirements section because the same public record is reused.

Opening /information without a section now correctly defaults to University Information; About / Help still requires its own selected section. Changed private metadata/content cannot relabel the previously published entry. Existing withdrawal and Office authorization gates remain authoritative. Live save/publication/browser journeys were not executed in this batch.

## Admin activity review (2026-12-09)

Admin sidebar -> Activity Logs opens `/admin-activity-logs` inside the existing persistent Admin frame. The verified Admin session loads the newest 20 events. Apply category/result/date/Admin-reference filters, expand a row to inspect safe references, or Load more; Refresh restarts the list. Loading, empty and unavailable results are distinct. Session/filter replacement aborts prior reads and prevents stale events returning after logout. Student, KBM and demo sessions cannot access this page or its API.

New account/password/office/assignment actions first create an unconfirmed journal intent, then record the service result. Initial log unavailability blocks the action; finalization failure preserves the original response and may retain uncertainty. Check the affected record before repeating an unconfirmed operation. Knowledge/announcements, historical activity and login events are outside scope. No phase advancement is implied.

## Activity Logs menu placement (2026-12-07)

Activity Logs is removed from KBM navigation and appears in Admin's ADMINISTRATION section as Planned/disabled. There is no new route, data read or audit action to invoke. Existing Admin/KBM working destinations, current-section behavior, profile links and unsaved-navigation protections remain unchanged. This supersedes earlier references listing Activity Logs in KBM.

## Admin and KBM profile navigation (2026-12-07)

Admin ACCOUNT → My Profile, or its header avatar → `/admin-profile`, shows the current Admin's name, email and Administrator account label inside AdminWorkspaceLayout. The new route remains under the existing non-demo Admin protected group and has a matching screen-level role check. Its active menu/breadcrumb indicates My Profile; Dashboard and all management links remain available.

KBM My Profile and the header avatar open its existing dashboard profile panel. The Student-style card displays current account identity and token-scoped assigned Office state, including truthful loading/unavailable/unassigned text. Avatar navigation from a dirty source editor uses its existing Save / Discard / Cancel path. Profiles are read-only; Student navigation/design remains unchanged.

## Single Knowledge Base destination (2026-12-07)

KBM now reaches document import through Knowledge Base only; Upload Documents is removed from its menu. The protected legacy `/knowledge-document-upload` URL redirects to `/knowledge-source-management`, preserving older bookmarks without a duplicate editor or unselected sidebar section. KBM Announcements and Admin Student accounts remain available through their normal menu items after removing the redundant top yellow shortcuts. Student navigation/actions remain unchanged. Existing unsaved-draft navigation and protected-route guards remain.

## Separate KBM destinations with consistent Student/Admin styling (2026-12-07)

The owner's screenshot defines menu labels, not a separate purple theme. Every working KBM menu destination keeps the Student/Admin-style frame, selected item, desktop collapse and mobile drawer. Existing route names remain. Knowledge Base and Upload Documents show ordinary knowledge only. Announcements opens `/kb-announcements` with its own list, New announcement action, dates/topic/manual message form, preview and existing publication/version controls. Knowledge Base no longer offers New announcement or permits changing Category to Announcements; it preserves edits and directs the manager to that menu. A stale detail response of the wrong content kind cannot open in the other workspace.

Shared draft actions are implemented in OfficeContentWorkspace rather than importing one route from another. Announcement metadata defaults still require verified Office assignment. Source-type filtering also applies to each workspace's Trash list; no records are moved or deleted. Sidebar transitions and logout retain Save / Discard / Cancel. This supersedes the earlier mixed Knowledge Base list behavior below; account/Office/backend rules are unchanged.

## Historical KBM reference menu — superseded (2026-12-07)

The shared KBM menu links Dashboard, Knowledge Base (`/knowledge-source-management`), Upload Documents (`/knowledge-document-upload`), Announcements (`/kb-announcements`) and read-only My Profile (`/kb-manager-dashboard?panel=profile`). Each destination retains the sidebar/drawer and selected item. Choosing the current section only closes the drawer; another section replaces the departing route.

Upload retains private preview, explicit extraction acceptance and draft save. Announcements initializes dated metadata after verifying the assigned Office and lists announcement sources. Upload view excludes announcements; the general Knowledge Base retains all source types. Editor menu navigation and Logout use Save / Discard / Cancel; failed saves stay in the editor. Expired-session cleanup still bypasses draft prompts. Archive, activity and settings entries remain Planned/disabled.

## Consistent Admin menu navigation (2026-12-07)

Admin Dashboard → any sidebar destination now opens the existing protected management page inside the same visual frame. Dashboard, Student accounts, KB Manager accounts, password requests, University offices and Office assignments all retain the full menu, current-section highlight, shared account/header treatment and logout. On narrow screens Open navigation exposes the drawer; selecting a destination or the current section closes it. Desktop collapse/expand remains available on every page.

Sidebar destination changes use route replacement so the departing page is not added as a hidden entry containing one-time credentials. Existing in-page Back to dashboard actions still perform their original credential clearing. Each management page retains its own scroll container, form inputs, confirmations, search/retry and data/session handling. Shared layout does not grant any role or backend permission. See TESTING.md for current regression evidence and pending rendered acceptance.

## Admin dashboard presentation alignment (2026-12-07)

The owner-authorized UI update keeps Admin login → Dashboard → existing Student/KB Manager accounts, password requests, Offices and assignments destinations. Manage students and filtered account-management actions use the same existing protected routes. Search, current-list limits, counts, partial failures, retry and logout keep their existing behavior.

The Admin dashboard now uses the Student-style sidebar/header frame. Desktop users can collapse/expand the sidebar; narrow screens use Open navigation → choose destination / Close / dismiss backdrop. Settings stays Planned and disabled. The account footer shows the Admin name, initials and role; logout still clears the current session and returns to Staff login. Source governance, account mutation services, role guards and database behavior are unchanged. See TESTING.md for current synthetic evidence and the outstanding rendered acceptance checkpoint.

## Saved Student chat flow (2026-12-07)

Real Student sign-in → authenticated metadata load → Chat History → open owned conversation → load transcript → continue with its saved revision. New chat creates a temporary empty entry; its first completed exchange creates the database record. A successful response includes the committed exchange, preserving its text and citations after logout/relogin or reload for that account. Logout clears the visible session, leaving saved conversations intact. Old memory-only chats are not recovered.

History has loading/error/refresh and Load older chats controls. Selecting unavailable details or an uncertain save blocks sending until Reopen saved chat succeeds or the Student starts a new chat. Delete chat → Confirm delete / Cancel is separate from logout and removes only the selected owned transcript. Demo remains session-only. Older answers are labeled historical rather than current official evidence. Actual Atlas/browser acceptance is pending; see TESTING.md.

## Consistent Student navigation (2026-12-07)

Student resources now share one sidebar/header with the desk's chat/history/profile/settings panels and My Concerns preview. Moving between University Information, Offices and Services, Procedures & Requirements, Academic Calendar, Official Announcements and About / Help changes the content and active navigation indicator while retaining the resource frame. All six sections are available from the sidebar. The prior standalone Information header/category strip is removed.

On desktop the common menu can collapse to an icon rail; on narrow screens Open navigation opens its drawer and selecting an item or dismissing it closes the drawer. AI Assistant/Profile/Settings/History update the current desk panel when already there and use its existing route otherwise. Create new chat reuses the current desk handler or starts a conversation before navigating back, with pending-answer protection. My Concerns keeps its current temporary preview/edit flow and truthful non-submission notice. Existing source/session/date/publication/access rules remain. See DESIGN.md and TESTING.md for implementation evidence and rendered-verification limits.

## Dedicated announcement storage update (2026-12-07)

The visible KBM draft/preview/save/publish/withdraw and Student announcement card flows stay the same. A new manual announcement save stores its source record in trail_db.announcements; ordinary knowledge drafts remain in knowledge_sources. Version history and retrieval chunks stay shared. The same Manager and Student endpoints read supported old and new records. Existing notices are not moved automatically. Storage separation does not make drafts or out-of-period announcements visible and does not establish why the owner's earlier notice was absent. See DATABASE.md and TESTING.md.

## Manual announcement flow update (2026-12-07)

Assigned KBM: New announcement → type title/message → choose topic → complete official reference and issue/start/end dates → Preview announcement → Save draft → explicitly publish the saved version when appropriate. Issuing Office remains server-derived. There is no document-upload panel in announcement mode. Save alone does not release content; withdrawal, history and current Office checks retain the existing workflow.

Student: Official Announcements → search or filter by issue month/year → View Details → read full message, period, Office and reference → close or refresh. Cards contain saved, currently eligible published records. The resource sidebar returns to existing chat/history/profile/settings and resource routes. Empty/error wording does not imply all university announcements are covered. See DESIGN.md for the owner-supplied layout; this supersedes the earlier generic announcement list presentation below.

## Office announcement workflow (2026-12-07)

Assigned active KBM -> Knowledge Source Management -> New announcement -> Office-derived issuer and Announcements category -> enter title/message/official reference plus issue/start/end calendar dates -> Preview announcement (no save or publication) -> Save draft -> inspect exact saved version -> Publish announcement with existing explicit confirmation. Scheduled periods stay unavailable until their Philippine start day. A later edit/period change requires a new saved version and explicit republishing; the previous public snapshot remains authoritative while eligible.

Student -> Information desk -> Official announcements -> date-eligible published entries, newest issue date first -> inspect message, period, issuing Office and official reference. Refresh reloads published information; a mounted focused list refetches at Philippine midnight. Existing role-protected navigation and anonymous published-information GET policy remain. No empty result implies that the university issued no other updates.

KBM -> saved published announcement -> Withdraw announcement -> enter reason -> Confirm unpublication -> catalog/AI eligibility revoked, versions/history retained. Expiry excludes the announcement on reads without deleting it or writing a new publication state. Revisions/restoration/deletion remain existing explicit source actions. Attachment persistence and notifications are deferred; no next phase or live acceptance was executed.

## KBM document text import (2026-12-07)

Assigned active KBM -> Knowledge Source Management -> new/editable private draft -> Upload PDF or Word -> choose PDF/`.docx` up to 5 MiB -> authenticated, Office-checked local backend extraction -> review text preview -> Use extracted text -> inspect/correct content and complete official provenance -> Save draft. File selection, preview and applying text do not create a source or publish anything. Existing explicit publication actions and retrieval gates remain separate. The binary document is not retained or made downloadable.

Picker cancellation, parser failures and Discard document preview leave existing edits intact. Cancel document import releases the editor and rejects late results. Office/session changes invalidate pending previews; the backend repeats authority checks after parsing. No Gemini or embedding request occurs during import. `.doc` conversion and scanned-PDF OCR are outside this implementation.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

Student Login -> existing backend-issued bearer session -> Dashboard or AI Desk -> wait for existing session restoration -> `askTrail()` sends current credential in POST `/api/chat` authorization header -> backend verifies session/active account/credentialVersion/completed password change/exact Student role -> existing published-knowledge retrieval and answer/citation flow. Anonymous/invalid credentials stop with 401 and Staff/restricted Students stop with 403 before chat processing. Refusals, query limits and publication freshness/generation checks remain in their existing sequence after authentication.

Browser refresh still restores only through `/api/auth/me`; no chat request is sent using an unverified stored role. Chat 401 -> clear current session and existing protected router returns to login. Chat 403 -> suspend protected UI -> revalidate `/api/auth/me` -> apply verified role/password-change routing, or show existing retry state for temporary verification failure. No automatic chat retry occurs. A delayed request for a prior session cannot append an answer/error into a new session's memory-only conversation. Logout and backend revocation remain effective. Explicit demo sessions use only the existing offline chat branch.

Information and citation downloads keep their existing navigation and anonymous GET contracts. The separately reported public-document eligibility inconsistency in API.md requires its own authorization; no public-information or document route was secured by this checkpoint. Rendered navigation and live persistence remain NOT TESTED.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Delete historical version: current assigned active Office Manager -> open eligible active private draft -> Version History -> Delete version N for a backend-eligible historical snapshot -> inspect irreversible source/version/revision confirmation -> confirm or Cancel. Confirmation does not save or discard unsaved editor changes. Transaction deletes only the target version and adds minimal audit while advancing source revision. UI retains the selected source/local edits, refreshes version history and removes only the deleted viewer. Existing Save/Discard/Cancel navigation remains functional, with later explicit Save using the returned revision.

Delete entire private draft: use existing Move to Trash first -> open eligible Trash draft -> keep Restore from Trash or choose Permanently Delete Draft -> select fixed reason category -> confirm irreversible deletion of all versions -> transaction erases exact-source draft content/chunks and retains a minimal tombstone -> clear selection and refresh Trash. There is no normal undo. Active drafts outside Trash and any source with protected publication/submission evidence are ineligible.

Stale revisions, lost assignment, inactive parents or uncertain cleanup return errors without blind retry. Failed local operations preserve unsaved edits except that existing lost-authorization guards clear stale Office data. Cancel a refresh prompt to retain edits; an uncertain commit requires inspecting current state before acting again. Published-source permanent removal remains a distinct two-phase revocation/cleanup operation; its API, Unpublish/Republish and published Student retrieval are unchanged.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Current active assigned Office Manager -> select eligible published/unpublished source -> save edits or explicitly discard/cancel through existing navigation protection -> Permanently Delete Knowledge -> select non-content reason category -> confirm irreversible removal -> commit retrieval revocation -> reauthorize and transactionally erase source-linked versions/chunks plus replace content-bearing source with minimal audit tombstone -> clear editor/history and refresh source list. This has no normal undo or Trash recovery.

If revocation fails, cleanup does not run. If cleanup fails after revocation, new retrieval stays blocked; the UI reports incomplete removal. Refresh Office and sources -> open content-free pending removal -> confirm Retry permanent cleanup with current revision and recorded reason. Reassignment transfers this recovery authority to the new current Office Manager; former or inactive Managers cannot continue. Inactive Office/account/assignment must be restored through separately authorized existing administration before cleanup can proceed. No automatic cleanup worker is added. Publish/Unpublish/Revise, read-only history, historical restore and private Draft Trash retain their existing behavior for sources not undergoing permanent removal.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Current Office workflow: Create Draft (5+ normalized characters) -> Edit and Save -> confirm exact saved-version Publish Knowledge (20+ saved characters plus title, issuing Office and official reference) -> local indexing and transactional activation -> Published. A new private revision may be opened, saved as another version and explicitly republished. Earlier eligible published content remains active until the replacement commits, unless explicitly unpublished.

Existing pending_review: read the saved content/version metadata -> explicitly publish the current saved version, or confirm Return to draft -> correct and save a new version -> publish. Missing historical provenance blocks release and is not reconstructed. Original submitter/timestamp/version history remain retained. There is no startup conversion or separate independent/self-approval step.

Unpublish: current Office Manager confirms a nonempty reason and current revision -> eligibility revoked transactionally -> retained saved draft can be corrected and published again. Unpublication does not delete records. Office handoff does not alter ownership/authorship; each transition checks live assignment authority. Office/account deactivation revokes management access under existing rules; it does not silently reinterpret an institutional publication as withdrawn.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Admin ends Manager A's Office assignment, then assigns active Manager B to the now-vacant active Office. The source officeId and creator attribution do not change. B can read inherited content/history, save eligible draft versions, restore eligible historical content, submit eligible saved drafts and manage Office Trash. A's valid login session alone gives no continued Office access: each operation re-resolves and locks the active assignment and parents. If A receives another Office, A's old-Office lookups fail as cross-Office requests. Office/Manager deactivation ends assignments; reactivation does not restore them.

Future owner direction is Draft -> Edit/Version History -> Publish -> Unpublish/Revise/Republish -> optional Permanent Deletion, without separate self-approval. That transition is NOT implemented here. Existing Submit for Review and pending_review records remain unchanged and non-public. The publication checkpoint must define explicit authorized handling of each pending exact version, reconcile review-state/UI/API changes and preserve original submission/provenance/history. Never bulk-convert pending records to published or reinterpret prior review metadata as publication approval.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

Manager opens eligible private draft -> Move to Trash -> save edits first, explicitly discard on successful transition, or cancel -> confirmed revision transition -> draft disappears from active catalog. Open Trash prompts before leaving dirty edits, then lists only the creator's deleted drafts in the current active Office. Select a draft for read-only content/history -> Restore from Trash -> confirm -> record returns to active draft catalog with the same saved versions. Restore does not submit or publish. Reassignment/deactivation removes access; stale requests must refresh and are never automatically retried.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

Manager opens an authorized Office source -> View version -> inspect read-only historical snapshot -> Restore as New Version -> explicit confirmation. If dirty, save first (then confirm against the new revision), discard on successful restoration, or cancel. Invalid/failed saves do not proceed. Restore success refreshes current source/form/history; conflict blocks further mutation pending refresh. Lost Office access clears private state through the existing access-loss handling. This does not approve, publish or index knowledge.

## P01B-UI-POLISH-ALL-ROLES-01 frontend flows (2026-12-01)

- Student routes remain `/` → `/dashboard` (or mandatory password change), with `/ai-desk` sharing the chat workspace, `/information` resources and `/ticket` explicitly remaining a local concern preview. `/explore` is a protected compatibility redirect to `/dashboard`.
- Staff Login role matching, Admin recovery hiding, Manager recovery and role destinations are unchanged. Both the recovery form shell and footer return Manager requests to `/staff-login` and Student requests to `/`. Mandatory password change still signs in again through the role-appropriate existing flow.
- Admin navigation still opens Student Management, Staff Management, Password Requests, Office Management and Office Assignments. Shared controls call existing handlers. Current-list searches do not fetch new records or expand authorization. View Student still carries an internal UUID and the selected record remains visible under filtering. Email reset link is a separate provider-dependent action; Admin assistance still requires the existing request/identity-verification workflow.
- Manager navigation opens the existing Office-scoped source workspace. Source selection, local filters, version history and saved-revision submission remain behind the existing Manager guards. With unsaved edits, source/new-draft/refresh/back actions first prompt Save/Discard/Cancel. Save continues only after confirmed save and scope checks; invalid/failed/conflicted saves stay in the editor. Discard performs the requested transition; Cancel retains the current edits. An Office change or lost access blocks stale saves and instructs the user to verify access. Browser/native route removal has best-effort warnings, not guaranteed recovery or local persistence.

Enabled destinations and API operations were checked in source and synthetic frontend tests. No live request, rendered navigation acceptance, Student concern submission, knowledge review/publication or new API flow was exercised or added. The existing session restoration gate and protected route conditions remain unchanged.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Active behavioral-flow reference; current modernization pending owner acceptance  
**Phase 00 status:** Closed — **READY WITH DOCUMENTED LIMITATIONS**  
**Current phase:** Phase 01A — backend and MongoDB work ongoing; completion not established  
**Originally prepared:** November 4, 2026  
**Last updated:** November 8, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** [DECISIONS.md](./DECISIONS.md)  
**Roadmap:** [PROJECT_PLAN.md](./PROJECT_PLAN.md)  
**Implementation reference:** [IMPLEMENTATION.md](./IMPLEMENTATION.md)  
**Related design document:** [DESIGN.md](./DESIGN.md)  
**Provenance:** Recovered from the P00-E4 clean backup and modernized under the current documentation checkpoint; recovery is not evidence of prior repository acceptance or operational success.

## 1. Purpose

This document defines the intended application flows and navigation behavior for TRAIL AI Desk.

Use it as the behavioral and authorization-boundary reference for user journeys. Visual presentation belongs in [DESIGN.md](./DESIGN.md), backend contracts in [API.md](./API.md), persistence obligations in [DATABASE.md](./DATABASE.md), and implementation evidence in [IMPLEMENTATION.md](./IMPLEMENTATION.md).

Its purpose is to:

- Describe how students, Admins, and Knowledge-Base Managers interact with the application.
- Preserve the original functional requirements and approved project decisions.
- Distinguish historical interface evidence from target workflows.
- Identify server-enforced authorization and institutional approval boundaries.
- Specify appropriate loading, empty, error, and confirmation behavior.
- Identify unresolved navigation and workflow decisions.
- Provide a foundation for future interface design, implementation, and acceptance testing.

This document is a controlled behavioral reference. It is not a verified map of current source-code routes or existing screens.

## 2. Sources and evidence status

Phase 00 closed **READY WITH DOCUMENTED LIMITATIONS**. Phase 01A backend and MongoDB work is ongoing, but database-backed flows remain unverified until accepted backend and persistence evidence exists. This lifecycle statement changes dependency status, not the approved meaning of the flows below.

The primary references are:

1. Original October 2026 SRS.
2. `REQUIREMENTS_TRACEABILITY.md`.
3. Approved P00-D records in `DECISIONS.md`.
4. Current [PROJECT_PLAN.md](./PROJECT_PLAN.md), subject to its stated acceptance status.
5. Current [IMPLEMENTATION.md](./IMPLEMENTATION.md), subject to its stated acceptance status.
6. Prior authorized Phase 00 historical inspection reports.

The following distinctions apply:

| Status | Meaning |
|---|---|
| Historical evidence | A previous authorized inspection described the behavior or interface |
| Approved requirement | The SRS or a later owner-approved decision requires the behavior |
| Proposed presentation | A suggested UI organization or interaction not yet specifically approved |
| Not verified | Current end-to-end behavior has not been demonstrated |
| Verified operational | Appropriate current execution evidence establishes the behavior |

Historical evidence describes an Expo/React Native application with authentication, a student dashboard, chat interactions, category browsing, administrative screens, and a local concern demonstration.

The current navigation tree, route filenames, screen completeness, and operational integrations remain unverified.

No exact Expo Router pathname, navigation stack, screen component, or API endpoint is asserted here.

## 3. Actors and application boundaries

TRAIL AI Desk has exactly three approved application roles.

| Role | Intended purpose | Critical restriction |
|---|---|---|
| Student | Access approved university information, chat, memoranda, and concern submission | Cannot perform protected institutional management or review operations |
| Admin | Perform authorized system administration and institutional content submission | Cannot substitute for independent Knowledge-Base Manager review |
| Knowledge-Base Manager | Submit eligible information where authorized and independently review institutional content | Cannot approve a version submitted by the same user |

The issuing university office is the originator and official approver/publisher of institutional information. It is not a fourth TRAIL application role and does not need a TRAIL login solely for this governance function.

Backend authorization must protect every restricted operation. Navigation visibility alone is insufficient.

## 4. Overall application flow

The conceptual entry sequence is:

1. The user opens TRAIL AI Desk.
2. The application establishes whether a valid authenticated session exists.
3. If no valid session exists, the user receives an appropriate authentication entry point.
4. If authentication succeeds, the backend establishes the user's authorized role.
5. The application presents appropriate navigation and available actions for that role.
6. Protected requests remain subject to backend authorization.
7. A session that expires, is revoked, or becomes invalid must not retain access to protected functionality.
8. Logout ends the authenticated experience and removes access to protected screens and data.

The final screen hierarchy, navigation labels, deep-link behavior, and exact redirect rules require subsequent design and implementation validation.

No role should be inferred from an untrusted frontend preference or silently defaulted to Student after an authorization failure.

## 5. Authentication and account flows

### 5.1 Login

**Relevant requirements:** FR-001, FR-003, FR-004, FR-005; NFR-007.

**Approved target sequence**

1. A registered user enters valid credentials.
2. The frontend submits credentials to the approved backend authentication service.
3. The backend validates the credentials and applicable account status.
4. The backend establishes an authenticated session and authorized role.
5. The interface shows only role-appropriate navigation.
6. Protected backend actions independently verify authorization.

**Failure and exception handling**

- Invalid credentials produce a clear, non-sensitive error.
- Network or database failure must not be presented as an incorrect password without evidence.
- An expired session requires appropriate reauthentication.
- An unknown or unauthorized role must not receive privileged access.
- Duplicate login submissions should not create contradictory UI states.

**Evidence status:** Current code and local tests establish authentication and exact backend guards for Student, Admin, and Knowledge-Base Manager accounts. The owner separately reports successful live Admin authentication. Knowledge-Base Manager live persistence and rendered UI behavior were not exercised in this checkpoint.

#### Current Staff entry

**Status:** ADMIN AND KNOWLEDGE-BASE MANAGER AUTHENTICATION INTEGRATED AND LOCALLY TESTED

The public `/` Student Login and `/staff-login` Staff Login provide two-way in-app navigation. Staff Login offers exactly Admin and Knowledge-Base Manager selections. The selected expected role is validated by the backend before session creation: Admin enters `/admin-dashboard`, Knowledge-Base Manager enters `/kb-manager-dashboard`, and mismatched or Student accounts receive a generic authentication failure without a staff session.

Staff Login hides Forgot Password when Admin is selected. Selecting Knowledge-Base Manager reveals a link to the manager recovery request form. The form returns a generic confirmation; eligible active manager requests enter the Admin review queue without a public reset token. Switching back to Admin immediately removes the link. Student Login and its Admin-managed Student recovery flow are unchanged.

Newly provisioned Knowledge-Base Managers must replace the temporary password before their dashboard route becomes available. Frontend protected routes complement exact-role backend guards and do not grant API permission by themselves.

### 5.2 Password recovery

**Relevant requirements:** FR-002, NFR-007.

The target includes:

1. A registered user requests password recovery.
2. The backend validates the request and applies appropriate privacy safeguards.
3. The user follows the authorized recovery mechanism.
4. The backend enforces token or equivalent recovery validity, expiry, and reuse prevention.
5. The user receives an accurate completion or failure message.

The current public flow returns a generic response and creates a deduplicated pending assistance notification only for an eligible active Student. It does not issue a reset token or require email delivery. The notification is visible only through Admin-protected operations and does not prove requester identity.

An Admin may initiate a reset only for an active Student account. The backend uses the registered address, applies cooldown/rate controls, and reports success only after the configured sender accepts the email. The Admin never receives the token or reset URL.

### 5.3 Logout and session expiry

**Relevant requirements:** FR-005, NFR-007.

The target behavior includes:

- A discoverable logout action for authenticated users.
- Appropriate session invalidation.
- Removal of access to role-protected information.
- Prevention of stale responses reappearing as authenticated content after logout.
- Clear recovery when a session expires during a workflow.

Current logout and invalidation behavior requires integrated verification.

## 6. Student dashboard and information navigation

**Relevant requirements:** FR-004, FR-013–FR-016; NFR-001–NFR-002.

### Target sequence

1. The authenticated Student enters the student-facing application.
2. The dashboard presents understandable navigation to available information and services.
3. The student chooses an information category or feature.
4. The application retrieves or displays eligible approved institutional information.
5. Relevant source details are presented where needed.
6. The student can navigate back or change topics without losing appropriate context.

Potential categories include the SRS subjects of enrollment, academic calendars, documentary requirements, university offices, public contacts, services, policies, and procedures.

The final category taxonomy, labels, hierarchy, and visual arrangement are not yet approved.

### Information coverage

An available interface does not prove that the required institutional content has been approved and ingested.

Where approved information is missing, the application must communicate its knowledge-base limitations rather than fabricate an answer.

Private student records, grades, schedules, financial balances, or protected records from other university systems remain outside the authorized scope.

## 7. Student AI chat flow

**Relevant requirements:** FR-006–FR-012, FR-036; NFR-003–NFR-006, NFR-009.

**Approved target sequence**

1. The Student enters the chat interface.
2. The Student submits a university-related question.
3. The interface displays an appropriate processing state.
4. The backend authenticates the relevant request and retrieves eligible institutional evidence.
5. The backend uses appropriate authorized AI processing where configured.
6. The response is grounded in approved source passages.
7. The interface displays the answer and substantively supporting citations.
8. The Student may ask a follow-up question with relevant permitted conversation context.

### Evidence and citations

The system must not:

- Retrieve pending, rejected, withdrawn, or otherwise ineligible institutional versions.
- Present unsupported claims as verified university information.
- Treat a citation marker alone as proof of factual accuracy.
- Reveal another user's conversation or private information.

A citation presentation should allow a student to understand which official evidence supports the relevant claim. Exact citation components require future design approval.

### Insufficient evidence

If the knowledge base lacks sufficient approved information:

1. The system communicates the limitation clearly.
2. It avoids inventing an official answer.
3. It may present appropriate available source information or a neutral next step, without falsely claiming coverage.

### Provider or retrieval failure

The interface should show a truthful service error and appropriate retry behavior.

A failed real backend request must not silently switch to simulated successful retrieval.

## 8. Official memoranda and announcements flow

**Relevant requirements:** FR-017–FR-019; D-008.

### Target sequence

1. The Student opens the memoranda or announcements feature.
2. The interface presents approved information and an understandable reporting-period selection mechanism.
3. The Student selects a period, including support for the current week.
4. The system interprets the period using the approved Asia/Manila boundaries.
5. Eligible memoranda are filtered using applicable publication, effective, or reporting dates.
6. Matching records are displayed with the issuing office, relevant date, and official source.
7. The Student may inspect the supporting details.

### No-results state

When no approved memoranda are found for the selected period, the application must state that **no matching approved records are available in the TRAIL knowledge base**.

It must not assert that the university issued no memoranda.

### Open design details

- Exact beginning and ending of the current week.
- Additional selectable periods.
- Whether results use list, card, or another presentation.
- Date sort order.
- Treatment and display of superseded or withdrawn memoranda.

These decisions require later approval.

## 9. Student concern submission flow

**Relevant requirements:** FR-020–FR-023; D-009; NFR-009.

### Target sequence

1. The authenticated Student opens the concern-submission feature.
2. The interface explains the purpose and required information.
3. The Student completes the form.
4. Frontend validation identifies missing or invalid entries.
5. Backend validation independently checks the submission.
6. The backend stores the concern privately and durably.
7. The system returns the actual outcome.
8. The interface displays a truthful submission confirmation or failure message.

### Confirmation boundary

The following events must remain conceptually distinct:

- The application accepted a submission.
- The concern was durably saved.
- An authorized university office acknowledged the concern.
- An authorized university office resolved the concern.

The interface must not label a saved concern as officially received or resolved without an authorized workflow supporting that claim.

The exact concern fields, attachment support, office routing, acknowledgement procedures, and retention durations require later specification.

### Privacy and duplicate handling

- Concerns must not enter public knowledge retrieval.
- Students must not access other students' concern records.
- Only authorized users may access protected concern information.
- Retry or duplicate-submission behavior must not create misleading confirmations.
- A failed save must not be displayed as successful.

### Current status

Historical evidence supports a local demonstration preview, not verified durable submission.

## 10. Admin application flow

**Relevant requirements:** FR-003, FR-024–FR-035; NFR-007, NFR-011–NFR-012.

The Admin must authenticate under the distinct Admin role.

Proposed Admin-facing workflows include:

- Appropriate application administration.
- Authorized user/account management.
- Institutional source registration.
- Official webpage submission.
- Document upload.
- Manual institutional entry submission.
- Viewing permitted source status and operational information.

The Admin Dashboard links to `/student-management`, `/staff-management`, and `/password-requests` through its responsive navigation and management actions. Its overview uses the corresponding protected APIs for returned Student and Knowledge-Base Manager list sizes (up to 100 each) and the backend's pending-request count; failed metrics remain unavailable instead of appearing as zero. A search and role selector filter only the returned account preview, and opening a management route provides the full existing workflow. Knowledge-source controls are not presented in the Admin workspace. University Office Management, KB Manager Office Assignment, and Settings are visible only as disabled Planned content.

### 10.1 Implemented Student provisioning sequence

1. A real authenticated Admin opens `/student-management` from `/admin-dashboard`.
2. The screen loads up to 100 existing Student accounts through protected `GET /api/admin/students`.
3. The Admin enters an approved name, Student ID Number, and registered email.
4. Protected `POST /api/admin/students` accepts only those fields, assigns `role: student`, preserves the internal UUID, and stores the Student ID in an embedded profile.
5. The backend generates an initial password, reuses the existing secure provisioning service, and returns the identity summary and password once after confirmed insertion.
6. The UI hides the password by default, supports explicit reveal/copy controls, and instructs the Admin to deliver it privately.
7. The new Student uses the existing email-based Student Login and is routed to `/change-initial-password`.
8. The backend verifies the current temporary password, stores only the new salted-scrypt hash, clears the initial-change flag, and increments `credentialVersion` so every temporary-password session is invalid.
9. The Student signs in again with the new password and may enter the ordinary Student route group.

An ambiguous network failure is not automatically retried; the Admin is instructed to refresh the list before another attempt. Existing Students without a Student ID or initial-change flag are not automatically modified. Public self-registration remains disabled, and Student ID-based login remains a separate future checkpoint.

### 10.2 Implemented password-assistance sequence

1. A Student submits the existing generic Forgot Password form.
2. For an eligible active Student account, the backend deduplicates a pending internal assistance record without issuing a reset token, requiring email delivery, or changing the generic public response.
3. A real Admin sees the backend-derived pending count on `/admin-dashboard` and opens `/password-requests`.
4. After completing the approved identity-verification procedure, the Admin confirms verification and approves the pending request.
5. One transaction replaces only the active Student credential, sets the mandatory-change flag, increments `credentialVersion`, and marks the request handled. A random temporary password is returned once to the Admin for approved private delivery.
6. The Student signs in with the temporary password, is restricted to `/change-initial-password`, and must replace it before using normal Student features.

Neither a pending record nor knowledge of the registered email is proof of identity. Dismissal does not modify credentials, and manual status changes cannot mark a request handled.

Admin submission of institutional content does not replace independent Knowledge-Base Manager approval.

Any previous Admin-oriented interface that allows direct approval must be reconciled with the newer approved separation-of-duties model.

## 11. Knowledge-Base Manager application flow

### P01B-WEB-SESSION-PERSISTENCE-01 reload behavior (2026-11-30)

On web startup, the root layout waits for session restoration before mounting login or protected screens. A stored token/expiry pair is checked through `/api/auth/me`; successful verification supplies the actual account role and mandatory-password-change state. Existing role guards and login redirects then determine the authorized destination. Invalid/expired/revoked/inactive-account sessions return to normal login navigation. Temporary verification failures show a blocking retry screen and a Clear session and sign in action rather than granting offline access or silently discarding the credential. Tab refresh is supported; browser/tab closure may remove sessionStorage and require login. Demo sessions remain memory-only. Explicit logout removes the persisted credential.

### P01B-OFFICE-MANAGEMENT-01 Admin directory flow (2026-11-30)

A real Admin selects University offices or Manage Offices on `/admin-dashboard` to enter `/office-management`, registered in the existing Admin-only protected stack. The Admin searches a bounded directory including inactive records, creates an Office or selects Edit, and saves through protected Office APIs. Deactivate first shows an inline confirmation with the Office name; Activate restores only the Office's active flag. Refresh/retry reloads actual records. Dashboard navigation and sign-out remain available. Office assignments are Planned; no staff assignment or knowledge ownership changes occur in this flow.

### P01B-CUSTOM-KB-MANAGER-UI-01 dashboard navigation (2026-11-25)

An authenticated Knowledge-Base Manager opens `/kb-manager-dashboard`, sees counts and a searchable preview from the protected source list, and uses Knowledge sources or Create a draft to open `/knowledge-source-management`. The existing source-management screen handles draft creation, creator-eligible edits, version history, and review submission. Returning to the dashboard refreshes the source preview. Sign out returns to Staff Login. Independent review, publication, assigned office, student concerns, and settings remain disabled Planned navigation; the dashboard does not invoke them.

**Relevant requirements:** FR-003, FR-024, FR-030–FR-035; D-002–D-006, D-010.

The Knowledge-Base Manager must authenticate using a separately enforced role.

The implemented foundation provides a protected dashboard with real total, draft, pending-review, and approved source-status counts and a manager-only source-list operation. It links to the implemented draft creation, eligible editing, version-history, and review-submission workspace. Independent approval, rejection, publication, indexing, office assignment, and office-specific concern routing remain unavailable until their governed workflows are separately implemented.

### Independent review sequence

1. The manager opens an authorized source-review workflow.
2. Pending submissions are displayed with relevant provenance and version information.
3. The manager selects a specific submitted version.
4. The interface presents the exact submitted material and associated official references.
5. The backend verifies that the reviewer is authorized and is not the submitter of that version.
6. The manager chooses an authorized approval or rejection action.
7. The backend records the decision, reviewer identity, exact version, and relevant history.
8. The interface displays the actual resulting state.

### Required safeguards

- A submitter must not approve their own submitted version.
- Missing mandatory provenance must prevent approval.
- A changed version must undergo fresh approval.
- An approval decision must apply to the exact reviewed version.
- Unauthorized or stale review attempts must not silently succeed.

The final screen names, review controls, comments, and rejection-reason requirements are open design details.

A Knowledge-Base Manager may submit content where authorized, but another eligible manager must conduct the independent review.

## 12. Institutional source submission and approval lifecycle

**Relevant requirements:** FR-025–FR-035; D-003–D-006, D-010.

### 12.1 Official provenance

Before TRAIL can publish institutional information for student retrieval:

1. The issuing university office officially approves and publishes the information.
2. An authorized Admin or Knowledge-Base Manager submits the source.
3. TRAIL records the exact submitted content version and provenance.
4. An independent Knowledge-Base Manager reviews that version.
5. Only an approved and otherwise eligible version becomes available for processing and retrieval.

### 12.2 Submission channels

The SRS identifies:

- Registered official university webpages.
- Institutional document uploads.
- Manual entries or updates based on relevant university offices.

Manual entries require both an issuing office and an independent official supporting reference.

### 12.3 Pending-content processing

While a version is pending or otherwise unapproved:

- It is not eligible for student-facing retrieval.
- It must not be transmitted to external AI generation or embedding providers.
- Any internal parsing or staging must preserve this restriction.

After appropriate approval, the version may become eligible for authorized downstream processing.

### 12.4 Changed sources

When a registered source changes:

1. The system detects or receives the changed material.
2. It creates or identifies a distinct new version.
3. The new version remains pending.
4. It receives a fresh independent review.
5. Only after the required approval may it become eligible.

An earlier approved version may remain eligible during review only if it is still valid and has not been officially withdrawn or superseded.

### 12.5 Rejection, withdrawal, and supersession

The interface must accurately represent source eligibility and decision history.

Rejected or withdrawn material must not remain student-retrievable through stale indexes, cached results, or inappropriate fallback behavior.

Detailed database states and transition names remain unapproved technical design details.

## 13. Loading, empty, error, and recovery flows

Every significant user journey should consider:

| Situation | Required user-facing behavior |
|---|---|
| Request in progress | Display an understandable processing state |
| Empty approved dataset | Explain that available approved records do not match the request |
| Invalid form fields | Identify correctable input problems |
| Authentication rejected | Deny entry with appropriate feedback |
| Session expired | Protect private data and require appropriate recovery |
| Forbidden operation | Deny action; backend remains authoritative |
| MongoDB unavailable | Show a truthful backend-service limitation |
| AI provider unavailable | Explain processing failure without inventing an answer |
| Network interruption | Permit an appropriate safe retry |
| Duplicate submission | Avoid misleading success or duplicate durable records |
| Stale review/version | Prevent approval of a version other than the one reviewed |
| Source withdrawn | Prevent display as currently approved institutional evidence |

Exact text and visual error components belong in the approved design specification.

## 14. Demonstration behavior

**Relevant decision:** P00-D-DEMO.

Historically documented demo functionality may remain during early development when clearly labeled.

The interface must distinguish:

- Simulated or local demonstration data.
- Real authenticated services.
- Real approved institutional information.
- Real saved student concerns.

Demo operation must not silently hide a production service failure.

The temporary demo fallback is intended to be retired from the live application after real MongoDB-backed operation, authentication, and all three backend roles are verified, subject to separately approved work.

No immediate demo removal is authorized.

Current backend and persistence limitations should be read from [IMPLEMENTATION.md](./IMPLEMENTATION.md) and [DATABASE.md](./DATABASE.md). This flow document intentionally does not duplicate private infrastructure details.

## 15. Navigation and interaction principles

These principles guide the proposed application flow without committing to an unapproved visual layout:

- Navigation must be clear and understandable.
- Each role should see actions appropriate to that role.
- Protected information must remain server-protected.
- Users should know when an action is pending, completed, rejected, or unavailable.
- Forms should provide clear validation and recovery paths.
- Citations should lead users to relevant supporting evidence.
- Critical confirmation messages should accurately represent backend results.
- Sensitive information should not remain visible after unauthorized access or session termination.
- Existing frontend routes must be inspected before exact paths are documented.

These principles support NFR-001–NFR-004 and applicable functional requirements.

## 16. Flow-to-requirement register

The following identifiers are local planning references, not new SRS requirement IDs or approved code route names.

| Flow ID | Target flow | Primary requirements |
|---|---|---|
| AF-01 | Login and role-based entry | FR-001, FR-003, FR-004, NFR-007 |
| AF-02 | Password recovery | FR-002, NFR-007 |
| AF-03 | Logout and session expiry | FR-005, NFR-007 |
| AF-04 | Student dashboard and information categories | FR-004, FR-013–FR-016 |
| AF-05 | Evidence-grounded chat | FR-006–FR-012, FR-036 |
| AF-06 | Selected-period memoranda | FR-017–FR-019 |
| AF-07 | Private student concerns | FR-020–FR-023 |
| AF-08 | Admin protected functions | FR-003, FR-024–FR-029 |
| AF-09 | Institutional source submission | FR-025–FR-029 |
| AF-10 | Independent Knowledge-Base Manager review | FR-030–FR-032 |
| AF-11 | Change detection, versions, and audit history | FR-033–FR-035 |
| AF-12 | Error, loading, and recovery behavior | FR-011–FR-012, NFR-003–NFR-004 |
| AF-13 | Temporary explicit demo behavior | FR-012, NFR-004; P00-D-DEMO |

Security, privacy, accessibility, and source-governance obligations apply across multiple flows.

## 17. Open navigation and workflow decisions

The following are not approved implementation details:

| Area | Open question |
|---|---|
| Entry navigation | Exact authentication and role landing screens |
| Student navigation | Tab, sidebar, stack, or other layout |
| Knowledge navigation | Final institutional category hierarchy |
| Chat | History display, citation interaction, and session controls |
| Memoranda | Period options, week boundaries, and sort order |
| Concerns | Exact fields, receipt presentation, and routing |
| Admin | Exact account and source-management actions |
| KB Manager | Review-screen layout, rejection reasons, and review notes |
| Responsive design | Approved device-specific navigation behavior |
| Session handling | Exact redirect and recovery states |
| Accessibility | Approved testing criteria and interaction details |

The application implementation or future approved design may resolve these items. This document does not decide them implicitly.

## 18. Verification and acceptance

Accepting this document means its behavioral descriptions, role boundaries, evidence labels, and requirement mappings are accurate. It does not establish that a route, screen, database write, provider call, or end-to-end journey currently works.

Before these flows are described as operational, later authorized tests should establish:

1. End-to-end authentication and session handling.
2. Backend authorization for all three approved roles.
3. Correct student dashboard and navigation behavior.
4. Retrieval exclusively from eligible approved source versions.
5. Substantive claim-level citation support.
6. Accurate insufficient-evidence responses.
7. Selected-period memorandum behavior and Manila-time boundaries.
8. Private, durable concern submission.
9. Independent Knowledge-Base Manager review and denial of self-approval.
10. New approval for changed source versions.
11. No external AI or embedding processing of pending content.
12. Accurate errors during backend, database, and provider failures.
13. Clear separation of demo and real-service behavior.
14. Appropriate usability, accessibility, and supported-device behavior.
15. Traceability to original SRS requirements and applicable approved decisions.

Historical implementation reports and historical passing-test totals are insufficient as current acceptance evidence.

## 19. Documentation updates and project authority

Future revisions must be supported by approved design decisions, authorized repository inspection, or current test evidence.

Update this document when an approved workflow, role boundary, navigation decision, API contract, persistence outcome, error/empty state, or current journey test changes the supported behavior. Synchronize affected details with [DESIGN.md](./DESIGN.md), [API.md](./API.md), [DATABASE.md](./DATABASE.md), [IMPLEMENTATION.md](./IMPLEMENTATION.md), [SECURITY_PRIVACY.md](./SECURITY_PRIVACY.md), and [TESTING.md](./TESTING.md) without duplicating their evidence registers.

When exact screens and routes are verified, the document may be expanded with:

- Navigation hierarchy.
- Actual route and component references.
- Role-to-route authorization mapping.
- Screen-state and interaction diagrams.
- Test evidence for each user journey.

Do not replace original requirements with inferred interface behavior.

`DESIGN.md` should specify how accepted flows are presented visually; `APP_FLOW.md` remains the reference for their behavior and authorization boundaries.

The project owner retains authority over scope, design, implementation, repository actions, acceptance, and phase advancement.

Preparation or acceptance of this document authorizes no work by itself. Phase 01A commands, inspections, edits, and database operations must remain within an explicit owner-authorized scope; an approved coordinated batch may cover its internal files and checks.

## Implemented manager source-preparation flow (P01B-KNOWLEDGE-SOURCE-MANAGEMENT-01)

1. An authenticated Knowledge-Base Manager opens the protected dashboard and selects **Manage knowledge sources**.
2. The manager may view genuine protected source metadata and version history.
3. The manager creates a manual office-information draft with issuing-office provenance and an official supporting reference, or edits an eligible source they created.
4. Every save creates a new immutable draft version; any existing approved active version is retained.
5. **Submit for review** requires confirmation and changes the draft to `pending_review`.
6. Submission locks that draft but does not approve, publish, index, or expose it to Student retrieval. Independent review remains a separate future checkpoint.


## P01B-OFFICE-ASSIGNMENT-01 / P01B-SESSION-REFRESH-UI-01 flow (2026-11-30)

Admin Dashboard and Staff Management open `/office-assignments` inside the Admin-only protected stack. The Admin selects a Manager, reviews its current Office/history, selects an eligible Office, and confirms assignment/reassignment or ends a current relationship. Refresh reloads real lists after success or conflict. Office/Manager deactivation ends current relationships; reactivation requires a new explicit assignment. The Manager dashboard reads only its own assigned Office. Assignment is not authorization for knowledge review/publication or concern routing.

On browser refresh, the root still blocks routing until sessionStorage credentials pass `/api/auth/me`. Normal verification has an accessible spinner with no visible Verifying session text; failures retain retry and clear-session controls.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 flow (2026-11-30)

After Manager login, the dashboard loads its assigned Office and protected Office source list. An unassigned Manager sees Admin-assignment guidance and cannot create drafts. The source workspace loads the active Office, lists only its sources, and allows existing creator-eligible draft edits, versions and submission. Backend ownership is assigned automatically. Reassignment/termination/deactivation changes scope on the next API operation; Refresh Office and sources clears stale selections on scope change. Another Office's private drafts and unassigned legacy sources cannot be opened through Manager APIs. Student published retrieval is preserved. Independent review/approval, ownership transfer and legacy ownership claiming remain future checkpoints.
