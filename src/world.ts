import { trails } from './trailStops.ts'
import { keepClear, vaultArea } from './vaults.ts'
import * as T from 'three'
import { V, clamp, smooth, noise, cos, sin, range, rand, pick, tau, pi, surface } from './ocean.ts'

import { deepFloor } from './trench.ts'
type P = T.Vector3
export function floor(x: number, z: number): number {
  if (z <= -94) return deepFloor(x, z)
  const drop = smooth(-12, -53, z + 3 * sin(x * 0.2)),
    west = smooth(-12, -34, x)
  const f = -9.55 - 16.7 * drop - 6 * west * (1 - drop)
  const rolling =
    (noise(x * 0.074, z * 0.071) - 0.5) * 2.6 +
    (noise(x * 0.23, z * 0.23) - 0.5) * 0.68 +
    0.09 * sin(0.8 * x + 1.8 * z)
  const flat = Math.max(
    1 - smooth(8, 17, Math.hypot(x - 19, (z + 28) * 1.9)),
    1 - smooth(12, 18, Math.hypot(x + 5, z + 58)),
  )
  const local = f * (1 - flat) + (z < -42 ? -26.25 : -15.4) * flat + rolling * (1 - 0.84 * flat)
  // Two breaks in the slope carve a broad shelf and a vertical chimney.
  if (Math.abs(x - 26) < 16 && Math.abs(z + 58) < 17) {
    const r = Math.hypot(x - 26, (z + 58) * 0.94),
      a = Math.atan2(z + 58, x - 26)
    const edge = r + 0.62 * sin(5 * a) + 0.33 * sin(9 * a) + 0.27 * sin(z * 2 + x)
    return local - 13 * smooth(13, 10.1, edge) - 37 * smooth(9.4, 5.7, edge) - 3 * smooth(6, 3, r)
  }
  return z >= -76 ? local : T.MathUtils.lerp(local, deepFloor(x, z), smooth(-76, -94, z))
}
type Rock = { x: number; y: number; z: number; w: number; h: number; d: number }
export const rocks: Rock[] = [],
  boxes: T.Box3[] = []
export const pipes: T.Line3[] = []
// Broad phase shared by the fish and swim physics. Preserve insertion order.
const cells = new Map<number, Rock[]>(),
  empty: Rock[] = []
