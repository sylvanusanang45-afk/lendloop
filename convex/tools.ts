
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";

const toolCondition = v.union(
  v.literal("new"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("poor")
);

const toolCategories = [
  "Power Tools",
  "Hand Tools",
  "Garden Tools",
  "Cleaning Equipment",
  "Kitchen Equipment",
  "Electronics",
  "Other",
] as const;

const toolCategory = v.union(
  ...toolCategories.map((category) => v.literal(category))
);

const validateToolInput = (input: {
  name: string;
  description: string;
}) => {
  if (input.name.trim().length < 2 || input.name.trim().length > 80) {
    throw new Error("Tool name must be between 2 and 80 characters.");
  }

  if (
    input.description.trim().length < 10 ||
    input.description.trim().length > 1000
  ) {
    throw new Error("Description must be between 10 and 1000 characters.");
  }
};

// Public catalogue: deliberately excludes owner IDs and private user details.
export const listAvailable = query({
  args: {
    category: v.optional(toolCategory),
  },
  handler: async (ctx, args) => {
    const tools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category_and_status", (q) =>
            q.eq("category", args.category!).eq("status", "available")
          )
          .take(100)
      : await ctx.db
          .query("tools")
          .withIndex("by_status", (q) => q.eq("status", "available"))
          .take(100);

    return Promise.all(tools.map(async (tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      imageUrl: tool.imageStorageId ? await ctx.storage.getUrl(tool.imageStorageId) : null,
    })));
  },
});

// Signed-in users can view their own listings.
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(100);
    return Promise.all(tools.map(async (tool) => ({
      ...tool,
      imageUrl: tool.imageStorageId ? await ctx.storage.getUrl(tool.imageStorageId) : null,
    })));
  },
});

// Fetch one of the signed-in member's own listings for editing.
export const getMineById = query({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.ownerId !== user._id || tool.status === "removed") {
      return null;
    }
    return { ...tool, imageUrl: tool.imageStorageId ? await ctx.storage.getUrl(tool.imageStorageId) : null };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Create a listing.
export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategory,
    condition: toolCondition,
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    validateToolInput(args);

    const now = Date.now();

    const toolId = await ctx.db.insert("tools", {
      ownerId: user._id,
      name: args.name.trim(),
      category: args.category,
      condition: args.condition,
      description: args.description.trim(),
      ...(args.imageStorageId ? { imageStorageId: args.imageStorageId } : {}),
      status: "available",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: user._id,
      action: "tool.created",
      targetType: "tool",
      targetId: toolId,
      details: `Listed ${args.name.trim()}`,
      createdAt: now,
    });

    return toolId;
  },
});

// Owners can update their own listings.
export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategory,
    condition: toolCondition,
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const tool = await ctx.db.get(args.toolId);

    if (!tool || tool.status === "removed") {
      throw new Error("Tool listing not found.");
    }

    if (tool.ownerId !== user._id) {
      throw new Error("You cannot edit another member's listing.");
    }

    validateToolInput(args);

    const now = Date.now();
    await ctx.db.patch(tool._id, {
      name: args.name.trim(),
      category: args.category,
      condition: args.condition,
      description: args.description.trim(),
      ...(args.imageStorageId ? { imageStorageId: args.imageStorageId } : {}),
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: user._id,
      action: "tool.updated",
      targetType: "tool",
      targetId: tool._id,
      details: `Updated listing: ${args.name.trim()}`,
      createdAt: now,
    });

    return tool._id;
  },
});

// Owners can remove their own listings; admins can remove any.
export const remove = mutation({
  args: {
    toolId: v.id("tools"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);

    if (!tool || tool.status === "removed") {
      throw new Error("Tool listing not found.");
    }

    if (tool.ownerId !== user._id && user.role !== "admin") {
      throw new Error("You cannot remove another member's listing.");
    }

    // Preserve records for audit history instead of hard deleting.
    await ctx.db.patch(tool._id, {
      status: "removed",
      updatedAt: Date.now(),
    });

    await ctx.db.insert("activityLogs", {
      actorId: user._id,
      action: "tool.removed",
      targetType: "tool",
      targetId: tool._id,
      details: `Removed listing: ${tool.name}`,
      createdAt: Date.now(),
    });

    return tool._id;
  },
});

// Admin-only access to all listings, including removed ones.
export const listAllForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    return await ctx.db.query("tools").collect();
  },
});
