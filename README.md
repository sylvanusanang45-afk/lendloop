# LendLoop

**Borrow more. Buy less. Share what matters.**

LendLoop is a neighbourhood tool-lending application built for the Fluence Full-Stack Developer exercise. Members can list useful tools, request date-based loans, approve or decline requests, and record returns. Administrators can moderate listings, manage trusted-member status, and inspect community loan activity.

## Product capabilities

### Public experience
- Editorial landing page and public tool catalogue.
- Public catalogue exposes only tool ID, name and category. It does not reveal owner names, email addresses or member profile details.
- Clerk sign-in and sign-up entry points.

### Member workspace
- Overview with listing, request and active-loan counts.
- Explore and filter the available catalogue.
- Create, edit and soft-remove personal tool listings.
- Request a tool for a date range with an optional message.
- View outgoing and incoming requests.
- Approve or decline pending requests.
- View borrowed and lent loans and mark a loan returned.

### Administrator workspace
- Admin-only member directory.
- Grant or revoke trusted-member status.
- Admin-only view of all listings and soft-remove any listing.
- Admin-only view of all loans.
- Recent activity log for key member, listing, request and loan actions.

### Automation
- Convex outbox events notify n8n when a borrowing request is created, approved, declined or returned.
- HMAC-SHA256 signatures with timestamp replay protection in both directions. Convex verifies the exact raw request body, HTTP method and route before parsing or processing n8n requests.
- n8n daily overdue workflow fetches overdue loans from an authenticated Convex HTTP endpoint, emails the borrower, and records an idempotent reminder writeback.
- Convex retries failed event deliveries with bounded exponential backoff.
- Exported workflows and setup instructions live in `n8n/`.

## Technology

- Next.js App Router, React and TypeScript
- Clerk authentication
- Convex database, queries, mutations, actions and HTTP actions
- n8n workflow automation
- Tailwind CSS
- Node.js built-in test runner

## Local setup

### 1. Requirements

- Node.js 22.6 or newer (Node 24 recommended)
- npm
- A Clerk development application
- A Convex development deployment
- Docker Desktop (only if running n8n locally)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Next.js

Copy `.env.example` to `.env.local` and add the Clerk development keys and Convex URLs:

```bash
# PowerShell
Copy-Item .env.example .env.local

# macOS / Linux
cp .env.example .env.local
```

Never commit `.env.local`. The public Clerk publishable key and Convex URL are intended for browser use; the Clerk secret key is server-only.

### 4. Configure Clerk

1. Create a Clerk application.
2. Install the Clerk + Convex integration in the Clerk dashboard.
3. Under **Sessions → Customize session token → Claims**, include the Convex audience and member identity claims:

```json
{
  "aud": "convex",
  "email": "{{user.primary_email_address}}",
  "name": "{{user.full_name}}",
  "picture": "{{user.image_url}}"
}
```

4. Add the local development origin (`http://localhost:3000`) to your Clerk allowed origins if required by your instance.

### 5. Configure Convex

Start the development deployment:

```bash
npx convex dev
```

Set the Clerk JWT issuer domain shown in your Clerk instance:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://YOUR-CLERK-ISSUER-DOMAIN"
```

The Clerk issuer must match the `domain` in `convex/auth.config.ts`. The application uses the `convex` JWT audience.

For the n8n integration, configure:

```bash
npx convex env set LENDLOOP_WEBHOOK_SECRET "YOUR_LONG_RANDOM_SECRET"
npx convex env set N8N_WEBHOOK_URL "https://YOUR-PUBLIC-N8N-HOST/webhook/lendloop-events"
```

The webhook URL and secret are optional while developing the core app. If they are absent, notification outbox entries are marked `skipped` rather than failing user-facing mutations.

Keep `npx convex dev` running in its own terminal. It syncs the schema and Convex functions.

### 6. Run Next.js

In a second terminal:

```bash
npm run dev
```

Open `http://localhost:3000`.

### 7. Promote the first administrator

New users are always created with the `user` role. To grant administrator access for the exercise, use the Convex dashboard:

1. Open the development deployment.
2. Open the `users` table.
3. Change the intended test account's `role` from `user` to `admin`.

There is deliberately no public client mutation that lets a member grant themselves administrator privileges. All admin queries and mutations independently enforce the role in Convex.

## Tests and quality checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The tests cover booking date validation, half-open date overlap behavior, HMAC integrity, method/path binding, payload tampering and signature expiry. The Convex functions also validate ownership, role, status transitions and date conflicts on the server.

## Architecture

```text
Browser
  ├── Next.js App Router / React UI
  ├── Clerk session authentication
  └── Convex React client
        ├── Public catalogue query (minimal fields)
        ├── Member queries and mutations
        └── Admin-only queries and mutations

Convex
  ├── users / tools / borrowRequests / loans / activityLogs
  ├── RBAC helpers (requireUser / requireAdmin)
  ├── webhookEvents outbox
  ├── signed event delivery action
  └── signed HTTP endpoints for n8n overdue reminders

n8n
  ├── Request and status notification workflow
  ├── Daily overdue reminder workflow
  └── Workflow error alert workflow
```

## Security and privacy decisions

- **Server-side authorization:** ownership and role checks live in Convex functions. UI visibility is not treated as a security boundary.
- **Identity source:** user identity is derived from the verified Clerk token. Client-supplied user IDs are never accepted for ownership decisions.
- **Least-privilege public data:** the public catalogue returns only tool ID, name and category. Member email, profile image and owner details are not exposed through the public query.
- **Soft deletion:** removed listings remain in the database for audit context and are excluded from the public catalogue.
- **Date conflict protection:** borrowing windows use half-open overlap checks. Active loans are checked at request time and again during approval; the first approved overlapping request wins.
- **Webhook authentication:** Convex and n8n sign the HTTP method, route path, timestamp and exact JSON request body with HMAC-SHA256 and a five-minute timestamp window. The shared secret is stored only in server-side environment configuration.
- **Idempotency:** notification outbox events have unique idempotency keys. Reminder writebacks use a `loanId:UTC-date` key so repeated requests do not increment reminder counts more than once.
- **Bounded retries:** event delivery retries use increasing delays and stop after five attempts.
- **Data minimization:** no public member directory, phone number, street address or private contact detail is exposed.

## Production considerations

This is an exercise-ready development implementation, not a claim of production deployment. Before real users are invited:

- Create production Clerk and Convex instances and configure production environment variables separately.
- Deploy n8n behind HTTPS, configure persistent backups, restrict editor access and use production SMTP credentials.
- Replace workflow static-data event deduplication with a transactional persistent idempotency store for multi-worker/high-volume operation.
- Add monitoring and alerting for failed outbox events, overdue workflow executions and delivery-provider errors.
- Add pagination to high-volume administrative views and retention policies for activity/outbox records.
- Review abuse controls, rate limits, moderation policy, privacy notices and applicable data-protection requirements.
- Add end-to-end tests against isolated Clerk/Convex test instances before deployment.

## Project structure

```text
src/
  app/
    dashboard/
      admin/
      explore/
      incoming/
      listings/
        [toolId]/edit/
        new/
      loans/
      requests/
  components/
    dashboard/
  lib/
convex/
  lib/
  activityLogs.ts
  automation.ts
  automationActions.ts
  borrowing.ts
  http.ts
  schema.ts
  tools.ts
  users.ts
n8n/
  workflows/
tests/
docker-compose.yml
.env.example
```

## Exercise notes

The development instance is intended for internal/test users. The app does not include payment processing, public location tracking, or automatic trust scoring; these are intentionally outside the stated lending workflow.
