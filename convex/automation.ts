import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

export const getEvent = internalQuery({
  args: { eventId: v.id("webhookEvents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.eventId);
  },
});

export const markEventSent = internalMutation({
  args: { eventId: v.id("webhookEvents") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (!event || event.status === "sent" || event.status === "skipped" || event.status === "failed") return null;

    await ctx.db.patch(event._id, {
      status: "sent",
      deliveredAt: Date.now(),
      lastError: undefined,
    });
    return event._id;
  },
});

export const markEventSkipped = internalMutation({
  args: { eventId: v.id("webhookEvents"), reason: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (!event || event.status === "sent" || event.status === "skipped" || event.status === "failed") return null;
    await ctx.db.patch(event._id, {
      status: "skipped",
      lastError: args.reason.slice(0, 500),
    });
    return event._id;
  },
});

export const markEventFailed = internalMutation({
  args: {
    eventId: v.id("webhookEvents"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId);
    if (!event || event.status === "sent" || event.status === "skipped" || event.status === "failed") return null;

    const attempts = event.attempts + 1;
    const retryDelays = [30_000, 120_000, 600_000, 1_800_000];
    const delay = retryDelays[attempts - 1];

    await ctx.db.patch(event._id, {
      attempts,
      status: attempts >= 5 ? "failed" : "queued",
      lastError: args.error.slice(0, 500),
    });

    if (delay !== undefined) {
      await ctx.scheduler.runAfter(
        delay,
        internal.automationActions.deliverEvent,
        { eventId: event._id }
      );
    }

    return event._id;
  },
});

export const getOverdueLoans = internalQuery({
  args: { now: v.number() },
  handler: async (ctx, args) => {
    const now = args.now;
    const today = new Date(now).toISOString().slice(0, 10);

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_and_due_date", (q) =>
        q.eq("status", "active").lte("dueDate", now)
      )
      .collect();

    const reminders = await Promise.all(
      loans
        .filter((loan) => loan.lastReminderDate !== today)
        .map(async (loan) => {
          const [borrower, tool] = await Promise.all([
            ctx.db.get(loan.borrowerId),
            ctx.db.get(loan.toolId),
          ]);

          if (!borrower || !tool) return null;

          return {
            loanId: loan._id,
            idempotencyKey: `${loan._id}:${today}`,
            borrowerEmail: borrower.email,
            borrowerName: borrower.name,
            toolName: tool.name,
            dueDate: loan.dueDate,
            reminderCount: loan.reminderCount,
          };
        })
    );

    return reminders.filter((item) => item !== null);
  },
});

export const recordReminder = internalMutation({
  args: {
    loanId: v.id("loans"),
    idempotencyKey: v.string(),
    sentAt: v.number(),
  },
  handler: async (ctx, args) => {
    if (!Number.isSafeInteger(args.sentAt)) {
      throw new Error("Reminder timestamp must be a valid integer.");
    }
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Loan not found.");
    if (loan.status !== "active") return { recorded: false, reason: "not_active" };
    if (loan.lastReminderKey === args.idempotencyKey) {
      return { recorded: false, reason: "already_recorded" };
    }
    if (loan.dueDate > args.sentAt) {
      throw new Error("Cannot record an overdue reminder before the due date.");
    }

    const reminderDate = new Date(args.sentAt).toISOString().slice(0, 10);
    const expectedKey = `${loan._id}:${reminderDate}`;
    if (args.idempotencyKey !== expectedKey) {
      throw new Error("Reminder idempotency key does not match the loan and reminder date.");
    }
    await ctx.db.patch(loan._id, {
      reminderCount: loan.reminderCount + 1,
      lastReminderDate: reminderDate,
      lastReminderKey: args.idempotencyKey,
      updatedAt: args.sentAt,
    });

    return { recorded: true };
  },
});
