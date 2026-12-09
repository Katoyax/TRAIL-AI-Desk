# TRAIL AI Desk — Interface Design and User Experience Guide

## Live concern workspaces in the existing Student/KBM design (2026-12-09)

My Concerns uses the common Student sidebar/header and navy/gold/white tokens, with an owned-history/filter panel and a private entry/thread panel. Available Office choices, account-derived identity, bounded subject/category/details, loading/empty/failure states and explicit Saved by TRAIL wording replace the live preview-only form. Wide layouts use side-by-side panels; narrow layouts stack them. Demo remains visibly preview-only.

KBM Student Concerns uses the same persistent KBM frame as Knowledge Base/University Information/Announcements. Office inbox threads show private text, replies and recorded dates; updates have explicit status choices and closure confirmation/90-day expiry wording. Unsaved text is protected during guarded route/KBM navigation; uncertain saves preserve the draft/retry reference, and a failed detail refresh has a retry action. No private local/browser persistence, Admin concern page, automatic notification or attachments. Rendered browser/device acceptance remains unverified; isolated UI/export evidence is in TESTING.md.

## Separate KBM content destinations (2026-12-09)

Implemented locally after the owner approved the shared-collection diagram. Knowledge Base prepares university evidence for chatbot answers; University Information prepares browsable campus entries that can also support the chatbot. The existing shared KBM frame, document-text preview, official-reference controls and unsaved-edit decisions remain. Lists, detail selection and Trash are separated by content type even when categories match. New Knowledge Base drafts default to General information; University Information retains its four category choices. Restoring a different historical destination clears the old editor and identifies the matching menu.

This supersedes the earlier broad Knowledge Base list/category-only University subset presentation below. Storage and existing publication eligibility are reused; this is not a completed independent-review workflow or live visual acceptance. See TESTING.md.

## KBM sidebar: Archived Content removed (2026-12-09)

Owner requested removal of the unneeded Archived Content menu item. The shared KBM sidebar no longer renders that Planned placeholder on desktop, collapsed rail or mobile drawer. Working destinations and the remaining Settings placeholder keep their existing treatment. Historical menu designs below describe earlier states; this correction does not remove saved source/version records or the editor's existing Trash controls.

## University Information portal and KBM destination (2026-12-09)

Owner approved a familiar university information portal using the existing Student design and requested a dedicated KBM creation tab. Student University Information now uses a campus-guide heading, search field, wrapping category filters (All information, About USTP, Policies, Procedures, Requirements), compact cards, issuing Office/date metadata and View details. Wide layouts use wrapping card columns; narrow layouts stack cards. Details open in a scrollable dismissible modal with the full plain text and the existing SourceCard official-reference/provenance controls. No fabricated summary, reviewer, date or step numbering is introduced; snippets are truncated original text.

Loading, unavailable/retry, empty, no-match and explicit unverified-demo states are distinct. Search/filter/refresh and response replacement close previous details. Published/update dates use Asia/Manila and missing dates remain explicit. All Student sections retain the existing frame; announcements retain their separate board.

The KBM sidebar now includes University Information under the common navy/orange frame, with selected state, mobile drawer and desktop collapse. Its Office-scoped editor provides New university entry and four labeled category choices, official reference, private save and existing version/publication/Trash controls. The general Knowledge Base remains the broader non-announcement catalog, including these same records; no duplicate entry is required. Rendered browser/native accessibility and owner visual acceptance remain pending. Current isolated checks are in TESTING.md.

## Working Admin Activity Logs (2026-12-09)

The owner's approved Admin log viewer replaces its Planned menu entry. It retains the common Student/Admin navy sidebar, orange selected marker, white header, shared typography, profile and desktop/mobile navigation. The page shows fixed action labels, Manila timestamps, Admin actor and shortened opaque target references, explicit result text and expandable safe references. Category/result controls, date/Admin-reference fields, Apply/Clear/Refresh, loading/error/retry/empty states and bounded Load more support review without changing records. Completed includes successful no-op requests; rejected and unconfirmed wording avoids inventing rollback or success. No knowledge/announcement section, sample activity feed, export or delete control is added. Student and KBM layouts remain unchanged in this checkpoint; rendered accessibility and browser/native review remain pending.

## Activity Logs belongs in Admin navigation (2026-12-07)

Owner requested removal of Activity Logs from KBM and addition to Admin. KBM no longer displays that item. Admin displays Activity Logs in ADMINISTRATION above the ACCOUNT divider, using the existing icon/Planned treatment and disabled state. No working activity-log page or collection is implied; bounded source inspection found only the earlier KBM placeholder. Other menu items, shared sidebars, Student UI and scrollbar styling remain unchanged. Current verification is in TESTING.md.

## Student sidebar scrollbar included (2026-12-07)

The owner's follow-up screenshot identifies the Student sidebar, which the previous staff-only change intentionally excluded. Student navigation now shares the same thin thumb and transparent-track styling as Admin/KBM, including WebKit fallback and forced-colors support. This follow-up authorizes only the Student scrollbar appearance; its layout, menu items, buttons and content remain unchanged. Rendered browser acceptance remains pending; see TESTING.md.

## Staff sidebar scrollbar track (2026-12-07)

Owner requested removal of the white sidebar scrollbar background. Admin and KBM navigation scrollers now have scoped IDs and web-only thin scrollbar styling with transparent tracks, a muted draggable thumb and brighter hover/focus feedback. Older WebKit browsers receive equivalent thumb/track rules with arrow buttons removed. High-contrast mode may use system colors/dimensions. Student and main-content scrollbars are unchanged. Native scrolling and existing navigation remain; browser/OS-specific rendered acceptance is pending in TESTING.md.

## Staff profiles match the Student card (2026-12-07)

Owner approved a read-only Admin profile and requested matching Student design for Admin/KBM profiles. StaffProfile follows the inspected Student profile's YOUR WORKSPACE heading, 820px content width, responsive padding, rounded white card, 60px pale initials avatar and NAME / EMAIL / ACCOUNT labels. KBM adds its current assigned Office and account-change guidance. Student profile implementation remains unchanged.

Admin My Profile appears under ACCOUNT above Settings on every Admin page. Admin and KBM header avatars open their profiles using existing navigation handlers, including unsaved-draft decisions for KBM editors. Profile pages retain each role's full sidebar/drawer and one content scroller. No editable account/password controls or unsupported profile actions were added. Actual checks and pending rendered acceptance are in TESTING.md.

## KBM/Admin menu simplification (2026-12-07)

Owner requested one Knowledge Base entry instead of duplicate Knowledge Base / Upload Documents destinations and removal of the top yellow sidebar buttons. KBM retains Knowledge Base with PDF/Word import inside its editor; Announcements remains separate. KBM's top announcement shortcut and Admin's top Manage Students shortcut are removed, including their unused styles. Regular menu links, active styling, shared frames, collapse/drawer controls and identity avatars remain. Student UI is unchanged. This supersedes earlier descriptions of these shortcuts and the separate upload menu; TESTING.md records current checks and pending visual review.

## KBM matches Student and Admin — owner correction (2026-12-07)

The owner clarified that the screenshot supplies menu items only. KBM now uses the existing Student/Admin navy sidebar, orange action/selection edge, yellow initials avatar, USTP logo, white header, shared typography and matching 246px desktop / 80px collapsed navigation. Mobile uses the same drawer controls. The separate dark/purple interpretation below is historical and superseded, not an accepted design direction.

Dashboard, Knowledge Base, Upload Documents, Announcements and My Profile retain KbmWorkspaceLayout across normal, loading, empty and service-error states. Announcements has its own list, manual form and page wording; it is excluded from Knowledge Base, Upload Documents and the dashboard's knowledge counts/preview. New announcement creation exists only on the Announcements page. Archive, Activity Logs and Settings remain Planned/disabled. Unsaved navigation/logout, provenance and publication controls remain. Rendered browser/native acceptance is pending; see TESTING.md.

## Historical KBM screenshot styling — superseded (2026-12-07)

KbmWorkspaceLayout follows the owner's supplied dark KBM Portal reference: rounded charcoal panel, TRAIL / AI DESK identity, gray portal strip, purple current-section highlight, MAIN MENU / ACCOUNT groups and red Logout. Dashboard, Knowledge Base, Upload Documents, Announcements and read-only My Profile keep this frame. Below 900px the menu uses a dismissible drawer. Editor keyboard handling and scrolling remain inside the frame. Student/Admin colors are unchanged.

