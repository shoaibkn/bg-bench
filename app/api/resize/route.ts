import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const targetWidth = parseInt(formData.get("targetWidth") as string, 10) || 1920
    const targetHeight = parseInt(formData.get("targetHeight") as string, 10) || 1080
    const targetPpi = parseInt(formData.get("targetPpi") as string, 10) || 300
    const fitStrategy = (formData.get("fitStrategy") as string) || "contain"

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const sharpFit = fitStrategy === "stretch" ? "fill" : (fitStrategy as "contain" | "cover" | "fill")

    const resizedBuffer = await sharp(buffer)
      .resize({
        width: targetWidth,
        height: targetHeight,
        fit: sharpFit,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .withMetadata({ density: targetPpi })
      .png()
      .toBuffer()

    return new NextResponse(new Uint8Array(resizedBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="resized-${file.name}"`,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process image with Sharp" },
      { status: 500 }
    )
  }
}
