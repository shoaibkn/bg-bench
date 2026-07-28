import { ContactShadowOptions, ShadowPreset, SHADOW_PRESETS } from "./types"
import { extractAlphaAndContactPoints } from "./alpha"
import { smoothContactPoints } from "./polygon"
import { generateShadowGradient } from "./gradient"
import { applyProgressiveBlur } from "./blur"

/**
 * Generates a realistic ground contact shadow PNG layer from a transparent product image.
 *
 * @param transparentProductPng - Input Buffer containing transparent product PNG
 * @param options - Custom options or ShadowPreset name ("Marketplace" | "Studio" | "Premium" | "Luxury")
 * @returns Buffer containing transparent PNG of the generated ground contact shadow
 */
export async function generateContactShadow(
  transparentProductPng: Buffer,
  options?: ContactShadowOptions | ShadowPreset
): Promise<Buffer> {
  let finalOpts: Required<ContactShadowOptions>

  if (typeof options === "string" && SHADOW_PRESETS[options]) {
    finalOpts = SHADOW_PRESETS[options]
  } else if (typeof options === "object") {
    finalOpts = {
      ...SHADOW_PRESETS.Studio,
      ...options,
    }
  } else {
    finalOpts = SHADOW_PRESETS.Studio
  }

  // Step 1: Read Alpha Channel & Find Lowest Opaque Pixel (contact point) for every column
  const { width, height, contactPoints } = await extractAlphaAndContactPoints(
    transparentProductPng,
    finalOpts.alphaThreshold
  )

  // Step 2 & 3: Smooth contact points using moving average window (15px)
  const smoothedPoints = smoothContactPoints(contactPoints, width, 15)

  // Step 4 & 5 & 7 & 8: Generate shadow polygon & distance-based opacity gradient
  const { shadowPixels, cropBounds } = generateShadowGradient(smoothedPoints, width, height, finalOpts)

  // Step 6: Apply progressive variable Gaussian blur (tight at contact, soft at far edge)
  const shadowPngBuffer = await applyProgressiveBlur(
    shadowPixels,
    width,
    height,
    finalOpts.softness,
    cropBounds
  )

  return shadowPngBuffer
}