Archived Content, Activity Logs and Settings remain Planned/disabled; existing Trash is not presented as an archive. Upload/announcement links reuse Office-scoped workflows, and unsaved editor navigation/logout retains Save / Discard / Cancel. Rendered browser/native acceptance remains pending; see TESTING.md.

## Shared Admin frame across menu destinations (2026-12-07)

Owner reported that the menu disappeared after leaving the redesigned dashboard. The dashboard, Student accounts, KB Manager accounts, password requests, University offices and Office assignments now all render AdminWorkspaceLayout. It supplies the same sidebar, white header, account identity, desktop collapse and narrow-screen drawer. Active navigation and the header breadcrumb follow the page rather than always indicating Dashboard.

Management pages retain their own content scrollers inside the shared frame, avoiding a second page scroller. Their standalone branded headers and partial Office menus are removed; existing Back to dashboard actions remain in the page and keep credential clearing. Existing forms, warnings, confirmations and data handling remain. Sidebar navigation replaces the departing route, while choosing the current section only dismisses the drawer. The native status-bar foreground matches the common light header on all six routes. This supersedes the earlier dashboard-only frame scope below. Actual isolated checks and outstanding browser/native visual acceptance are in TESTING.md.

## Admin dashboard matches the Student workspace (2026-12-07)

Owner requested that the shown Admin dashboard use the Student UI's colors and design. It now uses the same deep navy sidebar, orange actions/selection edge, yellow initials avatar, white header, icon family and shared system typography. The dashboard uses rounded neutral metric cards, a larger greeting, a search icon/field, readable account rows and rounded action panels. Existing counts, account filters and active/inactive labels remain based on their current protected data.

AdminWorkspaceLayout supplies a 246px desktop sidebar with an 80px collapsed rail, and a dismissible navigation drawer below 900px. It retains existing Admin management links, a disabled Planned Settings control and real logout. Header initials are a display element rather than an unsupported profile action. Student chrome color literals are moved unchanged into shared Brand tokens, keeping the existing Student appearance as the reference. The Admin native status-bar foreground follows its white header. Scope is the shown dashboard and its presentation helpers, not a redesign of every management form.

Current isolated interaction/type/lint/export evidence is in TESTING.md. No automated rendered browser/device review was available; visual acceptance remains pending.

## Student history persistence presentation (2026-12-07)

The existing shared Student frame is retained. Chat History now lists saved titles, message counts and dates from account-scoped metadata, opens the selected transcript, and supplies Refresh history, Load older chats and explicit Delete chat confirmation controls. Loading, retrieval failure and unconfirmed saves have visible status/recovery controls; the composer is blocked while selected history cannot be trusted. Live history/privacy wording explains logout preservation and historical answers. Demo copy remains explicit about temporary chats. No unrelated layout or visual design change is intended. Synthetic handler/type/export checks are recorded in TESTING.md; rendered browser/device verification remains pending.

## Consistent Student sidebar and header (2026-12-07)

Owner requested consistent Student navigation after switching from Official Announcements to University Information removed the sidebar. All six Information sections now render inside the same StudentResourceLayout as the announcement board: University Information, Offices and Services, Procedures & Requirements, Academic Calendar, Official Announcements and About / Help. The duplicated standalone header/category strip is removed. The existing announcement sidebar/header colors, dimensions, account identity and resource-page padding are shared; selected navigation follows the actual section rather than always highlighting announcements.

The same frame now surrounds AI Assistant, Chat History, Profile, Settings and the My Concerns prototype. One menu supplies all resource and account actions, an AI Assistant return action and My Concerns navigation. The desktop sidebar supports an 80px icon rail and returns to its full 246px width; below 900px it uses the same dismissible drawer everywhere. The navigation list scrolls independently while the account identity stays at its base. Selecting the current resource closes the drawer without pushing another route. Resource titles, header and mobile padding use the same presentation across sections.

Chat and concern pages retain their own scroll/keyboard containers inside the frame, avoiding a nested content scroller. Existing local panel/new-chat handlers preserve composer clearing, conversation state and pending-answer guards. My Concerns retains its explicit temporary preview-only wording and existing form behavior. Resource data/loading/error/session/announcement-date logic is unchanged. The native status-bar style follows the common light header on information and concern routes. Isolated interaction, type, lint and export results are in TESTING.md; rendered browser/device acceptance remains outstanding. This supersedes the older per-page navigation presentation below without changing publication or concern-submission policy.

## Dedicated announcement storage update (2026-12-07)

The owner-authorized dedicated announcements collection changes storage, with no new screen, field or navigation action. KBM manual authoring and Student cards keep their existing API contracts. New announcement source records use trail_db.announcements; the same screens support legacy records still in knowledge_sources. Shared versions/chunks preserve history and retrieval. Current-period and publication rules still control Student visibility. Live Atlas and actual-record visibility remain unverified; see DATABASE.md and TESTING.md.

## Manual KBM announcements and student layout (2026-12-07)

Owner approved a manual KBM announcement editor and supplied a Student announcement layout. Announcement mode now uses Announcement title, Announcement message, required topic chips (Academic, Student Services, Events & Activities, Advisories), Office-derived issuer, official reference and issue/effective dates. Document import and document number are hidden in announcement mode. Ordinary knowledge drafts keep their import aid. Preview and explicit save/publication/withdrawal confirmations remain.

The Student Official Announcements section now has a dark campus-resource sidebar, orange chat actions, real account initials, search, an issue-month selector, compact topic/icon/date cards and orange View Details actions. The first visible card receives the reference's yellow treatment as presentation only; this is not a stored priority or institutional ranking. Topics come from saved metadata, never inferred from the text. No sample notices from the screenshot are seeded.

Search matches title, message, Office and topic. Available issue months include the year; All months clears the month filter. Details show the full current message, Office, dates and existing source reference in a bounded scrolling dialog. Refresh, loading/error, removal and filter changes cannot retain a detached details snapshot. Below 900px the sidebar uses a dismissible drawer; below 650px cards/actions wrap. Sidebar chat/history/profile/settings/resource/logout controls use existing functionality; no placeholder theme toggle is added. Current-date filtering, session isolation and Philippine-midnight refresh remain.

This supersedes the earlier announcement import and generic-list presentation below. Compilation and synthetic interaction checks are recorded in TESTING.md; rendered desktop/mobile acceptance is still outstanding.

## Office announcement workflow (2026-12-07)

Knowledge Source Management now includes **New announcement** alongside New draft. It uses the existing guarded editor and source list, sets category=Announcements, derives the issuing Office, and requires issue/effective start/effective end date fields. The Office/category fields are read-only in announcement mode. Dates use YYYY-MM-DD with explicit inclusive Asia/Manila wording. **Preview announcement** displays the current title, Office, dates, message and reference in a bounded plain-text preview clearly marked not a publication. Existing document text import remains available without pretending to retain an attachment.

Save draft remains explicit. **Publish announcement**, **Republish saved version**, and **Withdraw announcement** reuse the existing saved-version confirmations, revision checks and required withdrawal reason. The source list/editor shows derived announcement status, and distinguishes a new private draft from the existing published period. Unsaved-change decisions, error/loading states, version history and existing deletion workflows remain.

The existing Student Information desk **Official announcements** section shows current published entries newest issue date first, with Office/source provenance, current badges and a refresh action. It excludes locally expired/future entries, refetches at Philippine midnight while focused, and rejects prior-session responses. Empty/error wording retains the distinction between an empty TRAIL collection and absence of university announcements. No separate route, notification center or student submission UI was added. Compilation and isolated interaction checks do not establish rendered browser/native acceptance.

## KBM document text import (2026-12-07)

The existing draft editor now offers **Upload PDF or Word** for an editable Office draft. A compact import panel states the PDF/`.docx`, 5 MiB and text-only limits. The response appears in a selectable, bounded-height plain-text preview with filename, file size and character count. **Use extracted text** explicitly replaces Institutional content and fills an otherwise blank title from the filename; it preserves other metadata. **Discard document preview**, picker cancellation and read errors preserve local edits. A cancelled or obsolete import cannot restore a preview after session/scope changes. Import controls are unavailable for protected, pending or trashed sources.

