export type Vector = readonly [number, number, number]
export interface Dimensions { width: number; height: number; depth: number }
type Surface = 'body' | 'front' | 'hardware'
interface FurniturePiece {
  id: string
  label: string
  size: Vector
  surface: Surface
  shape?: 'cylinder'
}
export interface FurniturePart extends FurniturePiece {
  assembled: Vector
  exploded: Vector
  // Pieces are positioned relative to their parent and share its entire assembly path.
  children?: (FurniturePiece & { offset: Vector })[]
}

export interface FurnitureModel {
  defaults: Dimensions
  fields: ReturnType<typeof fields>
  createParts(dimensions: Dimensions): FurniturePart[]
}

function fields(width: [number, number], height: [number, number], depth: [number, number]) {
  return [
    { key: 'width', label: 'Width', min: width[0], max: width[1] },
    { key: 'height', label: 'Height', min: height[0], max: height[1] },
    { key: 'depth', label: 'Depth', min: depth[0], max: depth[1] },
  ] as const
}

export function readDimensions(values: Record<keyof Dimensions, string>, limits: FurnitureModel['fields']): Dimensions | null {
  const dimensions = { width: Number(values.width), height: Number(values.height), depth: Number(values.depth) }
  return limits.every(({ key, min, max }) => Number.isInteger(dimensions[key]) && dimensions[key] >= min && dimensions[key] <= max) ? dimensions : null
}

export const add = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const t = .022
const back = .012
const gap = .006
const handleDepth = .034

function part(id: string, label: string, size: Vector, assembled: Vector, travel: Vector, surface: Surface = 'body'): FurniturePart {
  return { id, label, size, assembled, exploded: add(assembled, travel), surface }
}

function door(id: string, label: string, width: number, height: number, position: Vector, direction: number) {
  const panel = part(id, label, [width, height, t], position, [direction * (width + .034), 0, .53], 'front')
  panel.children = [{
    id: id + '-pull', label: 'Door pull', size: [.022, Math.min(.19, height * .45), handleDepth],
    offset: [direction * (Math.min(.07, width * .22) - width / 2), 0, (t + handleDepth) / 2], surface: 'hardware',
  }]
  return panel
}

// Metres, with the origin at the centre of the specified envelope and +Z at the front.
function casework(w: number, h: number, d: number, toe: number, front: number) {
  const sideHeight = h - toe - 2 * t
  const top = part('top', 'Top panel', [w, t, d - front], [0, h / 2 - t / 2, -front / 2], [0, .29, 0])
  const sides = [-1, 1].map(direction => {
    const side = direction < 0 ? 'Left' : 'Right'
    return part(side.toLowerCase() + '-side', side + ' side panel', [t, sideHeight, d - front],
      [direction * (w - t) / 2, toe / 2, -front / 2], [direction * .32, 0, 0])
  })
  const base = part('base', 'Base panel', [w, t, d - front], [0, -h / 2 + toe + t / 2, -front / 2], [0, -.23, 0])
  const backing = (id: string, width: number, x: number, offset = 0) => part(id, 'Back panel',
    [width, sideHeight, back], [x, toe / 2, -(d - back) / 2], [offset, 0, -.46])
  const shelf = (id: string, width: number, x: number, y: number, lift = 0) => part(id, 'Shelf',
    [width, t, d - front - back], [x, y, (back - front) / 2], [0, lift, d + .22])
  const plinth = part('plinth', 'Recessed plinth', [w - 2 * t, toe, d - .105],
    [0, (toe - h) / 2, -.017], [0, 0, -d - .22])
  return { top, sides, base, backing, shelf, plinth }
}

function define(defaults: Dimensions, limits: FurnitureModel['fields'], build: (w: number, h: number, d: number) => FurniturePart[]): FurnitureModel {
  return {
    defaults, fields: limits,
    createParts: ({ width, height, depth }) => build(width / 1000, height / 1000, depth / 1000),
  }
}

export const wardrobe = define({ width: 1200, height: 2000, depth: 580 }, fields([700, 1800], [1400, 2500], [350, 750]), (w, h, d) => {
  const toe = .07
  const frame = casework(w, h, d, toe, t)
  const doorWidth = (w - 3 * gap) / 2
  return [
    door('door-left', 'Left door', doorWidth, h - toe - 2 * gap, [-(doorWidth + gap) / 2, toe / 2, (d - t) / 2], -1),
    door('door-right', 'Right door', doorWidth, h - toe - 2 * gap, [(doorWidth + gap) / 2, toe / 2, (d - t) / 2], 1),
    frame.top, ...frame.sides,
    frame.shelf('shelf-upper', w - 2 * t, 0, h * .29, .11),
    frame.shelf('shelf-lower', w - 2 * t, 0, -h * .27, -.08),
    { ...part('hanging-rail', 'Hanging rail', [w - 2 * t, .024, .024], [0, h * .20, .01], [0, 0, d + .38], 'hardware'), shape: 'cylinder' },
    frame.plinth,
    frame.backing('back-left', (w - 2 * t - gap) / 2, -(w - 2 * t + gap) / 4, -.13),
    frame.backing('back-right', (w - 2 * t - gap) / 2, (w - 2 * t + gap) / 4, .13),
    frame.base,
  ]
})

