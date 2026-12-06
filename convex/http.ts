
import { httpRouter } from "convex/server";
import { env, httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();

function verifyRequest(request: Request): boolean {
  const secret = env.LENDLOOP_WEBHOOK_SECRET;

  if (!secret || secret.length < 32) return false;

  return request.headers.get("x-lendloop-secret") === secret;
}

http.route({
  path: "/n8n/overdue",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!verifyRequest(request)) {
      return new Response("Unauthorized", { status: 401 });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return new Response("Invalid JSON body", { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return new Response("Expected a JSON object", { status: 400 });
    }

    const overdue = await ctx.runQuery(
      internal.automation.getOverdueLoans,
      { now: Date.now() }
    );

    return Response.json({
      items: overdue,
      count: overdue.length,
    });
  }),
});

http.route({
  path: "/n8n/reminder",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!verifyRequest(request)) {
      return new Response("Unauthorized", { status: 401 });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return new Response("Invalid JSON body", { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return new Response("Expected a JSON object", { status: 400 });
    }

    const payload = body as Record<string, unknown>;

    if (
      typeof payload.loanId !== "string" ||
      typeof payload.idempotencyKey !== "string" ||
      typeof payload.sentAt !== "number"
    ) {
      return new Response(
        "Missing loanId, idempotencyKey or sentAt",
        { status: 400 }
      );
    }

    try {
      const result = await ctx.runMutation(
        internal.automation.recordReminder,
        {
          loanId: payload.loanId as Id<"loans">,
          idempotencyKey: payload.idempotencyKey,
          sentAt: payload.sentAt,
        }
      );

      return Response.json({ ok: true, result });
    } catch (error) {
      return Response.json(
        {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Writeback failed",
        },
        { status: 400 }
      );
    }
  }),
});

export default http;
