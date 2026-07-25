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
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
  }),
})
