# MedVerse development checkpoint

## Content roles and session isolation · 2 January 2027

The owner selected separate administrator and clinical reviewer accounts and explicitly requested a reviewer invitation. Supabase recorded one invitation. The Site URL points to the existing MedVerse site. Migration 005 was installed in one transaction with the two exact account IDs resolved privately from the requested emails. Only content staging is enabled. Administrator confirmation and role resolution passed. At install, the reviewer was invited and unconfirmed. The RPC denied unconfirmed access. The role becomes available on verified sign-in. No confirmation bypass, publication, student suspension, question change, or clinical workspace unlock occurred. All 1,226 approved questions remained, with zero staged proposals. Do not resend an invitation or reinstall migration 005 on resume.

Production https://medverse-60o.pages.dev/ now runs https://130aca5f.medverse-60o.pages.dev/ after preview https://42f13e10.medverse-60o.pages.dev/ (medverse-content-review). Both served all 16 web assets byte-for-byte with no-cache headers, including both JS modules. Build options were --connect --revision-sync --cms-staging. Account settings and export were disabled in this release. No additional paid services or bank imports were used. The working ZIP is private-backups/content-review-release.zip (SHA-256 3FDE0BB744E316D10F799B722F3A6B4D6EE7F54F7259E9D0B5B971357BBA3752). Prior frontend https://fda41e78.medverse-60o.pages.dev/ can be restored without removing CMS records. Prior history is in private-backups/medverse-before-role-activation.bundle.

All 54 automated tests passed. Preview login, signup, confirmation resend and recovery navigation passed without sending messages. The existing live browser refresh token was no longer valid. The site returned to sign-in, so real admin and reviewer UI sessions remain unverified. Role verification in the SQL transaction passed with transaction-local identity checks. The reviewer was still unconfirmed at the follow-up check.

Modified app.js, arena.js, arena.css, admin-content-workspace.mjs, content-cms.mjs, account-data.js, tools/build.cjs, the migration 005 header, four test files and docs. Account changes clear previous content, dialogs, revision data, role and in-flight exam state. The build now gates CMS and personal export independently. The CMS displays the latest 100 proposals and audit events. Import checks compare against loaded originals and that recent queue, with 25 rows per batch. Full server deduplication and pagination remain pending. Flags are recommendations only.

Exact next action after the owner signs in on the existing production tab is to verify Administration opens the protected review queue and the MCQ dashboard still has its original progress. Verify the separate reviewer session only after acceptance. Run a nonclinical staging round trip when both roles can be tested. Keep live publishing, actual student suspension and clinical unlocking disabled. Follow with Stage A profile changes, account deletion safeguards, and real recovery testing. The prior browser download rejection and local server telemetry restrictions remain in effect. Do not relaunch the blocked server or retry downloads without authorization.

## Master brief foundation checkpoint - 2 January 2027

The prior Smart Study Engine task is deployed and preserved on GitHub at commit 1bce983c403e7cbf5f234489d1ea36bee7785545. Production remains https://fda41e78.medverse-60o.pages.dev/ at the existing main site. The new master brief has started with CMS authorization testing and account export foundations.

CMS rollback audit PASSED in the connected Supabase SQL editor using two transaction-local simulated confirmed identities. Checks covered ordinary-student denial, administrator staging, missing-field denial, source-key preservation, self-review denial, reviewer/admin separation, independent clinical review, audit counts, direct table privilege denial and disabled publishing. A separate read-only query then confirmed the CMS schema and RPC were absent after rollback and all 1,226 approved questions remained. No permanent administrator roles or CMS migration were installed. This is SQL authorization simulation, not real authenticated API or independent-user sign-in testing. The reproducible audit is docs/cms-rollback-audit.sql. Missing/null JSON validation was hardened in draft migration 005.

Implemented locally: account-data.js and Account settings view export only the current student's allowed profile fields, own attempts/bookmarks/exam summaries, revision references, device learning and preferences. Passwords, tokens, bank stems/keys, other users and private library documents are excluded. The account view browser check passed on a fictional fixture. End-to-end download verification was BLOCKED because browser download approval was declined. Do not retry or use another route to obtain the blocked download without new authorization. This feature is not deployed.

The build now adds content-hash query versions to local CSS/JS references and no-cache headers to prevent mixed cached releases. A connected candidate bundle was built at private-backups/account-foundation-release and ZIP. It is NOT deployed. All 44 automated tests passed after these changes, including export ownership isolation and build allowlisting.

