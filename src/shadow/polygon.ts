/**
 * Smooths raw contact points using a moving average window and interpolates missing points.
 */
export function smoothContactPoints(
  contactPoints: Int32Array,
  width: number,
  windowSize: number = 15
): Float32Array {
  const smoothed = new Float32Array(width).fill(-1)

  // 1. Fill missing points via linear interpolation
  let lastValidX = -1
  for (let x = 0; x < width; x++) {
    if (contactPoints[x] !== -1) {
      if (lastValidX !== -1 && x - lastValidX > 1) {
        const startY = contactPoints[lastValidX]
        const endY = contactPoints[x]
        for (let ix = lastValidX + 1; ix < x; ix++) {
          const t = (ix - lastValidX) / (x - lastValidX)
          contactPoints[ix] = Math.round(startY + t * (endY - startY))
        }
      }
      lastValidX = x
    }
  }

  // 2. Moving average smoothing
  const halfWindow = Math.floor(windowSize / 2)

  for (let x = 0; x < width; x++) {
    if (contactPoints[x] === -1) continue

    let sum = 0
    let count = 0

    for (let w = -halfWindow; w <= halfWindow; w++) {
      const nx = x + w
      if (nx >= 0 && nx < width && contactPoints[nx] !== -1) {
        sum += contactPoints[nx]
        count++
      }
    }

    smoothed[x] = count > 0 ? sum / count : contactPoints[x]
  }

  return smoothed
}

/**
 * Calculates horizontal bounds (minX, maxX) of the product outsole contact line.
 */
export function getOutsoleBounds(smoothedPoints: Float32Array): { minX: number; maxX: number; centerX: number } {
  let minX = -1
  let maxX = -1

  for (let x = 0; x < smoothedPoints.length; x++) {
    if (smoothedPoints[x] !== -1) {
      if (minX === -1) minX = x
      maxX = x
    }
  }

  if (minX === -1) minX = 0
  if (maxX === -1) maxX = smoothedPoints.length - 1

  return {
    minX,
    maxX,
    centerX: (minX + maxX) / 2,
  }
}
