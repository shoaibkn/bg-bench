import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"

function hexToRgb(hex: string): { r: number; g: number; b: number; alpha: number } {
  let cleanHex = hex.replace("#", "")
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("")
  }
  const num = parseInt(cleanHex, 16)
  if (isNaN(num)) {
    return { r: 255, g: 255, b: 255, alpha: 1 }
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    alpha: 1,
  }
}

/**
 * Smart local background remover using corner-color sampling & thresholding
 * Samples the background color from the photo corners and masks out studio backgrounds
 */
async function removeWhiteBackgroundLocally(imageBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(imageBuffer).metadata()
  const width = meta.width || 1000
  const height = meta.height || 1000

  const rawPixelData = await sharp(imageBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer()

  // Sample top-left corner background color
  const bgR = rawPixelData[0]
  const bgG = rawPixelData[1]
  const bgB = rawPixelData[2]

  const alphaMask = Buffer.alloc(width * height)
  for (let i = 0; i < width * height; i++) {
    const r = rawPixelData[i * 4]
    const g = rawPixelData[i * 4 + 1]
    const b = rawPixelData[i * 4 + 2]

    // Calculate Euclidean color distance to sampled background color
    const dist = Math.sqrt(
      Math.pow(r - bgR, 2) + Math.pow(g - bgG, 2) + Math.pow(b - bgB, 2)
    )

    const maxC = Math.max(r, g, b)
    const minC = Math.min(r, g, b)
    const saturation = maxC - minC

    // If color is close to sampled background or is light studio gray (R,G,B > 165 with low saturation)
    if (dist < 70 || (r > 165 && g > 165 && b > 165 && saturation < 35)) {
      alphaMask[i] = 0 // Transparent background
    } else {
      alphaMask[i] = 255 // Product subject
    }
  }

  return await sharp(rawPixelData, {
    raw: { width, height, channels: 4 },
  })
    .composite([
      {
        input: alphaMask,
        raw: { width, height, channels: 1 },
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer()
}

/**
 * Checks if the image is an isolated product cutout (corners are transparent)
 */
async function isIsolatedCutout(buffer: Buffer): Promise<boolean> {
  try {
    const { width, height } = await sharp(buffer).metadata()
    if (!width || !height) return false

    const raw = await sharp(buffer)
      .ensureAlpha()
      .raw()
      .toBuffer()

    const corners = [
      0,
      (width - 1) * 4,
      (height - 1) * width * 4,
      ((height - 1) * width + width - 1) * 4,
    ]

    let transparentCorners = 0
    for (const offset of corners) {
      const alpha = raw[offset + 3]
      if (alpha < 50) transparentCorners++
    }

    return transparentCorners >= 2
  } catch {
    return false
  }
}

/**
 * Generates a realistic synthetic drop shadow using Sharp
 */
async function generateSyntheticShadow(
  fgBuffer: Buffer,
  width: number,
  height: number
): Promise<Buffer> {
  const rgbaBuffer = await sharp(fgBuffer)
    .ensureAlpha()
    .png()
    .toBuffer()

  const alphaChannel = await sharp(rgbaBuffer)
    .extractChannel("alpha")
    .png()
    .toBuffer()

  const silhouette = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 20, g: 20, b: 20, alpha: 0.35 },
    },
  })
    .composite([{ input: alphaChannel, blend: "dest-in" }])
    .png()
    .toBuffer()

  const blurredShadow = await sharp(silhouette)
    .blur(10)
    .png()
    .toBuffer()

  return blurredShadow
}

/**
 * Call Replicate API (lucataco/remove-bg) with retry on 429 rate limit and polling
 */
