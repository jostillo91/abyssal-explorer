import * as T from 'three'
import { V } from './ocean.ts'
import { resolve } from './world.ts'

export const coast = { west: -48, east: 40, north: -38, south: 27 }
export const places = ['rainbow', 'forest', 'lagoon', 'ship', 'cave'] as const
export type Place = (typeof places)[number]
export const isPlace = (id: string): id is Place => places.some((place) => place === id)
export const landings: Record<Place, { view: T.Vector3; point: T.Vector3 }> = {
  rainbow: { view: new V(0, -5.75, 8.6), point: new V(-0.25, -6.56, 3.6) },
  forest: { view: new V(-19, -8.65, 20), point: new V(-23, -9.06, 20) },
  lagoon: { view: new V(25, -4.72, 14), point: new V(30, -4.7, 14) },
  ship: { view: new V(18, -9.9, -24), point: new V(18, -11.94, -27.6) },
  cave: { view: new V(-27, -12.15, -2), point: new V(-31, -13.8, -2) },
}
const probe = new V(),
  sample = new V()
function clear(a: T.Vector3, b: T.Vector3) {
  const steps = Math.ceil(a.distanceTo(b) / 0.43)
  for (let i = 1; i <= steps; i++) {
    sample.lerpVectors(a, b, i / steps)
    resolve(probe.copy(sample), 0.59)
    if (probe.distanceToSquared(sample) > 0.0004) return false
  }
  return true
}
// Weighted A* only runs when a guide is selected. Test the same terrain,
// hull, pipes and rock colliders as the swimmer, then remove needless turns.
type Node = { p: T.Vector3; cost: number; rank: number; via?: Node }
const steps = [
  new V(2, 0, 0),
  new V(-2, 0, 0),
  new V(0, 0, 2),
  new V(0, 0, -2),
  new V(0, 1.5, 0),
  new V(0, -1.5, 0),
]
function key(p: T.Vector3) {
  return (p.x + 50) * 10000 + (p.z + 40) * 100 + Math.round(-2 * p.y)
}
export function route(from: T.Vector3, to: T.Vector3): T.Vector3[] {
  if (clear(from, to)) return [to.clone()]
  const open: Node[] = [],
    seen = new Map<number, number>()
  const push = (p: T.Vector3, cost: number, via?: Node) => {
    seen.set(key(p), cost)
    open.push({ p, cost, via, rank: cost + 1.65 * p.distanceTo(to) })
  }
  const x0 = Math.round(from.x / 2) * 2,
    z0 = Math.round(from.z / 2) * 2,
    y0 = -1.25 + 1.5 * Math.round((from.y + 1.25) / 1.5)
  for (const x of [x0, x0 - 2, x0 + 2])
    for (const z of [z0, z0 - 2, z0 + 2])
      for (const y of [y0, y0 + 1.5, y0 - 1.5]) {
        const p = new V(x, y, z)
        if (y > -1 || x < coast.west || x > coast.east || z < coast.north || z > coast.south) continue
        // Swimmers can be touching a collider when they ask for a guide.
        if (clear(from, p) || (from.distanceTo(p) < 2.4 && clear(p, p.clone().lerp(from, 0.72))))
          push(p, from.distanceTo(p))
      }
  let closest: Node | undefined
  for (let i = 0; open.length && i < 2400; i++) {
    let j = 0
    for (let n = 1; n < open.length; n++) if (open[n].rank < open[j].rank) j = n
    const cur = open[j]
    open[j] = open[open.length - 1]
    open.pop()
    const p = cur.p
    if (cur.cost > seen.get(key(p))!) continue
    if (!closest || p.distanceToSquared(to) < closest.p.distanceToSquared(to)) closest = cur
    if (p.distanceToSquared(to) < 49 && clear(p, to)) {
      closest = cur
      break
    }
    for (const offset of steps) {
      const next = p.clone().add(offset)
      if (
        next.y > -1 ||
        next.y < -27 ||
        next.x < coast.west ||
        next.x > coast.east ||
        next.z < coast.north ||
        next.z > coast.south
      )
        continue
      const cost = cur.cost + offset.length()
      if (cost >= (seen.get(key(next)) ?? Infinity) || !clear(p, next)) continue
      push(next, cost, cur)
    }
  }
  const raw = [to.clone()]
  for (let node = closest; node; node = node.via) raw.push(node.p)
  const path: T.Vector3[] = []
  let start = from
  while (raw.length) {
    let j = 0
    while (j < raw.length - 1 && !clear(start, raw[j])) j++
    start = raw[j]
    path.push(start)
    raw.length = j
  }
  return path
}
// Only the reef's local guide routes use the small navigation grid.
// Free swimmers use the full world collider, including the eastern shelf.
export function inReef(p: T.Vector3) {
  return p.x >= coast.west && p.x <= coast.east && p.z >= coast.north && p.z <= coast.south && p.y >= -27
}
