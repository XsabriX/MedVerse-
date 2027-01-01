# Architecture

## Browser application

`index.html` loads the authentication shell in `app.js`, study views in `arena.js`, and pure study functions in `arena-core.js`. The styles support mobile layouts, keyboard navigation, reduced motion and light or dark themes.

The browser uses Supabase Auth and reads approved questions, chapters, the current user's attempts and bookmarks. User writes must be constrained by server-side RLS. Session recovery uses session storage scoped to the signed-in user. Goal preferences and display settings use local storage.

The local anatomy viewer dynamically loads Three.js and the required compressed mesh chunks. A pinned manifest and downloader verify source hashes. Geometry is supplied by the credited BodyParts3D adaptation. The viewer does not establish clinical validation. The public release excludes the anatomy viewer and clinical modules.

## Build and data

The build copies an explicit public-file allowlist and generates a public configuration and security headers. It excludes local credentials, bank exports, backups, test fixtures and clinical previews. A disconnected build is the default.

The import tool stages records locally. Human review must resolve duplicates and verify answers before any separate database import or approval. Existing question IDs must remain stable to preserve attempts and bookmarks.

## Security boundaries

RLS is the authority for data access. Verify approved-question access for authenticated users and denial for anonymous users, plus cross-user isolation for attempts and bookmarks. The public browser key is not a substitute for these policies.

Client-side exam mode hides feedback until submission. Since answer keys are delivered to the browser, it is suitable for self-study only. A secure examination service requires server-side grading and separate authorization.

## Deployment and rollback

Build a connected static directory with a publishable key. Test it against staging and compare the deployed source and database schema. Deploy only after the release checks pass. Record the previous Cloudflare Pages deployment and restore it if the release fails. Database policy changes require their own reviewed rollback.
