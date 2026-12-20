// Two native predator models, each a single indexed skin plus one emissive layer.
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
const ink = 0x11152d,
  gold = 0xffb624,
  jade = 0x46ffe9,
  pearl = 0xe7fde0,
  ruby = 0xde1946,
  crimson = 0x8d113a,
  violet = 0xa532dd
class Skin {
  p: number[] = []
  c: number[] = []
  ix: number[] = []
  bone: number[] = []
  joint = 0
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
        this.bone.push(this.joint)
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
      colors: new Float32Array(this.c),
      bone: new Uint8Array(this.bone),
    }
    g.add(m)
  }
}

// The elliptical iris is set into a dark sclera and seen in profile as well
// as from ahead. The squid has a horizontal pupil, the eel a vertical one.
function eye(d: Skin, g: Skin, center: Pt, r: number, s: number, squid = false) {
  const [x, y, z] = center
  const bulb = (
    layer: Skin,
    dx: number,
    dy: number,
    dz: number,
    w: number,
    h: number,
    f: number,
    c: Paint,
  ) => {
    layer.oval([x + dx * r, y + dy * r, z + s * dz * r], [r * w, r * h, r * f], c, 9, 14)
  }
  bulb(d, 0, 0, 0, 1.2, 1, 0.69, 0x0c0519)
  bulb(
    g,
    0.16,
    0.04,
    0.31,
    0.89,
    0.84,
    0.59,
    squid ? (u, v) => mix(0xffde54, 0xff482a, 0.55 + 0.37 * sin(14 * turn * v)) : jade,
  )
  bulb(d, 0.26, 0.04, 0.67, squid ? 0.72 : 0.24, squid ? 0.22 : 0.68, 0.38, 0x070317)
  g.oval([x + 0.47 * r, y + 0.36 * r, z + 0.86 * r * s], [0.13 * r, 0.15 * r, 0.13 * r], 0xecffff, 4, 6)
}
function eel(d: Skin, g: Skin) {
  // Tapered belly and compressed profile of the upper jaw
  const trunk = (u: number, a: number, offset = 0): Pt => {
    const x = -3.25 + u * 6.01,
      m = smooth(0.836, 0.99, u)
    const h = 0.392 * pow(sat(u / 0.74), 0.83) * sqrt(sat((1 - u) / 0.084))
    return [
      x,
      0.042 * sin(u * 9) + 0.118 * m + cos(a) * (h * (1 - 0.58 * m) + offset),
      sin(a) * (h * (0.72 - 0.19 * m) + offset),
    ]
  }
  d.patch(
    70,
    22,
    (u, v) => trunk(u, v * turn),
    (u, v) => {
      const y = cos(turn * v)
      const scales = 0.3 + 0.24 * cos(u * turn * 18 + 7 * sin(v * turn)) + 0.25 * cos(3 * v * turn)
      return mix(mix(0x081730, 0x13758e, scales), 0xa4dac6, smooth(-0.42, -0.95, y))
    },
    true,
  )
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      // Paired longitudinal bands split into a chain of photophores.
      const band = (u: number, v: number) =>
        trunk(
          0.057 + u * (0.83 - j * 0.04),
          s * (0.92 + j * 0.94 + 0.18 * sin(13 * u) + v * (j ? 0.117 : 0.213)),
          0.005,
        )
      g.patch(56, 2, band, (u, v) => mix(0xe77716, 0xffdf55, 0.38 + 0.42 * sin(u * 21) + 0.21 * v))
      for (let i = 0; i < 16; i++) {
        const a = i / 16,
          r = 0.007 + 0.015 * a
        g.oval(band(a, 2.1), [r * 1.5, r, r], j ? jade : gold, 3, 4)
      }
    }
    const sail = (u: number, v: number): Pt => {
      const [x, y] = trunk(0.016 + 0.84 * u, s > 0 ? 0 : PI)
      const height =
        (0.25 + 0.083 * sin(10 * u) + 0.027 * cos(34 * PI * u)) * pow(sin(PI * u), 0.52) * (s > 0 ? 1 : 0.66)
      return [x - v * 0.31 * sin(PI * u), y + s * (height * v - 0.017), v * 0.051 * sin(18 * u)]
    }
    d.patch(100, 5, sail, (u, v) => mix(ink, 0x20aab4, v * (0.59 + 0.36 * cos(34 * PI * u))))
    g.patch(
      100,
      1,
      (u, v) => sail(u, 0.88 + 0.12 * v),
      (u) => mix(0x3b7dc7, jade, 0.55 + 0.4 * sin(17 * u)),
    )
    eye(d, g, [2.186, 0.151, s * 0.222], 0.093, s)
    for (let j = 0; j < 3; j++) {
      g.line(
        (t) => trunk(0.79 + j * 0.018 - 0.013 * sin(t * PI), s * (1.05 + t * 1.06), 0.008),
        (t) => 0.012 * sin(t * PI),
        jade,
        6,
        4,
      )
    }
    d.line(
      (t) => [2.48 + 0.347 * t, 0.21 + 0.26 * t - 0.16 * t * t, s * (0.075 + 0.12 * t)],
      (t) => 0.039 * (1 - 0.63 * t),
      (t) => mix(0x205f89, gold, t),
      9,
      6,
    )
  }
  d.joint = g.joint = 1
  d.oval([2.3, -0.127, 0], [0.438, 0.108, 0.153], (u, v) => mix(ink, 0x76b2b5, 0.34 - 0.27 * cos(turn * v)))
  for (const j of [-1, 1]) {
    d.joint = g.joint = +(j < 0)
    const lip = (u: number): Pt => [
      2.035 + 0.689 * sin(PI * u),
      j === 1 ? -0.102 + 0.169 * sin(PI * u) : -0.109 + 0.057 * sin(PI * u),
      0.169 * cos(PI * u),
    ]
    d.line(lip, () => 0.035, 0x306788, 26, 6)
    g.line(lip, () => 0.036, gold, 26, 4)
    for (let i = 0; i < 15; i++) {
      const [x, y, z] = lip(0.1 + (0.8 * i) / 14)
      d.line(
        (v) => [x - 0.036 * v * v, y - j * v * (i % 3 === 0 ? 0.122 : 0.082), z * (1 - 0.1 * v)],
        (v) => 0.023 * (1 - v),
        pearl,
        3,
        4,
      )
    }
  }
}

