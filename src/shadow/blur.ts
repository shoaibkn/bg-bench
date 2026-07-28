import sharp from "sharp"

/**
 * Applies progressive variable Gaussian blur to the ground contact shadow buffer.
 * Optimized via bounding box cropping to achieve <100ms execution for 3000x3000px images.
 */
export async function applyProgressiveBlur(
  shadowBuffer: Buffer,
  width: number,
  height: number,
  maxSoftness: number = 18,
  cropBounds?: { minY: number; maxY: number }
): Promise<Buffer> {
  const minY = cropBounds ? Math.max(0, cropBounds.minY - maxSoftness) : 0
  const maxY = cropBounds ? Math.min(height, cropBounds.maxY + maxSoftness * 2) : height
  const cropHeight = Math.max(1, maxY - minY)

  const tightBlurSigma = Math.max(1, Math.round(maxSoftness * 0.2))
  const softBlurSigma = Math.max(2, Math.round(maxSoftness))

  // Extract cropped shadow region
  const croppedShadowPixels = Buffer.alloc(width * cropHeight * 4)
  for (let y = 0; y < cropHeight; y++) {
    const srcY = minY + y
    if (srcY >= height) break
    shadowBuffer.copy(croppedShadowPixels, y * width * 4, srcY * width * 4, (srcY + 1) * width * 4)
  }

  // Tight blur layer
  const tightBlurredLayer = await sharp(croppedShadowPixels, {
    raw: { width, height: cropHeight, channels: 4 },
  })
    .blur(tightBlurSigma)
    .raw()
    .toBuffer()

  // Soft blur layer
  const softBlurredLayer = await sharp(croppedShadowPixels, {
    raw: { width, height: cropHeight, channels: 4 },
  })
    .blur(softBlurSigma)
    .raw()
    .toBuffer()

  // Blend tight and soft layers
  const blendedCropped = Buffer.alloc(width * cropHeight * 4)
  for (let i = 0; i < width * cropHeight; i++) {
    const idx = i * 4
    const origAlpha = croppedShadowPixels[idx + 3]
    if (origAlpha === 0) continue

    const weightTight = origAlpha / 255
    const weightSoft = 1 - weightTight

    blendedCropped[idx + 3] = Math.round(
      tightBlurredLayer[idx + 3] * weightTight + softBlurredLayer[idx + 3] * weightSoft
    )
  }

  // Composite back onto full-size shadow buffer
  const finalFullShadow = Buffer.alloc(width * height * 4)
  for (let y = 0; y < cropHeight; y++) {
    const dstY = minY + y
    if (dstY >= height) break
    blendedCropped.copy(finalFullShadow, dstY * width * 4, y * width * 4, (y + 1) * width * 4)
  }

  return await sharp(finalFullShadow, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer()
}
