import * as T from 'three'
import { V, dress } from './ocean.ts'
import { rocks, boxes, pipes, floor, resolve } from './world.ts'
import type { Placed, Run } from './progression.ts'
import { tube } from './extensions.ts'
export const stationSite = new V(86, -6.9, 10)
export function installStation(r: Run) {
  if (r.structures.some((a) => a.fixed)) return
  // Append to preserve every older save's module indices.
  for (const [kind, x, z] of [
    ['refuge', 86, 6],
    ['lab', 74, 6],
    ['dock', 98, 6],
    ['generator', 83, -5],
  ] as const)
    r.structures.push({ kind, x, z, y: floor(x, z), fixed: true })
}
export const habitable = (a: Placed) =>
  a.kind === 'refuge' || a.kind === 'relay' || a.kind === 'lab' || a.kind === 'dock'
export const hub = (a: Placed) => new V(a.x, a.y + (a.kind === 'dock' ? 2.5 : 1.92), a.z)
export const gap = (a: Placed, b: Placed) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export function clearLink(a: Placed, b: Placed, all: Placed[]) {
  if (!habitable(a) || !habitable(b) || a === b || Math.abs(a.y - b.y) > 3.25) return false
  const d = gap(a, b),
    dock = a.kind === 'dock' || b.kind === 'dock'
  if (d > 16 || d < (dock ? 9 : 6)) return false
  const p = hub(a),
    q = hub(b),
    sample = new V()
  for (let i = 2; i < d - 1; i += 0.7) {
    sample.lerpVectors(p, q, i / d)
    if (floor(sample.x, sample.z) > sample.y - 1.02) return false
    if (all.some((c) => c !== a && c !== b && hub(c).distanceTo(sample) < (c.kind === 'dock' ? 4.8 : 3.2)))
      return false
    for (const rock of rocks) {
      if (rock.w < 0.66 || Math.abs(sample.x - rock.x) > rock.w + 1.35) continue
      if (
        ((sample.x - rock.x) / (rock.w + 1.35)) ** 2 +
          ((sample.z - rock.z) / (rock.d + 1.35)) ** 2 +
          ((sample.y - rock.y) / (rock.h + 1.35)) ** 2 <
        1
      )
        return false
    }
    for (const box of boxes) {
      if (box.containsPoint(p) || box.containsPoint(q)) continue
      if (box.distanceToPoint(sample) < 1.26) return false
    }
  }
  return true
}
export function airlock(a: Placed) {
  const center = hub(a)
  for (let i = 0; i < 16; i++) {
    const theta = (i * Math.PI) / 8,
      d = a.kind === 'dock' ? 5.55 : 3.64
    const p = center.clone().add(new V(d * Math.sin(theta), 0, d * Math.cos(theta)))
    const resolved = p.clone()
    resolve(resolved)
    if (p.distanceTo(resolved) < 0.25) return resolved
  }
  center.y += 4
  resolve(center)
  return center
}
type Link = { a: number; b: number; line: T.Line3; model: T.Group }
export class Grid {
  links: Link[] = []
  power = new Set<number>()
  constructor(
    public scene: T.Scene,
    public r: Run,
  ) {}
  rebuild() {
    for (const p of this.links) {
      p.model.removeFromParent()
      p.model.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      const i = pipes.indexOf(p.line)
      if (i >= 0) pipes.splice(i, 1)
    }
    this.links = []
    const list = this.r.structures,
      candidates: { a: number; b: number; d: number }[] = []
    for (let a = 0; a < list.length; a++)
      for (let b = 0; b < a; b++)
        if (clearLink(list[a], list[b], list)) candidates.push({ a, b, d: gap(list[a], list[b]) })
    candidates.sort((a, b) => a.d - b.d)
    for (const { a, b } of candidates) {
      const x = hub(list[a]),
        y = hub(list[b])
      const line = new T.Line3(x, y)
      const probe = new V(),
        near = new V()
      let blocked = false
      for (const link of this.links) {
        if ([a, b].includes(link.a) || [a, b].includes(link.b)) continue
        for (let step = 1; step < 16; step++) {
          line.at(step / 16, probe)
          if (link.line.closestPointToPoint(probe, true, near).distanceTo(probe) < 2.65) {
            blocked = true
            break
          }
        }
      }
      if (blocked) continue
      const dir = y.clone().sub(x).normalize()
      line.start.addScaledVector(dir, list[a].kind === 'dock' ? 3.28 : 1.46)
      line.end.addScaledVector(dir, list[b].kind === 'dock' ? -3.28 : -1.46)
      const model = tube(line.distance())
      dress(model, true)
      line.getCenter(model.position)
      model.quaternion.setFromUnitVectors(new V(0, 0, 1), dir)
      model.userData.site = true
      this.scene.add(model)
      pipes.push(line)
      this.links.push({ a, b, line, model })
    }
    this.power.clear()
    list.forEach((a, i) => {
      if (list.some((b) => b.kind === 'generator' && gap(a, b) < 20)) this.power.add(i)
    })
    const todo = Array.from(this.power)
    for (const a of todo)
      for (const b of this.neighbors(a))
        if (!this.power.has(b)) {
          this.power.add(b)
          todo.push(b)
        }
  }
  neighbors(index: number) {
    return this.links.filter((l) => l.a === index || l.b === index).map((l) => (l.a === index ? l.b : l.a))
  }
}
export function dockNear(r: Run, p: T.Vector3) {
  let best = -1,
    range = 9
  r.structures.forEach((a, i) => {
    if (a.kind !== 'dock') return
    const d = hub(a).distanceTo(p)
    if (d < range) {
      range = d
      best = i
    }
  })
  return best
}
export function moor(r: Run, index: number) {
  const a = r.structures[index]
  if (!r.aboard || r.flagship || !a || a.kind !== 'dock') return false
  r.aboard = false
  r.skiff = 100
  r.docked = index
  r.parked = hub(a).toArray()
  return true
}
export function launch(r: Run, index: number, p: T.Vector3, peaceful: boolean) {
  const a = r.structures[index]
  if (!a || a.kind !== 'dock' || r.aboard) return false
  if (!r.gear.includes('sub')) {
    if (!peaceful || !a.fixed) return false
    r.gear.push('sub')
  }
  r.aboard = true
  r.docked = -1
  r.parked = null
  p.copy(hub(a))
  p.z += 6
  resolve(p, 1.36)
  return true
}
