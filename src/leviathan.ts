// Crown siren. Dimensions in metres. The neck and the hinge share a spine,
// keeping the entire silhouette continuous as the lower jaw opens.
import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'

const { sin, cos, sqrt, abs, pow, PI } = Math
const turn = 2 * PI
const sat = (x: number) => Math.min(1, Math.max(0, x))
function smooth(a: number, b: number, x: number) {
  const u = sat((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
type Pigment = Color | number
type Pt = [number, number, number]
const rgb = (p: Pigment) => (typeof p === 'number' ? new Color(p) : p)
const mix = (a: Pigment, b: Pigment, t: number) => rgb(a).clone().lerp(rgb(b), sat(t))
type Paint = Pigment | ((u: number, v: number) => Pigment)
const ink = 0x10112a,
  navy = 0x18487a,
  purple = 0x8a53b3,
  teal = 0x148baa
const scarlet = 0xfa487b,
  amber = 0xffae49,
  pearl = 0xcdfbe9,
  ice = 0x3fe5f0
class Skin {
  p: number[] = []
  c: number[] = []
  ix: number[] = []
  lower: number[] = []
  jaw = false
  patch(n: number, m: number, curve: (u: number, v: number) => Pt, color: Paint, loop = false) {
    const stride = loop ? m : m + 1
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < stride; j++) {
        const u = i / n,
          v = j / m,
          k = this.p.length / 3
        this.p.push(...curve(u, v))
        const tint = rgb(typeof color === 'function' ? color(u, v) : color)
        this.c.push(tint.r, tint.g, tint.b)
        this.lower.push(+this.jaw)
        if (i < n && j < m) {
          const next = j + 1 === stride ? k - j : k + 1
          this.ix.push(k, next, k + stride, next, next + stride, k + stride)
        }
      }
  }
  oval(center: Pt, r: Pt, color: Paint, n = 6, m = 10) {
    this.patch(
      n,
      m,
      (u, v) => [
        center[0] - r[0] * cos(PI * u),
        center[1] + r[1] * sin(PI * u) * cos(turn * v),
        center[2] + r[2] * sin(PI * u) * sin(turn * v),
      ],
      color,
      true,
    )
  }
  line(path: (t: number) => Pt, width: (t: number) => number, paint: Paint, n = 10, m = 6) {
    const a = new Vector3(0, 1, 0),
      b = new Vector3(),
      p = new Vector3(),
      tangent = new Vector3(),
      temp = new Vector3()
    this.patch(
      n,
      m,
      (u, v) => {
        if (v === 0) {
          p.set(...path(u))
          tangent
            .set(...path(Math.min(u + 0.002, 1)))
            .sub(temp.set(...path(Math.max(0, u - 0.002))))
            .normalize()
          if (abs(tangent.dot(a)) > 0.998) a.set(0, 0, 1)
          b.crossVectors(tangent, a).normalize()
          a.crossVectors(b, tangent).normalize()
        }
        const r = width(u)
        return temp
          .copy(p)
          .addScaledVector(a, r * cos(v * turn))
          .addScaledVector(b, r * sin(v * turn))
          .toArray()
      },
      paint,
      true,
    )
  }
  attach(g: Group, emissive: boolean) {
    const geom = new BufferGeometry()
    geom.setIndex(this.ix)
    geom.setAttribute('position', new Float32BufferAttribute(this.p, 3).setUsage(DynamicDrawUsage))
    geom.setAttribute('color', new Float32BufferAttribute(this.c, 3))
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    geom.boundingSphere!.radius += 3
    const mat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
    if (emissive) mat.name = 'glow'
    const m = new Mesh(geom, mat)
    m.userData = {
      rest: new Float32Array(this.p),
      normal: geom.attributes.normal.array.slice(),
      lower: new Uint8Array(this.lower),
    }
    g.add(m)
  }
}

// Elliptical trunk, flattening into a cantilevered upper jaw past x = 6.5.
function section(x: number) {
  const base = 0.07 + 1.57 * pow(sat((x + 12) / 16.6), 1.09)
  const neck = 1 - 0.39 * smooth(5.2, 8.95, x)
  const snout = sqrt(sat((9.4 - x) / 0.97))
  const w = base * neck * snout * (0.92 + 0.19 * smooth(2, 5.7, x))
  const h = base * (1 - 0.64 * smooth(5, 8.4, x)) * snout
  const y = 0.11 * sin(x * 0.61) + 0.68 * smooth(5, 8.35, x)
  return [y, h, w]
}
function flank(x: number, a: number, sign: number, offset = 0): Pt {
  const [y, h, w] = section(x)
  return [x, y + (h + offset) * cos(a), sign * (w + offset) * sin(a)]
}
export function leviathan(): Group {
  const group = new Group(),
    shell = new Skin(),
    light = new Skin()
  group.name = 'Crown siren'
  group.scale.x = 0.925
  group.userData.aggression = 0
  shell.patch(
    104,
    32,
    (u, v) => flank(-12 + 21.4 * u, turn * v, 1),
    (u, v) => {
      const x = -12 + 21.4 * u,
        c = cos(v * turn)
      const ridge = sin(3.8 * x + 6 * abs(c) + 0.27 * sin(8 * x))
      const band = smooth(0.16, 1, ridge) * smooth(0.99, 0.28, u)
      const dorsal = mix(ink, navy, 0.45 + 0.23 * cos(turn * v * 7) + 0.13 * sin(17 * x))
      const belly = mix(0x4e427c, 0xaca1bb, smooth(-0.58, -1, c))
      return mix(mix(dorsal, purple, band), belly, smooth(-0.25, -0.84, c))
    },
    true,
  )

  // Serrated crest and paired lower keels form a forked caudal fan.
  for (const side of [-1, 1]) {
    const edge = (u: number, v: number): Pt => {
      const x = 5.85 - 17.6 * u
      const [y, h] = section(x)
      const spread = 0.07 + (0.4 + 0.43 * sin(u * PI) + 1.74 * smooth(0.68, 0.99, u)) * pow(sin(PI * u), 0.38)
      const scallop = 0.2 * pow(0.5 + 0.5 * cos(15 * turn * u), 2)
      return [
        x - v * (0.62 + 1.4 * u),
        y + side * (h * 0.86 + v * spread * (0.83 + scallop)),
        sin(4 * turn * u) * 0.2 * v,
      ]
    }
    shell.patch(120, 4, edge, (u, v) => mix(ink, mix(purple, teal, 0.4 + 0.5 * sin(15 * turn * u)), v))
    light.patch(
      120,
      1,
      (u, v) => edge(u, 0.945 + 0.06 * v),
      (u) => mix(0x454ddc, ice, 0.5 + 0.5 * sin(6 * turn * u)),
    )
  }
  for (const s of [-1, 1]) {
    // Long iridescent pectorals, split into a main foil and two ventral streamers.
    for (let j = 0; j < 3; j++) {
      const wing = (u: number, v: number): Pt => {
        const x = 4.66 - j * 3.3 - (4.7 + 0.85 * j) * u - (2.9 - j * 0.6) * v * pow(1 - u, 0.69)
        const z = 1.24 - j * 0.21 + (3.22 - j * 0.64) * sin(0.72 * PI * u) + 0.46 * v * sin(PI * u)
        const lift = j === 0 ? 0.39 : -0.82
        const y =
          -0.15 -
          0.37 * j +
          lift * sin(u * PI) +
          (0.48 + 0.55 * v) * sin(u * turn + 0.4 * j) * u +
          0.18 * sin(PI * v)
        return [x, y, s * z]
      }
      shell.patch(22, 10, wing, (u, v) =>
        mix(mix(ink, purple, 0.32 + 0.3 * sin(5 * v * turn + u * 4)), teal, pow(1 - v, 3)),
      )
      light.line(
        (u) => wing(u, 0),
        (u) => 0.067 * (1 - u) + 0.012,
        (u) => mix(ice, purple, u),
        20,
        4,
      )
      light.patch(
        22,
        1,
        (u, v) => wing(u, 0.91 + 0.09 * v),
        (u) => mix(0x4e37b2, scarlet, sin(u * PI)),
      )
    }
    // Paired rows of organs, smaller toward the tail.
    for (let j = 0; j < 30; j++) {
      const t = j / 29,
        x = 3.5 - t * 14.65,
        a = 1.36 + 0.13 * sin(x * 1.7)
      const r = 0.047 + 0.078 * (1 - t)
      light.oval(
        flank(x, a, s, 0.009),
        [r * 1.34, r, r * 0.59],
        mix(ice, 0x7632ef, 0.49 + 0.42 * cos(t * 12)),
        4,
        5,
      )
    }
    light.line(
      (u) => flank(3.9 - 15.45 * u, 1.8 + 0.18 * sin(u * turn * 2), s, 0.022),
      (u) => 0.044 - 0.023 * u,
      (u) => mix(0x456cf4, teal, u),
      60,
      4,
    )
    // Arched gill slits recessed between overlapping opercula.
    for (let j = 0; j < 4; j++) {
      const x = 4.62 + j * 0.44
      const slit = (u: number, d: number) => flank(x - 0.46 * sin(u * PI), 0.73 + 1.54 * u, s, d)
      shell.line(
        (u) => slit(u, 0.02),
        (u) => 0.19 * sin(u * PI),
        0x090c21,
      )
      light.line(
        (u) => slit(u, 0.185 * sin(u * PI) + 0.022),
        (u) => 0.056 * sin(u * PI),
        (u) => mix(scarlet, amber, sin(u * PI)),
      )
    }
    // Bone-like horns, splayed out and swept back from the eyes.
    for (let j = 0; j < 3; j++) {
      const root = flank(6.68 - j * 0.42, 0.48 + 0.23 * j, s, -0.19)
      const horn = (u: number): Pt => [
        root[0] - (2.8 + 0.61 * j) * u,
        root[1] + (1.9 - 0.46 * j) * u + 0.29 * sin(turn * u),
        root[2] + s * (1.17 + j * 0.28) * sin(PI * u * 0.68),
      ]
      shell.line(
        horn,
        (u) => 0.296 * pow(1 - u, 0.73),
        (u, v) => mix(navy, pearl, 0.2 * cos(v * turn) + u * u),
        16,
        7,
      )
      light.line(
        (u) => horn(0.73 + 0.27 * u),
        (u) => 0.12 * (1 - u),
        (u) => mix(teal, ice, u),
        5,
        5,
      )
    }
    // Socket, reflective iris, slit pupil and catchlight.
    const [, ey, ez] = flank(7.45, 1.32, s, 0.01)
    shell.oval([7.45, ey, ez], [0.55, 0.43, 0.34], 0x090c1c, 9, 12)
    light.oval(
      [7.55, ey, ez + 0.17 * s],
      [0.371, 0.301, 0.25],
      (u, v) => mix(amber, scarlet, 0.56 + 0.4 * cos(2 * turn * v)),
      8,
      12,
    )
    shell.oval([7.67, ey, ez + 0.342 * s], [0.096, 0.246, 0.137], 0x020513)
    light.oval([7.74, ey + 0.11, ez + 0.39 * s], [0.052, 0.051, 0.061], 0xffffff, 4, 6)
    shell.line(
      (u) => [
        6.72 + 1.35 * u,
        ey + 0.27 + 0.17 * sin(PI * u) - 0.17 * u,
        ez + s * (0.28 * sin(PI * u) - 0.13),
      ],
      (u) => 0.17 * sin(PI * u),
      navy,
    )
  }
  // Upper jaw and an independently hinging lower basket.
  for (const j of [1, -1]) {
    const lower = j < 0
    shell.jaw = light.jaw = lower
    const lip = (u: number): Pt => {
      const a = u * PI
      return [
        6.42 + (lower ? 2.58 : 2.84) * sin(a),
        lower ? -0.66 - 0.14 * sin(a) : -0.34 + 0.5 * sin(a),
        1.37 * cos(a),
      ]
    }
    shell.patch(
      28,
      6,
      (u, v) => {
        const [x, y, z] = lip(u)
        return [6.26 + (x - 6.26) * v, y - j * 0.12 * sin(PI * v), z]
      },
      (u, v) => mix(0x090217, 0x772746, v * v),
    )
    shell.line(
      lip,
      (u) => 0.18 + 0.05 * sin(u * PI),
      (u) => mix(0x472448, 0x9263a2, sin(u * PI)),
      30,
      8,
    )
    if (lower) {
      shell.oval(
        [7.19, -0.98, 0],
        [1.85, 0.46, 1.27],
        (u, v) => mix(ink, purple, 0.29 + 0.21 * cos(v * turn * 5)),
        10,
        16,
      )
    }
    for (let i = 0; i < 23; i++) {
      const u = 0.085 + (0.83 * i) / 22,
        [x, y, z] = lip(u)
      const length = 0.27 + 0.22 * sin(PI * u) + (i % 4 === 0 ? 0.31 : 0)
      shell.line(
        (t) => [x - 0.19 * t * t, y - j * t * length, z * (1 - 0.08 * t)],
        (t) => 0.095 * (1 - t),
        (t) => mix(0x9f6695, pearl, t + 0.17),
        4,
        5,
      )
    }
    for (const s of [-1, 1]) {
      const claw = (u: number): Pt => [
        6.28 + 3.81 * u,
        lower ? -0.71 - 0.71 * sin(u * PI) + 0.91 * u ** 5 : -0.11 + 0.42 * sin(u * PI) - 0.8 * u ** 5,
        s * (1.14 + 0.83 * sin(PI * u) - 0.45 * u),
      ]
      shell.line(
        claw,
        (u) => 0.27 * pow(1 - u, 0.52),
        (u) => mix(navy, pearl, u * u),
        18,
        8,
      )
      light.line(
        (u) => {
          const [x, y, z] = claw(u)
          return [x, y, z + s * 0.27 * sqrt(1 - u)]
        },
        (u) => 0.041 * (1 - u),
        (u) => mix(scarlet, amber, u),
        16,
        5,
      )
    }
  }
  shell.jaw = light.jaw = false
  // A flexible angler's lure on a single high arch.
  const stalk = (u: number): Pt => [6.45 + 3.61 * u, 1.29 + 1.85 * sin(u * PI) + 0.19 * u, 0]
  shell.line(stalk, (u) => 0.112 - 0.08 * u, navy, 20)
  light.oval(stalk(1), [0.176, 0.287, 0.173], ice, 7, 9)
  shell.attach(group, false)
  light.attach(group, true)
  return group
}

// A travelling bend and its derivative are evaluated from the bind pose.
// Rotating each cross section by the local slope keeps fins perpendicular
// to the backbone rather than shearing them as the tail sweeps sideways.
export function animateLeviathan(g: Group, t: number): void {
  const alert = sat(g.userData.aggression || 0)
  const jaw = 0.079 + 0.064 * sin(1.64 * t) + 0.31 * alert
  const cj = cos(jaw),
    sj = sin(jaw)
  for (const o of g.children) {
    if (!(o instanceof Mesh) || !o.userData.rest) continue
    const { rest, normal, lower } = o.userData
    const attr = o.geometry.attributes
    const p = attr.position.array,
      n = attr.normal.array
    for (let i = 0; i < rest.length; i += 3) {
      let x = rest[i],
        y = rest[i + 1],
        z = rest[i + 2],
        nx = normal[i],
        ny = normal[i + 1],
        nz = normal[i + 2]
      if (lower[i / 3]) {
        const offset = x - 6.25,
          h = y + 0.53,
          ax = nx
        x = 6.25 + offset * cj + h * sj
        y = -0.53 - offset * sj + h * cj
        nx = ax * cj + ny * sj
        ny = -ax * sj + ny * cj
      }
      const u = sat((7 - x) / 21)
      const phase = 1.75 * t + x * 0.445
      const wave = sin(phase)
      const amp = 0.105 + u * u * 2.56
      const slope = 0.445 * cos(phase) * amp - 0.244 * u * wave
      const ca = 1 / sqrt(1 + slope * slope),
        sa = ca * slope
      const wing = Math.max(0, abs(z) - 1.72)
      p[i] = x - z * sa
      p[i + 1] = y + 0.19 * sin(0.85 * t + x * 0.21) + wing * wing * 0.103 * sin(phase + 0.61 * wing)
      p[i + 2] = z * ca + amp * wave
      n[i] = nx * ca - nz * sa
      n[i + 1] = ny
      n[i + 2] = nx * sa + nz * ca
    }
    attr.position.needsUpdate = true
    attr.normal.needsUpdate = true
  }
}
