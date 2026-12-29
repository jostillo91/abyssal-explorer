import { Group, PerspectiveCamera } from 'three'
import { V, dress, sin, pi, smooth } from './ocean.ts'
import { animal, animateAnimal } from './animals.ts'
import { dolphin, beat } from './reefArt.ts'
import type { Target } from './life.ts'

type Visitor = 'turtle' | 'dolphin' | 'jelly'

// A short swim alongside the guide. Reuse the same models between crossings.
// Keep the animals in world space so the camera, sonar and photos all agree.
export class Visitors {
  private cache = new Map<Visitor, Group[]>()
  private kind?: Visitor
  private delay = 3.8
  private age = 0
  private greeted = -1
  private side = 1
  private point = new V()
  readonly targets: Target[] = []
  private start(parent: Group, dim: boolean) {
    const roll = Math.random()
    const kind = roll < 0.16 ? 'dolphin' : roll < (dim ? 0.86 : 0.47) ? 'jelly' : 'turtle'
    this.kind = kind
    this.side = Math.random() < 0.5 ? -1 : 1
    this.greeted = -1
    this.age = 0
    let group = this.cache.get(kind)
    if (!group) {
      group = Array.from({ length: kind === 'jelly' ? 3 : 1 }, () => {
        const body = kind === 'dolphin' ? dolphin() : animal(kind)
        if (kind !== 'dolphin') dress(body, true, kind === 'jelly')
        parent.add(body)
        return body
      })
      this.cache.set(kind, group)
    }
    for (const body of group)
      this.targets.push({ id: kind, point: body.position, body, r: kind === 'jelly' ? 0.34 : 0.64 })
  }
  reset() {
    for (const a of this.targets) a.body!.visible = false
    this.targets.length = 0
    this.kind = undefined
    this.delay = 3.8
  }
  frame(
    parent: Group,
    cam: PerspectiveCamera,
    dt: number,
    travelling: boolean,
    dim: boolean,
    gentle: boolean,
  ) {
    if (!travelling) {
      this.reset()
      return
    }
    if (!this.kind) {
      this.delay -= dt
      if (this.delay > 0) return
      this.start(parent, dim)
    }
    const kind = this.kind!,
      jelly = kind === 'jelly'
    const t = (this.age += dt * (gentle ? 0.78 : 1))
    const u = t / 5.8
    if (u >= 1) {
      this.reset()
      this.delay = 3 + Math.random() * 2.5
      return
    }
    const hello = this.greeted < 0 ? 0 : sin(Math.min(pi, (t - this.greeted) * 2.1))
    const unit = (3.6 * Math.min(1, cam.aspect)) / cam.projectionMatrix.elements[5]
    const scale = smooth(0, 0.13, u) * (1 - smooth(0.85, 1, u))
    for (const [i, a] of this.targets.entries()) {
      const body = a.body!
      const across = (2 * u - 1) * this.side
      const x = jelly ? 0.47 * (i - 1) + across * 0.32 : across * 1.35
      const y = jelly ? u * 1.65 - 0.78 + 0.17 * sin(i * 2 + t * 2) : 0.36 + 0.15 * sin(u * 2 * pi)
      body.position
        .set(unit * x, unit * (y + 0.24 * hello), -3.6 - 0.32 * i - 0.6 * across ** 2)
        .applyQuaternion(cam.quaternion)
        .add(cam.position)
      body.visible = true
      body.quaternion.copy(cam.quaternion)
      if (!jelly) {
        body.rotateY((this.side < 0 ? pi : 0) + this.side * (0.47 * across - 0.48 * hello))
        body.rotateZ(0.23 * sin(2 * t) + 0.33 * hello)
      }
      body.scale.setScalar(
        scale * Math.min(1.2, unit * 0.56) * (jelly ? 0.6 + 0.09 * i : kind === 'dolphin' ? 0.72 : 1),
      )
      if (kind === 'dolphin') beat(body, t * 1.45, true)
      else animateAnimal(body, t * 1.25 + i)
    }
  }
  greet(cam: PerspectiveCamera, x: number, y: number) {
    if (this.greeted >= 0) return
    for (const a of this.targets) {
      const body = a.body!
      const p = this.point.copy(a.point).project(cam)
      const radius =
        (a.r * body.scale.x * cam.projectionMatrix.elements[5]) / cam.position.distanceTo(a.point)
      if (
        body.scale.x > 0.1 &&
        Math.hypot((x - p.x) * cam.aspect, y - p.y) < Math.max(52 / innerHeight, radius)
      ) {
        this.greeted = this.age
        return this.kind
      }
    }
  }
}
