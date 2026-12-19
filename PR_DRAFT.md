# Proposed PR — Dashboard and delivery foundation

## Summary

Add a responsive CreatorInbox dashboard with synthetic examples, search, category filters, draft editing, local review and a provisional process form. Add a local mock API, Docker Compose, CI checks and setup guidance.

## Validation

- Frontend TypeScript and production build
- Local mock API unit tests
- Container builds in GitHub Actions

## Review notes

Confirm the process request and response against backend schemas before connecting the real API. Production authentication, rate limiting, mailbox OAuth and persistent review storage remain separate work. No emails are sent.

## Deployment

Create separate Vercel projects for frontend and backend after the backend is ready. Configure VITE_API_BASE and explicit backend CORS. Preview with synthetic data.

## Screenshots

Capture the dashboard after running locally.
