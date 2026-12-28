import * as T from 'three'
import { V, dress, sin, cos, pi, smooth } from './ocean.ts'
import { animal, animateAnimal } from './animals.ts'
import { clownfish, dolphin, beat } from './reefArt.ts'
import { coastal } from './coast.ts'
import { planting } from './guardianArt.ts'
import type { Chapter } from './journey.ts'

// A rescued animal lives at its own garden. Approach on a visit, then
// turn toward a neighbour. Only a deliberate tap starts the swim.
export class Resident {
  id: Exclude<Chapter, 'garden'> | 'turtle'
  body = new T.Group()
  private coral: T.Group
  private animate: (t: number) => void
  private side = new V()
  private hello = 0
  private scale: number
  private gaze = new T.Euler()
  private time = 0
  constructor(chapter: Chapter, parent: T.Group, bed: T.Group, index: number) {
    const id = (this.id = chapter === 'garden' ? 'turtle' : chapter)
    this.scale = { clown: 0.82, manta: 0.19, octopus: 0.38, whale: 0.45, dolphin: 0.51, turtle: 0.68 }[id]
    if (id === 'clown' || id === 'dolphin') {
      const g = id === 'clown' ? clownfish() : dolphin()
      this.body.add(g)
      this.animate = (t) => beat(g, t, id === 'dolphin')
    } else if (id === 'octopus' || id === 'whale') {
      const g = new T.Group()
      this.body.add(g)
      const animate = coastal(id, g)
      if (id === 'octopus') {
        g.children[0].visible = false
        g.rotation.y = pi * 0.5
      }
      this.animate = (t) => {
        animate(t, 6, true)
      }
    } else {
      const g = animal(id)
      this.body.add(g)
      dress(g, true)
      this.animate = (t) => animateAnimal(g, t)
    }
    parent.add(this.body)
    this.coral = planting(bed, index % 3)
    this.coral.position.set(index % 2 ? 0.57 : -0.57, -1.23, 0.14)
    this.coral.rotation.z = index % 2 ? -0.38 : 0.38
  }
  get target() {
    return { id: this.id, point: this.body.position, body: this.body, r: 0.5 }
  }
  update(
    cam: T.PerspectiveCamera,
    anchor: T.Vector3,
    t: number,
    dt: number,
    growth: number,
    open: number,
    visiting: boolean,
    escort: boolean,
    gentle: boolean,
  ) {
    this.coral.scale.setScalar(open * (0.63 + 0.49 * growth))
    this.body.visible = escort || open > 0.05
    if (!this.body.visible) return
    this.time = visiting ? this.time + dt : 0
    this.hello = Math.min(
      1,
      Math.max(0, this.hello + dt * (visiting || escort ? (gentle ? 0.36 : 0.64) : -0.6)),
    )
    const u = smooth(0, 1, this.hello),
      p = t * 0.57 + anchor.x
    const pos = this.body.position
    pos.set(anchor.x + 1.46 * sin(p), anchor.y + 0.62 + 0.16 * cos(p * 3), anchor.z + 1.31 * cos(p))
    const z = escort ? 3.55 : 2.75
    const half = Math.min(1, cam.aspect) * Math.tan((cam.fov * pi) / 360) * z
    this.side
      .set(half * 0.52, 0.23 + 0.12 * sin(t * 2), -z)
      .applyQuaternion(cam.quaternion)
      .add(cam.position)
    pos.lerp(this.side, u)
    pos.y = Math.min(-0.55, pos.y)
    const yaw = this.gaze.setFromQuaternion(cam.quaternion, 'YXZ').y
    const face = yaw + (escort ? 1.74 : -pi + 0.57 * cos(t))
    const delta = face - p
    const turn = p + u * Math.atan2(sin(delta), cos(delta))
    this.body.rotation.set(0.09 * sin(t), turn, 0.09 * cos(t * 2), 'YXZ')
    this.body.scale.setScalar(this.scale * (escort ? 1 : open) * (1 + 0.08 * growth))
    this.animate(t)
  }
  get greeting() {
    return this.time > 1.3 && this.hello > 0.96
  }
}
