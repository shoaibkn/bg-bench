import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"
import {
  ModelTier,
  ShadowMode,
  OpenAiModel,
  OpenAiQuality,
  OpenAiSize,
  FluxModel,
  FLUX_SUB_MODELS,
  DEFAULT_PACKSHOT_PROMPT,
  getModelInfo,
} from "@/lib/modelRegistry"
import { generateContactShadow, compositeContactShadow } from "@/src/shadow"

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
 * Call Direct Bria AI API for background removal
 */
async function callDirectBriaBgRemoval(imageBuffer: Buffer, _imageUrl?: string): Promise<Buffer> {
  const apiKey = process.env.BRIA_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: BRIA_API_KEY is not configured in .env.local")
  }

  const blob = new Blob([new Uint8Array(imageBuffer)], { type: "image/jpeg" })
  const formData = new FormData()
  formData.append("file", blob, "product.jpg")

  const response = await fetch("https://engine.prod.bria-api.com/v1/background/remove", {
    method: "POST",
    headers: {
      api_token: apiKey,
    },
    body: formData,
  })

  if (!response.ok) {
    const errText = await response.text()
    if (response.status === 401) {
      throw new Error("MISSING_API_KEY: Invalid BRIA_API_KEY provided in .env.local")
    }
    throw new Error(`Direct Bria AI API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const outputUrl = json.result_url || json.output_url || json.result || json.data?.result_url

  if (!outputUrl) {
    throw new Error("Direct Bria AI API returned no output image URL")
  }

  const imgResp = await fetch(outputUrl)
  if (!imgResp.ok) {
    throw new Error(`Failed to download result image from Bria output URL: ${outputUrl}`)
  }

  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Fal.ai API (fal-ai/birefnet) for product cutout background removal
 */
async function callFalBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured in .env.local")
  }

  const inputUrl = imageUrl || `data:image/jpeg;base64,${imageBuffer.toString("base64")}`

  const response = await fetch("https://fal.run/fal-ai/birefnet", {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: inputUrl,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Fal.ai API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const outputUrl = json.image?.url || json.image_url || json.output?.url

  if (!outputUrl) {
    throw new Error("Fal.ai API returned no output image URL")
  }

  const imgResp = await fetch(outputUrl)
  if (!imgResp.ok) {
    throw new Error(`Failed to download image from Fal.ai output URL: ${outputUrl}`)
  }

  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Replicate API for background removal
 */
async function callReplicateBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const apiKey = process.env.REPLICATE_API_TOKEN
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: REPLICATE_API_TOKEN is not configured in .env.local")
  }

  const inputUrl = imageUrl || `data:image/jpeg;base64,${imageBuffer.toString("base64")}`

  const response = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": "application/json",
      Prefer: "wait",
    },
    body: JSON.stringify({
      version: "99a19c5c7602e3b1c6183f06e23eb00e62061e3895e69e2a87a070e176b66e3e",
      input: {
        image: inputUrl,
      },
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    if (response.status === 429) {
      throw new Error("MISSING_API_KEY: Replicate rate limit/quota exceeded.")
    }
    throw new Error(`Replicate API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const outputUrl = Array.isArray(json.output) ? json.output[0] : json.output

  if (!outputUrl) {
    throw new Error("Replicate API returned no output image URL")
  }

  const imgResp = await fetch(outputUrl)
  if (!imgResp.ok) {
    throw new Error(`Failed to download image from Replicate output URL: ${outputUrl}`)
  }

  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Photoroom Commercial API for background removal
 */
async function callPhotoroomBgRemoval(imageBuffer: Buffer, imageUrl?: string): Promise<Buffer> {
  const apiKey = process.env.PHOTOROOM_API_KEY
  if (!apiKey || apiKey === "your_photoroom_api_key_here") {
    throw new Error("MISSING_API_KEY: PHOTOROOM_API_KEY is not configured in .env.local")
  }

  if (imageUrl) {
    const response = await fetch("https://sdk.photoroom.com/v1/segment", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image_url: imageUrl,
        format: "png",
      }),
    })

    if (response.ok) {
      const arrayBuf = await response.arrayBuffer()
      return Buffer.from(arrayBuf)
    }
  }

  const blob = new Blob([new Uint8Array(imageBuffer)], { type: "image/jpeg" })
  const formData = new FormData()
  formData.append("image_file", blob, "product.jpg")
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

/**
 * Call OpenAI GPT Image API for Studio AI Edits with Sub-Model, Quality & Size Selection
 */
