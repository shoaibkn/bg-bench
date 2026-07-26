"use client"

import * as React from "react"
import { PipelineOption, ShadowMode, FluxVariant, BackgroundStyle } from "@/lib/modelRegistry"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"

interface BgRemovalPanelProps {
  pipelineOption: PipelineOption
  onSelectPipelineOption: (option: PipelineOption) => void
  fluxVariant: FluxVariant
  onChangeFluxVariant: (variant: FluxVariant) => void
  bgStyle: BackgroundStyle
  onChangeBgStyle: (style: BackgroundStyle) => void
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
  pipelineOption,
  onSelectPipelineOption,
  fluxVariant,
  onChangeFluxVariant,
  bgStyle,
  onChangeBgStyle,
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
        {/* Pipeline Option Select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground font-medium">Pipeline:</span>
          <select
            value={pipelineOption}
            onChange={(e) => onSelectPipelineOption(e.target.value as PipelineOption)}
            className="h-7 text-xs border rounded px-1 bg-background font-medium"
          >
            <option value="option_1_lowest_cost">Option 1 — Lowest Cost (~$0.005–$0.015)</option>
            <option value="option_2_best_value">Option 2 — Best Value (~$0.036)</option>
            <option value="option_3_highest_quality">Option 3 — Highest Quality (~$0.043–$0.058)</option>
          </select>
        </div>

        {/* FLUX Model Toggle inside Option 3 */}
        {pipelineOption === "option_3_highest_quality" && (
          <div className="flex items-center gap-1">
            <span className="text-muted-foreground">FLUX Model:</span>
            <select
              value={fluxVariant}
              onChange={(e) => onChangeFluxVariant(e.target.value as FluxVariant)}
              className="h-7 text-xs border rounded px-1 bg-background"
            >
              <option value="flux_dev">FLUX.1 Dev ($0.025)</option>
              <option value="flux_pro">FLUX.1 Pro ($0.040)</option>
            </select>
          </div>
        )}

        {/* Background Style Select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">BG Style:</span>
          <select
            value={bgStyle}
            onChange={(e) => onChangeBgStyle(e.target.value as BackgroundStyle)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="solid">Solid Color Canvas</option>
            <option value="studio_marble">AI Studio Marble</option>
            <option value="studio_wood">AI Studio Wood</option>
            <option value="studio_podium">AI Studio Podium</option>
            <option value="studio_minimalist">AI Studio Minimalist</option>
          </select>
        </div>

        {/* HTML Color Picker (for solid background style) */}
        {bgStyle === "solid" && (
          <div className="flex items-center gap-1">
            <span className="text-muted-foreground">Color:</span>
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => onChangeBackgroundColor(e.target.value)}
              className="size-6 cursor-pointer border rounded bg-background p-0"
            />
            <span className="font-mono text-[11px]">{backgroundColor}</span>
          </div>
        )}

        {/* Shadow Mode Select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Shadow:</span>
          <select
            value={shadowMode}
            onChange={(e) => onChangeShadowMode(e.target.value as ShadowMode)}
            className="h-7 text-xs border rounded px-1 bg-background"
          >
            <option value="generate">Generate Ground Shadow</option>
            <option value="preserve">Preserve Continuous Alpha</option>
            <option value="none">None (Pure Cutout)</option>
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
              `Process AI Pipeline (${imageCount})`
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
