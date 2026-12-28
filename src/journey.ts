// Guardians of the Living Reef. The save records milestones, not transient animations.
import * as T from 'three'
import { Passage } from './passage.ts'
import { V, cos, sin, pi, smooth, dress } from './ocean.ts'
import { beat, clownfish, dolphin, starfish } from './reefArt.ts'
import { animal, animateAnimal, Skin } from './animals.ts'
import { model, tentacles, drift, ring } from './biologyArt.ts'
import { coastal } from './coast.ts'
import { echoClicks } from './audio.ts'
import { planting } from './guardianArt.ts'
import { floor } from './world.ts'
import type { Line } from './reefVoice.ts'

export const steps = ['clown', 'manta', 'octopus', 'dolphin', 'garden', 'whale'] as const
export type Chapter = (typeof steps)[number]
export const ranks = [
  'Little Swimmer',
  'Reef Explorer',
  'Animal Researcher',
  'Marine Biologist',
  'Ocean Guardian',
  'Ocean Ambassador',
]
export const rewards = ['suit', 'camera', 'sonar', 'sub', 'garden', 'whale'] as const
export const instructions: Record<Chapter, Line> = {
  clown: 'questClown',
  manta: 'letsSwim',
  octopus: 'questOctopus',
  dolphin: 'questDolphin',
  garden: 'questGarden',
  whale: 'questWhale',
}
export const wins: Record<Chapter, Line> = {
  clown: 'winClown',
  manta: 'winManta',
  octopus: 'winOctopus',
  dolphin: 'winDolphin',
  garden: 'winGarden',
  whale: 'winWhale',
}
export const journeyKey = 'abyssal.pip.guardians.v1'
export const colors = ['#ffcd55', '#83fff0', '#ff80aa', '#ba9cff']
export class Journey {
  // v10 saved only the length of the completed prefix. A named list also
  // represents sparse progress, and keeps unlocks tied to the right animal.
  private rescued: Chapter[] = []
  private gardens: Chapter[] = []
  checkpoints: Partial<Record<Chapter, number>> = {}
  finale = false
  revealed: string[] = []
  private recent?: Chapter
  remember(id: Chapter, i: number) {
    if (this.has(id)) return
    this.recent = id
    this.checkpoints[id] = i
    this.save()
  }
  get completed() {
    return this.rescued.length
  }
  has(id: Chapter) {
    return this.rescued.includes(id)
  }
  awake(id: Chapter) {
    return this.has(id)
  }
  get blooming() {
    return this.finished
  }
  bloom(id: Chapter) {
    if (this.gardens.includes(id)) return false
    this.gardens.push(id)
    this.save()
    return true
  }
  color = 0
  games = 0
  visits = 0
  planted = 0
  last = 0
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(journeyKey) || '{}')
      for (const k of ['color', 'games', 'visits', 'planted', 'last'] as const) {
        if (Number.isSafeInteger(data?.[k]) && data[k] >= 0) this[k] = data[k]
      }
      this.color %= colors.length
      this.rescued = Array.isArray(data.rescued)
        ? steps.filter((id) => data.rescued.includes(id))
        : steps.slice(0, Number.isSafeInteger(data.completed) ? Math.max(0, data.completed) : 0)
      for (const id of steps) {
        const n = data.checkpoints?.[id]
        if (Number.isInteger(n) && n >= 0 && n <= 3) this.checkpoints[id] = n
      }
      // Earlier saves only tracked completed stops. Recover a partial trip when possible.
      const partial = Object.keys(this.checkpoints).filter((id) => !this.has(id as Chapter))
      this.recent = partial.includes(data.recent) ? data.recent : partial.at(-1)
      this.finale = this.finished && data.finale !== false
      if (Array.isArray(data.revealed))
        this.revealed = ['sonar', 'camera', 'sub'].filter((k) => data.revealed.includes(k))
      if (Array.isArray(data.gardens)) this.gardens = steps.filter((id) => data.gardens.includes(id))
    } catch {}
  }
  get next() {
    if (this.recent && !this.has(this.recent)) return this.recent
    return steps.find((id) => !this.has(id)) ?? steps[0]
  }
  get finished() {
    return this.completed === steps.length
  }
  get rank() {
    return ranks[Math.max(0, this.completed - 1)]
  }
  get growth() {
    return this.planted ? smooth(0, 86400000, Math.max(0, Date.now() - this.planted)) : 0
  }
  save() {
    try {
      localStorage.setItem(journeyKey, JSON.stringify(this))
    } catch {}
  }
  visit() {
    this.visits++
    this.last = Date.now()
    this.save()
  }
  earn(id: Chapter) {
    if (!steps.includes(id) || this.has(id)) return false
    this.rescued.push(id)
    delete this.checkpoints[id]
    if (this.recent === id) this.recent = undefined
    if (this.finished) this.finale = true
    if (!this.planted) this.planted = Date.now()
    this.save()
    return true
  }
  paint() {
    if (this.has('clown')) {
      this.color = (this.color + 1) % colors.length
      this.save()
    }
  }
}

