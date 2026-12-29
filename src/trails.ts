import * as T from 'three'
import { V, sin, cos, smooth, pi, dress } from './ocean.ts'
import { Skin, animal, animateAnimal } from './animals.ts'
import { beat, clownfish, dolphin, starfish } from './reefArt.ts'
import { model, drift, ring, tentacles } from './biologyArt.ts'
import { coastal } from './coast.ts'
import { note, echoClicks } from './audio.ts'
import type { Chapter } from './journey.ts'
import type { Line } from './reefVoice.ts'

export type TrailId = Exclude<Chapter, 'garden'>
type Point = [number, number, number]
type Action = 'school' | 'hide' | 'plankton' | 'feed' | 'eyes' | 'den' | 'click' | 'echo' | 'breach' | 'song'
function stop(view: Point, point: Point, action: Action, line: Line) {
  return { view: new V(...view), point: new V(...point), action, line }
}
export const trails = {
  clown: [
    stop([0, -5.7, 10], [0, -6, 6.4], 'school', 'trailDot'),
    stop([-2, -5.9, 2], [-2, -6.35, -1.6], 'hide', 'trailHome'),
  ],
  manta: [
    stop([3, -3, -7], [3, -3.4, -11], 'plankton', 'trailSpecks'),
    stop([4, -4, -18], [4, -4, -22], 'feed', 'trailFeed'),
  ],
  octopus: [
    stop([-14, -7.6, -2], [-17.55, -8.3, -2], 'eyes', 'trailEyes'),
    stop([-27, -12.15, -2], [-31, -13.5, -2], 'den', 'trailDen'),
  ],
  dolphin: [
    stop([-3.7, -5.8, -6], [-3.7, -5.8, -10], 'click', 'trailClick'),
    stop([-3.7, -6.6, -16], [-3.7, -6.6, -20], 'echo', 'trailBubbles'),
  ],
  whale: [
    stop([13, -3, 19], [17, -3, 19], 'breach', 'trailCalf'),
    stop([24, -3, 22], [28, -3, 22], 'song', 'trailCall'),
    stop([31, -4, 12], [31, -4, 8], 'song', 'trailCloser'),
  ],
} as const

type Part = { g: T.Group; radius: number; move: (t: number, k: number) => void; label: string }
type Stop = ReturnType<typeof stop>
type Flavor =
  | 'dot'
  | 'plain'
  | 'anemone'
  | 'weed'
  | 'plankton'
  | 'star'
  | 'manta'
  | 'octopus'
  | 'rock'
  | 'dolphin'
  | 'fish'
  | 'whale'
  | 'call'
