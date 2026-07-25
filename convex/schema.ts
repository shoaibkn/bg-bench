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
  }),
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
  }),
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
  }),
})
