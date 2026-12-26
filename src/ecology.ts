import { newcomers } from './coast.ts'
import * as T from 'three'
import { Skin, eye } from './animals.ts'
import { drift, model, ring, tentacles, tinyShrimp } from './biologyArt.ts'
import { V, clamp, cos, pi, sin, smooth } from './ocean.ts'
import { echoClicks, note } from './audio.ts'
import { targets, visible } from './life.ts'
import { floor } from './world.ts'

export const behaviors = ['clown', 'horse', 'manta', 'dolphin', ...newcomers] as const
export type Behavior = (typeof behaviors)[number]
export const shellKey = 'abyssal.pip.sightings.v1'
export class Sightings {
  saved = new Set<Behavior>()
  private times = new Map<Behavior, number>()
  private projected = new V()
  constructor() {
    try {
      const ids = JSON.parse(localStorage.getItem(shellKey) ?? '[]')
      if (Array.isArray(ids)) for (const id of behaviors) if (ids.includes(id)) this.saved.add(id)
    } catch {}
  }
  clearFocus() {
    this.times.clear()
  }
  // Only a sustained view of the actual interaction counts. Never award for a map jump.
  watch(id: Behavior, point: T.Vector3 | undefined, cam: T.PerspectiveCamera, dt: number) {
    if (this.saved.has(id)) return false
    const p = point && this.projected.copy(point).project(cam)
    if (
      !point ||
      !p ||
      !(p.z > 0 && p.z < 1 && Math.abs(p.x) < 0.92 && Math.abs(p.y) < 0.79) ||
      cam.position.distanceToSquared(point) > 81 ||
      !visible(cam.position, point)
    ) {
      this.times.delete(id)
      return false
    }
    const seconds = (this.times.get(id) ?? 0) + Math.min(0.25, dt)
    this.times.set(id, seconds)
    if (seconds < 0.65) return false
    this.saved.add(id)
    try {
      localStorage.setItem(shellKey, JSON.stringify([...this.saved]))
    } catch {}
    return true
  }
}

// The school retreats into the tentacles when a large swimmer passes.
// A little hysteresis keeps the fish from darting back and forth at the threshold.
export class Nursery {
  root = new T.Group()
  private sway = tentacles(this.root)
  private until = 0
  private near = false
  shelter = 0
  constructor(parent: T.Group) {
    this.root.position.set(-0.93, floor(-0.93, 7.42) + 1.42, 7.42)
    this.root.scale.set(1.04, 1.11, 1.06)
    this.root.traverse((o) => {
      if (o instanceof T.Mesh) o.material.defines.FRY = 1
    })
    parent.add(this.root)
  }
  hide(t: number) {
    this.until = t + 4.35
  }
  reset() {
    this.until = 0
    this.near = false
    this.shelter = 0
  }
  update(eye: T.Vector3, dolphin: T.Vector3, t: number, dt: number) {
    const home = this.root.position
    this.root.visible = home.distanceToSquared(eye) < 22 ** 2
    if (this.root.visible) this.sway(t)
    const passing =
      eye.distanceToSquared(home) < (this.near ? 3.35 : 2.65) ** 2 ||
      dolphin.distanceToSquared(home) < 3.45 ** 2
    if (passing && !this.near) this.hide(t)
    this.near = passing
    const cover = t < this.until
    this.shelter += ((cover ? 1 : 0) - this.shelter) * (1 - Math.exp(-(cover ? 4 : 1.9) * dt))
  }
  refuge(p: T.Vector3, i: number, t: number) {
    const home = this.root.position
    p.x += (home.x + (i - 1) * 0.55 + 0.09 * sin(t * 3 + i) - p.x) * this.shelter
    p.y += (home.y + 0.24 + 0.15 * cos(t * 2 + i) - p.y) * this.shelter
    p.z += (home.z + 0.13 + 0.14 * cos(i * 3) - p.z) * this.shelter
    return p
  }
}

