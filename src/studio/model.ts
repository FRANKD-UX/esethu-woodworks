export type Vector = readonly [number, number, number]
export interface Dimensions { width: number; height: number; depth: number }
export interface FurniturePart {
  id: string
  label: string
  size: Vector
  assembled: Vector
  exploded: Vector
  surface: 'body' | 'front' | 'hardware'
  shape?: 'cylinder'
  rotation?: Vector
}

export interface FurnitureModel {
  createParts(dimensions: Dimensions): FurniturePart[]
  defaults: Dimensions
}

export const dimensionFields = [
  { key: 'width', label: 'Width', min: 700, max: 1800 },
  { key: 'height', label: 'Height', min: 1400, max: 2500 },
  { key: 'depth', label: 'Depth', min: 350, max: 750 },
] as const

export function readDimensions(values: Record<keyof Dimensions, string>): Dimensions | null {
  const dimensions = { width: Number(values.width), height: Number(values.height), depth: Number(values.depth) }
  return dimensionFields.every(({ key, min, max }) => Number.isInteger(dimensions[key]) && dimensions[key] >= min && dimensions[key] <= max) ? dimensions : null
}

export const wardrobe: FurnitureModel = {
  defaults: { width: 1200, height: 2000, depth: 580 },
  createParts({ width, height, depth }) {
    // Work in metres. Origin is the assembled wardrobe's centre; positive Z faces the viewer.
    const w = width / 1000, h = height / 1000, d = depth / 1000
    const t = 0.022, toe = 0.07, g = 0.006, back = 0.012
    const bodyHeight = h - toe
    const frontZ = d / 2 - t / 2
    const bodyZ = -t / 2
    const doorWidth = (w - 3 * g) / 2
    const doorX = (doorWidth + g) / 2
    const innerDepth = d - t - back
    const part = (id: string, label: string, size: Vector, assembled: Vector, offset: Vector, surface: FurniturePart['surface'] = 'body'): FurniturePart => ({
      id, label, size, assembled, surface,
      exploded: [assembled[0] + offset[0], assembled[1] + offset[1], assembled[2] + offset[2]],
    })

    // The array is the disassembly order. Reassembly plays it in reverse.
    return [
      part('handle-left', 'Left handle', [.022, .19, .034], [-g / 2 - .06, 0, d / 2 + .017], [-.51, .09, .94], 'hardware'),
      part('handle-right', 'Right handle', [.022, .19, .034], [g / 2 + .06, 0, d / 2 + .017], [.35, -.11, 1.06], 'hardware'),
      part('door-left', 'Left door', [doorWidth, bodyHeight - g * 2, t], [-doorX, toe / 2, frontZ], [-.6, .025, .56], 'front'),
      part('door-right', 'Right door', [doorWidth, bodyHeight - g * 2, t], [doorX, toe / 2, frontZ], [.71, -.025, .65], 'front'),
      part('top', 'Top panel', [w, t, d - t], [0, h / 2 - t / 2, bodyZ], [0, .31, -.02]),
      part('left-side', 'Left side panel', [t, bodyHeight - 2 * t, d - t], [-w / 2 + t / 2, toe / 2, bodyZ], [-.38, 0, -.21]),
      part('right-side', 'Right side panel', [t, bodyHeight - 2 * t, d - t], [w / 2 - t / 2, toe / 2, bodyZ], [.38, 0, -.21]),
      part('shelf-upper', 'Upper shelf', [w - 2 * t, t, innerDepth], [0, h * .29, bodyZ + back / 2], [.10, .12, .34]),
      part('shelf-lower', 'Lower shelf', [w - 2 * t, t, innerDepth], [0, -h * .27, bodyZ + back / 2], [-.10, -.12, .45]),
      { ...part('hanging-rail', 'Hanging rail', [w - 2 * t, .024, .024], [0, h * .20, .01], [.08, -.10, .46], 'hardware'), shape: 'cylinder', rotation: [0, 0, Math.PI / 2] },
      part('back-left', 'Left back panel', [(w - 2 * t) / 2 - g / 2, bodyHeight - 2 * t, back], [-(w - 2 * t) / 4, toe / 2, -d / 2 + back / 2], [-.26, 0, -.54]),
      part('back-right', 'Right back panel', [(w - 2 * t) / 2 - g / 2, bodyHeight - 2 * t, back], [(w - 2 * t) / 4, toe / 2, -d / 2 + back / 2], [.26, 0, -.54]),
      part('base', 'Base panel', [w, t, d - t], [0, -h / 2 + toe + t / 2, bodyZ], [0, -.23, .03]),
      part('plinth', 'Plinth', [w - 2 * t, toe, d - .105], [0, -h / 2 + toe / 2, -.015], [0, -.35, -.04]),
    ]
  },
}

const assembledHold = 1.75
const explodedHold = 1.55
const stagger = .19
const travel = .66

export function createAssemblyCycle(parts: readonly FurniturePart[]) {
  const motionDuration = (parts.length - 1) * stagger + travel
  const duration = assembledHold + motionDuration * 2 + explodedHold
  const at = (elapsed: number) => {
    const time = ((elapsed % duration) + duration) % duration
    if (time < assembledHold) return { phase: 'Assembled', progress: 0 } as const
    const out = time - assembledHold
    if (out < motionDuration) return { phase: 'Disassembling', progress: out } as const
    if (out < motionDuration + explodedHold) return { phase: 'Exploded', progress: motionDuration } as const
    return { phase: 'Reassembling', progress: duration - time } as const
  }
  return { duration, at }
}

export function positionAt(part: FurniturePart, index: number, progress: number): Vector {
  const start = index * stagger
  if (progress <= start) return part.assembled
  if (progress >= start + travel) return part.exploded
  const fraction = (progress - start) / travel
  const eased = fraction * fraction * (3 - 2 * fraction)
  return [
    part.assembled[0] + (part.exploded[0] - part.assembled[0]) * eased,
    part.assembled[1] + (part.exploded[1] - part.assembled[1]) * eased,
    part.assembled[2] + (part.exploded[2] - part.assembled[2]) * eased,
  ]
}

export const materials = {
  'Painted board': { front: '#f6f5ed', body: '#e5e8eb' },
  'Light oak look': { front: '#d4aa76', body: '#b78e60' },
  'Walnut look': { front: '#84604b', body: '#684633' },
} as const
export const finishes = { Matte: .88, Satin: .48, Gloss: .22 } as const
export type Material = keyof typeof materials
export type Finish = keyof typeof finishes
