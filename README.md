# LendLoop

**Borrow more. Buy less. Share what matters.**

LendLoop is a neighbourhood tool-lending application built for the Fluence Full-Stack Developer exercise. Members can list useful tools, request date-based loans, approve or decline requests, and record returns. Administrators can moderate listings, manage trusted-member status, and review community loan activity.

## Product Capabilities

### Public Experience
- Editorial landing page and public tool catalogue.
- The public catalogue exposes only tool ID, name, category, and an optional tool image URL. It does not reveal owner names, email addresses, or member profile details.
- Clerk sign-in and sign-up entry points.

### Member Workspace
- Overview with listing, request, and active-loan counts.
- Explore and filter the available catalogue.
- Create, edit, and soft-remove personal tool listings.
- Request a tool for a date range with an optional message.
- View outgoing and incoming requests.
- Approve or decline pending requests.
- View borrowed and lent loans and mark loans as returned.

### Administrator Workspace
- Admin-only member directory.
- Grant or revoke trusted-member status.
- View all listings and soft-remove any listing.
- View all loans.
- Review recent activity for key member, listing, request, and loan actions.

### Automation
- Convex outbox events notify n8n when a borrowing request is created, approved, declined, or returned.
- HMAC-SHA256 signatures with timestamp replay protection in both directions. Convex verifies the exact raw request body, HTTP method, and route before processing n8n requests.
- The daily n8n overdue workflow fetches overdue loans from an authenticated Convex HTTP endpoint, emails the borrower, and records an idempotent reminder writeback.
- Convex retries failed event deliveries with bounded exponential backoff.
- Exported workflows and setup instructions are available in the `n8n/` directory.

## Technology

- Next.js App Router
- React and TypeScript
- Clerk authentication
- Convex database, queries, mutations, actions, and HTTP actions
- n8n workflow automation
- Tailwind CSS
- Node.js built-in test runner

## Local Setup

### Requirements

- Node.js 22.6 or newer (Node.js 24 recommended)
- npm
- A Clerk development application
- A Convex development deployment
- Docker Desktop (only if running n8n locally)

### Install Dependencies

```bash
npm install
```

### Configure Next.js

Copy `.env.example` to `.env.local` and add your Clerk development keys and Convex URLs.

PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS or Linux:

```bash
cp .env.example .env.local
```

Never commit `.env.local`. The public Clerk publishable key and Convex URL are intended for browser use. The Clerk secret key must remain server-side.

### Configure Clerk

1. Create a Clerk application.
2. Install the Clerk and Convex integration in the Clerk dashboard.
3. Under Sessions, Customize session token, and Claims, include the Convex audience and member identity claims:

```json
{
  "aud": "convex",
  "email": "{{user.primary_email_address}}",
  "name": "{{user.full_name}}",
  "picture": "{{user.image_url}}"
}
```

4. Add the local development origin (`http://localhost:3000`) to your Clerk allowed origins if required by your instance.

### Configure Convex

Start your development deployment:

```bash
npx convex dev
```

Set the Clerk JWT issuer domain shown in your Clerk instance:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://YOUR-CLERK-ISSUER-DOMAIN"
```

The issuer must match the `domain` configured in `convex/auth.config.ts`. The application uses the `convex` JWT audience.

For the n8n integration, configure:

```bash
npx convex env set LENDLOOP_WEBHOOK_SECRET "YOUR_LONG_RANDOM_SECRET"
npx convex env set N8N_WEBHOOK_URL "https://YOUR-PUBLIC-N8N-HOST/webhook/lendloop-events"
```

The webhook URL and secret are optional while developing the core application. If they are absent, notification outbox entries are marked as skipped rather than causing user-facing mutations to fail.

Keep `npx convex dev` running in its own terminal. It syncs the schema and Convex functions.

### Run Next.js

Open a second terminal and run:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Promote the First Administrator

New users are always created with the `user` role. To grant administrator access for the exercise:

1. Open the Convex dashboard.
2. Select the development deployment.
3. Open the `users` table.
4. Change the intended test account's `role` from `user` to `admin`.

There is no public client mutation that allows a member to grant themselves administrator privileges. All admin queries and mutations independently enforce the role in Convex.

## Tests and Quality Checks

Run the following commands:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The automated tests cover booking date validation, half-open date overlap behavior, HMAC integrity, method and path binding, payload tampering, and signature expiry.

Convex functions also validate ownership, roles, status transitions, and date conflicts on the server.

## Architecture

```text
Browser
  Next.js App Router and React UI
  Clerk session authentication
  Convex React client
    Public catalogue query
    Member queries and mutations
    Admin-only queries and mutations

Convex
  Users, tools, borrow requests, loans, and activity logs
  Role-based access control helpers
  Webhook events outbox
  Signed event delivery action
  Signed HTTP endpoints for n8n overdue reminders

n8n
  Request and status notification workflow
  Daily overdue reminder workflow
  Workflow error alert workflow
```

## Security and Privacy

**Server-side authorization**

Ownership and role checks are enforced inside Convex functions. UI visibility is not treated as a security boundary.

**Identity verification**

User identity is derived from the verified Clerk token. Client-supplied user IDs are never trusted for ownership decisions.

**Public data minimization**

The public catalogue returns only tool ID, name, category, and an optional tool image URL. Member email addresses, profile images, and owner details are not exposed through the public query.

**Soft deletion**

Removed listings remain in the database for audit context and are excluded from the public catalogue.

**Date conflict protection**

Borrowing windows use half-open overlap checks. Active loans are checked when a request is created and again during approval. The first approved overlapping request wins.

**Webhook authentication**

Convex and n8n sign the HTTP method, route path, timestamp, and exact JSON request body using HMAC-SHA256 with a five-minute timestamp window. Shared secrets are stored only in server-side environment configuration.

**Idempotency**

Notification outbox events have unique idempotency keys. Reminder writebacks use a `loanId:UTC-date` key to prevent repeated requests from incrementing reminder counts more than once.

**Bounded retries**

Event delivery retries use increasing delays and stop after five attempts.

**Privacy**

The public application does not expose a member directory, phone numbers, street addresses, or private contact details.

## Production Considerations

This is an exercise-ready development implementation, not a production deployment. Before inviting real users:

- Create production Clerk and Convex instances and configure production environment variables separately.
- Deploy n8n behind HTTPS, configure persistent backups, restrict editor access, and use production SMTP credentials.
- Replace workflow static-data event deduplication with a transactional persistent idempotency store for multi-worker or high-volume operation.
- Add monitoring and alerting for failed outbox events, overdue workflow executions, and delivery-provider errors.
- Add pagination to high-volume administrative views and retention policies for activity and outbox records.
- Review abuse controls, rate limits, moderation policies, privacy notices, and applicable data-protection requirements.
- Add end-to-end tests against isolated Clerk and Convex test instances before deployment.

## Project Structure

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

## Exercise Notes

The development instance is intended for internal and test users. The application does not include payment processing, public location tracking, or automatic trust scoring. These features are intentionally outside the scope of the stated lending workflow.