async function callOpenAiStudioPackshot(
  imageBuffer: Buffer,
  prompt?: string,
  openAiModel: OpenAiModel = "gpt-image-2",
  openAiQuality: OpenAiQuality = "medium",
  openAiSize: OpenAiSize = "1024x1024"
): Promise<Buffer> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: OPENAI_API_KEY is not configured in .env.local")
  }

  const finalPrompt = prompt || DEFAULT_PACKSHOT_PROMPT

  const [wStr, hStr] = openAiSize.split("x")
  const targetW = parseInt(wStr, 10) || 1024
  const targetH = parseInt(hStr, 10) || 1024

  const pngBuffer = await sharp(imageBuffer)
    .resize(targetW, targetH, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .ensureAlpha()
    .png()
    .toBuffer()

  const blob = new Blob([new Uint8Array(pngBuffer)], { type: "image/png" })
  const formData = new FormData()
  formData.append("image", blob, "product.png")
  formData.append("model", openAiModel)
  formData.append("prompt", finalPrompt)
  formData.append("n", "1")
  formData.append("size", openAiSize)
  formData.append("quality", openAiQuality)

  let response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  })

  if (!response.ok && response.status === 400) {
    const errText = await response.text()
    if (errText.includes(openAiModel) || errText.includes("does not exist")) {
      console.warn(`${openAiModel} unavailable, falling back to gpt-image-1.5...`)
      const fallbackFormData = new FormData()
      fallbackFormData.append("image", blob, "product.png")
      fallbackFormData.append("model", "gpt-image-1.5")
      fallbackFormData.append("prompt", finalPrompt)
      fallbackFormData.append("n", "1")
      fallbackFormData.append("size", openAiSize)
      fallbackFormData.append("quality", openAiQuality)

      response = await fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: fallbackFormData,
      })
    } else {
      throw new Error(`OpenAI API error (${response.status}): ${errText}`)
    }
  }

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`OpenAI API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const b64Data = json.data?.[0]?.b64_json
  const outputUrl = json.data?.[0]?.url || (b64Data ? `data:image/png;base64,${b64Data}` : undefined)

  if (!outputUrl && !b64Data) {
    throw new Error("OpenAI API returned no output image data")
  }

  if (outputUrl && outputUrl.startsWith("http")) {
    const imgResp = await fetch(outputUrl)
    if (!imgResp.ok) {
      throw new Error(`Failed to download image from OpenAI output URL: ${outputUrl}`)
    }
    const arrayBuf = await imgResp.arrayBuffer()
    return Buffer.from(arrayBuf)
  }

  return Buffer.from(b64Data, "base64")
}

/**
 * Call Google Gemini Image AI API for Studio AI Packshots with Product Preservation
 */
async function callGeminiStudioPackshot(imageBuffer: Buffer, prompt?: string): Promise<Buffer> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: GEMINI_API_KEY is not configured in .env.local")
  }

  const finalPrompt = prompt || DEFAULT_PACKSHOT_PROMPT

  const pngBuffer = await sharp(imageBuffer)
    .resize(1024, 1024, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .ensureAlpha()
    .png()
    .toBuffer()

  const base64Img = pngBuffer.toString("base64")

  let response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: "image/png",
                  data: base64Img,
                },
              },
              {
                text: finalPrompt,
              },
            ],
          },
        ],
      }),
    }
  )

  if (!response.ok && (response.status === 404 || response.status === 400)) {
    const errText = await response.text()
    if (errText.includes("gemini-2.5-flash-image") || errText.includes("not found")) {
      console.warn("gemini-2.5-flash-image unavailable, falling back to gemini-3.1-flash-image...")
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: base64Img,
                    },
                  },
                  {
                    text: finalPrompt,
                  },
                ],
              },
            ],
          }),
        }
      )
    } else {
      throw new Error(`Google Gemini API error (${response.status}): ${errText}`)
    }
  }

  if (!response.ok) {
    const errText = await response.text()
    if (response.status === 429) {
      throw new Error("MISSING_API_KEY: Google Gemini API quota exceeded. Please check billing or try later.")
    }
    throw new Error(`Google Gemini API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const part = json.candidates?.[0]?.content?.parts?.[0]
  const inlineData = part?.inlineData || part?.inline_data

  if (inlineData?.data) {
    return Buffer.from(inlineData.data, "base64")
  }

  throw new Error("Google Gemini API returned no image output data")
}

/**
 * Call Black Forest Labs FLUX Studio AI API for Studio AI Packshots
 */