function part(kind: Flavor): Part {
  const g = new T.Group()
  const make = (label: string, radius: number, move: Part['move'] = () => {}) => ({ g, label, radius, move })
  if (kind === 'dot' || kind === 'plain' || kind === 'dolphin') {
    const big = kind === 'dolphin',
      a = big ? dolphin() : clownfish()
    if (kind === 'plain') {
      const m = a.children[0] as T.Mesh,
        attr = m.geometry.attributes.color
      for (let i = 0; i < attr.count; i++) attr.setXYZ(i, 0.04, 0.46 + 0.19 * sin(i * 0.39), 0.89)
    }
    a.scale.setScalar(big ? 0.72 : 0.99)
    g.add(a)
    return make(
      big ? 'Send a click' : kind === 'plain' ? 'Blue fish' : 'Striped clownfish',
      big ? 0.74 : 0.35,
      (t, k) => {
        a.rotation.y = 0.34 * sin(1.5 * t) + k * pi
        a.position.y = 0.105 * sin(t * 2)
        beat(a, t, big)
      },
    )
  }
  if (kind === 'anemone' || kind === 'weed') {
    const a = new T.Group()
    g.add(a)
    const sway = tentacles(a)
    a.scale.setScalar(0.57)
    if (kind === 'weed')
      a.traverse((o) => {
        if (o instanceof T.Mesh) {
          const attr = o.geometry.attributes.color
          for (let i = 0; i < attr.count; i++) attr.setXYZ(i, 0.03, 0.58 + 0.21 * sin(i * 0.1), 0.46)
        }
      })
    return make(kind === 'weed' ? 'Green fronds' : 'Pink tentacles', 0.51, (t, k) => {
      sway(t)
      a.scale.setScalar(0.57 + k * 0.13)
    })
  }
  if (kind === 'star') {
    g.add(starfish())
    return make('Starfish', 0.35, (t) => (g.rotation.z = 0.37 * sin(t)))
  }
  if (kind === 'plankton') {
    const mote = drift(g, 36, 0.041, 0xffbd47)
    return make('Drifting plankton', 0.42, (t, k) =>
      mote((i) => [
        0.36 * sin(i * 7 + t),
        0.31 * cos(i * 3.48 + t),
        0.18 * sin(i * 1.8),
        (0.94 + 0.24 * sin(t + i)) * (1 - k),
      ]),
    )
  }
  if (kind === 'manta') {
    const a = animal(kind)
    dress(a, true)
    g.add(a)
    a.scale.setScalar(0.37)
    return make('Feeding manta', 0.68, (t) => {
      a.rotation.set(0.13, -pi * 0.5, 0.1 * sin(t))
      animateAnimal(a, t)
    })
  }
  if (kind === 'octopus' || kind === 'whale') {
    const a = new T.Group(),
      move = coastal(kind, a)
    const big = kind === 'whale'
    a.scale.setScalar(big ? 0.79 : 0.48)
    g.add(a)
    return make(big ? 'Whale flukes' : 'Hidden eyes', big ? 0.85 : 0.49, (t, k) => {
      move(t, big ? (k ? 0 : 12) : 1.85 + k * 3, true)
    })
  }
  if (kind === 'rock') {
    const s = new Skin()
    for (let j = 0; j < 4; j++)
      s.ell(
        [j ? 0.29 * sin(4 * j) : 0, j ? -0.22 : -0.12, 0.08 * cos(j)],
        [j ? 0.23 : 0.43, j ? 0.18 : 0.46, 0.33],
        (u, a) =>
          new T.Color(0x30466c).lerp(
            new T.Color(0xb6ae91),
            0.5 + 0.18 * cos(a * 9 + 14 * u) + 0.19 * sin(31 * u),
          ),
        13,
        14,
      )
    model(g, s)
    return make('Stone', 0.49)
  }
  if (kind === 'fish') {
    const pod = Array.from({ length: 5 }, () => clownfish())
    g.add(...pod)
    return make('Fish behind bubbles', 0.44, (t) =>
      pod.forEach((f, i) => {
        f.position.set(0.23 * sin(i * 4 + t), i * 0.119 - 0.21, 0.1 * sin(t + i))
        f.scale.setScalar(0.43)
        beat(f, t + i, false)
      }),
    )
  }
  const halo = ring(g, 0x98eeff)
  const bubbles = drift(g, 17, 0.031, 0xa4ffff)
  return make('Listen to the water', 0.42, (t, k) => {
    halo.scale.setScalar(0.27 + 0.03 * sin(t * 3) + 0.3 * k)
    bubbles((i) => [0.21 * sin(i * 2.4 + t), 0.36 * sin(i * 17 + t * 2), 0.08 * cos(i), 1])
  })
}

