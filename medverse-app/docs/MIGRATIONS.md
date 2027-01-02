# Draft database migrations

## Revision sync update

`004_revision_events.sql` was applied during the visual revision implementation. It is independent of drafts 001–003 and adds only `public.medverse_revision_events` with per-account SELECT/INSERT policies. A rollback-only two-identity audit passed. The new browser release is deployed, and live account revision synchronization was verified. Its build enables `revisionSync: true` and uses append-only inserts with conflict-ignore semantics. Do not reapply migration 004 blindly because its policies already exist.

The core release uses the existing tables and does not require a migration. The following drafts add separate private tables and guarded RPCs for future work.

1. `001_study_rooms.sql` adds private room, membership, moderation and quiz data, plus the room RPC.
2. `002_progress.sql` adds a deduplicated reward ledger and progress RPC.
3. `003_admin.sql` adds the protected review and administration RPC.

The migrations have not been executed against PostgreSQL in this workspace. Review against the staging schema, take a database backup, and run cross-account and unauthorized-access tests before considering production. The existing `questions`, `attempts`, `bookmarks`, `profiles` and `exam_sessions` records are not modified by these drafts.

An administrator must be provisioned by the database owner in the private admins table. The feature flags default to off. The sandbox UI does not connect to these RPCs. Rewards validate a saved answer and deduplicate by question, but existing self-study answer keys and client-written attempts prevent secure competitive rankings.

If a feature needs to be stopped, disable its feature flag. Preserve its tables and audit records until a reviewed rollback plan and backup are available. Do not run destructive cleanup on production.

`rls-audit.sql` simulates two verified identities for read-only isolation checks. It does not test email delivery or password authentication.
