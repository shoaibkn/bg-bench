export type PipelineOption = "option_1_lowest_cost" | "option_2_best_value" | "option_3_highest_quality"
export type ShadowMode = "generate" | "preserve" | "ic_light" | "flux_studio" | "none"
export type FluxVariant = "flux_dev" | "flux_pro"
export type BackgroundStyle = "solid" | "studio_marble" | "studio_wood" | "studio_podium" | "studio_minimalist"

export interface PipelineInfo {
  id: PipelineOption
  name: string
  provider: "fal" | "replicate" | "hybrid"
  costPerImage: number // in USD
  defaultShadowMode: ShadowMode
  description: string
}

export const PIPELINE_REGISTRY: Record<PipelineOption, PipelineInfo> = {
  option_1_lowest_cost: {
    id: "option_1_lowest_cost",
    name: "Option 1 — Lowest Cost (~$0.005–$0.015)",
    provider: "hybrid",
    costPerImage: 0.010,
    defaultShadowMode: "generate",
    description: "BiRefNet (Refined) background removal + IC-Light or Sharp ground contact shadow.",
  },
  option_2_best_value: {
    id: "option_2_best_value",
    name: "Option 2 — Best Value (~$0.036)",
    provider: "fal",
    costPerImage: 0.036,
    defaultShadowMode: "preserve",
    description: "Commercial Bria RMBG 2.0 cutout + Bria continuous alpha shadow preservation.",
  },
  option_3_highest_quality: {
    id: "option_3_highest_quality",
    name: "Option 3 — Highest Quality (~$0.043–$0.058)",
    provider: "hybrid",
    costPerImage: 0.058, // Default with FLUX Pro
    defaultShadowMode: "flux_studio",
    description: "Bria/BiRefNet cutout + FLUX.1 studio relighting & professional packshot environment.",
  },
}

export function getPipelineInfo(option: PipelineOption, fluxVariant?: FluxVariant): PipelineInfo {
  const base = PIPELINE_REGISTRY[option] || PIPELINE_REGISTRY.option_1_lowest_cost
  if (option === "option_3_highest_quality" && fluxVariant === "flux_dev") {
    return {
      ...base,
      costPerImage: 0.043, // Bria Cutout ($0.018) + FLUX Dev ($0.025)
    }
  }
  return base
}

export function estimatePipelineCost(option: PipelineOption, fluxVariant?: FluxVariant): number {
  return getPipelineInfo(option, fluxVariant).costPerImage
}