Importing does not save or publish. The Manager must inspect the text, complete issuing office and official supporting reference, and save through the existing draft action. Original files are not retained as attachments; scanned PDFs need OCR and older `.doc` needs conversion. This adds a text-entry aid without changing source types or publication authority. Synthetic interaction/picker checks and compilation are recorded in TESTING.md; rendered browser/native acceptance remains outstanding.

## Knowledge Source Management layout correction (2026-12-07)

The owner authorized a presentation fix for `/knowledge-source-management`. Its desktop workspace now uses a maximum width of 1320px and gives more available space to the editor. The assigned Office summary and Refresh/Trash actions share a wrapping toolbar instead of stacked full-width buttons. Source navigation begins with its heading/New draft action, followed by search, visibly selected status filters, and a descriptive empty state. The editor has a separate heading/status badge, compact source-format summary, spaced fields and a taller content area. Shared Brand, typography, spacing, radius and minimum-target tokens are reused; helper/error/history text has explicit readable typography.

Existing list/editor panels still stack below 900px with 16px horizontal padding. Draft fields, API calls, Office scope, access controls, publication/deletion confirmations, version history and unsaved-edit protection are unchanged. This checkpoint does not add file uploads or change knowledge governance. Type checking, targeted lint, 51 isolated UI interaction checks and the 21-route web export passed; these checks do not establish browser rendering or screen-reader acceptance. The supplied screenshot appears to use reduced browser zoom; resetting Chrome to 100% with Ctrl+0 is a separate user action. No browser zoom setting is modified by application code.

## P01B-PUBLIC-DOCUMENT-ELIGIBILITY-01 (2026-12-03)

Existing SourceCard/citation download links and their ordinary browser opening are preserved; no frontend controls, typography, layouts or authentication flow changed. The backend now resolves such links only to an eligible exact public saved file. An unavailable, stale, withdrawn, private, trashed or removed document returns a content-free 404 instead of private file bytes; storage outages use the existing sanitized 503 convention. A new private draft cannot replace a still-valid earlier published attachment, and no bearer header is needed to open an eligible public link.

The endpoint retains no-store and safe attachment headers. Previously downloaded or cached files cannot be withdrawn from a client. Isolated HTTP and existing frontend source-link tests are evidence of contracts/handlers only; Chrome download behavior, mobile link opening, cache behavior, keyboard and screen-reader rendering remain NOT TESTED in this checkpoint. Manual acceptance is recorded in TESTING.md.

## P01B-STUDENT-CHAT-AUTH-01 (2026-12-03)

The existing Student Dashboard and AI Desk share StudentDesk and retain their chat, message, citation and navigation design. Real chat waits for existing session restoration before sending the current bearer credential. A rejected/expired session returns through the existing sign-out/protected navigation flow. A backend 403 rechecks `/api/auth/me` with the existing neutral verification indicator; backend-confirmed role or mandatory password change then determines access. A temporary verification outage shows the existing blocked-access error/retry screen rather than protected content. Ordinary chat outages retain the current session and existing retry UI; requests are not silently repeated.

Late chat answers and errors are discarded if the asking session has been signed out or replaced. Explicit demo mode remains labeled, offline and separate from authenticated backend chat; absent API configuration alone no longer substitutes demo knowledge for a real session. No layout, typography, public citation link, Staff Login, recovery or Office workflow redesign was made. Source-level service/handler tests are automated evidence only: rendered Chrome, mobile, keyboard and screen-reader acceptance remain NOT TESTED.

## P01B-READINESS-HARDENING-01 (2026-12-03)

The Knowledge Source Management dirty-state instruction now says Save a version before publishing. Trash and historical restoration confirmations describe private saving/publication without implying a new review submission or separate approval action. Existing pending_review notices intentionally retain historical wording explaining previously submitted records and their explicit Publish/Return to draft choices. Controls, layout, status values and publication behavior are unchanged. A frontend handler regression checks the direct-publication wording and absence of the retired instruction.

Backend persistence failures now surface through existing error/retry UI as503 outside explicit development demo mode. This checkpoint does not change Student session guards or chat bearer transport; the proposed access change is documented in API.md. Rendered browser/mobile/keyboard/screen-reader acceptance remains NOT TESTED.

## P01B-KNOWLEDGE-DRAFT-AND-VERSION-DELETION-01 (2026-12-02)

Knowledge Source Management retains its panels, typography and existing workflows. Version History shows Delete version N only when the backend marks that saved version deletable. Current, indexed, submitted/published, uncertain and Trash versions have no deletion control. The inline irreversible confirmation names source/revision/version and explains that viewing/restoring that snapshot will no longer be possible. Cancel preserves state. Dirty local edits are explicitly retained; deletion never invokes Save. Success advances the known saved source revision, refreshes history and removes a deleted historical viewer while leaving the editor/baseline and unrelated viewer unchanged.

Trash retains Restore from Trash and read-only version inspection, adding Permanently Delete Draft only with backend eligibility. A separate inline confirmation explains that every saved version is erased and cannot be recovered from Trash, requires an existing fixed reason category and provides Cancel. Shared ActionButton, FormField, StatusBadge, AppText and responsive panels are reused; no Alert.alert dependency or new UI package. Successful deletion clears the selected source/editor/history and refreshes Trash. Failures preserve local edits and require refresh rather than silent save/discard or automatic retries. Lost Office authorization still follows the existing access-clearing guard.

Synchronous busy guards prevent duplicate clicks. Source/revision-bound confirmations and session/Office/request-generation checks prevent stale responses from replacing another selection. If deletion commits but history refresh fails, success is reported accurately together with a refresh error and further mutations are blocked. Source-level handler tests pass; rendered Chrome/mobile, keyboard focus and screen-reader acceptance are NOT TESTED.

## P01B-OFFICE-KNOWLEDGE-PERMANENT-REMOVAL-01 (2026-12-02)

Knowledge Source Management adds Permanently Delete Knowledge only for compatible published/unpublished Office sources, distinct from Unpublish Knowledge, Create Private Revision and Move to Trash. Shared ActionButton, FormField, StatusBadge and AppText provide inline irreversible warning, exact source/revision/generation, required reason categories, Cancel, explicit final confirmation and busy/duplicate protection. No Alert.alert dependency. The warning identifies that retained content/versions/chunks cannot be recovered through normal UI and external copies are outside this action.

Unsaved edits disable deletion and explain Save first or use the existing Refresh Save/Discard/Cancel decision. Cancel preserves edits; no implicit discard occurs. Errors require refresh, never blind retry. Pending cleanup appears as a content-free read-only source with a Cleanup pending badge and Retry permanent cleanup; its recorded reason is immutable. Completion clears selection, editor/history state and the removed catalog entry, then refreshes. Other source/version/Trash/publication controls and responsive layout remain unchanged. Rendered Chrome/mobile, keyboard focus and screen-reader acceptance are NOT TESTED.

## P01B-OFFICE-KNOWLEDGE-PUBLICATION-01 (2026-12-02)

Knowledge Source Management replaces Submit for Review with Publish Knowledge / Republish saved version and an inline confirmation naming the saved version UUID and source revision. Confirmation explicitly covers content correctness, official reference, authorized Student access and exact-version release. Unsaved edits disable publication; Save/Discard/Cancel navigation protection remains. Published sources expose Create Private Revision; existing pending_review sources expose Publish Knowledge and Return to draft. Incompatible formats/statuses and Trash do not expose publication controls.

Unpublish Knowledge uses an inline required reason and explicit confirmation. Publication state, exact released version/generation and retained action history are displayed separately from draft/history status. Mutation busy guards prevent duplicate clicks; stale/conflicted results require refresh. The Manager dashboard uses Published wording and removes obsolete independent-review navigation/planned-publication claims. Student SourceCard says Published by Office / Published on using actual release metadata, while legacy verification display remains unchanged. No independent verifier or URL-check timestamp is invented. Shared typography, controls, responsive panels and source/version/Trash/dirty-state guards remain. Rendered browser/device acceptance NOT TESTED.

## P01B-OFFICE-KNOWLEDGE-AUTHORITY-01 (2026-12-02)

