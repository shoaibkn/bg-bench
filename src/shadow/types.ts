export interface ContactShadowOptions {
  /** Base shadow opacity (0.0 - 1.0, default: 0.28) */
  opacity?: number
  /** Downward shadow length in pixels (default: 30) */
  length?: number
  /** Perspective horizontal expansion factor (e.g. 1.05 - 1.10, default: 1.08) */
  spread?: number
  /** Maximum Gaussian blur softness in pixels (default: 18) */
  softness?: number
  /** Horizontal offset in pixels (default: 0) */
  offsetX?: number
  /** Vertical offset in pixels (default: 5) */
  offsetY?: number
  /** Minimum alpha opacity threshold (0-255) for sole contact (default: 20) */
  alphaThreshold?: number
}

export type ShadowPreset = "Marketplace" | "Studio" | "Premium" | "Luxury"

export const SHADOW_PRESETS: Record<ShadowPreset, Required<ContactShadowOptions>> = {
  Marketplace: {
    opacity: 0.35,
    length: 20,
    spread: 1.05,
    softness: 10,
    offsetX: 0,
    offsetY: 4,
    alphaThreshold: 20,
  },
  Studio: {
    opacity: 0.28,
    length: 30,
    spread: 1.08,
    softness: 18,
    offsetX: 0,
    offsetY: 5,
    alphaThreshold: 20,
  },
  Premium: {
    opacity: 0.24,
    length: 42,
    spread: 1.10,
    softness: 24,
    offsetX: 0,
    offsetY: 6,
    alphaThreshold: 20,
  },
  Luxury: {
    opacity: 0.20,
    length: 55,
    spread: 1.12,
    softness: 32,
    offsetX: 0,
    offsetY: 8,
    alphaThreshold: 20,
  },
}
