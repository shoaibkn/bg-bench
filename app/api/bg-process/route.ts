import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"
import {
  ModelTier,
  ShadowMode,
  OpenAiModel,
  OpenAiQuality,
  OpenAiSize,
  FluxModel,
  GrokResolution,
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
 * Resolves effective key based on user BYOK configuration or SaaS plan mode
 */
function getEffectiveKey(
  userKey: string | undefined,
  envKey: string | undefined,
  planMode: string,
  providerName: string
): string {
  if (planMode === "byok") {
    if (userKey && userKey.trim()) {
      return userKey.trim()
    }
    throw new Error(`MISSING_API_KEY: Please enter your ${providerName} API Key in Settings (BYOK Mode)`)
  }

  const key = (userKey && userKey.trim()) || envKey
  if (!key || key.startsWith("your_")) {
    throw new Error(`MISSING_API_KEY: ${providerName} API Key is not configured in .env.local`)
  }
  return key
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
 * Normalizes preserved continuous alpha matte shadows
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
 * Strips alpha matte shadows for pure hard cutout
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
    if (alpha > 0 && alpha < 240) {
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
async function callDirectBriaBgRemoval(imageBuffer: Buffer, _imageUrl?: string, customKey?: string): Promise<Buffer> {
  const apiKey = customKey || process.env.BRIA_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: BRIA_API_KEY is not configured")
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
      throw new Error("MISSING_API_KEY: Invalid BRIA_API_KEY provided")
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
 * Call Fal.ai API for product cutout background removal
 */
async function callFalBgRemoval(imageBuffer: Buffer, imageUrl?: string, customKey?: string): Promise<Buffer> {
  const apiKey = customKey || process.env.FAL_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured")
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
    if (response.status === 401 || response.status === 403) {
      throw new Error("MISSING_API_KEY: Invalid FAL_KEY provided")
    }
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
async function callReplicateBgRemoval(imageBuffer: Buffer, imageUrl?: string, customKey?: string): Promise<Buffer> {
  const apiKey = customKey || process.env.REPLICATE_API_TOKEN
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: REPLICATE_API_TOKEN is not configured")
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
async function callPhotoroomBgRemoval(imageBuffer: Buffer, imageUrl?: string, customKey?: string): Promise<Buffer> {
  const apiKey = customKey || process.env.PHOTOROOM_API_KEY
  if (!apiKey || apiKey === "your_photoroom_api_key_here") {
    throw new Error("MISSING_API_KEY: PHOTOROOM_API_KEY is not configured")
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
 * Call OpenAI GPT Image API
 */
async function callOpenAiStudioPackshot(
  imageBuffer: Buffer,
  prompt?: string,
  openAiModel: OpenAiModel = "gpt-image-2",
  openAiQuality: OpenAiQuality = "medium",
  openAiSize: OpenAiSize = "1024x1024",
  customKey?: string
): Promise<Buffer> {
  const apiKey = customKey || process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: OPENAI_API_KEY is not configured")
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
 * Call Google Gemini Image AI API
 */
async function callGeminiStudioPackshot(imageBuffer: Buffer, prompt?: string, customKey?: string): Promise<Buffer> {
  const apiKey = customKey || process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: GEMINI_API_KEY is not configured")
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
      throw new Error("MISSING_API_KEY: Google Gemini API quota exceeded.")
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
 * Call xAI Grok Imagine Image Edit API via Fal.ai
 */
async function callGrokStudioPackshot(
  imageBuffer: Buffer,
  prompt?: string,
  resolution: GrokResolution = "1k",
  customKey?: string
): Promise<Buffer> {
  const apiKey = customKey || process.env.FAL_KEY
  if (!apiKey) {
    throw new Error("MISSING_API_KEY: FAL_KEY is not configured")
  }

  const finalPrompt = prompt || DEFAULT_PACKSHOT_PROMPT
  const base64DataUrl = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`

  const response = await fetch("https://fal.run/xai/grok-imagine-image/edit", {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: finalPrompt,
      image_url: base64DataUrl,
      resolution,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`xAI Grok API error (${response.status}): ${errText}`)
  }

  const json = await response.json()
  const outputUrl = json.images?.[0]?.url || json.image?.url || json.output?.url

  if (!outputUrl) {
    throw new Error("xAI Grok API returned no output image URL")
  }

  const imgResp = await fetch(outputUrl)
  if (!imgResp.ok) {
    throw new Error(`Failed to download image from Grok output URL: ${outputUrl}`)
  }

  const arrayBuf = await imgResp.arrayBuffer()
  return Buffer.from(arrayBuf)
}

/**
 * Call Direct Black Forest Labs API for Studio AI Packshots & Inpointing
 */
async function callBflDirectStudioPackshot(
  imageBuffer: Buffer,
  prompt?: string,
  fluxModel: FluxModel = "flux-pro-1.0-fill",
  imageUrl?: string,
  customKey?: string,
  userFalKey?: string,
  userBriaKey?: string
): Promise<Buffer> {
  const apiKey = customKey || process.env.BFL_API_KEY
  if (!apiKey || apiKey === "your_bfl_api_key_here") {
    throw new Error("MISSING_API_KEY: BFL_API_KEY is not configured")
  }

  const subModel = FLUX_SUB_MODELS[fluxModel] || FLUX_SUB_MODELS["flux-kontext-dev"]
  const finalPrompt = prompt || DEFAULT_PACKSHOT_PROMPT

  if (fluxModel === "flux-kontext-dev" || subModel.isFal) {
    const falApiKey = customKey || userFalKey || process.env.FAL_KEY
    if (!falApiKey) {
      throw new Error("MISSING_API_KEY: FAL_KEY is not configured for Fal.ai FLUX Kontext Dev")
    }

    const inputUrl = imageUrl || `data:image/jpeg;base64,${imageBuffer.toString("base64")}`
    const response = await fetch("https://fal.run/fal-ai/flux-kontext/dev", {
      method: "POST",
      headers: {
        Authorization: `Key ${falApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: finalPrompt,
        image_url: inputUrl,
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`Fal.ai FLUX Kontext API error (${response.status}): ${errText}`)
    }

    const json = await response.json()
    const outputUrl = json.images?.[0]?.url || json.image?.url || json.output?.url || json.result?.url
    if (!outputUrl) {
      throw new Error("Fal.ai FLUX Kontext API returned no output image URL")
    }

    const imgResp = await fetch(outputUrl)
    if (!imgResp.ok) {
      throw new Error(`Failed to download image from Fal.ai output URL: ${outputUrl}`)
    }

    const arrayBuf = await imgResp.arrayBuffer()
    return Buffer.from(arrayBuf)
  }

  let requestBody: any = {
    prompt: finalPrompt,
    output_format: "jpeg",
  }

  if (subModel.isFill || fluxModel.includes("fill")) {
    let transparentPngBuffer: Buffer
    const isCutout = await isIsolatedCutout(imageBuffer)

    if (isCutout) {
      transparentPngBuffer = imageBuffer
    } else {
      if (userFalKey || process.env.FAL_KEY) {
        transparentPngBuffer = await callFalBgRemoval(imageBuffer, imageUrl, userFalKey)
      } else if (userBriaKey || process.env.BRIA_API_KEY) {
        transparentPngBuffer = await callDirectBriaBgRemoval(imageBuffer, imageUrl, userBriaKey)
      } else {
        transparentPngBuffer = imageBuffer
      }
    }

    const base64DataUrl = `data:image/png;base64,${transparentPngBuffer.toString("base64")}`
    requestBody.image = base64DataUrl
  } else {
    const base64DataUrl = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`
    requestBody.image_prompt = base64DataUrl
    requestBody.prompt_strength = 0.85
  }

  const submitResp = await fetch(`https://api.bfl.ai/v1/${subModel.endpoint}`, {
    method: "POST",
    headers: {
      "x-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  })

  if (!submitResp.ok) {
    const errText = await submitResp.text()
    if (submitResp.status === 401 || submitResp.status === 422) {
      throw new Error("MISSING_API_KEY: Invalid BFL_API_KEY provided")
    }
    throw new Error(`Direct BFL API error (${submitResp.status}): ${errText}`)
  }

  const submitJson = await submitResp.json()
  const taskId = submitJson.id || submitJson.task_id
  const pollUrl = submitJson.polling_url || (taskId ? `https://api.bfl.ai/v1/get_result?id=${taskId}` : undefined)

  if (!pollUrl) {
    throw new Error("Direct BFL API returned no task ID or polling URL")
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1000))

    const pollResp = await fetch(pollUrl, {
      headers: { "x-key": apiKey },
    })

    if (!pollResp.ok) continue

    const pollJson = await pollResp.json()
    const status = (pollJson.status || "").toUpperCase()

    if (status === "READY" || status === "COMPLETED") {
      const sampleUrl = pollJson.result?.sample || pollJson.sample_url || pollJson.result?.sample_url
      if (!sampleUrl) {
        throw new Error("Direct BFL task completed but returned no result image URL")
      }

      const imgResp = await fetch(sampleUrl)
      if (!imgResp.ok) {
        throw new Error(`Failed to download image from BFL output URL: ${sampleUrl}`)
      }

      const arrayBuf = await imgResp.arrayBuffer()
      return Buffer.from(arrayBuf)
    }

    if (status === "FAILED" || status === "ERROR") {
      throw new Error(`Direct BFL generation failed: ${pollJson.error || pollJson.details || "Unknown error"}`)
    }
  }

  throw new Error("Direct BFL generation timed out after 30 seconds")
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
    const fluxModel = ((formData.get("fluxModel") as string) || "flux-pro-1.0-fill") as FluxModel
    const grokResolution = ((formData.get("grokResolution") as string) || "1k") as GrokResolution
    const customPrompt = (formData.get("prompt") as string) || undefined
    const backgroundColor = (formData.get("backgroundColor") as string) || "#FFFFFF"
    const targetWidth = parseInt(formData.get("targetWidth") as string, 10) || 1920
    const targetHeight = parseInt(formData.get("targetHeight") as string, 10) || 1080
    const targetPpi = parseInt(formData.get("targetPpi") as string, 10) || 300
    const fitStrategy = (formData.get("fitStrategy") as string) || "contain"

    // BYOK plan mode & custom keys
    const planMode = (formData.get("planMode") as string) || "saas"
    const userFalKey = (formData.get("userFalKey") as string) || undefined
    const userReplicateToken = (formData.get("userReplicateToken") as string) || undefined
    const userPhotoroomKey = (formData.get("userPhotoroomKey") as string) || undefined
    const userBriaKey = (formData.get("userBriaKey") as string) || undefined
    const userOpenaiKey = (formData.get("userOpenaiKey") as string) || undefined
    const userGeminiKey = (formData.get("userGeminiKey") as string) || undefined
    const userBflKey = (formData.get("userBflKey") as string) || undefined

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 })
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer())

    // 1. Dispatch to requested Provider Endpoint with BYOK key resolution
    let transparentProductBuffer: Buffer

    if (selectedTier === "fal") {
      const apiKey = getEffectiveKey(userFalKey, process.env.FAL_KEY, planMode, "Fal.ai")
      transparentProductBuffer = await callFalBgRemoval(rawBuffer, imageUrl, apiKey)
    } else if (selectedTier === "replicate") {
      const apiKey = getEffectiveKey(userReplicateToken, process.env.REPLICATE_API_TOKEN, planMode, "Replicate")
      transparentProductBuffer = await callReplicateBgRemoval(rawBuffer, imageUrl, apiKey)
    } else if (selectedTier === "photoroom") {
      const apiKey = getEffectiveKey(userPhotoroomKey, process.env.PHOTOROOM_API_KEY, planMode, "Photoroom")
      transparentProductBuffer = await callPhotoroomBgRemoval(rawBuffer, imageUrl, apiKey)
    } else if (selectedTier === "openai") {
      const apiKey = getEffectiveKey(userOpenaiKey, process.env.OPENAI_API_KEY, planMode, "OpenAI")
      transparentProductBuffer = await callOpenAiStudioPackshot(rawBuffer, customPrompt, openAiModel, openAiQuality, openAiSize, apiKey)
    } else if (selectedTier === "gemini") {
      const apiKey = getEffectiveKey(userGeminiKey, process.env.GEMINI_API_KEY, planMode, "Google Gemini")
      transparentProductBuffer = await callGeminiStudioPackshot(rawBuffer, customPrompt, apiKey)
    } else if (selectedTier === "flux") {
      const isFalModel = fluxModel === "flux-kontext-dev"
      const apiKey = isFalModel
        ? getEffectiveKey(userFalKey, process.env.FAL_KEY, planMode, "Fal.ai")
        : getEffectiveKey(userBflKey, process.env.BFL_API_KEY, planMode, "Black Forest Labs")
      transparentProductBuffer = await callBflDirectStudioPackshot(rawBuffer, customPrompt, fluxModel, imageUrl, apiKey, userFalKey, userBriaKey)
    } else if (selectedTier === "grok") {
      const apiKey = getEffectiveKey(userFalKey, process.env.FAL_KEY, planMode, "Fal.ai (Grok)")
      transparentProductBuffer = await callGrokStudioPackshot(rawBuffer, customPrompt, grokResolution, apiKey)
    } else {
      // Default to Direct Bria AI
      const apiKey = getEffectiveKey(userBriaKey, process.env.BRIA_API_KEY, planMode, "Direct Bria AI")
      transparentProductBuffer = await callDirectBriaBgRemoval(rawBuffer, imageUrl, apiKey)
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

    // 4. Generate & Composite Artificial Contact Shadow if requested
    let finalOutputBuffer: Buffer

    if (shadowMode === "generate") {
      const shadowPng = await generateContactShadow(resizedProductBuffer)

      const shadowedProduct = await compositeContactShadow({
        productBuffer: resizedProductBuffer,
        shadowBuffer: shadowPng,
        width: w,
        height: h,
      })

      const bgRgb = hexToRgb(backgroundColor)
      finalOutputBuffer = await sharp(shadowedProduct)
        .flatten({ background: bgRgb })
        .png()
        .toBuffer()
    } else {
      const bgRgb = hexToRgb(backgroundColor)
      finalOutputBuffer = await sharp(resizedProductBuffer)
        .flatten({ background: bgRgb })
        .png()
        .toBuffer()
    }

    return new NextResponse(finalOutputBuffer as any, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'inline; filename="processed-product.png"',
      },
    })
  } catch (error: any) {
    console.error("AI Background Processing Error:", error)
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred during image processing" },
      { status: 500 }
    )
  }
}
