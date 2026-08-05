"use client"

import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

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
import { Upload, X, Loader2, Wand2, Download, Check, AlertCircle, ImageIcon, FolderKanban } from "lucide-react"
import Image from "next/image"
import * as React from "react"
import { toast } from "sonner"
import JSZip from "jszip"
import {
  ModelTier,
  ShadowMode,
  OpenAiModel,
  OpenAiQuality,
  OpenAiSize,
  FluxModel,
  GrokResolution,
  ProcessingApproach,
  getDefaultTierForApproach,
  getModelInfo,
  DEFAULT_PACKSHOT_PROMPT,
} from "@/lib/modelRegistry"
import { useWorkbenchStore, FitStrategy } from "@/lib/workbenchStore"
import { BgRemovalPanel } from "./bg-removal-panel"

export function getCategoryNameFromSlug(
  slug: string | undefined,
  categoriesList: Array<{ slug: string; name: string }>
): string {
  if (!slug) return "General Products"
  const found = categoriesList.find((c) => c.slug === slug)
  if (found?.name) return found.name

  switch (slug) {
    case "apparel":
      return "Apparel & Clothing"
    case "footwear":
      return "Footwear & Shoes"
    case "jewelry":
      return "Jewelry & Luxury"
    case "cosmetics":
      return "Cosmetics & Skincare"
    case "electronics":
      return "Electronics & Gadgets"
    case "general":
    default:
      return "General Products"
  }
}