type Actor = { root: T.Group; animate: (t: number, won: number) => void }
type Role =
  | 'dot'
  | 'shelter'
  | 'rock'
  | 'plankton'
  | 'star'
  | 'octopus'
  | 'dolphin'
  | 'pod'
  | 'manta'
  | 'whale'
  | 'turtle'
// A rocky shelf with overlapping encrusting corals under the anemone.
// Keep the tallest branches low so they never hide a choice or Dot.
function shelf(root: T.Group, seed: number, shelter: boolean) {
  const rock = new Skin()
  const dark = new T.Color(0x182957),
    light = new T.Color(0x70aaa0)
  const edge = (a: number, t: number) =>
    0.58 +
    Math.min(t, 3) * 0.22 +
    0.086 * sin(3 * a + t * 5 + seed) +
    0.075 * cos(7 * a - t * 3 + seed) +
    0.04 * sin(11 * a + 17 * t)
  rock.grid(
    54,
    36,
    (u, v) => {
      const t = 8.0 * u * u,
        a = v * 2 * pi
      const r = edge(a, t) * (shelter ? 1.14 : 1) * smooth(0, 0.08, t)
      const grain = sin(24 * a + 32 * t + cos(8 * a)) * sin(14 * t + a * 5)
      const x = r * cos(a) + 0.09 * sin(t * 5 + seed)
      const y = (shelter ? -0.39 : -0.09) - t + 0.07 * sin(3 * a + seed) * r
      const z = 0.81 * r * sin(a) - 0.11
      const tint = 0.49 + 0.14 * grain + 0.16 * cos(a * 5 + sin(7 * t)) - 0.14 * t
      return [x, y, z, dark.clone().lerp(light, Math.max(0.03, tint))]
    },
    true,
    true,
  )
  for (let j = 0; j < 13; j++) {
    const a = seed + j * 2.41,
      t = 0.21 + (j % 5) * 0.225
    const x = 0.68 * cos(a),
      z = 0.54 * sin(a) - 0.07
    const r = 0.135 + 0.085 * (1 + cos(17 * a))
    const y = (shelter ? -0.49 : -0.15) - t
    const rim = new T.Color(0xffc883),
      body = new T.Color(j % 2 ? 0xac4b53 : 0xc2633b)
    rock.grid(
      5,
      14,
      (u, v) => {
        const angle = 2 * pi * v
        const w = r * sin(pi * u) * (1 + 0.13 * sin(4 * angle + j) + 0.11 * sin(7 * angle))
        return [
          x + w * cos(angle),
          y + 0.05 * cos(pi * u) + w * (0.2 + 0.15 * sin(angle * 3)),
          z + w * sin(angle),
          body.clone().lerp(rim, 0.76 * Math.pow(sin(pi * u), 9)),
        ]
      },
      true,
      true,
    )
  }
  model(root, rock)
}
function actor(role: Role, index: number): Actor {
  const root = new T.Group()
  let animate: Actor['animate'] = () => {}
  if (role === 'dot' || role === 'dolphin') {
    const fish = role === 'dot' ? clownfish() : dolphin()
    root.add(fish)
    fish.scale.setScalar(role === 'dot' ? 1.18 : 0.57)
    animate = (t) => beat(fish, t, role === 'dolphin')
  } else if (role === 'shelter') {
    const g = new T.Group()
    root.add(g)
    g.scale.setScalar(0.69)
    g.position.y = 0.34
    animate = tentacles(g)
    shelf(root, 2.6, true)
  } else if (role === 'rock') {
    const s = new Skin()
    for (let i = 0; i < 4; i++) {
      const r = i ? 0.36 : 0.63
      s.ell(
        [i ? 0.45 * sin(i * 4) : 0, -0.16 * (i % 3), i ? 0.35 * cos(i * 4) : 0],
        [r, 0.84 * r, r],
        (u, a) =>
          new T.Color(0x384760).lerp(
            new T.Color(0xb3c59c),
            0.45 + 0.23 * sin(16 * u + cos(8 * a)) + 0.26 * cos(7 * a + u * 23),
          ),
        17,
        19,
      )
    }
    shelf(root, 0.75 + index * 2.1, false)
    model(root, s)
  } else if (role === 'star') {
    const a = starfish()
    root.add(a)
    a.rotation.x = 0.64
    a.scale.setScalar(1.15)
    animate = (t) => {
      a.rotation.z = t * 0.32
    }
  } else if (role === 'octopus' || role === 'whale') {
    const g = new T.Group()
    root.add(g)
    g.scale.setScalar(role === 'octopus' ? 0.83 : 0.71)
    const play = coastal(role, g)
    if (role === 'octopus') {
      g.children[0].visible = false
      shelf(root, 1.65, false)
    }
    animate = (t, won) => {
      play(t, role === 'octopus' ? 1.8 + 3 * won : 100, true)
    }
  } else if (role === 'turtle' || role === 'manta') {
    const a = animal(role)
    dress(a, true)
    root.add(a)
    a.scale.setScalar(role === 'manta' ? 0.31 : 0.86)
    a.rotation.set(0.25, role === 'manta' ? -pi / 2 : -0.46, 0, 'YXZ')
    animate = (t) => animateAnimal(a, t)
  } else if (role === 'plankton') {
    const specks = drift(root, 60, 0.044, 0xffc940)
    animate = (t, k) =>
      specks((i) => [
        0.62 * sin(i * 2.4 + t * 0.42),
        0.38 * cos(i * 3.73 + t),
        0.35 * sin(i),
        (0.8 + 0.4 * sin(t * 3 + i)) * (1 - k),
      ])
  } else {
    const pod = Array.from({ length: 5 }, () => clownfish())
    pod.forEach((a, i) => {
      root.add(a)
      a.scale.setScalar(0.54)
      a.position.set(0.36 * sin(i * 4), 0.146 * i - 0.3, 0.14 * cos(i * 2))
    })
    animate = (t) => pod.forEach((a, i) => beat(a, t + i, false))
  }
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'ANIMAL') o.material.defines.FRY = 1
  })
  return { root, animate }
}

