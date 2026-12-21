// All dimensions in metres. Forward is +X. A single indexed skin per material
// keeps grouped anatomical details inexpensive even in colonies.
import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Vector3 as V,
  Mesh,
  MeshBasicMaterial,
  Group,
  DoubleSide,
} from 'three'

const { sin, cos, abs, sqrt, exp, pow, PI } = Math,
  tau = 2 * PI
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const smooth = (lo: number, hi: number, x: number) => {
  const u = clamp((x - lo) / (hi - lo))
  return u * u * (3 - 2 * u)
}
const c = (n: number) => new Color(n)
type Pigment = Color | number
const rgb = (n: Pigment) => (typeof n === 'number' ? c(n) : n)
const mix = (a: Pigment, b: Pigment, t: number) => rgb(a).clone().lerp(rgb(b), clamp(t))
type Pt = [number, number, number]
type Surface = (u: number, v: number) => [...Pt, Pigment]
type Paint = Pigment | ((s: number, a: number) => Pigment)
function paint(color: Paint, s: number, a: number) {
  return typeof color === 'function' ? color(s, a) : color
}
export class Skin {
  pos: number[] = []
  col: number[] = []
  index: number[] = []
  grid(nx: number, ny: number, surface: Surface, flip = false, wrap = false) {
    const n = this.pos.length / 3,
      stride = ny + (wrap ? 0 : 1)
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j < stride; j++) {
        const [x, y, z, b] = surface(i / nx, j / ny)
        this.pos.push(x, y, z)
        const color = rgb(b)
        this.col.push(color.r, color.g, color.b)
        if (i < nx && j < ny) {
          const a = n + i * stride + j,
            d = n + i * stride + ((j + 1) % stride)
          if (flip) this.index.push(a, d, a + stride, d, d + stride, a + stride)
          else this.index.push(a, a + stride, d, d, a + stride, d + stride)
        }
      }
  }
  ell([x, y, z]: Pt, [w, h, d]: Pt, col: Paint, n = 10, m = 10) {
    this.grid(
      n,
      m,
      (u, v) => {
        const a = v * tau,
          q = sin(PI * u)
        return [x - w * cos(PI * u), y + h * q * cos(a), z + d * q * sin(a), paint(col, u, a)]
      },
      true,
      true,
    )
  }
  // A swept, tapered tube. Transport its frame to prevent flips at bends.
  tube(path: (u: number) => Pt, r: number | ((u: number) => number), col: Paint, n = 10, m = 6) {
    let up = new V(0, 1, 0)
    const ax = new V(),
      p = new V(),
      d = new V(),
      b = new V()
    this.grid(
      n,
      m,
      (u, v) => {
        if (v === 0) {
          p.set(...path(u))
          ax.set(...path(Math.min(1, u + 0.005)))
            .sub(d.set(...path(Math.max(0, u - 0.005))))
            .normalize()
          if (abs(ax.dot(up)) > 0.999) up.set(0, 0, 1)
          b.crossVectors(ax, up).normalize()
          up.crossVectors(b, ax).normalize()
        }
        const radius = typeof r === 'number' ? r : r(u)
        d.copy(p)
          .addScaledVector(up, radius * cos(v * tau))
          .addScaledVector(b, radius * sin(v * tau))
        return [d.x, d.y, d.z, paint(col, u, v * tau)]
      },
      true,
      true,
    )
  }
  // Curved foils, defined by the leading and trailing edge at each section.
  fin(
    curve: (u: number) => [number, number, number, number],
    normal: Pt,
    thick: number,
    col: Paint,
    flip = false,
    n = 14,
  ) {
    this.grid(
      n,
      10,
      (u, v) => {
        const [a, b, y, z] = curve(u),
          t = v * tau,
          r = thick * sqrt(1 - u) * sin(t)
        return [
          lerp(a, b, (1 + cos(t)) * 0.5) + r * normal[0],
          y + r * normal[1],
          z + r * normal[2],
          paint(col, u, t),
        ]
      },
      flip,
      true,
    )
  }
  attach(g: Group, alpha = 1) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.col, 3))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    geo.boundingSphere!.radius *= 1.2
    const mat = new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      opacity: alpha,
      transparent: alpha < 1,
      depthWrite: alpha === 1,
    })
    const mesh = new Mesh(geo, mat)
    mesh.userData.rest = geo.attributes.position.array.slice()
    mesh.userData.bindNormals = geo.attributes.normal.array.slice()
    g.add(mesh)
  }
}

