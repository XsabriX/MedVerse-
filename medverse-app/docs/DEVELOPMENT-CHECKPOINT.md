# MedVerse development checkpoint

## Resume status

The existing `medverse-app` workspace is the implementation. It originated from v0.7 and has not been reconciled with the current deployed source. Do not overwrite the live deployment or apply draft migrations without staging checks.

## Completed locally

- MCQ Arena, personal analytics, session recovery and local import staging.
- Rotatable licensed adult male anatomy reference viewer.
- Fourteen disease previews and one treatment case.
- Eight fictional hospital scenarios, diagnostic tools, timed practical stations and viva guidance.
- Private local library, flashcards, notes, maps and structured tutor.
- Local collaboration, progression and administration sandboxes.
- Draft SQL migrations for rooms, rewards and administration. They have not been run against Supabase.

## Verification

- 18 automated tests passed on the resumed workspace.
- The original Surgery staging report contains 1,226 unique records. Recheck the source CSV before any import.
- Prior browser checks used isolated fixtures. Independent live accounts have not been verified.

## Deployment status

- Live site remains at https://medverse-60o.pages.dev/ . This workspace has not been deployed.
- No GitHub source commit has been verified yet.
- Clinical previews, collaboration sandbox, and draft migrations are excluded from the public build.
- Production database and email configuration have not been changed during this resume.

## Exact next action

Inspect the live source and deployment configuration using the existing authorized accounts, reconcile the schema and source with this workspace, then build a disconnected preview and test the connected build in staging. Publish only after the release checks pass. Keep all unreviewed modules locked.

## Changed areas

See the local source files, `docs/`, `migrations/`, and `test/`. Keep backups, local configuration, and original question banks outside GitHub.
