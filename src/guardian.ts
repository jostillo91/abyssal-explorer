import * as T from 'three'
import { animal, animateAnimal } from './animals.ts'
import { V, dress, cos, sin, pi, smooth, clamp } from './ocean.ts'
import { beat, clownfish } from './reefArt.ts'
import { litter, panel, planting, sunShell, shelf } from './guardianArt.ts'
import { visible } from './life.ts'

export const cove = new V(0, -7.12, 20)
export const lookout = new V(0, -6.38, 16.05)
export const gardenKey = 'abyssal.pip.guardian.v1'
export const tasks = [
  'Collect the blue bottle',
  'Collect the red can',
  'Collect the green bottle',
  'Lift the left net float',
  'Lift the middle net float',
  'Lift the right net float',
  'Grow the pink coral',
  'Grow the gold coral',
  'Grow the turquoise coral',
]
const all = 511
function phase(mask: number) {
  return (mask & 7) !== 7 ? 0 : (mask & 63) !== 63 ? 1 : mask !== all ? 2 : 3
}
function restore() {
  try {
    const mask = Number(localStorage.getItem(gardenKey))
    if (Number.isInteger(mask) && mask >= 0 && mask <= all && mask < 1 << ((phase(mask) + 1) * 3)) return mask
  } catch {}
  return 0
}

