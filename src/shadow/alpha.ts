import sharp from "sharp"

export interface AlphaData {
  width: number
  height: number
  rawPixels: Buffer
  contactPoints: Int32Array
}

/**
 * Reads alpha channel and extracts the lowest opaque pixel (contact point) for every image column.
 */
export async function extractAlphaAndContactPoints(
  imageBuffer: Buffer,
  alphaThreshold: number = 20
): Promise<AlphaData> {
  const meta = await sharp(imageBuffer).metadata()
  const width = meta.width || 1000
  const height = meta.height || 1000

  const rawPixels = await sharp(imageBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer()

  const contactPoints = new Int32Array(width).fill(-1)

  // Scan column by column from the bottom (y = height - 1) upward
  for (let x = 0; x < width; x++) {
    for (let y = height - 1; y >= 0; y--) {
      const alphaIndex = (y * width + x) * 4 + 3
      const alpha = rawPixels[alphaIndex]

      if (alpha > alphaThreshold) {
        contactPoints[x] = y
        break
      }
    }
  }

  return {
    width,
    height,
    rawPixels,
    contactPoints,
  }
}
