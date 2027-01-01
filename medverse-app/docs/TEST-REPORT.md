# Test report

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