Office Assignments states one active KB Manager per University Office and one active Office per Manager. The existing catalog displays Occupied (disabled) or Available using the protected occupancy API. Current Office remains excluded from reassignment. Unknown/failed occupancy does not become vacancy. Refresh clears stale selection/confirmation; synchronous request guards prevent double confirmation. A concurrent assignment may still cause an actionable backend conflict.

Knowledge Source Management removes creator-only editing/submission/Trash controls. Eligible drafts in the assigned Office are available to its current Manager, including inherited drafts. When present, original creator ID is shown as provenance without inventing a name. Source/version/Trash history, inline confirmations and unsaved-edit decisions remain. Non-draft states stay read-only. Dark branding/layout and all existing navigation remain; no Publish/Unpublish/Delete controls were added. Rendered acceptance remains pending.

## P01B-KNOWLEDGE-CONTENT-VALIDATION-01 (2026-12-02)

Knowledge Source private draft creation/editing and historical restoration now accept at least 5 characters after existing text normalization/trimming (maximum 750,000 unchanged). Title, issuing office and official supporting reference retain existing validation. Submission separately requires at least 20 characters in the persisted draft version, checked inside the existing Office transaction before any submission write; shorter content returns 400. Frontend save and submit feedback distinguish these thresholds. Version viewing and Trash retention/undelete remain unchanged. No schema, authorization or Student retrieval changes.

## P01B-KNOWLEDGE-DRAFT-TRASH-01 (2026-12-02)

Knowledge Source Management adds Open Trash / View active sources using the existing unsaved navigation decision. Trash has its own empty state, deletion date/actor information and read-only editor/version viewing. Eligible creator-owned private drafts expose Move to Trash; deleted drafts expose Restore from Trash. Shared ActionButton, AppText and existing panels provide inline confirmations, busy guards and errors. Dirty deletion offers Save before Trash, Discard edits and move to Trash, or Cancel. Failed saves/transitions retain edits; successful deletion discards unsaved edits only after confirmation. No Alert.alert dependency or redesign.

## P01B-KNOWLEDGE-VERSION-RESTORE-01 (2026-12-02)

Version history now provides View controls and a separate selectable read-only snapshot below the editor. Shared ActionButton, StatusBadge and AppText styling is retained. The viewer does not replace unsaved form content. An inline Restore as New Version confirmation explains the new private revision. With edits, Save edits first uses the existing save path, Discard edits and restore replaces local edits only on confirmed restore success, and Cancel restoration preserves editing. No Alert dependency. Legacy snapshots without provenance explain why restoration is unavailable. Rendered acceptance remains NOT TESTED.

## P01B-UI-POLISH-ALL-ROLES-01 (2026-12-01)

The Student experience remains chat-focused, with readable shared body typography for messages and larger citation metadata/links. Existing resource, source-link, profile/settings, concern-preview and logout handlers remain connected. Settings now accurately distinguishes transient chat history from restored sign-in. The legacy protected Explore screen redirects to the Student dashboard instead of showing developer tutorials. Student Login and Staff Login already use the shared branded layout and were retained; hero and monospace exceptions remain.

Admin and Manager dark rails retain their layouts/branding but use DashboardNavItem and compact MetricCard. Preview names/emails can wrap instead of being silently truncated; small management captions use the shared caption floor. Management forms/actions now reuse FormField/ActionButton/StatusBadge where suitable. Student/Staff/request search explicitly covers the returned list only. Selected Student context is pinned under filtering. Manager lifecycle confirmation is located inside the affected account row, with busy/disabled Confirm/Cancel and separate error feedback. Office Assignment selection, same-Office exclusion, history and confirmations are preserved, with shared buttons/statuses and readable reason labels. Office Management was left unchanged.

Student recovery and Manager recovery have distinct instructions and consistent role-appropriate Back navigation. The separate Student email-reset action is labeled Email reset link and explains that delivery configuration is required. Token-reset fallback wording requests Admin assistance rather than promising new emailed links. Mandatory password change says the user's workspace rather than incorrectly describing every role as Student. Session-restoration error actions use shared controls; its verification gate/timing is unchanged.

### Unsaved knowledge drafts

The editor compares all supported form fields with the last successfully opened/saved baseline. A visible live unsaved indicator and current-list search/status filters accompany the existing responsive panels. Switching source, New draft, Refresh and dashboard navigation offer inline Save and continue, Discard and continue, or Cancel switching. Invalid or failed saves preserve edits and do not continue. Saves have a synchronous duplicate guard, recheck the active Office using the existing protected read, and submit the existing source revision to the backend. Conflicts block retry until the source is reopened; access loss clears inaccessible content and explains that the draft was not saved. Submission is unavailable while edits are unsaved and still confirms the exact saved revision; submission never approves/publishes/indexes knowledge.

Router beforeRemove interception complements the workspace controls; web beforeunload registers an advisory native-browser warning. These platform behaviors have not been rendered-tested and are not a guarantee against every browser close, reload, native gesture, process termination or forced logout. No autosave, persistent draft cache or new recovery endpoint was added. Inline decisions use cross-platform controls, not Alert.alert. Rendering at narrow/wide sizes, 200% zoom, software keyboards and screen readers remains NOT TESTED.

## P01B-UI-MANAGEMENT-POLISH-01 — Office Management adoption (2026-12-01)

Office Management retains its dark Admin rail, USTP logo, existing responsive form/directory cards and navigation. Its create/edit inputs and directory search now use FormField; save/new/edit/status/confirmation/refresh actions use ActionButton; Active/Inactive indicators use explicit StatusBadge labels. Shared typography, control sizes, focus styles and wrapping are reused instead of page-specific input/button styles. Contact details are displayed as selectable text, including optional email/phone/website, without adding external-link handlers or showing missing values as undefined.

The official Office name is labeled required; description, location, public contact email/phone and website are labeled optional. Blank websites remain valid, including clearing an existing value. Nonempty URLs must be full HTTP(S) URLs without credentials, matching the existing backend policy; email/name validation feedback appears by the field. Duplicate-name conflicts appear at the name field; other save errors appear near the form with refresh-before-retry guidance. Success uses polite live feedback.

Inline deactivation confirmation remains inside the affected row and explains assignment termination and non-restoration on reactivation. Confirm/Cancel and row actions have Office-specific accessible names and disabled/loading states. Status failures are shown beside the Office even when no confirmation is open. A shared in-flight ref guards Save and lifecycle operations; no automatic write retry was introduced. Search retains its existing debounced API behavior, with clear-search, truthful loading/empty/error/retry states and bounded-list wording. Cards/rows constrain width and text is not truncated. Rendered keyboard/focus, mobile, long-content and font-scaling acceptance remain NOT TESTED.

## P01B-UI-DESIGN-SYSTEM-01 — shared foundations (2026-11-30)

Typography remains authoritative in `src/constants/typography.ts`; `AppText` continues applying the platform system family without disabling font scaling. University assets, login hero/monospace exceptions and dark staff rails are unchanged. This checkpoint adopts shared foundations in a bounded set of components, not every page.

| Foundation | Location / contract |
|---|---|
| Brand colors | `src/constants/brand.ts`: retain Brand navy/blue/gold, canvas/surface/pale, ink/muted/onNavy, line/inputBorder and semantic success/warning/error. No replacement palette. |
| Spacing | Existing DeskSpace: 4/8/16/24/32/48; reuse in new shared controls and feedback. Screen-specific layout values may remain during incremental adoption. |
| Radius | DeskRadius: input/button 12, panel 16, card 18, pill 999. Panel/button names expose existing values rather than introducing another radius scale. |
| Status surfaces | DeskStatus success uses existing #E6F6EE, warning goldPale, error existing #FFF0F1, neutral pale; text colors reuse Brand. Status labels remain explicit and come from actual application state. |
| Controls | DeskControl minimum target 44, comfortable height 52, 1px border, pressed opacity .85 and disabled opacity .6. Heights are minima; labels wrap and controls can grow. |
| Elevation | DeskElevation flat 0 / raised 2. Existing surfaces remain flat. Raised elevation is optional for platforms supporting native elevation; no universal shadow effect or default raised card was added. |
| Focus / hover | Existing global.css visible keyboard outlines and hover treatment remain; disabled native controls are now excluded from hover styling as well as aria-disabled controls. Native touch pressed feedback remains in the shared button. |