async function callReplicateBgRemoval(imageBuffer: Buffer): Promise<Buffer> {
  const token = process.env.REPLICATE_API_TOKEN
  if (!token) {
    throw new Error("REPLICATE_API_TOKEN is not configured in environment variables")
  }

  const base64Image = `data:image/png;base64,${imageBuffer.toString("base64")}`

  let response: Response | null = null
  let attempts = 0

  while (attempts < 3) {
    attempts++
    response = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "wait=60",
      },
      body: JSON.stringify({
        version: "95fcc2a26d3899cd6c2691c900465aaeff466285a65c14638cc5f36f34befaf1",
        input: { image: base64Image },
      }),
    })

    if (response.status === 429) {
      console.warn(`Replicate 429 rate limit hit (attempt ${attempts}), waiting 3s...`)
      await new Promise((res) => setTimeout(res, 3000))
      continue
    }

    break
  }

  if (!response || !response.ok) {
    const errText = response ? await response.text() : "Request failed"
    throw new Error(`Replicate API error (${response?.status}): ${errText}`)
  }

  let result = await response.json()

  let pollAttempts = 0
  while (
    result.status !== "succeeded" &&
    result.status !== "failed" &&
    result.status !== "canceled" &&
    pollAttempts < 30
  ) {
    pollAttempts++
    await new Promise((resolve) => setTimeout(resolve, 1000))
    const getUrl = result.urls?.get
    if (!getUrl) break

    const pollResp = await fetch(getUrl, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (pollResp.ok) {
      result = await pollResp.json()
    }
  }

  if (result.status === "failed") {
    throw new Error(`Replicate prediction failed: ${result.error || "Unknown error"}`)
  }

  const outputUrl = Array.isArray(result.output) ? result.output[0] : result.output

  if (!outputUrl) {
    throw new Error("Replicate model returned no output URL")
  }

  const imgResp = await fetch(outputUrl)
  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Fal.ai API (fal-ai/bria/background/remove) with preserve_alpha
 */
async function callFalBgRemoval(imageBuffer: Buffer): Promise<Buffer> {
  const key = process.env.FAL_KEY
  if (!key) {
    throw new Error("FAL_KEY is not configured in environment variables")
  }

  const base64Image = `data:image/png;base64,${imageBuffer.toString("base64")}`

  // Call official Fal.ai endpoint with preserve_alpha to capture original floor shadow as continuous alpha matte
  const response = await fetch("https://fal.run/fal-ai/bria/background/remove", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: base64Image,
      preserve_alpha: true,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Fal.ai API error (${response.status}): ${errText}`)
  }

  const result = await response.json()
  const outputUrl = result.image?.url || result.output_url || result.data?.image?.url

  if (!outputUrl) {
    throw new Error("Fal.ai model returned no output URL")
  }

  const imgResp = await fetch(outputUrl)
  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Photoroom v1 Segment API
 */
async function callPhotoroomBgRemoval(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.PHOTOROOM_API_KEY
  if (!apiKey) {
    throw new Error("PHOTOROOM_API_KEY is not configured in environment variables")
  }

  const formData = new FormData()
  const blob = new Blob([new Uint8Array(imageBuffer)], { type: "image/png" })
  formData.append("image_file", blob, "image.png")
  formData.append("format", "png")

  const response = await fetch("https://sdk.photoroom.com/v1/segment", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
    },
    body: formData,
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Photoroom API error (${response.status}): ${errText}`)
  }

  const arrayBuf = await response.arrayBuffer()
  return Buffer.from(arrayBuf)
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const tier = (formData.get("tier") as string) || "cheapest"
    const shadowMode = (formData.get("shadowMode") as string) || "generate"
    const backgroundColor = (formData.get("backgroundColor") as string) || "#FFFFFF"
    const targetWidth = parseInt(formData.get("targetWidth") as string, 10) || 1920
    const targetHeight = parseInt(formData.get("targetHeight") as string, 10) || 1080
    const targetPpi = parseInt(formData.get("targetPpi") as string, 10) || 300
    const fitStrategy = (formData.get("fitStrategy") as string) || "contain"

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 })
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer())

    // 1. Dispatch to AI Background Removal Provider
    let transparentProductBuffer: Buffer
    try {
      if (tier === "best_value_fal") {
        transparentProductBuffer = await callFalBgRemoval(rawBuffer)
      } else if (tier === "best_value_photoroom") {
        transparentProductBuffer = await callPhotoroomBgRemoval(rawBuffer)
      } else {
        transparentProductBuffer = await callReplicateBgRemoval(rawBuffer)
      }
    } catch (apiError: any) {
      console.warn("AI API Call fallback:", apiError.message)
      transparentProductBuffer = await removeWhiteBackgroundLocally(rawBuffer)
    }

    // 2. Streamlined 1-Step Sharp Processing Engine
    const sharpFit = fitStrategy === "stretch" ? "fill" : (fitStrategy as "contain" | "cover" | "fill")

    const resizedProductBuffer = await sharp(transparentProductBuffer)
      .resize({
        width: targetWidth,
        height: targetHeight,
        fit: sharpFit,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .ensureAlpha()
      .png()
      .toBuffer()

    const meta = await sharp(resizedProductBuffer).metadata()
    const w = meta.width || targetWidth
    const h = meta.height || targetHeight

    // Create Solid Color Background Canvas with user-requested color
    const bgRgb = hexToRgb(backgroundColor)
    const solidBackgroundBuffer = await sharp({
      create: {
        width: w,
        height: h,
        channels: 4,
        background: bgRgb,
      },
    })
      .png()
      .toBuffer()

    let finalCompositeBuffer: Buffer
    const isCutout = await isIsolatedCutout(resizedProductBuffer)

    // Best Value Tiers (Fal Bria 2.0 / Photoroom) or shadowMode === "preserve":
    // The continuous alpha matte already contains the original contact shadow as semi-transparent pixels.
    // 1-Step Composite: drop the transparent cutout directly onto the solid background canvas!
    if (shadowMode === "generate" && isCutout && tier === "cheapest") {
      // Generate Synthetic Blurred Drop Shadow safely ONLY for cheapest tier synthetic drop shadows
      const syntheticShadow = await generateSyntheticShadow(resizedProductBuffer, w, h)

      finalCompositeBuffer = await sharp(solidBackgroundBuffer)
        .composite([
          { input: syntheticShadow, top: 10, left: 6 },
          { input: resizedProductBuffer, top: 0, left: 0 },
        ])
        .withMetadata({ density: targetPpi })
        .png()
        .toBuffer()
    } else {
      // 1-Step Composite for Best Value Tiers & Preserved Alpha Mattes
      finalCompositeBuffer = await sharp(solidBackgroundBuffer)
        .composite([{ input: resizedProductBuffer, top: 0, left: 0 }])
        .withMetadata({ density: targetPpi })
        .png()
        .toBuffer()
    }

    return new NextResponse(new Uint8Array(finalCompositeBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="nobg-${file.name}"`,
      },
    })
  } catch (error: any) {
    console.error("BG Process Route error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to process background removal" },
      { status: 500 }
    )
  }
}
