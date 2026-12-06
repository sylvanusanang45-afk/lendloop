
"use node";

import { createWebhookSignature } from "./lib/webhookSignature.node";
import { env, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

export const deliverEvent = internalAction({
  args: { eventId: v.id("webhookEvents") },
  handler: async (ctx, args) => {
    const event = await ctx.runQuery(internal.automation.getEvent, {
      eventId: args.eventId,
    });

    if (
      !event ||
      event.status === "sent" ||
      event.status === "skipped" ||
      event.status === "failed"
    ) {
      return null;
    }

    const webhookUrl = env.N8N_WEBHOOK_URL;
    const secret = env.LENDLOOP_WEBHOOK_SECRET;

    if (!webhookUrl || !secret || secret.length < 32) {
      await ctx.runMutation(internal.automation.markEventSkipped, {
        eventId: args.eventId,
        reason:
          "N8N_WEBHOOK_URL is missing or LENDLOOP_WEBHOOK_SECRET is shorter than 32 characters.",
      });
      return null;
    }

    const payload = {
      eventId: event._id,
      idempotencyKey: event.idempotencyKey,
      eventType: event.eventType,
      recipientEmail: event.recipientEmail,
      recipientName: event.recipientName,
      subject: event.subject,
      message: event.message,
      metadata: event.metadata ?? {},
      createdAt: event.createdAt,
    };

    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000).toString();

    const signature = createWebhookSignature(
      secret,
      timestamp,
      "POST",
      "/webhook/lendloop-events",
      body
    );

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-lendloop-secret": secret,
          "x-lendloop-timestamp": timestamp,
          "x-lendloop-signature": signature,
          "idempotency-key": event.idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new Error(`n8n returned HTTP ${response.status}`);
      }

      await ctx.runMutation(internal.automation.markEventSent, {
        eventId: args.eventId,
      });

      return { delivered: true };
    } catch (error) {
      await ctx.runMutation(internal.automation.markEventFailed, {
        eventId: args.eventId,
        error:
          error instanceof Error
            ? error.message
            : "Unknown delivery error",
      });

      return { delivered: false };
    }
  },
});
