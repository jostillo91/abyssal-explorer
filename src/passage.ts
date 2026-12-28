// The ray leads the swimmer through a chain of luminous reef arches. The geometry
// moves in camera space so a detour never changes the swimmer's open-water pose.
import * as T from 'three'
import { animal, animateAnimal, Skin } from './animals.ts'
import { model, drift } from './biologyArt.ts'
import { dress, pi, cos, sin, smooth } from './ocean.ts'

export class Passage {
  root = new T.Group()
  private tunnel = new T.Group()
  private ray = animal('manta')
  private dust = drift(this.root, 90, 0.019, 0xffda66)
  private jellies = Array.from({ length: 5 }, () => animal('jelly'))
  private aim = new T.Vector2()
  private offset = new T.Vector2()
  private until = 0
  constructor() {
    const stone = new Skin(),
      polyps = new Skin()
    for (let j = 0; j < 8; j++) {
      const z = -1.4 - j * 1.35
      const arch = (a: number): [number, number, number] => {
        const r = 1.68 + 0.14 * cos(5 * a + j) + 0.12 * sin(a * 9 + j)
        return [r * cos(a) + 0.13 * sin(j), 1.25 * r * sin(a), z + 0.26 * cos(4 * a + j)]
      }
      stone.tube(
        (u) => arch(2 * pi * u),
        (u) => 0.53 + 0.095 * sin(47 * u + j) + 0.063 * cos(89 * u),
        (u, v) =>
          new T.Color(0x101838).lerp(
            new T.Color(0x35729a),
            0.36 + 0.22 * sin(17 * u + v) + 0.13 * cos(48 * u + j),
          ),
        64,
        13,
      )
      for (let i = 0; i < 28; i++) {
        const a = ((i + j * 0.37) * pi) / 14,
          [x, y, d] = arch(a)
        const tint = [0x74ffed, 0xff95be, 0x90beff, 0xd0a3ff][(j + Math.floor(i / 5)) % 4]
        for (let k = -1; k <= 1; k++) {
          const len = 0.55 + 0.17 * cos(i * 3 + k + j) ** 2
          const tip: [number, number, number] = [
            x - len * cos(a) + k * 0.063 * sin(a),
            y - len * sin(a) - k * 0.063 * cos(a),
            d + 0.27 + 0.12 * k,
          ]
          stone.tube(
            (u) => [x + (tip[0] - x) * u, y + (tip[1] - y) * u, d + (tip[2] - d) * u],
            (u) => 0.069 - 0.051 * u,
            0x3489a1,
            4,
            5,
          )
          polyps.ell(tip, [0.038, 0.044, 0.038], k ? tint : 0xffffcb, 5, 5)
        }
      }
    }
    model(this.tunnel, stone)
    model(this.tunnel, polyps, true)
    dress(this.ray, true)
    this.root.add(this.tunnel, this.ray, ...this.jellies)
    for (const g of this.jellies) dress(g, true, true)
  }
  reset() {
    this.aim.set(0, 0)
    this.offset.set(0, 0)
    this.until = 0
  }
  steer(x: number, y: number, time: number) {
    this.aim.set(x, y).clampLength(0, 1)
    this.until = time + 2.2
  }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, elapsed: number, gentle: boolean) {
    const go = elapsed >= 0
    const s = go ? elapsed : 0
    const distance = 3 / this.root.parent!.scale.x
    const run = smooth(0, 9, s)
    const turn = smooth(0, 1.6, s)
    if (t >= this.until) this.aim.set(0.23 * sin(s * 1.6) * turn, 0.16 * cos(s * 2) * turn)
    this.offset.lerp(this.aim, 1 - Math.exp(-dt * 2.7))
    const x = gentle ? 0 : 0.37 * this.offset.x,
      y = gentle ? 0 : 0.48 * this.offset.y
    this.tunnel.position.set(-0.4 * x, -0.4 * y, (gentle ? 1.1 : 9.1 + distance) * run)
    this.ray.rotation.set(
      0.35 - 0.62 * turn,
      -pi / 2 + pi * turn + x * 0.47,
      -0.25 * x + 0.08 * sin(t),
      'YXZ',
    )
    // Keep the invitation still for small fingers. Wings can move independently.
    this.ray.position.set(x, y + (0.05 * sin(t * 1.8) + 0.15) * turn, 0)
    this.ray.scale.setScalar(0.246 - 0.069 * turn)
    animateAnimal(this.ray, t)
    this.dust((i) => {
      const q = (i * 0.618 + t * 0.26) % 1
      const r = (1 - q) * (0.75 + 0.47 * sin(i * 11))
      return [
        x + r * cos(i * 5 + t),
        y + r * sin(i * 5 + t),
        0.32 - 0.63 * turn + (1 - q) * (1 - 2 * turn),
        0.86 * sin(pi * q),
      ]
    })
    this.jellies.forEach((g, i) => {
      const emerge = smooth(0.49, 1, run)
      g.visible = emerge > 0
      if (!g.visible) return
      g.position.set(
        (i % 2 ? 1 : -1) * (0.58 + 0.12 * sin(t + i)),
        0.89 * sin(i * 8 + 0.49 * t),
        -0.91 + 0.21 * cos(t + i),
      )
      g.scale.setScalar(emerge * (0.36 + 0.17 * sin(i * 4)))
      g.rotation.z = 0.23 * sin(t + i)
      animateAnimal(g, t + i)
    })
    const unit = Math.min(1, cam.aspect)
    return [{ x: 0.5 + (0.5 * x * unit) / cam.aspect, y: 0.5 - 0.5 * this.ray.position.y * unit, size: 0.52 }]
  }
}
