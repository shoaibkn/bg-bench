export type ModelTier = "fal" | "replicate" | "bria_direct" | "photoroom" | "gemini" | "openai" | "flux" | "grok"
export type ShadowMode = "preserve" | "generate" | "none"
export type ModelCategory = "cutout" | "studio"

export type OpenAiModel = "gpt-image-1-mini" | "gpt-image-1.5" | "gpt-image-2"
export type OpenAiQuality = "low" | "medium" | "high"
export type OpenAiSize = "1024x1024" | "1792x1024" | "1024x1792" | "512x512"

export type FluxModel = "flux-pro-1.0-fill" | "flux-pro-1.1" | "flux-pro-1.1-ultra" | "flux-dev"
export type GrokResolution = "1k" | "2k"

export const DEFAULT_PACKSHOT_PROMPT =
  `You are performing a precise, surgical background-replacement edit on a product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the product as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible seams or texture in the background.
- Remove all original background elements completely (props, backdrop material, floor texture, reflections of the environment, other objects) — nothing from the original scene should remain visible.

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast ratio between lit and shadowed areas of the product.
- Do not relight, do not add rim light, fill light, or any lighting effect not present in the original.
- Do not change the product's overall brightness, white balance, or color temperature.

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the product's original contact shadow (where it meets the surface) and any soft ambient/drop shadow exactly as they appear — same shape, same softness/blur radius, same opacity, same direction.
- Do not invent a new shadow style (e.g., a generic soft radial "ecommerce" shadow) if that's not what the original had.
- Do not remove the shadow to create a "floating" look.
- Do not darken, lighten, sharpen, or blur the shadow beyond its original appearance.

=== PRODUCT — DO NOT MODIFY (STRICT) ===
The product itself must be pixel-faithful to the original in every respect:
- Shape, proportions, silhouette, and geometry: unchanged
- Color, hue, saturation, and tonal values: unchanged
- Material texture: unchanged — leather grain, fabric weave, knit pattern, mesh, suede nap, rubber sole texture, stitching detail, seams, all preserved at original fidelity
- Branding and markings: unchanged — logos, embossed marks, printed labels, woven tags, foil stamps, size/care labels must remain exactly as photographed, with no smoothing, redrawing, "cleanup," or reinterpretation
- Surface imperfections that are part of the actual product (natural leather grain variation, fabric texture irregularities) must NOT be smoothed or AI-enhanced away
- No repositioning, rotating, resizing, warping, or re-cropping the product within the frame
- No changes to reflections or specular highlights on the product surface itself (e.g., on patent leather, metal hardware, glossy coatings) beyond what's needed to match if the surrounding light source changes — but since lighting is preserved, these should also remain as-is

=== EDGES ===
- Keep all edges — including fine details like laces, straps, buckles, perforations, fringe, mesh ventilation holes, zipper teeth — crisp and matched to the original cutout.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background.
- No edge "cleanup" that removes fine stray details (loose threads, lace tips) that were genuinely part of the product photo.

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image.
- Same product position and scale within the frame.
- Background: pure #FFFFFF only.
- Everything else about the product: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional retoucher would do with a pen-tool background knockout in Photoshop — not a re-render. If you are uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it.`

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

export const FLUX_SUB_MODELS: Record<FluxModel, { name: string; endpoint: string; cost: number; isFill?: boolean }> = {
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
  fluxModel: FluxModel = "flux-pro-1.0-fill"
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
    const sub = FLUX_SUB_MODELS[fluxModel] || FLUX_SUB_MODELS["flux-pro-1.0-fill"]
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
  fluxModel: FluxModel = "flux-pro-1.0-fill"
): number {
  return getModelInfo(tier, openAiModel, fluxModel).costPerImage
}
