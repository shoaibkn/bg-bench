"use client"

import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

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
import { Upload, X, Loader2 } from "lucide-react"
import Image from "next/image"
import * as React from "react"
import { toast } from "sonner"

export type FitStrategy = "contain" | "cover" | "stretch"

export function ConvexFileUpload() {
  const [isUploading, setIsUploading] = React.useState(false)
  const [processingId, setProcessingId] = React.useState<string | null>(null)
  const [isResizingAll, setIsResizingAll] = React.useState(false)
  const [isDownloadingAll, setIsDownloadingAll] = React.useState(false)
  const [resizeProgress, setResizeProgress] = React.useState({ completed: 0, total: 0 })
  const [files, setFiles] = React.useState<File[]>([])

  // Settings state for Sharp resize options
  const [targetWidth, setTargetWidth] = React.useState(1920)
  const [targetHeight, setTargetHeight] = React.useState(1080)
  const [targetPpi, setTargetPpi] = React.useState(300)
  const [fitStrategy, setFitStrategy] = React.useState<FitStrategy>("contain")

  // Load default settings from localStorage if saved
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("bg-bench-image-settings")
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed.targetWidth) setTargetWidth(parsed.targetWidth)
          if (parsed.targetHeight) setTargetHeight(parsed.targetHeight)
          if (parsed.targetPpi) setTargetPpi(parsed.targetPpi)
          if (parsed.fitStrategy) setFitStrategy(parsed.fitStrategy)
        } catch {
          // ignore fallback
        }
      }
    }
  }, [])

  // Query uploaded files reactively from Convex DB
  const uploadedFiles = useQuery(api.files.listUploadedFiles) || []

  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const saveUploadedFile = useMutation(api.files.saveUploadedFile)
  const deleteUploadedFile = useMutation(api.files.deleteUploadedFile)
  const updateResizedResult = useMutation(api.files.updateResizedResult)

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

  const processSingleImage = async (fileDoc: (typeof uploadedFiles)[0]) => {
    if (!fileDoc.url) throw new Error("Image URL not available")

    const originalResp = await fetch(fileDoc.url)
    if (!originalResp.ok) throw new Error("Download failed")
    const originalBlob = await originalResp.blob()

    const formData = new FormData()
    formData.append("file", originalBlob, fileDoc.name)
    formData.append("targetWidth", targetWidth.toString())
    formData.append("targetHeight", targetHeight.toString())
    formData.append("targetPpi", targetPpi.toString())
    formData.append("fitStrategy", fitStrategy)

    const apiResp = await fetch("/api/resize", { method: "POST", body: formData })
    if (!apiResp.ok) {
      const errJson = await apiResp.json().catch(() => ({}))
      throw new Error(errJson.error || "Processing failed")
    }

    const resizedBlob = await apiResp.blob()

    const postUrl = await generateUploadUrl()
    const uploadResp = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": "image/png" },
      body: resizedBlob,
    })

    if (!uploadResp.ok) throw new Error("Storage failed")

    const { storageId: resizedStorageId } = (await uploadResp.json()) as {
      storageId: Id<"_storage">
    }

    await updateResizedResult({
      id: fileDoc._id,
      resizedStorageId,
      targetWidth,
      targetHeight,
      targetPpi,
      fitStrategy,
    })
  }

  const handleResizeWithSharp = async (fileDoc: (typeof uploadedFiles)[0]) => {
    setProcessingId(fileDoc._id)
    try {
      await processSingleImage(fileDoc)
      toast.success("Resized")
    } catch (err: any) {
      toast.error(err.message || "Resize failed")
    } finally {
      setProcessingId(null)
    }
  }

  const handleResizeAll = async () => {
    if (uploadedFiles.length === 0) return
    setIsResizingAll(true)
    setResizeProgress({ completed: 0, total: uploadedFiles.length })

    let success = 0
    for (let i = 0; i < uploadedFiles.length; i++) {
      const fileDoc = uploadedFiles[i]
      setProcessingId(fileDoc._id)
      try {
        await processSingleImage(fileDoc)
        success++
      } catch {
        // error
      } finally {
        setResizeProgress({ completed: i + 1, total: uploadedFiles.length })
      }
    }

    setProcessingId(null)
    setIsResizingAll(false)
    toast.success(`Resized ${success} of ${uploadedFiles.length}`)
  }

  const handleDownloadSingle = async (fileDoc: (typeof uploadedFiles)[0]) => {
    const downloadUrl = fileDoc.resizedUrl || fileDoc.url
    if (!downloadUrl) return

    try {
      const resp = await fetch(downloadUrl)
      const blob = await resp.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = fileDoc.resizedUrl
        ? `resized-${fileDoc.targetWidth || targetWidth}x${fileDoc.targetHeight || targetHeight}-${fileDoc.name}`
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
    const downloadableFiles = uploadedFiles.filter((f) => f.resizedUrl || f.url)
    if (downloadableFiles.length === 0) return

    setIsDownloadingAll(true)
    for (const fileDoc of downloadableFiles) {
      await handleDownloadSingle(fileDoc)
      await new Promise((res) => setTimeout(res, 200))
    }
    setIsDownloadingAll(false)
    toast.success(`Downloaded ${downloadableFiles.length} file(s)`)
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
      {/* Basic File Dropzone */}
      <FileUpload
        accept="image/*"
        maxFiles={8}
        maxSize={4 * 1024 * 1024}
        onAccept={(acceptedFiles) => setFiles(acceptedFiles)}
        onUpload={onUpload}
        multiple
        disabled={isUploading}
      >
        <FileUploadDropzone className="py-6 border border-dashed rounded-md bg-background text-center">
          <div className="flex flex-col items-center gap-1">
            <Upload className="size-4 text-muted-foreground" />
            <span>Drop images or click browse</span>
          </div>
          <FileUploadTrigger asChild>
            <Button variant="outline" size="xs" className="mt-2">
              Browse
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

      {/* Simple Inline Settings Bar */}
      <div className="flex flex-wrap items-center gap-3 p-3 border rounded-md bg-background">
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">W:</span>
          <Input
            type="number"
            value={targetWidth}
            onChange={(e) => setTargetWidth(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">H:</span>
          <Input
            type="number"
            value={targetHeight}
            onChange={(e) => setTargetHeight(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">PPI:</span>
          <Input
            type="number"
            value={targetPpi}
            onChange={(e) => setTargetPpi(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Fit:</span>
          <select
            value={fitStrategy}
            onChange={(e) => setFitStrategy(e.target.value as FitStrategy)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="contain">Contain</option>
            <option value="cover">Cover</option>
            <option value="stretch">Stretch</option>
          </select>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            size="xs"
            variant="outline"
            disabled={isDownloadingAll || uploadedFiles.length === 0}
            onClick={handleDownloadAll}
          >
            {isDownloadingAll ? <Loader2 className="size-3 animate-spin" /> : "Download All"}
          </Button>

          <Button
            size="xs"
            disabled={isResizingAll || uploadedFiles.length === 0}
            onClick={handleResizeAll}
          >
            {isResizingAll ? (
              <>
                <Loader2 className="size-3 animate-spin mr-1" />
                {resizeProgress.completed}/{resizeProgress.total}
              </>
            ) : (
              "Resize All"
            )}
          </Button>
        </div>
      </div>

      {/* Simple Image List Grid */}
      {uploadedFiles.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {uploadedFiles.map((file) => {
            const displayUrl = file.resizedUrl || file.url
            const isProcessing = processingId === file._id

            return (
              <div key={file._id} className="border rounded p-2 flex flex-col gap-2 bg-background">
                <div className="relative aspect-square w-full bg-muted rounded overflow-hidden">
                  {displayUrl ? (
                    <Image src={displayUrl} alt={file.name} fill className="object-cover" />
                  ) : null}
                </div>

                <div className="space-y-1">
                  <p className="truncate font-medium text-[11px]" title={file.name}>
                    {file.name}
                  </p>

                  <p className="text-[10px] text-muted-foreground">
                    {file.resizedUrl
                      ? `${file.targetWidth}×${file.targetHeight} @ ${file.targetPpi}PPI`
                      : "Original"}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t pt-1.5 gap-1">
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={isProcessing || isResizingAll}
                    onClick={() => handleResizeWithSharp(file)}
                    className="h-6 px-1 text-[10px]"
                  >
                    {isProcessing ? <Loader2 className="size-3 animate-spin" /> : "Resize"}
                  </Button>

                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => handleDownloadSingle(file)}
                    className="h-6 px-1 text-[10px]"
                  >
                    Download
                  </Button>

                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => handleDelete(file._id, file.storageId)}
                    className="h-6 px-1 text-[10px] text-destructive hover:text-destructive"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
