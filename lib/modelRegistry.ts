export type ModelTier = "fal" | "replicate" | "bria_direct" | "photoroom" | "gemini" | "openai" | "flux" | "grok"
export type ShadowMode = "preserve" | "generate" | "none"
export type ModelCategory = "cutout" | "studio"
export type ProcessingApproach = "deterministic" | "generative"

export function getApproachForTier(tier: ModelTier): ProcessingApproach {
  const model = MODEL_REGISTRY[tier]
  return model?.category === "cutout" ? "deterministic" : "generative"
}

export function getTiersForApproach(approach: ProcessingApproach): ModelTier[] {
  if (approach === "deterministic") {
    return ["bria_direct", "fal", "replicate"]
  }
  return ["grok", "photoroom", "gemini", "openai", "flux"]
}

export function getDefaultTierForApproach(approach: ProcessingApproach): ModelTier {
  return approach === "deterministic" ? "bria_direct" : "photoroom"
}

export type OpenAiModel = "gpt-image-1-mini" | "gpt-image-1.5" | "gpt-image-2"
export type OpenAiQuality = "low" | "medium" | "high"
export type OpenAiSize = "1024x1024" | "1792x1024" | "1024x1792" | "512x512"

export type FluxModel = "flux-kontext-dev" | "flux-pro-1.0-fill" | "flux-pro-1.1" | "flux-pro-1.1-ultra" | "flux-dev"
export type GrokResolution = "1k" | "2k"

import { DEFAULT_PACKSHOT_PROMPT } from "./appDefaultPrompts"
export { DEFAULT_PACKSHOT_PROMPT }

export interface ModelInfo {
  id: string
  name: string
  tier: ModelTier
  provider: ModelTier
  category: ModelCategory
  costPerImage: number // in USD
  supportedShadowModes: ShadowMode[]
  description: string
}

export const OPENAI_SUB_MODELS: Record<OpenAiModel, { name: string; cost: number }> = {
  "gpt-image-1-mini": { name: "OpenAI GPT Image 1 Mini", cost: 0.020 },
  "gpt-image-1.5": { name: "OpenAI GPT Image 1.5", cost: 0.040 },
  "gpt-image-2": { name: "OpenAI GPT Image 2", cost: 0.060 },
}

export const FLUX_SUB_MODELS: Record<FluxModel, { name: string; endpoint: string; cost: number; isFill?: boolean; isRecommended?: boolean; isFal?: boolean }> = {
  "flux-kontext-dev": { name: "⭐ Fal.ai FLUX Kontext Dev (Recommended)", endpoint: "fal-ai/flux-kontext/dev", cost: 0.025, isRecommended: true, isFal: true, isFill: true },
  "flux-pro-1.0-fill": { name: "Direct BFL FLUX Inpainting (Product Preservation)", endpoint: "flux-pro-1.0-fill", cost: 0.050, isFill: true },
  "flux-pro-1.1": { name: "Direct BFL FLUX 1.1 Pro", endpoint: "flux-pro-1.1", cost: 0.040 },
  "flux-pro-1.1-ultra": { name: "Direct BFL FLUX 1.1 Pro Ultra", endpoint: "flux-pro-1.1-ultra", cost: 0.060 },
  "flux-dev": { name: "Direct BFL FLUX Dev", endpoint: "flux-dev", cost: 0.025 },
}

export const MODEL_REGISTRY: Record<ModelTier, ModelInfo> = {
  fal: {
    id: "fal-ai/birefnet",
    name: "Fal.ai (BiRefNet)",
    tier: "fal",
    provider: "fal",
    category: "cutout",
    costPerImage: 0.005,
    supportedShadowModes: ["preserve", "generate", "none"],
    description: "Fast open-source product segmentation & cutout extraction.",
  },
  replicate: {
    id: "briaai/rmbg-1.4",
    name: "Replicate (RMBG)",
    tier: "replicate",
    provider: "replicate",
    category: "cutout",
    costPerImage: 0.018,
    supportedShadowModes: ["preserve", "generate", "none"],
    description: "Replicate background removal & product cutout extraction.",
  },
  bria_direct: {
    id: "bria-rmbg-2.0",
    name: "Direct Bria AI (RMBG 2.0)",
    tier: "bria_direct",
    provider: "bria_direct",
    category: "cutout",
    costPerImage: 0.018,
    supportedShadowModes: ["preserve", "generate", "none"],
    description: "Direct Bria AI commercial product background extraction & continuous shadow engine.",
  },
  photoroom: {
    id: "photoroom-segment",
    name: "Photoroom Studio API",
    tier: "photoroom",
    provider: "photoroom",
    category: "studio",
    costPerImage: 0.10,
    supportedShadowModes: ["generate", "none"],
    description: "Photoroom commercial e-commerce studio background replacement & AI relighting.",
  },
  gemini: {
    id: "gemini-2.5-flash-image",
    name: "Google Gemini 2.5 Studio AI",
    tier: "gemini",
    provider: "gemini",
    category: "studio",
    costPerImage: 0.06,
    supportedShadowModes: ["generate", "none"],
    description: "Google Gemini 2.5 Flash Image multimodal generative AI studio background replacement.",
  },
  openai: {
    id: "gpt-image-2",
    name: "OpenAI GPT Image Studio AI",
    tier: "openai",
    provider: "openai",
    category: "studio",
    costPerImage: 0.06,
    supportedShadowModes: ["generate", "none"],
    description: "OpenAI GPT Image generative AI studio background replacement & product relighting.",
  },
  flux: {
    id: "flux-pro-1.0-fill",
    name: "Direct Black Forest Labs FLUX AI",
    tier: "flux",
    provider: "flux",
    category: "studio",
    costPerImage: 0.05,
    supportedShadowModes: ["generate", "none"],
    description: "Official Direct Black Forest Labs FLUX Inpainting API (api.bfl.ai) product preservation & packshot relighting.",
  },
  grok: {
    id: "xai/grok-imagine-image/edit",
    name: "xAI Grok Imagine Image Edit",
    tier: "grok",
    provider: "grok",
    category: "studio",
    costPerImage: 0.022,
    supportedShadowModes: ["generate", "none"],
    description: "xAI Grok Imagine Image Edit via Fal.ai for AI studio background replacement.",
  },
}

export function getModelInfo(
  tier: ModelTier = "bria_direct",
  openAiModel: OpenAiModel = "gpt-image-2",
  fluxModel: FluxModel = "flux-kontext-dev"
): ModelInfo {
  const base = MODEL_REGISTRY[tier] || MODEL_REGISTRY.bria_direct
  if (tier === "openai") {
    const sub = OPENAI_SUB_MODELS[openAiModel] || OPENAI_SUB_MODELS["gpt-image-2"]
    return {
      ...base,
      id: openAiModel,
      name: sub.name,
      costPerImage: sub.cost,
    }
  }
  if (tier === "flux") {
    const sub = FLUX_SUB_MODELS[fluxModel] || FLUX_SUB_MODELS["flux-kontext-dev"]
    return {
      ...base,
      id: fluxModel,
      name: sub.name,
      costPerImage: sub.cost,
    }
  }
  return base
}

export function estimateJobCost(
  tier: ModelTier = "bria_direct",
  openAiModel: OpenAiModel = "gpt-image-2",
  fluxModel: FluxModel = "flux-kontext-dev"
): number {
  return getModelInfo(tier, openAiModel, fluxModel).costPerImage
}
