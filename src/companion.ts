import * as T from 'three'
import { Pip } from './pip.ts'
import { clamp, V, sin, cos } from './ocean.ts'
import { resolve } from './world.ts'
import { targets, visible, type Target } from './life.ts'
import { note } from './audio.ts'
import type { Line } from './reefVoice.ts'

// A bounded independent dive. No expedition inventory, timers or save writes.
export class Companion {
  pip = new Pip()
  sea = new T.Group()
  portrait = new T.Scene()
  lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
  position = new V(0, -5.85, 12)
  velocity = new V()
  yaw = 0
  pitch = -0.11
  time = 0
  keys = new Set<string>()
  stick = new T.Vector2()
  pad = new T.Vector2()
  look = new T.Vector2()
  moving = false
  quiet = false
  reduced = false
  private desired = new V()
  private current = new V()
  private gaze = new T.Object3D()
  private friend?: Target
  private curiousUntil = 0
  private check = 0
  private trick = 0
  private come = 0
  private playAt = 0
  private chosen = new V()
  private bubbles: T.Sprite[] = []
  private emit = 0
  private lastFact = -10
  private greeted = new Set<string>()
  private lastEvent = -2
  private lastCall = -8
  private playfulAt = 7
  private launched = false
  private playLine: (line: Line) => void
  constructor(playLine: (line: Line) => void) {
    this.playLine = playLine
    this.lens.position.z = 10
    this.portrait.add(this.pip.root)
    if (typeof document === 'undefined') return
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tex = document.createElement('canvas')
    tex.width = tex.height = 64
    const c = tex.getContext('2d')!
    const g = c.createRadialGradient(32, 32, 12, 32, 32, 31)
    g.addColorStop(0, '#9affff08')
    g.addColorStop(0.77, '#73efff47')
    g.addColorStop(0.94, '#c4fcffbb')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = 'white'
    c.beginPath()
    c.ellipse(19, 16, 7, 3, -0.62, 0, 7)
    c.fill()
    const map = new T.CanvasTexture(tex)
    for (let i = 0; i < 13; i++) {
      const b = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
      b.visible = false
      this.bubbles.push(b)
      this.sea.add(b)
    }
  }
  reset() {
    this.stop()
    this.emit = this.curiousUntil = 0
    this.lastCall = -8
    this.trick = 0
    this.playfulAt = 7
    this.time = 0
    this.position.set(0, -5.85, 12)
    this.yaw = 0
    this.pitch = -0.11
    this.friend = undefined
    this.check = 0
    this.come = 0
    this.playAt = 0
    this.lastEvent = -2
    this.lastFact = -10
    this.launched = false
    this.greeted.clear()
    this.bubbles.forEach((b) => (b.visible = false))
  }
  stop() {
    this.keys.clear()
    this.velocity.setScalar(0)
    this.stick.set(0, 0)
    this.pad.set(0, 0)
  }
  // The same mesh changes parents when framed as a story character.
  frame(gpu: T.WebGLRenderer, box: DOMRect, dt: number, t: number, mouth: number) {
    const p = this.pip.root
    if (p.parent !== this.portrait) {
      this.launched = false
      this.portrait.add(p)
    }
    const { lens } = this
    lens.left = -innerWidth / 2
    lens.right = innerWidth / 2
    lens.top = innerHeight / 2
    lens.bottom = -innerHeight / 2
    lens.position.z = 1200
    lens.far = 2500
    lens.updateProjectionMatrix()
    p.position.set(box.x + box.width / 2 - innerWidth / 2, innerHeight / 2 - box.y - box.height / 2, 0)
    this.pip.depth(0)
    p.scale.setScalar(box.width * 0.373)
    p.rotation.set(0.016, 0.075 * sin(t * 1.44), -0.04)
    this.pip.animate(dt, t, 0, mouth, this.look.x, this.look.y, this.reduced)
    gpu.autoClear = false
    gpu.clearDepth()
    gpu.render(this.portrait, lens)
    gpu.autoClear = true
  }
  move(cam: T.PerspectiveCamera, dt: number) {
    const k = (id: string) => +this.keys.has(id)
    this.yaw += dt * 1.55 * (k('ArrowLeft') - k('ArrowRight'))
    this.pitch = clamp(this.pitch + dt * 1.2 * (k('ArrowUp') - k('ArrowDown')), -1.12, 1.12)
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    const x = k('KeyD') - k('KeyA') + this.stick.x + this.pad.x,
      z = k('KeyS') - k('KeyW') + this.stick.y + this.pad.y
    const v = this.desired.set(x, 0, z).applyQuaternion(cam.quaternion)
    v.y += k('Space') - Math.max(k('KeyC'), k('ControlLeft'), k('ControlRight'))
    v.clampLength(0, 1).multiplyScalar(k('ShiftLeft') ? 4.9 : 3.15)
    this.velocity.lerp(v, 1 - Math.exp(-5 * dt))
    this.moving = this.velocity.length() > 0.4
    for (let h = dt; h > 0; h -= 0.033) {
      const q = this.position.addScaledVector(this.velocity, Math.min(h, 0.033))
      q.x = clamp(q.x, -17, 19)
      q.z = clamp(q.z, -10, 21)
      resolve(q, 0.52)
      q.y = Math.min(-1, q.y)
    }
    cam.position.copy(this.position)
  }
  call(speak = true) {
    if (this.time < this.lastEvent + 0.42) return
    this.lastEvent = this.time
    this.come = this.time + 2.1
    this.friend = undefined
    this.playAt = 0
    this.pip.react((['wink', 'twirl', 'delight'] as const)[this.trick++ % 3])
    if (speak && this.time > this.lastCall + 7 && this.time > this.lastFact + 4) {
      this.playLine(this.trick % 2 ? 'hi' : 'sound')
      this.lastCall = this.time
    }
    if (!this.quiet) {
      note(612, 887, 0.21, 0.26)
      note(997, 1221, 0.23, 0.19, 0.13)
    }
    return true
  }
  private greet(a: Target, manual: boolean) {
    this.friend = a
    this.curiousUntil = this.time + 2.3
    this.come = this.playAt = 0
    const first = !this.greeted.has(a.id)
    this.greeted.add(a.id)
    this.pip.react(first ? 'delight' : 'look')
    if (!this.quiet && (manual || first)) {
      note(first ? 526 : 410, 840, 0.38, 0.21)
      if (first) note(872, 1054, 0.28, 0.14, 0.18)
    }
    if ((manual || first) && this.time - this.lastFact > 6 && ['turtle', 'jelly'].includes(a.id)) {
      this.lastFact = this.time
      this.come = this.time + 2.9
      this.playLine(a.id === 'turtle' ? 'turtleFact' : 'jellyFact')
    }
  }
  point(cam: T.PerspectiveCamera, x: number, y: number) {
    const dir = new V(x, y, 0.5).unproject(cam).sub(cam.position).normalize()
    let best: Target | undefined,
      score = 2
    for (const a of targets) {
      const d = this.desired.subVectors(a.point, cam.position),
        z = d.dot(dir)
      if (z < 0.3 || z > 14) continue
      const rank = Math.sqrt(Math.max(0, d.lengthSq() - z * z)) / (a.r + 0.048 * z)
      if (rank < 1 && rank < score && visible(cam.position, a.point)) {
        best = a
        score = rank
      }
    }
    if (best) this.greet(best, true)
    else {
      this.chosen.copy(cam.position).addScaledVector(dir, 2.65)
      this.playAt = this.time + 1.32
      this.come = 0
      this.friend = undefined
      this.pip.react('look')
      if (!this.quiet) note(422, 982, 0.18, 0.21)
    }
  }
  tick(cam: T.PerspectiveCamera, dt: number, mouth: number) {
    const p = this.pip.root,
      t = (this.time += dt),
      eye = cam.position
    if (p.parent !== this.sea) {
      this.launched = false
      this.sea.add(p)
    }
    const s = clamp(cam.aspect, 0.36, 1),
      size = 0.276 * s ** 0.78
    p.scale.setScalar(size)
    if (t > this.check) {
      this.check = t + 0.55
      if (t > this.come && t > this.playAt && t > this.curiousUntil + 4 && !this.moving) {
        const a = targets.find(
          (a) =>
            ['manta', 'turtle', 'jelly', 'banner', 'tang'].includes(a.id) &&
            !this.greeted.has(a.id) &&
            eye.distanceTo(a.point) < 6.8 &&
            this.desired.copy(a.point).project(cam).z < 1 &&
            Math.abs(this.desired.x) < 0.86 &&
            Math.abs(this.desired.y) < 0.72 &&
            visible(eye, a.point),
        )
        if (a) this.greet(a, false)
      }
    }
    if (!this.moving && t > this.playfulAt && t > this.come && t > this.curiousUntil && t > this.playAt) {
      this.pip.react(sin(t * 2) > 0 ? 'wink' : 'look')
      this.playfulAt = t + 8 + 3 * cos(t)
    }
    if (mouth > 0.02) this.come = Math.max(this.come, t + 0.41)
    const near = t < this.come
    const watching = this.friend && t < this.curiousUntil && !near ? this.friend : undefined
    const wave = sin(t * 1.24),
      past = this.current
    const z = near ? 1.39 : this.moving ? 2.26 : 2.03 + 0.21 * sin(t * 0.89)
    const h = z * Math.tan((cam.fov * Math.PI) / 360)
    const goal = this.desired.set(
      h * (near ? -0.13 * s : (-0.42 + 0.095 * wave) * Math.min(cam.aspect, 1.64)),
      h * (0.048 + 0.092 * sin(t * 1.77)),
      -z,
    )
    goal.applyQuaternion(cam.quaternion).add(eye)
    if (t < this.playAt && eye.distanceToSquared(this.chosen) < 16) goal.copy(this.chosen)
    if (watching) {
      const toward = this.gaze.position.subVectors(watching.point, eye)
      const approach = clamp((toward.length() - 0.55) / Math.max(0.1, toward.length()), 0.1, 0.75)
      goal.lerp(toward.clampLength(0, 3.9).multiplyScalar(approach).add(eye), 0.61)
    }
    resolve(goal, size * 1.28)
    // Close to a wall, keep Pip on this side even if the preferred spot is behind it.
    if (!visible(eye, goal)) {
      goal.lerp(eye, 0.56)
      resolve(goal, size * 1.2)
    }
    goal.y = Math.min(-0.51, goal.y)
    if (!this.launched) {
      p.position.set(0, 0.03, -1.17).applyQuaternion(cam.quaternion).add(eye)
      p.quaternion.copy(cam.quaternion)
      this.launched = true
    }
    past.copy(p.position)
    // Damped pursuit in world space. Recover after sharp turns without crossing the camera.
    const off = p.position.distanceTo(goal)
    for (let h = dt; h > 0; h -= 0.035) {
      p.position.lerp(goal, 1 - Math.exp(-Math.min(h, 0.035) * (3.25 + Math.min(off, 3) * 1.6)))
      const d = this.gaze.position.subVectors(p.position, eye)
      if (d.length() < 0.94 * s ** 0.55) {
        if (d.length() < 0.05) d.copy(goal).sub(eye)
        p.position.copy(eye).addScaledVector(d.normalize(), 0.94 * s ** 0.55)
      }
      resolve(p.position, size * 1.19)
    }
    const speed = Math.min(2, p.position.distanceTo(past) / Math.max(0.001, dt))
    this.pip.depth(p.position.distanceTo(eye))
    this.gaze.position.copy(p.position)
    const checkBack = t % 4.6 > 3.05
    if (watching) this.gaze.lookAt(watching.point)
    else if (!near && ((this.moving && !checkBack) || t < this.playAt) && speed > 0.3) this.gaze.lookAt(goal)
    else {
      this.gaze.lookAt(eye)
      // Show her markings in three-quarter view as she looks about.
      if (!near && !this.moving && !this.reduced)
        this.gaze.rotateY(0.53 * sin(t * 0.78) * (0.5 + 0.5 * cos(t * 0.93)))
    }
    p.quaternion.slerp(this.gaze.quaternion, 1 - Math.exp(-dt * 5.1))
    this.pip.animate(dt, t, speed, mouth, this.look.x, this.look.y, this.reduced)
    if (!this.reduced) {
      if (t > this.emit) {
        const b = this.bubbles.find((b) => !b.visible)
        if (b) {
          b.position
            .copy(p.position)
            .add(new V(0.2 * sin(t * 63), 0.14, -0.68).multiplyScalar(size).applyQuaternion(p.quaternion))
          b.visible = true
          b.userData.when = t
          b.scale.setScalar(0.027 + 0.042 * Math.abs(sin(t * 27)))
        }
        this.emit = t + (near ? 0.115 : this.moving ? 0.18 : 0.65)
      }
      for (const b of this.bubbles)
        if (b.visible) {
          const age = t - b.userData.when
          b.position.y += dt * 0.46
          b.position.x += dt * 0.057 * sin(t * 4 + age * 2)
          b.material.opacity = clamp(1 - age * 0.68)
          b.visible = age < 1.46
        }
    }
  }
}
