// The Pearl Current. Positions and links are authored against the reef's collision
// mesh. No progress requirement on a route, and never move a passing swimmer.
import * as T from 'three'
import { V, sin, cos, pi, tau, smooth, dress } from './ocean.ts'
import { havens } from './havens.ts'
import type { Tool } from './equipment.ts'
import { Resident } from './residents.ts'
import { floor } from './world.ts'
import { visible } from './life.ts'
import { Skin, animal, animateAnimal } from './animals.ts'
import { model, ring } from './biologyArt.ts'
import type { Journey, Chapter } from './journey.ts'

export const gardens = [
  { id: 'clown', point: new V(-3.514, -2.55, -2), color: 0xff7044, links: [1, 4] },
  { id: 'manta', point: new V(5.481, -2.55, -9), color: 0x46eeff, links: [0, 2, 3] },
  { id: 'octopus', point: new V(-20, -5, -12), color: 0xd788ff, links: [1, 4] },
  { id: 'dolphin', point: new V(23, -4, 11), color: 0x4caaff, links: [1, 5] },
  { id: 'garden', point: new V(-6, -5, 19), color: 0x6bffb3, links: [0, 2, 5] },
  { id: 'whale', point: new V(15, -4, 23), color: 0xffbe40, links: [3, 4] },
] as const
type Point = [number, number, number]
type Site = (typeof gardens)[number]
type Invitation = { friend: Resident; destination: Site | { tool: Tool; point: T.Vector3 } }
const refuges = (Object.keys(havens) as Tool[]).map((tool) => ({ tool, point: havens[tool].point }))

