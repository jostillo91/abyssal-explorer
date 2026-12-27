import * as T from 'three'
import { V, sin, cos, pi, dress } from './ocean.ts'
import { animal, animateAnimal, Skin } from './animals.ts'
import { coastal } from './coast.ts'
import { drift, model } from './biologyArt.ts'
import type { Tool } from './equipment.ts'
import type { Target } from './life.ts'

export const havens = {
  sonar: { view: new V(-33, -13.25, -2), point: new V(-37, -13.5, -2), id: 'jelly', color: 0xbb85ff },
  camera: { view: new V(25, -1.25, -7), point: new V(25, -1.12, -11), id: 'otter', color: 0xffbd57 },
  sub: { view: new V(18, -9.9, -24), point: new V(18, -11.94, -27.6), id: 'turtle', color: 0x55ffcf },
} as const

// Build on first approach. The field of kelp, luminous polyps and ribs
// mark the entrance without adding a solid wall across existing swims.
function nursery(tool: Tool) {
  const { view, point, color, id } = havens[tool]
  const frame = new T.Group(),
    body = id === 'otter' ? new T.Group() : animal(id)
  const move = id === 'otter' ? coastal('otter', body) : undefined
  if (!move) dress(body, true, id === 'jelly')
  frame.position.copy(point)
  frame.lookAt(view.x, point.y, view.z)
  const reef = new Skin(),
    lights = new Skin()
  if (tool === 'camera') {
    for (let j = 0; j < 16; j++) {
      const sign = j % 2 ? 1 : -1,
        z = 1 - j * 0.33
      for (let k = 0; k < 11; k++) {
        const x = sign * (1.64 + 0.42 * cos(j * 2 + k * 0.65) + 0.32 * sin(3 * j))
        reef.ell([x, -0.18 - k * 0.43, z], [0.11, 0.41, 0.065], k % 2 ? 0x4b9772 : 0xa1ad45, 8, 6)
        if (!k) lights.ell([x, -0.11, z], [0.105, 0.105, 0.105], color)
      }
    }
  } else {
    const wreck = tool === 'sub'
    for (let j = 0; j < 4; j++) {
      const z = 1.65 - 1.6 * j
      const path = (a: number): [number, number, number] => [
        1.83 * cos(a),
        2.68 * sin(a) - 0.55,
        z + 0.18 * cos(3 * a) + 0.18 * sin(j),
      ]
      reef.tube(
        (u) => path((1.64 * u - 0.32) * pi),
        (u) => (wreck ? 0.12 : 0.36 + 0.12 * sin(u * 26 + j)),
        wreck ? 0x8a4b38 : 0x203d62,
        34,
        9,
      )
      for (let k = 0; k < 23; k++) {
        const a = (1.64 * (k / 22) - 0.32) * pi
        const [x, y, d] = path(a)
        const r = 0.046 + 0.042 * (1 + sin(k * 34 + j))
        lights.ell([x * 0.85, y * 0.82, d + 0.15], [r, 1.45 * r, r], k % 4 ? color : 0xfff6cb, 7, 5)
      }
    }
  }
  model(frame, reef)
  model(frame, lights, true)
  const dust = drift(frame, 56, 0.026, color)
  const target: Target = { id, body, point: body.position, r: 0.72 }
  function tick(t: number) {
    body.position.copy(point)
    body.position.y += 0.13 * sin(t)
    body.position.x += 0.22 * sin(t * 0.67)
    if (move) {
      move(t, t % 12, true)
      body.scale.setScalar(0.72)
    } else {
      body.scale.setScalar(id === 'jelly' ? 1.35 : 0.89)
      body.rotation.set(0.1 * sin(t), id === 'jelly' ? t * 0.28 : -1.17 + 0.31 * sin(t), 0.15 * cos(t * 0.8))
      animateAnimal(body, t)
    }
    dust((i) => [
      1.37 * sin(i * 8 + t * 0.13),
      1.8 * sin(t * 0.41 + i * 3.4),
      1.7 * cos(i * 3 + t * 0.2),
      0.91 + 0.29 * sin(t + i),
    ])
  }
  return { frame, body, tick, target }
}
export class Havens {
  root = new T.Group()
  private built = new Map<Tool, ReturnType<typeof nursery>>()
  visitors: Target[] = []
  update(eye: T.Vector3, t: number, revealed: string[], active?: Tool) {
    for (const key of Object.keys(havens) as Tool[]) {
      const d = eye.distanceTo(havens[key].point)
      let h = this.built.get(key)
      if (!h && d < 18) {
        h = nursery(key)
        this.root.add(h.frame, h.body)
        this.built.set(key, h)
        this.visitors.push(h.target)
      }
      if (!h) continue
      h.frame.visible = d < 20
      h.body.visible = h.frame.visible && (active === key || revealed.includes(key))
      if (h.frame.visible) h.tick(t)
    }
  }
}