let indexed = -1
export function invalidateRocks() {
  indexed = -1
}
export function neighborhood(x: number, z: number, radius = 0) {
  if (radius > 2) return rocks
  if (indexed !== rocks.length) {
    cells.clear()
    for (const a of rocks) {
      const dx = a.w * 1.14 + 2,
        dz = a.d * 1.14 + 2
      for (let i = Math.floor((a.x - dx) / 10); i <= Math.floor((a.x + dx) / 10); i++)
        for (let j = Math.floor((a.z - dz) / 10); j <= Math.floor((a.z + dz) / 10); j++) {
          const key = i * 256 + j
          let bucket = cells.get(key)
          if (!bucket) cells.set(key, (bucket = []))
          bucket.push(a)
        }
    }
    indexed = rocks.length
  }
  return cells.get(Math.floor(x / 10) * 256 + Math.floor(z / 10)) ?? empty
}
const closest = new T.Vector3()
export const eyeRadius = 0.39
export function resolve(p: P, r = eyeRadius) {
  p.x = clamp(p.x, -110, p.z <= -92 && p.z >= -248 ? 222 : 110)
  if (p.x > 110) p.z = clamp(p.z, -237, -103)
  p.z = clamp(p.z, -920, 39)
  for (let i = 0; i < 2; i++) {
    for (const a of neighborhood(p.x, p.z, r)) {
      if (Math.abs(p.x - a.x) > a.w * 1.14 + r || Math.abs(p.z - a.z) > a.d * 1.14 + r) continue
      const x = (p.x - a.x) / (a.w * 1.055 + r),
        y = (p.y - a.y) / (a.h * 1.04 + r),
        z = (p.z - a.z) / (a.d * 1.055 + r)
      const l = Math.sqrt(x * x + y * y + z * z)
      if (l < 1) {
        const q = 1 / (l || 0.01)
        p.set(a.x + (p.x - a.x) * q, a.y + (p.y - a.y) * q, a.z + (p.z - a.z) * q)
      }
    }
    for (const b of boxes) {
      if (!b.containsPoint(p)) continue
      let best = Infinity,
        axis: 'x' | 'y' | 'z' = 'x',
        v = 0
      for (const k of ['x', 'y', 'z'] as const)
        for (const edge of [b.min, b.max]) {
          if (Math.abs(p[k] - edge[k]) < best) {
            best = Math.abs(p[k] - edge[k])
            axis = k
            v = edge[k]
          }
        }
      p[axis] = v
    }
    for (const pipe of pipes) {
      pipe.closestPointToPoint(p, true, closest)
      const d = closest.distanceTo(p)
      if (d < 1.31 + r) {
        if (d < 0.001) p.y += 1.32 + r
        else
          p.sub(closest)
            .multiplyScalar((1.32 + r) / d)
            .add(closest)
      }
    }
    keepClear(p, r)
    p.y = clamp(p.y, floor(p.x, p.z) + r + 0.11, -0.28)
  }
}
const mats = new Map<string, T.ShaderMaterial>()
export class Batch {
  // Distant scenery uses fewer rings with shared vertex data.
  coarse: number[] = []
  constructor(
    private lod = false,
    private textureCoords = true,
  ) {}
  positions: number[] = []
  colors: number[] = []
  indices: number[] = []
  uv: number[] = []
  point(x: number, y: number, z: number, c: T.Color, k = 1, s = 0) {
    this.positions.push(x, y, z)
    this.colors.push(c.r * k, c.g * k, c.b * k)
    if (this.textureCoords) this.uv.push(s, 0)
    return this.positions.length / 3 - 1
  }
  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d)
  }
  // Rows of an indexed parametric surface. Duplicate only across sharp seams.
  grid(cols: number, rows: number, fn: (u: number, v: number, i: number, j: number) => void, loop = true) {
    const count = cols + (loop ? 0 : 1)
    if (this.lod) {
      const first = this.positions.length / 3
      const step = cols >= 7 ? 2 : 1,
        stride = rows === 5 && cols === 7 ? 1 : 2
      for (let j = 0; j < rows; j += stride) {
        const a = first + j * count,
          b = first + Math.min(j + stride, rows) * count
        if (rows === 1 && loop && cols <= 4) {
          const end = cols === 4 ? 2 : 1
          this.coarse.push(b, b + end, a + end, b, a + end, a)
          continue
        }
        for (let i = 0; i < cols; i += step) {
          const k = i + step >= cols ? (loop ? 0 : cols) : i + step
          this.coarse.push(b + i, b + k, a + k, b + i, a + k, a + i)
        }
      }
    }
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < count; i++) {
        const a = this.positions.length / 3
        fn(i / cols, j / rows, i, j)
        if (j && i < cols) {
          const b = i + 1 === count ? a - i : a + 1
          this.quad(a, b, b - count, a - count)
        }
      }
  }
  mesh(kind: string) {
    const g = new T.BufferGeometry()
    for (let [k, arr, size] of [
      ['position', this.positions, 3],
      ['color', this.colors, 3],
      ['uv', this.uv, 2],
    ] as const)
      if (arr.length) g.setAttribute(k, new T.Float32BufferAttribute(arr, size))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    if (!mats.has(kind)) mats.set(kind, surface(kind))
    const m = new T.Mesh(g, mats.get(kind))
    if (this.coarse.length) {
      const proxy = new T.BufferGeometry()
      for (const [name, attr] of Object.entries(g.attributes)) proxy.setAttribute(name, attr)
      proxy.setIndex(this.coarse)
      proxy.boundingSphere = g.boundingSphere
      m.userData.near = g
      m.userData.far = proxy
    }
    return m
  }
}
const batches = new Map<string, Batch>()
let terrain: T.Scene
export const reefMeshes: T.Mesh[] = []
function flush(key: string, b: Batch) {
  if (!b.positions.length) return
  const m = b.mesh(key.split(':')[0])
  m.userData.chunk = true
  if (key.startsWith('REEF:')) reefMeshes.push(m)
  terrain.add(m)
}
function batch(type: string, x: number, z: number) {
  const scale = type === 'REEF' ? 4.5 : 9
  const key = type + ':' + Math.floor(x / scale) + ':' + Math.floor(z / scale)
  const existing = batches.get(key)
  if (existing && existing.positions.length > 78000) {
    flush(key, existing)
    batches.delete(key)
  }
  if (!batches.has(key)) batches.set(key, new Batch(type !== 'SAND', type === 'SWAY'))
  return batches.get(key)!
}
const perches: P[] = []
function rock(x: number, y: number, z: number, w: number, h: number, d: number, plant = true) {
  const b = batch('STONE', x, z),
    a = { x, y, z, w, h, d },
    s = rand() * 66,
    large = w > 1
  if (w > 0.43) rocks.push(a)
  const c = new T.Color(pick(['#516163', '#445655', '#354552', '#475354', '#4a5961', '#4e6762', '#3d5256']))
  const profile = (u: number, v: number) => {
    let ny = cos(v * pi),
      l = sin(v * pi),
      nx = cos(tau * u) * l,
      nz = sin(tau * u) * l
    const n =
      0.85 + 0.24 * noise(nx * 2 + ny * 3 + s, nz * 2 + ny * 1.7) + 0.12 * noise(nx * 6 - nz * 3, ny * 7 + s)
    let r = n * Math.pow(l, 0.79)
    return new V(
      x + w * (r * cos(tau * u) + 0.07 * ny),
      y + h * (ny * n + 0.06 * sin(nx * 3 + s) * nz),
      z + d * r * sin(tau * u),
    )
  }
  b.grid(large ? 16 : 7, large ? 11 : 5, (u, v) => {
    let pt = profile(u, v)
    b.point(pt.x, pt.y, pt.z, c, range(0.63, 1.11) * (0.42 + 0.66 * (1 - v)))
  })
  if (plant && w > 0.68 && y + h < -0.65) {
    const count = Math.min(22, Math.floor(3 * w * d) + 2)
    for (let i = 0; i < count; i++) {
      let pt = profile(rand(), range(0.04, 0.405))
      pt.y -= 0.06
      if (pt.y > floor(pt.x, pt.z) + 0.02 && pt.y < -0.86) perches.push(pt)
    }
  }
}
function mound(x: number, z: number, w: number, h: number, d: number) {
  let y = floor(x, z)
  rock(x, y + 0.06, z, w, h, d)
  for (let i = 0; i < 7; i++) {
    const t = i * 2.4,
      r = range(0.7, 1.1),
      a = x + w * r * cos(t),
      b = z + d * r * sin(t),
      k = range(0.24, 0.56)
    rock(a, floor(a, b), b, w * k, h * k, d * k)
  }
}
function landscape() {
  // Negative Z leads offshore. Leave a sand passage between the reef spurs.
  for (let [x, z, w, h, d] of [
    [-5.9, 6, 3.85, 2.92, 3.9],
    [5.8, 6, 3.45, 2.62, 3.2],
    [-9, 1, 4.1, 5.05, 4.4],
    [9, -2, 4.75, 4.2, 4.9],
    [-13, -8, 4.5, 6.8, 5.2],
    [13, -12, 4.4, 7, 6],
    [4.6, -15, 3.9, 2.15, 4.1],
    [-5, 14, 3.3, 2.1, 4],
    [6.4, 17, 4, 3.5, 4.6],
    [-6, 24, 4, 3.1, 4],
    [0, 32, 6, 2, 3],
    [17, 8, 4.1, 6.8, 4],
    [23, 3, 5, 4.2, 6],
    [-19, 12, 5.2, 7.3, 4],
    [26, -12, 6, 5, 5],
    [-12, -24, 4, 8, 6],
    [-22, -23, 5, 10, 8],
    [1, -28, 3, 5, 4],
    [34, -20, 6, 10, 8],
    [15, -45, 4, 9, 4],
    [-15, -43, 5, 10, 4],
    [6, -38, 3, 4, 3],
    [-23, -56, 6, 12, 6],
    [12, -61, 4, 14, 5],
    [-12, -72, 7, 11, 5],
    [3, -73, 8, 7, 5],
  ])
    mound(x, z, w, h, d)
  // Broken arch
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * pi,
      x = -3.7 + 5.7 * cos(t),
      z = -13 + sin(3 * t) * 0.68
    rock(x, -9.1 + 6.55 * sin(t), z, range(1.55, 2.12), range(1.15, 1.73), range(2.1, 3))
  }
  // Grotto with two entrances
  for (let i = 0; i < 8; i++) {
    let x = -22 - i * 2.65,
      y = floor(x, -2)
    for (let s of [-1, 1]) rock(x, y + 2.7, -2 + s * 5.7, 3.75, 6.6, 3.2)
    rock(x, y + 6.15, -2, 3.66, 2.43, 5.66)
  }
  for (let i = 0; i < 122; i++) {
    const x = range(-68, 68),
      z = range(-96, 53)
    if ((Math.abs(x) < 34 && z > -72 && z < 31) || (x < -15 && Math.abs(z + 2) < 10)) continue
    const w = range(2, 7)
    // Consume the height, roughness seed and colour even when omitting a rock.
    // This preserves the existing seeded reef and resource positions.
    if (vaultArea(x, z, w + 5)) {
      rand()
      rand()
      rand()
      continue
    }
    rock(x, floor(x, z), z, w, range(2, Math.min(17, -floor(x, z) - 0.9)), w * 1.25, false)
  }
  for (let i = 0; i < 1100; i++) {
    let x = range(-39, 39),
      z = range(-63, 30),
      r = range(0.06, 0.58)
    if (Math.abs(x) < 2.5 && z > 0) r *= 0.5
    rock(x, floor(x, z), z, r, r * range(0.35, 0.92), r * 1.24, false)
  }
}
function sand() {
  const c = new T.Color('#d1ceac')
  for (let x = -154; x < 154; x += 14)
    for (let z = -92; z < 90; z += 14) {
      const b = batch('SAND', x, z),
        n = x >= 0 && x <= 42 && z >= -78 && z <= -36 ? 48 : Math.abs(x) < 42 && z > -74 && z < 30 ? 32 : 12
      const near = rocks.filter(
        (a) => a.x > x - a.w - 8 && a.x < x + 22 + a.w && a.z > z - 8 - a.d && a.z < z + 22 + a.d,
      )
      b.grid(
        n,
        n,
        (u, v) => {
          const a = x + 14 * u,
            d = z + 14 * v,
            y = floor(a, d)
          let ao = 1
          for (const r of near) {
            const dx = (r.x - a) / (r.w + 0.35),
              dz = (r.z - d) / (r.d + 0.35)
            ao = Math.min(ao, clamp((dx * dx + dz * dz - 0.35) * 0.49, 0.12, 1))
            const k = clamp((r.y - y + r.h) * 0.62, 0, 7)
            ao = Math.min(
              ao,
              clamp(((dx - (0.46 * k) / r.w) ** 2 + (dz + (0.49 * k) / r.d) ** 2) * 0.6, 0.23, 1),
            )
          }
          b.point(a, y, d, c, ao * (0.76 + 0.32 * noise(a * 0.63, d * 0.69)))
        },
        false,
      )
    }
}
function branch(
  b: Batch,
  o: P,
  dir: P,
  r: number,
  len: number,
  c: T.Color,
  depth: number,
  flat: boolean,
  scale: number,
) {
  const end = o.clone().addScaledVector(dir, len),
    a = new V(-dir.y, dir.x, 0).normalize(),
    d = new V().crossVectors(dir, a)
  const endCol = c.clone().lerp(new T.Color('#ffdec4'), depth <= 1 ? 0.27 : 0.035)
  b.grid(4, 1, (u, v) => {
    let k = r * (v ? (depth ? 0.72 : 0.32) : 1),
      co = k * cos(u * tau),
      si = k * sin(u * tau),
      p = v ? end : o
    b.point(
      p.x + a.x * co + d.x * si,
      p.y + a.y * co + d.y * si,
      p.z + a.z * co + d.z * si,
      v ? endCol : c,
      1,
      scale * (1 - depth / 6) * 0.15,
    )
  })
  if (depth <= 0) return
  for (let i = 0; i < 2; i++) {
    let n = dir.clone()
    n.x += range(0.22, 0.82) * (i === 0 ? -1 : 1)
    n.z += range(-1, 1) * (flat ? 0.16 : 0.81)
    n.y += range(-0.46, 0.6)
    n.y = Math.max(0.08, n.y)
    n.normalize()
    branch(b, end, n, r * 0.73, len * range(0.63, 1.02), depth === 1 ? endCol : c, depth - 1, flat, scale)
  }
}
function plate(b: Batch, o: P, size: number, c: T.Color) {
  const a = rand() * tau
  for (let k = 0; k < 5; k++) {
    const t = k * 2.4 + a,
      r = size * range(0.27, 0.55) * (1 - 0.07 * k),
      x = o.x + cos(t) * size * 0.26,
      z = o.z + sin(t) * size * 0.26
    b.grid(14, 4, (u, v, i, j) => {
      const ang = u * tau,
        edge = sin(ang * 5 + t) * 0.07 + sin(ang * 9) * 0.03
      const l = r * [0.01, 0.51, 1, 0.92, 0.01][j] * (1 + edge)
      const y =
        o.y + size * (k * 0.085) + r * ([-0.18, 0.02, 0.21, 0.27, 0.055][j] + edge + 0.23 * sin(ang + a))
      b.point(
        x + cos(ang) * l,
        y,
        z + sin(ang) * l,
        j === 2 ? c.clone().lerp(new T.Color('#fff2b4'), 0.45) : c,
        [0.14, 0.35, 1, 1, 0.59][j],
      )
    })
  }
}
function tubes(b: Batch, p: P, size: number, c: T.Color) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = size * range(0.056, 0.118),
      d = size * 0.093 * Math.sqrt(i),
      h = size * range(0.29, 0.92)
    b.grid(7, 5, (u, v, k, j) => {
      const l = r * [1.35, 0.89, 1.11, 1.09, 0.8, 0.47][j] * range(0.89, 1.1)
      const s = d * (1 + 0.73 * v)
      b.point(
        p.x + s * cos(a) + cos(tau * u) * l,
        p.y + h * [-0.13, 0.5, 0.93, 1, 0.95, 0.46][j] + 0.024 * cos(u * tau),
        p.z + s * sin(a) + sin(tau * u) * l,
        c,
        [0.22, 0.72, 1, 1.9, 0.48, 0.04][j],
      )
    })
  }
}
// Leave a clear channel between each lookout and its animal, including the
// full sway of tall blades. Preserve the seeded plant count and reef layout.
const sightlines = Object.values(trails)
  .flat()
  .map(({ view, point }) => new T.Line3(view, point))