`src/components/ui-controls.tsx` provides:

- **ActionButton:** primary, secondary, danger-outline and inverse-on-dark variants; label/accessibilityLabel, onPress, loading, disabled, comfortable sizing, optional icons and container style. A missing handler, loading or disabled state makes the action unavailable. Text stays visible during loading. Disabled actions do not invoke the handler. Use the inverse variant on dark surfaces.
- **FormField:** visible label, accessible name, optional hint/error and inputRef; forwards normal TextInput props. It preserves platform keyboard/autocomplete behavior and applies shared input typography, boundaries and optional error feedback. Existing forms can reuse `controlStyles.input` while retaining their current structure. A search field is the same FormField with an accurate search label and existing search handler; no separate search client was introduced.
- **StatusBadge:** explicit label and success/warning/error/neutral tone. The badge has no authority to change backend status, role or knowledge eligibility; callers must map real states deliberately. Never infer approval from a color.

Existing `FormButton` delegates to ActionButton while keeping its public props. DeskForm retains its shell/navigation and exports shared input styling. The Student/Manager Forgot Password field uses FormField without changing recovery submission. DashboardHeader logout, DashboardCard actions/planned badge and DashboardError retry use shared controls; MetricCard and feedback use shared typography/tokens. Repeated local button-state styles were removed from those helpers.

Example usage:

```tsx
<ActionButton label="Refresh list" onPress={refresh} variant="secondary" loading={loading} />
<FormField label="Search accounts" value={query} onChangeText={setQuery} />
<StatusBadge label="Pending review" tone="warning" />
```

Keep existing inline confirmations as cross-platform inline panels; new adoption can compose ActionButton with their current confirmation/identity-verification handlers. No Alert.alert wrapper, duplicate confirmation system, generic navigation shell or speculative empty-state API was added. Screen-specific navigation and confirmation migrations require their own bounded adoption work. Rendered desktop/mobile, focus, large-font and screen-reader acceptance remain NOT TESTED; automated evidence is in TESTING.md.

## P01B-UI-RESPONSIVE-ACCESSIBILITY-01 (2026-11-30)

Knowledge Source Management stacks its list/editor panels below 900px, uses 16px mobile horizontal content padding and full-width shrinkable panels, and retains the existing wrapping desktop columns and university identity. Panel headings/actions may wrap; source titles remain untruncated. Inputs use shared body typography and bounded widths; long single-line reference URLs remain editable through native input scrolling. The screen uses iOS padding/Android height keyboard avoidance with scrollable forms and handled keyboard taps. Action controls have at least 44px minimum height and may grow with scaled text; busy/disabled/selected semantics, descriptive source labels, loading announcements and live error/success feedback are included.

Staff Login retains the two approved role choices. Web uses a browser-native select with an explicit Login as label and the shared font/focus styling, allowing platform keyboard and screen-reader behavior. iOS/Android keep the existing disclosure with a selected-role accessibility value and correctly checked radio options. Admin selection still hides Forgot Password; Manager selection still opens Manager assistance. These are presentation changes, not changes to backend role enforcement.

Admin/Manager overview headers and heading rows can wrap/shrink, Admin account filters wrap, and primary button text may grow/wrap. Shared dashboard headers/errors no longer force a minimum 220px error-copy width. Dark rails, cards, routes, AppText font-scaling defaults, intentional hero typography and monospace exceptions remain intact. Source-level checks pass; actual narrow/wide rendering, 200% zoom, screen readers, software keyboards and platform select appearance remain NOT TESTED.

**Project:** TRAIL AI Desk  
**Institution:** University of Science and Technology of Southern Philippines (USTP), Cagayan de Oro Campus  
**Document status:** Living design reference — recovered from the P00-E4 backup and modernized through an owner-authorized documentation batch  
**Lifecycle status:** Phase 00 closed — READY WITH DOCUMENTED LIMITATIONS; Phase 01A ongoing  
**Historical provenance:** Prepared November 4, 2026 under P00-E4A; backup provenance does not independently prove historical acceptance  
**Modernized:** November 8, 2026  
**Requirements baseline:** Original October 2026 SRS — FR-001–FR-036 and NFR-001–NFR-012  
**Decision baseline:** `DECISIONS.md`  
**Roadmap:** `PROJECT_PLAN.md`  
**Implementation reference:** `IMPLEMENTATION.md`  
**Workflow reference:** `APP_FLOW.md`

## 1. Purpose

This document establishes a design reference for the TRAIL AI Desk user interface.

It addresses:

- Readability and usability.
- Navigation and information hierarchy.
- Consistent interaction patterns.
- Student-facing information and chat presentation.
- Institutional citation and memorandum presentation.
- Private concern-submission experiences.
- Admin and Knowledge-Base Manager management interfaces.
- Loading, empty, error, and confirmation states.
- Responsive interfaces and supported-device considerations.
- Accessibility requirements.
- Design consistency and acceptance criteria.

This document does not assert that the current application already meets these standards.

It also does not approve a specific visual theme or authorize frontend development.

Developers and Codex should consult this document for authorized frontend, interaction, accessibility, and role-specific workflow work. Actual implementation status belongs in `IMPLEMENTATION.md`, user journeys belong in `APP_FLOW.md`, and executed verification belongs in `TESTING.md`.

## 2. Design authority and evidence status

The original SRS provides the required user-facing functionality and relevant non-functional constraints.

`DECISIONS.md` governs the approved three-role architecture, independent institutional knowledge review, citation support, memoranda, concerns, and demo transition.

`APP_FLOW.md` describes the intended behavior and workflow boundaries.

`IMPLEMENTATION.md` separates historical application evidence from the approved target.

Design details must be classified appropriately.

| Classification | Meaning |
|---|---|
| SRS requirement | Behavior or quality explicitly required by the original specification |
| Approved decision | Later project-owner-approved direction |
| Design principle | Guidance intended to support those requirements |
| Proposed design | UI choice requiring owner review or approval |
| Historical interface | Screen or behavior described in earlier evidence |
| Verified design | Implementation or test result confirmed through current evidence |

A proposed interface pattern must not be described as an approved design merely because it is included here.

## 3. Historical frontend baseline

Prior authorized evidence identifies an application using:

- Expo v57.
- React Native.
- Expo Router.
- TypeScript.
- Historically documented authentication screens and navigation.
- Student dashboard and chatbot interfaces.
- University information browsing.
- Administrative management interfaces.
- Explicit local demonstration functionality.

Historical presence of these elements does not establish current usability, accessibility, responsive behavior, or integration correctness.

The exact screen hierarchy, component library, design tokens, theme values, and existing visual implementation remain to be verified through authorized inspection.

No existing screen should be redesigned solely because this document proposes a possible pattern.

## 4. Design goals

The interface should help users:

1. Understand where they are in the application.
2. Identify available actions appropriate to their role.
3. Find relevant university information efficiently.
4. Distinguish official approved information from unavailable or unverified content.
5. Read AI answers and their supporting evidence.
6. Select memorandum reporting periods clearly.
7. Submit private student concerns with confidence about the actual result.
8. Recover appropriately from errors.
9. Understand whether a session or feature is operating in demo mode.
10. Perform institutional review actions without confusing submission, approval, or publication authority.

The resulting design must remain consistent with the application's authorized information boundaries.

## 5. Design principles

### 5.1 Clarity

Navigation, headings, instructions, input labels, and status messages should use understandable language.

Critical actions should not depend on ambiguous icons alone.

### 5.2 Consistency

Similar actions should use consistent control placement, visual language, validation feedback, and interaction behavior.

### 5.3 Accuracy

The interface must truthfully represent the underlying system state.

A successful-looking screen must not hide a failed backend operation.

### 5.4 Evidence visibility

University information should make relevant citations and source details understandable and accessible.

### 5.5 Privacy

Sensitive student information should not be inadvertently exposed through shared screens, error messages, navigation history, or unauthorized access.

### 5.6 Accessibility

Readable text, sufficient contrast, appropriate touch controls, and understandable feedback are required by the SRS.

### 5.7 Progressive disclosure

The interface should present essential information clearly while allowing users to inspect supporting details when relevant.

