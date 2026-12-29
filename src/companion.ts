import { Coast, isNewcomer } from './coast.ts'
import * as T from 'three'
import { inReef, route, landings, isPlace, type Place } from './routes.ts'
import { Islands } from './islands.ts'
import { School } from './shoal.ts'
import { Pip } from './pip.ts'
import { clamp, V, sin, cos, pi } from './ocean.ts'
import { resolve } from './world.ts'
import { targets, visible, type Target } from './life.ts'
import { behaviors, type Behavior } from './ecology.ts'
import { Guardian, cove, lookout } from './guardian.ts'
import { Reef, collectible, type Visit } from './reef.ts'
import { note } from './audio.ts'
import type { Line } from './reefVoice.ts'

// An independent dive through the full ocean. No expedition inventory, timers or save writes.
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
  peekUntil = 0
  photographing = false
  cruisingSub = false
  reduced = false
  cruising = false
  steer = new T.Vector2()
  private desired = new V()
  private current = new V()
  private gaze = new T.Object3D()
  private friend?: Target
  private curiousUntil = 0
  private check = 0
  private trick = 0
  private come = 0
  private chosen = new V()
  private guide?: Target
  private course: T.Vector3[] = []
  private replans = 0
  private berth?: T.Vector3
  onStudy: (id: string) => void = () => {}
  private field?: Behavior
  onLand: (k: Place, watch?: boolean) => void = () => {}
  private route = new V()
  private delta = new V()
  private trail: T.Sprite[] = []
  private glide = 0
  private stalled = 0
  private bypass = 0
  private focusUntil = 0
  private offerAt = 10
  private clueAt = 0
  offering = false
  found = false
  get following() {
    return !!this.guide
  }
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
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    glow.addColorStop(0, '#fffce6')
    glow.addColorStop(0.33, '#ffe480ac')
    glow.addColorStop(0.42, '#ffffed')
    glow.addColorStop(0.51, '#4dfff598')
    glow.addColorStop(1, '#00e9ff00')
    const beacon = document.createElement('canvas')
    beacon.width = beacon.height = 64
    const brush = beacon.getContext('2d')!
    brush.fillStyle = glow
    brush.fillRect(0, 0, 64, 64)
    const pearl = new T.CanvasTexture(beacon)
    for (let i = 0; i < 10; i++) {
      const b = new T.Sprite(new T.SpriteMaterial({ map: pearl, transparent: true, depthWrite: false }))
      b.visible = false
      this.trail.push(b)
      this.sea.add(b)
    }
    for (let i = 0; i < 13; i++) {
      const b = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
      b.visible = false
      this.bubbles.push(b)
      this.sea.add(b)
    }
  }
  visitors: Target[] = []
  guardian?: Guardian
  school?: School
  islands?: Islands
  coast?: Coast
  reef?: Reef
  enterReef(visit: Visit) {
    if (this.reef) return
    this.reef = new Reef(visit, this.playLine)
    this.guardian = new Guardian()
    this.sea.add(this.guardian.root)
    this.school = new School()
    this.sea.add(this.school.root)
    this.islands = new Islands()
    this.coast = new Coast()
    this.sea.add(this.reef.root, this.islands.root, this.coast.root)
  }
  reset() {
    this.reef?.reset()
    this.school?.reset()
    this.islands?.reset()
    this.coast?.reset()
    this.stop()
    this.emit = this.curiousUntil = 0
    this.lastCall = -8
    this.trick = 0
    this.playfulAt = 7
    this.peekUntil = 0
    this.time = 0
    this.found = false
    this.cancelRoute()
    this.offerAt = 10
    this.position.set(0, -5.85, 12)
    this.yaw = 0
    this.pitch = -0.11
    this.friend = undefined
    this.check = 0
    this.come = 0
    this.lastEvent = -2
    this.lastFact = -10
    this.launched = false
    this.greeted.clear()
    this.bubbles.forEach((b) => (b.visible = false))
  }
  stop() {
    this.cruising = false
    this.steer.set(0, 0)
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
  get pearlDestination() {
    return !this.seeking && this.guide?.id === 'current' ? this.guide.point : undefined
  }
  get headingToGarden() {
    return this.guide?.id === 'guard'
  }
  seeking = false
  observingHabitat = false
  lead?: T.Vector3
  swimToLookout(stop: { point: T.Vector3; view: T.Vector3 }) {
    this.guideSwim({ id: 'current', point: stop.point, r: 1 })
    this.berth = stop.view
    this.course = route(this.position, this.berth)
  }
  swimToPearl(point: T.Vector3) {
    this.guideSwim({ id: 'current', point, r: 1 })
    // Approach from the swimmer's side. If a boulder cuts across the last
    // metres, choose another clear spot on the same ring around the pearl.
    const angle = Math.atan2(this.position.x - point.x, this.position.z - point.z)
    this.berth = point.clone()
    for (const delta of [0, 0.55, -0.55, 1.2, -1.2, pi]) {
      const a = angle + delta
      this.berth.set(point.x + 3.86 * sin(a), point.y + 1.05, point.z + 3.86 * cos(a))
      const test = this.berth.clone()
      resolve(test, 0.69)
      if (test.distanceToSquared(this.berth) < 0.0001 && visible(this.berth, point)) break
    }
    this.course = route(this.position, this.berth)
  }
  visitGarden() {
    this.guideSwim({ id: 'guard', point: cove.clone().add(new V(0, -0.35, 0)), r: 1 })
    this.berth = lookout.clone()
    this.course = route(this.position, this.berth)
  }
  onInterrupt?: () => void
  cancelRoute(leaveGarden = true, arrived = false) {
    if (!arrived && (leaveGarden || this.following)) this.onInterrupt?.()
    if (leaveGarden) this.guardian?.leave()
    this.guide = undefined
    this.field = undefined
    this.course = []
    this.berth = undefined
    this.replans = 0
    this.glide = this.focusUntil = this.bypass = this.stalled = 0
    this.offering = false
    this.offerAt = this.time + 14
  }
  travelTo(site: { x: number; y: number; z: number; yaw: number; pitch: number }) {
    this.stop()
    this.cancelRoute()
    this.school?.reset()
    this.reef?.reset()
    this.friend = undefined
    this.come = this.curiousUntil = this.emit = 0
    this.launched = this.moving = false
    for (const b of this.bubbles) b.visible = false
    this.position.set(site.x, site.y, site.z)
    resolve(this.position, 0.52)
    this.yaw = site.yaw
    this.pitch = site.pitch
    this.pip.react('twirl')
  }
  fieldTrip(id: import('./biology.ts').AnimalID) {
    if (isNewcomer(id)) {
      const animal = this.coast!.spots.find((a) => a.id === id)!
      this.guideSwim(animal)
      this.berth = animal.view
      this.course = route(this.position, this.berth)
    } else if (id === 'manta') this.guideSwim(targets.find((a) => a.id === 'manta'))
    else if (id === 'clown') {
      // Frame the shelter from the sand channel even when the school is visiting the player.
      const home = this.reef!.nursery.root.position
      this.guideSwim({ id, point: home.clone().add(new V(0, 0.24, 0)), r: 0.55 })
      this.berth = new V(home.x, -6.14, 10.56)
      this.course = route(this.position, this.berth)
    } else if (id === 'turtle') this.guideSwim(this.reef!.target(id))
    else this.sail(({ horse: 'forest', coral: 'rainbow', dolphin: 'lagoon', jelly: 'cave' } as const)[id])
    this.field = behaviors.find((b) => b === id)
  }
  sail(id: Place) {
    this.guideSwim({ id, point: landings[id].point, r: 1 })
  }
  guideSwim(destination?: Target) {
    // Long returns skip the open ocean before using the familiar guided swim.
    if (!destination && !inReef(this.position)) {
      this.playLine('questReturn')
      return
    }
    if (!inReef(this.position)) this.travelTo({ x: 0, y: -5.85, z: 12, yaw: 0, pitch: -0.11 })
    this.cancelRoute()
    this.school?.leave()
    // The first turtle lives on the sheltered side of the reef.
    this.guide = destination ?? targets.find((a) => a.id === 'turtle')
    if (!this.guide) return
    const id = this.guide.id
    if (isPlace(id)) {
      this.berth = landings[id].view
      if (id === 'ship' && this.position.z > -14) {
        // Swim through the old timber passage approaching the bow.
        this.course = [
          ...route(this.position, new V(18, -7.9, -16)),
          new V(18, -8.95, -20),
          this.berth.clone(),
        ]
      } else this.course = route(this.position, this.berth)
    } else if (
      this.position.x < -17 ||
      this.position.x > 19 ||
      this.position.z < -10 ||
      this.position.z > 21
    ) {
      this.berth = new V(0, -5.85, 8)
      this.course = route(this.position, this.berth)
    }
    this.velocity.setScalar(0)
    this.come = 0
    this.friend = undefined
    this.clueAt = this.time + 5.5
    this.pip.react('twirl')
    // Waypoints have their own arrival cues. Avoid repeating the same
    // invitation on every leg of a guided trail.
    if (this.guide.id !== 'current') this.playLine(this.guide.id === 'turtle' ? 'findTurtle' : 'letsSwim')
  }
  private turn(d: T.Vector3, dt: number) {
    const turn = Math.atan2(-d.x, -d.z) - this.yaw
    const rate = this.reduced ? 0.98 : 1.65
    const yawStep = Math.hypot(d.x, d.z) < 0.08 ? 0 : Math.atan2(sin(turn), cos(turn))
    const gain = 1 - Math.exp(-5 * dt)
    this.yaw += clamp(yawStep * gain, -rate * dt, rate * dt)
    const incline = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -1.12, 1.12)
    this.pitch += clamp((incline - this.pitch) * gain, -rate * 0.67 * dt, rate * 0.67 * dt)
    return { yawStep, incline }
  }
  private cruise(dt: number) {
    const next = this.course[0]
    this.route.copy(next)
    const d = this.delta.subVectors(next, this.position),
      distance = d.length()
    if (distance < ((this.headingToGarden || this.seeking) && this.course.length === 1 ? 0.08 : 0.58)) {
      this.course.shift()
      this.stalled = 0
      this.velocity.multiplyScalar(0.2)
      return
    }
    const { yawStep } = this.turn(d, dt)
    const limit = this.cruisingSub
      ? 7.8
      : this.reduced
        ? 3.65
        : this.seeking
          ? 4.35 + 1.65 * clamp((distance - 4) / 5, 0, 1)
          : 5.8
    const speed = Math.min(limit, distance * 2, distance / Math.max(dt, 0.001))
    this.desired
      .copy(d)
      .normalize()
      .multiplyScalar(speed * clamp(1.5 - Math.abs(yawStep), 0, 1))
  }
  private navigate(dt: number) {
    if (this.course.length) {
      this.cruise(dt)
      return
    }
    const t = this.time,
      pos = this.position,
      guide = this.guide,
      field = this.field
    const target = guide?.point ?? (t < this.focusUntil ? this.friend?.point : this.chosen)
    if (!target) return
    const d = this.delta.subVectors(target, pos)
    const distance = d.length()
    const toy = guide && ['egg', 'star', 'pearl'].includes(guide.id)
    const arrive = toy ? 2.95 : 3.45
    // Steer over obstacles when progress stalls. Keep the turtle in sight on descent.
    this.route.copy(target)
    if (toy && distance > 4) this.route.y = Math.max(target.y + 1.15, -6)
    if (guide && t < this.bypass && distance > arrive) {
      this.route.y = -1.5
      if (pos.y < -3.2) {
        this.route.x = pos.x + d.x * 0.1
        this.route.z = pos.z + d.z * 0.1
      }
    }
    const { yawStep, incline } = this.turn(d, dt)
    if (guide?.id === 'current') {
      if (Math.abs(yawStep) < 0.043 && Math.abs(incline - this.pitch) < 0.043) {
        this.cancelRoute()
        this.velocity.setScalar(0)
        this.pip.react('twirl')
      }
      return
    }
    if (guide && isNewcomer(guide.id)) {
      if (Math.abs(yawStep) < 0.047 && Math.abs(incline - this.pitch) < 0.047) {
        this.cancelRoute(true, true)
        this.velocity.setScalar(0)
        this.observe(guide)
        this.pip.react('twirl')
      }
      return
    }
    if (guide?.id === 'guard') {
      if (Math.abs(yawStep) < 0.048 && Math.abs(incline - this.pitch) < 0.048) {
        this.cancelRoute()
        this.velocity.setScalar(0)
        this.friend = guide
        this.focusUntil = t + 1.5
        this.come = this.curiousUntil = 0
        this.guardian!.enter(t)
        this.pip.react('delight')
        this.playLine(
          this.guardian!.finished
            ? 'friends'
            : (['questGarden', 'questNet', 'questPlant', 'winGarden'] as const)[this.guardian!.stage],
        )
      }
      return
    }
    if (guide && isPlace(guide.id)) {
      if (Math.abs(yawStep) < 0.22 && Math.abs(incline - this.pitch) < 0.16) {
        this.cancelRoute(true, true)
        this.friend = guide
        this.focusUntil = t + (field ? 11 : 3)
        this.come = this.curiousUntil = 0
        this.pip.react('twirl')
        this.onLand(guide.id, !!field)
      }
      return
    }
    if (t < this.focusUntil) return
    if (
      guide &&
      distance <= arrive &&
      Math.abs(yawStep) < 0.23 &&
      Math.abs(this.pitch - incline) < 0.19 &&
      visible(pos, target)
    ) {
      this.cancelRoute(true, true)
      if (guide.id !== 'turtle') {
        this.friend = guide
        this.come = this.curiousUntil = 0
        if (toy || guide.id === 'clown' || guide.id === 'manta') this.focusUntil = t + 3
        if (field === 'manta' || field === 'clown') this.focusUntil = t + (field === 'manta' ? 7 : 4)
        if (guide.id === 'manta') this.onStudy('manta')
        if (field === 'clown') this.reef?.nursery.hide(t)
        this.pip.react('twirl')
        this.reef?.touch(guide, t, this.quiet)
        return
      }
      this.reef?.touch(guide, t, this.quiet)
      this.found = true
      this.offerAt = t + 5
      this.friend = guide
      this.greeted.add(guide.id)
      this.focusUntil = this.curiousUntil = t + 3.8
      this.lastFact = t
      this.pip.react('delight')
      this.playLine('foundTurtle')
      if (!this.quiet) for (const [i, f] of [523, 659, 784, 1046].entries()) note(f, f, 0.54, 0.23, i * 0.105)
      return
    }
    if (guide?.id === 'turtle' && t > this.clueAt && distance > 9) {
      this.playLine('findHint')
      this.clueAt = Infinity
    }
    if (!guide && distance < 0.22) {
      this.cancelRoute()
      return
    }
    const speed = Math.min(guide ? 2.7 : 3, Math.max(0, distance - (guide ? arrive - 0.55 : 0)) * 2)
    const v = this.desired.subVectors(this.route, pos).normalize()
    // Turn first when a child asks for help while facing away.
    v.multiplyScalar(speed * clamp(1.45 - Math.abs(yawStep), 0, 1))
  }
  private lightPath(eye: T.Vector3, t: number) {
    const on = this.following || t < this.glide
    const length = eye.distanceTo(this.route)
    for (const [i, b] of this.trail.entries()) {
      b.visible = on && length > 1.3
      if (!b.visible) continue
      const u = (i + (this.reduced ? 0 : (t * 1.38) % 1)) / this.trail.length
      const along = (0.95 + u * (Math.min(length, 9) - 1.1)) / length
      b.position.lerpVectors(eye, this.route, along)
      b.position.y -= 0.46 + 0.22 * sin(u * 5.9)
      b.position.x += 0.14 * sin(u * 9)
      b.scale.setScalar((0.16 + u * 0.23) * (i % 2 ? 0.74 : 1))
      b.material.opacity = Math.min(1, u * 6, (1 - u) * 6)
    }
  }
  move(cam: T.PerspectiveCamera, dt: number) {
    const k = (id: string) => +this.keys.has(id)
    const ease = this.reduced ? 0.64 : 1
    this.yaw += dt * 1.55 * ease * (k('ArrowLeft') - k('ArrowRight') - this.steer.x)
    this.pitch = clamp(
      this.pitch + dt * 1.2 * ease * (k('ArrowUp') - k('ArrowDown') - this.steer.y),
      -1.12,
      1.12,
    )
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    const x = k('KeyD') - k('KeyA') + this.stick.x + this.pad.x,
      z = k('KeyS') - k('KeyW') + this.stick.y + this.pad.y - (this.cruising ? 0.92 : 0)
    const v = this.desired.set(x, 0, z).applyQuaternion(cam.quaternion)
    const remote = !inReef(this.position)
    v.y += k('Space') - Math.max(k('KeyC'), k('ControlLeft'), k('ControlRight'))
    v.clampLength(0, 1).multiplyScalar(
      ease *
        (this.cruisingSub
          ? remote
            ? 14
            : 6.4
          : remote
            ? k('ShiftLeft')
              ? 9
              : 5.6
            : k('ShiftLeft')
              ? 4.9
              : 3.15),
    )
    if (v.lengthSq() > 0) this.cancelRoute()
    else if (k('ArrowLeft') || k('ArrowRight') || k('ArrowUp') || k('ArrowDown')) this.cancelRoute(false)
    // Keep the three work areas in reach even after an accidental look gesture.
    // Actual swimming above still lets the player leave the cove.
    if (this.guardian?.active && !this.guardian.finished) {
      const d = this.delta.subVectors(cove, this.position)
      d.y -= 0.35
      this.yaw = Math.atan2(-d.x, -d.z)
      this.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z))
      cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    }
    if (this.following || this.time < this.glide || this.time < this.focusUntil) {
      this.navigate(dt)
      cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    }
    const before = this.position.distanceTo(this.route)
    const damping = v.lengthSq() === 0 ? 7 : 5
    // Integrate drag at the collision rate, including when a phone drops frames.
    for (let h = dt; h > 0; h -= 0.033) {
      const step = Math.min(h, 0.033)
      this.velocity.lerp(v, 1 - Math.exp(-damping * step))
      const q = this.position.addScaledVector(this.velocity, step)
      resolve(q, 0.52)
      q.y = Math.min(-1, q.y)
    }
    this.moving = this.velocity.length() > 0.4
    if ((this.following || this.time < this.glide) && v.length() > 0.6) {
      this.stalled = before - this.position.distanceTo(this.route) < dt * 0.24 ? this.stalled + dt : 0
      if (this.stalled > 0.5) {
        if (this.course.length && this.berth) {
          if (++this.replans > 2) {
            this.cancelRoute()
            this.offering = true
          } else {
            this.velocity.setScalar(0)
            this.course = route(this.position, this.berth)
            this.stalled = 0
          }
        } else if (!this.following) this.cancelRoute()
        else {
          this.bypass = this.time + 3.1
          this.stalled = 0
        }
      }
    }
    cam.position.copy(this.position)
  }
  call(speak = true) {
    if (this.time < this.lastEvent + 0.42) return
    this.lastEvent = this.time
    this.come = this.time + 2.1
    this.friend = undefined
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
    this.come = 0
    const first = !this.greeted.has(a.id)
    this.greeted.add(a.id)
    this.pip.react(first ? 'delight' : 'look')
    if (!this.quiet && (manual || first)) {
      const dx = a.point.x - this.position.x,
        dz = a.point.z - this.position.z
      const pan = (dx * cos(this.yaw) - dz * sin(this.yaw)) / Math.max(0.25, Math.hypot(dx, dz))
      note(first ? 526 : 410, 840, 0.38, 0.21, 0, pan)
      if (first) note(872, 1054, 0.28, 0.14, 0.18, pan)
    }
    if ((manual || first) && this.time - this.lastFact > 6 && ['turtle', 'jelly'].includes(a.id)) {
      this.lastFact = this.time
      this.come = this.time + 2.9
      this.playLine(a.id === 'turtle' ? 'turtleFact' : 'jellyFact')
    }
  }
  private observe(animal: Target) {
    if (!isNewcomer(animal.id)) return
    this.friend = animal
    this.focusUntil = this.time + 10.6
    this.come = this.curiousUntil = 0
    this.coast?.trigger(animal.id, this.time)
    this.onStudy(animal.id)
  }
  point(cam: T.PerspectiveCamera, x: number, y: number) {
    const dir = new V(x, y, 0.5).unproject(cam).sub(cam.position).normalize()
    // The wide flukes are far outside the body sphere. Test the actual deformed
    // skin once per tap; keep a small screen-space cushion for little fingers.
    const whale = this.coast?.spots.find((a) => a.id === 'whale')
    if (
      whale?.body.visible &&
      whale.point.distanceTo(cam.position) < 16 &&
      visible(cam.position, whale.point)
    ) {
      const mesh = whale.body.children[0].children[0] as T.Mesh
      mesh.updateWorldMatrix(true, false)
      const ray = new T.Raycaster(cam.position, dir, 0, 18)
      const a = new V()
      const tail = mesh.geometry.attributes.position
      const margin = 0.06 * Math.min(1, cam.aspect)
      let hit = ray.intersectObject(mesh, false).length > 0
      for (let i = 0; !hit && i < tail.count; i += 3) {
        if (tail.getX(i) > -0.95) continue
        a.fromBufferAttribute(tail, i).applyMatrix4(mesh.matrixWorld).project(cam)
        hit = a.z > 0 && a.z < 1 && Math.hypot((a.x - x) * cam.aspect, a.y - y) < margin
      }
      if (hit) {
        this.cancelRoute()
        this.observe(whale)
        this.pip.react('wink')
        return
      }
    }
    let best: Target | undefined,
      score = 2
    for (const a of this.reef
      ? [
          ...this.reef.spots,
          ...this.islands!.spots,
          ...this.coast!.spots,
          ...this.visitors.filter((a) => a.body?.visible),
          ...targets,
        ]
      : targets) {
      if (a.id === 'rainbow' && a.point.distanceTo(cam.position) > 6) continue
      if (
        ['shark', 'siren', 'eel', 'squid', 'oracle', 'helm', 'dial', 'lens'].includes(a.id) ||
        (a.body && a.body.scale.x < 0.12)
      )
        continue
      const d = this.desired.subVectors(a.point, cam.position),
        z = d.dot(dir)
      if (z < 0.3 || z > 14) continue
      const rank =
        Math.sqrt(Math.max(0, d.lengthSq() - z * z)) / (a.r + 0.048 * z) +
        (collectible(a.id) ? 0 : 0.14) +
        z * 0.005
      if (rank < 1 && rank < score && visible(cam.position, a.point)) {
        best = a
        score = rank
      }
    }
    this.cancelRoute()
    if (best) {
      if (isNewcomer(best.id)) {
        this.observe(best)
        this.pip.react('wink')
        return
      }
      if (best.id === 'anemone') {
        this.reef?.touch(best, this.time, this.quiet)
        this.onStudy('clown')
        this.pip.react('wink')
        return
      }
      if (isPlace(best.id)) {
        if (best.point.distanceTo(cam.position) > 6) this.sail(best.id)
        else {
          this.onLand(best.id)
          this.pip.react('delight')
        }
        return
      }
      const distance = cam.position.distanceTo(best.point)
      if (this.reef && collectible(best.id) && best.id !== 'turtle' && distance > 3.8) {
        this.guideSwim(best)
        return
      }
      this.reef?.touch(best, this.time, this.quiet)
      if (best.id === 'turtle') this.found = true
      this.greet(best, true)
      this.onStudy(best.id)
      if (this.reef && collectible(best.id) && best.id !== 'turtle') {
        this.curiousUntil = 0
        if (['pearl', 'star', 'egg'].includes(best.id)) this.focusUntil = this.time + 2.8
        return
      }
      if (distance > 3.3) {
        this.chosen.copy(cam.position).addScaledVector(dir, Math.min(6, distance - 2.8))
        this.glide = this.time + 3.4
      }
    } else {
      if (this.reef?.coral(cam.position, dir, this.time, this.quiet)) {
        this.pip.react('wink')
        this.onStudy('coral')
        return
      }
      this.chosen.copy(cam.position).addScaledVector(dir, 4.8)
      this.chosen.y = Math.min(this.chosen.y, -1)
      this.glide = this.time + 2.9
      this.come = 0
      this.friend = undefined
      this.pip.react('look')
      if (!this.quiet) note(422, 982, 0.18, 0.21, 0, x)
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
    this.reef?.update(cam, t, dt, this.reduced)
    this.coast?.update(eye, t, this.quiet)
    this.islands?.update(
      eye,
      t,
      (id) => {
        if (
          !this.following &&
          t >= this.focusUntil &&
          !this.seeking &&
          !this.observingHabitat &&
          !this.school?.saved.has(id) &&
          this.school?.site !== id
        )
          this.onLand(id)
      },
      this.quiet,
    )
    this.lightPath(eye, t)
    this.guardian?.update(eye, t, this.reduced)
    const guarding = this.guardian?.active
    const rescue = !!this.school?.remaining || guarding || this.seeking
    if (!rescue && !this.following && !this.moving && t > this.offerAt && mouth < 0.02) {
      this.offering = true
      this.offerAt = Infinity
      this.come = t + 2.2
      this.pip.react('wink')
      this.playLine('letsSwim')
    }
    if (!rescue && !this.following && t > this.focusUntil && t > this.check) {
      this.check = t + 0.55
      if (t > this.come && t > this.curiousUntil + 4 && !this.moving) {
        const a = targets.find(
          (a) =>
            ['manta', 'turtle', 'jelly', 'banner', 'tang'].includes(a.id) &&
            (!a.body || a.body.scale.x > 0.12) &&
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
    if (!this.moving && t > this.playfulAt && t > this.come && t > this.curiousUntil) {
      this.pip.react(sin(t * 2) > 0 ? 'wink' : 'look')
      this.playfulAt = t + 8 + 3 * cos(t)
    }
    if (mouth > 0.02) this.come = Math.max(this.come, t + 0.41)
    const near = !rescue && !this.following && t < this.come && t > this.focusUntil
    const watching =
      this.friend && t < this.curiousUntil && t > this.focusUntil && !near ? this.friend : undefined
    const wave = sin(t * 1.24),
      past = this.current
    const z = near ? 1.39 : this.moving ? 2.26 : 2.03 + 0.21 * sin(t * 0.89)
    const h = z * Math.tan((cam.fov * Math.PI) / 360)
    const goal = this.desired.set(
      h *
        (rescue
          ? (-0.53 + 0.035 * wave) * Math.min(cam.aspect, 1.64)
          : near
            ? -0.13 * s
            : (-0.42 + 0.095 * wave) * Math.min(cam.aspect, 1.64)),
      h * (rescue ? 0.028 + 0.044 * sin(t * 1.77) : 0.048 + 0.092 * sin(t * 1.77)),
      -z,
    )
    // Give the flukes, clam and camouflaged eyes the middle of the screen.
    if (t < this.focusUntil && this.friend && isNewcomer(this.friend.id))
      goal.set(-0.53 * h * s, (this.friend.id === 'octopus' ? 0.42 : -0.4) * h, -z)
    if (t < this.peekUntil && !rescue && !this.following && !this.moving) {
      const side = sin(this.peekUntil * 7) < 0 ? -1 : 1
      goal.set(side * 0.52 * h * s, (0.26 + 0.065 * sin(t * 2)) * h, -z)
    }
    // Keep the center of the viewfinder clear, including during a voice cue.
    if (this.photographing && !rescue && !this.following)
      goal.set(-0.67 * h * Math.min(cam.aspect, 1.4), (0.55 + 0.035 * wave) * h, -z)
    if (this.seeking || this.observingHabitat) goal.set(-0.67 * h * s, 0.48 * h, -z)
    if (guarding) goal.set(-0.63 * h * s, 0.46 * h, -z)
    goal.applyQuaternion(cam.quaternion).add(eye)
    if (this.following && eye.distanceTo(this.route) > 2.7) {
      goal.lerp(this.delta.subVectors(this.route, eye).setLength(2.45).add(eye), 0.32)
    }
    if (watching && !this.photographing && !this.observingHabitat) {
      const toward = this.gaze.position.subVectors(watching.point, eye)
      const approach = clamp((toward.length() - 0.55) / Math.max(0.1, toward.length()), 0.1, 0.75)
      goal.lerp(toward.clampLength(0, 3.9).multiplyScalar(approach).add(eye), 0.61)
    }
    if (this.lead && !this.following && !guarding && !this.photographing) {
      const offset = this.delta
        .subVectors(this.lead, eye)
        .applyQuaternion(this.gaze.quaternion.copy(cam.quaternion).invert())
      const side = offset.x < 0 ? -1 : 1
      const pointing = this.current
        .set(side * h * s * 0.65, h * (this.seeking ? 0.46 : 0.25), -z)
        .applyQuaternion(cam.quaternion)
        .add(eye)
      goal.lerp(pointing, 0.78)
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
    if (this.following && !checkBack) this.gaze.lookAt(this.route)
    else if (this.lead && !this.following && !checkBack && !this.photographing) this.gaze.lookAt(this.lead)
    else if (watching) this.gaze.lookAt(watching.point)
    else if (!near && this.moving && !checkBack && speed > 0.3) this.gaze.lookAt(goal)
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
