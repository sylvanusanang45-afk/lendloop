import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { internal } from "./_generated/api";

import { overlaps, validateDateRange } from "./lib/bookingRules";

type NotificationInput = {
  idempotencyKey: string;
  eventType: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  message: string;
  metadata?: {
    toolName?: string;
    requestId?: string;
    loanId?: string;
    startDate?: number;
    endDate?: number;
  };
};

async function queueNotification(ctx: MutationCtx, input: NotificationInput) {
  const existing = await ctx.db
    .query("webhookEvents")
    .withIndex("by_idempotency_key", (q) =>
      q.eq("idempotencyKey", input.idempotencyKey)
    )
    .unique();

  if (existing) return existing._id;

  const eventId = await ctx.db.insert("webhookEvents", {
    ...input,
    status: "queued",
    attempts: 0,
    createdAt: Date.now(),
  });

  await ctx.scheduler.runAfter(
    0,
    internal.automationActions.deliverEvent,
    { eventId }
  );

  return eventId;
}


// Create a borrowing request.
export const createRequest = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.number(),
    endDate: v.number(),
    message: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);

    if (!tool || tool.status === "removed") {
      throw new Error("This tool listing is no longer available.");
    }

    if (tool.status !== "available") {
      throw new Error("This tool is currently unavailable.");
    }

    if (tool.ownerId === borrower._id) {
      throw new Error("You cannot request to borrow your own tool.");
    }

    validateDateRange(args.startDate, args.endDate);

    const message = args.message?.trim();

    if (message && message.length > 500) {
      throw new Error("Your message cannot exceed 500 characters.");
    }

    // Check existing loans for conflicting dates.
    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", tool._id).eq("status", "active")
      )
      .collect();

    const conflictingLoan = existingLoans.some(
      (loan) =>
        loan.status === "active" &&
        overlaps(
          args.startDate,
          args.endDate,
          loan.startDate,
          loan.dueDate
        )
    );

    if (conflictingLoan) {
      throw new Error(
        "This tool already has a booking during those dates."
      );
    }

    // Prevent the same borrower from submitting duplicate
    // overlapping pending requests for this tool.
    const existingRequests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", tool._id).eq("status", "pending")
      )
      .collect();

    const duplicateRequest = existingRequests.some(
      (request) =>
        request.borrowerId === borrower._id &&
        request.status === "pending" &&
        overlaps(
          args.startDate,
          args.endDate,
          request.startDate,
          request.endDate
        )
    );

    if (duplicateRequest) {
      throw new Error(
        "You already have a pending request for overlapping dates."
      );
    }

    const now = Date.now();

    const requestId = await ctx.db.insert("borrowRequests", {
      toolId: tool._id,
      borrowerId: borrower._id,
      lenderId: tool.ownerId,
      startDate: args.startDate,
      endDate: args.endDate,
      ...(message ? { message } : {}),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: borrower._id,
      action: "borrow_request.created",
      targetType: "borrowRequest",
      targetId: requestId,
      details: `Requested to borrow ${tool.name}`,
      createdAt: now,
    });

    const lender = await ctx.db.get(tool.ownerId);
    if (lender) {
      await queueNotification(ctx, {
        idempotencyKey: `request:${requestId}:created`,
        eventType: "borrow_request.created",
        recipientEmail: lender.email,
        recipientName: lender.name,
        subject: `New borrowing request for ${tool.name}`,
        message: `${borrower.name} has requested to borrow your ${tool.name}. Sign in to review the dates and respond.`,
        metadata: {
          toolName: tool.name,
          requestId,
          startDate: args.startDate,
          endDate: args.endDate,
        },
      });
    }

    return requestId;
  },
});

// Requests made by the signed-in borrower.
export const listMyRequests = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) =>
        q.eq("borrowerId", user._id)
      )
      .collect();

    return await Promise.all(
      requests.map(async (request) => {
        const [tool, lender] = await Promise.all([
          ctx.db.get(request.toolId),
          ctx.db.get(request.lenderId),
        ]);

        return {
          ...request,
          toolName: tool?.name ?? "Unavailable tool",
          toolCategory: tool?.category ?? null,
          lenderName: lender?.name ?? "Unknown member",
          lenderTrusted: lender?.isTrusted ?? false,
        };
      })
    );
  },
});

