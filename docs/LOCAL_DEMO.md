# Local demo

Use Node 22 and Python 3.12. From the repository root, install dependencies.

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
(cd frontend && npm ci)
```

Start both services.

```bash
bash scripts/demo-local.sh
```

Open http://127.0.0.1:5173. The script runs local deterministic rules and never
calls Adaption, even when a key is configured. The header displays Demo rules.
Set BACKEND_PORT or FRONTEND_PORT if the defaults are busy.

## Demo sequence

1. Open Overview, then Inbox. Select a sample opportunity.
2. Show the original classification and the human override and reset.
3. Open Process an email and enter a synthetic brand offer. Analyze it, then
   review the extracted details and generate a draft.
4. Process a suspicious message such as "Click here to claim your gift card."
5. Open Mind map, expand a category and zoom. Return to the draft and mark it
   reviewed. No email is sent.

## Live provider

To test Adaption, start FastAPI separately with AI_MODE=adaption and your private
ADAPTION_API_KEY in backend/.env. Start Vite with API_PROXY_TARGET pointing at
the backend port. A 401/403 means the provider rejected authorization. The
header says Adaption configured when configured and does not prove authentication.
Never copy keys into frontend variables. See docs/ADAPTION.md.
