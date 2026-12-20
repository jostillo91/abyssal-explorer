import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, pow, abs, max, min } = Math
const up = new T.Vector3(0, 1, 0)
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
type V = T.Vector3
type Color = number | T.Color
const tint = (c: Color, k: number) => new T.Color(c).multiplyScalar(k)

// All local-space parts are baked into one solid and one emissive buffer per site.
function builder(seed: number) {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const solid: T.BufferGeometry[] = [],
    lit: T.BufferGeometry[] = []
  const group = new T.Group()
  const boxes: number[][] = (group.userData.boxes = [])
  const hit = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    boxes.push([x, y, z, w, h, d])
  function bake(g: T.BufferGeometry, c: Color, glow = false) {
    g.deleteAttribute('uv')
    const points = g.getAttribute('position')
    const col = new T.Color(c)
    const colors = new Float32Array(points.count * 3)
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i),
        y = points.getY(i),
        z = points.getZ(i)
      const shade = glow
        ? 1
        : 0.71 +
          0.24 * min(1, max(0, y * 0.75)) +
          0.09 * sin(x * 13.1 + y * 17.7 - z * 18.2) +
          0.15 * sin(x * 2.9 + y * 4.7 + z * 3.4)
      col.toArray(colors, 3 * i)
      for (let j = 0; j < 3; j++) colors[i * 3 + j] *= shade
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    ;(glow ? lit : solid).push(g)
  }
  const box = (p: V, w: number, h: number, d: number, c: Color, rz = 0, ry = 0, rx = 0, glow = false) => {
    bake(new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(p.x, p.y, p.z), c, glow)
  }
  const rod = (a: V, b: V, r: number, c: Color, r2 = r, n = 8, glow = false) => {
    const dir = b.clone().sub(a)
    const mid = a.clone().lerp(b, 0.5)
    const g = new T.CylinderGeometry(r2, r, dir.length(), n).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
    bake(g.translate(mid.x, mid.y, mid.z), c, glow)
  }
  function ring(p: V, r: number, width: number, color: Color, glow = false, ry = 0, rx = 0) {
    bake(
      new T.TorusGeometry(r, width, 6, r > 1 ? 64 : 16).rotateX(rx).rotateY(ry).translate(p.x, p.y, p.z),
      color,
      glow,
    )
  }
  // Closed ribbon between two paths. Independent face normals keep the worn edges crisp.
  function strip(path: V[][], color: Color, glow = false) {
    const coords: number[] = [],
      inds: number[] = []
    const quad = (a: V, b: V, c: V, d: V) => {
      const i = coords.length / 3
      coords.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray())
      inds.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      for (let j = 0; j < 4; j++) quad(a[j], b[j], b[(j + 1) % 4], a[(j + 1) % 4])
    }
    const a = path[0],
      b = path[path.length - 1]
    quad(a[0], a[1], a[2], a[3])
    quad(b[3], b[2], b[1], b[0])
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setIndex(inds)
    g.computeVertexNormals()
    bake(g, color, glow)
  }
  // Tube sponges, shells and soft weeds colonize exposed ledges.
  function growth(p: V, s = 1, deep = false) {
    const c = deep ? 0x546ca7 : rand() < 0.5 ? 0xd98245 : 0xce4350
    for (let j = 0; j < 5; j++) {
      const a = p.clone().add(v((rand() - 0.5) * s, -0.04, (rand() - 0.5) * s * 0.46))
      const b = a
        .clone()
        .add(v((rand() - 0.5) * s * 0.18, (0.12 + rand() * 0.4) * s, (rand() - 0.5) * s * 0.18))
      const r = (0.034 + rand() * 0.06) * s
      rod(a, b, r * 0.55, tint(c, 0.6 + rand() * 0.8), r, 7)
      rod(b, b.clone().add(v(0, 0.01, 0)), r * 0.66, deep ? 0x56dedc : 0x522c33, r * 0.63, 7, deep)
    }
    for (let i = 0; i < 6; i++) {
      const a = p.clone().add(v((rand() - 0.5) * s, -0.025, (rand() - 0.5) * s * 0.52))
      const b = a
        .clone()
        .add(v((rand() - 0.5) * s * 0.28, (rand() * 0.65 + 0.15) * s, (rand() - 0.5) * s * 0.28))
      const mid = a
        .clone()
        .lerp(b, 0.49)
        .add(v(0.09 * s, 0, 0.04 * s))
      const k = deep ? 0x347c8a : 0x518952
      rod(a, mid, 0.012 * s, k, 0.041 * s, 4)
      rod(mid, b, 0.041 * s, tint(k, 1.6), 0.003, 4)
    }
  }
  function finish() {
    for (const parts of [solid, lit]) {
      if (!parts.length) continue
      const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
      if (parts === lit) mat.name = 'glow'
      const g = mergeGeometries(parts)
      group.add(new T.Mesh(g, mat))
      for (const part of parts) part.dispose()
    }
    return group
  }
  return { rand, hit, bake, box, rod, ring, strip, growth, finish }
}