A subsequent local test-server action was rejected by automatic approval review because it triggered an unrelated Visual Studio telemetry request, with payload not established as public or authorized. Further local server tests are paused. Do not retry through another shell, surface or indirect launch to bypass this block. Investigate only with appropriate authorization. Unaffected source/checkpoint/version-control work is allowed to continue. Browser download authority is a separate pending issue.

Modified since the deployed smart-study release: account-data.js, test/account-data.test.cjs, smart-study-ui.js, arena.js, index.html, tools/public-files.cjs, tools/build.cjs, migrations/005_content_cms_staging.sql, docs/cms-rollback-audit.sql and documentation. Clinical modules remain locked. No purchases, new providers, production account changes or additional question imports occurred.

Exact next action: wait for the user's administrator/reviewer account choices before provisioning any role. Obtain approval to investigate the local telemetry blocker before further local server checks. Complete the pending export download verification when authorized, then test the account/cache candidate in preview before any production deployment. Continue master Stage A with email verification and protected profile/deletion workflows after server authorization gates are resolved. Do not repeat the already passed CMS rollback audit unless its code changes.



## Smart Study Engine release - 2 January 2027

Production https://medverse-60o.pages.dev/ (https://fda41e78.medverse-60o.pages.dev/), preview https://medverse-smart-study.medverse-60o.pages.dev/ (https://17c841b1.medverse-60o.pages.dev/). All six changed live application assets were independently fetched and matched to the tested release. The existing tab initially served cached previous assets; a release query refresh loaded the new navigation successfully.

Completed: algorithmic daily original-question sessions using overdue concepts, repeated mistakes, chapter accuracy, unseen questions, selected subjects, time budgets and objectives. Fresh originals on due concepts replace seen stems when available. Examination dates drive countdowns, daily available-bank coverage targets and a seven-day schedule bounded by the examination date. No frequency data or official syllabus mapping is invented.

The searchable disease index reuses the seven checked profiles and five licensed images, with anatomy, rapid review, source references, self-assessed disease flashcards and related original sessions. Missing diagnostic criteria and unreviewed clinical connections are explicit. Full anatomy, diagnostics, hospital, treatment and station workspaces remain locked publicly. The index is a partial encyclopedia, not a complete disease database.

Unified learning progression combines saved MCQ attempts, revision flashcard references and device-local disease/rapid/recall activity plus existing local simulation activity. XP deduplicates by original correct answer and learning type/concept. Daily missions, levels, achievements, subject evidence and weak chapters are functional. The transparent readiness indicator is unvalidated and explicitly distinct from measured performance. Study settings and supplemental activity are device-local and account-scoped. They do not yet sync across devices. Competitive rewards are not implemented.

CMS implementation: content-cms.mjs validates imports and duplicates and preserves original keys. admin-content-workspace.mjs provides a protected RPC-driven staging UI. Draft migration 005_content_cms_staging.sql enforces server-owned role assignments, independent clinical review, immutable original/proposal snapshots, audit logs and staging student flags. It has NOT been installed or tested against a live database. It is excluded from the public build. Publishing, actual suspension and workspace unlocking remain disabled. Existing admin sandbox remains unchanged.

Tests: all 43 automated tests passed. Browser tests on the private original-bank fixture verified preference saving, countdown, budget shortfall, personalized session launch, disease search, related-resource cards and self-assessed recall. Hosted preview sign-in loaded without errors. Live planner and subject/chapter progression loaded from the existing account, retaining 1,226 questions, 12 chapters, seven attempts and one bookmark. No production answers were submitted. Native mobile, email delivery and new independent-account tests remain pending. No new database migration or Brevo setting was applied, and no paid service was added. Build contains 12 application files plus public config/headers, without banks, credentials or student records.

Modified: smart-study.js, smart-study-ui.js, arena.js, revision-ui.js, revision.css, index.html, public-files.cjs, server.cjs, content-cms.mjs, admin-content-workspace.mjs, migrations/005_content_cms_staging.sql, two new test files and docs. Tested ZIP: private-backups/smart-study-release.zip. Previous full recovery bundle: private-backups/medverse-review-layout-deployed.bundle. Rollback frontend: https://3c7156ab.medverse-60o.pages.dev/ .

Next work is the user's complete master brief in Library Pasted text(1).txt, ID libfile_498ca9a107808191919438d236536d97, read in full on 2 January. See MASTER-SCOPE.md. Exact next action: validate the draft CMS authorization workflow in an isolated rollback transaction or a dedicated staging database, without assigning persistent production administrator privileges. In parallel, foundation gaps include account data export/settings and reliable asset refresh. Preserve the existing core. Clinical review and administrator identity provisioning must remain explicit release gates.



## Screenshot-aligned explanation release - 2 January 2027

