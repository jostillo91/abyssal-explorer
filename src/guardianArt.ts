import { oyster } from './reefArt.ts'
import { smooth } from './ocean.ts'
import * as T from 'three'
import { Skin } from './animals.ts'
import { model } from './biologyArt.ts'
import { sin, cos, pi, tau } from './ocean.ts'

type Point = [number, number, number]
const steel = 0xdaf6ff,
  cream = 0xfff6b7
export const crest = `<svg viewBox="0 0 100 100" aria-hidden="true">
<path fill="#06b593" stroke="#fff9c1" stroke-width="5" d="M50 7Q73 21 90 21C90 60 82 76 50 93C18 76 10 60 10 21Q29 20 50 7Z"/>
<path fill="#0c7b98" d="M50 86Q18 67 17 39Q42 52 61 45T83 38Q81 68 50 86"/>
<path fill="#fff9d2" d="M50 72C13 48 38 25 50 41C64 24 85 50 50 72Z"/>
<path stroke="white" stroke-width="4" fill="none" stroke-linecap="round" d="M23 29L42 21"/></svg>`

export function litter(parent: T.Group, i: number) {
  const s = new Skin()
  const can = i === 1
  const body = can ? 0xfb4449 : i ? 0x0dbf95 : 0x41baf6
  const stripe = i === 0 ? 0xffcc34 : i === 1 ? cream : 0xff7a39
  const profile = can
    ? [0, 0.15, 0.156, 0.17, 0.17, 0.17, 0.17, 0.17, 0.17, 0.155, 0.151, 0]
    : [0, 0.13, 0.148, 0.141, 0.148, 0.141, 0.15, 0.15, 0.15, 0.147, 0.12, 0.063, 0.061, 0.062, 0]
  const bottom = can ? -0.265 : -0.35,
    height = can ? 0.53 : 0.67
  s.grid(
    profile.length - 1,
    22,
    (u, v) => {
      const r = profile[Math.round(u * (profile.length - 1))],
        a = v * tau
      const band = u + 0.08 * sin(a)
      const c = can && (u < 0.15 || u > 0.84) ? steel : band > 0.35 && band < 0.66 ? stripe : body
      return [
        cos(a) * r,
        bottom + u * height,
        sin(a) * r,
        new T.Color(c).multiplyScalar(0.82 + 0.39 * cos(a * 2.0) ** 8),
      ]
    },
    false,
    true,
  )
  for (const y of can ? [-0.229, 0.227] : [-0.16, 0.073])
    s.tube((u) => [0.151 * cos(tau * u), y, 0.151 * sin(tau * u)], 0.009, steel, 24, 5)
  if (can) {
    s.tube((u) => [0.036 * cos(tau * u), 0.258, 0.076 * sin(tau * u)], 0.013, steel, 14, 5)
    s.ell([0, 0.253, 0.083], [0.056, 0.012, 0.045], 0x19334b)
  } else {
    s.tube((u) => [0, 0.272 + 0.09 * u, 0], 0.077, stripe, 4, 18)
    s.ell([0, 0.362, 0], [0.077, 0.011, 0.077], stripe)
  }
  return model(parent, s)
}

// Three individual panels hang from bright cork floats. Removing a float reels
// in its full section of net, leaving no loose line in the water.
export function panel(parent: T.Group) {
  const s = new Skin()
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k <= 6; k++) {
      s.tube(
        (u) => {
          const x = (j ? 1 - u : u) + k
          const w = x % 2 < 1 ? x % 2 : 2 - (x % 2)
          return [(w - 0.5) * 0.76, -(k + u) * 0.235, 0.047 * sin((k + u) * 0.74) + 0.026 * cos(w * pi)]
        },
        0.011,
        0x608197,
        7,
        4,
      )
    }
  }
  for (let i = 1; i < 5; i++) {
    s.tube(
      (u) => [
        (i / 5 - 0.5) * 0.76 + 0.049 * sin(tau * u * 3),
        -1.64 * u,
        0.047 * sin(5.2 * u) + 0.026 * cos((i * pi) / 5),
      ],
      0.01,
      0x87adc2,
      19,
      4,
    )
  }
  for (const side of [-1, 1]) {
    s.tube((u) => [side * 0.38, -u * 1.64, 0.047 * sin(5.2 * u) - side * 0.026], 0.018, 0xe6ca87, 10, 5)
  }
  for (const y of [0, -1.64]) s.tube((u) => [(u - 0.5) * 0.76, y, -0.02], 0.023, 0xebc676, 8, 6)
  s.ell(
    [0, 0, 0],
    [0.18, 0.168, 0.18],
    (u, a) => (Math.abs(sin(a) * sin(pi * u)) < 0.25 ? cream : 0xff6532),
    20,
    18,
  )
  s.tube((u) => [0.118 * cos(u * pi), 0.14 + 0.108 * sin(u * pi), 0], 0.022, 0xffd454, 14, 6)
  return model(parent, s)
}

