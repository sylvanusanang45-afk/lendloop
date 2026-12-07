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

The event workflow uses n8n workflow static data to suppress repeated event keys. Convex also stores an outbox event with a unique idempotency key and retries failed deliveries. The overdue writeback is independently idempotent in Convex (`loanId:UTC-date`). Static workflow data is a lightweight single-instance deduplication mechanism, not a transactional distributed lock; for multi-worker or high-volume production, move event deduplication to a transactional store such as PostgreSQL with a unique constraint.

## n8n Code node environment access

The exported Code nodes read the shared HMAC secret from the n8n process environment. n8n 2.x blocks environment-variable access from Code nodes by default. For this self-hosted exercise instance, set `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` and allow only the built-in `crypto` module. The included `docker-compose.yml` already sets both values.

If you run n8n directly with npm on Windows, stop the running n8n process and start it from PowerShell with:

```powershell
$env:N8N_BLOCK_ENV_ACCESS_IN_NODE = "false"
$env:NODE_FUNCTION_ALLOW_BUILTIN = "crypto"
n8n start
```

Keep the n8n editor restricted to trusted administrators. Allowing Code nodes to read environment variables gives workflows access to the n8n process environment, so do not import untrusted workflows into this instance. For a larger production deployment, prefer a dedicated credential-backed signing component or isolated task runner with narrowly scoped secrets.

## HMAC protocol

Both directions sign a method- and path-bound canonical message:

```text
HMAC-SHA256(secret, `${unixTimestamp}.${HTTP_METHOD}.${PATH}.${exactJsonBody}`)
```

Headers:

- `x-lendloop-timestamp`: Unix timestamp in seconds.
- `x-lendloop-signature`: lowercase hexadecimal HMAC-SHA256 digest.

The canonical paths are `/webhook/lendloop-events`, `/n8n/overdue` and `/n8n/reminder`; the HTTP method is `POST` for each request. The inbound n8n webhook is configured to preserve the raw request body so the signature is checked against the exact bytes Convex sent, not a re-serialized JSON object.

Convex rejects signatures older than five minutes. Keep `LENDLOOP_WEBHOOK_SECRET` out of browser variables and source control. The same secret must be configured in Convex and n8n.
