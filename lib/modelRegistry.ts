export type ModelTier = "cheapest" | "best_value_fal" | "best_value_photoroom"
export type ShadowMode = "generate" | "preserve" | "none"

export interface ModelInfo {
  id: string
  name: string
  tier: ModelTier
  provider: "replicate" | "fal" | "photoroom"
  costPerImage: number // in USD
  supportedShadowModes: ShadowMode[]
  description: string
}

export const MODEL_REGISTRY: Record<ModelTier, ModelInfo> = {
  cheapest: {
    id: "lucataco/remove-bg",
    name: "Replicate (lucataco/remove-bg)",
    tier: "cheapest",
    provider: "replicate",
    costPerImage: 0.0005,
    supportedShadowModes: ["generate", "none"],
    description: "Ultra-cheap computer vision extraction with Sharp synthetic drop shadow.",
  },
  best_value_fal: {
    id: "fal-bria-2.0",
    name: "Fal.ai (Bria 2.0 RMBG)",
    tier: "best_value_fal",
    provider: "fal",
    costPerImage: 0.018,
    supportedShadowModes: ["preserve", "generate", "none"],
    description: "Enterprise continuous alpha matte with original contact shadow preservation.",
  },
  best_value_photoroom: {
    id: "photoroom-segment",
    name: "Photoroom (Segment API)",
    tier: "best_value_photoroom",
    provider: "photoroom",
    costPerImage: 0.020,
    supportedShadowModes: ["preserve", "generate", "none"],
    description: "Commercial E-commerce product segmentation with studio floor shadow retention.",
  },
}

export function getModelInfo(tier: ModelTier): ModelInfo {
  return MODEL_REGISTRY[tier] || MODEL_REGISTRY.cheapest
}

export function estimateJobCost(tier: ModelTier): number {
  return getModelInfo(tier).costPerImage
}