This is a design principle, not an approval of any specific expandable component.

## 6. User roles and interface boundaries

The approved roles are:

1. Student.
2. Admin.
3. Knowledge-Base Manager.

Each role needs an appropriate user experience without compromising backend authorization.

### Student

The student interface must prioritize:

- University information.
- Chat and evidence.
- Memoranda and announcements.
- Concern submission.
- Personal session controls.

### Admin

The Admin interface should support authorized administration and source-submission functions.

Exact administrative permissions and visual structure remain subject to later design and RBAC approval.

### Knowledge-Base Manager

The Knowledge-Base Manager interface must support independent institutional source review and appropriate knowledge eligibility management.

It should visually distinguish submission actions from independent review decisions.

The system must not infer permissions from frontend appearance.

## 7. Information architecture and navigation

### 7.1 Navigation objectives

The design should provide:

- Understandable feature names.
- Clear hierarchy.
- Orientation within the current area.
- Predictable return navigation.
- Appropriate role-specific destinations.
- Discoverable session actions.
- Safe handling of protected routes.

### 7.2 Open layout decisions

The following are not yet approved:

- Bottom tabs versus side navigation.
- Drawer menus.
- Header arrangement.
- Navigation depth.
- Dashboard card arrangement.
- Role-specific landing page design.
- Mobile versus web navigation differences.

The final information architecture should be selected using actual application requirements, current source evidence, and owner feedback.

### 7.3 Navigation and authorization

Role-specific navigation is a usability feature, not the primary security mechanism.

Protected backend operations must reject unauthorized users even when a route or endpoint is accessed directly.

## 8. Visual identity and styling

### 8.1 Institutional identity

The interface should be appropriate for a USTP-oriented student information assistant.

Use of university branding, logos, official typography, or institutional identity assets should follow applicable owner-approved guidance and asset permissions.

The document does not establish an official university brand manual or authorize unverified branding choices.

### 8.2 Visual design choices awaiting approval

The following remain open:

| Design element | Current decision status |
|---|---|
| Primary and secondary colors | Not yet approved |
| Light and dark theme support | Not yet approved |
| Font family and type scale | Shared system-font typography implemented in P01B-GLOBAL-TYPOGRAPHY-STANDARDIZATION-01; rendered acceptance remains pending |
| Logo and icon treatment | Not yet approved |
| Corner radius and elevation | Not yet approved |
| Layout spacing system | Not yet approved |
| Illustration and imagery rules | Not yet approved |
| Component-library selection | Not yet approved |
| Motion and animation style | Not yet approved |

A future design-system checkpoint may propose exact values after relevant historical UI inspection.

### 8.3 Visual hierarchy

Until specific styling is approved, designs should prioritize:

- Distinct page and section headings.
- Clear primary actions.
- Readable body text.
- Understandable information groupings.
- Consistent spacing.
- Appropriate emphasis for errors and approvals.
- Unambiguous interactive elements.

Specific implementation tokens must not be invented as current project standards.

## 9. Typography, contrast, and accessibility

### Shared typography implementation

The frontend uses the platform system sans-serif font. On web, `src/global.css` selects `system-ui, -apple-system, Segoe UI, Roboto, sans-serif`; native text uses the platform system default. No custom university font file is bundled or claimed as official. `src/constants/typography.ts` owns the semantic scale, and `src/components/app-text.tsx` applies the common font to application text across Student, Admin, and Knowledge-Base Manager screens.

| Use | Size / line height | Weight |
|---|---|---|
| Page title | 28 / 36 | Bold (700) |
| Section heading | 22 / 30 | Semibold (600) |
| Card heading | 18 / 26 | Semibold (600) |
| Body | 16 / 24 | Regular (400) |
| Form label | 14 / 20 | Medium (500) |
| Button | 14 / 20 | Semibold (600) |
| Navigation label | 14 / 20 | Medium (500) |
| Caption | 12 / 18 | Regular (400) |

Apply semantic tokens to new screen styles instead of copying size and weight literals. Existing large login hero text, compact data labels, and monospace temporary-password/code fields remain intentional exceptions. Let React Native scale text with user font settings, and keep long account names and knowledge titles in flexible containers. Rendered mobile and web typography acceptance is not yet verified for this checkpoint.

**Relevant requirements:** NFR-001, NFR-002, NFR-010.

The interface must provide:

- Readable text.
- Sufficient foreground/background contrast.
- Appropriately sized touch controls.
- Clear input labels.
- Understandable instructions.
- Distinguishable control states.
- Feedback that is not conveyed by color alone.
- Usable layouts on the supported device and browser set.

Future approved design and testing should establish:

- Exact accessibility conformance targets.
- Minimum font-size guidance.
- Contrast thresholds.
- Touch-target dimensions.
- Keyboard and focus-management requirements.
- Screen-reader labeling.
- Dynamic text scaling.
- Zoom and viewport handling.

These numerical and technical standards are not silently approved by this document.

## 10. Responsive design

TRAIL AI Desk is intended for supported Android devices and modern web browsers identified through testing.

The design must account for different screen sizes and input methods.

Future design work should evaluate:

- Small mobile viewports.
- Larger mobile screens.
- Web browser layouts.
- Text wrapping and content overflow.
- Form usability.
- Source and citation presentation.
- Tables and administrative review controls.
- Touch versus pointer/keyboard interaction.

Exact breakpoints and adaptive layouts require later approval.

No claim of device compatibility is established through this document.

## 11. Common interface components

A proposed component inventory includes:

| Component | Intended purpose |
|---|---|
| Page heading | Identify the current area |
| Navigation control | Move between available features |
| Form field | Capture required input |
| Validation message | Explain correctable input issues |
| Primary action | Identify the main action on a screen |
| Secondary action | Provide an alternative or return path |
| Loading indicator | Show ongoing work |
| Empty-state presentation | Explain unavailable or absent records |
| Error presentation | Describe failed operations truthfully |
| Confirmation feedback | Communicate a verified completed action |
| Source/citation presentation | Identify supporting institutional evidence |
| Status presentation | Distinguish pending, approved, rejected, or unavailable states where relevant |
| Session control | Support authenticated account actions |

This inventory represents design categories, not confirmed existing React Native components.

Final component props, styles, names, and code locations require authorized implementation work.

## 12. Authentication and session screens

**Relevant requirements:** FR-001–FR-005, NFR-007.

Authentication design should support:

- Understandable credential fields.
- Clearly labeled submission controls.
- Appropriate error feedback.
- Password-recovery access.
- Visible processing feedback.
- Consistent post-login orientation.
- Discoverable logout functionality.

Design considerations include:

- Avoiding sensitive credential disclosure.
- Preventing repeated submission confusion.
- Recovering from expired sessions.
- Preserving appropriate privacy after logout.
- Denying access when roles or sessions are unauthorized.

Public self-registration is not assumed to be approved.

The precise layout and wording require later design review.

### 12.1 Shared Student and Staff login presentation

**Status:** ADMIN AUTHENTICATION INTEGRATED; KNOWLEDGE-BASE MANAGER AUTHENTICATION NOT IMPLEMENTED

The Student Login and Staff Login share the established USTP/TRAIL identity panel, responsive layout, typography, credential-field styling, password visibility behavior, loading/error presentation patterns, keyboard behavior, and accessible interaction sizing.

The Staff Login is titled **Admin & Knowledge-Base Manager Login** and provides a return path to the Student Login. Its Sign In control uses the shared authentication UI and accepts only real Admin sessions until the separate Knowledge-Base Manager role is implemented.

The shared presentation does not merge Admin and Knowledge-Base Manager permissions. The backend-returned role remains authoritative, and Admin screens are registered in a real, non-demo protected route group.

## 13. Student dashboard and university information

**Relevant requirements:** FR-004, FR-013–FR-016.

The student dashboard should provide a clear entry point to available services.

Information presentation should:

- Group related university topics meaningfully.
- Use understandable category labels.
- Make important details easy to scan.
- Distinguish available approved content from missing information.
- Preserve relevant official-source context.
- Avoid overwhelming the student with unsupported or outdated information.

Possible dashboard tiles, category cards, lists, or search controls are design options rather than approved layouts.

The visual design must not imply that every institutional topic is covered by the knowledge base.

## 14. Chat and citation design