async function callFluxStudioPackshot(
  imageBuffer: Buffer,
  prompt?: string,
  fluxModel: FluxModel = "flux-pro-1.1"
): Promise<Buffer> {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured in .env.local")
  }

  const subModel = FLUX_SUB_MODELS[fluxModel] || FLUX_SUB_MODELS["flux-pro-1.1"]
  const finalPrompt = prompt || DEFAULT_PACKSHOT_PROMPT

  const base64DataUrl = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`

  const response = await fetch(`https://fal.run/${subModel.endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: finalPrompt,
      image_url: base64DataUrl,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`FLUX API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const outputUrl = json.images?.[0]?.url || json.image?.url || json.output?.url

  if (!outputUrl) {
    throw new Error("FLUX API returned no output image URL")
  }

  const imgResp = await fetch(outputUrl)
  if (!imgResp.ok) {
    throw new Error(`Failed to download image from FLUX output URL: ${outputUrl}`)
  }

  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const imageUrl = (formData.get("imageUrl") as string) || undefined
    const selectedTier = ((formData.get("tier") as string) || "bria_direct") as ModelTier
    const shadowMode = ((formData.get("shadowMode") as string) || "preserve") as ShadowMode
    const openAiModel = ((formData.get("openAiModel") as string) || "gpt-image-2") as OpenAiModel
    const openAiQuality = ((formData.get("openAiQuality") as string) || "medium") as OpenAiQuality
    const openAiSize = ((formData.get("openAiSize") as string) || "1024x1024") as OpenAiSize
    const fluxModel = ((formData.get("fluxModel") as string) || "flux-pro-1.1") as FluxModel
    const customPrompt = (formData.get("prompt") as string) || undefined
    const backgroundColor = (formData.get("backgroundColor") as string) || "#FFFFFF"
    const targetWidth = parseInt(formData.get("targetWidth") as string, 10) || 1920
    const targetHeight = parseInt(formData.get("targetHeight") as string, 10) || 1080
    const targetPpi = parseInt(formData.get("targetPpi") as string, 10) || 300
    const fitStrategy = (formData.get("fitStrategy") as string) || "contain"

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 })
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer())

    // 1. Dispatch to requested Provider Endpoint
    let transparentProductBuffer: Buffer

    if (selectedTier === "fal") {
      transparentProductBuffer = await callFalBgRemoval(rawBuffer, imageUrl)
    } else if (selectedTier === "replicate") {
      transparentProductBuffer = await callReplicateBgRemoval(rawBuffer, imageUrl)
    } else if (selectedTier === "photoroom") {
      transparentProductBuffer = await callPhotoroomBgRemoval(rawBuffer, imageUrl)
    } else if (selectedTier === "openai") {
      transparentProductBuffer = await callOpenAiStudioPackshot(rawBuffer, customPrompt, openAiModel, openAiQuality, openAiSize)
    } else if (selectedTier === "gemini") {
      transparentProductBuffer = await callGeminiStudioPackshot(rawBuffer, customPrompt)
    } else if (selectedTier === "flux") {
      transparentProductBuffer = await callFluxStudioPackshot(rawBuffer, customPrompt, fluxModel)
    } else {
      // Default to Direct Bria AI
      if (!process.env.BRIA_API_KEY) {
        return NextResponse.json(
          { error: "MISSING_API_KEY: BRIA_API_KEY is not configured in .env.local" },
          { status: 400 }
        )
      }
      transparentProductBuffer = await callDirectBriaBgRemoval(rawBuffer, imageUrl)
    }

    // 2. Process Shadow Modes
    if (shadowMode === "preserve") {
      transparentProductBuffer = await normalizePreservedShadow(transparentProductBuffer)
    } else if (shadowMode === "none") {
      transparentProductBuffer = await stripShadowForPureCutout(transparentProductBuffer)
    }

    // 3. Sharp Resizing Engine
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

    let finalCompositeBuffer: Buffer
    const isCutout = await isIsolatedCutout(resizedProductBuffer)
    const modelCategory = getModelInfo(selectedTier, openAiModel, fluxModel).category

    if (shadowMode === "generate" && modelCategory === "cutout" && isCutout) {
      // Generate realistic Ground Contact Shadow ONLY for Cutout Extraction Providers (fal, replicate, bria_direct)
      const contactShadowBuffer = await generateContactShadow(resizedProductBuffer, "Studio")

      finalCompositeBuffer = await compositeContactShadow({
        productBuffer: resizedProductBuffer,
        shadowBuffer: contactShadowBuffer,
        backgroundColor,
        width: w,
        height: h,
        targetPpi,
      })
    } else {
      // Composite for Preserved Continuous Shadow, AI Studio Outputs & Pure Cutouts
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