export function wreck(): T.Group {
  const { rand, hit, box, rod, ring, strip, growth, finish } = builder(186)
  const wood = 0x82503a,
    tar = 0x342d2d,
    brass = 0xcb9750,
    copper = 0x47817a,
    line = 0x655143
  const half = (x: number) => 3.02 - 1.07 * pow(max(0, -x / 9), 3) - 2.94 * pow(max(0, x / 9.7), 2.45)
  const deck = (x: number) => 2.87 + 0.45 * pow(x / 9, 2) + 0.18 * sin(0.49 * x)
  const stern = -9,
    bow = 9.7
  function side(x: number, t: number, sign: number, offset = 0) {
    const broad = pow(max(0, sin((t + 0.065) * 1.68)), 0.56)
    return v(x - (1 - t) * max(0, x - 4) * 0.43, -1 + (deck(x) + 1) * t, sign * (half(x) * broad + offset))
  }

  for (let sign of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const t = i / 16
      let start = stern
      while (start < bow) {
        const end = min(bow, start + 1.8 + rand() * 3)
        const gap = start > -0.7 && start < 4.8 && i > 3 && i < 12 && rand() < 0.72
        if (!gap) {
          const rows: V[][] = []
          const n = Math.ceil((end - start) * 2)
          for (let j = 0; j <= n; j++) {
            const x = start + ((end - start - 0.013) * j) / n
            const delta = 0.016 * rand(),
              t1 = t + 0.059
            rows.push([
              side(x, t, sign, delta),
              side(x, t1, sign, delta),
              side(x, t1, sign, -0.11),
              side(x, t, sign, -0.11),
            ])
          }
          strip(rows, tint(i === 14 || i === 9 ? tar : wood, 0.58 + 0.65 * rand()))
        }
        start = end
      }
    }
    // The shattered portions reveal recessed frames and dark inner planking.
    const lining: V[][] = []
    for (let i = 0; i <= 20; i++) {
      const x = -1 + i * 0.475
      lining.push([
        side(x, 0.18, sign, -0.29),
        side(x, 0.92, sign, -0.29),
        side(x, 0.92, sign, -0.33),
        side(x, 0.18, sign, -0.33),
      ])
    }
    strip(lining, 0x1b2628)
    for (let i = 0; i < 20; i++) {
      const x = stern + 0.17 + i * 0.955
      const rib: V[][] = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        rib.push([
          side(x - 0.081, t, sign, -0.12),
          side(x + 0.081, t, sign, -0.12),
          side(x + 0.081, t, sign, -0.28),
          side(x - 0.081, t, sign, -0.28),
        ])
      }
      strip(rib, tar)
      const stanchion = side(x, 1, sign, -0.03)
      const top = stanchion.clone().add(v(0, 0.73, 0))
      if (x > -0.7 && x < 3.1) {
        rod(
          stanchion,
          stanchion.clone().add(v(rand() * 0.3, rand() * 0.45, sign * 0.16)),
          0.086,
          tar,
          0.027,
          5,
        )
      } else {
        rod(stanchion, top, 0.065, tar, 0.052)
        if (i !== 19 && i !== 8) {
          const next = side(x + 0.955, 1, sign, -0.03).add(v(0, 0.73, 0))
          rod(top, next, 0.082, wood)
          rod(top.clone().add(v(0, -0.35, 0)), next.clone().add(v(0, -0.35, 0)), 0.034, copper)
        }
        if (rand() < 0.23) growth(stanchion, 0.72)
      }
      if (i % 2 === 1 && i < 18 && (x < 0.5 || x > 4)) {
        const p = side(x, 0.762, sign, 0.04)
        const angle = sign * Math.atan((p.z - side(x + 0.05, 0.762, sign, 0.04).z) * 20 * sign)
        const dir = v(sin(angle), 0, cos(angle)).multiplyScalar(sign)
        rod(
          p.clone().addScaledVector(dir, -0.1),
          p.clone().addScaledVector(dir, 0.03),
          0.215,
          0x102326,
          0.209,
          16,
        )
        ring(p.clone().addScaledVector(dir, 0.047), 0.208, 0.042, rand() < 0.5 ? brass : copper, false, angle)
      }
    }
    for (const t of [0.54, 0.9, 1]) {
      const path: V[][] = []
      for (let i = 0; i <= 44; i++) {
        const x = stern + ((bow - stern) * i) / 44
        const p = side(x, t, sign, 0.075)
        path.push([
          p,
          p.clone().add(v(0, 0.102, 0)),
          p.clone().add(v(0, 0.102, -sign * 0.145)),
          p.clone().add(v(0, 0, -sign * 0.145)),
        ])
      }
      strip(path, t === 0.9 ? copper : tar)
    }
  }
  for (let i = 0; i < 83; i++) {
    const x = stern + 0.115 + i * 0.225
    if (x > bow) break
    const w = half(x)
    if (x > 0 && x < 3) {
      const d = rand() * 1.2 + 0.43
      box(v(x, deck(x), -w + d / 2), 0.212, 0.15, d, wood, 0, 0, 0.1)
      box(v(x, deck(x), w - d * 0.3), 0.212, 0.15, d * 0.6, tar, 0, 0, -0.23)
    } else {
      box(v(x, deck(x), 0), 0.214, 0.128, w * 2, tint(0x9d7150, 0.52 + rand() * 0.65))
    }
  }
  for (let i = 0; i < 10; i++) {
    box(v(i * 0.298 + 0.14, deck(i * 0.298) - 0.32, 0), 0.145, 0.24, 5.18, tar)
  }
  for (let i = 0; i < 10; i++) {
    const x = stern + 0.935 + i * 1.87
    hit(x, (deck(x) - 1) / 2, 0, 1.87, deck(x) + 1, half(x) * 1.92)
  }
  // Raised stern, shuttered gallery and helm
  box(v(-8.98, 1.66, 0), 0.2, 3.5, 3.88, tar)
  box(v(-7.98, 3.68, 0), 2, 1.52, 4.2, tar)
  box(v(-7.54, 4.39, 0), 3.33, 0.23, 4.72, wood)
  hit(-7.54, 3.69, 0, 3.33, 1.6, 4.72)
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = -8.81 + j * 0.534
      box(v(x, 3.86, sign * 2.17), 0.45, 0.69, 0.14, copper)
      box(v(x, 3.86, sign * 2.25), 0.34, 0.56, 0.04, 0x162e30)
      box(v(x, 3.86, sign * 2.28), 0.035, 0.56, 0.04, brass)
      box(v(x, 3.9, sign * 2.28), 0.38, 0.036, 0.04, brass)
    }
    for (let j = 0; j < 6; j++)
      rod(v(-9 + j * 0.59, 4.47, sign * 2.26), v(-9 + j * 0.59, 5, sign * 2.26), 0.054, wood)
    rod(v(-9.1, 5, sign * 2.26), v(-5.94, 5, sign * 2.26), 0.074, copper)
    growth(v(-8.4, 4.49, sign * 2.18))
    growth(v(-6.4, 4.49, sign * 2.24), 0.77)
  }
  for (let j = 0; j < 9; j++) box(v(-5.97 + j * 0.21, 4.37 - 0.17 * j, 0), 0.23, 0.17, 1.22, wood)
  const hub = v(-6.8, 5.25, 0)
  ring(hub, 0.535, 0.058, wood, false, pi / 2)
  rod(v(-6.8, 4.46, 0), hub, 0.12, tar)
  rod(v(-7.15, 5.25, 0), v(-6.67, 5.25, 0), 0.127, brass)
  for (let j = 0; j < 10; j++) {
    const end = hub.clone().add(v(0, 0.71 * cos((j * tau) / 10), 0.71 * sin((j * tau) / 10)))
    rod(hub, end, 0.032, wood)
    rod(end, end.clone().lerp(hub, 0.2), 0.039, brass)
  }
  rod(v(7, 2.86, 0), v(11.9, 4.45, 0), 0.23, wood, 0.104)
  rod(v(8.56, -0.35, 0), v(9.93, 3.75, 0), 0.19, tar)
  function rope(a: V, b: V, sag = 0.28, r = 0.025) {
    let prev = a
    for (let j = 1; j <= 7; j++) {
      const t = j / 7
      const p = a
        .clone()
        .lerp(b, t)
        .add(v(0, -4 * t * (1 - t) * sag, 0))
      rod(prev, p, r, line, r, 5)
      prev = p
    }
  }
  // Fouled bower anchor. The stock and flukes are in front of the starboard bow.
  const iron = 0x344642
  const head = v(7.33, 2.46, 2.61),
    crown = v(6.68, 0.62, 2.88)
  rope(v(7.94, 3.51, 1.37), head, 0.16, 0.041)
  ring(head, 0.155, 0.038, copper)
  rod(head, crown, 0.071, iron, 0.11)
  rod(v(6.69, 2.42, 2.61), v(7.81, 2.03, 2.7), 0.052, iron)
  for (const sign of [-1, 1]) {
    const elbow = crown.clone().add(v(0.44 * sign, 0.12 - 0.149 * sign, 0))
    const end = crown.clone().add(v(0.66 * sign + 0.14, 0.54 - 0.246 * sign, 0))
    rod(crown, elbow, 0.099, iron, 0.084)
    rod(elbow, end, 0.084, iron, 0.058)
    rod(end, end.clone().add(v(0.083 - 0.093 * sign, 0.22, 0)), 0.184, copper, 0.002, 3)
  }
  // Snapped spars with ragged, drifting scraps of canvas on the main yard.
  for (const [x, h, lean] of [
    [-3.75, 7.84, -1.44],
    [4.69, 3.55, 0.86],
  ]) {
    const foot = v(x, deck(x), 0),
      mast = foot.clone().add(v(lean, h, -0.35))
    rod(foot, mast, 0.236, wood, 0.125, 12)
    for (let j = 0; j < 4; j++) {
      const p = foot.clone().lerp(mast, (j + 0.5) / 4)
      hit(p.x, p.y, p.z, 0.41, h / 4, 0.41)
      rod(p, foot.clone().lerp(mast, (j + 0.5) / 4 + 0.024), 0.247 - j * 0.024, copper)
    }
    for (let j = 0; j < 11; j++) {
      const a = mast.clone().add(v(rand() * 0.19 - 0.095, 0, rand() * 0.18 - 0.09))
      rod(a, a.clone().add(v(rand() * 0.17 - 0.08, rand() * 0.52, rand() * 0.2 - 0.1)), 0.052, wood, 0.004, 5)
    }
    for (let sign of [-1, 1]) {
      const start = side(x - 1, 1, sign)
      const end = side(x + 0.9, 1, sign)
      const high = foot.clone().lerp(mast, 0.86)
      rope(start, high, 0.064, 0.037)
      rope(end, high, 0.064, 0.037)
      for (let j = 1; j < h * 2.2; j++) {
        const t = j / (h * 2.5)
        rod(start.clone().lerp(high, t), end.clone().lerp(high, t), 0.018, line, 0.018, 5)
      }
    }
    if (x < 0) {
      const a = foot.clone().lerp(mast, 0.73)
      const b = a.clone().add(v(4.1, -0.56, 2.18)),
        c = a.clone().add(v(-3.73, 0.53, -2))
      rod(c, b, 0.107, tar)
      rope(b, mast, 0.28)
      rope(c, mast, 0.16)
      rope(b, side(4, 1, 1), 1.5)
      rope(c, side(-8, 1, -1), 0.74)
      rope(mast, v(11.85, 4.44, 0), 2.36)
      for (let i = 0; i < 28; i++) {
        if ((i > 9 && i < 15) || i === 3 || i === 23) continue
        const length = (i < 11 ? 0.9 : 2.1) * (0.23 + rand() * 0.85)
        const path: V[][] = []
        for (let j = 0; j <= 4; j++) {
          const t = j / 4
          const p = c
            .clone()
            .lerp(b, i / 28)
            .add(
              v(0.42 * t + 0.12 * sin(i * 1.5) * t, -t * length, 0.51 * sin(t * pi * 0.88) + 0.063 * cos(i)),
            )
          const q = p.clone().add(v(0.275, -0.04 - t * rand() * 0.37, 0.15))
          path.push([p, q, q.clone().add(v(0, 0, -0.02)), p.clone().add(v(0, 0, -0.02))])
        }
        strip(path, tint(0xabaa89, 0.68 + rand() * 0.41))
      }
    } else rope(mast, v(11.76, 4.37, 0), 0.83)
  }
  for (let i = 0; i < 29; i++) {
    const x = rand() * 18 - 9,
      z = (rand() < 0.5 ? -1 : 1) * (3 + rand() * 2.76)
    box(
      v(x, 0.063, z),
      0.59 + rand() * 2.1,
      0.14,
      0.24,
      tint(wood, 0.6 + rand() * 0.4),
      rand() * 0.18,
      rand() * 3,
    )
    if (i % 3 === 0) growth(v(x, 0.083, z), 1.2)
  }
  return finish()
}

