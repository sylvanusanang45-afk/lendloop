
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";

// Get the currently authenticated user's profile.
export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) =>
        q.eq("clerkId", identity.subject)
      )
      .unique();
  },
});

// Create a profile on first sign-in or synchronize existing details.
export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("You must be signed in to create a profile.");
    }

    if (!identity.email) {
      throw new Error("Your Clerk account must have an email address.");
    }

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) =>
        q.eq("clerkId", identity.subject)
      )
      .unique();

    const now = Date.now();

    const profile = {
      name: identity.name || "LendLoop member",
      email: identity.email,
      imageUrl: identity.pictureUrl,
      updatedAt: now,
    };

    if (existingUser) {
      await ctx.db.patch(existingUser._id, profile);
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      ...profile,
      role: "user",
      isTrusted: false,
      createdAt: now,
    });
  },
});

// Admin-only member directory.
// Returns only fields needed for member management.
export const listAllForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const users = await ctx.db.query("users").take(500);

    return users.map((user) => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isTrusted: user.isTrusted,
      createdAt: user.createdAt,
    }));
  },
});

// Admin-only trusted-member management.
export const setTrusted = mutation({
  args: {
    userId: v.id("users"),
    isTrusted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);

    const targetUser = await ctx.db.get(args.userId);

    if (!targetUser) {
      throw new Error("Member not found.");
    }

    if (targetUser.isTrusted === args.isTrusted) {
      return targetUser._id;
    }

    const now = Date.now();

    await ctx.db.patch(targetUser._id, {
      isTrusted: args.isTrusted,
      updatedAt: now,
    });

    await ctx.db.insert("activityLogs", {
      actorId: admin._id,
      action: args.isTrusted
        ? "user.trusted"
        : "user.trust_revoked",
      targetType: "user",
      targetId: targetUser._id,
      details: args.isTrusted
        ? `Marked ${targetUser.name} as a trusted member.`
        : `Revoked trusted status for ${targetUser.name}.`,
      createdAt: now,
    });

    return targetUser._id;
  },
});
