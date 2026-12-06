import { QueryCtx, MutationCtx } from "../_generated/server";

type AuthContext = QueryCtx | MutationCtx;

export async function getCurrentUser(ctx: AuthContext) {
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    return null;
  }

  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) =>
      q.eq("clerkId", identity.subject)
    )
    .unique();
}

export async function requireUser(ctx: AuthContext) {
  const user = await getCurrentUser(ctx);

  if (!user) {
    throw new Error("Unauthorized: User profile not found.");
  }

  return user;
}

export async function requireAdmin(ctx: AuthContext) {
  const user = await requireUser(ctx);

  if (user.role !== "admin") {
    throw new Error("Forbidden: Administrator access required.");
  }

  return user;
}