function feet(w: number, h: number, d: number, toe: number) {
  return [-1, 1].flatMap(side => [-1, 1].map(end => part(
    `foot-${side}-${end}`, 'Foot', [.058, toe, .058],
    [side * (w / 2 - .078), (toe - h) / 2, end * (d / 2 - .069) - .01],
    [side * .10, -.32, end * .10], 'hardware',
  )))
}

function divider(id: string, h: number, d: number, toe: number, x: number) {
  return part(id, 'Internal partition', [t, h - toe - 2 * t, d - t - back],
    [x, toe / 2, (back - t) / 2], [0, 0, d + .14])
}

const tvUnit = define({ width: 1600, height: 480, depth: 420 }, fields([1000, 2400], [360, 720], [320, 600]), (w, h, d) => {
  const toe = .09
  const frame = casework(w, h, d, toe, t)
  const bay = (w - 4 * t) / 3
  const bayX = bay + t
  return [
    drawer('drawer-left', bay, h - toe - 2 * t, d, toe / 2, d + .24, -bayX),
    drawer('drawer-right', bay, h - toe - 2 * t, d, toe / 2, d + .37, bayX),
    frame.top, ...frame.sides,
    frame.shelf('media-shelf', bay, 0, toe / 2),
    divider('divider-left', h, d, toe, -bayX / 2), divider('divider-right', h, d, toe, bayX / 2),
    ...feet(w, h, d, toe), frame.backing('back', w - 2 * t, 0), frame.base,
  ]
})

const cabinet = define({ width: 850, height: 1100, depth: 430 }, fields([550, 1400], [750, 1450], [300, 650]), (w, h, d) => {
  const toe = .10
  const frame = casework(w, h, d, toe, t)
  const left = (w - 3 * t) * .57
  const right = w - 3 * t - left
  const leftX = -(right + t) / 2
  const rightX = (left + t) / 2
  const bodyHeight = h - toe - 2 * t
  return [
    drawer('drawer-upper', left, bodyHeight / 2, d, toe / 2 + bodyHeight / 4, d + .27, leftX),
    drawer('drawer-lower', left, bodyHeight / 2, d, toe / 2 - bodyHeight / 4, d + .35, leftX),
    frame.top, ...frame.sides,
    frame.shelf('shelf-upper', right, rightX, toe / 2 + bodyHeight / 6),
    frame.shelf('shelf-lower', right, rightX, toe / 2 - bodyHeight / 6),
    divider('divider', h, d, toe, (left - right) / 2),
    ...feet(w, h, d, toe), frame.backing('back', w - 2 * t, 0), frame.base,
  ]
})

function drawer(id: string, width: number, height: number, depth: number, y: number, travel: number, x = 0): FurniturePart {
  const panel = part(id, 'Drawer front', [width - 2 * gap, height - 2 * gap, t], [x, y, (depth - t) / 2], [0, 0, travel], 'front')
  const boxWidth = width - 2 * t - .022
  const boxDepth = depth - t - back - .024
  const boxHeight = (height - 2 * gap) * .72
  const board = .012
  panel.children = [
    { id: id + '-pull', label: 'Drawer pull', size: [.14, .019, handleDepth], offset: [0, 0, (t + handleDepth) / 2], surface: 'hardware' },
    { id: id + '-bottom', label: 'Drawer bottom', size: [boxWidth, board, boxDepth], offset: [0, -(boxHeight - board) / 2, -(boxDepth + t) / 2], surface: 'body' },
    ...[-1, 1].map(side => ({
      id: id + '-side-' + side, label: 'Drawer side', size: [board, boxHeight - board, boxDepth] as Vector,
      offset: [side * (boxWidth - board) / 2, board / 2, -(boxDepth + t) / 2] as Vector, surface: 'body' as const,
    })),
    { id: id + '-back', label: 'Drawer back', size: [boxWidth - 2 * board, boxHeight - board, board],
      offset: [0, board / 2, -boxDepth + (board - t) / 2], surface: 'body' },
  ]
  return panel
}

const chest = define({ width: 850, height: 960, depth: 470 }, fields([550, 1300], [680, 1300], [350, 650]), (w, h, d) => {
  const toe = .105
  const frame = casework(w, h, d, toe, t)
  const row = (h - toe - 2 * t) / 3
  const drawers = Array.from({ length: 3 }, (_, index) => drawer(
    'drawer-' + (index + 1), w, row, d, h / 2 - t - row * (index + .5), d + .16 + index * .105,
  ))
  return [...drawers, frame.top, ...frame.sides, ...feet(w, h, d, toe), frame.backing('back', w - 2 * t, 0), frame.base]
})