The requested paired-image layout is deployed at https://medverse-60o.pages.dev/ (production https://3c7156ab.medverse-60o.pages.dev/). Preview https://medverse-review-layout.medverse-60o.pages.dev/ (https://1c00e61e.medverse-60o.pages.dev/) loaded without browser errors. Live bytes of all four changed application assets were independently fetched and matched against the tested release.

- Incorrect tutor feedback puts up to three licensed images above the original selected-option rationale under "Why you got it wrong". The 60-second review opens by default on a matched profile and uses a Feature / High-yield fact table. Detailed mechanism and additional key points remain expandable. Dark mode was visually checked.
- Added a NICE NG118 / EAU source-checked urolithiasis profile plus authentic attributed CT and ultrasound references. Retained the existing renal-stone concept ID to preserve review history. Contrast-reaction stems are excluded from stone enrichment, including the taxonomy fallback.
- The catalogue now contains seven source-checked profiles and five freely licensed images. Conservative matching associates 39 questions with a clinical profile and 29 with curated images. Named topic rules cover 266 questions. Another 944 use original-source answer topic labels, and 16 retain an explicitly unmapped chapter/task group. Every original key and explanation remains unchanged. Full option-specific extraction remains available for 1,186 entries. Question-specific independent clinical bindings remain pending.
- All 34 automated tests passed. An isolated browser using the private original bank verified paired images loading, the selected-option source rationale, the expanded review table, zoom at 125%, and collapse/expand. Fullscreen was requested but the embedded browser did not enter native fullscreen. The mobile viewport override was ineffective, so a true mobile browser run is still pending.
- The live existing account retained 1,226 questions, 12 chapters, seven attempts and one bookmark. No production answers were submitted. No database changes were required. No purchases or paid AI calls were added.
- Modified files: revision-ui.js, revision.css, revision-data.js, revision-core.js, test/revision.test.cjs and development documentation. Source bank and configuration stay outside Git. Tested upload: private-backups/review-layout-release.zip. Pre-change recovery: private-backups/before-review-layout-20270102.bundle.

Pending: extend verified content beyond this small catalogue, adjudicate exact question bindings, verify native mobile/fullscreen, confirmation email delivery and a second independent account on this release. Exact next action: select the next high-frequency Surgery concept, check primary guidance and image licenses, then add a reviewed reusable profile and conservative matching without changing the bank. Rollback frontend: https://69dc9482.medverse-60o.pages.dev/ . Keep standalone clinical modules locked.


## Visual revision implementation checkpoint — 2 January 2027

The advanced explanation and revision system is implemented locally in `revision-core.js`, `revision-data.js`, `revision-ui.js` and `revision.css`, with integration in `arena.js`, `app.js`, `index.html`, build tools and the loopback demo server.

- 33 automated tests passed after the changes. Browser checks against the original 1,226-question Surgery bank verified incorrect-answer feedback, extraction of original option rationales, authentic CT image loading and zoom, flashcard/explanation saves, the revision queue, the post-submission revision sheet and hidden explanations/images during a timed exam.
- The initial catalogue has six source-checked profiles and three licensed images. Conservative matching links 33 questions to profiles and 23 to curated images. Named topic rules cover 265 entries, source-answer topic labels cover 945, and 16 retain an explicitly unmapped chapter/task group. Full option-rationale extraction succeeded for 1,186 entries. All original keys and explanations are preserved.
- Migration `004_revision_events.sql` was applied to the existing Supabase project. Its new table permits each authenticated user to read and insert only their own revision events. A transaction using two confirmed identities verified own-row access, denied cross-account reading and writing, then rolled back all test writes. No existing question or progress tables were changed.
- The connected build at `private-backups/visual-revision-release` and ZIP `private-backups/visual-revision-release.zip` includes `revisionSync: true`. It contains ten application files plus public config and headers. Original question-bank files are excluded.
- The prior approval usage limit was resolved on resume. Preview deployed successfully at https://medverse-visual-review.medverse-60o.pages.dev/ (https://85cf5244.medverse-60o.pages.dev/). Its connected sign-in screen loaded without browser errors.
- The identical verified bundle is deployed to production at https://medverse-60o.pages.dev/ (https://69dc9482.medverse-60o.pages.dev/). The existing signed-in account retained all 1,226 questions and seven attempts. Its four revision concepts synced to the account and persisted after reload. No browser errors were observed. Source and checkpoint are preserved on the development branch.
- Recoverable pre-change backup is `private-backups/before-visual-revision-20270101.zip`. Private normalized bank and rendered workbook text remain under `private-backups/` and must never be committed or deployed.

