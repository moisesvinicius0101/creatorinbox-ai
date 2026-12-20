# CreatorInbox demo

Start the local demo with `bash scripts/demo-local.sh` after installing the
dependencies described in docs/LOCAL_DEMO.md. This mode uses local rules.
For live Adaption, start FastAPI with `AI_MODE=adaption` and run the frontend
separately as described in docs/LOCAL_DEMO.md.

## Rehearsal

1. Open Overview and introduce the creator's inbox triage problem.
2. Open Inbox → Process an email. Select Brand sponsorship, then Analyze email.
3. Show the classification reason, extracted offer and editable draft. Mark it reviewed.
4. Process Giveaway newsletter. Show why a promotion is not a sponsorship.
5. Process Suspicious request. Apply a human override, then reset the AI tag.
6. Open Mind map and expand a category. Pan and zoom to show the queue.

For the optional Gmail demonstration, connect a dedicated test account and
explicitly opt in to Adaption processing. Sync inbox, then enable auto-sync.
A new message in the latest 10 inbox messages is picked up on a subsequent
check. Keep the dashboard open. Responses can take over a minute. Avoid real
private mail until provider data handling and Google Limited Use compliance
have been reviewed. No email is sent by the app.
