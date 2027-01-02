# Content staging release - 2 January 2027

54 automated tests passed. New coverage includes admin versus ordinary student rendering, session changes during profile loading and exam submission, stale review privileges, explicit build options, role-specific proposal controls, untrusted input escaping, import filtering and export ownership. The SQL install checked anonymous denial, role-table privileges, confirmed administrator capabilities, unconfirmed reviewer denial and locked publishing. An invitation was recorded, but mailbox receipt is unverified. A separate query confirmed both role bindings and 1,226 approved questions.

Preview 42f13e10 passed browser signup, resend and recovery navigation. All 16 assets matched the release on both the preview and live hostname. The live tab loaded the new version and returned to login after Supabase rejected the former refresh token. Administrator and reviewer sign-in tests remain outstanding. No real student answers, reviewer decisions or privileges outside staging were changed.

# Master foundation verification - 2 January 2027

44 automated tests passed. The CMS authorization rollback transaction passed in Supabase, and a follow-up query confirmed no test schema/RPC remained and 1,226 approved questions were unchanged. These are simulated JWT identity SQL checks, not real authenticated API tests. Account settings UI loaded on a fictional fixture. Download verification was blocked because browser approval was declined. A later local server action was rejected by auto-review for unrelated Visual Studio telemetry of unverified authorization. No workaround was attempted; further server tests remain paused. The account/cache candidate is local and not deployed.

# Smart study verification - 2 January 2027

43 automated tests passed. Browser checks covered planner preferences/countdown/coverage shortfall, personalized original session launch, disease search, labelled self-assessment and progression. Hosted preview sign-in and live planner/progression loaded with no observed errors. The existing production account retained 1,226 questions, seven attempts and one bookmark. Six changed live files matched tested bytes. CMS validation and adapter failure paths have unit tests, but its SQL authorization and protected UI have not been verified in a database. Mobile and new independent-account testing remain pending.

# Visual review layout verification - 2 January 2027

34 automated tests passed. The new medical-matching regression excludes contrast reactions from stone profiles, including fallback taxonomy. Original bank audit preserved all 1,226 keys and explanations. The catalogue now contains seven source-checked profiles and five freely licensed images. Conservative matching associates 39 questions with a clinical profile and 29 with curated images. Named topic rules cover 266 questions. Another 944 use original-source answer topic labels, and 16 retain an explicitly unmapped chapter/task group.

Browser checks: both renal images loaded, exact source option rationale displayed, default table open, collapse/expand and zoom passed. Dark mode checked. Native fullscreen request did not enter fullscreen in the embedded browser. Mobile viewport override did not change its effective dimensions, so mobile verification remains pending. Preview sign-in loaded with no errors. Production retained existing question counts and account progress. All four changed live assets matched the tested files byte for byte.

# Test report

## Visual revision update

Thirty-three automated tests passed. New checks cover concept-level intervals from ten minutes through thirty days, reset after mistakes, early-review behavior, source option-rationale extraction, conservative topic matching, fresh original-question preference, per-user local storage, cloud-failure fallback, examination spoilers, image attribution and correction provenance.

Original-bank browser checks used the privately extracted 1,226-question Surgery workbook on a loopback mock server. They verified original-source feedback, CT loading and zoom, flashcard/explanation saves, revision queues, a submitted-session revision sheet and hidden feedback during a timed exam. All three image URLs returned image/png successfully.

The additive revision-event migration was installed in the existing Supabase project. A transaction-local audit using two confirmed identities passed own-row insert/read and cross-account denial, then rolled back test writes. On resume, preview and production deployment succeeded. The signed-in production account retained all 1,226 questions and seven attempts. Four concepts synced to the account and persisted after reload, with no browser errors observed. New independent-account sign-in and email delivery were not retested during this release.

## Verified locally

- Twenty-four automated tests passed covering study selection, review intervals, session validation, scoring, import parsing, duplicate flags, build isolation, key validation, anatomy hashes and mesh ranges, preview data structure, treatment decisions, hospital decisions, diagnostic patterns, sandbox access, progression, local activity, confirmation resend and insert-only retries.
- Browser testing with isolated fixtures covered tutor feedback, exam navigation and submission, bookmarks, session recovery, performance views, anatomy selection and focus, disease stages and treatment feedback.
- The local Surgery CSV staging run retained 1,226 records with no invalid records or exact duplicate stems under the current normalization. This does not establish complete website coverage.
- The production schema was inspected without reading student records. A transaction-local read-only SQL audit passed for two verified identities, including approved question access and cross-user read isolation.
- The connected core preview loaded its sign-in and registration screens on Cloudflare Pages. Production subsequently loaded the existing signed-in dashboard and performance history with 1,226 questions, seven attempts and one bookmark.
- Two disposable, auto-confirmed test accounts signed in on connected deployments. The fixed preview saved tutor and exam answers for one account and kept the other account's progress and bookmarks empty. Both accounts were removed after testing. The same bundle was deployed to production and the existing account was checked again.
- Isolated browser checks verified disease search, stage controls, treatment feedback and completion. No real password was entered in the preview.
- Additional isolated checks verified ECG interval practice, tutor recall, self-marked station saving and the combined activity summary. The connected resend form loaded without sending email.

## Limits

- The isolated browser tests used a mock account and fictional questions. Actual sign-in with two independent student accounts, email delivery and recovery remain unverified.
- Anatomy source geometry has not been independently clinically validated. Some structures have limited coverage.
- Clinical previews are not clinician approved and are excluded from the public build.
- Draft migrations have not been executed. The SQL audit simulates identities and does not verify real password sign-in or email delivery.