export function eye(s: Skin, x: number, y: number, z: number, k: number, iris: number) {
  const sign = Math.sign(z)
  s.ell([x, y, z], [k, k * 0.89, k * 0.57], 0x122331)
  s.ell([x, y, z + sign * k * 0.35], [0.76 * k, 0.68 * k, 0.37 * k], iris)
  s.ell([x, y, z + sign * k * 0.58], [k * 0.48, k * 0.55, k * 0.25], 0x030716)
  s.ell([x + k * 0.22, y + k * 0.29, z + sign * k * 0.78], [k * 0.13, k * 0.13, k * 0.07], 0xeaffff, 5, 6)
}

function manta(s: Skin) {
  const dark = 0x0a1b35,
    milk = 0xf1f8e8
  function edges(r: number) {
    const front =
      1.13 - 0.272 * r - 0.099 * r * r + 0.147 * sin(Math.min(1, r * 1.6) * PI * 0.85) * (1 - r / 3)
    const rear = -1.4 + 1.1 * r - 0.272 * r * r
    const mid = (front + rear) * 0.5
    const half = Math.max(0.004, front - rear) * 0.5 * smooth(3.002, 2.92, r)
    return { mid, half, h: (0.27 * exp(-2.1 * r * r) + 0.113 * (1 - r / 3)) * (0.98 + 0.02 * cos(r * 5)) }
  }
  function at(x: number, z: number, sign: number, dy: number): Pt {
    const { mid, half, h } = edges(abs(z))
    const q = (x - mid) / half
    return [x, sign * (h * sqrt(clamp(1 - q * q)) * (1 + q * 0.35) + dy), z]
  }
  s.grid(
    96,
    52,
    (u, v) => {
      const z = 6 * u - 3,
        r = abs(z),
        a = tau * v,
        q = cos(a),
        { mid, half, h } = edges(r)
      const x = mid + half * q,
        y = h * sin(a) * (1 + q * 0.35)
      const fleck = 0.08 * sin(26 * r + 19 * x) * sin(x * 24 - 7 * r)
      const stripe = 0.92 - abs((x - 0.73 + r * 0.36 + fleck) * 4) - abs(r - 0.82) * 0.87
      const collar = smooth(0.19, 0.46, r) * smooth(1.64, 1.14, r) * smooth(-0.24, 0.32, stripe)
      const edge = smooth(0.81, 0.995, abs(q))
      const back = mix(
        mix(dark, 0x34527a, r * 0.11 + 0.25 * q + 0.08 * sin(r * 13 + x * 8)),
        0xceebf2,
        collar,
      )
      const belly = mix(milk, 0x658da1, 0.45 * smooth(0.7, 3, r) + 0.14 * cos(x * 7))
      const color = mix(back, belly, smooth(0.04, -0.34, sin(a)))
      return [x, y, z, mix(color, 0x8fbdca, 0.42 * edge)]
    },
    true,
    true,
  )
  // Spotted dorsal surface and individual ventral identification markings.
  let seed = 82
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 124; i++) {
    const z = (rnd() - 0.5) * (i < 99 ? 4.65 : 1.25),
      top = i < 99 ? 1 : -1
    const { mid, half } = edges(abs(z)),
      x = mid + (rnd() * 1.46 - 0.75) * half
    const rad = (0.007 + 0.019 * rnd()) * (top === 1 ? 1 : 1.55)
    s.ell(at(x, z, top, 0.002), [rad, 0.009, rad * 0.85], top === 1 ? 0x88a9b9 : dark, 4, 5)
  }
  // Forward mouth slit and rolled cephalic lobes.
  s.ell([1.079, 0, 0], [0.13, 0.146, 0.54], dark, 14, 24)
  s.ell([1.18, -0.042, 0], [0.054, 0.072, 0.45], 0x020818, 10, 24)
  for (const sign of [-1, 1]) {
    s.tube(
      (u) => [1.231 - 0.11 * (2 * u - 1) ** 2, -0.052 + sign * 0.079 * sin(PI * u), u * 0.89 - 0.445],
      0.018,
      sign === 1 ? 0x547988 : milk,
      22,
    )
    s.ell([1.011, 0.033, sign * 0.49], [0.215, 0.138, 0.166], dark)
    eye(s, 1.063, 0.054, sign * 0.622, 0.081, 0x94bfc4)
    s.grid(
      18,
      20,
      (u, v) => {
        const a = tau * v,
          rad = 0.135 - 0.073 * u
        return [
          1.055 + 0.579 * u,
          0.001 - 0.124 * sin(u * PI * 0.96) + rad * sin(a) * 0.81,
          sign * (0.453 + 0.084 * sin(u * PI * 1.4) + rad * cos(a)),
          mix(dark, milk, smooth(0.32, -0.75, cos(a) + sin(a))),
        ]
      },
      sign < 0,
      true,
    )
    s.ell([1.62, -0.018, sign * 0.376], [0.059, 0.051, 0.063], 0x284664)
    for (let i = 0; i < 5; i++) {
      const slit = (u: number, dy: number): Pt =>
        at(0.585 - 0.146 * i - 0.095 * sin(PI * u), sign * (0.119 + u * (0.414 - 0.045 * i)), -1, dy)
      s.tube(
        (u) => slit(u, 0.002),
        (u) => 0.017 * sin(PI * u),
        0x263747,
        12,
      )
    }
    s.fin(
      (u) => [-1.02 - 0.37 * u, -0.75 - 0.64 * u, -0.035, sign * (0.086 + 0.32 * u)],
      [0, 1, 0],
      0.05,
      dark,
      sign > 0,
    )
  }
  s.fin(
    (u) => [-1.33 - 0.035 * u + 0.1 * sin(u * PI), -0.78 - 0.585 * u, 0.055 + 0.32 * u, 0],
    [0, 0, 1],
    0.053,
    dark,
    false,
  )
  s.tube(
    (u) => [-1.21 - 2.17 * u, -0.037 - 0.19 * u, 0],
    (u) => 0.045 * (1 - u) + 0.006,
    dark,
    27,
  )
}