// Each encounter stays in world space while the player looks away, swims closer,
// or follows another route. The three touch targets are projected from the models.
export class Trail {
  root = new T.Group()
  id?: TrailId
  index = 0
  private cache = new Map<string, Part>()
  parts: Part[] = []
  private home = new V()
  private pulses = [ring(this.root, 0xffdb79), ring(this.root, 0x63ffff)]
  private target = 0
  private age = 0
  private beatAt = -5
  private success = -1
  private answered = new Map<number, number>()
  private announced = false
  hint = false
  ready = false
  get stop(): Stop {
    return trails[this.id!][this.index]
  }
  get next() {
    return this.id && this.index + 1 < trails[this.id].length
  }
  get line() {
    return this.stop.line
  }
  get won() {
    return this.success >= 0
  }
  get answer() {
    return this.stop.action === 'feed' ? ([1, 2, 3].find((i) => !this.answered.has(i)) ?? -1) : this.target
  }
  get active() {
    return !!this.id
  }
  get subject() {
    return this.id === 'clown' && this.stop.action === 'hide' ? undefined : this.id
  }
  get animal() {
    if (!this.active || !this.ready || !this.subject) return
    const i = ['feed', 'click', 'breach', 'echo', 'song'].includes(this.stop.action) ? 0 : this.target
    if (this.stop.action === 'plankton') return
    const body = this.parts[i].g
    return { id: this.subject, point: body.getWorldPosition(new V()), r: 0.5, body }
  }
  remind() {
    if (this.active && !this.won) this.announced = false
  }
  end() {
    this.id = undefined
    this.root.visible = this.ready = false
    for (const { g } of this.parts) g.removeFromParent()
    this.parts = []
  }
  begin(id: TrailId, index = 0, seed = Math.random()) {
    this.end()
    this.id = id
    this.index = index
    this.age = 0
    this.beatAt = -5
    this.success = -1
    this.hint = this.announced = false
    this.answered.clear()
    const action = this.stop.action
    const roles: Record<Action, Flavor[]> = {
      school: ['dot', 'plain', 'plain'],
      hide: ['anemone', 'weed'],
      plankton: ['plankton', 'star'],
      feed: ['manta', 'plankton', 'plankton', 'plankton'],
      eyes: ['octopus', 'rock'],
      den: ['octopus', 'rock', 'rock'],
      click: ['dolphin'],
      echo: ['dolphin', 'fish', 'rock'],
      breach: ['whale'],
      song: ['whale', 'call', 'call'],
    }
    const list = roles[action]
    const hero = ['echo', 'song'].includes(action)
    this.target = hero ? 1 : 0
    if (action !== 'feed') {
      const j = this.target + Math.floor(seed * (list.length - this.target))
      ;[list[j], list[this.target]] = [list[this.target], list[j]]
      this.target = j
    }
    this.parts = list.map((role, i) => {
      const key = role + list.slice(0, i).filter((k) => k === role).length
      let actor = this.cache.get(key)
      if (!actor) {
        actor = part(role)
        this.cache.set(key, actor)
      }
      this.root.add(actor.g)
      return actor
    })
    const { point, view } = this.stop
    this.root.position.copy(point)
    this.root.lookAt(view)
    this.root.visible = true
    this.pulses.forEach((p) => (p.visible = false))
  }
  can(i: number) {
    return (
      this.ready &&
      !this.won &&
      !!this.parts[i] &&
      !this.answered.has(i) &&
      (i !== 0 || !['echo', 'feed', 'song'].includes(this.stop.action))
    )
  }
  choose(i: number, quiet: boolean) {
    if (!this.can(i)) return
    if (this.stop.action === 'feed') {
      this.answered.set(i, this.age)
      if (this.answered.size < 3) return 'more'
    } else if (i !== this.target) {
      this.hint = true
      this.beatAt = -5
      return 'retry'
    }
    this.success = this.age
    if (!quiet && this.stop.action === 'click') echoClicks(false)
    return 'solved'
  }
  frame(cam: T.PerspectiveCamera, dt: number, quiet: boolean, gentle: boolean, following: boolean) {
    if (!this.id) return
    const { point, view, action } = this.stop
    const projected = this.home.copy(point).project(cam)
    const near =
      cam.position.distanceTo(view) < 1.65 &&
      projected.z > 0 &&
      projected.z < 1 &&
      Math.abs(projected.x) < 0.65 &&
      Math.abs(projected.y) < 0.66
    this.ready = !following && near
    const d = cam.position.distanceTo(point)
    this.root.visible = d < 30
    if (!this.root.visible) return
    if (this.ready || this.won) this.age += dt
    const t = this.age,
      k = this.won ? smooth(0, 1.75, t - this.success) : 0
    if (t > 7 || quiet) this.hint = true
    const scale = Math.min(
      1.25,
      (Math.tan((cam.fov * pi) / 360) * Math.min(1, cam.aspect) * view.distanceTo(point)) / 1.33,
    )
    this.root.scale.setScalar(scale)
    const hero = ['feed', 'echo', 'song'].includes(action)
    const count = this.parts.length - Number(hero)
    this.parts.forEach(({ g, move }, i) => {
      const j = i - Number(hero)
      const x = j < 0 ? 0 : (j - (count - 1) / 2) * (count === 3 ? 0.84 : 1.3)
      const y = j < 0 ? 0.52 : hero ? -0.49 : action === 'hide' ? 0.13 : count === 3 ? 0.18 * cos(j * pi) : 0
      g.position.set(x, y, 0)
      g.scale.setScalar(1)
      const done = this.answered.has(i)
      const swept = done ? smooth(0, 0.91, t - this.answered.get(i)!) : 0
      if (action === 'feed' && done) g.position.lerp(this.parts[0].g.position, 0.94 * swept)
      if (action === 'school' && !gentle) g.position.y += 0.18 * sin(t * 1.33 + i)
      if (action === 'breach') g.position.x = 0.12
      if (action === 'song' && i === 0) g.scale.setScalar(0.73)
      if (action === 'echo' && i === 0) g.scale.setScalar(0.83)
      if (this.won && i !== this.target && (!hero || i > 0) && !done) g.scale.multiplyScalar(1 - k * 0.99)
      if (this.won && hero && i === 0 && action !== 'feed')
        g.position.lerp(new V(this.parts[this.target].g.position.x, -0.15, 0.04), k)
      move(gentle ? t * 0.25 : t, done ? swept : i === this.target ? k : 0)
    })
    // A centered reef can still have its outside choices clipped in portrait.
    // Test the actual animated targets before speaking or allowing a hint.
    if (this.ready && !this.won) {
      for (let i = 0; i < this.parts.length; i++) {
        if (action === 'feed' ? !this.can(i) : i !== this.target) continue
        const v = this.parts[i].g.getWorldPosition(this.home).project(cam)
        // Reserve the lower left for the trail exit and equipment on narrow phones.
        const underControls = cam.aspect < 1 ? v.y < -0.35 && v.x < 0 : v.x < -0.48 && v.y < 0.32
        if (underControls || Math.abs(v.x) > 0.84 || Math.abs(v.y) > 0.68 || v.z < 0 || v.z > 1) {
          this.ready = false
          break
        }
      }
    }
    if (this.ready && !this.won && t - this.beatAt > 3.1) {
      this.beatAt = t
      const pan = this.target === 1 ? -0.72 : 0.72
      if (!quiet && action === 'echo') {
        echoClicks(false)
        echoClicks(true, pan)
      }
      if (!quiet && action === 'song') {
        note(166, 356, 1.02, 0.19, 0, pan)
        note(352, 153, 1.37, 0.14, 0.84, pan)
        note(82, 119, 1.64, 0.1, 0.2, pan)
      }
    }
    this.pulses.forEach((p, i) => {
      const q = (t - this.beatAt - 0.24 * i) / 2.1
      p.visible = ['song', 'echo'].includes(action) && q >= 0 && q < 1 && !this.won
      if (!p.visible) return
      p.position.lerpVectors(
        this.parts[0].g.position,
        this.parts[this.target].g.position,
        action === 'song' ? 1 : 1 - Math.abs(q * 2 - 1),
      )
      p.position.z = 0.15
      p.scale.setScalar(action === 'song' ? 0.12 + 0.49 * q : 0.1 + 0.11 * sin(pi * q))
    })
    if (this.won && t - this.success >= 1.85) return 'advance'
    if (this.ready && !this.announced) {
      this.announced = true
      return 'speak'
    }
  }
  slots(cam: T.PerspectiveCamera) {
    const list = []
    for (const [i, a] of this.parts.entries()) {
      if (!this.can(i)) continue
      const p = a.g.getWorldPosition(new V()).project(cam)
      if (Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.91 || p.z > 1 || p.z < 0) continue
      list.push({ i, x: (1 + p.x) * 50, y: (1 - p.y) * 50, size: a.radius * 62, label: a.label })
    }
    return list
  }
}
