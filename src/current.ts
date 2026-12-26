// The Pearl Current. Positions and links are authored against the reef's collision
// mesh. No progress requirement on a route, and never move a passing swimmer.
import * as T from 'three'
import { V, sin, cos, pi, tau, smooth, dress } from './ocean.ts'
import { floor } from './world.ts'
import { visible } from './life.ts'
import { Skin, animal, animateAnimal } from './animals.ts'
import { model } from './biologyArt.ts'
import type { Journey, Chapter } from './journey.ts'

export const gardens = [
  { id: 'clown', point: new V(-4, -4, -5), color: 0xff7044, links: [1, 4] },
  { id: 'manta', point: new V(5, -4, -8), color: 0x46eeff, links: [0, 2, 3] },
  { id: 'octopus', point: new V(-20, -5, -12), color: 0xd788ff, links: [1, 4] },
  { id: 'dolphin', point: new V(23, -4, 11), color: 0x4caaff, links: [1, 5] },
  { id: 'garden', point: new V(-6, -5, 19), color: 0x6bffb3, links: [0, 2, 5] },
  { id: 'whale', point: new V(15, -4, 23), color: 0xffbe40, links: [3, 4] },
] as const
type Point = [number, number, number]
type Site = (typeof gardens)[number]

// Helical fronds form a vase around the pearl. The curled ends unfurl
// independently of the stone and lower leaves as a swimmer approaches.
function create(site: Site, index: number) {
  const group = new T.Group(),
    stalk = new Skin(),
    crown = new Skin(),
    gems = new Skin()
  group.position.copy(site.point)
  const height = site.point.y - floor(site.point.x, site.point.z) + 0.6
  const dark = new T.Color(0x143253),
    tint = new T.Color(site.color),
    rim = new T.Color(0xfffbd6)
  const shade = (v: number) => dark.clone().lerp(tint, v)
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5
    stalk.grid(
      16,
      6,
      (u, v) => {
        const w = a + 2.6 * u,
          r = 0.19 + 1.13 * (1 - u) ** 4 + 0.3 * u ** 4 + 0.18 * sin(pi * v)
        return [
          cos(w) * r + 0.16 * cos(w + v * tau),
          u * (height - 0.81) - height,
          sin(w) * r + 0.16 * sin(w + v * tau),
          shade((0.08 + 0.36 * u ** 3) * (0.78 + 0.21 * cos(6 * v))),
        ]
      },
      false,
      true,
    )
  }
  for (let j = 0; j < 21; j++) {
    const a = j * 2.4,
      k = j / 21
    stalk.grid(9, 4, (u, v) => {
      const s = 2 * v - 1,
        w = a + 0.47 * u,
        width = (0.32 + 0.09 * cos(j)) * sin(pi * u) ** 0.65
      const r = 0.27 + u * (0.8 + 0.53 * sin(j * 27) ** 2) + 0.23 * k + 0.08 * cos(s * pi)
      return [
        cos(w) * r - width * s * sin(w),
        (k - 1) * (height - 1.4) - 1.12 + 1.16 * u * u + 0.13 * cos(j + u * 4) + 0.12 * s * s,
        sin(w) * r + width * s * cos(w),
        shade(0.06 + 0.48 * u * u + 0.15 * s * s),
      ]
    })
  }
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4,
      inner = j % 2 === 0
    const path = (u: number): Point => {
      const angle = a + u * 0.61
      const r = 0.16 + (inner ? 0.8 : 1.65) * sin(u * 1.87) + u * 0.13 * sin(j)
      return [
        r * cos(angle),
        -0.96 + (inner ? 1.7 : 1.06) * u + 0.21 * u * cos(j * 7) + 0.18 * sin(4 * u),
        r * sin(angle),
      ]
    }
    crown.grid(
      12,
      6,
      (u, v) => {
        const [x, y, z] = path(u),
          w = a + u * 0.61,
          h = 0.038 + 0.28 * sin(pi * u) ** 0.62
        const arc = h * 0.44 * sin(v * tau),
          side = h * cos(v * tau)
        return [
          x + arc * cos(w) - side * sin(w),
          y + h * 0.34 * sin(v * tau),
          z + arc * sin(w) + side * cos(w),
          shade((0.14 + 0.71 * u) * (0.7 + 0.27 * sin(v * tau))).lerp(rim, 0.5 * u ** 5),
        ]
      },
      false,
      true,
    )
    gems.tube(
      path,
      (u) => 0.015 + 0.024 * u,
      (u) => tint.clone().lerp(rim, u ** 4),
      10,
      4,
    )
    gems.ell(path(1), [0.064, 0.096, 0.064], tint.clone().lerp(rim, 0.78), 4, 5)
  }
  model(group, stalk)
  const petals = model(group, crown),
    lights = model(group, gems, true)
  const orb = new Skin()
  orb.ell(
    [0, 0, 0],
    [0.41, 0.41, 0.41],
    (u, a) => tint.clone().lerp(rim, 0.48 + 0.42 * sin(pi * u) * cos(a - 0.38)),
    14,
    18,
  )
  const pearl = model(group, orb, true)
  const halo = new Skin()
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = 0.57 + 0.56 * sin(i * 7) ** 2,
      y = (i % 11) * 0.24 - 0.58
    const w = 0.017 + 0.026 * cos(i * 1.7) ** 2
    halo.ell([cos(a) * r, y, sin(a) * r], [w, w * 1.6, w], i % 2 ? tint : rim, 3, 4)
  }
  const motes = model(group, halo, true)
  return { site, index, group, pearl, petals, lights, motes, open: 0 }
}

