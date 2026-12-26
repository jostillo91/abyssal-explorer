// Shared full-3D encounters for the field guide, reef and porthole.
import * as T from 'three'
import { Skin } from './animals.ts'
import { model, drift } from './biologyArt.ts'
import { V, pi, tau, sin, cos, smooth } from './ocean.ts'
import { floor } from './world.ts'
import { note } from './audio.ts'

export const newcomers = ['octopus', 'otter', 'whale'] as const
type Species = (typeof newcomers)[number]
export function isNewcomer(id: string): id is Species {
  return newcomers.some((k) => k === id)
}
type Pt = [number, number, number]
type Motion = (t: number, age: number, quiet: boolean) => boolean
const sides = [-1, 1]
const ink = 0x18122a
const stone = (x: number, y: number, z: number) =>
  new T.Color(0x344767).lerp(
    new T.Color(0xb4c69d),
    0.47 + 0.29 * sin(16 * x + sin(20 * z) + 7 * y) + 0.2 * cos(20 * y - 18 * z),
  )

function octopus(g: T.Group): Motion {
  const reef = new Skin()
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = i ? 0.33 + (0.47 * (i % 3)) / 2 : 0
    reef.grid(
      13,
      22,
      (u, v) => {
        const b = v * tau,
          h = sin(pi * u) * (1 + 0.059 * cos(5 * b + u * 8) + 0.06 * sin(b * 7))
        const x = r * cos(a) + (i ? 0.43 : 1.07) * h * cos(b),
          y = -0.83 - 0.062 * (i % 3) + 0.48 * cos(pi * u) + 0.035 * h * sin(4 * b),
          z = r * sin(a) + h * (i ? 0.42 : 0.86) * sin(b)
        return [x, y, z, stone(x, y, z)]
      },
      true,
      true,
    )
  }
  // A tapering ledge continues down into the sand behind the foreground rocks.
  reef.grid(
    17,
    38,
    (u, v) => {
      const a = tau * v,
        h = 0.83 + u * 0.78 + 0.08 * sin(a * 7 + u * 4) + 0.04 * cos(a * 11 - u * 8)
      const x = h * cos(a),
        y = -0.65 - 4.6 * u + 0.07 * sin(a * 3),
        z = 0.83 * h * sin(a) - 0.09
      return [x, y, z, stone(x, y, z)]
    },
    true,
    true,
  )
  model(g, reef)
  const body = new T.Group()
  g.add(body)
  const s = new Skin()
  s.ell(
    [0, 0.32, -0.11],
    [0.47, 0.54, 0.42],
    (u, a) =>
      new T.Color(0xce345b).lerp(new T.Color(0xff9453), 0.48 + 0.38 * cos(a) + 0.09 * sin(u * 34 + a * 3)),
    26,
    22,
  )
  s.ell([0, -0.09, 0.04], [0.45, 0.26, 0.4], 0xe84842, 18, 14)
  for (let i = 0; i < 42; i++) {
    const u = 0.1 + i * 0.019,
      a = i * 2.4,
      q = sin(u * pi),
      r = 0.015 + (0.018 * (i % 4)) / 3
    s.ell(
      [0.466 * cos(u * pi), 0.32 + 0.538 * cos(a) * q, -0.11 + 0.418 * sin(a) * q],
      [r, r, r],
      i % 3 ? 0xffb375 : 0xffdb99,
      5,
      5,
    )
  }
  const eyes = new Skin()
  for (const d of sides) {
    const x = d * 0.254
    s.ell([x, 0.15, 0.245], [0.208, 0.215, 0.166], 0xf96343, 14, 14)
    eyes.ell([x, 0.165, 0.34], [0.163, 0.165, 0.12], 0x631540, 16, 14)
    eyes.ell([x, 0.169, 0.365], [0.15, 0.15, 0.123], 0xffbc3e, 16, 14)
    eyes.ell([x, 0.17, 0.409], [0.135, 0.079, 0.092], ink, 16, 14)
    eyes.ell([x - 0.043, 0.21, 0.489], [0.031, 0.031, 0.018], 0xffffff, 8, 7)
  }
  const mantle = model(body, s)
  model(body, eyes)
  const arms = Array.from({ length: 8 }, (_, i) => {
    const arm = new Skin(),
      a = ((i + 0.5) * tau) / 8
    const path = (u: number): Pt => {
      const curl = smooth(0.53, 1, u) * 3.96
      const x = 0.18 + 0.74 * Math.min(u, 0.69) + 0.19 * sin(curl) + 0.16 * u,
        y = -0.12 - 0.196 * sin(u * pi * 0.86) + 0.173 * (1 - cos(curl))
      return [x * cos(a) - 0.1 * sin(u * 6) * sin(a), y, x * sin(a) + 0.1 * sin(u * 6) * cos(a)]
    }
    const width = (u: number) => 0.17 * (1 - u) ** 1.15 + 0.015
    arm.tube(path, width, (u, a) => (cos(a) < -0.58 ? 0xffab86 : 0xf46045), 36, 10)
    for (let j = 0; j < 11; j++) {
      let u = 0.31 + 0.057 * j,
        r = width(u),
        [x, y, z] = path(u)
      arm.ell([x, y - 0.51 * r, z + 0.8 * r], [0.43 * r, 0.45 * r, 0.33 * r], 0xffebbf, 6, 5)
    }
    return model(body, arm)
  })
  // Cache both palettes. Only the skin changes, leaving the eyes visible.
  const palettes = [mantle, ...arms].map((group) => {
    const m = group.children[0] as T.Mesh,
      attr = m.geometry.attributes.color,
      original = attr.array.slice(),
      target = original.slice(),
      p = m.userData.rest
    for (let j = 0; j < p.length; j += 3) stone(p[j], p[j + 1], p[j + 2]).toArray(target, j)
    return { attr, original, target }
  })
  let last = -1
  return (t, age) => {
    const q = Math.min(t + 6, age) % 10
    const hide = smooth(0.05, 1.13, q) * (1 - smooth(3.2, 4.7, q))
    if (hide !== last)
      for (const { attr, original, target } of palettes) {
        for (let j = 0; j < original.length; j++)
          attr.array[j] = original[j] + (target[j] - original[j]) * hide
        attr.needsUpdate = true
      }
    last = hide
    body.scale.y = 1 + 0.028 * sin(2.7 * t) - 0.27 * hide
    body.position.y = -0.13 * hide
    arms.forEach((arm, i) => {
      arm.rotation.y = 0.078 * sin(i + t * 1.7)
      arm.rotation.z = 0.082 * sin(i + t * 2.4) * (1 - hide)
    })
    return hide > 0.6
  }
}

