# Project instructions

Read PROJECT_MEMORY.md before starting work. Update it after each work session with decisions, validation, blockers and next steps. Keep it concise and exclude secrets and private email content.

Coordinate shared backend schemas with the team. Use synthetic test data. Do not push, open a PR or deploy until the user authorizes it. Follow the repository README for setup.

Before starting each work session, try `bash scripts/check-upstream.sh` to pull main into a separate temporary checkout. Compare its SHA with the last reviewed SHA in PROJECT_MEMORY.md. Tell the user about new commits and changed files, then discuss integration before overwriting local work. Report network failures. Never push automatically.
