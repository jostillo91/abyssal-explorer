import * as T from 'three'
import { Skin } from './animals.ts'
import { dress, tau, cos, sin } from './ocean.ts'
type Point = [number, number, number]
export function model(parent: T.Group, s: Skin, glow = false) {
  const g = new T.Group()
  s.attach(g)
  dress(g, true, glow)
  parent.add(g)
  return g
}
// Small moving flecks in one draw call, with the same shading on the CPU renderer.
export function drift(parent: T.Group, count: number, r: number, color: number) {
  const s = new Skin()
  for (let i = 0; i < count; i++) s.ell([0, 0, 0], [r, r, r], i % 4 ? color : 0xfff7bc, 5, 4)
  const g = model(parent, s, true),
    m = g.children[0] as T.Mesh
  m.frustumCulled = false
  m.geometry.boundingSphere!.radius = 6
  const p = m.geometry.attributes.position,
    rest = m.userData.rest
  return (place: (i: number) => [number, number, number, number]) => {
    const size = rest.length / count
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = place(i)
      for (let j = i * size; j < (i + 1) * size; j += 3) {
        p.array[j] = x + rest[j] * k
        p.array[j + 1] = y + rest[j + 1] * k
        p.array[j + 2] = z + rest[j + 2] * k
      }
    }
    p.needsUpdate = true
  }
}
export function ring(parent: T.Group, color: number) {
  const skin = new Skin()
  skin.tube((u) => [cos(u * tau), sin(u * tau), 0], 0.054, color, 56, 5)
  return model(parent, skin, true)
}

export function tentacles(g: T.Group) {
  const parts: T.Group[] = []
  for (let j = 0; j < 4; j++) {
    const s = new Skin()
    if (j === 0) s.ell([0, -1.14, 0], [1.02, 0.43, 0.63], 0xae316e)
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4 + j * 1.63,
        r = 0.18 + 0.74 * Math.sqrt(i / 16)
      const tentacle = (u: number): Point => [
        r * cos(angle) * (0.74 + 0.46 * u) + 0.08 * sin(u * 7 + angle),
        -1.02 + u * (1.12 + 0.16 * sin(i * 7 + j) + 0.12 * r),
        r * sin(angle) * (0.39 + 0.2 * u),
      ]
      s.tube(
        tentacle,
        (u) => 0.077 - 0.033 * u,
        (u) => new T.Color(0xba327e).lerp(new T.Color(0xffba97), u * u),
        14,
        7,
      )
      s.ell(tentacle(1), [0.068, 0.089, 0.068], i % 2 ? 0xffec98 : 0xffac7a, 8, 7)
    }
    parts.push(model(g, s))
  }
  return (t: number) => {
    parts.forEach((p, i) => {
      p.rotation.z = 0.095 * sin(t * 1.6 + i)
      p.position.x = 0.07 * cos(t * 2.3 + i)
    })
  }
}
export function tinyShrimp(g: T.Group) {
  // Enlarged shrimp for a short, tap-triggered suction feeding demonstration.
  const shrimp = new Skin()
  for (let j = 0; j < 6; j++)
    shrimp.ell(
      [0.024 * j, 0.031 * Math.sin(0.75 * j), 0],
      [0.032, 0.036 - 0.003 * j, 0.024],
      j % 2 ? 0xffa394 : 0xffedbb,
      8,
      6,
    )
  for (const sign of [-1, 1]) {
    shrimp.ell([-0.015, 0.018, sign * 0.021], [0.013, 0.013, 0.013], 0x142457, 7, 5)
    shrimp.tube((u) => [-0.13 * u, 0.09 * u - 0.05 * u * u, sign * 0.046 * u], 0.005, 0xffefa0, 8, 4)
    shrimp.ell([0.14, -0.027, sign * 0.014], [0.029, 0.015, 0.016], 0xff776c, 7, 5)
  }
  return model(g, shrimp, true)
}
