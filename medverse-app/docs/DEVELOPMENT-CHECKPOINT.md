# MedVerse development checkpoint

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