**Relevant requirements:** FR-006–FR-012, NFR-003–NFR-006.

### 14.1 Chat interaction

The chat experience should:

- Provide a clear question-entry control.
- Identify message authorship understandably.
- Show when processing is in progress.
- Present readable responses.
- Support follow-up questions with relevant context.
- Communicate failures and insufficient evidence accurately.

The exact message-bubble style, composer layout, and conversation-history treatment remain open design choices.

### 14.2 Institutional evidence

The interface should help a student evaluate supporting information.

Relevant source details may include:

- Document or source title.
- Issuing university office.
- Applicable publication or effective date.
- Official source reference.
- Relevant supporting passage, where appropriate.

The backend remains responsible for eligible-version selection and factual grounding.

Designing attractive citation cards does not establish citation accuracy.

### 14.3 Unsupported or insufficient answers

When approved evidence is insufficient, the presentation should:

- Explain the limitation without overstating certainty.
- Avoid fabricated official facts.
- Provide appropriate available context when supported.
- Avoid making a provider or retrieval failure appear as a verified university answer.

### 14.4 Failure behavior

If AI generation, retrieval, or the backend fails, the interface should present an understandable error state.

It must not silently substitute simulated successful content.

## 15. Memoranda and announcement design

**Relevant requirements:** FR-017–FR-019; D-008.

The memoranda experience must communicate:

- The selected reporting period.
- Whether the current week is selected.
- The relevant issuing office.
- The relevant memorandum date.
- The official source.
- Whether matching approved records are available.

### Proposed presentation considerations

Possible design choices include:

- A period selector.
- A readable list of matching memoranda.
- A detail view with evidence and dates.
- An empty-state explanation.
- A clear indication of changed or superseded status where relevant.

These are proposed presentation patterns, not approved component specifications.

### Date handling

Period definitions must follow the approved Asia/Manila convention.

Exact current-week boundaries and additional period options require owner-approved design and test criteria.

When no approved records match, the interface must not claim that no official memorandum was issued by the university.

## 16. Student concern-form design

**Relevant requirements:** FR-020–FR-023; D-009; NFR-009.

The concern form should support:

- Clearly labeled required fields.
- Understandable instructions.
- Input validation.
- Appropriate privacy cues.
- Accurate processing feedback.
- A truthful submission confirmation.
- Correct handling of failed or duplicate submissions.

### Privacy considerations

- Do not display another student's concern.
- Avoid exposing concern text in inappropriate shared areas.
- Do not send private concerns into public knowledge retrieval.
- Do not reveal protected details through general error messages.
- Keep authorization and storage guarantees in the backend.

### Confirmation design

The design must distinguish:

- A form submitted for processing.
- A concern successfully saved by TRAIL.
- An acknowledgement by an authorized university office.
- A resolution confirmed through an authorized university workflow.

Possible reference numbers, tracking pages, status timelines, or office-routing controls require later specification and approval.

Historical local concern-preview screens do not prove real submission.

## 17. Admin management design

### 17.0 Admin dashboard

`/admin-dashboard` uses the owner's dark navigation rail and compact overview as its visual direction. It shows up to 100 returned Student and Knowledge-Base Manager accounts per protected list, plus the backend's pending Student and manager password-request count. A searchable six-row account preview shows names, email addresses, roles, and active status, with links to the existing management screens. Loading, empty, error, and retry states keep unavailable data distinct from zero.

Knowledge-source controls and unsupported reference-design statistics or activity are absent from the Admin Dashboard. University Office Management, KB Manager Office Assignment, and Settings appear only as clearly labeled Planned content and do not imply stored office data or permissions. The navigation becomes a horizontal scroll row on narrow screens.

**Relevant requirements:** FR-003, FR-024–FR-029, FR-032–FR-035; NFR-002, NFR-007, NFR-011.

### 17.1 Student account management

`/student-management` uses the established Admin Dashboard colors, typography, cards, responsive width, loading/error states, and accessible controls. It provides an Admin-controlled name/Student-ID/email form, a real Student list, active/inactive status, and an initial-password panel hidden by default.

The creation confirmation presents the Student full name, Student ID Number, registered email, and temporary password only following a successful response. Reveal/hide, copy, and dismiss controls are explicit, and the notice requires private delivery. Newly provisioned Students are routed to a matching responsive password-change screen and cannot enter ordinary protected Student screens until the backend confirms replacement. Public self-registration remains unavailable.

Student rows now include a confirmed Reset Password action. Confirmation states the registered destination, and the UI reports success only from the protected backend response; no recovery token is displayed or retained.

### 17.2 Password Reset Requests

`/password-requests` follows the existing Admin header, card, typography, color, responsive wrapping, loading/empty/error, and accessible-button patterns. It shows the real pending count, safe Student/request metadata, refresh, View Student, Approve & Reset, and Dismiss actions.

A prominent warning states that a Forgot Password submission does not establish requester identity. Approval requires an explicit identity-verification confirmation. After success, a one-time credential card shows the Student identity and hidden temporary password with reveal, copy, and dismiss-and-clear controls.

### 17.3 Source-management design

The Admin interface should make permitted operations understandable and traceable.

Potential source-submission presentations include:

- Official webpage registration.
- Document upload.
- Manual institutional information entry.
- Source-origin details.
- Issuing-office identification.
- Supporting official references.
- Submission status.
- Available historical version details.

The exact interface layout and permissions require subsequent approval.

### Review-boundary clarity

Admin content submission must not appear equivalent to independent institutional knowledge approval.

Controls should clearly communicate when submitted content is pending review.

A successful submission must not be represented as approved publication within TRAIL.

## 18. Knowledge-Base Manager review design

### P01B-CUSTOM-KB-MANAGER-UI-01 dashboard presentation (2026-11-25)

The Manager dashboard follows the owner's reference with a dark USTP/TRAIL navigation rail, white workspace bar, compact status cards, and a searchable source preview. On narrow screens the rail becomes a horizontally scrollable navigation strip. Counts and rows come only from the protected Manager source response and are labeled as the returned list, which is capped by the API. Search and status filters operate on that returned list. The existing source-management form remains the sole place to create drafts, edit eligible drafts, view versions, and submit for review. Independent review, publication, office assignment, and office-specific concerns are visibly Planned and have no enabled action. Shared `AppText` and typography tokens are retained.

`/kb-manager-dashboard` uses the same responsive header, cards, typography, loading, error, retry, account, and sign-out patterns as the Admin workspace. It derives total, draft, pending-review, and verified-source counts from the protected manager source response and links to the existing `/knowledge-source-management` workflow. Assigned University Office and Office-Specific Student Concerns remain disabled Planned modules.

**Relevant requirements:** FR-030–FR-035; D-002–D-006, D-010.

The Knowledge-Base Manager experience must support meaningful independent review.

### Required information visibility

An authorized reviewer should be able to inspect:

- The source title or identifier.
- The issuing office.
- Official provenance.
- Supporting references.
- The exact submitted version.
- Relevant change details.
- Submission identity.
- Review eligibility and current status.
- Relevant approval and rejection history.

### Decision integrity

The interface must support an accurate distinction between:

- Submission.
- Pending review.
- Approval.
- Rejection.
- Withdrawal.
- Supersession.
- Changed-version resubmission.

These are conceptual states; their exact backend identifiers and transition rules remain to be designed.

### Critical interactions

- A manager must not approve their own submitted version.
- The backend must independently enforce this rule.
- Stale version decisions must not silently apply to newer content.
- Missing official provenance must prevent successful approval.
- A rejected version must not be presented as student-retrievable.
- Confirmation must reflect the actual persisted review result.

Exact approval-dialog layouts, review-note requirements, and status-label colors remain open design choices.

## 19. Loading, empty, error, and confirmation states

**Relevant requirements:** FR-011–FR-012; NFR-003–NFR-004.

Each major workflow requires appropriate feedback.

| State | Design requirement |
|---|---|
| Loading | User can understand that processing is underway |
| Success | Confirmation reflects an actual completed backend action |
| Input error | Explain what needs correction |
| Empty information | State the relevant approved-content limitation |
| Unauthorized | Explain lack of access without exposing protected details |
| Session expired | Provide a clear recovery route |
| Provider failure | Communicate service unavailability |
| Database failure | Avoid indicating false success |
| Pending source review | Do not imply that content is already approved |
| Rejected source | Accurately represent rejection and next allowed steps |
| Demo mode | Clearly identify simulated behavior |
| Retry | Avoid accidental duplicate durable actions |

