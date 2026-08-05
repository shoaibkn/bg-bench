import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  uploads: defineTable({
    storageId: v.id("_storage"),
    name: v.string(),
    resizedStorageId: v.optional(v.id("_storage")),
    resizedUrl: v.optional(v.string()),
    targetWidth: v.optional(v.number()),
    targetHeight: v.optional(v.number()),
    targetPpi: v.optional(v.number()),
    fitStrategy: v.optional(v.string()),
    userId: v.optional(v.string()),
    categoryId: v.optional(v.string()),
    categoryName: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
  bgJobs: defineTable({
    uploadId: v.id("uploads"),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("failed")
    ),
    tier: v.string(), // "cheapest" | "best_value_fal" | "best_value_photoroom"
    modelId: v.string(),
    shadowMode: v.string(), // "generate" | "preserve" | "none"
    backgroundColor: v.string(), // Hex string e.g. "#ffffff"
    targetWidth: v.number(),
    targetHeight: v.number(),
    targetPpi: v.number(),
    fitStrategy: v.string(),
    resultStorageId: v.optional(v.id("_storage")),
    resultUrl: v.optional(v.string()),
    costEstimate: v.optional(v.number()),
    executionTimeMs: v.optional(v.number()),
    error: v.optional(v.string()),
    userId: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
  }),
  userApiKeys: defineTable({
    userId: v.string(),
    planMode: v.union(v.literal("saas"), v.literal("byok")),
    falKey: v.optional(v.string()),
    replicateToken: v.optional(v.string()),
    photoroomKey: v.optional(v.string()),
    briaKey: v.optional(v.string()),
    openaiKey: v.optional(v.string()),
    geminiKey: v.optional(v.string()),
    bflKey: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
  productCategories: defineTable({
    userId: v.string(),
    slug: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    prompt: v.string(),
    isCustom: v.optional(v.boolean()),
  }).index("by_userId", ["userId"]),
})