// A single translucent, depth-tested glint shared by the distant pearls.
// It disappears up close so the pearl and the animal can be seen unlit.
function gleam() {
  const n = 96,
    pixels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = Math.abs(((i + 0.5) * 2) / n - 1),
        y = Math.abs(((j + 0.5) * 2) / n - 1),
        r = Math.hypot(x, y)
      const star = Math.exp(-23 * Math.sqrt(x * y)) * (1 - smooth(0.12, 0.89, r))
      const ring = 0.68 * Math.exp(-((r - 0.54) ** 2) * 1800)
      const a = Math.min(1, star + ring + 0.78 * Math.exp(-6 * r * r))
      pixels.set([255, 255, 255, Math.round(255 * a)], (j * n + i) * 4)
    }
  const map = new T.DataTexture(pixels, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const spark = gleam()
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
      const r = 0.16 + (inner ? 1.0 : 1.63) * sin(u * 1.87) + u * 0.13 * sin(j)
      return [
        r * cos(angle),
        -0.96 + (inner ? 1.14 : 0.82) * u + 0.21 * u * cos(j * 7) + 0.18 * sin(4 * u),
        r * sin(angle),
      ]
    }
    crown.grid(
      12,
      6,
      (u, v) => {
        const [x, y, z] = path(u),
          w = a + u * 0.61,
          h = 0.019 + 0.22 * sin(pi * u) ** 0.76
        const arc = h * 0.29 * sin(v * tau),
          side = h * cos(v * tau)
        return [
          x + arc * cos(w) - side * sin(w),
          y + h * 0.34 * sin(v * tau),
          z + arc * sin(w) + side * cos(w),
          shade((0.05 + 0.52 * u * u) * (0.7 + 0.27 * sin(v * tau))).lerp(rim, 0.28 * u ** 5),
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
  const petals = model(group, crown, true),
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
  const flare = new T.Sprite(
    new T.SpriteMaterial({ map: spark, color: site.color, transparent: true, depthWrite: false }),
  )
  group.add(flare)
  const halo = new Skin()
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = 0.57 + 0.56 * sin(i * 7) ** 2,
      y = (i % 11) * 0.17 - 0.55
    const w = 0.009 + 0.015 * cos(i * 1.7) ** 2
    halo.ell([cos(a) * r, y, sin(a) * r], [w, w * 1.6, w], i % 2 ? tint : rim, 3, 4)
  }
  const motes = model(group, halo, true)
  return { site, index, group, pearl, flare, petals, lights, motes, open: 0 }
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

export const overlook = { view: new V(0, -5.55, 11.4), point: new V(0, -3.16, 3) }
export class PearlCurrent {
  private buds = new Set<Chapter>()
  // Let the swimmer see each newly earned bloom on their first return.
  bud(id: Chapter) {
    this.buds.add(id)
  }
  private started = -100
  celebrate(t: number) {
    this.started = t
  }
  passing(t: number) {
    return t - this.started >= 5 && t - this.started < 14
  }
  showing(t: number) {
    return t >= this.started && t - this.started < 19
  }
  root = new T.Group()
  private glint = ring(this.root, 0xffdf79)
  private gaze = new T.Euler()
  private beds = gardens.map(create)
  private schools = gardens.map((s) => shoal(s.color))
  private streamers = gardens.map((s) => shoal(s.color))
  private residents = new Map<Site, Resident>()
  private escort?: Invitation
  private invitation?: Invitation
  readonly guests: Resident['target'][] = []
  followFriend(cam: T.PerspectiveCamera, x: number, y: number) {
    const offer = this.invitation
    if (!offer) return
    const v = this.spot.copy(offer.friend.body.position).project(cam)
    if (v.z < 0 || v.z > 1 || Math.hypot((x - v.x) * cam.aspect, y - v.y) > 0.26 * Math.min(1, cam.aspect))
      return
    this.escort = offer
    return offer.destination
  }
  private rays?: T.Group[]
  private spot = new V()
  private mid = new V()
  private lastEye = new V()
  private nextSight = 0
  private unobstructed = new Set<number>()
  private links = new Set<number>()
  visitors: { id: string; point: T.Vector3; r: number; body: T.Group }[] = []
  // Offer a fork without setting a destination until the player asks for help.
  // Prefer a new neighbour in the direction they're looking.
  onward(progress: Journey, yaw: number) {
    const start = gardens.find((g) => g.id === this.close)
    if (progress.blooming) return
    if (!start) return gardens.find((g) => !progress.awake(g.id))
    let best = Infinity,
      choice: Site | undefined
    for (const [i, site] of gardens.entries()) {
      if (progress.awake(site.id)) continue
      const delta = this.mid.subVectors(site.point, start.point)
      const score =
        (start.links.some((j) => j === i) ? 0 : 4) +
        delta.length() * 0.012 +
        sin(yaw + Math.atan2(delta.z, delta.x))
      if (score < best) {
        best = score
        choice = site
      }
    }
    return choice
  }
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
    for (const i of this.links) {
      const fish = this.streamers[i]
      for (const u of [0, -0.94, -1.86]) {
        this.mid
          .set(u * fish.scale.x, 0, 0)
          .applyQuaternion(fish.quaternion)
          .add(fish.position)
        test(this.mid, gardens[i], 0.64)
      }
    }
    return found
  }
  frame(
    cam: T.PerspectiveCamera,
    progress: Journey,
    dt: number,
    time: number,
    gentle: boolean,
    free: boolean,
    destination?: T.Vector3,
  ) {
    const eye = cam.position
    this.close = undefined
    this.invitation = undefined
    this.glint.visible = false
    this.guests.length = 0
    if (!destination || this.escort?.destination.point !== destination) this.escort = undefined
    for (const friend of this.residents.values()) friend.body.visible = false
    this.links.clear()
    const near = (this.root.visible = eye.y > -45 && Math.abs(eye.x) < 68 && Math.abs(eye.z) < 70)
    if (!near) {
      this.rays?.forEach((r) => (r.visible = false))
      return
    }
    const refresh =
      eye.distanceToSquared(this.lastEye) > 1 || time >= this.nextSight || time < this.nextSight - 0.17
    if (refresh) {
      this.lastEye.copy(eye)
      this.unobstructed.clear()
      this.nextSight = time + 0.15
    }
    const t = gentle ? time * 0.22 : time
    let active: Site | undefined,
      best = 7,
      just: Chapter | undefined
    for (const { site, index, group, pearl, flare, petals, lights, motes } of this.beds) {
      const p = site.point,
        d = p.distanceTo(eye),
        b = this.beds[index],
        fish = this.schools[index]
      fish.visible = false
      const riding = this.escort?.friend === this.residents.get(site) && !!this.escort
      if (!(group.visible = d < 41) && !riding) continue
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
      if (this.close === site.id) this.buds.delete(site.id)
      if (awake && !this.buds.has(site.id)) b.open = gentle || d > 8 ? 1 : Math.min(1, b.open + dt * 0.68)
      const k = smooth(0, 1, b.open)
      const spread = 0.63 + 0.45 * k + 0.033 * sin(1.7 * t + index)
      for (const fan of [petals, lights]) {
        fan.scale.set(spread, 1 - 0.24 * k, spread)
        fan.position.y = -0.24 * k
        fan.rotation.y = index + 0.09 * cos(t + index)
      }
      pearl.position.y = 0.08 + 0.12 * sin(t * 1.87 + index)
      flare.visible = d > 5 && !awake && !progress.blooming
      if (flare.visible) {
        flare.position.y = pearl.position.y
        flare.scale.setScalar((gentle ? 3.1 : 3.1 + 0.35 * sin(2.85 * t + index)) * Math.max(1, d / 19))
        flare.material.opacity = smooth(5, 10, d) * (1 - smooth(29, 39, d))
      }
      pearl.scale.setScalar(0.95 + 0.1 * cos(2.4 * t + index) - 0.38 * k)
      motes.rotation.y = t * 0.42
      motes.position.y = 0.26 * sin(t * 0.96) + 0.32
      motes.scale.setScalar(1 + k * 0.46)
      if (awake && (d < 12 || riding)) {
        let friend = this.residents.get(site)
        if (!friend) {
          friend = new Resident(site.id, this.root, group, index)
          this.residents.set(site, friend)
        }
        const greeting = this.close === site.id && !this.showing(time)
        friend.update(cam, p, t, dt, progress.growth, k, greeting, riding, gentle)
        if (friend.body.visible) this.guests.push(friend.target)
        if (greeting && friend.greeting) {
          // After the migration the friends can show an undiscovered habitat
          // even when the swimmer has left her equipment at home.
          const next = progress.finished
            ? refuges
                .filter((s) => !progress.revealed.includes(s.tool))
                .sort((a, b) => a.point.distanceToSquared(p) - b.point.distanceToSquared(p))[0]
            : this.onward(progress, this.gaze.setFromQuaternion(cam.quaternion, 'YXZ').y)
          if (next) {
            this.invitation = { friend, destination: next }
            this.glint.visible = true
            this.glint.position.copy(friend.body.position)
            this.glint.quaternion.copy(cam.quaternion)
            this.glint.scale.setScalar(gentle ? 0.42 : 0.42 + 0.035 * sin(4 * t))
          }
        }
      }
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
      if (!active || !progress.awake(active.id) || progress.blooming || progress.awake(gardens[i].id))
        continue
      const options: number[] = active.links.filter((j) => !progress.awake(gardens[j].id))
      if (options.length ? !options.some((j) => j === i) : this.onward(progress, 0) !== gardens[i]) continue
      const to = gardens[i],
        p = active.point
      const u = gentle ? 0.17 : (time * 0.119 + i * 0.27) % 1
      const length = p.distanceTo(to.point)
      // Form up where the swimmer can see the fish before they peel off.
      const lane = options.indexOf(i) - (options.length - 1) * 0.5
      const width = Math.min(1, cam.aspect) * Math.tan((cam.fov * pi) / 360) * 3
      const h = Math.tan((cam.fov * pi) / 360) * 3
      const depart = smooth(0.54, 0.98, u)
      fish.position
        .set(lane * width * 0.59, h * (0.35 + 0.05 * sin(u * 10 + i)), -3)
        .applyQuaternion(cam.quaternion)
        .add(eye)
      this.mid.lerpVectors(p, to.point, Math.min(0.87, 14 / length))
      fish.position.lerp(this.mid, depart)
      this.mid.subVectors(to.point, p)
      const across = new V(1, 0, 0).applyQuaternion(cam.quaternion)
      const side = this.mid.dot(across) < 0 ? -1 : 1
      this.mid.normalize().lerp(across.multiplyScalar(side), 1 - depart)
      fish.rotation.y = Math.atan2(-this.mid.z, this.mid.x)
      fish.rotation.z = 0.07 * sin(7 * u + i)
      const scale = (gentle ? 1 : smooth(0, 0.07, u) * smooth(1, 0.85, u)) * Math.min(0.82, width * 0.38)
      fish.scale.setScalar(scale)
      fish.position.addScaledVector(this.mid, scale * (1 - depart))
      fish.visible = fish.scale.x > 0.05
      if (fish.visible) this.links.add(i)
    }
    // The home reef becomes a migration route once every fan has opened.
    const parade = progress.blooming && eye.distanceToSquared(this.mid.set(0, -4, 4)) < 26 * 26
    if (parade && !this.rays) {
      const ray = animal('manta')
      dress(ray, true)
      const companion = () => {
        const group = new T.Group()
        for (const mesh of ray.children as T.Mesh[]) group.add(new T.Mesh(mesh.geometry, mesh.material))
        return group
      }
      this.rays = [ray, companion(), companion()]
      this.root.add(...this.rays)
      this.visitors = this.rays.map((body) => ({ id: 'manta', point: body.position, r: 1, body }))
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
        const seconds = time - this.started
        if (this.showing(time)) {
          // A broad, staggered flyby across the lookout, then rejoin the reef circuit.
          const u = (seconds - 6 - 1.55 * i) * 0.257
          const x = 6.7 * sin(u),
            z = 2.7 + 1.63 * cos(u) - i * 0.87
          const y = -3.24 + (i === 1 ? 0.91 : i === 2 ? -0.97 : 0) + 0.44 * sin(2 * u + i)
          const mix = smooth(0, 2.1, seconds) * (1 - smooth(14, 19, seconds))
          r.position.lerp(this.mid.set(x, y, z), mix)
          const heading = Math.atan2(1.63 * sin(u), 6.7 * cos(u))
          r.rotation.y += mix * Math.atan2(sin(heading - a), cos(heading - a))
          r.rotation.x += 0.21 * mix * cos(u)
        }
      })
    }
    return just
  }
}