function shark(s: Skin) {
  const back = 0x385169,
    belly = 0xeff3e3
  const body = (u: number) => {
    const r = 0.067 + 0.323 * pow(sin(u * PI * 0.77), 1.66)
    const w = r * smooth(1.005, 0.89, u) ** 0.38
    return { x: 3.15 * u - 1.44, w, h: w * (1 - 0.54 * smooth(0.73, 1, u)), y: 0.045 * sin(PI * u) }
  }
  s.grid(
    58,
    36,
    (u, v) => {
      const { x, w, h, y } = body(u),
        a = v * tau,
        q = cos(a)
      const line = q + 0.17 + 0.077 * sin(x * 4) + 0.012 * cos(52 * x)
      return [
        x,
        y + h * q,
        w * 0.88 * sin(a),
        mix(mix(back, 0x95abba, 1 - q), belly, smooth(0.049, -0.13, line)),
      ]
    },
    true,
    true,
  )
  const tip = (u: number) => mix(back, 0x142438, smooth(0.68, 0.925, u))
  s.fin(
    (u) => [-0.45 - 0.075 * u + 0.097 * sin(PI * u), 0.235 - 0.76 * u, 0.31 + 0.598 * u, 0],
    [0, 0, 1],
    0.075,
    tip,
    false,
  )
  s.fin((u) => [-1.178 - 0.09 * u, -0.926 - 0.342 * u, 0.085 + 0.148 * u, 0], [0, 0, 1], 0.032, back, false)
  for (const side of [-1, 1]) {
    s.fin(
      (u) => [
        0.078 - 0.658 * u + 0.083 * sin(PI * u),
        0.61 - 1.19 * u * u,
        -0.106 - 0.207 * u,
        side * (0.209 + 0.84 * u),
      ],
      [0, 1, 0],
      0.055,
      (u, t) => mix(tip(u), belly, smooth(0.15, -0.4, sin(t))),
      side > 0,
    )
    s.fin(
      (u) => [-0.85 - 0.184 * u, -0.55 - 0.484 * u, -0.124 - 0.12 * u, side * (0.127 + 0.192 * u)],
      [0, 1, 0],
      0.034,
      back,
      side > 0,
    )
    const length = side > 0 ? 0.72 : 0.447,
      reach = side > 0 ? 0.761 : 0.45
    s.fin(
      (u) => [
        -1.634 - reach * u + 0.13 * sin(PI * u),
        -1.265 - (0.369 + reach) * u,
        0.004 + side * length * u,
        0,
      ],
      [0, 0, 1],
      0.08,
      tip,
      side === -1,
    )
    eye(s, 1.32, 0.045, side * 0.289, 0.048, 0x93a49a)
    const surface = (x: number, dy: number, offset = 0): Pt => {
      const { w, h, y } = body((x + 1.44) / 3.15)
      return [x, y + h * dy, side * (w * 0.88 * sqrt(1 - dy * dy) + offset)]
    }
    for (let i = 0; i < 5; i++)
      s.tube(
        (u) => surface(0.636 + 0.062 * i + 0.024 * sin(u * PI), -0.42 + 0.81 * u, 0.002),
        (u) => 0.011 * sin(u * PI),
        0x293a48,
      )
    s.tube(
      (u) => surface(1.086 + 0.501 * u, -0.32 - 0.33 * u - 0.085 * sin(PI * u), 0.002),
      (u) => 0.014 * sin(u * PI),
      0x192236,
    )
    s.ell(surface(1.549, -0.24), [0.035, 0.013, 0.012], 0x1d2f38, 6, 6)
  }
}