export function ConvexFileUpload() {
  const workbench = useWorkbenchStore()
  const {
    state: {
      approach,
      selectedTier,
      shadowMode,
      openAiModel,
      openAiQuality,
      openAiSize,
      fluxModel,
      grokResolution,
      backgroundColor,
      targetWidth,
      targetHeight,
      targetPpi,
      fitStrategy,
      selectedCategorySlug,
    },
    setApproach,
    setSelectedTier,
    setShadowMode,
    setOpenAiModel,
    setOpenAiQuality,
    setOpenAiSize,
    setFluxModel,
    setGrokResolution,
    setBackgroundColor,
    setTargetWidth,
    setTargetHeight,
    setTargetPpi,
    setFitStrategy,
    setSelectedCategorySlug,
  } = workbench

  const [isUploading, setIsUploading] = React.useState(false)
  const [processingId, setProcessingId] = React.useState<string | null>(null)
  const [isBatchProcessing, setIsBatchProcessing] = React.useState(false)
  const [isDownloadingAll, setIsDownloadingAll] = React.useState(false)
  const [files, setFiles] = React.useState<File[]>([])
  const [prompt, setPrompt] = React.useState<string>(DEFAULT_PACKSHOT_PROMPT)

  // Query uploaded files, AI background jobs, categories, and user API keys reactively from Convex DB
  const uploadedFiles = useQuery(api.files.listUploadedFiles) || []
  const bgJobs = useQuery(api.bgJobs.listJobs, {}) || []
  const userKeysData = useQuery(api.apiKeys.getUserApiKeys)
  const categories = useQuery(api.categories.listCategories) || []

  // Active Category lookup
  const activeCategory = categories.find((c) => c.slug === selectedCategorySlug)

  React.useEffect(() => {
    if (activeCategory?.prompt) {
      setPrompt(activeCategory.prompt)
    }
  }, [selectedCategorySlug, activeCategory?.prompt])

  // Determine effective AI prompt for each fileDoc
  const getEffectivePromptForFile = React.useCallback(
    (fileDoc: (typeof uploadedFiles)[number]) => {
      // 1. If file belongs to currently selected upload category, use prompt state (allows custom edits in prompt textarea)
      if (fileDoc.categoryId && fileDoc.categoryId === selectedCategorySlug) {
        return prompt || activeCategory?.prompt || DEFAULT_PACKSHOT_PROMPT
      }

      // 2. If file belongs to a different category, look up that category's prompt
      if (fileDoc.categoryId) {
        const itemCat = categories.find((c) => c.slug === fileDoc.categoryId)
        if (itemCat?.prompt) {
          return itemCat.prompt
        }
      }

      // 3. Fallback to active workbench prompt state or DEFAULT_PACKSHOT_PROMPT
      return prompt || DEFAULT_PACKSHOT_PROMPT
    },
    [selectedCategorySlug, prompt, activeCategory, categories]
  )

  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const saveUploadedFile = useMutation(api.files.saveUploadedFile)
  const deleteUploadedFile = useMutation(api.files.deleteUploadedFile)
  const createBgJob = useMutation(api.bgJobs.createJob)
  const updateJobStatus = useMutation(api.bgJobs.updateJobStatus)

  const handleResetPrompt = React.useCallback(() => {
    if (activeCategory?.prompt) {
      setPrompt(activeCategory.prompt)
      toast.info(`Reset prompt to ${activeCategory.name} default`)
    } else {
      setPrompt(DEFAULT_PACKSHOT_PROMPT)
      toast.info("Reset prompt to default studio template")
    }
  }, [activeCategory])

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

            const categoryName = getCategoryNameFromSlug(selectedCategorySlug, categories)

            await saveUploadedFile({
              storageId,
              name: file.name,
              categoryId: selectedCategorySlug,
              categoryName,
            })

            onProgress(file, 100)
            onSuccess(file)
          } catch (err: any) {
            onError(file, err instanceof Error ? err : new Error("Upload failed"))
            throw err
          }
        }
      } finally {
        setIsUploading(false)
      }
    },
    [generateUploadUrl, saveUploadedFile, selectedCategorySlug, categories]
  )

  const handleProcess = async (fileDoc: (typeof uploadedFiles)[number]) => {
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
      formData.append("prompt", getEffectivePromptForFile(fileDoc))
      formData.append("backgroundColor", backgroundColor)
      formData.append("targetWidth", targetWidth.toString())
      formData.append("targetHeight", targetHeight.toString())
      formData.append("targetPpi", targetPpi.toString())
      formData.append("fitStrategy", fitStrategy)

      if (userKeysData) {
        formData.append("planMode", userKeysData.planMode || "saas")
        if (userKeysData.falKey) formData.append("userFalKey", userKeysData.falKey)
        if (userKeysData.replicateToken) formData.append("userReplicateToken", userKeysData.replicateToken)
        if (userKeysData.photoroomKey) formData.append("userPhotoroomKey", userKeysData.photoroomKey)
        if (userKeysData.briaKey) formData.append("userBriaKey", userKeysData.briaKey)
        if (userKeysData.openaiKey) formData.append("userOpenaiKey", userKeysData.openaiKey)
        if (userKeysData.geminiKey) formData.append("userGeminiKey", userKeysData.geminiKey)
        if (userKeysData.bflKey) formData.append("userBflKey", userKeysData.bflKey)
      }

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
    let failCount = 0

    for (const fileDoc of uploadedFiles) {
      setProcessingId(fileDoc._id)
      try {
        await handleProcess(fileDoc)
        successCount++
      } catch (err: any) {
        failCount++
        console.error(`Batch item ${fileDoc.name} failed:`, err)
      }
    }

    setProcessingId(null)
    setIsBatchProcessing(false)

    if (failCount === 0) {
      toast.success(`Completed processing all ${successCount} image(s)!`)
    } else {
      toast.warning(`Batch completed: ${successCount} succeeded, ${failCount} failed`)
    }
  }

  const handleDownloadSingle = async (url: string, originalFilename: string) => {
    try {
      const resp = await fetch(url)
      const blob = await resp.blob()
      const blobUrl = URL.createObjectURL(blob)
      const downloadName = originalFilename.startsWith("bg-")
        ? originalFilename
        : `bg-${originalFilename}`

      const a = document.createElement("a")
      a.href = blobUrl
      a.download = downloadName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
      toast.success(`Downloaded ${downloadName}`)
    } catch {
      toast.error("Download failed")
    }
  }

  const handleDownloadAll = async () => {
    const completedJobs = bgJobs.filter(
      (j) => j.status === "completed" && j.resultUrl
    )
    if (completedJobs.length === 0) {
      toast.error("No completed benchmark images available to download")
      return
    }

    setIsDownloadingAll(true)

    try {
      if (completedJobs.length === 1) {
        // Single file download
        const job = completedJobs[0]
        const fileDoc = uploadedFiles.find((f) => f._id === job.uploadId)
        const name = fileDoc ? fileDoc.name : "image.png"
        await handleDownloadSingle(job.resultUrl!, name)
      } else {
        // Multi-file ZIP archive download (client-side, 100% Edge network compatible)
        toast.info(`Preparing ZIP archive for ${completedJobs.length} processed image(s)...`)
        const zip = new JSZip()
        const usedNames = new Set<string>()

        const fetchPromises = completedJobs.map(async (job, i) => {
          if (!job.resultUrl) return null
          const fileDoc = uploadedFiles.find((f) => f._id === job.uploadId)
          const baseName = fileDoc ? fileDoc.name.replace(/\.[^/.]+$/, "") : `asset-${i + 1}`
          const ext = fileDoc?.name.split(".").pop() || "png"

          try {
            const resp = await fetch(job.resultUrl)
            if (!resp.ok) return null
            const arrayBuffer = await resp.arrayBuffer()
            return {
              tier: job.tier || "processed",
              baseName,
              ext,
              arrayBuffer,
            }
          } catch (err) {
            console.error(`Failed to fetch asset for job ${job._id}:`, err)
            return null
          }
        })

        const fetchedAssets = (await Promise.all(fetchPromises)).filter(
          (item): item is NonNullable<typeof item> => item !== null
        )

        if (fetchedAssets.length === 0) {
          throw new Error("Could not fetch any asset files for download")
        }

        for (const asset of fetchedAssets) {
          const rawPrefix = asset.baseName.startsWith("bg-") ? asset.baseName : `bg-${asset.baseName}`
          let filename = `${rawPrefix}.${asset.ext}`
          let counter = 1
          while (usedNames.has(filename)) {
            filename = `${rawPrefix}_${counter}.${asset.ext}`
            counter++
          }
          usedNames.add(filename)
          zip.file(filename, asset.arrayBuffer)
        }

        const zipBlob = await zip.generateAsync({ type: "blob" })
        const blobUrl = URL.createObjectURL(zipBlob)
        const a = document.createElement("a")
        a.href = blobUrl
        a.download = `bg-bench-processed-assets-${Date.now()}.zip`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
        toast.success(`Downloaded ZIP containing ${fetchedAssets.length} processed e-commerce assets!`)
      }
    } catch (err: any) {
      console.error("Batch download failed:", err)
      toast.error(err?.message || "Failed to download processed assets archive")
    } finally {
      setIsDownloadingAll(false)
    }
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
      {/* Category Selection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-4 w-4 text-primary" />
          <span className="font-bold text-xs text-foreground">Upload Category:</span>
          <Select value={selectedCategorySlug} onValueChange={(val) => setSelectedCategorySlug(val)}>
            <SelectTrigger className="w-[240px] h-8">
              <SelectValue placeholder="Select Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.slug} value={cat.slug}>
                  {cat.name} {cat.isUserOverridden ? "(User Default)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-[11px] text-muted-foreground font-medium">
          Active Category: <strong className="text-foreground">{activeCategory?.name || "General Products"}</strong> (AI Prompt loaded)
        </div>
      </div>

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
            <span className="text-[11px] text-muted-foreground">
              Uploading under category: <strong>{activeCategory?.name || "General Products"}</strong>
            </span>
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
        approach={approach}
        onSelectApproach={setApproach}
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
        isProcessing={isBatchProcessing || !!processingId}
        imageCount={uploadedFiles.length}
      />

      {/* 3. Uploaded Product Images & Benchmark Results Feed */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary" /> Uploaded Products ({uploadedFiles.length})
            </h3>
            <Button
              variant="outline"
              size="xs"
              onClick={handleDownloadAll}
              disabled={isDownloadingAll || bgJobs.filter((j) => j.status === "completed").length === 0}
              className="gap-1 font-semibold"
            >
              {isDownloadingAll ? (
                <>
                  <Loader2 className="size-3 animate-spin" /> Downloading...
                </>
              ) : (
                <>
                  <Download className="size-3 text-primary" /> Download All Processed Assets
                </>
              )}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uploadedFiles.map((fileDoc) => {
              const targetSlug = fileDoc.categoryId || selectedCategorySlug
              const categoryDisplayName = getCategoryNameFromSlug(targetSlug, categories)
              const latestJob = bgJobs.find((j) => j.uploadId === fileDoc._id)
              const isThisProcessing = processingId === fileDoc._id || latestJob?.status === "processing"

              return (
                <div
                  key={fileDoc._id}
                  className="p-3.5 rounded-xl border border-border/80 bg-card/60 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-foreground truncate max-w-[200px]" title={fileDoc.name}>
                      {fileDoc.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold border border-primary/20">
                        {categoryDisplayName}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(fileDoc._id, fileDoc.storageId)}
                        className="size-6 text-muted-foreground hover:text-destructive"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* Source Original Image */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-muted-foreground font-medium block">Original Input:</span>
                      <div className="relative aspect-square rounded-lg border bg-background/50 overflow-hidden flex items-center justify-center">
                        {fileDoc.url ? (
                          <Image
                            src={fileDoc.url}
                            alt={fileDoc.name}
                            fill
                            className="object-contain p-1"
                          />
                        ) : (
                          <Loader2 className="size-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                    </div>

                    {/* Result Output Image */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground font-medium">Processed Output:</span>
                        {latestJob?.costEstimate !== undefined && (
                          <span className="text-[10px] text-emerald-500 font-mono font-bold">
                            ${latestJob.costEstimate.toFixed(3)}
                          </span>
                        )}
                      </div>

                      <div className="relative aspect-square rounded-lg border bg-background/50 overflow-hidden flex items-center justify-center">
                        {isThisProcessing ? (
                          <div className="flex flex-col items-center gap-1.5 p-2 text-center">
                            <Loader2 className="size-5 animate-spin text-primary" />
                            <span className="text-[10px] text-muted-foreground animate-pulse">Running AI Model...</span>
                          </div>
                        ) : latestJob?.status === "completed" && latestJob.resultUrl ? (
                          <>
                            <Image
                              src={latestJob.resultUrl}
                              alt="Processed Result"
                              fill
                              className="object-contain p-1"
                            />
                            <button
                              onClick={() => handleDownloadSingle(latestJob.resultUrl!, fileDoc.name)}
                              className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-background/90 text-foreground border shadow-xs hover:bg-primary hover:text-primary-foreground transition-colors"
                              title="Download Image"
                            >
                              <Download className="size-3.5" />
                            </button>
                          </>
                        ) : latestJob?.status === "failed" ? (
                          <div className="flex flex-col items-center gap-1 p-2 text-center text-destructive">
                            <AlertCircle className="size-4" />
                            <span className="text-[10px] line-clamp-2">{latestJob.error || "Failed"}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">Ready to process</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={isThisProcessing}
                      onClick={() => {
                        setProcessingId(fileDoc._id)
                        handleProcess(fileDoc)
                          .then(() => toast.success(`Processed ${fileDoc.name}`))
                          .catch((err) => toast.error(err.message || "Failed"))
                          .finally(() => setProcessingId(null))
                      }}
                      className="w-full font-semibold gap-1.5"
                    >
                      {isThisProcessing ? (
                        <>
                          <Loader2 className="size-3 animate-spin" /> Processing...
                        </>
                      ) : (
                        <>
                          <Wand2 className="size-3 text-primary" /> Process Single Image
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