// Ten arms are skinned in an axial coordinate system. Rings, suckers and
// photophores are transformed together, preventing surface drift.
const armCount = 10,
  segments = 32
function squidArms(d: Skin, g: Skin) {
  for (let i = 0; i < armCount; i++) {
    const long = i === 2 || i === 7
    d.joint = g.joint = i + 2
    const width = (u: number) =>
      0.031 +
      (long ? 0.44 : 0.54) * pow(1 - u, 1.2) +
      (long ? 0.265 * pow(sin(PI * sat((u - 0.72) / 0.28)), 2) : 0)
    const ring = (u: number, a: number, extra = 0): Pt => [
      u,
      cos(a) * (width(u) + extra),
      sin(a) * (width(u) + extra),
    ]
    d.patch(
      segments,
      8,
      (u, v) => ring(u, turn * v),
      (u, v) => mix(mix(crimson, violet, u), 0xff8a89, smooth(-0.13, -0.92, cos(turn * v)) * 0.68),
      true,
    )
    g.patch(
      segments,
      2,
      (u, v) => ring(u, (v - 0.5) * 0.52, 0.012),
      (u) => mix(0xea2461, 0xab49ff, sin(6 * u) * 0.5 + 0.5),
    )
    for (let j = 0; j < 11; j++) {
      const u = (4 + 2 * j) / segments,
        r = width(u)
      const a = PI + 0.48 * (j % 2 ? 1 : -1)
      // The first component stays on this ring, second and third in its local frame.
      const center = ring(u, a, 0.018)
      d.oval(center, [0.008 * r, r * 0.29, r * 0.36], j % 2 ? 0xb24c92 : 0xeb849f, 4, 6)
      if (j % 2 === 0) g.oval(ring(u, a, r * 0.24), [0.006 * r, 0.144 * r, 0.176 * r], 0xff5766, 3, 5)
    }
  }
}
function bloodSquid(d: Skin, g: Skin) {
  const mantle = (u: number, a: number, offset = 0): Pt => {
    const y = 0.69 * sin(0.76 * u * PI)
    const radius =
      (0.07 + 3.09 * pow(sin(u * PI * 0.81), 0.78)) * (1 - 0.09 * smooth(0.73, 0.93, u)) +
      0.16 * smooth(0.92, 1, u)
    return [-12.65 + 15.84 * u, y + (radius + offset) * cos(a), (0.93 * radius + offset) * sin(a)]
  }
  d.patch(
    68,
    36,
    (u, v) => mantle(u, turn * v),
    (u, v) => {
      const field =
        0.47 +
        0.23 * sin(83 * u + 8 * cos(v * turn * 8)) +
        0.16 * cos(turn * 12 * v + 6 * u) +
        0.14 * cos(u * turn * 9)
      return mix(mix(0x430e38, 0xf43454, field), 0x773da9, pow(abs(cos(3 * turn * v)), 7) * 0.64)
    },
    true,
  )
  // Dorsal streaks and diamond mantle fins
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const ridge = (u: number, v: number) =>
        mantle(0.044 + 0.924 * u, s * (0.53 + j * 0.76 + 0.23 * sin(u * 6.7) + 0.06 * v), 0.035)
      g.patch(44, 2, ridge, (u, v) =>
        mix(crimson, j === 1 ? 0xef4482 : 0x9a29d4, 0.35 + 0.31 * sin(17 * u) + v * 0.27),
      )
      for (let i = 0; i < 15; i++) {
        const u = (i + 1) / 16,
          r = 0.043 + 0.055 * sin(u * PI)
        g.oval(ridge(u, 2.61), [r * 1.4, r, r], mix(ruby, 0xf19880, u), 3, 5)
      }
    }
    const fan = (u: number, v: number): Pt => {
      const [x, y, z] = mantle(0.006 + u * 0.61, s * 1.49)
      const w = pow(sin(PI * u), 0.86)
      return [
        x - 2.31 * w * v,
        y + 0.43 * w * v * cos(6.7 * u) + 0.19 * sin(v * PI),
        z + s * (w * v * 3.89 - 0.08),
      ]
    }
    d.patch(42, 7, fan, (u, v) => mix(crimson, 0x8e40e5, v * (0.54 + 0.4 * cos(u * turn * 16))))
    g.patch(
      42,
      1,
      (u, v) => fan(u, 0.945 + 0.055 * v),
      (u) => mix(0x8c1947, 0xf35491, 0.61 + 0.33 * sin(11 * u)),
    )
  }
  // Muscular collar and bulbous head, with a forward-facing hooked beak.
  d.line(
    (u) => mantle(1, u * turn),
    () => 0.245,
    0x971641,
    36,
    8,
  )
  g.line(
    (u) => mantle(1, u * turn, 0.235),
    () => 0.052,
    0xfd374c,
    36,
    6,
  )
  d.oval(
    [4.16, 0.21, 0],
    [3.17, 2.23, 2.35],
    (u, v) => mix(0x3b103c, ruby, 0.28 + 0.32 * cos(v * turn * 7) + 0.32 * u),
    24,
    32,
  )
  for (const s of [-1, 1]) {
    eye(d, g, [5.23, 0.42, 2.04 * s], 1.033, s, true)
    d.line(
      (u) => [3.74 + 2.87 * u, 1.02 + 0.763 * sin(PI * u), s * (1.6 + 0.59 * sin(u * PI))],
      (u) => 0.367 * sin(PI * u),
      0x821138,
    )
    d.line(
      (u) => [6.14 + 1.97 * u, 0.17 + s * (0.45 + 0.095 * sin(PI * u) - 0.58 * u * u), 0],
      (u) => 0.57 * pow(1 - u, 0.64),
      (u) => mix(ink, 0xf7b699, u * u),
      14,
      12,
    )
  }
  g.line(
    (u) => [6.73, 0.16 + 0.98 * cos(turn * u), 0.98 * sin(turn * u)],
    () => 0.086,
    0xce1a49,
    32,
    5,
  )
  squidArms(d, g)
}
// Precompute centreline, tangent, normal and binormal at equal arc lengths.
// Arm pitch increases towards the tip. Hunting arms extend during a strike.
function poseArms(frames: Float32Array, t: number, alert: boolean) {
  const q = t * (alert ? 2.04 : 1.57)
  for (let i = 0; i < armCount; i++) {
    const a = (turn * (i + 0.5)) / armCount,
      ca = cos(a),
      sa = sin(a),
      long = i === 2 || i === 7
    let x = 5.44,
      y = 0.16 + ca * 1.37,
      z = sa * 1.37
    const len = (long ? 10.13 : 8.73 + 0.87 * sin(3 * i)) / segments
    for (let j = 0; j <= segments; j++) {
      const u = j / segments
      const curl = alert ? 0.14 : 0.78
      const pitch =
        0.75 - 0.62 * u + 0.25 * sin(q + i * 2.27 - u * 5.42) - curl * (long ? 2.57 : 4.5) * u * u * u
      const sweep = 0.092 * sin(q + 0.92 * i) + u * 0.2 * cos(q + i * 0.6 - 6 * u)
      const dp = cos(pitch),
        dr = sin(pitch),
        ct = cos(sweep),
        st = sin(sweep)
      const dx = ct * dp,
        dy = ct * dr * ca - st * sa,
        dz = ct * dr * sa + st * ca
      const k = (i * (segments + 1) + j) * 12
      frames[k] = x
      frames[k + 1] = y
      frames[k + 2] = z
      frames[k + 3] = dx
      frames[k + 4] = dy
      frames[k + 5] = dz
      frames[k + 6] = -dr
      frames[k + 7] = dp * ca
      frames[k + 8] = dp * sa
      frames[k + 9] = -dp * st
      frames[k + 10] = -st * dr * ca - ct * sa
      frames[k + 11] = -st * dr * sa + ct * ca
      x += dx * len
      y += dy * len
      z += dz * len
    }
  }
}