// Requests received by the signed-in lender.
export const listIncomingRequests = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_lender", (q) =>
        q.eq("lenderId", user._id)
      )
      .collect();

    return await Promise.all(
      requests.map(async (request) => {
        const [tool, borrower] = await Promise.all([
          ctx.db.get(request.toolId),
          ctx.db.get(request.borrowerId),
        ]);

        return {
          ...request,
          toolName: tool?.name ?? "Unavailable tool",
          toolCategory: tool?.category ?? null,
          borrowerName: borrower?.name ?? "Unknown member",
          borrowerTrusted: borrower?.isTrusted ?? false,
        };
      })
    );
  },
});

// Approve a pending request and create its loan atomically.
export const approveRequest = mutation({
  args: {
    requestId: v.id("borrowRequests"),
  },

  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);

    if (!request) {
      throw new Error("Borrowing request not found.");
    }

    if (request.lenderId !== lender._id) {
      throw new Error("You cannot approve someone else's request.");
    }

    if (request.status !== "pending") {
      throw new Error("This request has already been processed.");
    }

    if (request.startDate < Date.now()) {
      throw new Error("This request has expired. Ask the borrower to submit new dates.");
    }

    const tool = await ctx.db.get(request.toolId);

    if (!tool || tool.status === "removed") {
      throw new Error("This tool listing is no longer available.");
    }

    if (tool.ownerId !== lender._id) {
      throw new Error("You are no longer the owner of this tool.");
    }

    if (tool.status !== "available") {
      throw new Error("This tool is currently unavailable.");
    }

    // Recheck availability at approval time.
    // This prevents two overlapping requests from both being approved.
    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", tool._id).eq("status", "active")
      )
      .collect();

    const conflictingLoan = existingLoans.some(
      (loan) =>
        loan.status === "active" &&
        loan.requestId !== request._id &&
        overlaps(
          request.startDate,
          request.endDate,
          loan.startDate,
          loan.dueDate
        )
    );

    if (conflictingLoan) {
      throw new Error(
        "Another booking already conflicts with these dates."
      );
    }

    const now = Date.now();

    const loanId = await ctx.db.insert("loans", {
      requestId: request._id,
      toolId: tool._id,
      borrowerId: request.borrowerId,
      lenderId: request.lenderId,
      startDate: request.startDate,
      dueDate: request.endDate,
      status: "active",
      reminderCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(request._id, {
      status: "approved",
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: lender._id,
      action: "borrow_request.approved",
      targetType: "borrowRequest",
      targetId: request._id,
      details: `Approved borrowing request for ${tool.name}`,
      createdAt: now,
    });

    const borrower = await ctx.db.get(request.borrowerId);
    if (borrower) {
      await queueNotification(ctx, {
        idempotencyKey: `request:${request._id}:approved`,
        eventType: "borrow_request.approved",
        recipientEmail: borrower.email,
        recipientName: borrower.name,
        subject: `Your request for ${tool.name} was approved`,
        message: `Good news, ${borrower.name}. Your request to borrow ${tool.name} has been approved.`,
        metadata: {
          toolName: tool.name,
          requestId: request._id,
          loanId,
          startDate: request.startDate,
          endDate: request.endDate,
        },
      });
    }

    return loanId;
  },
});

