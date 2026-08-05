import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import { authComponent } from "./auth"

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl()
  },
})

export const saveUploadedFile = mutation({
  args: {
    storageId: v.id("_storage"),
    name: v.string(),
    categoryId: v.optional(v.string()),
    categoryName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (user && user.emailVerified === false) {
      throw new Error("Email verification required to upload files")
    }

    return await ctx.db.insert("uploads", {
      storageId: args.storageId,
      name: args.name,
      userId,
      categoryId: args.categoryId,
      categoryName: args.categoryName,
    })
  },
})

export const updateResizedResult = mutation({
  args: {
    id: v.id("uploads"),
    resizedStorageId: v.id("_storage"),
    targetWidth: v.number(),
    targetHeight: v.number(),
    targetPpi: v.number(),
    fitStrategy: v.string(),
  },
  handler: async (ctx, args) => {
    const resizedUrl = await ctx.storage.getUrl(args.resizedStorageId)
    await ctx.db.patch(args.id, {
      resizedStorageId: args.resizedStorageId,
      resizedUrl: resizedUrl ?? undefined,
      targetWidth: args.targetWidth,
      targetHeight: args.targetHeight,
      targetPpi: args.targetPpi,
      fitStrategy: args.fitStrategy,
    })
  },
})

export const listUploadedFiles = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId || (user && user.emailVerified === false)) {
      return []
    }

    let docs = await ctx.db
      .query("uploads")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100)

    if (docs.length === 0 && identity?.tokenIdentifier && identity.tokenIdentifier !== userId) {
      docs = await ctx.db
        .query("uploads")
        .withIndex("by_userId", (q) => q.eq("userId", identity.tokenIdentifier))
        .order("desc")
        .take(100)
    }

    return await Promise.all(
      docs.map(async (doc) => {
        const url = await ctx.storage.getUrl(doc.storageId)
        const resizedUrl = doc.resizedStorageId
          ? await ctx.storage.getUrl(doc.resizedStorageId)
          : doc.resizedUrl ?? null

        return {
          _id: doc._id,
          storageId: doc.storageId,
          name: doc.name,
          url,
          resizedStorageId: doc.resizedStorageId,
          resizedUrl,
          targetWidth: doc.targetWidth,
          targetHeight: doc.targetHeight,
          targetPpi: doc.targetPpi,
          fitStrategy: doc.fitStrategy,
          categoryId: doc.categoryId,
          categoryName: doc.categoryName,
        }
      })
    )
  },
})

export const deleteUploadedFile = mutation({
  args: {
    id: v.id("uploads"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.id)
    if (doc?.resizedStorageId) {
      await ctx.storage.delete(doc.resizedStorageId).catch(() => {})
    }
    await ctx.storage.delete(args.storageId).catch(() => {})

    // Delete associated background jobs and their output storage files
    const jobs = await ctx.db
      .query("bgJobs")
      .filter((q) => q.eq(q.field("uploadId"), args.id))
      .collect()

    for (const job of jobs) {
      if (job.resultStorageId) {
        await ctx.storage.delete(job.resultStorageId).catch(() => {})
      }
      await ctx.db.delete(job._id)
    }

    await ctx.db.delete(args.id)
  },
})

export const getFileUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const getUrlQuery = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const deleteAllUserData = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return

    const uploads = await ctx.db
      .query("uploads")
      .withIndex("by_userId", (q) => q.eq("userId", identity.tokenIdentifier))
      .collect()

    for (const doc of uploads) {
      if (doc.resizedStorageId) {
        await ctx.storage.delete(doc.resizedStorageId).catch(() => {})
      }
      await ctx.storage.delete(doc.storageId).catch(() => {})
      await ctx.db.delete(doc._id)
    }

    const jobs = await ctx.db
      .query("bgJobs")
      .withIndex("by_userId", (q) => q.eq("userId", identity.tokenIdentifier))
      .collect()

    for (const job of jobs) {
      if (job.resultStorageId) {
        await ctx.storage.delete(job.resultStorageId).catch(() => {})
      }
      await ctx.db.delete(job._id)
    }
  },
})

