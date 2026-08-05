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
  ProcessingApproach,
  MODEL_REGISTRY,
  getModelInfo,
  DEFAULT_PACKSHOT_PROMPT,
} from "@/lib/modelRegistry"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, RotateCcw, AlertTriangle, Sparkles, Target, Palette, Star } from "lucide-react"

interface BgRemovalPanelProps {
  approach: ProcessingApproach
  onSelectApproach: (approach: ProcessingApproach) => void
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
  approach,
  onSelectApproach,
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
  const isCutoutProvider = approach === "deterministic"

  // Ensure shadowMode is valid for current provider category
  React.useEffect(() => {
    if (!isCutoutProvider && shadowMode === "preserve") {
      onChangeShadowMode("generate")
    }
  }, [selectedTier, isCutoutProvider, shadowMode, onChangeShadowMode])

  return (
    <div className="space-y-4 rounded-xl border bg-card/80 p-4 text-xs shadow-sm">
      {/* Top-Level Approach Selection Toggle */}
      <div className="p-3.5 rounded-xl border border-border/80 bg-background/50 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Processing Approach Mode
          </span>
          <span className="text-[10px] text-muted-foreground font-medium">
            Choose computer vision extraction vs generative AI studio
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectApproach("deterministic")}
            className={`p-3 rounded-lg border text-left transition-all ${
              approach === "deterministic"
                ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                : "border-border/60 bg-background/50 hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between pb-1">
              <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-emerald-500" /> 🎯 Deterministic AI Extraction
              </span>
              {approach === "deterministic" && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[9px] font-bold border border-emerald-500/20">
                  Active
                </span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground leading-snug">
              Computer-vision transparency mask extraction. 0% hallucination, preserves exact product edges & natural shadows.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectApproach("generative")}
            className={`p-3 rounded-lg border text-left transition-all ${
              approach === "generative"
                ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                : "border-border/60 bg-background/50 hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between pb-1">
              <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-purple-500" /> 🎨 Full AI Generative Studio
              </span>
              {approach === "generative" && (
                <span className="px-1.5 py-0.5 rounded-full bg-purple-500/10 text-purple-500 text-[9px] font-bold border border-purple-500/20">
                  Active
                </span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground leading-snug">
              Prompt-guided background replacement, studio packshot generation, and e-commerce relighting.
            </p>
          </button>
        </div>
      </div>

      {/* Model Controls Bar */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        {/* Provider Select (shadcn) */}
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-muted-foreground">Provider:</span>
          <Select value={selectedTier} onValueChange={(val) => onSelectTier(val as ModelTier)}>
            <SelectTrigger className="w-[260px] h-8">
              <SelectValue placeholder="Select Provider" />
            </SelectTrigger>
            <SelectContent>
              {approach === "deterministic" ? (
                <SelectGroup>
                  <SelectLabel>Deterministic Computer Vision Extraction</SelectLabel>
                  <SelectItem value="bria_direct">Direct Bria AI (RMBG 2.0) — $0.018</SelectItem>
                  <SelectItem value="fal">Fal.ai (BiRefNet) — $0.005</SelectItem>
                  <SelectItem value="replicate">Replicate (RMBG) — $0.018</SelectItem>
                </SelectGroup>
              ) : (
                <SelectGroup>
                  <SelectLabel>AI Generative Studio Relighting</SelectLabel>
                  <SelectItem value="flux" className="font-semibold text-amber-500 dark:text-amber-400">
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
                      Fal.ai FLUX Kontext Dev (Recommended) — $0.025
                    </span>
                  </SelectItem>
                  <SelectItem value="grok">xAI Grok Imagine Image Edit — $0.022</SelectItem>
                  <SelectItem value="photoroom">Photoroom Studio API — $0.100</SelectItem>
                  <SelectItem value="gemini">Google Gemini 2.5 Studio AI — $0.060</SelectItem>
                  <SelectItem value="openai">OpenAI GPT Image Studio AI</SelectItem>
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* OpenAI Sub-Model Dropdown (shadcn) */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-muted-foreground">Model:</span>
            <Select value={openAiModel} onValueChange={(val) => onChangeOpenAiModel(val as OpenAiModel)}>
              <SelectTrigger className="w-[200px] h-8">
                <SelectValue placeholder="Select OpenAI Model" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gpt-image-1-mini">GPT Image 1 Mini — $0.020</SelectItem>
                <SelectItem value="gpt-image-1.5">GPT Image 1.5 — $0.040</SelectItem>
                <SelectItem value="gpt-image-2">GPT Image 2 — $0.060</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* FLUX Sub-Model Dropdown (shadcn) */}
        {selectedTier === "flux" && (
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-muted-foreground">Model:</span>
            <Select value={fluxModel} onValueChange={(val) => onChangeFluxModel(val as FluxModel)}>
              <SelectTrigger className="w-[310px] h-8">
                <SelectValue placeholder="Select FLUX Model" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flux-kontext-dev" className="font-semibold text-amber-500 dark:text-amber-400">
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
                    Fal.ai FLUX Kontext Dev (Recommended) — $0.025
                  </span>
                </SelectItem>
                <SelectItem value="flux-pro-1.0-fill">Direct BFL FLUX Inpainting — $0.050</SelectItem>
                <SelectItem value="flux-pro-1.1">Direct BFL FLUX 1.1 Pro — $0.040</SelectItem>
                <SelectItem value="flux-pro-1.1-ultra">Direct BFL FLUX 1.1 Pro Ultra — $0.060</SelectItem>
                <SelectItem value="flux-dev">Direct BFL FLUX Dev — $0.025</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Grok AI Resolution Dropdown (shadcn) */}
        {selectedTier === "grok" && (
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-muted-foreground">AI Res:</span>
            <Select value={grokResolution} onValueChange={(val) => onChangeGrokResolution(val as GrokResolution)}>
              <SelectTrigger className="w-[180px] h-8">
                <SelectValue placeholder="Resolution" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1k">1k (1024 × 1024) — $0.022</SelectItem>
                <SelectItem value="2k">2k (2048 × 2048) — $0.022</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* OpenAI Quality Dropdown (shadcn) */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-muted-foreground">Quality:</span>
            <Select value={openAiQuality} onValueChange={(val) => onChangeOpenAiQuality(val as OpenAiQuality)}>
              <SelectTrigger className="w-[140px] h-8">
                <SelectValue placeholder="Quality" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low (Fast)</SelectItem>
                <SelectItem value="medium">Medium (Standard)</SelectItem>
                <SelectItem value="high">High (HD Detail)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* OpenAI Resolution Dropdown (shadcn) */}
        {selectedTier === "openai" && (
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-muted-foreground">AI Res:</span>
            <Select value={openAiSize} onValueChange={(val) => onChangeOpenAiSize(val as OpenAiSize)}>
              <SelectTrigger className="w-[190px] h-8">
                <SelectValue placeholder="AI Size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1024x1024">1024 × 1024 (Square 1:1)</SelectItem>
                <SelectItem value="1792x1024">1792 × 1024 (Landscape 16:9)</SelectItem>
                <SelectItem value="1024x1792">1024 × 1792 (Portrait 9:16)</SelectItem>
                <SelectItem value="512x512">512 × 512 (Compact 1:1)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* HTML Color Picker */}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground font-medium">BG:</span>
          <input
            type="color"
            value={backgroundColor}
            onChange={(e) => onChangeBackgroundColor(e.target.value)}
            className="size-6 cursor-pointer rounded border bg-background p-0"
          />
          <span className="font-mono text-[11px]">{backgroundColor}</span>
        </div>

        {/* Shadow Mode Select (shadcn) */}
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground font-medium">Shadow:</span>
          <Select value={shadowMode} onValueChange={(val) => onChangeShadowMode(val as ShadowMode)}>
            <SelectTrigger className="w-[230px] h-8">
              <SelectValue placeholder="Shadow Mode" />
            </SelectTrigger>
            <SelectContent>
              {isCutoutProvider ? (
                <>
                  <SelectItem value="preserve">Preserve Continuous Shadow (Alpha)</SelectItem>
                  <SelectItem value="generate">Generated Ground Shadow (Alpha)</SelectItem>
                  <SelectItem value="none">None (Pure Cutout)</SelectItem>
                </>
              ) : (
                <>
                  <SelectItem value="generate">AI Generated Studio Shadow</SelectItem>
                  <SelectItem value="none">None (Clean Background)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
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
            className="h-8 w-16 text-xs"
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
            className="h-8 w-16 text-xs"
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
            className="h-8 w-16 text-xs"
          />
        </div>

        {/* Fit Strategy Select (shadcn) */}
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground font-medium">Fit:</span>
          <Select value={fitStrategy} onValueChange={(val) => onChangeFitStrategy(val as any)}>
            <SelectTrigger className="w-[100px] h-8">
              <SelectValue placeholder="Fit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="contain">Contain</SelectItem>
              <SelectItem value="cover">Cover</SelectItem>
              <SelectItem value="stretch">Stretch</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto">
          <Button
            size="xs"
            disabled={isProcessing || imageCount === 0}
            onClick={onRunBatch}
            className="font-semibold h-8 px-3"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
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
            rows={5}
            className="w-full resize-y rounded-lg border border-input bg-background p-2.5 font-mono text-[11px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder={DEFAULT_PACKSHOT_PROMPT}
          />
        </div>
      )}
    </div>
  )
}