function turtle(s: Skin) {
  const honey = 0xeab76c,
    bark = 0x4c2f1b,
    sand = 0xf2d689
  const plates = (a: number, b: number) => {
    const i = Math.floor(a),
      j = Math.floor(b)
    const p = Math.max(abs(a - i - 0.5), abs(b - j - 0.5))
    return mix(
      mix(bark, 0xaf7933, 0.47 + 0.37 * sin(i * 42 + j * 6) + 0.19 * cos(43 * p)),
      honey,
      smooth(0.36, 0.5, p),
    )
  }
  // Central row of shield scutes, costal plates and serrated marginal ring.
  s.grid(
    32,
    104,
    (u, v) => {
      const a = tau * v,
        r = sin(u * PI * 0.5),
        q = cos(a)
      const fringe = smooth(0.945, 1, r),
        k = r * (1 + 0.012 * fringe * sin(a * 26))
      const x = -0.085 + 0.542 * k * q,
        z = 0.413 * k * sin(a) * (1 + 0.147 * q)
      const y = 0.204 * cos(u * PI * 0.5) + 0.025 + 0.008 * fringe * sin(26 * a)
      const pigment =
        u < 0.344
          ? plates((x + 0.333) * 9, (z + 0.31) * 1.6)
          : u < 0.689
            ? plates(0.5 + v * 10, (u - 0.344) * 2.9)
            : plates(v * 26, (u - 0.689) * 3.21)
      return [x, y, z, mix(pigment, sand, smooth(0.94, 1, u))]
    },
    true,
    true,
  )
  s.ell(
    [-0.06, 0.022, 0],
    [0.527, 0.141, 0.4],
    (u, a) => mix(sand, 0xb17b3e, 0.42 + 0.23 * cos(8 * a + 15 * u)),
    24,
    28,
  )
  const scales = (u: number, a: number) =>
    mix(0x564927, sand, pow(abs(cos(a * 4 + sin(u * 23)) * sin(u * 26)), 0.54))
  s.ell([0.415, 0.012, 0], [0.231, 0.109, 0.112], scales, 18, 18)
  s.ell([0.613, 0.048, 0], [0.176, 0.13, 0.137], scales, 22, 26)
  s.ell([0.687, 0.003, 0], [0.11, 0.071, 0.104], sand)
  s.ell([-0.555, -0.015, 0], [0.148, 0.049, 0.053], honey)
  for (const side of [-1, 1]) {
    eye(s, 0.671, 0.078, side * 0.119, 0.038, 0xdda85e)
    s.tube((u) => [0.685 + u * 0.113, 0.002 + 0.02 * u * u, side * 0.103 * sqrt(1 - u * u)], 0.004, bark)
    s.ell([0.768, 0.078, side * 0.032], [0.009, 0.008, 0.008], bark, 5, 6)
    s.fin(
      (u) => [
        0.089 - 0.418 * u * u,
        0.349 - 0.678 * u * u + 0.045 * sin(PI * u),
        -0.043 - 0.145 * u * u,
        side * (0.182 + 0.69 * u),
      ],
      [0, 1, 0],
      0.062,
      scales,
      side > 0,
      26,
    )
    s.fin(
      (u) => [-0.438 - 0.218 * u, -0.241 - 0.415 * u, -0.032 - 0.07 * u, side * (0.144 + 0.223 * u)],
      [0, 1, 0],
      0.05,
      scales,
      side > 0,
    )
  }
}