export class Guardian {
  root = new T.Group()
  private waste: T.Group[] = []
  private nets: T.Group[] = []
  private mirrors: ReturnType<typeof sunShell>[] = []
  private coral: T.Group[] = []
  private friends: T.Group[] = []
  private turtle = animal('turtle')
  private times = Array<number>(9).fill(-100)
  private release = -100
  private greeting = -100
  private wait = 0
  private mask = restore()
  private scratch = new V()
  active = false
  replaying = false
  get stage() {
    return phase(this.mask)
  }
  get finished() {
    return this.mask === all
  }
  constructor() {
    this.root.position.copy(cove)
    shelf(this.root)
    dress(this.turtle, true)
    this.root.add(this.turtle)
    for (let i = 0; i < 3; i++) {
      this.waste.push(litter(this.root, i))
      this.nets.push(panel(this.root))
      this.coral.push(planting(this.root, i))
      this.mirrors.push(sunShell(this.root))
      const fish = clownfish()
      this.friends.push(fish)
      this.root.add(fish)
    }
    this.root.traverse((o) => {
      if (o instanceof T.Mesh && o.material.name === 'ANIMAL') o.material.defines.FRY = 1
    })
    this.root.visible = false
  }
  enter(t: number) {
    this.active = true
    this.wait = t + 0.35
  }
  leave() {
    if (!this.active) return
    this.active = false
    this.greeting = -100
    if (this.replaying) this.mask = all
    this.replaying = false
    this.times.fill(-100)
    this.release = -100
    this.wait = 0
  }
  replay(t: number) {
    if (!this.active || !this.finished || this.wait > t) return false
    this.mask = 0
    this.replaying = true
    this.times.fill(-100)
    this.release = -100
    this.enter(t)
    return true
  }
  available(index: number, t: number) {
    return (
      this.active &&
      !this.finished &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 9 &&
      Math.floor(index / 3) === this.stage &&
      !(this.mask & (1 << index)) &&
      t >= this.wait
    )
  }
  help(index: number, t: number) {
    if (!this.available(index, t)) return
    const old = this.stage
    this.mask |= 1 << index
    this.times[index] = t
    if (this.stage !== old) {
      this.wait = t + [1.1, 3.25, 2.6][old]
      if (old === 1) this.release = t
    }
    if (!this.replaying)
      try {
        localStorage.setItem(gardenKey, String(this.mask))
      } catch {}
    if (this.finished) this.replaying = false
    return { stage: this.stage, advanced: old !== this.stage }
  }
  ready(t: number) {
    return this.active && t >= this.wait
  }
  // A tap on the cove during free swim calls Pip. After restoration, the
  // animals respond independently, including on a later visit.
  hit(cam: T.PerspectiveCamera, x: number, y: number, t: number) {
    if (!this.root.visible || cam.position.distanceToSquared(cove) > 100) return
    const dir = new V(x, y, 0.5).unproject(cam).sub(cam.position).normalize()
    const ray = new T.Ray(cam.position, dir)
    const near = (obj: T.Group, r: number) => {
      const p = this.scratch.copy(obj.position).add(cove)
      return obj.visible && ray.distanceSqToPoint(p) < r * r && visible(cam.position, p)
    }
    if (!this.active) {
      if (ray.distanceSqToPoint(cove) < 1.5 ** 2 && visible(cam.position, cove)) return 'visit'
      return
    }
    if (this.stage >= 2 && near(this.turtle, 0.66)) {
      this.greeting = t
      return 'turtle'
    }
    if (this.friends.some((f) => near(f, 0.36))) {
      this.greeting = t
      return 'fish'
    }
  }
  // The 3D locations are the source of truth for both the animation and the touch targets.
  slots(cam: T.PerspectiveCamera, t: number) {
    const result: { id: number; x: number; y: number; d: number }[] = []
    if (!this.ready(t) || this.finished) return result
    const stage = this.stage,
      parts = [this.waste, this.nets, this.coral][stage]
    for (const [i, g] of parts.entries()) {
      const id = stage * 3 + i
      if (!this.available(id, t)) continue
      const p = this.scratch.copy(g.position).add(cove)
      if (stage === 2) p.y += 0.14
      if (!visible(cam.position, p)) continue
      const distance = p.distanceTo(cam.position)
      p.project(cam)
      if (p.z <= 0 || p.z >= 1 || Math.abs(p.x) > 0.93 || Math.abs(p.y) > 0.91) continue
      const d = clamp(
        ((stage === 0 ? 0.41 : 0.32) * cam.projectionMatrix.elements[5]) /
          (distance * Math.min(1, cam.aspect)),
        0.126,
        0.231,
      )
      result.push({ id, x: 0.5 + 0.5 * p.x, y: 0.5 - 0.5 * p.y, d })
    }
    return result
  }
  update(eye: T.Vector3, t: number, still: boolean) {
    this.root.visible = eye.distanceToSquared(cove) < 24 ** 2
    if (!this.root.visible) return
    const wave = still ? 0 : 1
    const freed = this.stage >= 2
    const age = t - this.release
    const out = freed ? smooth(0.35, 3.5, age) : 0
    const orbit = freed ? smooth(3.5, 7.2, age) : 0
    const dive = out * (1 - orbit)
    const hello = still ? 0 : smooth(0, 0.72, t - this.greeting) * (1 - smooth(1.45, 2.85, t - this.greeting))
    const turn = sin(t * 0.52)
    this.turtle.position.set(
      0.18 * turn + orbit * 1.34 * turn,
      0.02 + 0.09 * sin(t * 1.1) + out * 0.95 + 0.29 * orbit * cos(t),
      0.83 - 1.78 * dive + 0.78 * orbit * cos(t * 0.52) - 1.36 * hello * orbit,
    )
    this.turtle.rotation.set(
      -0.16,
      1.54 - 0.48 * sin(t * 0.71) - orbit * 1.47 * cos(t * 0.52),
      0.15 * dive + 0.05 * cos(t * 2),
      'YXZ',
    )
    this.turtle.scale.setScalar(0.86)
    animateAnimal(this.turtle, t * 1.25)
    for (let i = 0; i < 3; i++) {
      const x = (1 - i) * 0.78
      const w = this.waste[i],
        n = this.nets[i],
        c = this.coral[i]
      const lift = (id: number, duration: number) =>
        this.mask & (1 << id) ? smooth(0, duration, t - this.times[id]) : 0
      const gone = lift(i, 0.68)
      w.visible = gone < 1
      w.position.set(
        x + 0.034 * wave * sin(t + i),
        (i === 1 ? -0.51 : 0.32) + wave * 0.058 * sin(t * 1.5 + i) + gone * 1.4,
        -0.44,
      )
      w.rotation.set(0.23, t * 0.38, 0.47 * (i - 1) + 0.09 * wave * sin(t) + gone * 0.68)
      w.scale.setScalar(1 - gone)
      const up = lift(i + 3, 0.99)
      n.visible = up < 1
      n.position.set((1 - i) * 0.76, 0.63 + 0.034 * wave * sin(t * 1.7 + i * 0.61) + up * 1.94, 0)
      n.scale.set(1 - up, 1 - smooth(0, 0.76, up), 1 - up)
      c.position.set(x, -1.31 + (i === 1 ? 0.16 : 0), -0.26 + (i === 1 ? 0.14 : 0))
      const grown = lift(i + 6, 1.9)
      this.mirrors[i](c.position, freed, grown, still ? 0 : t + i)
      c.scale.setScalar(0.196 + 0.805 * grown)
      const fish = this.friends[i]
      fish.visible = grown > 0.16
      if (!fish.visible) continue
      const a = t * 0.91 + i * 2.1 + 2.6 * hello
      fish.position.set(
        x + 0.32 * cos(a),
        -0.52 + 0.18 * sin(a * 1.8) + 0.33 * (i === 1 ? 1 : 0),
        -0.91 + 0.28 * sin(a),
      )
      fish.rotation.set(0, -a - pi / 2, 0.11 * sin(t * 2 + i), 'YXZ')
      fish.scale.setScalar((0.56 + 0.076 * i) * smooth(0.16, 0.94, grown))
      beat(fish, t + i, false)
    }
  }
}
