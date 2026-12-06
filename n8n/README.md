# LendLoop n8n workflows

The exported workflows are in `workflows/`:

1. `01-event-notifications.json` — verifies signed request/status events and sends an email to the relevant member.
2. `02-daily-overdue-reminders.json` — runs daily at 08:00 Africa/Accra, fetches overdue loans from Convex, emails borrowers, then signs and submits an idempotent reminder writeback.
3. `03-automation-error-alerts.json` — sends an operator email when a workflow fails.

## Run n8n locally

From the repository root:

```bash
cp n8n/.env.example .env.n8n
# Edit .env.n8n with real values. Never commit it.
docker compose up -d
```

Open `http://localhost:5678`, create the n8n owner account, and import each JSON file from **Workflows → Import from File**.

## Configure email

Create an SMTP credential in n8n, then open each **Send event notification**, **Send overdue reminder**, and **Notify workflow operator** node and select that credential. Set `LENDLOOP_FROM_EMAIL` and `LENDLOOP_ALERT_EMAIL` in `.env.n8n`, then restart n8n:

```bash
docker compose restart n8n
```

The credential itself is stored encrypted by n8n and is intentionally not included in the exports.

## Configure the Convex integration

Set the same random secret in the Convex development deployment and n8n:

```bash
npx convex env set LENDLOOP_WEBHOOK_SECRET "YOUR_LONG_RANDOM_SECRET"
npx convex env set N8N_WEBHOOK_URL "https://YOUR-PUBLIC-N8N-HOST/webhook/lendloop-events"
```

Set `CONVEX_SITE_URL` in `.env.n8n` to the deployment's **site URL** (`https://...convex.site`), not its `.convex.cloud` database URL.

A cloud Convex deployment cannot reach `localhost:5678`. For local n8n testing, expose the local instance through a trusted HTTPS tunnel and set `N8N_WEBHOOK_URL` to that public HTTPS webhook URL. For production, deploy n8n behind HTTPS and restrict access to its editor.

## Activate and connect the error workflow

1. Activate `LendLoop — Automation error alerts`.
2. Open each other workflow's **Settings** and set its Error Workflow to `LendLoop — Automation error alerts`.
3. Activate the event notification and daily overdue workflows.
4. Confirm the event workflow's webhook URL is the production URL shown by n8n.

The event workflow uses n8n workflow static data to suppress repeated event keys. Convex also stores an outbox event with a unique idempotency key and retries failed deliveries. The overdue writeback is independently idempotent in Convex (`loanId:UTC-date`). For high-volume production use, move event deduplication to a transactional external store such as PostgreSQL with a unique constraint; workflow static data is a lightweight starter mechanism, not a distributed lock.

## HMAC protocol

Both directions sign a method- and path-bound canonical message:

```text
HMAC-SHA256(secret, `${unixTimestamp}.${HTTP_METHOD}.${PATH}.${exactJsonBody}`)
```

Headers:

- `x-lendloop-timestamp`: Unix timestamp in seconds.
- `x-lendloop-signature`: lowercase hexadecimal HMAC-SHA256 digest.

The canonical paths are `/webhook/lendloop-events`, `/n8n/overdue` and `/n8n/reminder`; the HTTP method is `POST` for each request.

Convex rejects signatures older than five minutes. Keep `LENDLOOP_WEBHOOK_SECRET` out of browser variables and source control. The same secret must be configured in Convex and n8n.
