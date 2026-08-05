import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import { Doc } from "./_generated/dataModel"
import { authComponent } from "./auth"

export const createJob = mutation({
  args: {
    uploadId: v.id("uploads"),
    tier: v.string(),
    modelId: v.string(),
    shadowMode: v.string(),
    backgroundColor: v.string(),
    targetWidth: v.number(),
    targetHeight: v.number(),
    targetPpi: v.number(),
    fitStrategy: v.string(),
    costEstimate: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (user && user.emailVerified === false) {
      throw new Error("Email verification required to process jobs")
    }

    // Discard and delete any older generated images/jobs for this uploadId
    const existingJobs = await ctx.db
      .query("bgJobs")
      .filter((q) => q.eq(q.field("uploadId"), args.uploadId))
      .collect()

    for (const job of existingJobs) {
      if (job.resultStorageId) {
        await ctx.storage.delete(job.resultStorageId).catch(() => {})
      }
      await ctx.db.delete(job._id)
    }

    return await ctx.db.insert("bgJobs", {
      uploadId: args.uploadId,
      status: "pending",
      tier: args.tier,
      modelId: args.modelId,
      shadowMode: args.shadowMode,
      backgroundColor: args.backgroundColor,
      targetWidth: args.targetWidth,
      targetHeight: args.targetHeight,
      targetPpi: args.targetPpi,
      fitStrategy: args.fitStrategy,
      costEstimate: args.costEstimate,
      userId,
    })
  },
})

export const listJobs = query({
  args: { uploadId: v.optional(v.id("uploads")) },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier
    let jobs: Doc<"bgJobs">[] = []

    if (user && user.emailVerified === false) {
      return []
    }

    if (args.uploadId) {
      jobs = await ctx.db
        .query("bgJobs")
        .filter((q) => q.eq(q.field("uploadId"), args.uploadId))
        .order("desc")
        .take(50)
    } else if (userId) {
      jobs = await ctx.db
        .query("bgJobs")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .order("desc")
        .take(100)

      if (jobs.length === 0 && identity?.tokenIdentifier && identity.tokenIdentifier !== userId) {
        jobs = await ctx.db
          .query("bgJobs")
          .withIndex("by_userId", (q) => q.eq("userId", identity.tokenIdentifier))
          .order("desc")
          .take(100)
      }
    } else {
      jobs = []
    }

    return await Promise.all(
      jobs.map(async (job) => {
        const resultUrl = job.resultStorageId
          ? await ctx.storage.getUrl(job.resultStorageId)
          : job.resultUrl ?? null

        return {
          ...job,
          resultUrl,
        }
      })
    )
  },
})

export const updateJobStatus = mutation({
  args: {
    jobId: v.id("bgJobs"),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("failed")
    ),
    resultStorageId: v.optional(v.id("_storage")),
    executionTimeMs: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let resultUrl: string | undefined = undefined
    if (args.resultStorageId) {
      const url = await ctx.storage.getUrl(args.resultStorageId)
      if (url) resultUrl = url
    }

    await ctx.db.patch(args.jobId, {
      status: args.status,
      resultStorageId: args.resultStorageId,
      resultUrl: resultUrl,
      executionTimeMs: args.executionTimeMs,
      error: args.error,
    })
  },
})

export const deleteJob = mutation({
  args: { jobId: v.id("bgJobs") },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId)
    if (job?.resultStorageId) {
      await ctx.storage.delete(job.resultStorageId).catch(() => {})
    }
    await ctx.db.delete(args.jobId)
  },
})
