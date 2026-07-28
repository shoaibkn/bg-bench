import { ContactShadowOptions } from "./types"
import { getOutsoleBounds } from "./polygon"

export interface GradientOutput {
  shadowPixels: Buffer
  cropBounds: { minY: number; maxY: number }
}

/**
 * Generates an RGBA shadow buffer with neutral black RGB (0,0,0) and distance-based opacity falloff.
 */
export function generateShadowGradient(
  smoothedPoints: Float32Array,
  width: number,
  height: number,
  options: Required<ContactShadowOptions>
): GradientOutput {
  const { opacity, length, spread, offsetX, offsetY } = options
  const { centerX } = getOutsoleBounds(smoothedPoints)
  const shadowPixels = Buffer.alloc(width * height * 4)

  let minY = height
  let maxY = 0

  for (let x = 0; x < width; x++) {
    const contactY = smoothedPoints[x]
    if (contactY === -1) continue

    const startY = Math.round(contactY + offsetY)
    const endY = Math.min(height - 1, Math.round(startY + length))

    if (startY < minY) minY = startY
    if (endY > maxY) maxY = endY

    for (let y = startY; y <= endY; y++) {
      const distanceFraction = (y - startY) / length
      if (distanceFraction < 0 || distanceFraction > 1) continue

      const falloff = Math.pow(1 - distanceFraction, 1.6)
      const targetAlpha = Math.round(opacity * 255 * falloff)

      if (targetAlpha <= 0) continue

      const expansionFactor = 1 + (spread - 1) * distanceFraction
      const offsetFromCenter = (x - centerX) * expansionFactor
      const projectedX = Math.round(centerX + offsetFromCenter + offsetX)

      if (projectedX >= 0 && projectedX < width && y >= 0 && y < height) {
        const pixelIndex = (y * width + projectedX) * 4

        shadowPixels[pixelIndex] = 0
        shadowPixels[pixelIndex + 1] = 0
        shadowPixels[pixelIndex + 2] = 0
        shadowPixels[pixelIndex + 3] = Math.max(shadowPixels[pixelIndex + 3], targetAlpha)
      }
    }
  }

  if (minY > maxY) {
    minY = 0
    maxY = height
  }

  return {
    shadowPixels,
    cropBounds: { minY, maxY },
  }
}
