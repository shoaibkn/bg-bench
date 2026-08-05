import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import { authComponent } from "./auth"

export const getUserApiKeys = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) {
      return {
        planMode: "saas" as const,
        falKey: "",
        replicateToken: "",
        photoroomKey: "",
        briaKey: "",
        openaiKey: "",
        geminiKey: "",
        bflKey: "",
      }
    }

    const doc = await ctx.db
      .query("userApiKeys")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first()

    return {
      planMode: (doc?.planMode || "saas") as "saas" | "byok",
      falKey: doc?.falKey || "",
      replicateToken: doc?.replicateToken || "",
      photoroomKey: doc?.photoroomKey || "",
      briaKey: doc?.briaKey || "",
      openaiKey: doc?.openaiKey || "",
      geminiKey: doc?.geminiKey || "",
      bflKey: doc?.bflKey || "",
    }
  },
})

export const saveUserApiKeys = mutation({
  args: {
    planMode: v.union(v.literal("saas"), v.literal("byok")),
    falKey: v.optional(v.string()),
    replicateToken: v.optional(v.string()),
    photoroomKey: v.optional(v.string()),
    briaKey: v.optional(v.string()),
    openaiKey: v.optional(v.string()),
    geminiKey: v.optional(v.string()),
    bflKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) {
      throw new Error("Authentication required to save API keys")
    }

    const existing = await ctx.db
      .query("userApiKeys")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first()

    const payload = {
      userId,
      planMode: args.planMode,
      falKey: args.falKey?.trim() || undefined,
      replicateToken: args.replicateToken?.trim() || undefined,
      photoroomKey: args.photoroomKey?.trim() || undefined,
      briaKey: args.briaKey?.trim() || undefined,
      openaiKey: args.openaiKey?.trim() || undefined,
      geminiKey: args.geminiKey?.trim() || undefined,
      bflKey: args.bflKey?.trim() || undefined,
    }

    if (existing) {
      await ctx.db.patch(existing._id, payload)
    } else {
      await ctx.db.insert("userApiKeys", payload)
    }
  },
})
