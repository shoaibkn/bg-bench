"use client"

import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"

import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  FileUploadTrigger,
} from "@/components/ui/file-upload"
import { Upload, X, Loader2, Wand2, Download, Check, AlertCircle, ImageIcon } from "lucide-react"
import Image from "next/image"
import * as React from "react"
import { toast } from "sonner"
import {
  ModelTier,
  ShadowMode,
  OpenAiModel,
  OpenAiQuality,
  OpenAiSize,
  FluxModel,
  GrokResolution,
  getModelInfo,
  DEFAULT_PACKSHOT_PROMPT,
} from "@/lib/modelRegistry"
import { BgRemovalPanel } from "./bg-removal-panel"

export type FitStrategy = "contain" | "cover" | "stretch"

export function ConvexFileUpload() {
  const [isUploading, setIsUploading] = React.useState(false)
  const [processingId, setProcessingId] = React.useState<string | null>(null)
  const [isBatchProcessing, setIsBatchProcessing] = React.useState(false)
  const [isDownloadingAll, setIsDownloadingAll] = React.useState(false)
  const [files, setFiles] = React.useState<File[]>([])

  // AI Pipeline Parameters
  const [selectedTier, setSelectedTier] = React.useState<ModelTier>("bria_direct")
  const [shadowMode, setShadowMode] = React.useState<ShadowMode>("preserve")
  const [openAiModel, setOpenAiModel] = React.useState<OpenAiModel>("gpt-image-2")
  const [openAiQuality, setOpenAiQuality] = React.useState<OpenAiQuality>("medium")
  const [openAiSize, setOpenAiSize] = React.useState<OpenAiSize>("1024x1024")
  const [fluxModel, setFluxModel] = React.useState<FluxModel>("flux-pro-1.0-fill")
  const [grokResolution, setGrokResolution] = React.useState<GrokResolution>("1k")
  const [backgroundColor, setBackgroundColor] = React.useState<string>("#FFFFFF")
  const [prompt, setPrompt] = React.useState<string>(DEFAULT_PACKSHOT_PROMPT)

  // Output Specs
  const [targetWidth, setTargetWidth] = React.useState(1920)
  const [targetHeight, setTargetHeight] = React.useState(1080)
  const [targetPpi, setTargetPpi] = React.useState(300)
  const [fitStrategy, setFitStrategy] = React.useState<FitStrategy>("contain")

  // Query uploaded files and AI background jobs reactively from Convex DB
  const uploadedFiles = useQuery(api.files.listUploadedFiles) || []
  const bgJobs = useQuery(api.bgJobs.listJobs, {}) || []

  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const saveUploadedFile = useMutation(api.files.saveUploadedFile)
  const deleteUploadedFile = useMutation(api.files.deleteUploadedFile)
  const createBgJob = useMutation(api.bgJobs.createJob)
  const updateJobStatus = useMutation(api.bgJobs.updateJobStatus)

  const handleResetPrompt = React.useCallback(() => {
    setPrompt(DEFAULT_PACKSHOT_PROMPT)
    toast.info("Reset prompt to default studio template")
  }, [])

  const onUpload = React.useCallback(
    async (
      filesToUpload: File[],
      {
        onProgress,
        onSuccess,
        onError,
      }: {
        onProgress: (file: File, progress: number) => void
        onSuccess: (file: File) => void
        onError: (file: File, error: Error) => void
      }
    ) => {
      try {
        setIsUploading(true)
        for (const file of filesToUpload) {
          try {
            onProgress(file, 10)
            const postUrl = await generateUploadUrl()
            onProgress(file, 30)

            const result = await fetch(postUrl, {
              method: "POST",
              headers: { "Content-Type": file.type },
              body: file,
            })

            if (!result.ok) throw new Error(`Upload failed (${result.status})`)

            onProgress(file, 70)
            const { storageId } = (await result.json()) as { storageId: Id<"_storage"> }

            await saveUploadedFile({ storageId, name: file.name })

            onProgress(file, 100)
            onSuccess(file)
          } catch (err: any) {
            onError(file, err instanceof Error ? err : new Error("Upload failed"))
            throw err
          }
        }
        toast.success("Uploaded successfully")
      } catch (error: any) {
        toast.error(error.message || "Upload failed")
      } finally {
        setIsUploading(false)
        setFiles([])
      }
    },
    [generateUploadUrl, saveUploadedFile]
  )

  const executeBgRemovalWorkflow = async (fileDoc: (typeof uploadedFiles)[0]) => {
    if (!fileDoc.url) throw new Error("Source image not found")

    const modelInfo = getModelInfo(selectedTier, openAiModel, fluxModel)
    const startTime = Date.now()

    // 1. Create Job record in Convex DB
    const jobId = await createBgJob({
      uploadId: fileDoc._id,
      tier: selectedTier,
      modelId: modelInfo.id,
      shadowMode,
      backgroundColor,
      targetWidth,
      targetHeight,
      targetPpi,
      fitStrategy,
      costEstimate: modelInfo.costPerImage,
    })

    await updateJobStatus({ jobId, status: "processing" })

    try {
      // 2. Fetch original product image blob
      const originalResp = await fetch(fileDoc.url)
      if (!originalResp.ok) throw new Error("Failed to download image from Convex Storage")
      const originalBlob = await originalResp.blob()

      // 3. Prepare FormData for Next.js AI & Sharp processing route
      const formData = new FormData()
      formData.append("file", originalBlob, fileDoc.name)
      if (fileDoc.url) {
        formData.append("imageUrl", fileDoc.url)
      }
      formData.append("tier", selectedTier)
      formData.append("shadowMode", shadowMode)
      formData.append("openAiModel", openAiModel)
      formData.append("openAiQuality", openAiQuality)
      formData.append("openAiSize", openAiSize)
      formData.append("fluxModel", fluxModel)
      formData.append("grokResolution", grokResolution)
      formData.append("prompt", prompt)
      formData.append("backgroundColor", backgroundColor)
      formData.append("targetWidth", targetWidth.toString())
      formData.append("targetHeight", targetHeight.toString())
      formData.append("targetPpi", targetPpi.toString())
      formData.append("fitStrategy", fitStrategy)

      // 4. Call /api/bg-process
      const apiResp = await fetch("/api/bg-process", {
        method: "POST",
        body: formData,
      })

      if (!apiResp.ok) {
        const errJson = await apiResp.json().catch(() => ({}))
        const errorMsg = errJson.error || `Processing failed (${apiResp.status})`

        if (errorMsg.startsWith("MISSING_API_KEY:")) {
          toast.warning("API Key Required", {
            description: errorMsg.replace("MISSING_API_KEY: ", ""),
            duration: 6000,
          })
        }

        throw new Error(errorMsg)
      }

      // Check if server used a fallback model
      const fallbackUsed = apiResp.headers.get("X-Fallback-Used") === "true"
      const fallbackReason = apiResp.headers.get("X-Fallback-Reason")

      if (fallbackUsed && fallbackReason) {
        toast.warning("Fallback Model Used", {
          description: fallbackReason,
          duration: 6000,
        })
      }

      const processedBlob = await apiResp.blob()

      // 5. Store result in Convex Storage
      const postUrl = await generateUploadUrl()
      const uploadResp = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": "image/png" },
        body: processedBlob,
      })

      if (!uploadResp.ok) throw new Error("Failed to store result in Convex Storage")

      const { storageId: resultStorageId } = (await uploadResp.json()) as {
        storageId: Id<"_storage">
      }

      const executionTimeMs = Date.now() - startTime

      // 6. Update Job Status to Completed
      await updateJobStatus({
        jobId,
        status: "completed",
        resultStorageId,
        executionTimeMs,
      })
    } catch (err: any) {
      await updateJobStatus({
        jobId,
        status: "failed",
        error: err.message || "Failed processing",
      })
      throw err
    }
  }

  const handleRunBatchAiRemoval = async () => {
    if (uploadedFiles.length === 0) return

    setIsBatchProcessing(true)
    const modelInfo = getModelInfo(selectedTier, openAiModel, fluxModel)
    toast.info(`Processing ${uploadedFiles.length} image(s) via ${modelInfo.name}...`)

    let successCount = 0
    let errorCount = 0

    for (const fileDoc of uploadedFiles) {
      setProcessingId(fileDoc._id)
      try {
        await executeBgRemovalWorkflow(fileDoc)
        successCount++
      } catch (err) {
        errorCount++
        console.error(`Error processing ${fileDoc.name}:`, err)
      }
    }

    setProcessingId(null)
    setIsBatchProcessing(false)

    if (errorCount === 0) {
      toast.success(`Completed AI removal for all ${successCount} image(s)!`, {
        description: `${modelInfo.name} • Cost: ~$${(modelInfo.costPerImage * successCount).toFixed(4)}`,
      })
    } else {
      toast.warning(`Finished batch: ${successCount} succeeded, ${errorCount} failed`)
    }
  }

  const handleRunSingleAiRemoval = async (fileDoc: (typeof uploadedFiles)[0]) => {
    setProcessingId(fileDoc._id)
    try {
      toast.info(`Processing ${fileDoc.name}...`)
      await executeBgRemovalWorkflow(fileDoc)
      toast.success(`Completed background removal for ${fileDoc.name}`)
    } catch (err: any) {
      if (!err.message?.startsWith("MISSING_API_KEY:")) {
        toast.error(err.message || "Processing failed")
      }
    } finally {
      setProcessingId(null)
    }
  }

  const handleDownloadSingle = async (fileDoc: (typeof uploadedFiles)[0], jobResultUrl?: string | null) => {
    const downloadUrl = jobResultUrl || fileDoc.resizedUrl || fileDoc.url
    if (!downloadUrl) return

    try {
      const resp = await fetch(downloadUrl)
      const blob = await resp.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = jobResultUrl
        ? `processed-${fileDoc.name}`
        : fileDoc.resizedUrl
          ? `resized-${fileDoc.name}`
          : fileDoc.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(objectUrl)
    } catch {
      toast.error("Download failed")
    }
  }

  const handleDownloadAll = async () => {
    if (uploadedFiles.length === 0) return

    setIsDownloadingAll(true)
    for (const fileDoc of uploadedFiles) {
      const latestJob = bgJobs.find((j) => j.uploadId === fileDoc._id && j.status === "completed")
      await handleDownloadSingle(fileDoc, latestJob?.resultUrl)
      await new Promise((res) => setTimeout(res, 200))
    }
    setIsDownloadingAll(false)
    toast.success(`Downloaded ${uploadedFiles.length} file(s)`)
  }

  const handleDelete = async (id: Id<"uploads">, storageId: Id<"_storage">) => {
    try {
      await deleteUploadedFile({ id, storageId })
      toast.success("Deleted")
    } catch {
      toast.error("Delete failed")
    }
  }

  return (
    <div className="space-y-6 text-xs">
      {/* 1. File Upload Dropzone */}
      <FileUpload
        accept="image/*"
        maxFiles={50}
        maxSize={8 * 1024 * 1024}
        onAccept={(acceptedFiles) => setFiles(acceptedFiles)}
        onUpload={onUpload}
        multiple
        disabled={isUploading}
      >
        <FileUploadDropzone className="py-6 border border-dashed rounded-md bg-background text-center">
          <div className="flex flex-col items-center gap-1">
            <Upload className="size-4 text-muted-foreground" />
            <span className="font-medium text-xs">Drag &amp; drop product images or browse</span>
            <span className="text-[11px] text-muted-foreground">Up to 50 files, 8MB max per image</span>
          </div>
          <FileUploadTrigger asChild>
            <Button variant="outline" size="xs" className="mt-2">
              Browse Files
            </Button>
          </FileUploadTrigger>
        </FileUploadDropzone>
        <FileUploadList>
          {files.map((file, index) => (
            <FileUploadItem key={index} value={file}>
              <div className="flex items-center gap-2">
                <FileUploadItemPreview />
                <FileUploadItemMetadata />
                <FileUploadItemDelete asChild>
                  <Button variant="ghost" size="icon" className="size-5">
                    <X className="size-3" />
                  </Button>
                </FileUploadItemDelete>
              </div>
              <FileUploadItemProgress />
            </FileUploadItem>
          ))}
        </FileUploadList>
      </FileUpload>

      {/* 2. AI Background Removal Workflow Panel */}
      <BgRemovalPanel
        selectedTier={selectedTier}
        onSelectTier={setSelectedTier}
        shadowMode={shadowMode}
        onChangeShadowMode={setShadowMode}
        openAiModel={openAiModel}
        onChangeOpenAiModel={setOpenAiModel}
        openAiQuality={openAiQuality}
        onChangeOpenAiQuality={setOpenAiQuality}
        openAiSize={openAiSize}
        onChangeOpenAiSize={setOpenAiSize}
        fluxModel={fluxModel}
        onChangeFluxModel={setFluxModel}
        grokResolution={grokResolution}
        onChangeGrokResolution={setGrokResolution}
        prompt={prompt}
        onChangePrompt={setPrompt}
        onResetPrompt={handleResetPrompt}
        backgroundColor={backgroundColor}
        onChangeBackgroundColor={setBackgroundColor}
        targetWidth={targetWidth}
        onChangeTargetWidth={setTargetWidth}
        targetHeight={targetHeight}
        onChangeTargetHeight={setTargetHeight}
        targetPpi={targetPpi}
        onChangeTargetPpi={setTargetPpi}
        fitStrategy={fitStrategy}
        onChangeFitStrategy={setFitStrategy}
        onRunBatch={handleRunBatchAiRemoval}
        isProcessing={isBatchProcessing}
        imageCount={uploadedFiles.length}
      />

      {/* 3. Uploaded Product Images & AI Job Queue List */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-xs text-foreground">
              Uploaded Images &amp; AI Benchmark Results ({uploadedFiles.length})
            </span>
            <Button
              size="xs"
              variant="outline"
              disabled={isDownloadingAll}
              onClick={handleDownloadAll}
              className="gap-1 text-xs"
            >
              {isDownloadingAll ? <Loader2 className="size-3 animate-spin" /> : <Download className="size-3" />}
              Download All
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uploadedFiles.map((file) => {
              const job = bgJobs.find((j) => j.uploadId === file._id)
              const isSingleProcessing = processingId === file._id

              return (
                <div key={file._id} className="border rounded-lg p-3 space-y-3 bg-background shadow-2xs">
                  <div className="flex items-center justify-between">
                    <p className="truncate font-medium text-xs text-foreground max-w-[200px]" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={isSingleProcessing || job?.status === "processing"}
                        onClick={() => handleRunSingleAiRemoval(file)}
                        className="h-6 text-[10px] gap-1"
                      >
                        {isSingleProcessing ? <Loader2 className="size-2.5 animate-spin" /> : <Wand2 className="size-2.5" />}
                        Process AI
                      </Button>

                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => handleDelete(file._id, file.storageId)}
                        className="h-6 px-1.5 text-[10px] text-destructive hover:text-destructive"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>

                  {/* Side-by-side comparison (Original vs AI Edited Result) */}
                  <div className="grid grid-cols-2 gap-2">
                    {/* Original Image */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium">Original</span>
                      <div className="relative aspect-square w-full rounded border overflow-hidden bg-muted/30">
                        {file.url ? (
                          <Image src={file.url} alt={file.name} fill className="object-cover" />
                        ) : null}
                      </div>
                    </div>

                    {/* AI Result Image */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">AI Result</span>
                        {job?.resultUrl && (
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            onClick={() => handleDownloadSingle(file, job.resultUrl)}
                            className="size-4"
                            title="Download AI Result"
                          >
                            <Download className="size-3" />
                          </Button>
                        )}
                      </div>
                      <div className="relative aspect-square w-full rounded border overflow-hidden bg-muted/30">
                        {job?.resultUrl ? (
                          <Image src={job.resultUrl} alt={`AI Result ${file.name}`} fill className="object-cover" />
                        ) : (
                          <div className="flex flex-col size-full items-center justify-center text-[10px] text-muted-foreground text-center p-2">
                            <ImageIcon className="size-4 mb-1 opacity-50" />
                            Not processed yet
                          </div>
                        )}

                        {/* Status Overlay Badge */}
                        {job && (
                          <div className="absolute top-1 left-1">
                            {job.status === "completed" && (
                              <span className="bg-emerald-500/90 text-white text-[8px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-0.5 backdrop-blur-xs">
                                <Check className="size-2" />
                                Done
                              </span>
                            )}
                            {job.status === "processing" && (
                              <span className="bg-amber-500/90 text-white text-[8px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-0.5 backdrop-blur-xs">
                                <Loader2 className="size-2 animate-spin" />
                                Processing
                              </span>
                            )}
                            {job.status === "failed" && (
                              <span className="bg-rose-500/90 text-white text-[8px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-0.5 backdrop-blur-xs" title={job.error}>
                                <AlertCircle className="size-2" />
                                Failed
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Metadata Bar */}
                  {job && (
                    <div className="text-[10px] text-muted-foreground flex items-center justify-between border-t pt-1.5 font-mono">
                      <span>Provider: {job.tier} ({job.shadowMode})</span>
                      <span>Cost: ${job.costEstimate?.toFixed(4)}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