function otter(g: T.Group): Motion {
  const raft = new T.Group()
  g.add(raft)
  const fur = 0x773e2a,
    coffee = 0x482431,
    sand = 0xffd097
  const s = new Skin()
  s.ell([-0.1, -0.18, 0], [0.845, 0.335, 0.365], (u, a) => (cos(a) > 0.56 ? 0xb96e43 : fur), 22, 20)
  s.tube(
    (u) => [-0.65 - 0.65 * u, -0.25 - 0.078 * sin(pi * u), -0.13 * u],
    (u) => 0.147 * (1 - u) + 0.011,
    coffee,
    15,
    8,
  )
  for (const d of sides) {
    for (let i = 0; i < 4; i++)
      s.ell(
        [-0.966 + 0.018 * i, 0.002 - 0.038 * i, d * (0.13 + 0.063 * i)],
        [0.235, 0.084, 0.064],
        coffee,
        10,
        7,
      )
    s.ell([0.645, 0.368, d * 0.306], [0.1, 0.12, 0.104], fur)
    s.ell([0.65, 0.37, d * 0.371], [0.066, 0.079, 0.056], coffee)
  }
  s.ell(
    [0.677, 0.105, 0],
    [0.398, 0.415, 0.404],
    (u, a) => (u < 0.26 || cos(a) < -0.4 ? 0xa25b37 : 0xe99e60),
    26,
    22,
  )
  for (const d of sides) {
    const z = 0.246 * d
    s.ell([0.902, 0.226, z], [0.093, 0.101, 0.087], ink, 14, 12)
    s.ell([0.96, 0.27, z + 0.044 * d], [0.024, 0.024, 0.024], 0xffffff)
    s.ell([1.006, 0.096, d * 0.101], [0.147, 0.128, 0.15], sand, 15, 12)
    for (let i = 0; i < 3; i++)
      s.tube(
        (u) => [
          1.096 + 0.095 * u,
          0.078 + i * 0.035 + (0.085 * i - 0.09) * u - 0.04 * u * u,
          d * (0.14 + 0.32 * u),
        ],
        (u) => 0.009 - 0.006 * u,
        0xfff1c8,
        7,
        4,
      )
  }
  s.ell([1.113, 0.179, 0], [0.069, 0.062, 0.098], ink, 12, 10)
  // Turn the face toward the camera while keeping the chin on the chest.
  for (let i = 0; i < s.pos.length; i += 3)
    if (s.pos[i] > 0.26 && s.pos[i + 1] > -0.092) {
      let x = s.pos[i] - 0.67,
        z = s.pos[i + 2],
        a = 0.92 * smooth(-0.092, 0.085, s.pos[i + 1])
      s.pos[i] = 0.67 + x * cos(a) - z * sin(a)
      s.pos[i + 2] = x * sin(a) + z * cos(a)
    }
  s.ell([-0.184, 0.158, 0.033], [0.282, 0.142, 0.209], (u, a) => stone(u, 0.3, a), 16, 12)
  model(raft, s)
  const paws = new Skin()
  for (const d of sides) {
    paws.tube(
      (u) => [0.335 - 0.46 * u, -0.014 + 0.411 * u + 0.08 * sin(pi * u), d * (0.3 - 0.13 * u)],
      (u) => 0.123 - 0.04 * u,
      fur,
      14,
      9,
    )
    for (let j = 0; j < 3; j++)
      paws.ell([-0.152, 0.356 + j * 0.034, d * (0.185 + 0.012 * j)], [0.118, 0.043, 0.058], coffee, 9, 6)
  }
  const hands = model(raft, paws)
  const valves = sides.map((d) => {
    const shell = new Skin()
    shell.grid(14, 22, (u, v) => {
      const a = (v - 0.5) * 2.4,
        r = u * (1 + 0.032 * cos(v * 31))
      return [
        -0.42 * r * cos(a),
        d * (0.123 * sin(pi * u) + 0.015 * u) * (1 + 0.18 * cos(10 * pi * v)),
        0.253 * r * sin(a),
        u > 0.94 ? 0xfff0d8 : (v * 10) % 1 < 0.38 ? 0xf64d68 : 0xffcf87,
      ]
    })
    const half = model(hands, shell)
    half.position.set(-0.006, 0.427, 0.045)
    return half
  })
  let previous = 0
  return (t, age, quiet) => {
    const q = Math.min(t + 6.5, age) % 9
    const lift = smooth(0, 0.49, q) * (1 - smooth(0.49, 0.7, q))
    const open = smooth(0.7, 1.16, q) * (1 - smooth(2.85, 3.55, q))
    hands.rotation.z = -0.58 * lift + 0.13 - 0.32 * open
    hands.position.y = 0.135 * lift + 0.101 * open
    hands.position.x = -0.22 * lift
    valves[0].rotation.z = 0.35 * open
    valves[1].rotation.z = -1.31 * open
    if (!quiet && previous < 0.7 && q >= 0.7 && q < 1) {
      note(460, 105, 0.095, 0.24)
      note(920, 480, 0.14, 0.09, 0.045)
    }
    previous = q
    raft.rotation.set(0.19 + 0.064 * sin(t * 2), -0.13, 0.06 + 0.054 * sin(1.92 * t) - 0.048 * lift)
    raft.position.y = 0.06 * sin(1.7 * t)
    return open > 0.4
  }
}

