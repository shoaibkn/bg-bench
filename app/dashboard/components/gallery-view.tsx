"use client"

import { useState } from "react"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import {
  Images,
  Download,
  Trash2,
  ExternalLink,
  Layers,
  Clock,
  DollarSign,
  Maximize2,
  Sparkles,
  CheckCircle2,
} from "lucide-react"

export default function GalleryView() {
  const jobs = useQuery(api.bgJobs.listJobs, {}) || []
  const deleteJob = useMutation(api.bgJobs.deleteJob)
  const completedJobs = jobs.filter((j) => j.status === "completed" && j.resultUrl)
  const [selectedJob, setSelectedJob] = useState<any | null>(null)

  const handleDelete = async (jobId: any) => {
    if (confirm("Are you sure you want to delete this result?")) {
      await deleteJob({ jobId })
      if (selectedJob?._id === jobId) setSelectedJob(null)
    }
  }

  if (completedJobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border bg-card/40 space-y-4 my-8">
        <div className="p-4 rounded-full bg-primary/10 text-primary">
          <Images className="h-8 w-8" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h3 className="text-lg font-bold text-foreground">No Processed Assets Yet</h3>
          <p className="text-xs text-muted-foreground">
            Run your first background removal or shadow generation in the Workbench tab to populate your gallery.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl border border-border/80 bg-card/60 backdrop-blur">
        <div>
          <h2 className="text-xl font-bold text-foreground">Processed Asset Gallery</h2>
          <p className="text-xs text-muted-foreground">
            Visual archive of transparent PNG output assets, PPI density, and fractional-cent costs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-semibold text-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>{completedJobs.length} Completed Outputs</span>
          </div>
        </div>
      </div>

      {/* Grid of Results */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {completedJobs.map((job) => (
          <div
            key={job._id}
            className="group relative rounded-2xl border border-border/80 bg-card/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
          >
            {/* Checkerboard Image Container */}
            <div className="relative aspect-square w-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)] flex items-center justify-center p-4 overflow-hidden border-b border-border/60">
              <img
                src={job.resultUrl || undefined}
                alt={`Result ${job._id}`}
                className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
              />

              {/* Badges Over Image */}
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-background/90 text-foreground border border-border backdrop-blur shadow-sm">
                  {job.modelId}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 backdrop-blur shadow-sm flex items-center gap-0.5">
                  <DollarSign className="h-3 w-3" />
                  {job.costEstimate ? `$${job.costEstimate.toFixed(4)}` : "Free"}
                </span>
              </div>

              {/* Action Overlay */}
              <div className="absolute inset-0 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedJob(job)}
                  className="gap-1 text-xs font-semibold"
                >
                  <Maximize2 className="h-3.5 w-3.5" /> Preview
                </Button>
                <a
                  href={job.resultUrl || undefined}
                  download={`bg-bench-${job._id}.png`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm" className="gap-1 text-xs font-semibold">
                    <Download className="h-3.5 w-3.5" /> Save
                  </Button>
                </a>
              </div>
            </div>

            {/* Footer Metadata */}
            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  <span>{job.targetWidth}×{job.targetHeight} px</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>{job.targetPpi} PPI Density</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-blue-500" />
                  <span>{job.executionTimeMs ? `${(job.executionTimeMs / 1000).toFixed(2)}s` : "N/A"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="capitalize text-[11px] font-semibold text-foreground">
                    Shadow: {job.shadowMode}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-border/40 flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground">
                  {new Date(job._creationTime).toLocaleDateString()}
                </span>
                <button
                  onClick={() => handleDelete(job._id)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1"
                  title="Delete result"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-foreground">High-Res Output Inspector</h3>
                <p className="text-xs text-muted-foreground">
                  Model: {selectedJob.modelId} • {selectedJob.targetWidth}×{selectedJob.targetHeight} px @ {selectedJob.targetPpi} PPI
                </p>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-muted-foreground hover:text-foreground font-bold p-2"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-auto bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)] flex items-center justify-center min-h-[300px]">
              <img
                src={selectedJob.resultUrl || undefined}
                alt="High Res Result"
                className="max-h-[60vh] object-contain rounded-lg shadow-lg"
              />
            </div>

            <div className="p-4 border-t border-border bg-card/60 flex items-center justify-between">
              <span className="text-xs text-emerald-500 font-bold">
                Estimated Cost: ${selectedJob.costEstimate?.toFixed(4)}
              </span>
              <a
                href={selectedJob.resultUrl || undefined}
                download={`bg-bench-${selectedJob._id}.png`}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" className="gap-1.5 font-semibold">
                  <Download className="h-4 w-4" /> Download High-Res PNG
                </Button>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
