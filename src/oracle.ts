// Veilback Oracle. The mantle and fins share one animated spine, with
// independent elastic motion in the wing tips, feeding basket and barbels.
import * as T from 'three'
import { clamp, smooth, pi, tau, sin, cos, surface } from './ocean.ts'
import { Batch } from './world.ts'

type Pt = [number, number, number]
type Path = (t: number) => Pt
const { abs, sqrt, pow } = Math
const ink = new T.Color(0x0c0926),
  dusk = new T.Color(0x392466),
  blue = new T.Color(0x2588c3),
  shell = new T.Color(0x97cdee),
  violet = new T.Color(0x9539eb),
  coral = new T.Color(0xff3964),
  amber = new T.Color(0xffbe50),
  mint = new T.Color(0x4bffe4),
  ice = new T.Color(0xdffffc)
const mix = (a: T.Color, b: T.Color, t: number) => a.clone().lerp(b, clamp(t))

class Tissue extends Batch {
  joint = 0
  add(p: Pt, color: T.Color, strength = 1) {
    this.point(...p, color, strength, this.joint)
  }
  bead(p: Pt, r: Pt, color: T.Color, n = 6, m = 4) {
    this.grid(n, m, (u, v) =>
      this.add(
        [
          p[0] + r[0] * cos(tau * u) * sin(pi * v),
          p[1] + r[1] * cos(pi * v),
          p[2] + r[2] * sin(tau * u) * sin(pi * v),
        ],
        color,
        0.78 + 0.22 * cos(pi * v),
      ),
    )
  }
  // Transported cross section for tapered tendrils, eyebrows and fin rays.
  thread(n: number, path: Path, radius: (t: number) => number, color: (t: number) => T.Color, m = 5) {
    const tangent = new T.Vector3(),
      x = new T.Vector3(0, 1, 0),
      y = new T.Vector3(),
      p = new T.Vector3(),
      q = new T.Vector3()
    this.grid(m, n, (v, u, i) => {
      if (!i) {
        p.set(...path(u))
        tangent
          .set(...path(Math.min(1, u + 0.001)))
          .sub(q.set(...path(Math.max(0, u - 0.001))))
          .normalize()
        if (abs(tangent.dot(x)) > 0.999) x.set(0, 0, 1)
        y.crossVectors(tangent, x).normalize()
        x.crossVectors(y, tangent).normalize()
      }
      const r = radius(u)
      q.copy(p)
        .addScaledVector(x, r * cos(tau * v))
        .addScaledVector(y, r * sin(tau * v))
      this.add(q.toArray(), color(u), 0.8 + 0.2 * cos(tau * v))
    })
  }
}
// Cross sections are rounded at the rostrum and laterally compressed at the tail.
function flank(z: number, a: number, side: number, off = 0): Pt {
  const u = clamp((z + 6) / 23)
  const end = sqrt(clamp((17 - z) * 1.6))
  const face = sqrt(1 - clamp((-8 - z) / 4) ** 2)
  const w = (0.26 + 2.47 * pow(1 - u, 1.67) + 0.38 * sin(0.83 * (z + 12)) * smooth(-4, -9, z)) * face * end
  const h = (0.25 + 1.95 * pow(1 - u, 1.32) - 0.56 * smooth(-6, -11, z)) * face * end
  const rib = 0.032 * cos(8 * a) * smooth(13, 1, z)
  return [
    side * (w + off + rib) * sin(a),
    0.23 * sin(z * 0.41) +
      (h + off + rib) * cos(a) * (1 - 0.83 * smooth(-8.6, -10.7, z) * smooth(0.1, -0.58, cos(a))),
    z,
  ]
}