Exact next action: expand question-specific verified concept mappings and reviewed profiles/images beyond the initial content set. Retest public signup, confirmation and recovery using controlled email addresses. Test a second independent real account against this frontend release when available. Keep unreviewed standalone clinical modules locked. Roll back the frontend to https://43c6aa94.medverse-60o.pages.dev/ if required. The additive revision table can remain without affecting the previous release. The preserved recovery bundle for this step is `private-backups/medverse-visual-revision-deployed.bundle`. See `docs/VISUAL-REVISION.md` for behavior, coverage and content limits.

## Completed

- Preserved the existing local workspace and a pre-release snapshot of the previous public static site in the private backup directory. The backup includes private configuration and must stay outside Git.
- Published source to the GitHub `development/core-and-study-workspaces` branch. The default branch was left unchanged.
- Deployed the allowlisted, connected MCQ core to the existing Cloudflare Pages project at https://medverse-60o.pages.dev/ . A tested preview is at https://medverse-core-review.medverse-60o.pages.dev/ .
- The current production deployment is https://43c6aa94.medverse-60o.pages.dev/ . The connected write-fix preview is https://medverse-write-review.medverse-60o.pages.dev/ .
- Added a confirmation-email resend form and handled signups that return an immediate session. The form was checked in the connected preview without sending email.
- Connected testing exposed missing UPDATE privileges for attempt upserts. Replaced upserts with insert-only, idempotent writes for attempts and exam sessions. No database grants or policies were changed.
- Reused the existing Supabase project and its question IDs, accounts, attempts, bookmarks and session history. No database migrations or question imports were run during this release.
- The live signed-in dashboard showed 1,226 questions in 12 chapters and retained seven attempts, one bookmark and session history. The live performance view loaded successfully.
- Expanded the local Disease Lab to 15 draft lessons with search, system filtering, animated stage controls and recall checks. Expanded Treatment Arena to seven fictional cases with two decisions each, feedback, retries and completion tracking.
- Preserved local anatomy, virtual hospital, diagnostics, practical stations, tutor, library, collaboration, progression and administration previews.
- Continued phases 6–12 with local activity recording, diagnostic interval practice, self-marked station results, tutor recall tracking, library export, a combined activity summary and an administration release checklist. The activity history is browser-local and excludes free text.

## Verification and limits

- 24 automated tests passed. Isolated browser checks covered treatment feedback and completion, disease filtering and stage navigation, diagnostic practice, tutor recall, station marking and the combined activity view. The production dashboard and performance view were checked in the existing signed-in browser session.
- A read-only SQL audit simulated two verified identities and passed approved-question access and cross-user read isolation checks. Two disposable, auto-confirmed accounts signed in on connected deployments. Both saw 1,226 questions. The fixed preview saved tutor and exam attempts for one account while the other retained zero attempts and bookmarks. Both test accounts and their cascading records were removed. The identical tested bundle was then deployed to production, where the existing account retained its progress.
- Real confirmation email delivery, public signup and password recovery remain unverified. The test accounts were created with admin auto-confirmation.
- The local Surgery staging run retained 1,226 unique valid records. This does not establish complete source-site coverage. No bank exports or student records are in Git.
- Clinical previews and draft migrations remain excluded from the public build. Anatomy and clinical content need independent review. No paid resources were purchased.
- The preceding production release is https://9e8e87ea.medverse-60o.pages.dev/ for rollback. The pre-resume deployment is https://623fe551.medverse-60o.pages.dev/ .
- Private backups include `private-backups/medverse-source-final-20270101.bundle` and `private-backups/medverse-resume-4e9536442f5a4d23819fff9037a1ce5a.zip`. The latter includes private configuration. Keep both outside public Git.

## Modified areas

The connected core includes session-history compatibility in `app.js` and `arena.js`, confirmation resend in `app.js`, and an updated public build allowlist. Local changes include `clinical-preview.js`, `clinical-workspaces.js`, `treatment-plans.mjs`, `treatment-workspace.mjs`, `activity-store.mjs`, `release-readiness.mjs`, the hospital, lab, station, library and community workspaces, `server.cjs` and tests. See Git history for the full file list. Private backups, configuration and source banks stay outside Git.

## Pending and exact next action

1. Test public signup, confirmation email delivery and password recovery using controlled email addresses. Check the Supabase email provider and redirect configuration if delivery fails.
2. Obtain clinician review of each draft lesson, treatment decision and anatomy model. Record approvals and corrections before enabling any clinical workspace publicly.
3. Validate phases 6–12 with reviewed content and staging authorization tests. Draft room, reward and administration migrations require separate staging review before production use.
4. Review the development branch and merge it into the default branch when ready. Monitor the live core and retain the previous deployment for rollback.