export function shelf(parent: T.Group) {
  const s = new Skin()
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.57
    s.ell(
      [x, -1.86, 0.21 * cos(i * 4)],
      [0.77, 0.55 + 0.08 * sin(i * 3), 0.91],
      (u, v) =>
        new T.Color(0x34315b).lerp(
          new T.Color(0xc77369),
          0.44 + 0.22 * cos(v) + 0.13 * sin(u * 71 + v * 9) + 0.1 * sin(u * 37),
        ),
      16,
      18,
    )
  }
  // Encrusting plates and small sponge chimneys along the shoulders of the ledge.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (1.18 + i * 0.073),
        z = 0.5 * cos(i * 2.4)
      s.ell(
        [x, -1.37 + 0.053 * i, z],
        [0.28 + 0.1 * sin(i), 0.078, 0.34],
        (u) => (u > 0.88 ? 0xffb06f : i % 2 ? 0xc55778 : 0xe46d45),
        10,
        6,
      )
    }
    for (let j = 0; j < 7; j++) {
      const x = side * (1.56 + 0.28 * sin(j * 2.4)),
        z = 0.44 * cos(j * 2.4)
      const h = 0.68 + 0.6 * cos(j * 4) ** 2
      const p = (u: number): Point => [x + 0.14 * u * side, -1.42 + h * u, z + 0.08 * u * sin(j * 4)]
      s.tube(
        p,
        (u) => 0.071 + 0.04 * u,
        (u) => new T.Color(0x572960).lerp(new T.Color(0xe997df), u * u),
        7,
        8,
      )
      s.ell(p(1), [0.091, 0.01, 0.091], 0x5c2c72, 8, 4)
    }
  }
  return model(parent, s)
}

export function planting(parent: T.Group, i: number) {
  const s = new Skin(),
    tip = [0xffb98c, 0xfff9a1, 0xc8fff9][i],
    base = [0xe93459, 0xff8923, 0x0fc1c7][i]
  function grow(p: Point, angle: number, length: number, r: number, level: number) {
    const bend = 0.13 * sin(angle * 6 + level * 2)
    const path = (u: number): Point => [
      p[0] + cos(angle) * length * u * (0.52 + 0.34 * cos(pi * u * 0.5)),
      p[1] + length * u * (0.87 + 0.08 * cos(angle * 3)),
      p[2] + sin(angle) * length * u * 0.7 + bend * u * u,
    ]
    s.tube(
      path,
      (u) => r * (1 - 0.4 * u),
      (u) => new T.Color(base).lerp(new T.Color(tip), level ? 0.18 * u : u * u),
      7,
      6,
    )
    s.ell(path(1), [0.74 * r, 0.94 * r, 0.74 * r], level ? base : tip, 7, 5)
    if (level)
      for (const d of [-1, 1])
        grow(path(d < 0 ? 0.63 : 0.95), angle + 1.09 * d, length * 0.68, r * 0.7, level - 1)
  }
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4
    grow([0.12 * cos(a), 0, 0.12 * sin(a)], a, (i === 1 ? 0.72 : 0.54) * (0.86 + 0.15 * sin(k * 2)), 0.073, 2)
  }
  s.ell([0, 0.048, 0], [0.24, 0.086, 0.23], base)
  return model(parent, s)
}

// A hinged shell catches light, then throws it up into the new coral.
// Both the reflected shaft and the shell fold away once the branches fill in.
export function sunShell(parent: T.Group) {
  const shell = oyster()
  const root = new T.Group()
  parent.add(root)
  root.add(shell.g)
  shell.g.rotation.y = pi
  shell.g.scale.setScalar(0.36)
  const material = new T.MeshBasicMaterial({
    color: 0xffec92,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.135, 0.018, 1, 14, 1, true).translate(0, 0.5, 0),
    material,
  )
  const reflection = new T.Mesh(
    new T.CylinderGeometry(0.23, 0.032, 1, 14, 1, true).translate(0, 0.5, 0),
    material,
  )
  root.add(shaft, reflection)
  return (p: T.Vector3, freed: boolean, grown: number, t: number) => {
    root.visible = freed && grown < 1
    if (!root.visible) return
    root.position.copy(p)
    root.position.y += 0.15
    root.position.z -= 0.23
    const align = smooth(0, 0.22, grown)
    root.scale.setScalar(1 - smooth(0.54, 1, grown))
    shell.lid.rotation.x = -0.38 - 0.08 * sin(t * 2) - align * 0.98
    shell.pearl.scale.setScalar(0.83 + 0.18 * cos(t * 3) + 0.75 * align)
    shaft.rotation.z = 0.29 + 0.04 * sin(t)
    shaft.scale.y = 2.65
    reflection.rotation.x = 1.33 - align * 0.94
    reflection.scale.y = 0.18 + 1.23 * align
    material.opacity = 0.1 + 0.23 * align
  }
}