// A single reusable particle mesh follows the closest feeding ray.
// Particles enter the current ahead of the ray, then converge at its moving mouth.
export class FilterFeeding {
  root = new T.Group()
  private plankton = drift(this.root, 66, 0.037, 0xffbc46)
  private mouth = new V()
  private burstAt = -100
  constructor(parent: T.Group) {
    parent.add(this.root)
    this.root.visible = false
  }
  pulse(t: number) {
    this.burstAt = t
  }
  update(eye: T.Vector3, t: number) {
    let best = 17 ** 2,
      ray: T.Group | undefined
    for (const a of targets) {
      if (a.id !== 'manta' || !a.body?.visible || a.body.scale.x < 0.25) continue
      const d = eye.distanceToSquared(a.point)
      if (d < best) {
        best = d
        ray = a.body
      }
    }
    this.root.visible = !!ray
    if (!ray) return
    this.root.quaternion.copy(ray.quaternion)
    this.root.scale.copy(ray.scale)
    this.root.position.copy(ray.position)
    this.root.updateMatrix()
    this.mouth.set(1.2, -0.035, 0).applyMatrix4(this.root.matrix)
    const age = t - this.burstAt
    const bloom = age >= 0 && age < 5.8 ? 1 : smooth(0.16, 0.8, cos(t * 0.68))
    this.plankton((i) => {
      const q = (t * 0.47 + i * 0.618034) % 1,
        d = 1 - q
      const swirl = i * 2.4 + t * 0.53
      const k = sin(pi * q) ** 0.48 * (i < 12 ? 0.85 : bloom)
      return [
        1.2 + d * 2.45,
        -0.035 + d * (0.76 * sin(swirl) + 0.16 * cos(i)),
        d * (1.33 * cos(swirl) + 0.32 * sin(i)),
        k,
      ]
    })
    if (bloom > 0.55) return this.mouth
  }
}

// Shrimp drift past the tip of the snout. A short head lift precedes suction.
export function forage(parent: T.Group, horse: T.Group) {
  const food = tinyShrimp(parent)
  const snout = new V()
  let caught = false
  return (t: number, age: number, quiet: boolean) => {
    const q = age < 5.8 ? age : (age - 5.8) % 6.4
    const strike = smooth(3.04, 3.35, q)
    horse.rotation.z += 0.2 * smooth(2.96, 3.28, q) * (1 - smooth(3.4, 3.86, q))
    horse.updateMatrix()
    snout.set(0.468, 0.434, 0).applyMatrix4(horse.matrix)
    food.visible = q >= 1.32 && q < 3.35
    if (q < 3) caught = false
    if (food.visible) {
      food.scale.setScalar(1.35 * smooth(1.32, 1.87, q) * (1 - smooth(3.18, 3.35, q)))
      food.position.copy(snout)
      food.position.z -= (1 - strike) * (0.38 + 0.58 * (1 - smooth(1.5, 3.04, q)))
      food.position.y += (1 - strike) * (0.09 * sin(t * 6) + 0.14)
      food.rotation.set(0, pi / 2, 0.24 * sin(t * 7))
    }
    if (!caught && q >= 3.2 && q < 3.9) {
      if (!quiet) note(950, 310, 0.13, 0.16)
      caught = true
    }
    return q >= 2.63 && q < 4.7
  }
}

