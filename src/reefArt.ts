import * as T from 'three'
import { Skin, eye, animal } from './animals.ts'
import { sin, cos, tau, pi, clamp, dress } from './ocean.ts'

// The reef friends use the same vertex colours, caustics and absorption as the wild animals.
function model(s: Skin, luminous = false) {
  const g = new T.Group()
  s.attach(g)
  dress(g, true, luminous)
  return g
}
function shade(a: number, b: number, u: number) {
  return new T.Color(a).lerp(new T.Color(b), clamp(u))
}
export function dolphin() {
  const s = new Skin()
  const slate = 0x386896,
    belly = 0xd9f8ff
  // Melon, tapered peduncle and a lighter side blaze.
  s.grid(
    40,
    26,
    (u, v) => {
      const a = v * tau,
        h = Math.pow(sin(pi * u), 0.58) * (0.17 + 0.27 * u)
      const x = -1.14 + u * 1.93,
        r = h * (0.7 + 0.3 * u)
      const line = 0.42 + 0.25 * sin(5 * u)
      const pigment = shade(slate, 0x7fbfe4, 0.7 - 0.68 * cos(a))
      pigment.lerp(new T.Color(belly), clamp(6 * (-cos(a) - line)))
      return [x, h * cos(a) - 0.032 + 0.05 * u, r * sin(a), pigment]
    },
    true,
    true,
  )
  s.ell([0.695, -0.077, 0], [0.32, 0.093, 0.114], (_, a) => (cos(a) < -0.04 ? belly : 0x80bcdf), 16, 16)
  s.ell([0.45, 0.31, 0], [0.038, 0.006, 0.022], 0x214565)
  s.fin(
    (u) => [
      -0.03 - 0.43 * u + 0.09 * sin(pi * u),
      -0.44 - 0.02 * u - 0.028 * sin(pi * u),
      0.227 + 0.36 * u,
      0,
    ],
    [0, 0, 1],
    0.046,
    slate,
  )
  for (const z of [-1, 1]) {
    s.fin(
      (u) => [-0.87 - 0.31 * u, -1.24 + 0.06 * u + 0.067 * sin(pi * u), -0.02 + 0.05 * u * u, z * 0.417 * u],
      [0, 1, 0],
      0.043,
      (_, a) => (sin(a) > 0.1 ? slate : 0x92cde3),
    )
    s.fin(
      (u) => [
        0.34 - 0.5 * u,
        0.012 - 0.172 * u - 0.047 * sin(pi * u),
        -0.105 - 0.24 * u,
        z * (0.179 + 0.364 * u),
      ],
      [0, 1, 0],
      0.041,
      0x4177a3,
    )
    eye(s, 0.543, 0.005, 0.265 * z, 0.061, 0x195182)
    s.tube(
      (u) => [0.62 + u * 0.377, -0.083 - 0.034 * sin(pi * u), z * (0.206 - 0.17 * u - 0.023 * sin(tau * u))],
      (u) => 0.011 * (1 - 0.8 * u),
      0x1e3551,
    )
  }
  return model(s)
}
export function clownfish() {
  const s = new Skin()
  s.grid(
    46,
    16,
    (u, v) => {
      const a = tau * v,
        r = Math.pow(sin(pi * u), 0.74) * (0.67 + 0.55 * u)
      const edge = Math.min(
        Math.abs(u - 0.19),
        Math.abs(u - 0.52 + 0.048 * cos(a * 2)) * 0.73,
        Math.abs(u - 0.77),
      )
      return [
        (u - 0.45) * 0.76,
        0.193 * r * cos(a),
        0.119 * r * sin(a),
        edge < 0.045 ? 0xfff9eb : edge < 0.066 ? 0x352036 : 0xff701d,
      ]
    },
    true,
    true,
  )
  const stripe = (u: number) => (u > 0.91 ? 0xffe1a2 : u > 0.78 ? 0x331833 : 0xff872a)
  for (const z of [-1, 1]) {
    s.fin((u) => [0.194 - 0.36 * u, -0.232 + 0.066 * u, z * (0.087 + 0.14 * u), 0], [0, 0, 1], 0.015, stripe)
    s.fin(
      (u) => [0.11 - 0.17 * u, 0.03 - 0.2 * u, -0.026 - 0.09 * u, z * (0.08 + 0.137 * u)],
      [0, 1, 0],
      0.026,
      stripe,
    )
    eye(s, 0.304, 0.021, z * 0.079, 0.047, 0xf6bd30)
  }
  s.grid(12, 10, (u, v) => [
    -0.302 - 0.193 * u + 0.034 * (2 * v - 1) ** 2,
    (2 * v - 1) * (0.035 + 0.107 * u),
    0,
    stripe(u),
  ])
  return model(s)
}
// Bend from the bind pose. Cetaceans beat the flukes vertically, fish beat side to side.
export function beat(g: T.Group, t: number, vertical: boolean) {
  const m = g.children[0] as T.Mesh
  const rest = m.userData.rest,
    normal = m.userData.bindNormals
  const p = m.geometry.attributes.position,
    n = m.geometry.attributes.normal
  const axis = vertical ? 1 : 2
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i]
    if (x >= 0) continue
    const phase = t * (vertical ? 4.6 : 8) + x * (vertical ? 2 : 4)
    const q = vertical ? 0.16 : 0.52
    const tilt = q * x * (2 * sin(phase) + x * (vertical ? 2 : 4) * cos(phase))
    p.array[i + axis] = rest[i + axis] + q * x * x * sin(phase)
    n.array[i] = normal[i] - tilt * normal[i + axis]
  }
  p.needsUpdate = n.needsUpdate = true
}
function valve(top: boolean) {
  const s = new Skin()
  s.grid(78, 17, (u, v) => {
    const a = (u - 0.5) * 2.85
    const rib = cos(26 * pi * u)
    const r = (0.065 + 0.94 * v) * (0.955 + 0.035 * rib)
    const hue = shade(0x7726a2, 0xff87c7, 0.31 + 0.3 * rib + 0.51 * v)
    if (v > 0.93) hue.lerp(new T.Color(0xffe6a0), 0.86)
    return [
      0.73 * r * sin(a),
      (top ? 1 : -1) * (0.255 * sin(pi * v) + 0.022 * rib * v + 0.045) * cos(0.88 * a),
      r * cos(a),
      hue,
    ]
  })
  return model(s)
}
export function oyster() {
  const g = new T.Group(),
    lid = valve(true),
    base = valve(false)
  const p = new Skin()
  p.ell(
    [0, 0, 0],
    [0.195, 0.195, 0.195],
    (u, a) => shade(0x55baf4, 0xffe8cf, 0.55 + 0.43 * cos(a) + 0.2 * sin(u * 6)),
    18,
    22,
  )
  p.ell([-0.075, 0.114, 0.129], [0.041, 0.039, 0.04], 0xffffff)
  const pearl = model(p, true)
  lid.position.z = base.position.z = -0.5
  g.add(base, lid, pearl)
  return { g, lid, pearl }
}
export function starfish() {
  const s = new Skin()
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    s.grid(
      18,
      14,
      (u, v) => {
        const r = 0.055 + 0.59 * u,
          w = (0.172 - 0.114 * u) * Math.pow(1 - u, 0.32)
        return [
          r * sin(a) + w * cos(v * tau) * cos(a),
          r * cos(a) - w * cos(v * tau) * sin(a),
          0.72 * w * sin(v * tau),
          shade(0xe33637, 0xffac32, u + 0.21 * sin(v * tau)),
        ]
      },
      true,
      true,
    )
    for (let j = 0; j < 6; j++) {
      const r = 0.21 + 0.065 * j,
        k = 0.028 - j * 0.002
      s.ell([r * sin(a), r * cos(a), 0.111 - 0.013 * j], [k, k, k], 0xffef96, 6, 5)
    }
  }
  s.ell([0, 0, 0.02], [0.22, 0.2, 0.142], 0xff8040)
  for (const x of [-0.09, 0.09]) eye(s, x, 0.029, 0.15, 0.049, 0x551133)
  s.tube((u) => [(u - 0.5) * 0.098, -0.045 - 0.025 * sin(u * pi), 0.153], 0.009, 0x602339)
  return model(s)
}
export function egg() {
  const g = new T.Group()
  const halves = [-1, 1].map((side) => {
    const s = new Skin()
    s.grid(
      48,
      13,
      (u, v) => {
        const a = tau * u,
          b = v * pi * 0.5
        const r = 0.373 * cos(b) * (1 - 0.14 * side * sin(b))
        const zig = 0.064 * (1 - v) * (Math.abs(((u * 12) % 1) - 0.5) * 4 - 1)
        const spots = sin(7 * a + side) * cos(11 * b) > 0.64
        return [
          r * sin(a),
          side * 0.5 * sin(b) + zig,
          r * cos(a),
          v < 0.07
            ? 0xffdb7e
            : spots
              ? 0x677be7
              : shade(0x50dfcb, 0xe7ffe3, 0.56 + 0.39 * cos(a * 3 + b * 4)),
        ]
      },
      side < 0,
      true,
    )
    const part = model(s)
    g.add(part)
    return part
  })
  const baby = animal('turtle')
  dress(baby, true)
  g.add(baby)
  return { g, halves, baby }
}
