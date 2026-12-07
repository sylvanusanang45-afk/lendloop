
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
    role: v.union(v.literal("user"), v.literal("admin")),
    isTrusted: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_role", ["role"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.union(
      v.literal("new"),
      v.literal("good"),
      v.literal("fair"),
      v.literal("poor")
    ),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    status: v.union(
      v.literal("available"),
      v.literal("unavailable"),
      v.literal("removed")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"])
    .index("by_status", ["status"])
    .index("by_category_and_status", ["category", "status"]),

  borrowRequests: defineTable({
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.number(),
    endDate: v.number(),
    message: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_tool", ["toolId"])
    .index("by_borrower_and_status", ["borrowerId", "status"])
    .index("by_lender_and_status", ["lenderId", "status"])
    .index("by_tool_and_status", ["toolId", "status"]),

  loans: defineTable({
    requestId: v.id("borrowRequests"),
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.number(),
    dueDate: v.number(),
    status: v.union(
      v.literal("active"),
      v.literal("returned")
    ),
    returnedAt: v.optional(v.number()),
    reminderCount: v.number(),
    lastReminderDate: v.optional(v.string()),
    lastReminderKey: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_request", ["requestId"])
    .index("by_tool", ["toolId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_status_and_due_date", ["status", "dueDate"])
    .index("by_borrower_and_status", ["borrowerId", "status"])
    .index("by_tool_and_status", ["toolId", "status"]),

  webhookEvents: defineTable({
    idempotencyKey: v.string(),
    eventType: v.string(),
    recipientEmail: v.string(),
    recipientName: v.string(),
    subject: v.string(),
    message: v.string(),
    metadata: v.optional(v.object({
      toolName: v.optional(v.string()),
      requestId: v.optional(v.string()),
      loanId: v.optional(v.string()),
      startDate: v.optional(v.number()),
      endDate: v.optional(v.number()),
    })),
    status: v.union(
      v.literal("queued"),
      v.literal("sent"),
      v.literal("failed"),
      v.literal("skipped")
    ),
    attempts: v.number(),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
    deliveredAt: v.optional(v.number()),
  }).index("by_idempotency_key", ["idempotencyKey"])
    .index("by_status", ["status"]),

  activityLogs: defineTable({
    actorId: v.id("users"),
    action: v.string(),
    targetType: v.union(
      v.literal("user"),
      v.literal("tool"),
      v.literal("borrowRequest"),
      v.literal("loan")
    ),
    targetId: v.string(),
    details: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_actor", ["actorId"])
    .index("by_target", ["targetType", "targetId"])
    .index("by_created_at", ["createdAt"]),
});