export function ruins(): T.Group {
  const { rand, hit, box, rod, ring, strip, growth, finish } = builder(363)
  const stone = 0x9cabb0,
    shadow = 0x415266,
    alloy = 0xb1895b,
    jade = 0x40857c,
    glow = 0x38ffe6
  const weather = () => tint(stone, 0.48 + rand() * 0.66)
  // Each side is a stairway into the meridian ring.
  for (let row = -6; row <= 6; row++) {
    const h = 1.03 - abs(row) * 0.142
    const span = 4 + (abs(row) < 3 ? 2 : 0)
    for (let j = -span; j < span; j++) {
      if (abs(row) > 3 && rand() < 0.14) continue
      const x = j * 1.25 + 0.625
      box(
        v(x, h * 0.5 - 0.41 + rand() * 0.056, row * 0.99),
        1.217,
        h + 0.79,
        0.961,
        weather(),
        (rand() - 0.5) * 0.036,
        rand() * 0.037,
      )
      if (rand() < 0.057 && abs(x) > 1.5) growth(v(x, h, row * 0.99), 0.79, true)
    }
    hit(0, h * 0.5 - 0.41, row * 0.99, 2.45 * span, h + 0.82, 0.97)
  }
  const center = v(0, 4.51, 0)
  function pol(a: number, r: number, z: number) {
    return v(r * cos(a), center.y + r * sin(a), z)
  }
  function arc(a: number, b: number, r: number, R: number, z: number, d: number, c: Color, em = false) {
    const sections: V[][] = []
    for (let i = 0; i <= 4; i++) {
      const u = a + ((b - a) * i) / 4
      sections.push([pol(u, r, z), pol(u, R, z), pol(u, R, z - d), pol(u, r, z - d)])
    }
    strip(sections, c, em)
  }
  const count = 24,
    step = tau / count
  for (let i = 0; i < count; i++) {
    const a = i * step,
      u = a - step * 0.487,
      w = a + step * 0.487
    const p = pol(a, 3.565, 0)
    const cap = i % 3 === 0
    const face = 0.53 + rand() * 0.052 + (cap ? 0.105 : 0)
    arc(u, w, 3.04, 4.09 + rand() * 0.096, face, face * 2, weather())
    arc(u + 0.01, w - 0.01, 3.22, 3.94, face + 0.036, 0.065, shadow)
    arc(u + 0.014, w - 0.014, 3.265, 3.89, face + 0.041, 0.041, jade)
    if (p.y > 0.54) hit(p.x, p.y, 0, 1.01, 1.01, 1.13)
    for (const sign of [-1, 1]) {
      const z = sign * (face + 0.071)
      const mark = (x: number, y: number) =>
        v((3.58 + y) * cos(a) - x * sin(a), center.y + (3.58 + y) * sin(a) + x * cos(a), z)
      const line = (x: number, y: number, s: number, t: number) =>
        rod(mark(x, y), mark(s, t), 0.026, glow, 0.026, 5, true)
      if (cap) {
        line(0, -0.27, 0.194, 0)
        line(0.194, 0, 0, 0.27)
        line(0, 0.27, -0.194, 0)
        line(-0.194, 0, 0, -0.27)
        line(-0.08, 0, 0.08, 0)
      } else {
        const k = i % 3 === 1 ? 1 : -1
        line(-0.21, k * 0.18, 0, -0.087 * k)
        line(0, -0.087 * k, 0.21, 0.18 * k)
        line(0, 0.18 * k, 0, -0.236 * k)
        if (i % 2) line(-0.15, -0.197 * k, 0.15, -0.197 * k)
      }
    }
    if (cap) {
      arc(u + 0.005, w - 0.005, 4.07, 4.38, 0.51, 1.02, alloy)
      arc(u + 0.039, w - 0.039, 4.35, 4.53, 0.4, 0.8, stone)
      const q = pol(a, 4.61, 0)
      if (q.y > 2) rod(pol(a, 4.52, 0), q, 0.103, glow, 0.067, 6, true)
    }
  }
  for (const sign of [-1, 1]) {
    ring(v(0, center.y, sign * 0.51), 3.09, 0.093, alloy)
    ring(v(0, center.y, sign * 0.546), 4.018, 0.074, alloy)
    ring(v(0, center.y, sign * 0.543), 2.997, 0.025, glow, true)
    ring(v(0, center.y, 0), 3.415, 0.061, alloy, false, sign * 0.49, 0.33)
    ring(v(0, center.y, 0), 3.36, 0.018, glow, true, sign * 0.49, 0.33)
  }
  for (let i = 0; i < 2; i++) {
    const a = i * pi
    rod(pol(a, 2.82, 0), pol(a, 4.95, 0), 0.173, alloy, 0.27, 12)
    rod(pol(a, 4.94, 0), pol(a, 5.07, 0), 0.23, glow, 0.095, 8, true)
  }
  // A sequence of broken fluted piers supports the outer galleries.
  function pillar(x: number, z: number, n: number, lift: number) {
    box(v(x, lift - 0.76, z), 2.22, 2.07, 2.22, shadow, 0, 0.035)
    box(v(x, lift + 0.31, z), 2.07, 0.24, 2.07, weather())
    box(v(x, lift + 0.489, z), 1.87, 0.166, 1.87, alloy)
    let h = lift + 0.57
    const pos = (y: number) => v(x, y, z)
    rod(pos(h), pos(h + 0.31), 0.935, stone, 0.773, 12)
    h += 0.31
    for (let j = 0; j < n; j++) {
      const r = 0.711 - j * 0.023
      rod(pos(h), pos(h + 0.915), r, weather(), r - 0.022, 14)
      rod(pos(h + 0.9), pos(h + 0.952), r + 0.038, j % 3 === 0 ? alloy : shadow, r + 0.024, 14)
      for (let k = 0; k < 10; k++) {
        if (rand() < 0.087) continue
        const a = (k * tau) / 10
        const a0 = pos(h + 0.063).add(v(cos(a) * r, 0, sin(a) * r))
        const a1 = pos(h + 0.86).add(v(cos(a) * (r - 0.022), 0, sin(a) * (r - 0.022)))
        rod(a0, a1, 0.062, stone, 0.058, 5)
      }
      h += 0.953
    }
    if (n >= 5) {
      rod(pos(h), pos(h + 0.39), 0.648, stone, 0.92, 12)
      rod(pos(h + 0.245), pos(h + 0.291), 0.862, glow, 0.89, 12, true)
      box(pos(h + 0.45), 1.89, 0.21, 1.89, alloy)
      box(pos(h + 0.64), 2.17, 0.25, 2.17, weather())
      h += 0.761
    } else {
      box(pos(h + 0.04), 1.05, 0.264, 1.09, weather(), rand() * 0.31, rand() * 2)
      growth(pos(h + 0.12), 1.65, true)
    }
    growth(v(x + 0.49, lift + 0.49, z + 0.77), 1.03, true)
    hit(x, (h - 0.47) * 0.5, z, 1.47, h + 0.47, 1.47)
    hit(x, lift - 0.65, z, 2.08, 2.24, 2.08)
    return h
  }
  for (const sign of [-1, 1]) {
    const h = pillar(sign * 5.87, 0, sign > 0 ? 6 : 5, 1)
    pillar(sign * 9.46, 0, sign > 0 ? 6 : 2, 1)
    pillar(sign * 6.78, 5.4, sign > 0 ? 2 : 4, 0.08)
    pillar(sign * 6.78, -5.4, sign > 0 ? 3 : 6, 0.08)
    if (sign > 0) {
      box(v(7.66, h + 0.43, 0), 6.14, 0.86, 1.94, stone)
      box(v(7.66, h + 0.91, 0), 6.35, 0.16, 2.1, shadow)
      hit(7.66, h + 0.43, 0, 6.14, 1.03, 1.94)
      for (let i = 0; i < 8; i++) box(v(5.04 + i * 0.757, h + 0.43, 1), 0.383, 0.383, 0.11, jade, pi / 4)
    } else {
      box(v(-7.86, 5.541, 0.13), 5.71, 0.77, 1.69, weather(), 0.92)
      for (let j = -2; j <= 2; j++) hit(-7.86 + j * 0.697, 5.541 + j * 0.91, 0.13, 0.93, 1.1, 1.62)
    }
  }
  // The navigation plinth is aligned north through the center of the sight.
  const altar = (y: number) => v(0, y, 3.9)
  rod(altar(0.24), altar(0.73), 1.07, shadow, 0.88, 8)
  rod(altar(0.73), altar(0.85), 0.88, alloy, 0.78, 8)
  rod(altar(0.85), altar(1.53), 0.76, stone, 0.54, 8)
  rod(altar(1.53), altar(1.71), 0.62, glow, 0.677, 8, true)
  rod(altar(1.71), altar(1.85), 0.79, shadow, 0.82, 8)
  ring(altar(1.85), 0.58, 0.025, glow, true, 0, pi / 2)
  hit(0, 1.07, 3.9, 1.54, 1.58, 1.54)
  for (let j = 0; j < 47; j++) {
    const x = (rand() < 0.5 ? -1 : 1) * (4.79 + rand() * 6.6),
      z = (rand() < 0.5 ? -1 : 1) * (2.19 + rand() * 6)
    const s = 0.34 + rand() * 0.93
    box(v(x, 0.081, z), s * 1.17, s * 0.89, s * 1.04, weather(), rand() * 0.55, rand() * pi, rand() * 0.38)
    if (s > 1) hit(x, 0.17, z, s, 0.71, s)
    if (j % 6 === 0) growth(v(x, s * 0.49, z), 0.93, true)
  }
  return finish()
}
