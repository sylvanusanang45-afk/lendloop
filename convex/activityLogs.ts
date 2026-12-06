import { query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";

export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const logs = await ctx.db
      .query("activityLogs")
      .withIndex("by_created_at")
      .order("desc")
      .take(100);

    return await Promise.all(
      logs.map(async (log) => {
        const actor = await ctx.db.get(log.actorId);
        return {
          ...log,
          actorName: actor?.name ?? "Former member",
        };
      })
    );
  },
});