function whale(g: T.Group): Motion {
  const s = new Skin(),
    blue = 0x234678,
    white = 0xe0f6ff
  // Vary the girth and chin grooves along the length of the body.
  const radius = (u: number) => 0.058 + 0.304 * Math.sin(pi * u * 0.76) ** 1.42
  const section = (u: number) => radius(u) * Math.sqrt(1 - smooth(0.823, 1, u))
  s.grid(
    54,
    52,
    (u, v) => {
      const a = v * tau,
        h = cos(a),
        r = section(u),
        groove = u > 0.49 && h < -0.42 ? 0.006 * sin(52 * a) : 0
      const c =
        h < -0.33 + 0.086 * sin(7 * u)
          ? groove < -0.002
            ? 0x94c1da
            : white
          : new T.Color(blue).lerp(new T.Color(0x5484a6), 0.47 + 0.34 * h + 0.09 * sin(32 * u + 6 * a))
      return [-1.05 + 2.32 * u, 0.062 * sin(u * pi) + (r + groove) * h, 1.09 * r * sin(a), c]
    },
    true,
    true,
  )
  s.tube(
    (u) => [-0.35 + 0.26 * u, 0.19 + 0.136 * sin(u * pi) - 0.014 * u, 0],
    (u) => 0.079 * u,
    blue,
  )
  for (const d of sides) {
    s.ell([0.566, 0.076, d * 0.379], [0.064, 0.058, 0.042], 0x132042)
    s.ell([0.58, 0.083, d * 0.411], [0.022, 0.022, 0.011], 0xf5ffff)
    s.tube(
      (u) => {
        let v = 0.72 + 0.277 * u
        return [
          -1.05 + 2.32 * v,
          0.062 * sin(v * pi) - section(v) * (0.21 - 0.18 * u),
          d * 1.076 * section(v),
        ]
      },
      0.012,
      0x192c4e,
      23,
      5,
    )
    for (let i = 0; i < 11; i++) {
      const a = 0.33 + (0.79 * (i % 3)) / 2,
        u = 0.755 + i * 0.021,
        r = section(u)
      s.ell(
        [-1.05 + 2.32 * u, 0.062 * sin(u * pi) + r * cos(a), d * 1.09 * r * sin(a)],
        [0.026, 0.023, 0.024],
        0x6595b1,
        6,
        5,
      )
    }
    // Swept, notched flukes and scalloped pectorals.
    s.grid(
      25,
      14,
      (u, v) => {
        const f = Math.sqrt(Math.max(0, 1 - u * u)),
          x = -0.965 - 0.29 * u - 0.31 * f * (0.5 + 0.5 * cos(v * tau)) + 0.108 * Math.exp(-u * 23)
        return [x, 0.04 * sin(pi * u) + 0.039 * f * sin(tau * v), d * 0.62 * u, v > 0.86 ? 0x88afca : blue]
      },
      d > 0,
      true,
    )
    s.grid(
      25,
      12,
      (u, v) => {
        const f = Math.sqrt(1 - u * u),
          x = 0.36 - 0.648 * u + (0.118 + 0.016 * sin(u * 37)) * cos(v * tau) * f
        return [
          x,
          -0.056 - 0.42 * sin(u * 2.45) + 0.044 * f * sin(v * tau),
          d * (0.26 + 0.735 * u),
          u < 0.19 ? blue : white,
        ]
      },
      d < 0,
      true,
    )
  }
  const a = model(g, s),
    m = a.children[0] as T.Mesh,
    p = m.geometry.attributes.position,
    rest = m.userData.rest
  a.scale.setScalar(0.91)
  // Only animate the tail. Precompute the falloff for each moving vertex.
  const tail: { j: number; x: number; v: number }[] = []
  for (let j = 0; j < rest.length; j += 3) {
    const x = rest[j]
    if (x < -0.31) tail.push({ j, x, v: smooth(0.31, 1.35, -x) })
  }
  const foam = drift(a, 15, 0.015, 0xb9faff)
  let phase = 0,
    prev = 0
  return (t, age) => {
    const q = Math.min(t + 6, age) % 9
    const kick = smooth(0, 0.35, q) * (1 - smooth(2.65, 3.8, q))
    phase += Math.max(0, t - prev) * (1.68 + 2.24 * kick)
    prev = t
    if (!t) phase = 0
    for (const { j, x, v } of tail) {
      const sway = sin(phase + x * 1.65)
      p.array[j + 1] = rest[j + 1] + v * (0.22 + 0.24 * kick) * sway
      p.array[j] = x + v * (0.04 + 0.04 * kick) * sway ** 2
    }
    p.needsUpdate = true
    a.rotation.set(0.51 + 0.08 * sin(t), -0.36, 0.079 * sin(phase))
    a.position.y = 0.057 * sin(phase + 0.5)
    foam((i) => {
      const f = (0.37 * i + t * 0.92) % 1
      return [
        -1.16 - 0.29 * f,
        0.47 * sin(phase - 2 - f * 3) + 0.25 * f,
        0.48 * sin(i * 2.4),
        kick * 1.4 * sin(pi * f),
      ]
    })
    return kick > 0.35
  }
}