// Decline a pending request.
export const declineRequest = mutation({
  args: {
    requestId: v.id("borrowRequests"),
  },

  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);

    if (!request) {
      throw new Error("Borrowing request not found.");
    }

    if (request.lenderId !== lender._id) {
      throw new Error("You cannot decline someone else's request.");
    }

    if (request.status !== "pending") {
      throw new Error("This request has already been processed.");
    }

    const now = Date.now();

    await ctx.db.patch(request._id, {
      status: "declined",
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: lender._id,
      action: "borrow_request.declined",
      targetType: "borrowRequest",
      targetId: request._id,
      details: "Declined a borrowing request.",
      createdAt: now,
    });

    const borrower = await ctx.db.get(request.borrowerId);
    const tool = await ctx.db.get(request.toolId);
    if (borrower) {
      await queueNotification(ctx, {
        idempotencyKey: `request:${request._id}:declined`,
        eventType: "borrow_request.declined",
        recipientEmail: borrower.email,
        recipientName: borrower.name,
        subject: `An update about your ${tool?.name ?? "tool"} request`,
        message: `Your request to borrow ${tool?.name ?? "this tool"} was declined. You can explore other available listings.`,
        metadata: {
          ...(tool ? { toolName: tool.name } : {}),
          requestId: request._id,
        },
      });
    }

    return request._id;
  },
});

// Loans involving the signed-in user.
export const listMyLoans = query({
  args: {},

  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const [borrowed, lent] = await Promise.all([
      ctx.db
        .query("loans")
        .withIndex("by_borrower", (q) =>
          q.eq("borrowerId", user._id)
        )
        .take(500),

      ctx.db
        .query("loans")
        .withIndex("by_lender", (q) =>
          q.eq("lenderId", user._id)
        )
        .take(500),
    ]);

    const uniqueLoans = [
      ...new Map(
        [...borrowed, ...lent].map((loan) => [loan._id, loan])
      ).values(),
    ];

    return await Promise.all(
      uniqueLoans.map(async (loan) => {
        const [tool, borrower, lender] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
          ctx.db.get(loan.lenderId),
        ]);

        return {
          ...loan,
          toolName: tool?.name ?? "Unavailable tool",
          borrowerName: borrower?.name ?? "Unknown member",
          lenderName: lender?.name ?? "Unknown member",
        };
      })
    );
  },
});

// Either party involved in a loan, or an admin, can mark it returned.
export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },

  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);

    if (!loan) {
      throw new Error("Loan not found.");
    }

    const isInvolved =
      loan.borrowerId === user._id ||
      loan.lenderId === user._id;

    if (!isInvolved && user.role !== "admin") {
      throw new Error("You cannot update a loan you are not involved in.");
    }

    if (loan.status !== "active") {
      throw new Error("This loan has already been returned.");
    }

    const now = Date.now();

    await ctx.db.patch(loan._id, {
      status: "returned",
      returnedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: user._id,
      action: "loan.returned",
      targetType: "loan",
      targetId: loan._id,
      details: "Marked a borrowed tool as returned.",
      createdAt: now,
    });

    const recipientIds =
      user._id === loan.borrowerId
        ? [loan.lenderId]
        : user._id === loan.lenderId
          ? [loan.borrowerId]
          : [loan.borrowerId, loan.lenderId];
    const [recipients, tool] = await Promise.all([
      Promise.all(recipientIds.map((recipientId) => ctx.db.get(recipientId))),
      ctx.db.get(loan.toolId),
    ]);
    for (const recipient of recipients) {
      if (!recipient) continue;
      await queueNotification(ctx, {
        idempotencyKey: `loan:${loan._id}:returned:${recipient._id}`,
        eventType: "loan.returned",
        recipientEmail: recipient.email,
        recipientName: recipient.name,
        subject: `${tool?.name ?? "A borrowed tool"} has been marked returned`,
        message: `${user.name} marked ${tool?.name ?? "the borrowed tool"} as returned.`,
        metadata: {
          ...(tool ? { toolName: tool.name } : {}),
          loanId: loan._id,
        },
      });
    }

    return loan._id;
  },
});

// Admin-only view of all loans.
export const listAllLoansForAdmin = query({
  args: {},

  handler: async (ctx) => {
    await requireAdmin(ctx);

    const loans = await ctx.db.query("loans").collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const [tool, borrower, lender] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
          ctx.db.get(loan.lenderId),
        ]);

        return {
          ...loan,
          toolName: tool?.name ?? "Unavailable tool",
          borrowerName: borrower?.name ?? "Unknown member",
          lenderName: lender?.name ?? "Unknown member",
        };
      })
    );
  },
});