function jelly(s: Skin, g: Group) {
  const bell = new Skin()
  bell.grid(
    18,
    60,
    (u, v) => {
      const a = tau * v,
        r = 0.407 * sin(u * 1.82) * (1 + 0.022 * cos(12 * a) * u)
      const col = mix(0x9a6ef9, 0x78fff9, 0.3 + 0.43 * cos(a * 12) + 0.29 * sin(13 * u))
      return [r * cos(a), 0.29 * cos(u * 1.82) + 0.015 * sin(a * 12) * u, r * sin(a), col]
    },
    true,
    true,
  )
  bell.attach(g, 0.47)
  const ice = 0x8cfaff
  s.tube(
    (u) => [0.396 * cos(tau * u), -0.071 + 0.015 * sin(tau * u * 12), 0.396 * sin(tau * u)],
    0.009,
    ice,
    84,
    5,
  )
  for (let i = 0; i < 4; i++) {
    const a = i * PI * 0.5
    s.tube(
      (u) => [
        0.107 * cos(a) + 0.077 * cos(tau * u),
        0.169 + 0.023 * sin(tau * u),
        0.107 * sin(a) + 0.077 * sin(tau * u),
      ],
      0.02,
      0xffbeff,
      14,
    )
    s.tube(
      (u) => [0.106 * cos(a + 6 * u), 0.15 - 0.84 * u, 0.106 * sin(a + 6 * u)],
      (u) => (0.074 + 0.018 * cos(u * 53)) * (1 - u),
      (u) => mix(0xff9cf9, ice, u),
      24,
    )
  }
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18,
      l = 0.47 + 0.31 * (1 + sin(3.81 * i))
    s.tube(
      (u) => {
        const r = 0.386 - 0.215 * u + 0.041 * sin(12 * u + a)
        return [cos(a) * r, -0.06 - l * u, r * sin(a)]
      },
      (u) => 0.011 - 0.009 * u,
      (u) => mix(ice, 0xa977ee, u),
      13,
      4,
    )
  }
}

