import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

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
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("uploads", {
      storageId: args.storageId,
      name: args.name,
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
    const docs = await ctx.db.query("uploads").order("desc").take(100)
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
    await ctx.storage.delete(args.storageId)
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
