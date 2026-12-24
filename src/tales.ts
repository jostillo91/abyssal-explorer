import * as T from 'three'
import type { taleLines } from './taleVoice.ts'
import { Skin } from './animals.ts'
import { model, drift, ring, tentacles, tinyShrimp } from './biologyArt.ts'
import { clownfish, dolphin, beat } from './reefArt.ts'
import { seahorse } from './islands.ts'
import { echoClicks } from './audio.ts'
import { V, sin, cos, pi, smooth } from './ocean.ts'
import { landings, type Place } from './routes.ts'

export const tales = ['clown', 'horse', 'dolphin'] as const
export type Tale = (typeof tales)[number]
export const titles = {
  clown: 'Dot finds her way home',
  horse: 'Sunny and the hidden breakfast',
  dolphin: 'Poppy and the mystery echo',
}
export const clues = {
  clown: ['Find Dot the clownfish', 'Find the pink tentacles', 'Guide Dot into the anemone'],
  horse: ['Spot the curly tail', 'Find the swaying kelp', 'Spot the shrimp'],
  dolphin: ['Send out clicks', 'Find the rock', 'Find the fish behind the bubbles'],
}
const sites: Record<Tale, Place> = { clown: 'rainbow', horse: 'forest', dolphin: 'lagoon' }
export const storyKey = 'abyssal.pip.stories.v1'
export const shellIcon = `<svg aria-hidden="true" viewBox="0 0 100 100">
<path d="M50 80Q26 84 8 49Q-1 30 15 29Q16 13 31 17Q48 0 66 17Q83 12 85 30Q104 32 89 55Q78 75 50 80" fill="#ed67a8" stroke="#ffe8ac" stroke-width="5"/>
<path d="M14 31L44 68M31 18L47 68M50 11V64M67 17L54 68M85 30L56 69" stroke="#ffbed9" stroke-width="6"/>
<path d="M5 66Q50 80 95 66Q82 93 50 94Q19 94 5 66" fill="#9747bf" stroke="#fff2ba" stroke-width="4"/>
<circle cx="50" cy="58" r="23" fill="#fff6cc" stroke="#e1b3ff" stroke-width="4"/><path d="M44 46L63 58L44 70Z" fill="#bd4880"/></svg>`
type Frame = (step: number, t: number, age: number, quiet: boolean) => T.Vector3
// All touch locations are in the same coordinates as the performers.
// A shelf sloping out of frame keeps the close-up anchored on tall screens.
function shelf(g: T.Group, height: number, tint: number) {
  const s = new Skin()
  const edge = (x: number) => height + 0.09 * sin(4 * x) + 0.038 * cos(13 * x)
  s.grid(66, 24, (u, v) => {
    const x = 8 * u - 4,
      d = 1 - v,
      ripple = cos(x * 8 + v * 14) * sin(17 * x - v * 6)
    return [
      x,
      edge(x) - 4.8 * d * d + 0.042 * ripple,
      -0.69 + 1.54 * (1 - Math.exp(-10 * d)) + 0.12 * ripple,
      new T.Color(0x123052).lerp(new T.Color(tint), Math.pow(v, 4) * (0.91 + 0.08 * ripple)),
    ]
  })
  for (let i = 0; i < 65; i++) {
    const x = 2.57 * sin(i * 43),
      r = 0.055 + 0.046 * cos(i * 23)
    s.ell(
      [x, edge(x) - 0.16 + 0.055 * sin(i * 6), 0.63 + 0.1 * cos(i * 2)],
      [r * 1.5, r, r],
      i % 3 ? tint : 0xa07d91,
      6,
      5,
    )
  }
  model(g, s)
}
function reef(g: T.Group): Frame {
  const fish = clownfish(),
    anemone = new T.Group()
  g.add(fish, anemone)
  const sway = tentacles(anemone)
  anemone.position.set(0.5, -0.16, 0)
  shelf(g, -1.08, 0xf3b585)
  const anchor = new V(0.48, -0.49, 0.04)
  return (step, t, age) => {
    const dive = step === 3 ? smooth(0.02, 0.98, age) : 0
    const peek = dive * smooth(1.1, 2.4, age) * (0.79 + 0.21 * cos(2 * t))
    const come = step >= 2 ? smooth(0, 0.74, step === 3 ? 1 : age) : 0
    anemone.scale.setScalar(0.71 + 0.13 * come)
    sway(t)
    fish.position.set(
      -0.74 + 0.38 * come + 0.91 * dive + 0.093 * sin(t * 2),
      0.41 + 0.087 * sin(t * 2.3) - 0.92 * dive + 0.69 * peek,
      0.18 - 0.19 * dive + 0.18 * peek,
    )
    fish.rotation.set(
      0.04,
      -0.43 - 0.88 * peek + 0.19 * sin(t * 2),
      0.12 * sin(t * 2.3) - 0.61 * sin(dive * pi),
    )
    fish.scale.setScalar(1.01 + 0.22 * peek)
    beat(fish, t, false)
    return step === 1 ? anchor : fish.position
  }
}
function forest(g: T.Group): Frame {
  const h = seahorse(g),
    shrimp = tinyShrimp(g)
  shelf(g, -1.58, 0x96b581)
  const leaves = new Skin(),
    stem = new Skin()
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.21 + (i >= 0 ? 0.66 : -0.32),
      z = -0.66 - 0.2 * cos(i)
    const path = (u: number): [number, number, number] => [
      x + 0.09 * sin(i + 7 * u),
      -2 + u * (2.9 + 0.53 * cos(i * 3)),
      z,
    ]
    leaves.tube(path, 0.021, 0x8b8929, 13, 5)
    for (let k = 0; k < 9; k++) {
      const [x, y, z] = path(0.15 + k * 0.097)
      leaves.grid(8, 4, (u, v) => [
        x + 0.22 * u * (k % 2 ? 1 : -1),
        y + 0.3 * u + 0.18 * (v - 0.5) * sin(pi * u),
        z + 0.11 * sin(v * pi) * u,
        new T.Color(i % 3 ? 0x526518 : 0xb64d13).lerp(new T.Color(i % 2 ? 0xfdb927 : 0xf5ed65), u),
      ])
    }
  }
  const grove = model(g, leaves)
  stem.tube((u) => [0.038 * sin(u * 10), -1.9 + u * 1.88, 0], 0.046, 0xa3dc35, 18, 7)
  for (let i = 0; i < 6; i++)
    stem.grid(10, 5, (u, v) => [
      u * 0.34 * (i % 2 ? 1 : -1),
      -1.61 + 0.215 * i + u * 0.36 + 0.21 * (v - 0.5) * sin(pi * u),
      0.096 * sin(v * pi) * u,
      new T.Color(0x29861a).lerp(new T.Color(0xd9ff47), u),
    ])
  const kelp = model(g, stem)
  const target = new V()
  return (step, t, age) => {
    const revealed = step === 0 ? 0 : smooth(0, 0.81, step === 1 ? age : 1)
    const latch = step < 2 ? 0 : smooth(0, 0.91, step === 2 ? age : 1)
    const eat = step === 3 ? smooth(0.04, 0.55, age) : 0
    grove.rotation.z = 0.061 * sin(t * 1.3)
    kelp.rotation.z = 0.072 * sin(t * 1.75)
    kelp.position.set(0.3, -0.01, -0.06)
    h.position.set(
      -0.73 + 0.52 * latch + 0.083 * sin(t) * (1 - latch) + 0.092 * sin(t * 1.75) * latch,
      0.16 + 0.04 * cos(t),
      -0.26 + 0.36 * revealed,
    )
    h.rotation.y = -0.23
    h.scale.setScalar(0.98)
    // Move the stem into the curled part of the tail as Sunny catches hold.
    kelp.position.x += latch * (-0.26 - 0.033 * sin(t * 1.75))
    shrimp.visible = step >= 2 && eat < 1
    shrimp.position
      .set(0.83 + 0.11 * cos(t * 1.8), 0.42 + 0.096 * sin(t * 3), 0.2)
      .lerp(target.copy(h.position).add(new V(0.44, 0.42, 0.1)), eat)
    shrimp.scale.setScalar(1.77 * (1 - eat))
    if (step === 1) return target.copy(kelp.position).add(new V(0, -0.75, 0))
    return step >= 2 ? shrimp.position : target.copy(h.position).add(new V(0.21, -0.49, 0))
  }
}
function lagoon(g: T.Group): Frame {
  const poppy = dolphin(),
    school = Array.from({ length: 4 }, () => clownfish())
  g.add(poppy, ...school)
  shelf(g, -1.29, 0x9cc2bf)
  const stone = new Skin()
  for (let i = -2; i <= 2; i++)
    stone.ell([0.26 * i, -0.19 * Math.abs(i), -0.07 * i], [0.4, 0.53, 0.44], (u, a) =>
      new T.Color(0x34466c).lerp(new T.Color(0xacbbb6), 0.44 + 0.22 * cos(a) + 0.18 * cos(13 * u + a * 5)),
    )
  const rock = model(g, stone)
  rock.position.set(0.79, -0.88, -0.2)
  const air = drift(g, 29, 0.03, 0x9afeff)
  const pulses = [ring(g, 0x90ffff), ring(g, 0xffed79), ring(g, 0x98ffff)]
  const start = new V(),
    end = new V()
  let last = 0,
    lastStep = -1
  return (step, t, age, quiet) => {
    const found = step === 3 ? smooth(0.1, 1.8, age) : 0
    poppy.position.set(-0.67 + 0.34 * found, 0.27 + 0.097 * cos(1.92 * t) + 0.17 * found, 0.03)
    poppy.scale.setScalar(0.71)
    poppy.rotation.set(
      0.08,
      -0.31 + 0.084 * sin(t),
      step === 1 ? -0.43 : step === 2 ? 0.15 : 0.063 * sin(2 * t),
    )
    beat(poppy, t, true)
    school.forEach((a, i) => {
      a.visible = step >= 2
      a.position.set(
        0.8 + 0.17 * sin(t * 1.53 + i) + 0.3 * i * (1 - found) - 0.46 * found,
        0.54 + 0.083 * cos(3 * t + i) - 0.22 * i - 0.43 * found,
        0.04,
      )
      a.scale.setScalar(i ? 0.34 : 0.54)
      a.rotation.y = 0.31 - pi * (1 - found)
      beat(a, t + i, false)
    })
    air((i) => [
      0.81 + 0.23 * cos(i * 2.4 + t * 0.52),
      ((i * 0.43 + t * 0.49) % 1.9) - 0.91,
      0.25,
      step === 2 ? 0.64 + 0.51 * cos(t + i) : 0,
    ])
    start.copy(poppy.position).add(new V(0.6, step === 1 ? -0.28 : 0.045, 0.14))
    end.copy(step === 1 ? rock.position : school[0].position)
    const phase = (age % 2.7) / 2.7
    if (!quiet && (step === 1 || step === 2)) {
      if (step !== lastStep || last > phase) echoClicks(false)
      else if (last < 0.42 && phase >= 0.42) echoClicks(true)
    }
    lastStep = step
    last = phase
    pulses.forEach((a, i) => {
      const u = phase - i * 0.058
      a.visible = (step === 1 || step === 2) && u > 0 && u < 0.84
      const k = 1 - Math.abs(1 - u / 0.42)
      a.position.lerpVectors(start, end, k)
      a.scale.setScalar(0.063 + 0.14 * k)
      a.rotation.y = 0.91
    })
    return step === 0 ? poppy.position : step === 1 ? rock.position : school[0].position
  }
}
const scenes = { clown: reef, horse: forest, dolphin: lagoon }
export class Storybook {
  root = new T.Group()
  private cache = new Map<Tale, [T.Group, Frame]>()
  private pose?: Frame
  private spot = new V()
  private progress = { clown: 0, horse: 0, dolphin: 0 }
  readonly finished = new Set<Tale>()
  id: Tale = 'clown'
  step = 0
  age = 0
  private clock = 0
  constructor() {
    this.root.visible = false
    try {
      const state = JSON.parse(localStorage.getItem(storyKey) ?? 'null')
      for (const id of tales) {
        const n = state?.progress?.[id]
        if (Number.isInteger(n) && n >= 0 && n < 3) this.progress[id] = n
        if (Array.isArray(state?.finished) && state.finished.includes(id)) this.finished.add(id)
      }
    } catch {}
  }
  get recommended() {
    return tales.find((id) => this.progress[id]) ?? tales.find((id) => !this.finished.has(id)) ?? 'clown'
  }
  get done() {
    return this.step === 3
  }
  get place() {
    return sites[this.id]
  }
  get line() {
    return ('story' + (1 + 4 * tales.indexOf(this.id) + this.step)) as keyof typeof taleLines
  }
  begin(id: Tale, restart = false) {
    this.id = id
    this.root.clear()
    let entry = this.cache.get(id)
    if (!entry) {
      const g = new T.Group()
      entry = [g, scenes[id](g)]
      g.traverse((o) => {
        if (o instanceof T.Mesh && o.material.name === 'ANIMAL') o.material.defines.FRY = 1
      })
      this.cache.set(id, entry)
    }
    this.root.add(entry[0])
    this.pose = entry[1]
    this.step = restart ? 0 : this.progress[id]
    this.clock = 0
    this.age = this.step ? 1 : 0
  }
  advance() {
    if (this.done || this.age < 0.48) return false
    this.step++
    this.age = 0
    if (this.done) this.finished.add(this.id)
    this.progress[this.id] = this.done ? 0 : this.step
    try {
      localStorage.setItem(
        storyKey,
        JSON.stringify({ progress: this.progress, finished: [...this.finished] }),
      )
    } catch {}
    return true
  }
  frame(cam: T.PerspectiveCamera, dt: number, quiet: boolean, reduced: boolean) {
    this.age += dt
    this.clock += dt * (reduced ? 0.38 : 1)
    const { view, point } = landings[this.place]
    cam.position.copy(view)
    cam.lookAt(point)
    cam.updateMatrixWorld()
    const distance = 2.16
    this.root.position.set(0, 0, -distance).applyQuaternion(cam.quaternion).add(view)
    this.root.quaternion.copy(cam.quaternion)
    this.root.scale.setScalar(distance * Math.tan((cam.fov * pi) / 360) * Math.min(cam.aspect / 1.59, 0.56))
    this.root.updateMatrixWorld()
    const local = this.pose!(this.step, this.clock, this.age, quiet)
    const p = this.spot.copy(local).applyMatrix4(this.root.matrixWorld).project(cam)
    return { x: (p.x + 1) * 0.5, y: (1 - p.y) * 0.5 }
  }
}