export function animal(kind: string): Group {
  const group = new Group(),
    s = new Skin()
  group.userData.species = kind
  if (kind === 'manta') manta(s)
  else if (kind === 'shark') shark(s)
  else if (kind === 'turtle') turtle(s)
  else if (kind === 'jelly') jelly(s, group)
  else throw Error('Unknown species ' + kind)
  s.attach(group)
  return group
}

// Deformation always starts from the immutable bind pose. Wing angles lag
// along the span so the crest travels outwards during each downstroke.
export function animateAnimal(group: Group, time: number): void {
  const kind = group.userData.species
  for (const child of group.children) {
    const mesh = child as Mesh,
      rest = mesh.userData.rest as Float32Array
    if (!rest) continue
    const geo = mesh.geometry,
      attr = geo.attributes.position,
      p = attr.array
    const normals = geo.attributes.normal,
      nn = normals.array,
      bind = mesh.userData.bindNormals as Float32Array
    // Rotate bind normals analytically, keeping the rigid head and torso intact.
    if (kind === 'manta' || kind === 'turtle') {
      const ray = kind === 'manta'
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2],
          r = abs(z)
        const d = r - (ray ? 0.505 : 0.292)
        if (d <= 0) {
          if (ray && x < -1) p[i + 2] = z + 0.073 * (-1 - x) * sin(1.63 * time + x * 1.8)
          continue
        }
        const t = ray ? time * 1.63 - 0.61 * d + 0.25 * x : time * 2.3 - r * 0.94
        const a = ray
          ? d * (0.241 * sin(t) + 0.033)
          : 0.94 * sin(t) * smooth(0, 0.222, d) * smooth(-0.45, -0.245, x)
        const ca = cos(a),
          sa = sin(a),
          sign = Math.sign(z)
        p[i + 1] = y * ca + d * sa
        p[i + 2] = z + sign * (d * (ca - 1) - y * sa)
        if (!ray) p[i] = x + 0.17 * d * cos(t)
        const tilt = ray ? a + Math.atan(d * (0.241 * sin(t) + 0.033 - 0.147 * d * cos(t))) : a
        const cn = cos(tilt),
          sn = sign * sin(tilt)
        nn[i + 1] = bind[i + 1] * cn + bind[i + 2] * sn
        nn[i + 2] = bind[i + 2] * cn - bind[i + 1] * sn
      }
    } else if (kind === 'shark') {
      const shift = 0.03 * sin(time * 4.17 + 0.9)
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          z = rest[i + 2]
        if (x >= 0.6) {
          p[i + 2] = z + shift
          continue
        }
        const q = clamp((0.6 - x) / 2.72),
          t = time * 4.17 + x * 0.92
        const a = 0.19 * q * sin(t),
          ca = cos(a),
          sa = sin(a)
        p[i] = x + (x - 0.6) * (ca - 1) + z * sa
        p[i + 2] = z * ca + (0.6 - x) * sa + shift
        const tilt = 2 * a + 0.175 * q * (x - 0.6) * cos(t),
          cn = cos(tilt),
          sn = sin(tilt)
        nn[i] = bind[i] * cn + bind[i + 2] * sn
        nn[i + 2] = bind[i + 2] * cn - bind[i] * sn
      }
    } else {
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2]
        const q = Math.max(0, -y),
          pulse = 0.111 * sin(time * 3.34 + 2 * y),
          f = 1 + pulse * clamp(1 - q * 2)
        p[i] = x * f + q * 0.145 * sin(time * 2 + 5 * y)
        p[i + 1] = y * (1 - 0.53 * pulse)
        p[i + 2] = z * f + q * 0.082 * cos(time * 2 + 6 * y + 5 * x)
      }
    }
    attr.needsUpdate = true
    if (kind !== 'jelly') normals.needsUpdate = true
  }
}
