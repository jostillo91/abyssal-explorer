import * as T from 'three'
import { Skin, eye } from './animals.ts'
import { beat } from './reefArt.ts'
import { V, clamp, sin, cos, pi, tau, dress, smooth } from './ocean.ts'
import { places, isPlace, landings, type Place } from './routes.ts'

export const schoolKey = 'abyssal.pip.school.v1'
const colors: Record<Place, [number, number, number]> = {
  rainbow: [0xff406c, 0xffb424, 0xfff4cb],
  forest: [0x10bd85, 0xbef643, 0xfff4a1],
  lagoon: [0x1680ff, 0x23e5f4, 0xffdb40],
  ship: [0xff891b, 0xffda38, 0x622a64],
  cave: [0x994af9, 0xff65cd, 0x46ffff],
}
// Each habitat has its own fin profile, flank pattern and tail.
function fry(id: Place) {
  const skin = new Skin(),
    [a, b, c] = colors[id]
  const tall = id === 'forest' || id === 'cave',
    round = id === 'ship'
  const h = round ? 0.294 : tall ? 0.25 : 0.2
  const r = (u: number) => Math.pow(Math.max(0, sin(pi * u)), round ? 0.48 : 0.65) * (0.72 + 0.48 * u)
  skin.grid(
    36,
    22,
    (u, v) => {
      const angle = v * tau,
        y = cos(angle),
        z = sin(angle)
      const base = new T.Color(a).lerp(new T.Color(b), clamp(0.25 + 0.32 * y + 0.29 * cos(4 * u)))
      let mark = false
      if (id === 'rainbow') mark = u < 0.56 && Math.abs(sin(12 * u + 0.55 * y)) < 0.44
      if (id === 'lagoon') mark = Math.abs(y - 0.31 * sin(6 * u)) < 0.23 && u < 0.62
      if (id === 'forest') mark = u < 0.57 && sin(u * 25 - y * 2) > 0.27
      if (id === 'cave') mark = u < 0.56 && cos(16 * u + y * 3) > 0.42
      if (mark) base.lerp(new T.Color(c), 0.92)
      base.lerp(new T.Color(0xfff8ce), smooth(0.42, 0.93, -y) * 0.94)
      return [-0.326 + 0.755 * u, h * r(u) * y, 0.185 * r(u) * z, base]
    },
    true,
    true,
  )
  const tail = id === 'lagoon' || tall
  for (const sign of [-1, 1]) {
    skin.fin(
      (u) => [
        -0.22 - 0.31 * u,
        -0.44 - (tail ? 0.125 : 0.035) * u - 0.04 * sin(pi * u),
        sign * u * (tail ? 0.239 : 0.162),
        0,
      ],
      [0, 0, 1],
      0.037,
      (u) => (u > 0.75 ? c : b),
      false,
      9,
    )
    skin.fin(
      (u) => [0.17 - (tall ? 0.37 : 0.29) * u, -0.26 + 0.06 * u, sign * (0.088 + h * 0.9 * u), 0],
      [0, 0, 1],
      0.03,
      (u) => (u > 0.8 ? b : a),
      false,
      9,
    )
    skin.fin(
      (u) => [0.08 - 0.27 * u, -0.066 - 0.13 * u, -0.032 - 0.078 * u, sign * (0.134 + 0.12 * u)],
      [0, 1, 0],
      0.033,
      b,
      false,
      8,
    )
    eye(skin, 0.26, 0.041, sign * 0.135, 0.098, 0x167893)
    skin.tube(
      (u) => [0.354 + 0.062 * u, -0.059 - 0.02 * sin(pi * u), sign * (0.097 - 0.061 * u)],
      0.009,
      0x411332,
      7,
      4,
    )
    for (let j = 0; j < 6; j++) {
      const u = 0.23 + 0.057 * j,
        y = 0.44 * sin(5 * j)
      if (!round && j % 2) continue
      skin.ell(
        [-0.326 + 0.755 * u, h * r(u) * y, sign * 0.185 * r(u) * Math.sqrt(1 - y * y)],
        [0.024, 0.022, 0.012],
        round ? c : 0xfffac5,
        6,
        4,
      )
    }
    if (round)
      for (let j = 0; j < 8; j++) {
        const u = 0.18 + 0.086 * j
        skin.tube(
          (v) => [-0.326 + 0.755 * u - 0.026 * v, sign * h * r(u) * (0.94 + 0.22 * v), 0],
          (v) => 0.021 * (1 - v),
          b,
          3,
          5,
        )
      }
  }
  const g = new T.Group()
  skin.attach(g)
  dress(g, true)
  const material = (g.children[0] as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material
  material.defines.FRY = 1
  return g
}

export function fishBadge(id: Place) {
  const [a, b, c] = colors[id].map((n) => '#' + n.toString(16).padStart(6, '0'))
  return `<svg viewBox="0 0 106 82" aria-hidden="true"><path fill="${b}" stroke="#fff9dc" stroke-width="6" stroke-linejoin="round" d="M31 35Q3 9 7 34L11 43L7 57Q4 74 33 53Q48 79 79 66Q109 52 94 30Q79 11 59 18Q43 2 36 10L40 23Z"/><ellipse fill="${a}" cx="62" cy="42" rx="35" ry="26"/><path fill="${c}" d="M47 19Q26 40 47 65L55 67Q39 42 56 16Z"/><path fill="${b}" d="M63 47Q31 38 45 57Q58 62 63 47"/><circle fill="#082340" stroke="white" stroke-width="3" cx="75" cy="37" r="10"/><circle fill="white" cx="78" cy="34" r="3"/><path fill="none" stroke="#331734" stroke-width="3" stroke-linecap="round" d="M81 52Q86 58 91 51"/></svg>`
}

// X, Y and diameter are fractions of the viewport and its short edge.
// The same coordinates drive the touch rings and the real 3D fish inside them.
export function bubblesAt(aspect: number, t: number, place: Place, still: boolean) {
  const wide = aspect > 1.3,
    narrow = aspect < 0.76
  const d = wide ? 0.202 : narrow ? 0.249 : 0.217
  const p = places.indexOf(place)
  return [0, 1, 2].map((i) => {
    const phase = t * (0.77 + p * 0.086) + 2.1 * i + p
    const sway = still ? 0 : 0.019
    const x = 0.5 + (i - 1) * (wide ? 0.183 : narrow ? 0.308 : 0.275) + sway * sin(phase)
    const y =
      (i === 1 ? (wide ? 0.526 : narrow ? 0.585 : 0.56) : wide ? 0.335 : narrow ? 0.304 : 0.303) +
      sway * cos(phase * 1.3)
    return { x, y, d }
  })
}

export class School {
  root = new T.Group()
  saved = new Set<Place>()
  private members = new Map<Place, T.Group>()
  private pods: T.Group[] = []
  private freed = [0, 0, 0]
  private dance = -50
  private finished = -50
  private joined?: Place
  private lastSlot = -1
  private goal = new V()
  private rotation = new T.Euler()
  private turn = new T.Quaternion()
  private start = 0
  private hint = 0
  site?: Place
  constructor() {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(schoolKey) || '[]')
      if (Array.isArray(data)) for (const p of data) if (isPlace(p)) this.saved.add(p)
    } catch {}
    for (const id of places) {
      const g = fry(id)
      this.members.set(id, g)
      this.root.add(g)
      g.visible = false
    }
  }
  get remaining() {
    return this.site ? this.freed.filter((t) => t === Infinity).length : 0
  }
  trapped(i: number) {
    return !!this.site && this.freed[i] === Infinity
  }
  begin(id: Place, t: number) {
    if (this.site === id && this.remaining) return
    this.leave()
    this.site = id
    this.start = t + 1.3
    this.hint = this.start
    this.freed.fill(Infinity)
    // Three copies share one animated skin and shader.
    this.pods = this.freed.map(() => {
      const g = new T.Group()
      const src = this.members.get(id)!.children[0] as T.Mesh
      g.add(new T.Mesh(src.geometry, src.material))
      this.root.add(g)
      g.visible = false
      return g
    })
  }
  leave() {
    for (const g of this.pods) this.root.remove(g)
    this.pods = []
    this.site = undefined
  }
  reset() {
    this.leave()
    this.finished = this.dance = -50
    for (const g of this.members.values()) g.visible = false
  }
  ready(t: number) {
    return this.remaining > 0 && t >= this.start
  }
  prompt(t: number) {
    if (!this.ready(t) || t < this.hint) return
    const first = this.hint === this.start
    this.hint = first ? t + 8 : Infinity
    return first ? 'popReplay' : 'popHint'
  }
  pop(i: number, t: number) {
    if (!this.site || !this.ready(t) || !this.trapped(i)) return
    const id = this.site
    this.freed[i] = t
    this.hint = t + 8
    const left = this.remaining
    const fresh = !left && !this.saved.has(id)
    if (!left) {
      if (fresh) {
        this.saved.add(id)
        try {
          localStorage.setItem(schoolKey, JSON.stringify([...this.saved]))
        } catch {}
      }
      this.finished = t
      this.dance = t
      this.joined = id
      this.lastSlot = i
      const fish = this.members.get(id)!
      fish.position.copy(this.pods[i].position)
      fish.quaternion.copy(this.pods[i].quaternion)
      fish.scale.copy(this.pods[i].scale)
      fish.visible = true
    }
    return { id, left, fresh }
  }
  canReplay(t: number) {
    return t - this.finished > 2
  }
  pick(cam: T.PerspectiveCamera, x: number, y: number) {
    let closest: Place | undefined
    let best = 0.15 * Math.min(1, cam.aspect)
    for (const [id, g] of this.members) {
      if (!g.visible) continue
      const p = this.goal.copy(g.position).project(cam)
      const d = Math.hypot((p.x - x) * cam.aspect, p.y - y)
      if (d < best && p.z < 1 && p.z > 0) {
        best = d
        closest = id
      }
    }
    return closest
  }
  trick(t: number, id?: Place) {
    this.dance = t
    this.joined = id
  }
  update(cam: T.PerspectiveCamera, t: number, dt: number, still: boolean, following: boolean) {
    const h = 1 / cam.projectionMatrix.elements[5],
      a = cam.aspect,
      short = Math.min(1, a)
    const frame = (x: number, y: number, z: number) =>
      this.goal
        .set((2 * x - 1) * z * h * a, (1 - 2 * y) * z * h, -z)
        .applyQuaternion(cam.quaternion)
        .add(cam.position)
    if (
      this.site &&
      (following ||
        cam.position.distanceToSquared(landings[this.site].point) > 64 ||
        (!this.remaining && this.canReplay(t)))
    )
      this.leave()
    const slots = this.site && t >= this.start ? bubblesAt(a, t, this.site, still) : []
    for (const [i, slot] of slots.entries()) {
      const g = this.pods[i],
        age = t - this.freed[i],
        u = smooth(0, still ? 0.18 : 1.58, age)
      g.visible = u < 1 && (this.remaining > 0 || i !== this.lastSlot)
      if (!g.visible) continue
      const side = i === 0 ? -1 : 1
      const z = 0.68 + 2.4 * u
      g.position.copy(frame(slot.x + side * 0.46 * u, slot.y - 0.64 * u + 0.05 * sin(u * tau), z))
      g.scale.setScalar(2 * h * 0.68 * short * slot.d * 0.8 * (1 - u * 0.94))
      const dir = age >= 0 ? side : -side
      g.quaternion
        .copy(cam.quaternion)
        .multiply(
          this.turn.setFromEuler(
            this.rotation.set(0, dir > 0 ? -0.21 : pi + 0.21, 0.1 * sin(3 * t + i) + dir * 0.5 * u, 'YXZ'),
          ),
        )
    }
    let index = 0
    const total = this.saved.size
    for (const [id, g] of this.members) {
      if (this.saved.has(id) || id === this.site) beat(g, t * 0.92 + places.indexOf(id), false)
      if (!this.saved.has(id)) continue
      const i = index++,
        age = t - this.dance,
        phase = t * 1.07 + 2 * i
      const spin = still ? 0 : smooth(0, 0.85, age) * (1 - smooth(2.8, 4.35, age))
      const u = i / Math.max(1, total - 1)
      const theta = (tau * i) / total + Math.min(1, age / 3.2) * tau
      const x = 0.74 + 0.055 * sin(phase) + 0.076 * cos(phase * 0.43) - 0.14 * (i % 2)
      const y = 0.49 + (total === 1 ? 0 : (u - 0.5) * 0.54) + 0.042 * cos(phase)
      const z = 1.64 + 0.18 * cos(phase) + 0.22 * (i % 2)
      // Keep the three bubbles clear when older friends are swimming with Pip.
      const watching = this.ready(t)
      const goal = watching
        ? frame(
            a < 0.76 ? 0.5 + (i - (total - 1) * 0.5) * 0.155 : 0.9,
            a < 0.76 ? 0.166 : 0.47 + (i - (total - 1) * 0.5) * 0.083,
            z,
          )
        : frame(x + spin * (0.5 + 0.31 * cos(theta) - x), y + spin * (0.44 + 0.22 * sin(theta) - y), z)
      const gain = 1 - Math.exp(-dt * (still ? 10 : 5.3 + i * 0.36))
      const size = h * short * z * (watching ? 0.155 : a < 1 ? 0.265 : 0.192) * (1 + 0.32 * spin)
      if (!g.visible || g.position.distanceToSquared(goal) > 4.4) {
        g.position.copy(goal)
        g.scale.setScalar(size)
        g.quaternion.copy(cam.quaternion)
        g.visible = true
      }
      g.position.lerp(goal, gain)
      if (g.position.distanceToSquared(cam.position) < 0.78) g.position.copy(goal)
      g.scale.setScalar(g.scale.x + (size - g.scale.x) * gain)
      const angle = pi + 0.36 + 0.46 * sin(phase * 0.78)
      const roll = spin * tau + (id === this.joined && !still ? tau * smooth(0.1, 1.1, age) : 0)
      this.turn
        .setFromEuler(this.rotation.set(roll, angle, 0.19 * sin(phase * 2), 'YZX'))
        .premultiply(cam.quaternion)
      g.quaternion.slerp(this.turn, gain)
    }
    return slots
  }
}
