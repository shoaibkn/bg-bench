import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import { authComponent } from "./auth"
import { APP_DEFAULT_CATEGORIES } from "../lib/categoryDefaults"

export const listCategories = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) {
      return APP_DEFAULT_CATEGORIES.map((c) => ({
        ...c,
        isCustom: false,
        isUserOverridden: false,
        appDefaultPrompt: c.prompt,
      }))
    }

    const userCategories = await ctx.db
      .query("productCategories")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect()

    const userCategoryMap = new Map(userCategories.map((c) => [c.slug, c]))

    // Blend preset default categories with user overrides
    const blendedPresets = APP_DEFAULT_CATEGORIES.map((preset) => {
      const userDoc = userCategoryMap.get(preset.slug)
      return {
        _id: userDoc?._id,
        slug: preset.slug,
        name: preset.name,
        description: preset.description,
        prompt: userDoc ? userDoc.prompt : preset.prompt,
        appDefaultPrompt: preset.prompt,
        isCustom: false,
        isUserOverridden: !!userDoc,
      }
    })

    // Include custom user categories created from scratch
    const customCategories = userCategories
      .filter((c) => c.isCustom)
      .map((c) => ({
        _id: c._id,
        slug: c.slug,
        name: c.name,
        description: c.description || "Custom user product category",
        prompt: c.prompt,
        appDefaultPrompt: c.prompt,
        isCustom: true,
        isUserOverridden: true,
      }))

    return [...blendedPresets, ...customCategories]
  },
})

export const saveCategoryPrompt = mutation({
  args: {
    slug: v.string(),
    prompt: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) throw new Error("Authentication required")

    const existing = await ctx.db
      .query("productCategories")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("slug"), args.slug))
      .first()

    const preset = APP_DEFAULT_CATEGORIES.find((p) => p.slug === args.slug)
    const name = existing?.name || preset?.name || args.slug
    const description = existing?.description || preset?.description || ""

    if (existing) {
      await ctx.db.patch(existing._id, {
        prompt: args.prompt.trim(),
      })
    } else {
      await ctx.db.insert("productCategories", {
        userId,
        slug: args.slug,
        name,
        description,
        prompt: args.prompt.trim(),
        isCustom: !preset,
      })
    }
  },
})

export const resetCategoryToAppDefault = mutation({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) throw new Error("Authentication required")

    const existing = await ctx.db
      .query("productCategories")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("slug"), args.slug))
      .first()

    if (existing) {
      // If it's a built-in preset override, delete the user override record to fall back to app default
      if (!existing.isCustom) {
        await ctx.db.delete(existing._id)
      } else {
        const preset = APP_DEFAULT_CATEGORIES.find((p) => p.slug === args.slug)
        if (preset) {
          await ctx.db.patch(existing._id, { prompt: preset.prompt })
        }
      }
    }
  },
})

export const addCustomCategory = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    prompt: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) throw new Error("Authentication required")

    const slug = args.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `custom-${Date.now()}`

    await ctx.db.insert("productCategories", {
      userId,
      slug,
      name: args.name.trim(),
      description: args.description?.trim() || "Custom product category",
      prompt: args.prompt.trim(),
      isCustom: true,
    })
  },
})

export const deleteCategory = mutation({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    const identity = await ctx.auth.getUserIdentity()
    const userId = user?._id || identity?.subject || identity?.tokenIdentifier

    if (!userId) throw new Error("Authentication required")

    const existing = await ctx.db
      .query("productCategories")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("slug"), args.slug))
      .first()

    if (existing) {
      await ctx.db.delete(existing._id)
    }
  },
})
