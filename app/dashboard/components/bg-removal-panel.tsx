"use client"

import * as React from "react"
import {
  ModelTier,
  ShadowMode,
  OpenAiModel,
  OpenAiQuality,
  OpenAiSize,
  FluxModel,
  GrokResolution,
  MODEL_REGISTRY,
  getModelInfo,
  DEFAULT_PACKSHOT_PROMPT,
} from "@/lib/modelRegistry"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, RotateCcw, AlertTriangle } from "lucide-react"

interface BgRemovalPanelProps {
  selectedTier: ModelTier
  onSelectTier: (tier: ModelTier) => void
  shadowMode: ShadowMode
  onChangeShadowMode: (mode: ShadowMode) => void
  openAiModel: OpenAiModel
  onChangeOpenAiModel: (model: OpenAiModel) => void
  openAiQuality: OpenAiQuality
  onChangeOpenAiQuality: (quality: OpenAiQuality) => void
  openAiSize: OpenAiSize
  onChangeOpenAiSize: (size: OpenAiSize) => void
  fluxModel: FluxModel
  onChangeFluxModel: (model: FluxModel) => void
  grokResolution: GrokResolution
  onChangeGrokResolution: (res: GrokResolution) => void
  prompt: string
  onChangePrompt: (prompt: string) => void
  onResetPrompt: () => void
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
  openAiModel,
  onChangeOpenAiModel,
  openAiQuality,
  onChangeOpenAiQuality,
  openAiSize,
  onChangeOpenAiSize,
  fluxModel,
  onChangeFluxModel,
  grokResolution,
  onChangeGrokResolution,
  prompt,
  onChangePrompt,
  onResetPrompt,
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
  const modelInfo = getModelInfo(selectedTier, openAiModel, fluxModel)
  const isCutoutProvider = modelInfo.category === "cutout"

  // Ensure shadowMode is valid for current provider category
  React.useEffect(() => {
    if (!isCutoutProvider && shadowMode === "preserve") {
      onChangeShadowMode("generate")
    }
  }, [selectedTier, isCutoutProvider, shadowMode, onChangeShadowMode])

  const handleSelectOpenAiSize = (size: OpenAiSize) => {
    onChangeOpenAiSize(size)
  }

  const handleSelectGrokResolution = (res: GrokResolution) => {
    onChangeGrokResolution(res)
  }

  return (
    <div className="space-y-3 rounded-md border bg-background p-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {/* Provider Select */}
        <div className="flex items-center gap-1">
          <span className="font-medium text-muted-foreground">Provider:</span>
          <select
            value={selectedTier}
            onChange={(e) => onSelectTier(e.target.value as ModelTier)}
            className="h-7 rounded border bg-background px-1 text-xs font-medium"
          >
            <optgroup label="Product Cutout Extraction">
              <option value="fal">Fal.ai (BiRefNet) — $0.005</option>
              <option value="replicate">Replicate (RMBG) — $0.018</option>
              <option value="bria_direct">Direct Bria AI (RMBG 2.0) — $0.018</option>
            </optgroup>
            <optgroup label="AI Studio Relighting">
              <option value="grok">xAI Grok Imagine Image Edit — $0.022</option>
              <option value="photoroom">Photoroom Studio API — $0.100</option>
              <option value="gemini">Google Gemini 2.5 Studio AI — $0.060</option>
              <option value="openai">OpenAI GPT Image Studio AI</option>
              <option value="flux">Direct Black Forest Labs FLUX AI</option>
            </optgroup>
          </select>
        </div>

        {/* OpenAI Sub-Model Dropdown */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1">
            <span className="font-medium text-muted-foreground">Model:</span>
            <select
              value={openAiModel}
              onChange={(e) => onChangeOpenAiModel(e.target.value as OpenAiModel)}
              className="h-7 rounded border bg-background px-1 text-xs font-medium"
            >
              <option value="gpt-image-1-mini">GPT Image 1 Mini — $0.020</option>
              <option value="gpt-image-1.5">GPT Image 1.5 — $0.040</option>
              <option value="gpt-image-2">GPT Image 2 — $0.060</option>
            </select>
          </div>
        )}

        {/* FLUX Sub-Model Dropdown */}
        {selectedTier === "flux" && (
          <div className="flex items-center gap-1">
            <span className="font-medium text-muted-foreground">Model:</span>
            <select
              value={fluxModel}
              onChange={(e) => onChangeFluxModel(e.target.value as FluxModel)}
              className="h-7 rounded border bg-background px-1 text-xs font-medium"
            >
              <option value="flux-pro-1.0-fill">FLUX Inpainting (Product Preservation) — $0.050</option>
              <option value="flux-pro-1.1">FLUX 1.1 Pro — $0.040</option>
              <option value="flux-pro-1.1-ultra">FLUX 1.1 Pro Ultra — $0.060</option>
              <option value="flux-dev">FLUX Dev — $0.025</option>
            </select>
          </div>
        )}

