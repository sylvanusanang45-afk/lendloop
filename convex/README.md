# Convex backend

The Convex backend owns all application data and business rules. The browser never decides ownership or role permissions.

## Modules

- `schema.ts` — members, tool listings, borrow requests, loans, webhook outbox and activity logs.
- `users.ts` — Clerk identity/profile sync and admin-only member trust controls.
- `tools.ts` — public minimal catalogue, owner listing CRUD and admin moderation.
- `borrowing.ts` — request creation, date-overlap checks, lender decisions, loans, returns and idempotent notification outbox creation.
- `activityLogs.ts` — admin-only recent activity.
- `automation.ts` / `automationActions.ts` — event outbox state, bounded retries and signed delivery to n8n.
- `http.ts` — HMAC-protected n8n overdue lookup and reminder writeback endpoints.
- `lib/auth.ts` — `requireUser` and `requireAdmin` helpers.
- `lib/bookingRules.ts` — pure half-open interval and date validation rules.
- `lib/webhookAuth.ts` / `lib/webhookSignature.node.ts` — Web Crypto verification and Node HMAC signing.

## Authorization

Public callers can use only `tools.listAvailable`, which returns tool ID, name and category. All member-specific functions derive the current member from the verified Clerk identity. Admin functions independently call `requireAdmin`. Never accept a client-supplied owner ID, borrower ID, lender ID or role as an authorization source.

## Deployment

Run `npx convex dev` from the repository root to sync the schema and functions to the selected development deployment. Set `CLERK_JWT_ISSUER_DOMAIN` on that deployment. For n8n, set `LENDLOOP_WEBHOOK_SECRET` and `N8N_WEBHOOK_URL` as documented in the root README and `n8n/README.md`.