type Cast = [Role | null, Role, Role]
const casts: Record<Exclude<Chapter, 'garden'>, Cast> = {
  clown: ['dot', 'shelter', 'rock'],
  manta: ['manta', 'plankton', 'star'],
  octopus: [null, 'octopus', 'rock'],
  dolphin: ['dolphin', 'pod', 'rock'],
  whale: ['whale', 'whale', 'turtle'],
}
// Objects and their touch circles share the same camera-relative layout. The
// world stays behind the encounter, and the swimmer's pose remains untouched.
export class FieldScene {
  root = new T.Group()
  chapter: Exclude<Chapter, 'garden'> = 'clown'
  elapsed = 0
  solved = -1
  hinted = false
  echo = -1
  correct = 0
  private passage?: Passage
  glide(x: number, y: number) {
    if (this.chapter === 'manta' && this.done) this.passage?.steer(x, y, this.elapsed)
  }
  private cast: Actor[] = []
  private cache = new Map<Role, Actor[]>()
  private pulses = [ring(this.root, 0xffdf77), ring(this.root, 0x72fff6)]
  private lastEcho = -1
  get calling() {
    return this.chapter === 'dolphin' && this.echo < 0
  }
  get line() {
    return this.chapter === 'dolphin' && !this.calling ? 'questEcho' : instructions[this.chapter]
  }
  get done() {
    return this.solved >= 0
  }
  get targets() {
    return this.calling || this.chapter === 'manta' ? [0] : this.cast.slice(1).map((_, i) => i + 1)
  }
  begin(id: Exclude<Chapter, 'garden'>, random = Math.random()) {
    this.chapter = id
    this.elapsed = 0
    this.solved = this.echo = this.lastEcho = -1
    this.hinted = false
    this.root.clear()
    if (id === 'manta') {
      this.correct = 0
      this.cast = []
      this.passage ??= new Passage()
      this.passage.reset()
      this.root.add(this.passage.root)
      return
    }
    this.root.add(...this.pulses)
    const [hero, answer, other] = casts[id]
    const roles: Role[] = [other]
    if (!hero) roles.push('rock')
    this.correct = 1 + Math.min(roles.length, Math.floor(random * (roles.length + 1)))
    roles.splice(this.correct - 1, 0, answer)
    const counts = new Map<Role, number>()
    this.cast = [hero, ...roles].map((role) => {
      if (!role) return { root: new T.Group(), animate: () => {} }
      const n = counts.get(role) ?? 0
      counts.set(role, n + 1)
      const cache = this.cache.get(role) ?? []
      this.cache.set(role, cache)
      const a = cache[n] ?? (cache[n] = actor(role, n))
      this.root.add(a.root)
      return a
    })
  }
  choose(index: number, quiet: boolean) {
    if (this.done || !this.targets.includes(index)) return
    if (this.calling) {
      this.echo = this.elapsed
      if (!quiet) echoClicks(false)
      return 'echo'
    }
    if (index !== this.correct) {
      this.hinted = true
      return 'try'
    }
    this.solved = this.elapsed
    return 'win'
  }
  frame(cam: T.PerspectiveCamera, dt: number, quiet: boolean, gentle: boolean) {
    this.elapsed += dt
    const t = this.elapsed,
      k = this.done ? smooth(0, 1.65, t - this.solved) : 0
    const aspect = cam.aspect,
      half = 3 * Math.tan((cam.fov * pi) / 360),
      unit = Math.min(1, aspect),
      tall = aspect < 0.78
    const yaw = [0.3, -0.9, 0.05, -1.33, 0, 1.15][steps.indexOf(this.chapter)]
    this.root.position.set(0, -4.76, 9.35)
    this.root.rotation.y = yaw
    this.root.scale.setScalar(half * unit)
    cam.position.set(3 * sin(yaw), -4.76, 9.35 + 3 * cos(yaw))
    cam.rotation.set(0, yaw, 0, 'YXZ')
    if (this.chapter === 'manta')
      return this.passage!.frame(cam, t, dt, this.done ? t - this.solved : -1, gentle)
    const spots = this.cast.map(({ root, animate }, i) => {
      const hero = i === 0,
        oct = this.chapter === 'octopus'
      const x = hero ? 0 : oct ? (i - 2) * 0.62 : (i - 1.5) * (tall ? 0.97 : Math.min(1.54, 0.9 * aspect))
      let y = oct ? -0.04 : hero ? 0.26 : -0.29
      if (!gentle && hero) y += 0.035 * sin(t * 2)
      root.position.set(x, y / unit - (i && i !== this.correct ? 4 * k : 0), 0)
      let r = oct ? 0.307 : hero ? (tall ? 0.6 : 0.49) : tall ? 0.418 : 0.315
      if (hero && this.chapter === 'whale') r *= 0.52
      if (!hero && i !== this.correct) r *= 1 - 0.22 * k
      root.scale.setScalar(r)
      root.rotation.y = hero && this.correct === 1 ? pi * (this.chapter === 'whale' ? 1 - k : 1) : 0
      animate(t, i === this.correct ? k : 0)
      return { x: 0.5 + (0.5 * x * unit) / aspect, y: 0.5 - 0.5 * y, size: oct ? 0.295 : hero ? 0.43 : 0.38 }
    })
    const hero = this.cast[0].root,
      goal = this.cast[this.correct].root

    if (this.chapter === 'clown' || this.chapter === 'whale' || this.chapter === 'dolphin') {
      hero.position.lerp(goal.position, k)
      hero.position.y += k * (this.chapter === 'clown' ? 0.122 : 0.236)
      hero.position.z += k * (this.chapter === 'clown' ? 0.162 : 0.125)
      if (this.chapter === 'clown') hero.scale.multiplyScalar(1 - 0.43 * k)
    }
    const ping = t - this.echo
    this.pulses.forEach((p, i) => {
      p.visible = this.chapter === 'dolphin' && !this.calling && !this.done && ping < 2.2
      if (!p.visible) return
      const q = Math.min(1, Math.max(0, (ping - i * 0.18) / 1.9))
      p.position.lerpVectors(hero.position, goal.position, 1 - Math.abs(1 - q * 2))
      p.scale.setScalar(0.09 + 0.12 * sin(pi * q))
    })
    if (this.chapter === 'dolphin' && !this.calling && ping > 0.98 && this.lastEcho < 0) {
      this.lastEcho = t
      if (!quiet && !this.done) echoClicks(true)
    }
    return spots
  }
}