        {/* Grok AI Resolution Dropdown */}
        {selectedTier === "grok" && (
          <div className="flex items-center gap-1">
            <span className="font-medium text-muted-foreground">AI Res:</span>
            <select
              value={grokResolution}
              onChange={(e) => handleSelectGrokResolution(e.target.value as GrokResolution)}
              className="h-7 rounded border bg-background px-1 text-xs font-medium"
            >
              <option value="1k">1k (1024 × 1024) — $0.022</option>
              <option value="2k">2k (2048 × 2048) — $0.022</option>
            </select>
          </div>
        )}

        {/* OpenAI Quality Dropdown */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1">
            <span className="font-medium text-muted-foreground">Quality:</span>
            <select
              value={openAiQuality}
              onChange={(e) => onChangeOpenAiQuality(e.target.value as OpenAiQuality)}
              className="h-7 rounded border bg-background px-1 text-xs font-medium"
            >
              <option value="low">Low (Fast)</option>
              <option value="medium">Medium (Standard)</option>
              <option value="high">High (HD Detail)</option>
            </select>
          </div>
        )}

        {/* OpenAI Resolution Dropdown */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1">
            <span className="font-medium text-muted-foreground">AI Res:</span>
            <select
              value={openAiSize}
              onChange={(e) => handleSelectOpenAiSize(e.target.value as OpenAiSize)}
              className="h-7 rounded border bg-background px-1 text-xs font-medium"
            >
              <option value="1024x1024">1024 × 1024 (Square 1:1)</option>
              <option value="1792x1024">1792 × 1024 (Landscape 16:9)</option>
              <option value="1024x1792">1024 × 1792 (Portrait 9:16)</option>
              <option value="512x512">512 × 512 (Compact 1:1)</option>
            </select>
          </div>
        )}

        {/* HTML Color Picker */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">BG:</span>
          <input
            type="color"
            value={backgroundColor}
            onChange={(e) => onChangeBackgroundColor(e.target.value)}
            className="size-6 cursor-pointer rounded border bg-background p-0"
          />
          <span className="font-mono text-[11px]">{backgroundColor}</span>
        </div>

        {/* Shadow Mode Select */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Shadow:</span>
          <select
            value={shadowMode}
            onChange={(e) => onChangeShadowMode(e.target.value as ShadowMode)}
            className="h-7 rounded border bg-background px-1 text-xs font-medium"
          >
            {isCutoutProvider ? (
              <>
                <option value="preserve">Preserve Continuous Shadow (Alpha)</option>
                <option value="generate">Generated Ground Shadow (Alpha)</option>
                <option value="none">None (Pure Cutout)</option>
              </>
            ) : (
              <>
                <option value="generate">AI Generated Studio Shadow</option>
                <option value="none">None (Clean Background)</option>
              </>
            )}
          </select>
        </div>

        {/* Dimensions & PPI */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">W:</span>
          <Input
            type="number"
            value={targetWidth}
            onChange={(e) =>
              onChangeTargetWidth(parseInt(e.target.value, 10) || 1)
            }
            className="h-7 w-16 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">H:</span>
          <Input
            type="number"
            value={targetHeight}
            onChange={(e) =>
              onChangeTargetHeight(parseInt(e.target.value, 10) || 1)
            }
            className="h-7 w-16 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">PPI:</span>
          <Input
            type="number"
            value={targetPpi}
            onChange={(e) =>
              onChangeTargetPpi(parseInt(e.target.value, 10) || 1)
            }
            className="h-7 w-16 text-xs"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Fit:</span>
          <select
            value={fitStrategy}
            onChange={(e) => onChangeFitStrategy(e.target.value as any)}
            className="h-7 rounded border bg-background px-1 text-xs"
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
                <Loader2 className="mr-1 size-3 animate-spin" />
                Processing...
              </>
            ) : (
              `Process via ${modelInfo.name} (${imageCount})`
            )}
          </Button>
        </div>
      </div>

      {/* Warning Banner for Synthetic Generated Alpha Ground Shadow */}
      {isCutoutProvider && shadowMode === "generate" && (
        <div className="flex items-center gap-1.5 rounded border border-amber-500/20 bg-amber-500/10 p-2 text-[11px] text-amber-700 dark:text-amber-400">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span>
            <strong>Warning:</strong> Generated Alpha Ground Shadow is a synthetic 2D floor projection calculated locally from sole contact points.
          </span>
        </div>
      )}

      {/* AI Packshot Prompt Editor for Generative Studio Providers */}
      {!isCutoutProvider && (
        <div className="mt-2 space-y-1.5 border-t pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              AI Studio Packshot Prompt ({modelInfo.name}):
            </span>
            <Button
              size="xs"
              variant="ghost"
              onClick={onResetPrompt}
              className="h-5 gap-1 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
              title="Reset to Default Studio Prompt"
            >
              <RotateCcw className="size-2.5" />
              Reset to Default Prompt
            </Button>
          </div>
          <textarea
            value={prompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            rows={6}
            className="w-full resize-y rounded border bg-background p-2 font-mono text-[11px] leading-relaxed focus:outline-hidden"
            placeholder={DEFAULT_PACKSHOT_PROMPT}
          />
        </div>
      )}
    </div>
  )
}