export function oracle() {
  const root = new T.Group(),
    skin = new Tissue(),
    lamp = new Tissue(),
    silk = new Tissue()
  root.name = 'Veilback Oracle'
  skin.grid(32, 104, (v, u) => {
    // More rings at the shoulders, where the gill arches meet the mantle.
    const z = -12 + 29 * pow(u, 1.36),
      a = v * tau,
      c = cos(a)
    const chevron = sin(2.29 * z - 4 * c + 0.66 * cos(9 * a))
    const scale = mix(dusk, blue, 0.42 + 0.25 * cos(8 * a) + 0.26 * sin(z * 1.6 - 5 * c))
    const coat = mix(mix(scale, ink, 0.77 * smooth(0.1, 0.88, chevron)), shell, smooth(-0.28, -1, c) * 0.84)
    skin.add(flank(z, a, 1), coat, 0.86 + 0.14 * cos(12 * a + 0.39 * z))
  })

  // A scalloped dorsal pennant and the shorter ventral keel run into
  // long forked scythe lobes. The folds have thin luminous capillaries.
  for (const s of [1, -1]) {
    const point = (u: number, v: number): Pt => {
      const z = -7.3 + 23.98 * u
      const [, y] = flank(z, s === 1 ? 0 : pi, 1, -0.1)
      const tail = smooth(0.77, 0.99, u)
      const peak = s === 1 ? 2.72 * Math.exp(-((u - 0.22) ** 2) * 28) : 0.56
      const span = (0.66 + peak) * pow(sin(pi * u), 0.57) + tail * (s === 1 ? 4.05 : 3.84)
      const ridge = 0.82 + 0.18 * cos(20 * tau * u) ** 4
      return [
        0.27 * v * sin(9 * pi * u) + 0.13 * v * v * sin(20 * tau * u),
        y + s * span * v * (1 + (ridge - 1) * v * v),
        z + v * (1.8 + 3.48 * tail + 1.3 * sin(pi * u)),
      ]
    }
    silk.grid(
      100,
      6,
      (u, v, i, j) => {
        const ray = i % 5 === 0
        const tint = mix(mix(dusk, violet, v), coral, smooth(0.52, 1, v))
        silk.add(
          point(u, v),
          ray ? mix(tint, shell, 0.28) : tint,
          j === 6 ? 1.03 : ray ? 0.57 : 0.13 + 0.18 * v,
        )
      },
      false,
    )
    lamp.thread(
      100,
      (u) => point(u, 1),
      (u) => 0.051 + 0.03 * sin(pi * u),
      (u) => mix(coral, violet, 0.44 + 0.47 * cos(9 * u)),
      4,
    )
    // A thin concave trailing margin joins tail tips to the peduncle.
    silk.grid(
      10,
      5,
      (u, v) => {
        const [x, y, z] = point(1, u)
        silk.add(
          [x * (1 - v), y * (1 - v * 0.49 * sin(pi * u)), z + 0.89 * v * sin(pi * u)],
          mix(blue, coral, u),
          0.28,
        )
      },
      false,
    )
  }

  for (const s of [-1, 1]) {
    // Paired swept wings. Each free edge consists of a membrane, a
    // continuous leading spar and a fringe of illuminated teardrops.
    for (let k = 0; k < 2; k++) {
      const wing = (u: number, v: number): Pt => {
        const r = k === 0 ? 1 : 0.65
        const width = (0.1 + 6.9 * pow(1 - u, 0.76)) * r
        const z = (k === 0 ? -6.4 : 2.2) + r * (u * 10.8 - 1.02 * sin(pi * u)) + width * v
        const x = (k === 0 ? 1.61 : 0.86) + r * (6.36 * sin(1.85 * u) + 0.46 * v * sin(pi * u))
        const y =
          (k === 0 ? -0.52 : -0.62) +
          r * (-1.42 * sin(1.42 * pi * u) + 0.56 * sin(pi * v) - 0.73 * v * u + 0.12 * v * sin(9 * pi * u))
        return [s * x, y, z]
      }
      silk.grid(
        36,
        10,
        (u, v, i, j) => {
          const stripe = cos(v * 4 * tau - 3 * u)
          const marking = pow(0.5 + 0.5 * stripe, 4) * smooth(0.2, 0.9, v)
          const tint = mix(mix(blue, violet, 0.55 + 0.45 * sin(3 * pi * u)), coral, marking)
          const strength =
            0.11 + 0.37 * marking + 0.36 * (i % 4 === 0 ? 1 : 0) + 0.41 * (j === 10 || j === 0 ? 1 : 0)
          silk.add(wing(u, v), tint, strength)
        },
        false,
      )
      skin.thread(
        22,
        (u) => wing(u, 0.02),
        (u) => 0.36 * (1 - u) ** 1.6 + 0.025,
        (u) => mix(dusk, blue, u),
        7,
      )
      lamp.thread(
        22,
        (u) => wing(u, 0),
        (u) => 0.047 + 0.02 * u,
        (u) => mix(mint, violet, u),
      )
      for (let j = 1; j <= 8; j++) {
        const u = j / 9
        lamp.bead(wing(u, 0.95), [0.064, 0.075, 0.16], mix(violet, coral, u), 5, 3)
      }
    }

    // Rolling rows of lateral lanterns, outlined by an iridescent ribbon.
    const ribbon = (u: number, offset: number) =>
      flank(-6 + 22.63 * u, 1.6 + 0.32 * sin(11 * u) + offset, s, 0.045)
    lamp.thread(
      63,
      (u) => ribbon(u, 0.21),
      (u) => 0.062 - 0.044 * u,
      (u) => mix(blue, mint, 0.25 + 0.24 * sin(23 * u)),
      4,
    )
    for (let j = 0; j < 33; j++) {
      const u = j / 33,
        r = 0.055 + 0.115 * (1 - u) * (0.74 + 0.26 * cos(j * 2.1))
      lamp.bead(ribbon(u, -0.07), [0.76 * r, r, 1.41 * r], mix(mint, violet, 0.46 + 0.43 * cos(16 * u)), 5, 4)
    }
    // Layered opercula over four open throat vents.
    for (let k = 0; k < 4; k++) {
      const arch = (u: number, d: number) =>
        flank(-8.44 + k * 0.59 + 0.69 * sin(pi * u), 0.69 + 1.49 * u, s, d * sin(pi * u))
      skin.thread(
        12,
        (u) => arch(u, 0.036),
        (u) => 0.23 * sin(pi * u),
        () => ink,
      )
      lamp.thread(
        12,
        (u) => arch(u, 0.24),
        (u) => 0.085 * sin(pi * u),
        (u) => mix(coral, amber, 0.78 * sin(pi * u)),
      )
      skin.thread(
        12,
        (u) => {
          const [x, y, z] = arch(u, 0.22)
          return [x, y, z - 0.19]
        },
        (u) => 0.115 * sin(pi * u),
        (u) => mix(blue, dusk, u),
      )
    }

    // Forward-facing watch eyes. A ringed iris sits inside a ridged
    // mineral socket. The central slit tightens during a display.
    const center: Pt = [s * 2.24, 0.67, -10.46]
    const eye = (x: number, y: number, h: number): Pt => [
      center[0] + s * (0.884 * x + 0.467 * h),
      center[1] + y,
      center[2] + 0.467 * x - 0.884 * h,
    ]
    skin.bead(center, [0.81, 0.78, 0.82], ink, 16, 10)
    lamp.grid(28, 6, (u, v) => {
      const r = 0.634 * v,
        a = u * tau
      lamp.add(
        eye(r * cos(a), r * sin(a), sqrt(0.865 ** 2 - r * r)),
        mix(amber, coral, 0.21 + 0.2 * cos(14 * a) + 0.67 * v ** 3),
        0.86 + 0.15 * sin(11 * a + v * 3),
      )
    })
    skin.joint = 3
    skin.grid(16, 5, (u, v) =>
      skin.add(
        eye(
          0.19 * v * cos(tau * u) - 0.19,
          0.485 * v * sin(tau * u),
          sqrt(0.89 ** 2 - (0.19 * v * cos(tau * u) - 0.19) ** 2 - (0.485 * v * sin(tau * u)) ** 2),
        ),
        ink,
      ),
    )
    skin.joint = 0
    lamp.bead(eye(-0.29, 0.225, 0.827), [0.093, 0.097, 0.092], ice)
    lamp.bead(eye(-0.125, 0.31, 0.85), [0.052, 0.049, 0.05], mint)
    skin.thread(
      20,
      (u) => eye(-0.83 + 1.84 * u, 0.22 + 0.45 * sin(pi * u) + 0.11 * u, 0.24 + 0.13 * sin(pi * u)),
      (u) => 0.195 * sin(pi * u),
      (u) => mix(shell, blue, u),
      7,
    )
    for (let j = 0; j < 5; j++) {
      const u = (j + 0.5) / 5
      lamp.bead(eye(-0.58 + 1.35 * u, 0.49 + 0.245 * sin(pi * u), 0.39), [0.078, 0.074, 0.078], mint)
    }
    // Twin curving lyres with suspended lanterns. Side filaments
    // curl around the eye sockets and stream out past the wings.
    const stalk = (u: number): Pt => [
      s * (1.23 + 1.26 * sin(pi * u) - 0.43 * u),
      1.34 + 2.95 * sin(pi * u * 0.84) + 0.18 * u,
      -8.67 - 3.08 * u,
    ]
    skin.thread(
      24,
      stalk,
      (u) => 0.23 * pow(1 - u, 0.83) + 0.043,
      (u) => mix(dusk, shell, u),
      7,
    )
    lamp.thread(
      24,
      (u) => {
        const [x, y, z] = stalk(u)
        return [x, y, z - 0.18 * (1 - u) - 0.056]
      },
      (u) => 0.046 + 0.017 * sin(pi * u),
      (u) => mix(coral, amber, u),
    )
    lamp.bead(stalk(1), [0.237, 0.42, 0.237], ice, 10, 7)
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6
      const [x, y, z] = stalk(1)
      lamp.thread(
        8,
        (u) => [x + 0.31 * sin(2.67 * u) * cos(a), y + 0.16 - 0.76 * u, z + 0.31 * sin(2.67 * u) * sin(a)],
        (u) => 0.054 * (1 - u),
        (u) => mix(amber, coral, u),
        4,
      )
    }
    skin.joint = lamp.joint = 2
    for (let j = 0; j < 3; j++) {
      const thread = (u: number): Pt => [
        s * (1.5 + (2.46 + j * 0.74) * sin(2.41 * u) + u),
        -0.34 - (1.36 + j * 0.86) * sin(pi * u * 0.84) + 1.4 * sin(5.68 * u + 0.84 * j) * u,
        -10.84 + (8.62 + 2 * j) * u ** 1.56,
      ]
      skin.thread(
        24,
        thread,
        (u) => 0.145 * (1 - u) ** 2 + 0.035,
        (u) => mix(blue, violet, u),
      )
      lamp.thread(
        16,
        (u) => thread(0.56 + 0.44 * u),
        (u) => 0.068 - 0.04 * u,
        (u) => mix(violet, mint, u),
      )
      lamp.bead(thread(1), [0.099, 0.128, 0.245], mint)
    }
    skin.joint = lamp.joint = 0
  }

  // Hinged throat with fine filtering combs below the broad upper lip.
  for (const j of [-1, 1]) {
    skin.joint = lamp.joint = j === -1 ? 1 : 0
    const lip = (u: number): Pt => [
      2.52 * cos(pi * u),
      -0.47 + j * 0.217 * sin(pi * u) + 0.18 * sin(pi * u) ** 4,
      -8.73 - 3.31 * sin(pi * u),
    ]
    skin.grid(
      30,
      5,
      (u, v) => {
        const [x, y, z] = lip(u)
        skin.add([x, y - v * j * 0.18, -8.52 + (z + 8.52) * (1 - v)], mix(ink, coral, 0.14 * v))
      },
      false,
    )
    if (j === -1)
      skin.grid(
        30,
        9,
        (u, v) => {
          const [x, y, z] = lip(u)
          skin.add(
            [x * cos(v * pi * 0.5), y - 1.14 * sin(pi * v * 0.67) * sin(pi * u), z + 1.76 * v],
            mix(dusk, shell, 0.28 + 0.19 * cos(16 * pi * u)),
          )
        },
        false,
      )
    skin.thread(
      32,
      lip,
      (u) => 0.07 + 0.119 * sin(pi * u),
      (u) => mix(dusk, shell, 0.48 * sin(pi * u)),
      7,
    )
    for (let i = 0; i < 25; i++) {
      const [x, y, z] = lip(0.095 + (j < 0 ? 0.016 : 0) + (0.81 * i) / 24)
      lamp.thread(
        3,
        (u) => [x * (1 - u * 0.043), y - j * u * (0.472 + 0.085 * cos(i * 2.13)), z + 0.13 * u * u],
        (u) => 0.067 * (1 - u),
        (u) => mix(coral, amber, u),
        4,
      )
    }
  }

  const pieces = [skin, lamp, silk].map((source) => {
    const mesh = source.mesh(source === skin ? 'ANIMAL' : 'GLOW')
    if (source === silk) mesh.material = surface('GLOW', true, new T.Color(0xffffff), 0.68)
    const g = mesh.geometry
    g.boundingSphere!.radius += 5
    const { position, normal, color, uv } = g.attributes
    for (const a of [position, normal, ...(source === skin ? [] : [color])])
      (a as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return {
      position,
      normal,
      color,
      uv,
      bind: position.array.slice(),
      axis: normal.array.slice(),
      glow: source !== skin ? color.array.slice() : null,
    }
  })
  function animate(time: number, aggression: number) {
    const alert = clamp(aggression),
      t = time * 1.47
    const jaw = 0.047 + 0.039 * sin(1.1 * t) + 0.37 * alert,
      cj = cos(jaw),
      sj = sin(jaw)
    for (const { position, normal, color, uv, bind, axis, glow } of pieces) {
      const p = position.array,
        n = normal.array,
        c = color.array
      for (let i = 0, j = 0; i < bind.length; i += 3, j += 2) {
        let x = bind[i],
          y = bind[i + 1],
          z = bind[i + 2]
        const joint = uv.array[j]
        if (joint === 1) {
          const d = z + 8.55,
            h = y + 0.45
          y = h * cj + d * sj - 0.45
          z = d * cj - h * sj - 8.55
        } else if (joint === 2) {
          const f = clamp((z + 10.8) * 0.088)
          y += f * 0.73 * sin(2.1 * t - z * 0.81)
          x += f * 0.51 * cos(t - z * 0.79)
        } else if (joint === 3) {
          const d = abs(x) - 2.24
          x -= Math.sign(x) * 0.884 * alert * 0.56 * (0.884 * d + 0.467 * (z + 10.46) + 0.19)
          z -= 0.467 * alert * 0.56 * (0.884 * d + 0.467 * (z + 10.46) + 0.19)
        }
        const u = clamp((z + 9) / 31),
          phase = t - z * 0.295
        const wave = sin(phase),
          force = 3.53 + 1.23 * alert
        const amp = 0.082 + force * u * u,
          slope = -0.295 * amp * cos(phase) + force * 0.0645 * u * wave
        const ca = 1 / sqrt(1 + slope * slope),
          sa = slope * ca
        const wing = Math.max(0, abs(x) - 3.15)
        const lift = 0.21 * sin(0.68 * t - 0.19 * z) + wing * (0.41 * sin(phase - 0.4 * wing) + 0.23 * alert)
        p[i] = x * ca + amp * wave
        p[i + 1] = y + lift
        p[i + 2] = z - x * sa
        n[i] = axis[i] * ca + axis[i + 2] * sa
        n[i + 1] = axis[i + 1]
        n[i + 2] = axis[i + 2] * ca - axis[i] * sa
        if (glow) {
          const pulse = 0.86 + 0.22 * sin(2.58 * t - z * 0.92) + alert * 0.35
          c[i] = (glow[i] + 0.82 * alert * (glow[i + 2] + glow[i + 1])) * pulse
          c[i + 1] = glow[i + 1] * pulse * (1 - 0.82 * alert)
          c[i + 2] = glow[i + 2] * pulse * (1 - 0.72 * alert)
        }
      }
      position.needsUpdate = normal.needsUpdate = true
      if (glow) color.needsUpdate = true
    }
  }
  return { root, animate }
}