// Returning shoals feed and migrate past the starter reef. Each mission adds
// a coral colony and a fish. Growth continues between visits, never decays.
export class Sanctuary {
  root = new T.Group()
  private colonies: T.Group[] = []
  private fish: T.Group[] = []
  private ray?: T.Group
  private current = -1
  private growth = 0
  private last = -1
  update(progress: Journey, eye: T.Vector3, t: number, day: number) {
    this.root.visible = progress.completed > 0 && eye.distanceToSquared(center) < 24 ** 2
    if (!this.root.visible) return
    if (t - this.last > 15 || t < this.last || this.current !== progress.completed) {
      this.growth = progress.growth
      this.last = t
      this.current = progress.completed
    }
    while (this.colonies.length < progress.completed) {
      const i = this.colonies.length,
        x = (i % 2 ? 1 : -1) * (1.25 + 0.33 * Math.floor(i / 2)),
        z = 7.65 - i * 0.6
      const g = planting(this.root, i % 3)
      g.position.set(x, Math.max(floor(x, z), -8.26), z)
      this.colonies.push(g)
      const fish = clownfish()
      this.root.add(fish)
      this.fish.push(fish)
    }
    this.colonies.forEach((g, i) => {
      g.scale.setScalar(1 + 0.75 * this.growth + 0.06 * sin(t + i))
      const a = this.fish[i],
        p = t * 0.37 + i * 1.9
      const forage = smooth(0.26, 0.9, cos(p * 0.48))
      a.position.set(2.55 * sin(p), -5.52 - i * 0.105 - 0.54 * forage, 5.2 + 1.15 * cos(p))
      if (i === 0 && progress.visits > 1 && t < 14 && eye.distanceToSquared(center) < 25) {
        const hello = smooth(0, 4, t) * (1 - smooth(9, 14, t))
        a.position.lerp(new V(eye.x + 0.73, eye.y + 0.18 + 0.09 * sin(4 * t), eye.z - 2.1), hello)
      }
      a.rotation.set(0, cos(p) > 0 ? 0 : pi, -0.29 * forage + 0.06 * sin(t * 4 + i))
      a.scale.setScalar(0.19 + 0.04 * cos(p))
      beat(a, t + i, false)
    })
    if (progress.has('whale')) {
      if (!this.ray) {
        this.ray = animal('manta')
        dress(this.ray, true, true)
        this.root.add(this.ray)
      }
      this.ray.visible = day < 0.63
      if (this.ray.visible) {
        this.ray.position.set(5 * sin(0.25 * t), -3.6 + 0.43 * cos(0.41 * t), 1 + 3 * cos(0.25 * t))
        this.ray.rotation.y = 0.25 * t
        this.ray.scale.setScalar(0.65)
        animateAnimal(this.ray, t)
      }
    }
  }
}
const center = new V(0, -5.85, 9)
