import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"
import { PipelineOption, FluxVariant, BackgroundStyle, ShadowMode } from "@/lib/archive/modelRegistry_v1"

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
 * Smart local background remover using color distance & brightness thresholding
 */
async function removeWhiteBackgroundLocally(imageBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(imageBuffer).metadata()
  const width = meta.width || 1000
  const height = meta.height || 1000

  const rawPixelData = await sharp(imageBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer()

  const bgR = rawPixelData[0]
  const bgG = rawPixelData[1]
  const bgB = rawPixelData[2]

  const alphaMask = Buffer.alloc(width * height)
  for (let i = 0; i < width * height; i++) {
    const r = rawPixelData[i * 4]
    const g = rawPixelData[i * 4 + 1]
    const b = rawPixelData[i * 4 + 2]

    const dist = Math.sqrt(
      Math.pow(r - bgR, 2) + Math.pow(g - bgG, 2) + Math.pow(b - bgB, 2)
    )

    const maxC = Math.max(r, g, b)
    const minC = Math.min(r, g, b)
    const saturation = maxC - minC

    if (dist < 70 || (r > 165 && g > 165 && b > 165 && saturation < 35)) {
      alphaMask[i] = 0
    } else {
      alphaMask[i] = 255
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
 * Normalizes preserved continuous alpha matte shadows:
 * Forces shadow region RGB channels (where 0 < alpha < 240) to pure neutral black (0,0,0)
 * while preserving exact continuous opacity (alpha) values.
 */
async function normalizePreservedShadow(transparentBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(transparentBuffer).metadata()
  const width = meta.width || 1000
  const height = meta.height || 1000

  const rawPixels = await sharp(transparentBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer()

  for (let i = 0; i < width * height; i++) {
    const alpha = rawPixels[i * 4 + 3]
    if (alpha > 0 && alpha < 240) {
      rawPixels[i * 4] = 0
      rawPixels[i * 4 + 1] = 0
      rawPixels[i * 4 + 2] = 0
    }
  }

  return await sharp(rawPixels, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer()
}

/**
 * Strips soft shadow fringes to produce a pure isolated product cutout
 */
async function stripShadowForPureCutout(transparentBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(transparentBuffer).metadata()
  const width = meta.width || 1000
  const height = meta.height || 1000

  const rawPixels = await sharp(transparentBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer()

  for (let i = 0; i < width * height; i++) {
    const alpha = rawPixels[i * 4 + 3]
    if (alpha < 190) {
      rawPixels[i * 4 + 3] = 0
    }
  }

  return await sharp(rawPixels, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer()
}

/**
 * Generates a realistic ground contact shadow located strictly under the product base
 */
async function generateGroundContactShadow(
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

  const baseShadowMask = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 15, g: 15, b: 15, alpha: 0.4 },
    },
  })
    .composite([{ input: alphaChannel, blend: "dest-in" }])
    .png()
    .toBuffer()

  return await sharp(baseShadowMask)
    .blur(8)
    .png()
    .toBuffer()
}

/**
 * Call Fal.ai BiRefNet API (fal-ai/birefnet with refine_foreground: true)
 */
async function callBiRefNetBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const key = process.env.FAL_KEY
  if (!key) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured in .env.local")
  }

  const finalInputUrl = imageUrl || `data:image/png;base64,${imageBuffer.toString("base64")}`

  const response = await fetch("https://fal.run/fal-ai/birefnet", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: finalInputUrl,
      refine_foreground: true,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Fal.ai BiRefNet API error (${response.status}): ${errText}`)
  }

  const result = await response.json()
  const outputUrl = result.image?.url || result.output_url || result.data?.image?.url

  if (!outputUrl) {
    throw new Error("Fal.ai BiRefNet model returned no output URL")
  }

  const imgResp = await fetch(outputUrl)
  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Fal.ai Bria Product Cutout API (fal-ai/bria/background/remove with preserve_alpha)
 */
async function callBriaBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const key = process.env.FAL_KEY
  if (!key) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured in .env.local")
  }

  const finalInputUrl = imageUrl || `data:image/png;base64,${imageBuffer.toString("base64")}`

  const response = await fetch("https://fal.run/fal-ai/bria/background/remove", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: finalInputUrl,
      preserve_alpha: true,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Fal.ai Bria API error (${response.status}): ${errText}`)
  }

  const result = await response.json()
  const outputUrl = result.image?.url || result.output_url || result.data?.image?.url

  if (!outputUrl) {
    throw new Error("Fal.ai Bria model returned no output URL")
  }

  const imgResp = await fetch(outputUrl)
  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Replicate API (lucataco/remove-bg)
 */
async function callReplicateBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const token = process.env.REPLICATE_API_TOKEN
  if (!token) {
    throw new Error("MISSING_API_KEY: REPLICATE_API_TOKEN is not configured in .env.local")
  }

  const finalInputUrl = imageUrl || `data:image/png;base64,${imageBuffer.toString("base64")}`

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
        input: { image: finalInputUrl },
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
 * Call FLUX.1 Studio Relighting & Packshot API (Fal.ai / Replicate)
 */
async function callFluxStudioPackshot(
  imageBuffer: Buffer,
  imageUrl: string | undefined,
  fluxVariant: FluxVariant,
  bgStyle: BackgroundStyle
): Promise<Buffer> {
  const falKey = process.env.FAL_KEY
  const replicateToken = process.env.REPLICATE_API_TOKEN

  if (!falKey && !replicateToken) {
    throw new Error("MISSING_API_KEY: FAL_KEY or REPLICATE_API_TOKEN is required for Option 3 FLUX Packshots")
  }

  let environmentPrompt = "clean studio background with realistic soft contact floor shadow"
  if (bgStyle === "studio_marble") {
    environmentPrompt = "luxurious white marble countertop studio background, soft warm lighting, soft product shadow"
  } else if (bgStyle === "studio_wood") {
    environmentPrompt = "rustic wooden table surface studio background, warm soft lighting, natural product shadow"
  } else if (bgStyle === "studio_podium") {
    environmentPrompt = "minimalist geometric podium display stand, studio lighting, elegant contact shadow"
  } else if (bgStyle === "studio_minimalist") {
    environmentPrompt = "soft neutral gradient studio backdrop, professional product photography lighting, soft floor shadow"
  }

  if (falKey) {
    const finalInputUrl = imageUrl || `data:image/png;base64,${imageBuffer.toString("base64")}`
    const endpoint = fluxVariant === "flux_pro" ? "fal-ai/flux-pro/v1.1" : "fal-ai/flux/dev"

    const response = await fetch(`https://fal.run/${endpoint}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: `Professional commercial product packshot of product on ${environmentPrompt}`,
        image_url: finalInputUrl,
      }),
    })

    if (response.ok) {
      const result = await response.json()
      const outputUrl = result.images?.[0]?.url || result.image?.url
      if (outputUrl) {
        const imgResp = await fetch(outputUrl)
        const arrayBuf = await imgResp.arrayBuffer()
        return Buffer.from(arrayBuf)
      }
    }
  }

  if (replicateToken) {
    const finalInputUrl = imageUrl || `data:image/png;base64,${imageBuffer.toString("base64")}`
    const response = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${replicateToken}`,
        "Content-Type": "application/json",
        Prefer: "wait=60",
      },
      body: JSON.stringify({
        version: "black-forest-labs/flux-1.1-pro",
        input: {
          prompt: `Commercial product packshot photography on ${environmentPrompt}`,
          image: finalInputUrl,
        },
      }),
    })

    if (response.ok) {
      const result = await response.json()
      const outputUrl = Array.isArray(result.output) ? result.output[0] : result.output
      if (outputUrl) {
        const imgResp = await fetch(outputUrl)
        const arrayBuf = await imgResp.arrayBuffer()
        return Buffer.from(arrayBuf)
      }
    }
  }

  throw new Error("FLUX Studio Packshot API call failed")
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const imageUrl = (formData.get("imageUrl") as string) || undefined
    const pipelineOption = ((formData.get("pipelineOption") as string) || "option_1_lowest_cost") as PipelineOption
    const shadowMode = ((formData.get("shadowMode") as string) || "generate") as ShadowMode
    const fluxVariant = ((formData.get("fluxVariant") as string) || "flux_pro") as FluxVariant
    const bgStyle = ((formData.get("bgStyle") as string) || "solid") as BackgroundStyle
    const backgroundColor = (formData.get("backgroundColor") as string) || "#FFFFFF"
    const targetWidth = parseInt(formData.get("targetWidth") as string, 10) || 1920
    const targetHeight = parseInt(formData.get("targetHeight") as string, 10) || 1080
    const targetPpi = parseInt(formData.get("targetPpi") as string, 10) || 300
    const fitStrategy = (formData.get("fitStrategy") as string) || "contain"

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 })
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer())

    // Validate Required API Keys for the selected Pipeline Option
    if (pipelineOption === "option_2_best_value" && !process.env.FAL_KEY) {
      return NextResponse.json(
        { error: "MISSING_API_KEY: FAL_KEY is not configured in .env.local for Option 2 (Bria Cutout & Shadow)" },
        { status: 400 }
      )
    }

    if (pipelineOption === "option_3_highest_quality" && !process.env.FAL_KEY && !process.env.REPLICATE_API_TOKEN) {
      return NextResponse.json(
        { error: "MISSING_API_KEY: FAL_KEY or REPLICATE_API_TOKEN is required in .env.local for Option 3 (FLUX Studio Packshot)" },
        { status: 400 }
      )
    }

    let transparentProductBuffer: Buffer
    let fallbackUsed = false
    let fallbackReason = ""

    if (pipelineOption === "option_2_best_value") {
      try {
        transparentProductBuffer = await callBriaBgRemoval(rawBuffer, imageUrl)
      } catch (err1: any) {
        console.warn("Option 2 Bria failed, using BiRefNet fallback:", err1.message)
        transparentProductBuffer = await callBiRefNetBgRemoval(rawBuffer, imageUrl)
        fallbackUsed = true
        fallbackReason = "Bria API failed. Used BiRefNet model fallback."
      }
    } else if (pipelineOption === "option_3_highest_quality") {
      let cutoutBuffer: Buffer
      try {
        cutoutBuffer = await callBiRefNetBgRemoval(rawBuffer, imageUrl)
      } catch {
        cutoutBuffer = await callBriaBgRemoval(rawBuffer, imageUrl)
      }

      try {
        transparentProductBuffer = await callFluxStudioPackshot(cutoutBuffer, imageUrl, fluxVariant, bgStyle)
      } catch (fluxErr: any) {
        console.warn("FLUX Packshot failed, using cutout fallback:", fluxErr.message)
        transparentProductBuffer = cutoutBuffer
        fallbackUsed = true
        fallbackReason = "FLUX.1 Studio Packshot API failed. Used product cutout fallback."
      }
    } else {
      // Option 1: BiRefNet or Replicate fallback
      try {
        transparentProductBuffer = await callBiRefNetBgRemoval(rawBuffer, imageUrl)
      } catch (err1: any) {
        console.warn("Option 1 BiRefNet failed, trying Replicate fallback:", err1.message)
        try {
          transparentProductBuffer = await callReplicateBgRemoval(rawBuffer, imageUrl)
          fallbackUsed = true
          fallbackReason = "BiRefNet API failed. Used Replicate (lucataco/remove-bg) fallback."
        } catch (err2: any) {
          console.warn("Option 1 Replicate failed, using local fallback:", err2.message)
          transparentProductBuffer = await removeWhiteBackgroundLocally(rawBuffer)
          fallbackUsed = true
          fallbackReason = "Cloud AI models failed. Used local color-threshold fallback."
        }
      }
    }

    // Process Shadow Modes
    if (shadowMode === "preserve") {
      transparentProductBuffer = await normalizePreservedShadow(transparentProductBuffer)
    } else if (shadowMode === "none") {
      transparentProductBuffer = await stripShadowForPureCutout(transparentProductBuffer)
    }

    // Sharp Resizing Engine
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

    // Background Canvas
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

    if (shadowMode === "generate" && isCutout && pipelineOption === "option_1_lowest_cost") {
      const groundShadow = await generateGroundContactShadow(resizedProductBuffer, w, h)

      finalCompositeBuffer = await sharp(solidBackgroundBuffer)
        .composite([
          { input: groundShadow, top: 4, left: 0 },
          { input: resizedProductBuffer, top: 0, left: 0 },
        ])
        .withMetadata({ density: targetPpi })
        .png()
        .toBuffer()
    } else {
      finalCompositeBuffer = await sharp(solidBackgroundBuffer)
        .composite([{ input: resizedProductBuffer, top: 0, left: 0 }])
        .withMetadata({ density: targetPpi })
        .png()
        .toBuffer()
    }

    return new NextResponse(new Uint8Array(finalCompositeBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="processed-${file.name}"`,
        "X-Fallback-Used": fallbackUsed ? "true" : "false",
        "X-Fallback-Reason": fallbackReason || "",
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