const desk = define({ width: 1350, height: 750, depth: 640 }, fields([950, 2000], [650, 1000], [450, 850]), (w, h, d) => {
  const topThickness = .03
  const inset = .028
  const sideX = w / 2 - inset - t / 2
  const pedestal = w * .31
  const innerX = sideX - pedestal - t
  const drawerX = (innerX + sideX) / 2
  const front = d / 2 - .025
  const rear = -d / 2 + .035
  const depth = front - rear
  const centerZ = (front + rear) / 2
  const baseY = h / 2 - topThickness - h * .44
  const row = (h * .44 - t) / 2
  const drawers = Array.from({ length: 2 }, (_, index) => {
    const assembly = drawer('drawer-' + (index + 1), pedestal, row, depth, h / 2 - topThickness - row * (index + .5),
      depth + .16 + index * .13, drawerX)
    return { ...assembly, assembled: add(assembly.assembled, [0, 0, centerZ]), exploded: add(assembly.exploded, [0, 0, centerZ]) }
  })
  return [
    ...drawers,
    part('desktop', 'Desktop', [w, topThickness, d], [0, (h - topThickness) / 2, 0], [0, .30, 0], 'front'),
    part('back-brace', 'Rear brace', [innerX + sideX - t, .13, t],
      [(innerX - sideX) / 2, h / 2 - topThickness - .065, rear + t / 2], [0, 0, -.30]),
    part('pedestal-back', 'Pedestal back', [pedestal, h * .44 - t, back],
      [drawerX, (baseY + t + h / 2 - topThickness) / 2, rear + back / 2], [0, 0, -.34]),
    part('left-support', 'Left gable', [t, h - topThickness, depth], [-sideX, -topThickness / 2, centerZ], [-.34, 0, 0]),
    part('right-support', 'Right gable', [t, h - topThickness, depth], [sideX, -topThickness / 2, centerZ], [.37, 0, 0]),
    part('pedestal-side', 'Inner pedestal side', [t, h * .44, depth], [innerX, baseY + h * .22, centerZ],
      [-Math.min(.22, (innerX + sideX - t) / 2), 0, 0]),
    part('pedestal-base', 'Pedestal base', [pedestal, t, depth], [drawerX, baseY + t / 2, centerZ], [0, -.29, 0]),
  ]
})

const shelving = define({ width: 900, height: 1700, depth: 330 }, fields([550, 1500], [950, 2200], [245, 550]), (w, h, d) => {
  const toe = .08
  const frame = casework(w, h, d, toe, 0)
  const interior = h - toe - 2 * t
  return [
    frame.top, ...frame.sides,
    ...[-1, 0, 1].map(level => frame.shelf('shelf-' + (level + 2), w - 2 * t, 0, toe / 2 + interior * level / 4, level * .045)),
    ...feet(w, h, d, toe), frame.backing('back', w - 2 * t, 0), frame.base,
  ]
})

export const models = {
  wardrobe, 'tv-unit': tvUnit, cabinet, 'chest-of-drawers': chest, desk, shelving,
}

export const studioTiming = { assembled: 1.75, moving: 3.13, exploded: 1.55 }
export const heroTiming = { assembled: 2, moving: 3, exploded: 2 }

export function createAssemblyCycle(parts: readonly FurniturePart[], timing = studioTiming) {
  const duration = timing.assembled + 2 * timing.moving + timing.exploded
  const at = (elapsed: number) => {
    const time = ((elapsed % duration) + duration) % duration
    if (time < timing.assembled) return { phase: 'Assembled', progress: 0 } as const
    const out = time - timing.assembled
    if (out < timing.moving) return { phase: 'Disassembling', progress: out / timing.moving } as const
    if (out < timing.moving + timing.exploded) return { phase: 'Exploded', progress: 1 } as const
    return { phase: 'Reassembling', progress: (duration - time) / timing.moving } as const
  }
  return { duration, at, position: (part: FurniturePart, index: number, progress: number) => positionAt(part, index, progress, parts.length) }
}

export function positionAt(part: FurniturePart, index: number, progress: number, count: number): Vector {
  const fraction = progress * count - index
  if (fraction <= 0) return part.assembled
  if (fraction >= 1) return part.exploded
  const eased = fraction * fraction * (3 - 2 * fraction)
  return [
    part.assembled[0] + (part.exploded[0] - part.assembled[0]) * eased,
    part.assembled[1] + (part.exploded[1] - part.assembled[1]) * eased,
    part.assembled[2] + (part.exploded[2] - part.assembled[2]) * eased,
  ]
}

export const materials = {
  'Painted board': { front: '#f4f3ed', body: '#e9ecf1' },
  'White melamine': { front: '#fffdfa', body: '#f1f4fb' },
  'Light oak look': { front: '#d4aa76', body: '#b78e60' },
  'Walnut look': { front: '#84604b', body: '#684633' },
} as const
export const finishes = { Matte: .88, Satin: .48, Gloss: .24 } as const
export type Material = keyof typeof materials
export type Finish = keyof typeof finishes
export const defaultMaterial: Material = 'Painted board'
export const defaultFinish: Finish = 'Matte'
