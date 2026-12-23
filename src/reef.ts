import * as T from 'three'
import { V, clamp, sin, cos, tau, bloom, smooth } from './ocean.ts'
import { resolve, floor, reefMeshes } from './world.ts'
import { scatter, visible, targets, type Target } from './life.ts'
import { animateAnimal } from './animals.ts'
import { beat, clownfish, dolphin, egg, oyster, starfish } from './reefArt.ts'
import { FilterFeeding, Nursery } from './ecology.ts'
import { note } from './audio.ts'
import type { Line } from './reefVoice.ts'

export const stops = ['dolphin', 'clown', 'turtle', 'pearl', 'star', 'egg'] as const
export type Stop = (typeof stops)[number]
export function collectible(id: string): id is Stop {
  return stops.some((k) => k === id)
}
export const recordKey = 'abyssal.pip.hearts.v1'
export class Hearts {
  saved = new Set<Stop>()
  constructor() {
    try {
      const entries: unknown = JSON.parse(localStorage.getItem(recordKey) || '[]')
      if (Array.isArray(entries)) for (const k of entries) if (collectible(k)) this.saved.add(k)
    } catch {}
  }
  add(k: Stop) {
    if (this.saved.has(k)) return false
    this.saved.add(k)
    try {
      localStorage.setItem(recordKey, JSON.stringify([...this.saved]))
    } catch {}
    return true
  }
}
export type Visit = (id: Stop, fresh: boolean, point: T.Vector3) => void
const notes = [523, 659, 784, 880, 988, 1046]
function chime(pitches: number[]) {
  pitches.forEach((f, i) => {
    note(f, f * 1.003, 0.68, 0.27, i * 0.126)
    note(f * 2, f * 2, 0.26, 0.057, i * 0.126)
  })
}
const scratch = new V(),
  facing = new T.Quaternion(),
  ahead = new V()
