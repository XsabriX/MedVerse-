# Test report

## Verified locally

- Eighteen automated tests passed covering study selection, review intervals, session validation, scoring, import parsing, duplicate flags, build isolation, key validation, anatomy hashes and mesh ranges, preview data structure, hospital decisions, diagnostic patterns, sandbox access and progression.
- Browser testing with isolated fixtures covered tutor feedback, exam navigation and submission, bookmarks, session recovery, performance views, anatomy selection and focus, disease stages and treatment feedback.
- The local Surgery CSV staging run retained 1,226 records with no invalid records or exact duplicate stems under the current normalization. This does not establish complete website coverage.
- The production schema was inspected without reading student records. A transaction-local read-only SQL audit passed for two verified identities, including approved question access and cross-user read isolation.
- The connected core preview loaded its sign-in and registration screens on Cloudflare Pages. No real password was entered in the preview.

## Limits

- Browser tests used a mock account and fictional questions. Real email delivery and connected end-to-end behavior need staging verification.
- Anatomy source geometry has not been independently clinically validated. Some structures have limited coverage.
- Clinical previews are not clinician approved and are excluded from the public build.
- Draft migrations have not been executed. The SQL audit simulates identities and does not verify real password sign-in or email delivery.
