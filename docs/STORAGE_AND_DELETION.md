# Inbox storage and deletion

## Recommendation

Use Supabase Postgres for compact review records and Vercel for the dashboard and short API requests. Keep the mailbox provider as the source of full messages. Fetch a message body on demand when needed, subject to OAuth consent. Store provider IDs, timestamps, small summaries, structured offer fields, drafts and review metadata. Avoid copying attachments or entire mailboxes by default.

The optional `email_reviews` migration is a proposed contract. It stores the original AI result separately from the nullable human tag. The client can change its own tag and removal timestamp through column grants and row-level security. Setting the tag to null restores the AI view. The backend must insert AI results and enforce an append-only policy for model revisions. The migration is not applied and the current UI uses session state.

## Capacity estimate

Supabase Free currently includes 500 MB of database space and 1 GB of separate file storage. Database usage includes indexes and other overhead. Pro starts with 8 GB of disk per project. Check current quotas and billing before launch.

For an illustrative effective size of 5 KB per review including indexes, 500 MB / 5 KB is roughly 100,000 reviews before other database usage and headroom. At 20 KB per review it is roughly 25,000. These are planning estimates. Measure actual row and index growth with realistic synthetic data and leave room for Auth, indexes and operational overhead.

Use `select pg_size_pretty(pg_total_relation_size('public.email_reviews'));` to measure the table and indexes. Monitor database size, egress, API latency and model cost. Vercel Functions have request and response size limits of 4.5 MB and execution limits. Batch work into small requests and use durable jobs for long scans.

## Removal and retention

1. The dashboard’s current Remove action hides the item for the session and supports undo. It does not delete the provider email.
2. For a persistent workspace, set `removed_at` and exclude removed rows from normal lists. Undo clears the timestamp. Define a retention window with the team before running a purge job.
3. A server-side retention job can permanently delete expired rows and associated cached data. Monitor job failures and record minimal audit events. Define how backups expire and how restored data is re-suppressed after deletion.
4. Provider deletion is a separate, explicitly confirmed action requiring appropriate OAuth scopes and provider API calls. It is outside the current demo. Surface provider failures and sync results if added later.

Postgres deletion can leave reusable space until vacuum runs. Disk usage may not immediately shrink. Large deletes create WAL traffic, so batch purges. Supabase backups have their own retention rules. Review privacy obligations before storing real mail.

## Before production

Test RLS with two users and anonymous access. Protect service credentials, enforce tenant authorization in the API, encrypt OAuth tokens separately, and set request and spending limits. Configure backup and restore procedures. The optional SQL has not been run against a hosted project.

## Current demo behavior

Workspace removal is reversible through the Removed folder. Delete saved data clears the selected item’s local review metadata and hides it using a tombstone for bundled examples. Demo trash simulates a mailbox move and supports restoration in Demo trash. No provider API is called.

Workspace metadata for bundled synthetic examples is stored in browser localStorage. Newly processed messages live in memory only. Do not use real mail in the demo. The proposed Supabase migration is still unapplied and real provider deletion requires a separately authenticated backend integration.