export function phantom(squid: boolean): Group {
  const group = new Group(),
    d = new Skin(),
    g = new Skin()
  group.name = squid ? 'Blood squid' : 'Gilt ribbon eel'
  group.userData.squid = squid
  if (squid) {
    group.userData.frames = new Float32Array(armCount * (segments + 1) * 12)
    bloodSquid(d, g)
  } else eel(d, g)
  d.attach(group, false)
  g.attach(group, true)
  animatePhantom(group, 0, false)
  for (const child of group.children) {
    if (child instanceof Mesh) {
      child.geometry.computeBoundingSphere()
      child.geometry.boundingSphere.radius += squid ? 5 : 1
    }
  }
  return group
}
export function animatePhantom(group: Group, t: number, alert: boolean) {
  const squid = group.userData.squid
  const frames = group.userData.frames
  if (squid) poseArms(frames, t, alert)
  const theta = 0.076 + 0.052 * sin(2.6 * t) + (alert ? 0.34 : 0),
    cj = cos(theta),
    sj = sin(theta)
  for (const child of group.children) {
    if (!(child instanceof Mesh) || !child.userData.bone) continue
    const { rest, normal, bone } = child.userData,
      attr = child.geometry.attributes
    const p = attr.position.array,
      n = attr.normal.array
    for (let k = 0; k < rest.length; k += 3) {
      let x = rest[k],
        y = rest[k + 1],
        z = rest[k + 2],
        nx = normal[k],
        ny = normal[k + 1],
        nz = normal[k + 2]
      const b = bone[k / 3]
      if (squid) {
        if (b >= 2) {
          const f = (b - 2) * (segments + 1) + Math.round(x * segments),
            j = f * 12
          const offset = (x * segments - Math.round(x * segments)) * 0.3
          for (let c = 0; c < 3; c++) {
            p[k + c] =
              frames[j + c] + offset * frames[j + c + 3] + y * frames[j + c + 6] + z * frames[j + c + 9]
            n[k + c] = nx * frames[j + c + 3] + ny * frames[j + c + 6] + nz * frames[j + c + 9]
          }
        } else {
          const sway = sat((4 - x) / 16.6)
          const wave = t * 1.8 + x * 0.32
          const pulse = 1 + 0.058 * sin(wave * 1.6) * sin(sway * PI)
          p[k] = x
          p[k + 1] = y * pulse + 0.16 * Math.max(0, abs(z) - 2.76) * sin(t * 2.34 + x * 0.66)
          p[k + 2] = z * pulse + sway * sway * 1.03 * sin(wave)
        }
      } else {
        if (b === 1) {
          const h = y + 0.091,
            a = x - 2.04,
            f = nx
          x = 2.04 + a * cj + h * sj
          y = -0.091 - a * sj + h * cj
          nx = f * cj + ny * sj
          ny = -f * sj + ny * cj
        }
        const u = sat((2.01 - x) / 5.26),
          phase = t * (alert ? 6.35 : 3.62) + x * 1.69
        const amp = 0.026 + 0.69 * u * u
        const slope = 1.69 * amp * cos(phase) - 0.263 * u * sin(phase)
        const c = 1 / sqrt(1 + slope * slope),
          s = slope * c
        p[k] = x - z * s
        p[k + 1] = y + 0.032 * sin(phase * 0.49)
        p[k + 2] = z * c + amp * sin(phase)
        n[k] = nx * c - nz * s
        n[k + 1] = ny
        n[k + 2] = nx * s + nz * c
      }
    }
    attr.position.needsUpdate = true
    attr.normal.needsUpdate = true
  }
}