// Small, fork-tailed fish, batched into a single mesh per shoal.
function shoal(color: number) {
  const s = new Skin(),
    tint = new T.Color(color)
  for (let j = 0; j < 9; j++) {
    const x = -0.25 * j,
      y = 0.28 * sin(j * 3.88),
      z = 0.43 * sin(j * 5)
    const size = 1 - 0.038 * j
    s.ell(
      [x, y, z],
      [0.216 * size, 0.085 * size, 0.056 * size],
      (u, a) => tint.clone().lerp(new T.Color(0xfffaca), 0.18 + 0.68 * sin(a * 2) ** 8),
      6,
      8,
    )
    for (const d of [-1, 1]) {
      s.grid(3, 2, (u, v) => [
        x - (0.155 + 0.145 * u) * size,
        y + d * u * (0.015 + 0.091 * v) * size,
        z + 0.04 * u * u,
        tint,
      ])
      s.ell([x + 0.13 * size, y + 0.019, z + d * 0.043 * size], [0.018, 0.018, 0.014], 0x0c213b, 3, 4)
    }
  }
  const g = new T.Group()
  model(g, s, true)
  return g
}

export class PearlCurrent {
  root = new T.Group()
  private beds = gardens.map(create)
  private schools = gardens.map((s) => shoal(s.color))
  private streamers = gardens.map((s) => shoal(s.color))
  private rays?: T.Group[]
  private spot = new V()
  private mid = new V()
  private nextSight = 0
  private unobstructed = new Set<number>()
  private links = new Map<number, number>()
  close?: Chapter
  constructor() {
    this.root.add(...this.beds.map((b) => b.group), ...this.schools, ...this.streamers)
  }
  // Only pearls and leading shoals intercept taps. Ordinary animal taps,
  // steering and the camera stay available across the rest of the reef.
  pick(cam: T.PerspectiveCamera, x: number, y: number) {
    let score = 1,
      found: Site | undefined
    const test = (p: T.Vector3, site: Site, r: number) => {
      const d = p.distanceTo(cam.position)
      if (d > 36 || d < 0.4) return
      const v = this.spot.copy(p).project(cam)
      if (v.z < 0 || v.z > 1) return
      const size = Math.max(0.067, (r * cam.projectionMatrix.elements[5]) / d)
      const rank = Math.hypot((v.x - x) * cam.aspect, v.y - y) / size
      if (rank < score && visible(cam.position, p)) {
        score = rank
        found = site
      }
    }
    for (const site of gardens) test(site.point, site, 1.12)
    for (const [i, to] of this.links) test(this.streamers[i].position, gardens[to], 0.72)
    return found
  }
  frame(
    cam: T.PerspectiveCamera,
    progress: Journey,
    dt: number,
    time: number,
    gentle: boolean,
    free: boolean,
  ) {
    const eye = cam.position
    this.close = undefined
    this.links.clear()
    const near = (this.root.visible = eye.y > -45 && Math.abs(eye.x) < 68 && Math.abs(eye.z) < 70)
    if (!near) return
    const refresh = time >= this.nextSight || time < this.nextSight - 0.17
    if (refresh) {
      this.unobstructed.clear()
      this.nextSight = time + 0.15
    }
    const t = gentle ? time * 0.22 : time
    let active: Site | undefined,
      best = 7,
      just: Chapter | undefined
    for (const { site, index, group, pearl, petals, lights, motes } of this.beds) {
      const p = site.point,
        d = p.distanceTo(eye),
        b = this.beds[index],
        fish = this.schools[index]
      fish.visible = false
      if (!(group.visible = d < 41)) continue
      if (refresh && d < 9 && visible(eye, p)) this.unobstructed.add(index)
      if (free && d < best && this.unobstructed.has(index)) {
        best = d
        active = site
        if (d < 4.95) {
          this.close = site.id
          if (progress.bloom(site.id)) just = site.id
        }
      }
      const awake = progress.awake(site.id)
      if (awake) b.open = gentle || d > 8 ? 1 : Math.min(1, b.open + dt * 0.68)
      const k = smooth(0, 1, b.open)
      const spread = 0.51 + 0.62 * k + 0.033 * sin(1.7 * t + index)
      for (const fan of [petals, lights]) {
        fan.scale.set(spread, 1 - 0.34 * k, spread)
        fan.position.y = -0.34 * k
        fan.rotation.y = index + 0.09 * cos(t + index)
      }
      pearl.position.y = 0.12 * sin(t * 1.87 + index)
      pearl.scale.setScalar(0.95 + 0.1 * cos(2.4 * t + index) - 0.38 * k)
      motes.rotation.y = t * 0.42
      motes.position.y = 0.26 * sin(t * 0.96) + 0.32
      motes.scale.setScalar(1 + k * 0.46)
      if (awake && d < 23) {
        const a = 0.54 * t + index
        fish.visible = true
        fish.scale.setScalar(k * 0.83)
        fish.position.set(p.x + 2.06 * sin(a), p.y + 0.19 + 0.43 * sin(2 * a), p.z + 2.06 * cos(a))
        fish.rotation.set(0, a, 0.1 * cos(a * 2))
      }
    }
    // A fork in the current. Fish leave a living garden toward its neighbours.
    // Every link can be travelled in either direction, even on a fresh save.
    for (const [i, fish] of this.streamers.entries()) {
      fish.visible = false
      if (!active || !active.links.some((j) => j === i) || !progress.awake(active.id)) continue
      const to = gardens[i],
        p = active.point
      const u = gentle ? 0.42 : (time * 0.126 + i * 0.31) % 1
      const length = p.distanceTo(to.point)
      const v = Math.min(1 - 1.6 / length, (2 + u * Math.min(13, length - 3.6)) / length)
      fish.position.lerpVectors(p, to.point, v)
      fish.position.y += 0.51 * sin(pi * v)
      this.mid.subVectors(to.point, p)
      fish.rotation.y = Math.atan2(-this.mid.z, this.mid.x)
      fish.rotation.z = Math.atan2(this.mid.y, length)
      fish.scale.setScalar(
        (gentle ? 1 : smooth(0, 0.14, u) * smooth(1, 0.81, u)) * (progress.awake(to.id) ? 0.61 : 1.12),
      )
      fish.visible = fish.scale.x > 0.05
      if (fish.visible) this.links.set(i, i)
    }
    // The home reef becomes a migration route once every fan has opened.
    const parade = progress.blooming && eye.distanceToSquared(this.mid.set(0, -4, 4)) < 26 * 26
    if (parade && !this.rays) {
      const ray = animal('manta')
      dress(ray, true)
      this.rays = [ray, ray.clone(), ray.clone()]
      this.root.add(...this.rays)
    }
    if (this.rays) {
      if (parade) animateAnimal(this.rays[0], t * 0.85)
      this.rays.forEach((r, i) => {
        r.visible = parade
        if (!parade) return
        const a = t * 0.135 - 0.38 * i
        r.scale.setScalar(i ? 0.55 : 1.02)
        r.position.set((10 - i * 1.6) * sin(a), -2.44 - 0.46 * i + 0.33 * sin(3 * a), 3 + (8 - i) * cos(a))
        r.rotation.set(0.08 * sin(a), a, 0.1 * cos(3 * a))
      })
    }
    return just
  }
}
