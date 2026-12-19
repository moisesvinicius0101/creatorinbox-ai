# Deployment runbook

## Demo first

The Vite production build works as a static synthetic demo without an API. Leave VITE_API_BASE unset for this mode. Processing uses a deterministic browser mock and no email is sent. The local development server uses the Python mock through its proxy.

## Vercel frontend

1. Import the repository into a Vercel project with root directory `frontend`.
2. Select Vite and Node 22. The checked-in configuration builds with `npm run build` and serves `dist`.
3. Keep VITE_API_BASE unset for the static demo. For a reviewed live API integration, set it to the API HTTPS origin without a trailing slash and rebuild.
4. Inspect a preview deployment, check the response security headers, and test filtering and draft review with synthetic examples.

## Vercel backend

Wait for the backend owner to implement and confirm `backend/app/main.py` and `backend/requirements.txt`. Import a separate project rooted at `backend` with the FastAPI preset and Python 3.12. Verify the detected entrypoint and health endpoint in a preview.

Before allowing public processing, implement server-side authentication, authorization, request size limits, per-user rate limits and model spending limits. Restrict CORS to approved HTTPS frontend origins. CORS alone does not authenticate requests. Configure LLM keys as server-only environment variables and redact request bodies from logs. Disable or protect interactive API docs as appropriate. Verify unauthorized and rate-limited requests fail. Never place secrets in VITE_ variables.

Vercel functions have execution and bundle limits. For long-running jobs, assess a durable worker when the workload is known. The Dockerfile supports local or container hosting and is independent of Vercel deployment.

## Supabase

Supabase is optional for the static demo. If persistent drafts are approved, enable Auth and review `supabase/migrations/202612190001_optional_drafts.sql` in a development project first. The migration enables row-level security and policies for authenticated owners. It has not been applied or tested against a hosted database.

Use the publishable key in the browser and validate user access tokens on the API. Keep secret keys server-side. Test with two users and an anonymous client to verify isolation before storing data. Configure exact auth redirect URLs for approved deployments. The dashboard currently has no Supabase client or persistent storage.

## Release and rollback

Require passing CI and teammate review on main. Preview synthetic data first. Record the deployment URL and commit SHA. Use Vercel's previous known-good deployment for rollback. Review database migrations separately before applying them. No cloud resources are created by this runbook.

## Optional password recovery

Create a Supabase Auth user through your approved account onboarding flow. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the frontend environment, using only a publishable or legacy anon key. Configure the exact app URL in Supabase Auth redirect URLs, including `http://localhost:5173/` for local testing if needed. Configure an email provider and test recovery using a test account.

The profile settings page can request a recovery link. The link returns to the app, where the user sets a new password. Recovery sessions are held in memory. This feature has been built against the SDK and requires a configured Supabase project for end-to-end testing. Profile preferences remain local to the browser and do not establish an authenticated workspace.

Outlook and personal email connection controls are simulated. Real mailbox connections require provider OAuth, consent and a secure server-side token store. The inbox assistant currently retrieves answers from the current session using local rules and has no external model connection. The reply action uses the configured processing API or demo processor.
