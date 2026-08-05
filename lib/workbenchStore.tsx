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
  getDefaultTierForApproach,
} from "./modelRegistry"

export type FitStrategy = "contain" | "cover" | "stretch"

export interface WorkbenchState {
  selectedCategorySlug: string
  approach: ProcessingApproach
  selectedTier: ModelTier
  shadowMode: ShadowMode
  openAiModel: OpenAiModel
  openAiQuality: OpenAiQuality
  openAiSize: OpenAiSize
  fluxModel: FluxModel
  grokResolution: GrokResolution
  backgroundColor: string
  targetWidth: number
  targetHeight: number
  targetPpi: number
  fitStrategy: FitStrategy
}

export const DEFAULT_WORKBENCH_STATE: WorkbenchState = {
  selectedCategorySlug: "general",
  approach: "deterministic",
  selectedTier: "bria_direct",
  shadowMode: "preserve",
  openAiModel: "gpt-image-2",
  openAiQuality: "medium",
  openAiSize: "1024x1024",
  fluxModel: "flux-kontext-dev",
  grokResolution: "1k",
  backgroundColor: "#FFFFFF",
  targetWidth: 1920,
  targetHeight: 1080,
  targetPpi: 300,
  fitStrategy: "contain",
}

const LOCAL_STORAGE_KEY = "bg_bench_workbench_state_v1"

interface WorkbenchContextType {
  state: WorkbenchState
  isHydrated: boolean
  setSelectedCategorySlug: (slug: string) => void
  setApproach: (approach: ProcessingApproach) => void
  setSelectedTier: (tier: ModelTier) => void
  setShadowMode: (mode: ShadowMode) => void
  setOpenAiModel: (model: OpenAiModel) => void
  setOpenAiQuality: (quality: OpenAiQuality) => void
  setOpenAiSize: (size: OpenAiSize) => void
  setFluxModel: (model: FluxModel) => void
  setGrokResolution: (res: GrokResolution) => void
  setBackgroundColor: (color: string) => void
  setTargetWidth: (width: number) => void
  setTargetHeight: (height: number) => void
  setTargetPpi: (ppi: number) => void
  setFitStrategy: (strategy: FitStrategy) => void
  resetWorkbenchState: () => void
}

const WorkbenchContext = React.createContext<WorkbenchContextType | undefined>(undefined)

export function WorkbenchProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<WorkbenchState>(DEFAULT_WORKBENCH_STATE)
  const [isHydrated, setIsHydrated] = React.useState(false)

  // Load state from localStorage on initial client mount
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WorkbenchState>
        setState((prev) => ({ ...prev, ...parsed }))
      }
    } catch (err) {
      console.warn("Failed to load workbench state from localStorage:", err)
    } finally {
      setIsHydrated(true)
    }
  }, [])

  // Persist state updates to localStorage
  const updateState = React.useCallback((updater: (prev: WorkbenchState) => WorkbenchState) => {
    setState((prev) => {
      const next = updater(prev)
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next))
      } catch (err) {
        console.warn("Failed to save workbench state to localStorage:", err)
      }
      return next
    })
  }, [])

  const setSelectedCategorySlug = React.useCallback(
    (slug: string) => updateState((prev) => ({ ...prev, selectedCategorySlug: slug })),
    [updateState]
  )

  const setApproach = React.useCallback(
    (approach: ProcessingApproach) =>
      updateState((prev) => ({
        ...prev,
        approach,
        selectedTier: getDefaultTierForApproach(approach),
      })),
    [updateState]
  )

  const setSelectedTier = React.useCallback(
    (selectedTier: ModelTier) => updateState((prev) => ({ ...prev, selectedTier })),
    [updateState]
  )

  const setShadowMode = React.useCallback(
    (shadowMode: ShadowMode) => updateState((prev) => ({ ...prev, shadowMode })),
    [updateState]
  )

  const setOpenAiModel = React.useCallback(
    (openAiModel: OpenAiModel) => updateState((prev) => ({ ...prev, openAiModel })),
    [updateState]
  )

  const setOpenAiQuality = React.useCallback(
    (openAiQuality: OpenAiQuality) => updateState((prev) => ({ ...prev, openAiQuality })),
    [updateState]
  )

  const setOpenAiSize = React.useCallback(
    (openAiSize: OpenAiSize) => updateState((prev) => ({ ...prev, openAiSize })),
    [updateState]
  )

  const setFluxModel = React.useCallback(
    (fluxModel: FluxModel) => updateState((prev) => ({ ...prev, fluxModel })),
    [updateState]
  )

  const setGrokResolution = React.useCallback(
    (grokResolution: GrokResolution) => updateState((prev) => ({ ...prev, grokResolution })),
    [updateState]
  )

  const setBackgroundColor = React.useCallback(
    (backgroundColor: string) => updateState((prev) => ({ ...prev, backgroundColor })),
    [updateState]
  )

  const setTargetWidth = React.useCallback(
    (targetWidth: number) => updateState((prev) => ({ ...prev, targetWidth })),
    [updateState]
  )

  const setTargetHeight = React.useCallback(
    (targetHeight: number) => updateState((prev) => ({ ...prev, targetHeight })),
    [updateState]
  )

  const setTargetPpi = React.useCallback(
    (targetPpi: number) => updateState((prev) => ({ ...prev, targetPpi })),
    [updateState]
  )

  const setFitStrategy = React.useCallback(
    (fitStrategy: FitStrategy) => updateState((prev) => ({ ...prev, fitStrategy })),
    [updateState]
  )

  const resetWorkbenchState = React.useCallback(() => {
    setState(DEFAULT_WORKBENCH_STATE)
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY)
    } catch {}
  }, [])

  const value = React.useMemo(
    () => ({
      state,
      isHydrated,
      setSelectedCategorySlug,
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
      resetWorkbenchState,
    }),
    [
      state,
      isHydrated,
      setSelectedCategorySlug,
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
      resetWorkbenchState,
    ]
  )

  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>
}

export function useWorkbenchStore() {
  const context = React.useContext(WorkbenchContext)
  if (!context) {
    throw new Error("useWorkbenchStore must be used within a WorkbenchProvider")
  }
  return context
}