// A compact silver school. Each fish steers away from both dolphins and
// the swimmer, then returns to its moving formation without resetting its pose.
export class BaitSchool {
  private fish: T.Group[] = []
  private velocities: T.Vector3[] = []
  private rings: T.Group[]
  private origin = new V()
  focus = new V()
  private aim = new V()
  private bearing = new T.Quaternion()
  private turn = new T.Euler()
  private path = new V()
  follow(body: T.Group, index: number, t: number, weight: number) {
    if (!weight) return
    // The pair close in from opposite sides of the shoal.
    const a = t * 0.94 + index * pi
    this.path.set(-0.9 + 1.08 * cos(a), 0.15 + 0.29 * sin(a * 2), 1.72 * sin(a))
    this.path.addScaledVector(this.focus, 0.48)
    body.position.lerp(this.path, weight)
    // Bank along the tangent while keeping a slight inward heading.
    const d = this.diff.subVectors(this.focus, body.position).multiplyScalar(0.36)
    d.x -= 1.08 * sin(a)
    d.y += 0.58 * cos(a * 2)
    d.z += 1.72 * cos(a)
    this.turn.set(0, -Math.atan2(d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.73, 'YXZ')
    body.quaternion.slerp(this.bearing.setFromEuler(this.turn), weight)
  }
  private diff = new V()
  private force = new V()
  private last = -1
  private previous = -1
  private selected = 0
  private normal = new V(0, 0, 1)
  constructor(parent: T.Group) {
    const s = new Skin()
    s.ell([0, 0, 0], [0.186, 0.059, 0.043], (_, a) => (cos(a) > 0.2 ? 0x339ed4 : 0xbafbed), 10, 7)
    for (const side of [-1, 1]) {
      s.tube(
        (u) => [-0.138 - u * 0.108, side * u * 0.073, 0],
        (u) => 0.027 - 0.018 * u,
        0xffcc59,
        5,
        4,
      )
      eye(s, 0.109, 0.016, side * 0.035, 0.018, 0x092737)
    }
    const first = model(parent, s)
    for (let i = 0; i < 16; i++) {
      const f = i ? first.clone() : first
      if (i) parent.add(f)
      f.position.set(-0.36 + 0.45 * sin(i), 0.6 + 0.4 * sin(i * 2.4), 0.9 * cos(i * 2.4))
      this.fish.push(f)
      this.velocities.push(new V(0, 0, 0.33))
    }
    this.rings = [ring(parent, 0x72fff7), ring(parent, 0xadfbff), ring(parent, 0xffd36a)]
  }
  update(t: number, age: number, pod: T.Group[], swimmer: T.Vector3, quiet: boolean) {
    const dt = clamp(t - this.previous, 0, 0.18)
    this.previous = t
    let nearest = Infinity
    this.focus.setScalar(0)
    const swimmers = [pod[0].position, pod[1].position, swimmer]
    for (const [i, f] of this.fish.entries()) {
      const p = f.position,
        v = this.velocities[i],
        a = i * 2.4
      const target = this.force.set(
        -0.6 + 0.45 * sin(t * 0.68 + a),
        0.53 + 0.4 * cos(a + t),
        1.1 * sin(t * 0.81) + 0.97 * sin(a),
      )
      target.sub(p).multiplyScalar(2.3)
      for (const other of swimmers) {
        const away = this.diff.subVectors(p, other)
        const dist = away.length()
        if (dist < 2.1) target.addScaledVector(away, (4.2 * (2.1 - dist)) / (dist + 0.03))
      }
      v.addScaledVector(target, dt)
        .multiplyScalar(Math.exp(-1.6 * dt))
        .clampLength(0, 2.45)
      p.addScaledVector(v, dt)
      this.focus.addScaledVector(p, 1 / this.fish.length)
      f.rotation.set(0, -Math.atan2(v.z, v.x), Math.atan2(v.y, Math.hypot(v.x, v.z)), 'YXZ')
      for (const [j, body] of pod.entries()) {
        const d = body.position.distanceToSquared(p)
        if (d < nearest) {
          nearest = d
          this.selected = j
        }
      }
    }
    const q = age % 5.3
    if (q < this.last || this.last < 0) {
      // Keep one dolphin for the outgoing click and its reply.
      this.source = this.selected
      if (!quiet && q < 0.65) echoClicks(false)
    }
    if (this.last < 1.23 && q >= 1.23 && q < 1.7 && !quiet) echoClicks(true)
    this.last = q
    const body = pod[this.source]
    body.updateMatrix()
    this.origin.set(0.66, 0.085, 0).applyMatrix4(body.matrix)
    this.aim.copy(this.fish[4].position)
    this.diff.subVectors(this.aim, this.origin).normalize()
    this.rings.forEach((o, i) => {
      const back = i === 2
      const u = back ? (q - 1.23) / 1.24 : q - 0.23 * i
      o.visible = u >= 0 && u <= 1
      if (!o.visible) return
      o.position.lerpVectors(this.origin, this.aim, back ? 1 - u : u)
      o.quaternion.setFromUnitVectors(this.normal, this.diff)
      o.scale.setScalar(0.11 + u * 0.26)
    })
    return q < 2.47
  }
  private source = 0
}