const pitchYaw = new T.Euler()
function face(v: T.Vector3) {
  return facing.setFromEuler(
    pitchYaw.set(0, -Math.atan2(v.z, v.x), Math.atan2(v.y, Math.hypot(v.x, v.z)), 'YXZ'),
  )
}
function swim(body: T.Group, goal: T.Vector3, dt: number, speed: number, size: number) {
  const p = body.position
  scratch.subVectors(goal, p)
  const d = scratch.length()
  if (d < 0.01) return
  scratch.normalize()
  face(scratch)
  body.quaternion.slerp(facing, 1 - Math.exp(-dt * 4.7))
  p.addScaledVector(scratch, Math.min(d * (1 - Math.exp(-dt * 3.5)), speed * dt))
  resolve(p, size)
  p.y = Math.min(p.y, -0.85)
}
function place(g: T.Group, x: number, z: number, height: number, scale: number) {
  g.position.set(x, floor(x, z) + height, z)
  g.scale.setScalar(scale)
}
export class Reef {
  root = new T.Group()
  nursery = new Nursery(this.root)
  feeding = new FilterFeeding(this.root)
  filtering?: T.Vector3
  hiding?: T.Vector3
  hearts = new Hearts()
  dolphin = dolphin()
  school = [clownfish(), clownfish(), clownfish()]
  shell = oyster()
  star = starfish()
  nest = egg()
  spots: Target[] = []
  private effects = new Map<string, number>()
  private welcome?: T.Group
  private turtlePos = new V()
  private turtleTurn = new T.Quaternion()
  private ray = new T.Raycaster()
  private twinkles: T.Sprite[] = []
  private last = -10
  private lastSpeech = -10
  private melody = 0
  private coralAt = -10
  private starBase = new V()
  constructor(
    private visit: Visit,
    private say: (line: Line) => void,
  ) {
    const add = (id: string, body: T.Group, r: number) => {
      this.root.add(body)
      this.spots.push({ id, body, point: body.position, r })
    }
    place(this.shell.g, 0.66, 6.65, 0.37, 1.14)
    place(this.star, -3, -2.7, 0.45, 1)
    this.starBase.copy(this.star.position)
    place(this.nest.g, 2.25, 1.2, 0.59, 1.07)
    add('pearl', this.shell.g, 0.72)
    add('star', this.star, 0.65)
    add('egg', this.nest.g, 0.58)
    add('dolphin', this.dolphin, 0.77)
    for (const [i, fish] of this.school.entries()) {
      add('clown', fish, 0.41 - i * 0.055)
      fish.scale.setScalar(1 - i * 0.15)
    }
    this.spots.push({ id: 'anemone', point: this.nursery.root.position, r: 0.79, body: this.nursery.root })
    this.reset()
    if (typeof document === 'undefined') return
    // One shared four-point glint makes the three seabed toys visible in the haze.
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d')!
    const glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 47)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.24, '#ffdb5e93')
    glow.addColorStop(1, '#ffb14f00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 96, 96)
    ctx.fillStyle = '#fffbd2'
    ctx.fill(new Path2D('M48 5 Q52 44 85 48 Q52 52 48 91 Q44 52 11 48 Q44 44 48 5'))
    const map = new T.CanvasTexture(canvas)
    for (let i = 0; i < 3; i++) {
      const star = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
      this.root.add(star)
      this.twinkles.push(star)
    }
  }
  reset() {
    this.effects.clear()
    this.nursery.reset()
    this.feeding.pulse(-100)
    this.filtering = this.hiding = undefined
    this.welcome = undefined
    this.coralAt = this.last = this.lastSpeech = -10
    bloom.value.w = 0
    this.dolphin.position.set(1.6, -4, 3)
    this.school.forEach((fish, i) => fish.position.set(-0.78 - 0.42 * i, -6.75 + 0.27 * i, 7.6 - 0.3 * i))
  }
  target(k: Stop) {
    return k === 'turtle' ? targets.find((a) => a.id === k) : this.spots.find((a) => a.id === k)
  }
  private age(k: string, t: number) {
    return t - (this.effects.get(k) ?? -100)
  }
  private speak(t: number, line: Line) {
    if (t - this.lastSpeech < 4) return
    this.lastSpeech = t
    this.say(line)
  }
  touch(a: Target, t: number, quiet: boolean) {
    const k = a.id
    if (k === 'manta') this.feeding.pulse(t)
    if (k === 'anemone') {
      this.nursery.hide(t)
      this.effects.delete('clown')
      this.speak(t, 'fishFact')
    }
    if (['sun', 'banner', 'tang'].includes(k)) {
      scatter(a.point)
      if (t - this.last > 0.38 && !quiet) note(770, 1240, 0.19, 0.17)
      this.last = t
      return
    }
    if (!collectible(k) || this.age(k, t) < 1.4) return
    this.effects.set(k, t)
    if (k === 'turtle' && a.body) {
      this.welcome = a.body
      this.turtlePos.copy(a.point)
      this.turtleTurn.copy(a.body.quaternion)
    }
    const fresh = this.hearts.add(k)
    if (fresh && this.hearts.saved.size === stops.length) this.effects.set('parade', t)
    this.visit(k, fresh, a.point)
    if (k === 'clown') {
      this.nursery.hide(t)
      this.speak(t, 'fishFact')
    }
    if (k === 'dolphin') this.speak(t, 'hi')
    if (k === 'pearl') this.speak(t, 'sound')
    if (k === 'egg') this.speak(t, 'turtleFact')
    if (quiet) return
    if (k === 'dolphin') {
      note(860, 1840, 0.24, 0.21)
      note(1530, 950, 0.23, 0.19, 0.19)
      note(970, 2120, 0.2, 0.18, 0.4)
    }
    const f = notes[stops.indexOf(k)]
    if (fresh && this.hearts.saved.size === stops.length) chime([...notes, 1318, 1568])
    else if (k !== 'turtle') chime(fresh ? [f, 1.25 * f, 1.5 * f] : [f, f * 1.5])
  }
  coral(origin: T.Vector3, dir: T.Vector3, t: number, quiet: boolean) {
    this.ray.set(origin, dir)
    this.ray.far = 13
    const hit = this.ray.intersectObjects(reefMeshes, false)[0]
    if (!hit || !visible(origin, hit.point)) return false
    bloom.value.set(hit.point.x, hit.point.y, hit.point.z, 1)
    this.coralAt = t
    if (!quiet) chime([notes[this.melody++ % notes.length]])
    if (this.melody % 4 === 1) this.speak(t, 'sound')
    return true
  }
  update(cam: T.PerspectiveCamera, t: number, dt: number, reduced: boolean) {
    const eye = cam.position
    bloom.value.w = clamp(1 - (t - this.coralAt) / 2.7)
    const side = Math.min(1, cam.aspect * 1.45)
    const local = (x: number, y: number, z: number) =>
      ahead
        .set(x * side, y, z)
        .applyQuaternion(cam.quaternion)
        .add(eye)
    // Leave time to watch the final discovery before the friends gather.
    const parade = this.age('parade', t)
    const celebration = parade >= 4 ? parade - 4 : Infinity
    const d = Math.min(this.age('dolphin', t), celebration)
    const playing = d < 14
    const dest = playing
      ? local(1.26 * sin(d * 1.6), 0.46 + 0.48 * sin(d * 2.08), -3.37 - 0.5 * cos(d * 1.6))
      : ahead.set(4.2 * sin(t * 0.31 + 0.4), -4.13 + 0.56 * sin(t * 0.69), 2.4 + 2.3 * cos(t * 0.31 + 0.4))
    swim(this.dolphin, dest, dt, playing ? 4.8 : 2.1, 0.45)
    beat(this.dolphin, t, true)
    this.dolphin.children[0].rotation.x = reduced ? 0 : tau * smooth(0.34, 1.98, d)
    this.filtering = this.feeding.update(eye, t)
    this.nursery.update(eye, this.dolphin.position, t, dt)
    const f = Math.min(this.age('clown', t), celebration)
    const visiting = f < 16 && this.nursery.shelter < 0.2
    this.hiding = undefined
    for (const [i, fish] of this.school.entries()) {
      const a = t * 1.45 + i * 2.1
      const goal = visiting
        ? local(0.5 + 0.54 * sin(a), -0.4 + 0.29 * cos(a), -1.95 - 0.28 * i - 0.24 * cos(a))
        : ahead.set(
            -1.12 + 0.89 * sin(t * 0.71 + i * 0.65),
            -6.66 + 0.28 * cos(a),
            6.85 + 0.93 * cos(t * 0.71 + i * 0.65),
          )
      this.nursery.refuge(goal, i, t)
      swim(fish, goal, dt, visiting || this.nursery.shelter > 0.2 ? 4.8 : 1.36, 0.17)
      if (
        (i === 1 || !this.hiding) &&
        this.nursery.shelter > 0.68 &&
        fish.position.distanceTo(this.nursery.root.position) < 0.8
      )
        this.hiding = fish.position
      beat(fish, t + i, false)
    }
    // The campaign computes the turtle's normal pose before each free-swim frame.
    // Blend back to that same moving pose when her visit ends.
    const u = this.age('turtle', t)
    if (this.welcome && u < 10) {
      const g = this.welcome
      const goal = local(0.63 * sin(u * 1.31), -0.08 + 0.16 * sin(u * 1.9), -2.18)
      scratch.subVectors(goal, this.turtlePos).clampLength(0, 1.73 * dt)
      this.turtlePos.add(scratch)
      resolve(this.turtlePos, 0.56)
      face(scratch.subVectors(eye, this.turtlePos))
      this.turtleTurn.slerp(facing, 1 - Math.exp(-dt * 2))
      const w = 1 - smooth(6, 10, u)
      g.position.lerp(this.turtlePos, w)
      g.quaternion.slerp(this.turtleTurn, w)
    }
    const toward = (g: T.Group) => Math.atan2(eye.x - g.position.x, eye.z - g.position.z)
    const p = this.age('pearl', t),
      open = smooth(0, 0.9, p) * (1 - smooth(7, 8, p))
    if (p < 0.55) this.shell.g.rotation.y = toward(this.shell.g)
    this.shell.lid.rotation.x = -0.96 * open - 0.066 * (1 + sin(t * 2))
    this.shell.pearl.position.y = open * (0.63 + 0.08 * sin(3 * t))
    this.shell.pearl.scale.setScalar(0.65 + 0.46 * open)
    const s = this.age('star', t),
      dance = smooth(0, 0.85, s) * (1 - smooth(4, 5, s))
    this.star.position.y = this.starBase.y + dance * (0.85 + 0.14 * sin(s * 4))
    this.star.rotation.set(
      -0.67 + dance * 0.64,
      toward(this.star) + 0.13 * sin(t),
      0.12 * sin(t * 2) + (reduced ? 0 : tau * smooth(0.4, 2.2, s)),
      'YXZ',
    )
    const e = this.age('egg', t),
      hatch = smooth(0.2, 1.15, e) * (1 - smooth(9.5, 11, e))
    if (e < 0.55) this.nest.g.rotation.y = toward(this.nest.g)
    this.nest.halves.forEach((part, i) => {
      part.rotation.z = (i ? 1 : -1) * hatch * 1.36
      part.position.x = (i ? -1 : 1) * hatch * 0.47
      part.position.y = -hatch * 0.29
      part.scale.setScalar(1 - hatch * 0.45)
    })
    const baby = this.nest.baby
    baby.visible = hatch > 0.03
    if (baby.visible) {
      baby.scale.setScalar(0.54 * hatch)
      baby.position.set(0.39 * sin(e * 2), hatch * (0.94 + 0.19 * sin(3 * e)), 0.18 * sin(e))
      baby.rotation.y = -1.4 + 0.84 * cos(2 * e)
      animateAnimal(baby, t * 1.8)
    }
    for (const [i, star] of this.twinkles.entries()) {
      const spot = this.spots[i],
        r = eye.distanceTo(spot.point)
      star.visible = r < 15 && this.age(spot.id, t) > [8, 5, 11][i]
      if (!star.visible) continue
      star.position.copy(spot.point)
      star.position.y += 0.76 + 0.07 * sin(t * 2 + i)
      star.scale.setScalar(clamp(0.063 * r, 0.31, 0.8))
      star.material.opacity = reduced ? 0.8 : 0.69 + 0.3 * sin(t * 3 + i)
    }
  }
}