export function coastal(id: Species, g: T.Group) {
  return { octopus, otter, whale }[id](g)
}

// Keep the approaches clear of the kelp, reef walls and other guided swims.
export class Coast {
  root = new T.Group()
  active: Partial<Record<Species, T.Vector3>> = {}
  spots = newcomers.map((id) => {
    const [x, y, z, scale, depth, offset] = {
      octopus: [0, floor(0, 14) + 0.72, 14, 0.83, 3.25, 1.14],
      otter: [-15, -0.61, 17, 0.79, 3.28, -0.75],
      whale: [6, -2.8, 17, 2.16, 8.15, -0.6],
    }[id]
    const body = new T.Group(),
      play = coastal(id, body)
    this.root.add(body)
    body.position.set(x, y, z)
    body.scale.setScalar(scale)
    return {
      id,
      body,
      play,
      point: body.position,
      r: scale * 1.1,
      view: new V(x, y + offset, z + depth),
      start: -100,
      home: body.position.clone(),
    }
  })
  trigger(id: Species, t: number) {
    const spot = this.spots.find((a) => a.id === id)!
    if (t - spot.start > 0.85) spot.start = t
  }
  reset() {
    for (const a of this.spots) a.start = -100
  }
  update(eye: T.Vector3, t: number, quiet: boolean) {
    for (const a of this.spots) {
      const { id, body, home } = a
      const distance = home.distanceTo(eye)
      body.visible = distance < (id === 'whale' ? 34 : 20)
      this.active[id] = undefined
      if (!body.visible) continue
      if (id === 'whale') {
        body.position.x = home.x + 1.38 * sin(t * 0.21)
        body.position.y = home.y + 0.33 * sin(t * 0.36)
        body.rotation.y = 0.26 * sin(t * 0.21)
      }
      if (id === 'otter') body.rotation.x = 0.36
      if (a.play(t, t - a.start, quiet || distance > 7)) this.active[id] = a.point
    }
  }
}
