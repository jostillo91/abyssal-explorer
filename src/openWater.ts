import { sites } from './ui.ts'
import { V } from './ocean.ts'
import type { Vector3 } from 'three'

export const pages = [
  [3, 9, 8, 18, 4, 5],
  [6, 13, 14, 15, 10],
  [11, 12, 16, 17, 19],
]
export const tabIcons = [0, 3, 13, 19]
export const voyageKey = 'abyssal.pip.openWater.v1'
// Share the main chart, with closer viewpoints for small phone screens.
const cuts: Record<number, number[]> = {
  3: [-5, -21, -47, -0.22, 0],
  9: [86, -5.3, 16, -0.15, 0],
  8: [-68.6, -16.8, -51, -0.04, 2.31],
  18: [26, -72, -54.5, -0.7, 0],
  4: [0, -38, -126, -0.39, 0],
  5: [-25, -79, -200, -0.19, 0],
  6: [10, -143, -292, -0.14, 0],
  13: [164, -40, -125, -0.14, 1.15],
  14: [151, -49, -142, -0.37, 0],
  15: [168, -43, -156, -0.12, -0.08],
  10: [0, -234, -407, -0.29, 0],
  11: [25, -344, -506, -0.29, 0],
  12: [-12, -444, -596, -0.29, 0],
  16: [4, -579, -705, -0.17, 0.11],
  17: [0, -584, -787, -0.29, 0],
  19: [-77.6, -698, -847, -0.24, 0.45],
}
export const ports = pages.flat().map((id) => {
  const [x, y, z, pitch, yaw] = cuts[id]
  return {
    id,
    key: 'port' + id,
    title: id === 19 ? 'Western rift' : sites[id].title,
    x,
    y,
    z,
    pitch,
    yaw,
    point: new V(x, y, z),
  }
})
export class Passport {
  visited = new Set<number>()
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(voyageKey) ?? '[]')
      if (Array.isArray(data)) for (const p of ports) if (data.includes(p.id)) this.visited.add(p.id)
    } catch {}
  }
  check(position: Vector3) {
    const port = ports.find((p) => !this.visited.has(p.id) && p.point.distanceToSquared(position) < 7 ** 2)
    if (!port) return
    this.visited.add(port.id)
    try {
      localStorage.setItem(voyageKey, JSON.stringify([...this.visited]))
    } catch {}
    return port
  }
}
