# Project memory

Read this at the start of every session. Update it after every work session. Keep it concise and free of secrets and private email content.

## Goal
OVO Hack 48, Track A — Reply in 5 Minutes. CreatorInbox AI sorts brand emails, extracts offer details and drafts replies for human review. Required submission includes arena/answers.json in the official format.

## Repository and ownership
- [GitHub repository](https://github.com/moisesvinicius0101/creatorinbox-ai), default branch main.
- User owns frontend and deployment. Repository README assigns Moises backend and Damilola AI layer; confirm any changed ownership together.
- Shared schemas require team agreement. Work on short branches with peer-reviewed PRs.
- User authorized committing and pushing the dashboard feature branch. Main remains protected by team workflow.

## Upstream sync
- Last reviewed main: a574b0fd7204e617bdafae0537ab31d119a7818d. Pulled into /tmp/creatorinbox-upstream-check again; no new commits.
- Run scripts/check-upstream.sh at session start to check main. Report changes and agree on integration before merging. The original workspace was outside Git; the feature checkout is creatorinbox-ai/.

## Decisions
- React, TypeScript and Vite dashboard with synthetic examples and local draft review.
- FastAPI processing contract is provisional. Confirm POST /process input and output with backend owner.
- Recommend Vercel for frontend and API; Supabase optional for auth and storage. Defer AWS unless required by track or workload.
- User confirmed Vercel and Supabase accounts are ready and chose synthetic emails first. Starter Kit availability remains unverified. Pause Arena format and scoring work pending verification.
- Defer live Gmail and Outlook access until OAuth, security and verification requirements are resolved. No sending.

## Progress
- Inspected GitHub main. README present; backend files and Arena output were empty placeholders at inspection.
- Local dashboard, mock processing API, Docker Compose, CI, PR draft and deployment guidance prepared in workspace.
- Frontend build, mock unit tests, local HTTP proxy smoke test and browser filtering passed. Docker daemon unavailable locally, so container builds remain unverified.
- Added Vercel frontend configuration and security headers, browser-only production demo, optional Supabase RLS migration and deployment runbook. Supabase is unconnected and migration untested.
- Dependency audits identified vulnerable Vite and Starlette versions. Updated dependencies and re-audited with no known vulnerabilities. Added CI audits and Dependabot.
- No cloud resources or deployment created. Dashboard work is on feat/creatorinbox-dashboard, pending peer review and merge.

- Added profile settings, local theme preferences, simulated mailbox connections, an interactive filtered mind map, contextual local chat and a reply generation button.
- Added optional Supabase Auth password recovery using publishable keys. Hosted recovery and real mailbox OAuth remain untested/unconnected.
- Verified profile, map and chat in browser. Frontend build, unit tests and npm audit passed.
- GitHub PR #2 removing the teammate’s frontend shell was merged.

- Added session-local human safety tags. Original AI categories are preserved, and tags update filters, counts, map and chat. No model retraining or backend feedback storage yet.

- Replaced the category map with an interactive connected SVG graph rooted at AI review. Original AI categories remain visible and human overrides can reset to AI.
- Added session-local workspace removal with undo. No provider emails are deleted.
- Added a proposed optional email review schema with RLS and restricted client updates, plus docs/STORAGE_AND_DELETION.md. Migration is untested and unapplied.
- Frontend tests and build passed.

- Pulled upstream again. Main remains a574b0f.
- Reorganized into Overview, Inbox, Mind map and Settings pages with bottom glass navigation and expanding search.
- Added space graph with pan, zoom, fit, enlarge, collapsible categories and paged email nodes.
- Added local stars, labels, snooze, removed and demo trash folders. Three deletion paths have confirmation or restore as appropriate. Demo metadata persists locally for bundled examples; real provider trash remains unconnected.
- Browser verified graph expansion/collapse, search and deletion confirmation. Build and tests passed after the graph coordinate refinement.

## Next
- Wait for user to verify official Starter Kit availability before Arena format or scoring work.
- Confirm API contract, backend CORS, hosting account access and demo scope with teammate.
- Integrate real backend when ready; add authentication, authorization, rate limiting and secure secrets before public processing.
- Validate containers and end-to-end deployment. Review the feature branch with the teammate before merging.

## Future idea
- Consider scheduled inbox scans after mailbox OAuth, durable jobs, deduplication, opt-in schedules and rate limits are in place. Keep reply sending human-controlled.

## Adaption integration and demo
- Main reviewed at f6c288e. PR #12 supplies the FastAPI pipeline and schemas.
- PR #13 on feat/adaption-ai adds server-side Adaption classification and extraction, deterministic offer validation and offline rules.
- Fixed Python TLS trust by adding certifi roots without disabling verification. A live synthetic offer passed classification, extraction and draft generation. Provider responses can take over a minute.
- Added explicit demo mode, safe provider diagnostics, dashboard mode indicator and local demo launcher. Run `bash scripts/demo-local.sh` for the offline demo. See docs/LOCAL_DEMO.md.
- Backend and frontend tests and build passed. Three synthetic cases passed through the frontend proxy.
- Wait for Moises’s review before merging PR #13. Outlook OAuth remains unimplemented. Review data handling and provider requirements before connecting real mailboxes.

## Local Gmail test
- Pulled main at f6c288e. Google settings are present in the ignored backend environment file.
- Added local-only Gmail OAuth with state and PKCE, in-memory sessions, read-only message metadata preview, and dashboard controls. No automatic Adaption transfer.
- Thirteen backend tests, six frontend tests, build and local OAuth-start smoke test passed. Google consent and actual mailbox access still require the user.
- See docs/GMAIL_LOCAL.md. Changes are local and unpushed. Public use requires authentication, durable encrypted token storage and Google verification review.

## Local Gmail sync
- Added manual sync and optional browser-driven checks about every 60 seconds.
- Sync checks the latest 10 inbox messages, processes up to 3 per run with explicit Adaption consent, and deduplicates successful results in memory. Stop cancels after the current message.
- No attachments, mailbox writes or persistent token storage. Reconnect after token expiry or backend restart. See docs/GMAIL_LOCAL.md.
- Sixteen backend tests, six frontend tests and build passed. Tests use synthetic mail. Changes remain local and unpushed.

## Review quality and demo
- Refined classification guidance and added a safeguard for promotions without creator partnership intent. Review reasons are returned separately from the shared Arena contract.
- Added plain-text message viewing, synthetic scenario buttons and docs/DEMO_RUNBOOK.md.
- Twenty backend tests, seven frontend tests and build passed. A simulated new Gmail arrival was processed once on the next sync.
- Live synthetic Adaption checks classified a giveaway as OTHER and a sponsorship as OPPORTUNITY. Real mailbox data was not sent in these checks.
- Changes are prepared for review in PR #13. Do not merge before peer approval.

## Review handoff
- Pulled main at f6c288e on 2026-12-20. PR #13 is open and clean.
- Prepared Gmail sync, review reasons and demo scenarios for peer review.
- Next: verify CI, obtain Moises’s approval, rehearse the demo and verify the official Arena submission format. Outlook and production hosting remain optional.