Specific wording should be reviewed against real API behavior.

Loading indicators must be evaluated against response-time targets established before final testing.

No performance target is newly approved here.

## 20. Demo presentation requirements

**Relevant decision:** P00-D-DEMO.

During early development, temporary demo functionality may remain visibly labeled.

Its presentation must not:

- Imitate verified live database operation without disclosure.
- Conceal service failure.
- Represent simulated responses as approved institutional answers.
- Present local concern previews as stored official submissions.
- Become a necessary dependency of the final live application.

The demo fallback is intended to be retired after verified database-backed operation, real authentication, and three-role backend authorization, under a separately authorized checkpoint.

This document does not authorize removal or redesign of current demo screens.

## 21. Design system and future tokens

A future design-system specification may define:

| Token group | Possible contents |
|---|---|
| Colors | Brand, text, background, border, status, interaction |
| Typography | Font families, sizes, weights, line spacing |
| Spacing | Consistent layout increments |
| Dimensions | Component sizes and responsive constraints |
| Shapes | Corners, borders, elevation |
| Navigation | Common role-specific layout patterns |
| Forms | Inputs, labels, errors, validation |
| Feedback | Loading, confirmation, warning, error |
| Citations | Source labels, evidence previews, links |
| Review states | Source eligibility and approval presentation |

All exact token values remain unapproved.

The future design system should preserve consistency with actual React Native/Expo implementation constraints and verified supported platforms.

## 22. Proposed design verification checklist

Later authorized testing and design review should verify:

1. Readable text and understandable instructions.
2. Sufficient contrast.
3. Appropriate touch-control sizes.
4. Clear role-specific navigation.
5. Backend authorization independent of frontend visibility.
6. Usable login, recovery, and logout interactions.
7. Chat loading and error states.
8. Accurate institutional citation presentation.
9. Correct insufficient-evidence messages.
10. Memorandum reporting-period selection.
11. Accurate Manila-time date presentation.
12. Private and usable concern forms.
13. Truthful concern confirmation and office statuses.
14. Clear source submission and approval distinction.
15. Review of the exact source version.
16. Clear self-approval denial and stale-review behavior.
17. Explicit demo labeling.
18. Appropriate Android and browser layouts.
19. Keyboard, focus, and assistive-technology behavior where applicable.
20. Consistency across common components.

The checklist is a proposed verification framework. Specific test thresholds and device targets require approval before final acceptance testing.

## 23. Design decisions requiring future approval

The following are not established by the available evidence or currently approved decisions:

- Official theme and color palette.
- Any future official university font adoption or replacement of the current system-font standard.
- Exact iconography and logo treatment.
- Student dashboard layout.
- Mobile and web navigation design.
- Role-specific landing screen arrangements.
- Chat history and evidence-panel design.
- Memorandum period-picker details.
- Concern-form field specifications.
- Admin management navigation.
- Knowledge-Base Manager review controls.
- Component-library selection.
- Responsive breakpoints.
- Motion and animation behavior.
- Accessibility acceptance thresholds.
- Exact wording and style of application status messages.

These items should be resolved through later owner-approved design or implementation tasks.

No design proposal may silently override an original requirement or accepted governance decision.

## 24. Maintenance and acceptance

The design document should be revised only through the authorized project workflow. Updates are triggered by an approved screen or workflow change, accepted design decision, accessibility finding, verified implementation change, or executed design-validation result.

ChatGPT or Codex may prepare an authorized revision. The project owner approves design direction, scope, acceptance, and phase implications. A change is recorded as implemented or verified only when current code or test evidence supports that classification.

A future revision should identify:

- The affected screen, flow, or design pattern.
- The supporting SRS requirement.
- Any approved P00-D decision.
- Relevant current interface evidence.
- The proposed design change.
- Accessibility and responsive implications.
- Any backend/security dependencies.
- The approval and verification outcome.

Related references that must remain consistent are `APP_FLOW.md`, `IMPLEMENTATION.md`, `SECURITY_PRIVACY.md`, `TESTING.md`, `REQUIREMENTS_TRACEABILITY.md`, and `DECISIONS.md`.

### Document acceptance criteria

`DESIGN.md` is accurate and maintainable when:

1. It distinguishes historical interface evidence from future design.
2. It preserves all three roles.
3. It respects approved independent source review.
4. It supports student chat, institutional information, memoranda, and concerns.
5. It incorporates SRS usability and readability requirements.
6. It addresses real loading, error, and confirmation states.
7. It preserves citation and evidence requirements.
8. It does not imply unauthorized access to private records.
9. It avoids asserting unapproved colors, fonts, screens, or routes.
10. It does not claim unverified application behavior is operational.
11. It clearly identifies unresolved design decisions.
12. It remains aligned with `APP_FLOW.md`, `IMPLEMENTATION.md`, and `PROJECT_PLAN.md`.
13. Its Markdown structure is verified.
14. Material design directions and acceptance outcomes are explicitly owner-approved.

Acceptance of the document is not acceptance of a completed visual design or production interface.

## 25. Project authority

### P01B-OFFICE-MANAGEMENT-01 Office interface (2026-11-30)

`/office-management` uses the existing dark Admin navigation rail, USTP logo, Brand colors, AppText and shared typography. Responsive form/list cards provide official Office name and optional public details, name search, create/edit actions, active/inactive labels, status controls, inline deactivation confirmation identifying the Office, mutation feedback, loading, empty/error states, and refresh/retry. Long Office names wrap. The Admin Dashboard's University offices entry now opens this protected screen. Assignments remain visibly Planned; a notice explains that deactivation currently affects only the Office record. Rendered desktop/mobile and keyboard acceptance are not yet verified.

The project owner retains final authority over design, scope, implementation, repository modifications, and phase advancement.

ChatGPT may prepare and review design documentation.

Codex may modify the repository only after receiving explicit, bounded authorization.

This document does not authorize frontend redesign, new dependencies, source-code modifications, or phase advancement. Those actions require a separately authorized implementation scope.


## P01B-OFFICE-ASSIGNMENT-01 and P01B-SESSION-REFRESH-UI-01 (2026-11-30)

The protected Office Assignments screen uses the dark TRAIL/USTP navigation bar, shared AppText tokens, wrapping cards and accessible selection buttons. Select a Manager to see the current Office and retained history, choose an active Office, then confirm assignment/reassignment or termination. Inactive Managers remain visible but cannot receive assignments. Lists are real, bounded API results with loading, empty/error/retry and success states. Dashboard, Staff Management and Office Management link to the screen. The Manager dashboard shows the actual assigned Office or No Office Assigned; failed reads are labeled unavailable rather than unassigned. Knowledge review, Office administration and concern routing remain unavailable.

Normal session restoration now displays only an accessible spinner, without visible verification text. Protected navigation still waits for backend verification. The error/retry/clear-session UI remains visible on temporary failures. Browser/mobile rendering remains unverified unless separately recorded in TESTING.md.

## P01B-OFFICE-SCOPED-KNOWLEDGE-01 Manager presentation (2026-11-30)

The dashboard displays the real assigned Office and preserves source preview search/status filters using only Office-authorized results. Create Draft is unavailable until a verified active Office is loaded. The source workspace shows No Active Office Assignment with Admin guidance when unassigned; loading and request errors are distinguished. Refresh Office and sources reloads permissions and clears source selection/version history when the Office changes. No Office selector or ownership override is presented. Source creator restrictions and draft submission controls remain. Shared branding, AppText and typography are retained; rendered acceptance remains unverified unless recorded in TESTING.md.

## P01B-KNOWLEDGE-SUBMISSION-REGRESSION-01 confirmation (2026-11-30)

Submit for review on an eligible owned Office draft shows an inline confirmation panel with Confirm submission and Cancel, accessible button labels and existing Brand/AppText styling. The copy states that only the saved draft is submitted and that submission does not approve, publish or index content. Working state disables actions; success displays pending_review through the existing status presentation. This replaces the native-only Alert path that was a no-op in the installed web adapter. Rendered acceptance remains pending.
