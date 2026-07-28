import sharp from "sharp"

export interface CompositeParams {
  productBuffer: Buffer
  shadowBuffer: Buffer
  backgroundColor?: string
  width: number
  height: number
  targetPpi?: number
}

function hexToRgb(hex: string): { r: number; g: number; b: number; alpha: number } {
  let cleanHex = hex.replace("#", "")
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("")
  }
  const num = parseInt(cleanHex, 16)
  if (isNaN(num)) return { r: 255, g: 255, b: 255, alpha: 1 }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    alpha: 1,
  }
}

/**
 * Composites Ground Contact Shadow and Product Cutout over a background canvas.
 * Layer order: Background -> Shadow -> Product
 */
export async function compositeContactShadow(params: CompositeParams): Promise<Buffer> {
  const { productBuffer, shadowBuffer, backgroundColor = "#FFFFFF", width, height, targetPpi = 300 } = params

  const bgRgb = hexToRgb(backgroundColor)
  const solidCanvas = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: bgRgb,
    },
  })
    .png()
    .toBuffer()

  return await sharp(solidCanvas)
    .composite([
      { input: shadowBuffer, top: 0, left: 0 },
      { input: productBuffer, top: 0, left: 0 },
    ])
    .withMetadata({ density: targetPpi })
    .png()
    .toBuffer()
}
