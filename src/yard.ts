import * as T from 'three'
import { V } from './ocean.ts'
import { gantry } from './gantry.ts'
import { floor, boxes, rocks, pipes } from './world.ts'
import { clearLink, habitable, hub } from './network.ts'
import type { Expedition } from './expedition.ts'
import { make, recipes, affordable, type Placed, type Run, type Module } from './progression.ts'
import { el } from './ui.ts'
import { vaultArea } from './vaults.ts'
export const aurora = new V(0, -582, -730)
export function installYard(r: Run) {
  if (r.structures.some((a) => a.fixed && a.kind === 'relay')) return
  r.structures.push(
    { kind: 'relay', x: 16, y: -590, z: -730, fixed: true, bay: -1 },
    { kind: 'refuge', x: 27, y: -590, z: -730, fixed: true },
    { kind: 'generator', x: 27, y: -590, z: -719, fixed: true },
  )
}
export function bayPoint(a: Placed, side = a.bay!) {
  const x = a.x + side * 16
  return new V(x, floor(x, a.z) + 8, a.z)
}
export function hitVehicle(r: Run, damage: number) {
  if (!r.aboard) {
    r.health -= damage
    return
  }
  const k = r.flagship ? 'hull' : 'skiff'
  const old = r[k]
  r[k] = Math.max(0, old - Math.ceil(damage * (r.songs === 3 ? 0.55 : 1)))
  if (!r[k] && old) r.hullHits++
  if (!old) r.health -= damage * 0.5
}
export function patch(r: Run, k: 'hull' | 'skiff') {
  if (r.bag.alloy < 1 || r[k] >= 100) return false
  r.bag.alloy--
  r[k] = Math.min(100, r[k] + 40)
  return true
}
export class Bays {
  entries = new Map<Placed, { center: T.Vector3; blocks: T.Box3[]; model?: ReturnType<typeof gantry> }>()
  constructor(public e: Expedition) {
    for (const a of e.r.structures) if (a.bay) this.add(a)
  }
  add(a: Placed) {
    const center = bayPoint(a),
      blocks = [this.e.block(center.clone().add(new V(0, -6.825, 0)), 17.9, 2.43, 31.9)]
    for (const side of [-1, 1])
      for (const [z, h] of [
        [-13, 10],
        [0, 13],
        [13, 11],
      ])
        blocks.push(this.e.block(center.clone().add(new V(side * 7.5, h * 0.5 - 8, z)), 2.6, h, 2.9))
    this.entries.set(a, { center, blocks })
  }
  remove(a: Placed) {
    const entry = this.entries.get(a)
    if (!entry) return
    entry.model?.root.removeFromParent()
    for (const b of entry.blocks) {
      const i = boxes.indexOf(b)
      if (i >= 0) boxes.splice(i, 1)
    }
    this.entries.delete(a)
  }
  update(time: number) {
    const { scene, r, pos } = this.e
    for (const [a, b] of this.entries) {
      const near = pos.distanceToSquared(b.center) < 68 ** 2
      if (near && !b.model) {
        b.model = gantry()
        b.model.root.position.copy(b.center)
        b.model.root.position.y -= 8
        scene.add(b.model.root)
      }
      if (!b.model) continue
      b.model.root.visible = near
      if (near) b.model.animate(time, r.structures[r.berth] === a, this.e.powered(a))
    }
  }
  nearby() {
    const { r, pos } = this.e
    if (!r.flagship || this.e.building) return -1
    let best = 25 ** 2,
      index = -1
    for (const [a, b] of this.entries) {
      const d = pos.distanceToSquared(b.center)
      if (d < best) {
        best = d
        index = r.structures.indexOf(a)
      }
    }
    return index
  }
  dock(i: number) {
    const { r } = this.e,
      a = r.structures[i]
    if (!a?.bay || i !== this.nearby() || !this.e.powered(a)) return false
    r.berth = i
    r.flagship = r.aboard = false
    r.track = 'reach'
    r.hull = r.health = r.food = r.water = 100
    r.course = 0
    r.carrier = bayPoint(a).toArray()
    if (a.fixed && !r.yardGrant) {
      r.yardGrant = true
      r.bag.alloy += 9
      r.bag.quartz += 6
      r.bag.frond += 3
    }
    return true
  }
  launch(i: number) {
    const { pos, r } = this.e,
      a = r.structures[i]
    if (!a?.bay || r.berth !== i || r.aboard) return false
    pos.copy(bayPoint(a))
    r.berth = -1
    r.aboard = r.flagship = true
    r.course = 0
    return true
  }
}
const directions = ['North', 'East', 'South', 'West']
const expansions = ['relay', 'lab', 'refuge', 'dock', 'generator', 'bay'] as const
type Addon = (typeof expansions)[number]
const cost = '5 alloy · 3 quartz'
export function plan(e: Expedition, i: number, kind: Addon, d: number): Placed | undefined {
  const a = e.r.structures[i]
  if (!a || !habitable(a) || !directions[d] || !expansions.includes(kind)) return
  const bay = kind === 'bay',
    delta = bay ? 16 : 11
  if (bay && (a.bay || d % 2 === 0)) return
  const x = a.x + [0, 1, 0, -1][d] * delta,
    z = a.z + [-1, 0, 1, 0][d] * delta,
    y = floor(x, z)
  const b = { kind: bay ? 'dock' : (kind as Module), x, y, z }
  const w = bay ? 9.6 : kind === 'dock' ? 4.6 : 2.6,
    l = bay ? 17 : w
  if (
    (Math.abs(x + 81) < w + 5 && Math.abs(z + 854) < l + 5) ||
    y > (bay ? -14 : -5) ||
    x - w < -110 ||
    x + w > (z + l < -103 && z - l > -237 ? 222 : 110) ||
    z - l < -920 ||
    z + l > 39 ||
    vaultArea(x, z, l)
  )
    return
  if (Math.abs(a.y - y) > 3.2) return
  for (const sx of [-1, 0, 1])
    for (const sz of [-1, 0, 1]) if (Math.abs(floor(x + w * sx, z + l * sz) - y) > (bay ? 1.55 : 1.66)) return
  const box = new T.Box3(new V(x - w, y - 0.2, z - l), new V(x + w, y + (bay ? 14 : 5), z + l)),
    p = hub(b)
  if (
    boxes.some((q) => q.intersectsBox(box)) ||
    rocks.some(
      (q) => q.w > 0.65 && q.y + q.h > y + 0.55 && Math.abs(q.x - x) < q.w + w && Math.abs(q.z - z) < q.d + l,
    )
  )
    return
  if (pipes.some((q) => box.distanceToPoint(q.closestPointToPoint(p, true, new V())) < 1.38)) return
  if (
    [...e.signals, ...e.deep.points, ...e.reach.points, ...e.shelf.seams.map((s) => s.p)].some(
      (q) => box.distanceToPoint(q) < 3.2,
    )
  )
    return
  if (bay && e.r.structures.some((m) => m.bay && Math.abs(bayPoint(m).x - x) < 20 && Math.abs(m.z - z) < 34))
    return
  if (!bay && kind !== 'generator' && !clearLink(a, b, e.r.structures)) return
  return b
}
export function extend(e: Expedition, i: number, kind: Addon, d: number) {
  const r = e.r,
    a = r.structures[i],
    b = plan(e, i, kind, d)
  if (!b) return false
  if (kind === 'bay') {
    if (r.bag.alloy < 5 || r.bag.quartz < 3) return false
    r.bag.alloy -= 5
    r.bag.quartz -= 3
    a.bay = d === 1 ? 1 : -1
    e.bays.add(a)
  } else {
    if (!make(r, kind)) return false
    e.addModule(b)
    r.structures.push(b)
  }
  e.grid.rebuild()
  return true
}
export function buildScreen(e: Expedition, i: number) {
  const r = e.r,
    a = r.structures[i]
  el('decor').innerHTML =
    '<div class="roomline"><strong>Expand habitat</strong><small>' +
    r.bag.alloy +
    ' alloy · ' +
    r.bag.quartz +
    ' quartz · ' +
    r.bag.frond +
    ' kelp</small></div><p class="helper">Select an open direction to build. Rooms connect by glass corridor. Bays need deep, level ground.</p>' +
    expansions
      .map((k) => {
        const bay = k === 'bay'
        if (bay && a.bay) return ''
        const can = bay ? r.bag.alloy >= 5 && r.bag.quartz >= 3 : affordable(r, k)
        const dirs = directions
          .map((name, j) =>
            plan(e, i, k, j)
              ? '<button data-extend="' +
                k +
                '" data-dir="' +
                j +
                '" ' +
                (can ? '' : 'disabled') +
                '>' +
                name +
                '</button>'
              : '',
          )
          .join('')
        return (
          '<p class="roomline"><b>' +
          (bay ? 'Albatross bay' : recipes[k].name) +
          '</b><small>' +
          (bay
            ? cost
            : Object.entries(recipes[k].cost)
                .map(([id, n]) => n + ' ' + (id === 'frond' ? 'kelp' : id))
                .join(' · ')) +
          '</small></p><div class="bearings">' +
          (dirs || '<small>No clearance</small>') +
          '</div>'
        )
      })
      .join('') +
    '<button class="connection" data-room="1">Back to room</button>'
}
export function yardControls(e: Expedition, i: number, survival = false) {
  const r = e.r,
    a = r.structures[i]
  if (!a || !habitable(a)) return ''
  const post = a.kind === 'relay'
  const transfers =
    post && e.powered(a)
      ? r.structures
          .map((b, j) =>
            j !== i && b.kind === 'relay' && e.powered(b) && (!survival || !b.fixed || r.visits & (1 << 16))
              ? '<button class="connection" data-transit="' +
                j +
                '">Transfer to ' +
                (b.fixed ? 'Aurora Yard' : 'Post ' + (j + 1)) +
                '<small>' +
                Math.round(hub(a).distanceTo(hub(b))) +
                ' m</small></button>'
              : '',
          )
          .join('')
      : ''
  return (
    (a.bay
      ? i === r.berth
        ? '<button class="connection" data-sail="1">Launch Albatross<small>Hull ' +
          r.hull +
          '%</small></button>'
        : '<button class="connection" data-guide="1">Locate bay<small>Approach in Albatross</small></button>'
      : '') +
    '<button class="connection" data-expand="1">Expand habitat<small>Build from here</small></button>' +
    (post
      ? transfers ||
        '<p class="helper">' +
          (e.powered(a)
            ? 'Build a second powered listening post for instant transfers.'
            : 'Power this post to transfer.') +
          '</p>'
      : '')
  )
}
