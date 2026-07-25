"use client"

import * as React from "react"
import { ModelTier, ShadowMode } from "@/lib/modelRegistry"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"

interface BgRemovalPanelProps {
  selectedTier: ModelTier
  onSelectTier: (tier: ModelTier) => void
  shadowMode: ShadowMode
  onChangeShadowMode: (mode: ShadowMode) => void
  backgroundColor: string
  onChangeBackgroundColor: (color: string) => void
  targetWidth: number
  onChangeTargetWidth: (width: number) => void
  targetHeight: number
  onChangeTargetHeight: (height: number) => void
  targetPpi: number
  onChangeTargetPpi: (ppi: number) => void
  fitStrategy: "contain" | "cover" | "stretch"
  onChangeFitStrategy: (fit: "contain" | "cover" | "stretch") => void
  onRunBatch: () => void
  isProcessing: boolean
  imageCount: number
}

export function BgRemovalPanel({
  selectedTier,
  onSelectTier,
  shadowMode,
  onChangeShadowMode,
  backgroundColor,
  onChangeBackgroundColor,
  targetWidth,
  onChangeTargetWidth,
  targetHeight,
  onChangeTargetHeight,
  targetPpi,
  onChangeTargetPpi,
  fitStrategy,
  onChangeFitStrategy,
  onRunBatch,
  isProcessing,
  imageCount,
}: BgRemovalPanelProps) {
  return (
    <div className="border rounded-md p-3 bg-background space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {/* Tier select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Tier:</span>
          <select
            value={selectedTier}
            onChange={(e) => onSelectTier(e.target.value as ModelTier)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="cheapest">Cheapest ($0.0005) - Replicate</option>
            <option value="best_value_fal">Best Value ($0.0015) - Fal Bria 2.0</option>
            <option value="best_value_photoroom">Best Value ($0.0020) - Photoroom</option>
          </select>
        </div>

        {/* HTML Color Picker */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">BG:</span>
          <input
            type="color"
            value={backgroundColor}
            onChange={(e) => onChangeBackgroundColor(e.target.value)}
            className="size-6 cursor-pointer border rounded bg-background p-0"
          />
          <span className="font-mono text-[11px]">{backgroundColor}</span>
        </div>

        {/* Shadow mode select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Shadow:</span>
          <select
            value={shadowMode}
            onChange={(e) => onChangeShadowMode(e.target.value as ShadowMode)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="generate">Generate</option>
            <option value="preserve">Preserve</option>
            <option value="none">None</option>
          </select>
        </div>

        {/* Dimensions & PPI */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">W:</span>
          <Input
            type="number"
            value={targetWidth}
            onChange={(e) => onChangeTargetWidth(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">H:</span>
          <Input
            type="number"
            value={targetHeight}
            onChange={(e) => onChangeTargetHeight(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">PPI:</span>
          <Input
            type="number"
            value={targetPpi}
            onChange={(e) => onChangeTargetPpi(parseInt(e.target.value, 10) || 1)}
            className="w-16 h-7 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Fit:</span>
          <select
            value={fitStrategy}
            onChange={(e) => onChangeFitStrategy(e.target.value as any)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="contain">Contain</option>
            <option value="cover">Cover</option>
            <option value="stretch">Stretch</option>
          </select>
        </div>

        <div className="ml-auto">
          <Button
            size="xs"
            disabled={isProcessing || imageCount === 0}
            onClick={onRunBatch}
          >
            {isProcessing ? (
              <>
                <Loader2 className="size-3 animate-spin mr-1" />
                Processing...
              </>
            ) : (
              `Process AI Removal (${imageCount})`
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