const nearest = new V()
function grass(p: P, size: number, kelp = false) {
  if (kelp) {
    for (const segment of sightlines) {
      segment.closestPointToPoint(p, true, nearest)
      const lateral = Math.hypot(nearest.x - p.x, nearest.z - p.z)
      const reach = 2.15 + size * 0.42
      if (lateral > reach) continue
      const clear = Math.min(segment.start.y, segment.end.y) - p.y - 2
      size = Math.min(size, Math.max(0.55, clear))
    }
  }
  const b = batch('SWAY', p.x, p.z)
  const c = new T.Color(
    pick(kelp ? ['#739837', '#607f2b', '#468762'] : ['#319468', '#93b344', '#388166', '#577b35']),
  )
  for (let k = 0; k < (kelp ? 7 : 10); k++) {
    const t = rand() * tau,
      h = range(0.43, 1) * size,
      r = range(0.07, 0.36),
      w = range(0.018, 0.061) * (kelp ? 2.5 : 1)
    b.grid(
      1,
      kelp ? 10 : 3,
      (u, v) => {
        const width = (u - 0.5) * w * 2 * (0.24 + sin(v * pi * 0.87)) * (1 - 0.84 * v ** 9)
        const d = r + v * v * 0.23 * h
        b.point(
          p.x + d * cos(t) + width * sin(t) + 0.07 * h * sin(v * 8 + t),
          p.y - 0.09 + v * h,
          p.z + d * sin(t) + width * cos(t + 1.2 * v) + 0.055 * h * cos(t + v * 7),
          c,
          0.17 + v * 1.15,
          v * h * 0.54,
        )
      },
      false,
    )
  }
}
export function world(scene: T.Scene) {
  terrain = scene
  landscape()
  sand()
  // Release the large temporary sand arrays before growing any of the coral.
  for (const [key, b] of batches)
    if (key.startsWith('SAND:')) {
      flush(key, b)
      batches.delete(key)
    }
  const warm = ['#f3784c', '#fa5354', '#e9516b', '#f38d29', '#c85587', '#ffbc55', '#df657a']
  for (let p of perches) {
    let deep = p.y < -17,
      k = rand(),
      s = range(0.42, 1.42)
    if (Math.abs(p.x) > 28 || p.z < -35) s *= 1.55
    if (
      rand() < 0.36 ||
      p.z < -80 ||
      rocks.some(
        (a) =>
          Math.abs(a.x - p.x) < a.w &&
          ((a.x - p.x) / a.w) ** 2 + ((a.z - p.z) / a.d) ** 2 + ((a.y - p.y) / a.h) ** 2 < 0.84,
      )
    )
      continue
    const c = new T.Color(pick(deep ? ['#26e1d3', '#8b5cf6', '#1bafea', '#fd78db'] : warm))
    const b = batch(deep ? 'GLOW' : 'REEF', p.x, p.z)
    if (k < 0.29) plate(b, p, s, c)
    else if (k < 0.46) tubes(b, p, s, !deep && rand() < 0.5 ? new T.Color('#9f68d1') : c)
    else if (k < 0.8)
      branch(
        b,
        p,
        new V(range(-0.31, 0.31), 1, 0).normalize(),
        s * 0.055,
        s * 0.32,
        c,
        k < 0.62 ? 4 : 5,
        k > 0.62,
        s,
      )
    else grass(p, s * 1.29)
  }
  for (let i = 0; i < 1650; i++) {
    const x = range(-35, 35),
      z = range(-46, 31)
    if (
      (Math.abs(x + 2) < 2.65 && z > 0) ||
      noise(x * 0.31, z * 0.36) < 0.42 ||
      Math.hypot(x + 5, z + 58) < 10
    )
      continue
    grass(new V(x, floor(x, z), z), range(0.32, 1.12))
  }
  for (let i = 0; i < 158; i++) {
    const x = pick([-1, 1]) * range(7, 31),
      z = range(-19, 25)
    if (x < -20 && Math.abs(z) < 9) continue
    grass(new V(x, floor(x, z), z), range(2.8, 8.9) * (x < -14 && Math.abs(z + 2) < 5 ? 0.16 : 1), true)
  }
  // Sun-facing colony terraces and crinoid gardens in the nursery
  for (let a of rocks) {
    if (a.w < 1.3 || Math.abs(a.x) > 12 || a.z < -8 || a.z > 16) continue
    for (let k = 0; k < a.w * 8; k++) {
      const t = rand() * tau,
        y = range(0.4, 1),
        l = Math.pow(1 - y * y, 0.42)
      const p = new V(a.x + a.w * l * cos(t), a.y + a.h * y - 0.11, a.z + a.d * l * sin(t))
      if (p.y < floor(p.x, p.z) || p.y > -0.9) continue
      const b = batch('REEF', p.x, p.z),
        s = range(0.47, 1.09),
        c = new T.Color(pick(['#ff9c22', '#eb5069', '#ef6e43', '#fc825e', '#d7406e', '#f7ac55']))
      const f = rand()
      if (f < 0.29) plate(b, p, s, c)
      else if (f < 0.42) tubes(b, p, s, c)
      else if (f < 0.72) {
        for (let j = 0; j < 4; j++)
          branch(
            b,
            p,
            new V(range(-1, 1), range(0.38, 1), range(-0.7, 0.7)).normalize(),
            s * 0.043,
            s * 0.33,
            c,
            3,
            false,
            s,
          )
      } else grass(p, s)
    }
  }
  // Gorgonians: subdivisions split the curved veins into sprays of fine tips.
  function fan(p: P, height: number, angle: number, c: T.Color, deep = false) {
    const b = batch(deep ? 'GLOW' : 'REEF', p.x, p.z)
    function fork(x: number, y: number, theta: number, l: number, depth: number) {
      const dx = sin(theta) * l,
        dy = cos(theta) * l
      const offset = sin(4 * y + 2 * x) * 0.085
      const w = l * (0.044 + 0.014 * depth)
      b.grid(3, 1, (u, v) => {
        const r = w * (v ? 0.75 : 1),
          z = (v ? sin(4 * (y + dy) + 2 * (x + dx)) * 0.085 : offset) + r * sin(tau * u),
          a = x + dx * v + r * cos(tau * u),
          h = y + dy * v
        b.point(
          p.x + cos(angle) * a + sin(angle) * z,
          p.y + h,
          p.z + sin(angle) * a - cos(angle) * z,
          c,
          0.3 + (0.77 * h) / height + 0.16 * (7 - depth),
        )
      })
      if (depth > 0) {
        const a = theta * 0.82
        fork(x + dx, y + dy, a + range(0.17, 0.64), l * range(0.65, 0.89), depth - 1)
        fork(x + dx, y + dy, a - range(0.17, 0.64), l * range(0.65, 0.89), depth - 1)
      }
    }
    for (let i = -2; i <= 2; i++) fork(0, 0, i * 0.55, height * 0.285, 5)
  }
  fan(new V(-4.06, -6.98, 7.24), 1.87, 0.36, new T.Color('#fa5142'))
  fan(new V(4.5, -7.11, 6.4), 1.77, -0.7, new T.Color('#f23266'))
  fan(new V(-2.3, -8.44, 6.4), 1.14, 0.17, new T.Color('#ffad23'))
  for (let k = 0; k < 52; k++) {
    const x = range(-40, -21),
      z = -2 + pick([-1, 1]) * range(1.25, 2.78),
      p = new V(x, floor(x, z) - 0.03, z)
    const c = new T.Color(pick(['#8544ff', '#186cff', '#29dac3', '#ac38ec']))
    if (k % 6 === 0) fan(p, range(0.72, 1.5), 1.4, c, true)
    else if (k % 2) tubes(batch('GLOW', x, z), p, range(0.28, 0.89), c)
    else plate(batch('GLOW', x, z), p, range(0.37, 0.92), c)
  }
  // The reef grows in two banks outside the Tidewatch viewports.
  for (let i = 0; i < 28; i++) {
    const x = 69 + i * 1.34,
      z = -6 + Math.cos(i * 0.49) * 3,
      h = 1.4 + sin(i * 5) * 0.75
    rock(x, floor(x, z), z, 1.55, h, 1.67, false)
    const p = new V(x, floor(x, z) + h * 0.91, z)
    const color = new T.Color(warm[i % warm.length])
    if (i % 3 === 0) fan(p, 2.1, i * 0.77, color)
    else tubes(batch('REEF', x, z), p, 1.3, color)
    for (let j = 0; j < 5; j++) {
      const k = x + cos(j),
        l = z + 2 + sin(j)
      grass(new V(k, floor(k, l), l), 1.4)
    }
  }
  // Leave a navigable channel down the middle of the launch reef.
  for (const side of [-1, 1])
    for (let i = 0; i < 11; i++) {
      const x = 98 + side * (5.9 + 1.9 * cos(i * 0.82)),
        z = 17 + 1.63 * i
      const y = floor(x, z),
        h = 1.65 + 0.92 * sin(i * 2 + side) + 0.93 * sin(i * 0.52) ** 2
      rock(x, y, z, 2, h, 2.12, false)
      const p = new V(x, y + 0.91 * h, z)
      const color = new T.Color(warm[(i + 1 + side) % warm.length])
      if (i % 3 === 0) fan(p, 2.2, 0.37 * side, color)
      else tubes(batch('REEF', x, z), p, 1.33, color)
      for (let j = 0; j < 4; j++) {
        const a = x - side * (1.75 + rand()),
          b = z + 2 * rand() - 1
        grass(new V(a, floor(a, b), b), range(0.6, 1.55))
      }
      if (i % 2) grass(new V(x + side * 2.2, floor(x + side * 2.2, z), z), range(3, 6.2), true)
    }
  for (let i = 0; i < 37; i++) {
    const a = 2.4 * i,
      rad = i < 14 ? 11.7 : i < 27 ? 8.65 : 6.9
    const x = 26 + rad * cos(a),
      z = -58 + rad * sin(a),
      y = floor(x, z)
    if (z > -54 && Math.abs(x - 26) < 4.3) continue
    rock(x, y, z, 1.8 + rand(), 2.9 + rand() * 3, 1.9 + rand(), false)
    for (let j = 0; j < 3; j++) {
      const side = (j - 1) * 0.4
      const p = new V(x - 2.1 * cos(a) + side * sin(a), y + j * 0.66, z - 2.1 * sin(a) - side * cos(a))
      tubes(batch('GLOW', x, z), p, 0.52 + rand() * 0.65, new T.Color(j === 0 ? '#f98b53' : '#48cbcb'))
    }
  }
  for (const [k, b] of batches) {
    flush(k, b)
    batches.delete(k)
  }
  batches.clear()
  perches.length = 0
}
